"use client"

import { useState } from "react"
import { ACTAS_INICIALES_V2, type ActaConstatacion } from "@/lib/actas"
import {
  crearSnapshotExpediente,
  EXPEDIENTES_INICIALES,
  nowIso,
  USUARIO_ACTUAL,
  type Actuacion,
  type CategoriaDocumental,
  type Expediente,
  type NuevaActuacion,
  type TipoActuacion,
  type TipoCambioVersion,
} from "@/lib/expedientes"
import { PADRONES_INICIALES, type PadronesState } from "@/lib/padrones"
import { PLANTILLAS_INICIALES, type PlantillaDocumental } from "@/lib/plantillas"
import { cn } from "@/lib/utils"
import { ActasModuleV2 } from "./actas-module"
import { AdminHub } from "./admin-hub"
import { EntradasFeed } from "./entradas-feed"
import { ExpedienteDetail } from "./expediente-detail"
import { ExpedientesList } from "./expedientes-list"
import { Inicio } from "./module-overview"
import { Sidebar, type NavKey } from "./sidebar"
import { Topbar, type DemoRole } from "./topbar"

export type VersionMeta = {
  tipoCambio: TipoCambioVersion
  razon: string
  resumenCambios: string
  usuario?: string
  snapshotEntradaAnterior?: Actuacion
}

function categoriaToTipo(categoria: CategoriaDocumental): TipoActuacion {
  switch (categoria) {
    case "Descargo":
      return "Descargo"
    case "Cédula de Notificación":
      return "Notificación"
    case "Decreto":
      return "Decreto"
    case "Providencia":
      return "Providencia"
    case "Sentencia / Resolución":
      return "Sentencia"
    case "Recurso / Apelación":
      return "Recurso"
    case "Carátula":
      return "Caratulación"
    default:
      return "General"
  }
}

