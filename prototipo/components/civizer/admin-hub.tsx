"use client"

import { useState, type Dispatch, type SetStateAction } from "react"
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  Coins,
  FileBadge2,
  GitBranch,
  ScrollText,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ENCABEZADO_TALONARIO_OFICIAL } from "@/lib/actas"
import { AREAS, ESTADOS, VALOR_UEC_ARS, formatARS, type CategoriaDocumental, type Expediente } from "@/lib/expedientes"
import type { PlantillaDocumental } from "@/lib/plantillas"
import { EstadoBadge } from "./brand"
import { PlantillasModule } from "./document-modules"
import { PageHeader } from "./page-header"

type AdminSection = "root" | "usuarios" | "configuracion" | "plantillas" | "areas" | "uec" | "encabezado" | "estados"

function AdminCard({
  icon: Icon,
  title,
  description,
  badge,
  onClick,
}: {
  icon: LucideIcon
  title: string
  description: string
  badge?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-[#18181b] p-5 text-left transition-all hover:border-rose-700/60 hover:bg-zinc-900/90"
    >
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-rose-900/60 bg-rose-950/40 text-rose-300 group-hover:bg-rose-950/70">
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-white">{title}</h2>
            {badge && (
              <span
                className={
                  badge === "Funcional"
                    ? "rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-300"
                    : "rounded-full border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-400"
                }
              >
                {badge}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-zinc-400">{description}</p>
        </div>
      </div>
      <ChevronRight className="size-5 shrink-0 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-200" />
    </button>
  )
}

export function AdminHub({
  expedientes,
  plantillas,
  onChangePlantillas,
  onEmitPlantilla,
  onGoInicio,
}: {
  expedientes: Expediente[]
  plantillas: PlantillaDocumental[]
  onChangePlantillas: Dispatch<SetStateAction<PlantillaDocumental[]>>
  onEmitPlantilla: (
    expedienteNumero: string,
    titulo: string,
    categoria: CategoriaDocumental,
    texto: string,
    fojaDesde: number,
    fojaHasta: number,
  ) => void
  onGoInicio: () => void
}) {
  const [section, setSection] = useState<AdminSection>("root")

  // Submódulo funcional: Plantillas
  if (section === "plantillas") {
    return (
      <div className="flex flex-col gap-4">
        <div>
          <Button
            variant="ghost"
            size="sm"
            className="text-zinc-400 hover:text-white"
            onClick={() => setSection("configuracion")}
          >
            <ArrowLeft className="size-4" /> Volver a Configuración
          </Button>
        </div>
        <PlantillasModule
          expedientes={expedientes}
          plantillas={plantillas}
          onChangePlantillas={onChangePlantillas}
          onEmit={onEmitPlantilla}
        />
      </div>
    )
  }

  // Vista principal de Administración (tarjetas estilo EJEMPLO_MENU1)
  if (section === "root") {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          breadcrumb={["Inicio", "Administración"]}
          onBreadcrumbClick={(idx) => idx === 0 && onGoInicio()}
          title="Administración"
          subtitle="Gestión de acceso y parámetros institucionales del Juzgado de Faltas."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AdminCard
            icon={Users}
            title="Usuarios"
            description="Roles del Tribunal (Secretaria del Juzgado, Juez de Faltas y Administrador)."
            badge="Referencia visual"
            onClick={() => setSection("usuarios")}
          />
          <AdminCard
            icon={Settings}
            title="Configuración"
            description="Plantillas, Áreas, UEC, Encabezado institucional y Estados de Expediente."
            badge="Submenú"
            onClick={() => setSection("configuracion")}
          />
        </div>
      </div>
    )
  }

  // Referencia visual: Usuarios
  if (section === "usuarios") {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          breadcrumb={["Inicio", "Administración", "Usuarios"]}
          onBreadcrumbClick={(idx) => {
            if (idx === 0) onGoInicio()
            if (idx === 1) setSection("root")
          }}
          title="Usuarios"
          subtitle="Vista de referencia visual — sin ABM en este prototipo."
          action={
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setSection("root")}>
              <ArrowLeft /> Volver a Administración
            </Button>
          }
        />
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              rol: "Secretaria del Juzgado",
              desc: "Mesa de Entrada y Secretaría: carga de actas, caratulación, entradas, pases, notificaciones y Pago Voluntario.",
            },
            {
              rol: "Juez de Faltas",
              desc: "Autoridad máxima: fijación de UEC, recargos por reincidencia, descuentos por artículo, costos, sanciones y sentencias.",
            },
            {
              rol: "Administrador",
              desc: "Soporte integral del sistema, configuración de parámetros y auditoría completa.",
            },
          ].map((u) => (
            <div key={u.rol} className="rounded-2xl border border-zinc-800 bg-[#18181b] p-5">
              <p className="font-semibold text-white">{u.rol}</p>
              <p className="mt-2 text-sm text-zinc-400">{u.desc}</p>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // Submenú Configuración
  if (section === "configuracion") {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          breadcrumb={["Inicio", "Administración", "Configuración"]}
          onBreadcrumbClick={(idx) => {
            if (idx === 0) onGoInicio()
            if (idx === 1) setSection("root")
          }}
          title="Configuración"
          subtitle="Catálogos y parámetros del Tribunal de Faltas. Plantillas es completamente funcional."
          action={
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setSection("root")}>
              <ArrowLeft /> Volver a Administración
            </Button>
          }
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AdminCard
            icon={ScrollText}
            title="Plantillas"
            description="Catálogo reutilizable con variables dinámicas, emisión PDF y baja condicional."
            badge="Funcional"
            onClick={() => setSection("plantillas")}
          />
          <AdminCard
            icon={Building2}
            title="Áreas"
            description={`Catálogo maestro unificado (${AREAS.length} áreas operativas y comunales).`}
            badge="Referencia visual"
            onClick={() => setSection("areas")}
          />
          <AdminCard
            icon={Coins}
            title="UEC"
            description={`Valor vigente de Unidad Económica Comunal: ${formatARS(VALOR_UEC_ARS)} ARS.`}
            badge="Referencia visual"
            onClick={() => setSection("uec")}
          />
          <AdminCard
            icon={FileBadge2}
            title="Encabezado"
            description="Membrete institucional utilizado en Talonarios, Actas y Carátulas."
            badge="Referencia visual"
            onClick={() => setSection("encabezado")}
          />
          <AdminCard
            icon={GitBranch}
            title="Estados de Expediente"
            description={`${ESTADOS.length} estados procesales base del ciclo de vida del expediente.`}
            badge="Referencia visual"
            onClick={() => setSection("estados")}
          />
        </div>
      </div>
    )
  }

  // Vistas de referencia visual dentro de Configuración
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        breadcrumb={[
          "Inicio",
          "Administración",
          "Configuración",
          section === "areas"
            ? "Áreas"
            : section === "uec"
              ? "UEC"
              : section === "encabezado"
                ? "Encabezado"
                : "Estados de Expediente",
        ]}
        onBreadcrumbClick={(idx) => {
          if (idx === 0) onGoInicio()
          if (idx === 1) setSection("root")
          if (idx === 2) setSection("configuracion")
        }}
        title={
          section === "areas"
            ? "Padrón de Áreas"
            : section === "uec"
              ? "Unidad Económica Comunal (UEC)"
              : section === "encabezado"
                ? "Encabezado Institucional"
                : "Estados de Expediente"
        }
        subtitle="Referencia visual del catálogo configurado en el prototipo (solo lectura)."
        action={
          <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setSection("configuracion")}>
            <ArrowLeft /> Volver a Configuración
          </Button>
        }
      />

      {section === "areas" && (
        <div className="rounded-2xl border border-zinc-800 bg-[#18181b] p-5">
          <p className="mb-4 text-sm text-zinc-400">
            Catálogo unificado <strong className="text-zinc-200">AREA</strong> (usado en Inspectores, Actas y Pases de Área).
          </p>
          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {AREAS.map((a) => (
              <li
                key={a}
                className="flex items-center justify-between rounded-xl border border-zinc-800 bg-[#121215] px-4 py-3 text-sm text-zinc-100"
              >
                <span>{a}</span>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-300">
                  Alta
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {section === "uec" && (
        <div className="rounded-2xl border border-zinc-800 bg-[#18181b] p-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Valor UEC Vigente (Art. 15 Anexo I)</p>
          <p className="mt-2 font-mono text-3xl font-bold text-white">{formatARS(VALOR_UEC_ARS)} ARS</p>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400">
            Al caratular un expediente, el valor vigente queda congelado históricamente (`uecCongelada`) para todas las liquidaciones de esa causa.
          </p>
        </div>
      )}

      {section === "encabezado" && (
        <div className="rounded-2xl border border-zinc-800 bg-[#18181b] p-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Membrete Institucional Activo</p>
          <p className="mt-2 rounded-xl border border-zinc-700 bg-[#0e0e11] p-4 font-mono text-sm text-zinc-100">
            {ENCABEZADO_TALONARIO_OFICIAL}
          </p>
        </div>
      )}

      {section === "estados" && (
        <div className="rounded-2xl border border-zinc-800 bg-[#18181b] p-5">
          <p className="mb-4 text-sm text-zinc-400">
            Los <strong className="text-zinc-200">{ESTADOS.length} estados procesales base</strong> del sistema. El indicador{" "}
            <strong className="text-amber-200">Requiere revisión</strong> opera como un marcador referencial independiente sin alterar estos estados.
          </p>
          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {ESTADOS.map((s) => (
              <li
                key={s}
                className="flex items-center justify-between rounded-xl border border-zinc-800 bg-[#121215] px-4 py-3"
              >
                <EstadoBadge estado={s} />
                <span className="text-xs text-zinc-500">Base del sistema</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