export function CivizerApp() {
  const [expedientes, setExpedientes] = useState<Expediente[]>(EXPEDIENTES_INICIALES)
  const [plantillas, setPlantillas] = useState<PlantillaDocumental[]>(PLANTILLAS_INICIALES)
  const [padrones, setPadrones] = useState<PadronesState>(PADRONES_INICIALES)
  const [actas, setActas] = useState<ActaConstatacion[]>(ACTAS_INICIALES_V2)
  const [nav, setNav] = useState<NavKey>("inicio")
  const [abierto, setAbierto] = useState<string | null>(null)
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [role, setRole] = useState<DemoRole>("Secretaria del Juzgado")

  const seleccionado = abierto ? expedientes.find((e) => e.numero === abierto) : undefined

  const navigate = (key: NavKey) => {
    setNav(key)
    setAbierto(null)
    setMobileOpen(false)
  }

  const open = (numero: string) => {
    setNav("expedientes")
    setAbierto(numero)
    setMobileOpen(false)
  }

  const createExpediente = (expediente: Expediente) => {
    setExpedientes((list) => [expediente, ...list])
    open(expediente.numero)
  }

  const registrar = (
    numero: string,
    actuacion: NuevaActuacion,
    patch?: Partial<Expediente>,
    versionMeta?: VersionMeta,
  ) => {
    setExpedientes((list) =>
      list.map((expediente) => {
        if (expediente.numero !== numero) return expediente
        const fecha = nowIso()
        const n = (expediente.actuaciones[0]?.n ?? 0) + 1
        const nextBase: Expediente = {
          ...expediente,
          ...patch,
          actuaciones: [
            { ...actuacion, usuario: actuacion.usuario ?? USUARIO_ACTUAL, n, fecha, nueva: true },
            ...expediente.actuaciones.map((item) => ({ ...item, nueva: false })),
          ],
        }
        if (versionMeta) {
          const nextVersionNumber = (expediente.versiones[0]?.version ?? 0) + 1
          nextBase.versiones = [
            {
              version: nextVersionNumber,
              tipoCambio: versionMeta.tipoCambio,
              fecha,
              usuario: versionMeta.usuario ?? actuacion.usuario ?? USUARIO_ACTUAL,
              razon: versionMeta.razon,
              resumenCambios: versionMeta.resumenCambios,
              snapshot: crearSnapshotExpediente(nextBase),
              ...(versionMeta.snapshotEntradaAnterior
                ? { snapshotEntradaAnterior: versionMeta.snapshotEntradaAnterior }
                : {}),
            },
            ...expediente.versiones,
          ]
        }
        return nextBase
      }),
    )
  }

  const updateActuacion = (numero: string, n: number, patch: Partial<Actuacion>) => {
    setExpedientes((list) =>
      list.map((expediente) =>
        expediente.numero === numero
          ? {
              ...expediente,
              actuaciones: expediente.actuaciones.map((actuacion) =>
                actuacion.n === n ? { ...actuacion, ...patch } : actuacion,
              ),
            }
          : expediente,
      ),
    )
  }

  const toggleRevision = (numero: string, requiereRevision: boolean, notaRevision?: string) => {
    const fecha = nowIso()
    registrar(
      numero,
      {
        titulo: requiereRevision ? "Marcado: Requiere revisión" : "Marca de revisión quitada",
        tipo: "Modificación",
        categoriaHistorial: "modificacion",
        descripcion: requiereRevision
          ? notaRevision
            ? `Marcador referencial activado sin alterar el estado procesal. Nota: ${notaRevision}`
            : "Marcador referencial activado sin alterar el estado procesal."
          : "Se desmarcó la alerta referencial de revisión.",
      },
      {
        requiereRevision,
        notaRevision: requiereRevision ? notaRevision : undefined,
        revisionPor: requiereRevision ? USUARIO_ACTUAL : undefined,
        revisionFecha: requiereRevision ? fecha : undefined,
      },
    )
  }

  const emitirPlantilla = (
    numero: string,
    titulo: string,
    categoria: CategoriaDocumental,
    texto: string,
    fojaDesde: number,
    fojaHasta: number,
  ) => {
    const target = expedientes.find((e) => e.numero === numero)
    if (target?.estado === "Archivo Definitivo") return
    const isDescargo = categoria === "Descargo"
    const autoEnDescargo = isDescargo && target && (target.estado === "Caratulado" || target.estado === "Notificado")
    registrar(
      numero,
      {
        titulo,
        tipo: categoriaToTipo(categoria),
        categoriaHistorial: "entrada",
        categoriaDocumental: categoria,
        descripcion: texto,
        fojaDesde,
        fojaHasta,
      },
      {
        foja: Math.max(target?.foja ?? 0, fojaHasta),
        ...(isDescargo ? { descargoActivo: true } : {}),
        ...(autoEnDescargo ? { estado: "En Descargo" } : {}),
      },
    )
    open(numero)
  }

  let content: React.ReactNode
  if (seleccionado) {
    content = (
      <ExpedienteDetail
        key={seleccionado.numero}
        expediente={seleccionado}
        role={role}
        plantillas={plantillas}
        padrones={padrones}
        onUpdatePadrones={setPadrones}
        onBack={() => setAbierto(null)}
        onAction={(actuacion, patch, versionMeta) => registrar(seleccionado.numero, actuacion, patch, versionMeta)}
        onUpdateActuacion={(n, patch) => updateActuacion(seleccionado.numero, n, patch)}
        onToggleRevision={(req, nota) => toggleRevision(seleccionado.numero, req, nota)}
      />
    )
  } else if (nav === "inicio") {
    content = (
      <Inicio
        expedientes={expedientes}
        onGoExpedientes={() => navigate("expedientes")}
        onGoEntradas={() => navigate("entradas")}
        onOpenExpediente={open}
      />
    )
  } else if (nav === "expedientes") {
    content = <ExpedientesList expedientes={expedientes} onOpen={open} />
  } else if (nav === "entradas") {
    content = <EntradasFeed expedientes={expedientes} onOpen={open} />
  } else if (nav === "actas") {
    content = (
      <ActasModuleV2
        actas={actas}
        onChangeActas={setActas}
        expedientes={expedientes}
        padrones={padrones}
        onUpdatePadrones={setPadrones}
        onOpenExpediente={open}
        onCreateExpediente={createExpediente}
      />
    )
  } else {
    content = (
      <AdminHub
        expedientes={expedientes}
        plantillas={plantillas}
        onChangePlantillas={setPlantillas}
        onEmitPlantilla={emitirPlantilla}
        onGoInicio={() => navigate("inicio")}
      />
    )
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-[#09090b] text-zinc-100">
      <Sidebar
        active={seleccionado ? "expedientes" : nav}
        collapsed={collapsed}
        onToggleCollapsed={() => setCollapsed((value) => !value)}
        onNavigate={navigate}
        className="hidden md:flex"
      />
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Cerrar menú"
            className="absolute inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
          />
          <Sidebar
            active={seleccionado ? "expedientes" : nav}
            collapsed={false}
            onToggleCollapsed={() => setMobileOpen(false)}
            onNavigate={navigate}
            className="relative z-10 shadow-2xl"
          />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobileNav={() => setMobileOpen(true)} role={role} onRoleChange={setRole} />
        <main className={cn("flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-8")}>
          <div className="mx-auto w-full max-w-7xl">{content}</div>
        </main>
      </div>
    </div>
  )
}
