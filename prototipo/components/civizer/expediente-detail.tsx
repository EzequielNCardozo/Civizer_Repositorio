"use client"

import { useState, type Dispatch, type ReactNode, type SetStateAction } from "react"
import {
  ArrowLeft,
  ArrowRightLeft,
  BadgePercent,
  Check,
  Copy,
  FileBadge,
  Flag,
  History,
  Layers,
  MapPin,
  MoveRight,
  PencilLine,
  Printer,
  ShieldAlert,
  User,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  clonarActuacion,
  formatArticulosResumen,
  formatFecha,
  getPagoVoluntarioEstado,
  type Actuacion,
  type Expediente,
} from "@/lib/expedientes"
import type { PadronesState } from "@/lib/padrones"
import type { PlantillaDocumental } from "@/lib/plantillas"
import { cn } from "@/lib/utils"
import {
  ACTION_DIALOGS,
  CambiarEstadoDialog,
  EntradaDialogBase,
  PaseDialog,
  type ActionKey,
  type ActionSubmit,
} from "./action-dialogs"
import { ActuacionesTimeline, FILTROS_HISTORIAL, type FiltroHistorial } from "./actuaciones-timeline"
import { BloqueEditableDialog } from "./bloque-editable-dialog"
import { EstadoBadge } from "./brand"
import { CaratulaPrintDialog } from "./caratula-print-dialog"
import { NuevaAccionMenu } from "./nueva-accion-menu"
import { PageHeader } from "./page-header"
import { SancionesCard } from "./sanciones-card"
import type { DemoRole } from "./topbar"
import { VersionesTab } from "./versiones-tab"

export function ExpedienteDetail({
  expediente,
  role,
  plantillas,
  padrones,
  onUpdatePadrones,
  onBack,
  onAction,
  onUpdateActuacion,
  onToggleRevision,
}: {
  expediente: Expediente
  role: DemoRole
  plantillas: PlantillaDocumental[]
  padrones: PadronesState
  onUpdatePadrones: Dispatch<SetStateAction<PadronesState>>
  onBack: () => void
  onAction: ActionSubmit
  onUpdateActuacion: (n: number, patch: Partial<Actuacion>) => void
  onToggleRevision: (requiereRevision: boolean, notaRevision?: string) => void
}) {
  const [activeTab, setActiveTab] = useState("detalle")
  const [active, setActive] = useState<ActionKey | null>(null)
  const [editingEntry, setEditingEntry] = useState<Actuacion | null>(null)
  const [estadoDialogOpen, setEstadoDialogOpen] = useState(false)
  const [paseDialogOpen, setPaseDialogOpen] = useState(false)
  const [bloqueEditOpen, setBloqueEditOpen] = useState(false)
  const [providenciaRazon, setProvidenciaRazon] = useState<string | null>(null)
  const [infractorOpen, setInfractorOpen] = useState(false)
  const [actaOpen, setActaOpen] = useState(false)
  const [caratulaPrintOpen, setCaratulaPrintOpen] = useState(false)
  const [revisionDialogOpen, setRevisionDialogOpen] = useState(false)
  const [notaRevisionDraft, setNotaRevisionDraft] = useState(expediente.notaRevision ?? "")
  const [copied, setCopied] = useState(false)
  const [view, setView] = useState<"timeline" | "tabla">("timeline")
  const [filtroHistorial, setFiltroHistorial] = useState<FiltroHistorial>("todo")

  const ActiveDialog = active ? ACTION_DIALOGS[active] : null
  const archived = expediente.estado === "Archivo Definitivo"
  const payment = getPagoVoluntarioEstado(expediente)

  const pagoBadge = {
    disponible: {
      label: `Pago Voluntario (-30%) Disponible${payment.diasRestantes ? ` · ${payment.diasRestantes} días hábiles` : ""}`,
      style: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    },
    vencido: {
      label: "Plazo 5 días hábiles vencido (a criterio de Secretaria/Juez)",
      style: "border-amber-500/30 bg-amber-500/10 text-amber-200",
    },
    bloqueado: {
      label: "Pago Voluntario Bloqueado por Descargo Activo",
      style: "border-red-500/30 bg-red-500/10 text-red-300",
    },
    "bloqueado-reincidencia": {
      label: "Pago Voluntario Bloqueado por Reincidencia (Art. 50)",
      style: "border-orange-500/30 bg-orange-500/10 text-orange-200",
    },
    "sin-notificacion": {
      label: "Pendiente de notificación",
      style: "border-zinc-700 bg-zinc-900 text-zinc-300",
    },
    acreditado: {
      label: "Allanado · Pago Voluntario Acreditado",
      style: "border-lime-500/30 bg-lime-500/10 text-lime-300",
    },
  }[payment.estado]

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(expediente.numero)
    } catch {
      /* iframe clipboard access may be restricted */
    }
    setCopied(true)
    toast.success(`N° ${expediente.numero} copiado`)
    window.setTimeout(() => setCopied(false), 1500)
  }

  const bajaEntrada = (entry: Actuacion, motivo: string) => {
    const snapshotAnterior = clonarActuacion(entry)
    onUpdateActuacion(entry.n, { baja: true, bajaMotivo: motivo })
    const lastDescargo =
      entry.tipo === "Descargo" && expediente.actuaciones.filter((item) => item.tipo === "Descargo" && !item.baja).length === 1
    const remainingFolios = expediente.actuaciones
      .filter((item) => item.n !== entry.n && !item.baja)
      .map((item) => item.fojaHasta ?? 0)
    const restoredFoja =
      entry.fojaHasta === expediente.foja ? Math.max(expediente.fojasBase ?? 0, ...remainingFolios) : expediente.foja

    onAction(
      {
        titulo: `Baja lógica de entrada #${entry.n}`,
        tipo: "Modificación",
        categoriaHistorial: "modificacion",
        descripcion: `Se marca como Baja lógica la entrada “${entry.titulo}” y se liberan sus fojas. Motivo: ${motivo}`,
      },
      {
        ...(entry.fojaHasta === expediente.foja ? { foja: restoredFoja } : {}),
        ...(lastDescargo
          ? {
              descargoActivo: false,
              estado:
                expediente.estado === "En Descargo"
                  ? expediente.notificacionFecha
                    ? "Notificado"
                    : "Caratulado"
                  : expediente.estado,
            }
          : {}),
      },
      {
        tipoCambio: "Baja Lógica de Entrada",
        razon: `Baja lógica de Entrada #${entry.n} (“${entry.titulo}”): ${motivo}`,
        resumenCambios: `Fojas ${entry.fojaDesde ?? "—"}–${entry.fojaHasta ?? "—"} liberadas. Se preserva snapshot de la versión anterior del documento.`,
        snapshotEntradaAnterior: snapshotAnterior,
      },
    )
    toast.success("Entrada marcada como Baja lógica y registrada en Auditoría de Versiones")
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        breadcrumb={["Expedientes", expediente.numero]}
        onBreadcrumbClick={(index) => index === 0 && onBack()}
        title={
          <span className="flex flex-wrap items-center gap-2">
            Expediente N° <span className="font-mono">{expediente.numero}</span>
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={copyNumber}
              aria-label="Copiar número de expediente"
              className="text-zinc-400 hover:text-white"
            >
              {copied ? <Check className="text-emerald-400" /> : <Copy />}
            </Button>
          </span>
        }
        subtitle={`Abierto el ${formatFecha(expediente.fechaCarga)} · ${expediente.actuaciones.length} movimientos registrados`}
        action={
          <div className="flex flex-wrap items-start gap-2.5">
            <Button variant="outline" className="h-11 border-zinc-700 bg-transparent" onClick={onBack}>
              <ArrowLeft /> Volver
            </Button>
            <div className="flex w-[256px] flex-col gap-1.5">
              <NuevaAccionMenu onSelect={setActive} archivado={archived} />
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={archived}
                  onClick={() => setEstadoDialogOpen(true)}
                  className="h-7 border-zinc-700 bg-zinc-900/70 px-2 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800 hover:text-white"
                >
                  <ArrowRightLeft className="size-3" /> Cambiar Estado
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={archived}
                  onClick={() => setPaseDialogOpen(true)}
                  className="h-7 border-zinc-700 bg-zinc-900/70 px-2 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800 hover:text-white"
                >
                  <MoveRight className="size-3" /> Pase de Área
                </Button>
              </div>
            </div>
          </div>
        }
      />

      {archived && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-200"
        >
          <ShieldAlert className="size-4" />
          Expediente en Archivo Definitivo — Modo Solo Lectura Permanente
        </div>
      )}

      {/* Badges de estado superior */}
      <div className="flex flex-wrap items-center gap-2">
        <EstadoBadge estado={expediente.estado} className="px-3 py-1 text-sm" />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-sm text-zinc-200">
          <MapPin className="size-3.5 text-rose-400" />
          {expediente.area}
          {expediente.responsableArea && <span className="text-xs text-zinc-400">· {expediente.responsableArea}</span>}
        </span>
        <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm", pagoBadge.style)}>
          <BadgePercent className="size-3.5" />
          <span>{pagoBadge.label}</span>
        </span>
        <button
          type="button"
          disabled={archived}
          onClick={() => {
            setNotaRevisionDraft(expediente.notaRevision ?? "")
            setRevisionDialogOpen(true)
          }}
          title={expediente.notaRevision || "Marcar o desmarcar este expediente como Requiere revisión (referencial)"}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50",
            expediente.requiereRevision
              ? "border-amber-500/50 bg-amber-500/15 font-medium text-amber-200 hover:bg-amber-500/25"
              : "border-zinc-700 bg-zinc-900/70 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200",
          )}
        >
          <Flag className="size-3.5" />
          <span>{expediente.requiereRevision ? "Requiere revisión" : "Marcar para revisión"}</span>
          {expediente.requiereRevision && expediente.notaRevision && (
            <span className="max-w-[200px] truncate text-xs text-amber-200/80">· {expediente.notaRevision}</span>
          )}
        </button>
      </div>

      {/* Tabs superiores del Expediente */}
      <Tabs value={activeTab} onValueChange={(v) => v && setActiveTab(v)} className="flex flex-col gap-5">
        <TabsList className="h-10 w-fit border border-zinc-800 bg-[#121215] p-1">
          <TabsTrigger value="detalle" className="px-4 text-sm data-active:bg-zinc-800 data-active:text-white">
            <Layers className="size-4" /> Detalle y Actuaciones
          </TabsTrigger>
          <TabsTrigger value="versiones" className="px-4 text-sm data-active:bg-zinc-800 data-active:text-white">
            <History className="size-4" /> Auditoría de Versiones
            <span className="ml-1 rounded-full bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] text-zinc-300">
              {expediente.versiones.length}
            </span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: DETALLE Y ACTUACIONES */}
        <TabsContent value="detalle" className="flex flex-col gap-6">
          {/* Contenedor demarcado que agrupa los bloques de datos con su botón unificado */}
          <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800/80 bg-[#111114] p-4 md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-400">Datos del Expediente</h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Modificá en un mismo formulario Carátula, Presunto Infractor, Bien vinculado, Artículos y Otros Involucrados.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={archived}
                onClick={() => setBloqueEditOpen(true)}
                className="border-blue-600/50 bg-blue-600/10 text-blue-200 hover:bg-blue-600/20 hover:text-white"
              >
                <PencilLine className="size-4" /> Editar Datos del Expediente
              </Button>
            </div>

            {/* Bloque 1: Autos Caratulados (3 columnas, con botón Imprimir Carátula, sin Sanción asignada ni botón Recaratular) */}
            <section aria-labelledby="autos-title" className="rounded-2xl border border-zinc-800 bg-[#18181b] p-5 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 id="autos-title" className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
                    Autos Caratulados
                  </h3>
                  <p className="mt-2 text-pretty text-lg font-semibold leading-snug text-white md:text-xl">
                    {expediente.caratula}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCaratulaPrintOpen(true)}
                  className="shrink-0 border-zinc-700 bg-transparent text-zinc-200 hover:bg-zinc-800 hover:text-white"
                >
                  <Printer className="size-4" /> Imprimir Carátula
                </Button>
              </div>
              <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-zinc-800 pt-5 sm:grid-cols-3">
                <InfoItem icon={User} label="Presunto Infractor">
                  <button
                    type="button"
                    onClick={() => setInfractorOpen(true)}
                    className="mt-0.5 inline-flex flex-col items-start rounded-lg border border-blue-800/60 bg-blue-950/30 px-2.5 py-1.5 text-left transition-colors hover:border-blue-600 hover:bg-blue-950/60"
                  >
                    <span className="font-medium text-blue-100">{expediente.infractor.nombre || "Sin identificar"}</span>
                    <span className="font-mono text-xs text-blue-300/80">
                      DNI/CUIT: {expediente.infractor.dni || "s/d"} · Ver datos
                    </span>
                  </button>
                </InfoItem>

                <InfoItem icon={MapPin} label="Bien vinculado">
                  {expediente.dominio || expediente.catastro ? (
                    <div className="flex flex-col gap-0.5">
                      {expediente.dominio && (
                        <span className="font-mono text-sm text-zinc-200">Patente: {expediente.dominio}</span>
                      )}
                      {expediente.catastro && (
                        <span className="font-mono text-sm text-zinc-200">Catastro: {expediente.catastro}</span>
                      )}
                    </div>
                  ) : (
                    <span className="text-zinc-400">Sin bien vinculado</span>
                  )}
                </InfoItem>

                <InfoItem icon={FileBadge} label="Acta Original Congelada">
                  <button
                    type="button"
                    onClick={() => setActaOpen(true)}
                    className="mt-0.5 inline-flex items-center gap-1.5 rounded-md border border-rose-800/60 bg-rose-950/40 px-2.5 py-1 font-mono text-sm text-rose-200 hover:border-rose-600 hover:text-white"
                  >
                    Acta {expediente.acta}
                  </button>
                </InfoItem>
              </dl>
            </section>

            {/* Bloques 2 y 3: Artículos/Sanciones y Otros Involucrados */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <SancionesCard expediente={expediente} role={role} onAction={onAction} />

              <section aria-labelledby="involucrados-title" className="rounded-2xl border border-zinc-800 bg-[#18181b] p-5">
                <div>
                  <h3 id="involucrados-title" className="text-base font-semibold text-white">
                    Otros Involucrados
                  </h3>
                  <p className="mt-1 text-xs text-zinc-500">
                    Terceros vinculados al expediente con rol en texto libre (separados del Presunto Infractor).
                  </p>
                </div>
                {expediente.otrosInvolucrados.length === 0 ? (
                  <p className="mt-4 rounded-xl border border-dashed border-zinc-800 p-4 text-sm text-zinc-500">
                    No hay otros involucrados registrados. Podés agregarlos desde “Editar Datos del Expediente”.
                  </p>
                ) : (
                  <ul className="mt-4 flex flex-col divide-y divide-zinc-800">
                    {expediente.otrosInvolucrados.map((person) => (
                      <li
                        key={person.id}
                        className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-zinc-100">{person.nombre}</span>
                          <span className="rounded-full border border-blue-500/25 bg-blue-500/10 px-2 py-0.5 text-[11px] text-blue-200">
                            {person.rol}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400">
                          DNI/CUIT {person.documento} · {person.domicilio}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>

          {/* Historial de Actuaciones Unificado */}
          <section aria-labelledby="historial-title" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="historial-title" className="text-xl font-semibold text-white">
                  Historial de Actuaciones
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Entradas documentales destacadas y registro compacto de cambios de estado, pases y modificaciones.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {/* Filtro discreto de 5 opciones */}
                <div
                  role="group"
                  aria-label="Filtrar historial de actuaciones"
                  className="flex flex-wrap items-center gap-0.5 rounded-lg border border-zinc-800/90 bg-zinc-900/60 p-0.5"
                >
                  {FILTROS_HISTORIAL.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      aria-pressed={filtroHistorial === f.key}
                      onClick={() => setFiltroHistorial(f.key)}
                      className={cn(
                        "rounded-md px-2.5 py-1 text-xs transition-colors",
                        filtroHistorial === f.key
                          ? "bg-zinc-800 font-medium text-zinc-100"
                          : "text-zinc-500 hover:text-zinc-300",
                      )}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {/* Conmutador Línea de tiempo / Tabla */}
                <div role="group" aria-label="Vista del historial" className="flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
                  <button
                    type="button"
                    aria-pressed={view === "timeline"}
                    onClick={() => setView("timeline")}
                    className={cn(
                      "rounded-md px-3 py-1 text-xs",
                      view === "timeline" ? "bg-zinc-700 text-white" : "text-zinc-400",
                    )}
                  >
                    Línea de tiempo
                  </button>
                  <button
                    type="button"
                    aria-pressed={view === "tabla"}
                    onClick={() => setView("tabla")}
                    className={cn(
                      "rounded-md px-3 py-1 text-xs",
                      view === "tabla" ? "bg-zinc-700 text-white" : "text-zinc-400",
                    )}
                  >
                    Tabla
                  </button>
                </div>
              </div>
            </div>

            <ActuacionesTimeline
              expediente={expediente}
              view={view}
              filtro={filtroHistorial}
              onAction={onAction}
              onUpdate={onUpdateActuacion}
              onBaja={bajaEntrada}
              onEdit={(entry) => setEditingEntry(entry)}
            />
          </section>
        </TabsContent>

        {/* TAB 2: AUDITORÍA DE VERSIONES */}
        <TabsContent value="versiones">
          <VersionesTab expediente={expediente} />
        </TabsContent>
      </Tabs>

      {/* Modales de + Nueva Entrada */}
      {ActiveDialog && (
        <ActiveDialog
          expediente={expediente}
          role={role}
          plantillas={plantillas}
          onClose={() => setActive(null)}
          onSubmit={(actuacion, patch, versionMeta) => {
            onAction(actuacion, patch, versionMeta)
            setActive(null)
            toast.success(`Entrada registrada: ${actuacion.titulo}`)
          }}
        />
      )}

      {/* Modal de Providencia sugerida tras Bloque Editable */}
      {providenciaRazon !== null && (
        <EntradaDialogBase
          expediente={expediente}
          role={role}
          plantillas={plantillas}
          initialCategory="Providencia"
          initialTitle="Providencia — Constancia de modificación"
          initialText={`COMUNA DE VILLA DEL PRADO\nJUZGADO DE FALTAS\n\nPROVIDENCIA — Expediente N° ${expediente.numero}\nAutos: ${expediente.caratula}\n\nTéngase presente la modificación efectuada en los datos del expediente.\nFundamento: ${providenciaRazon}\nAgréguese a las presentes actuaciones.`}
          onClose={() => setProvidenciaRazon(null)}
          onSubmit={(actuacion, patch, versionMeta) => {
            onAction(actuacion, patch, versionMeta)
            setProvidenciaRazon(null)
            toast.success("Providencia incorporada al expediente")
          }}
        />
      )}

      {/* Modal Cambiar Estado */}
      {estadoDialogOpen && (
        <CambiarEstadoDialog
          expediente={expediente}
          role={role}
          plantillas={plantillas}
          onClose={() => setEstadoDialogOpen(false)}
          onSubmit={(actuacion, patch, versionMeta) => {
            onAction(actuacion, patch, versionMeta)
            setEstadoDialogOpen(false)
            toast.success(`Estado actualizado a ${patch?.estado ?? expediente.estado}`)
          }}
        />
      )}

      {/* Modal Pase de Área */}
      {paseDialogOpen && (
        <PaseDialog
          expediente={expediente}
          role={role}
          plantillas={plantillas}
          onClose={() => setPaseDialogOpen(false)}
          onSubmit={(actuacion, patch, versionMeta) => {
            onAction(actuacion, patch, versionMeta)
            setPaseDialogOpen(false)
            toast.success(`Pase registrado hacia ${patch?.area ?? expediente.area}`)
          }}
        />
      )}

      {/* Modal Unificado de Bloque Editable + Popups Encadenados */}
      {bloqueEditOpen && (
        <BloqueEditableDialog
          expediente={expediente}
          padrones={padrones}
          onUpdatePadrones={onUpdatePadrones}
          open={bloqueEditOpen}
          onClose={() => setBloqueEditOpen(false)}
          onCommit={(actuacion, patch, versionMeta) => {
            onAction(actuacion, patch, versionMeta)
            toast.success("Datos del expediente actualizados y versionados")
          }}
          onOpenProvidencia={(razon) => setProvidenciaRazon(razon)}
        />
      )}

      {/* Modal de Edición de Entrada Documental Activa */}
      {editingEntry && (
        <EntradaDialogBase
          expediente={expediente}
          role={role}
          plantillas={plantillas}
          editingEntry={editingEntry}
          initialCategory={editingEntry.categoriaDocumental ?? "Providencia"}
          initialTitle={editingEntry.titulo}
          initialText={editingEntry.descripcion}
          onClose={() => setEditingEntry(null)}
          onSubmit={(actuacion, patch) => {
            const snapshotAnterior = clonarActuacion(editingEntry)
            const mergedAdjuntos =
              actuacion.adjuntos && actuacion.adjuntos.length > 0
                ? [...(editingEntry.adjuntos ?? []), ...actuacion.adjuntos]
                : editingEntry.adjuntos
            onUpdateActuacion(editingEntry.n, {
              titulo: actuacion.titulo,
              tipo: actuacion.tipo,
              categoriaDocumental: actuacion.categoriaDocumental,
              descripcion: actuacion.descripcion,
              fojaDesde: actuacion.fojaDesde,
              fojaHasta: actuacion.fojaHasta,
              ...(mergedAdjuntos ? { adjuntos: mergedAdjuntos } : {}),
            })
            const wasDescargo = editingEntry.categoriaDocumental === "Descargo"
            const isNowDescargo = actuacion.categoriaDocumental === "Descargo"
            const otherDescargo = expediente.actuaciones.some(
              (a) => a.n !== editingEntry.n && !a.baja && a.categoriaDocumental === "Descargo",
            )
            const descargoPatch: Partial<Expediente> =
              isNowDescargo && !wasDescargo
                ? {
                    descargoActivo: true,
                    ...(expediente.estado === "Caratulado" || expediente.estado === "Notificado"
                      ? { estado: "En Descargo" }
                      : {}),
                  }
                : wasDescargo && !isNowDescargo && !otherDescargo
                  ? { descargoActivo: false }
                  : {}
            onAction(
              {
                titulo: `Edición de entrada documental #${editingEntry.n}`,
                tipo: "Modificación",
                categoriaHistorial: "modificacion",
                descripcion: `Se actualizaron los datos/fojas de la entrada #${editingEntry.n} (“${actuacion.titulo}”, fojas ${actuacion.fojaDesde}–${actuacion.fojaHasta}).`,
              },
              { ...patch, ...descargoPatch },
              {
                tipoCambio: "Edición de Entrada",
                razon: `Edición de Entrada #${editingEntry.n} (“${editingEntry.titulo}” → “${actuacion.titulo}”).`,
                resumenCambios: `Categoría: ${editingEntry.categoriaDocumental ?? "—"} → ${actuacion.categoriaDocumental ?? "—"} · Fojas: ${editingEntry.fojaDesde ?? "—"}–${editingEntry.fojaHasta ?? "—"} → ${actuacion.fojaDesde ?? "—"}–${actuacion.fojaHasta ?? "—"}${actuacion.adjuntos?.length ? ` · +${actuacion.adjuntos.length} adjunto(s)` : ""}`,
                snapshotEntradaAnterior: snapshotAnterior,
              },
            )
            setEditingEntry(null)
            toast.success(`Entrada #${editingEntry.n} actualizada y versionada`)
          }}
        />
      )}

      {/* Modal de Marcador Referencial: Requiere revisión */}
      <Dialog open={revisionDialogOpen} onOpenChange={setRevisionDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Flag className="size-4 text-amber-400" />
              Marcador referencial: Requiere revisión
            </DialogTitle>
            <DialogDescription>
              Indicador visual independiente del estado procesal ({expediente.estado}). No bloquea Pago Voluntario ni genera versión.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="nota-revision" className="text-zinc-300">
              Nota breve para el equipo (opcional)
            </Label>
            <Input
              id="nota-revision"
              value={notaRevisionDraft}
              onChange={(e) => setNotaRevisionDraft(e.target.value)}
              placeholder="Ej. Verificar prueba adjunta / Para vista del Juez"
              className="border-zinc-700 bg-[#0e0e11]"
            />
          </div>
          <DialogFooter className="flex-wrap gap-2">
            {expediente.requiereRevision && (
              <Button
                variant="outline"
                className="border-zinc-700 bg-transparent text-zinc-300"
                onClick={() => {
                  onToggleRevision(false, "")
                  setRevisionDialogOpen(false)
                  toast.success("Marcador 'Requiere revisión' desactivado")
                }}
              >
                Quitar marca
              </Button>
            )}
            <Button
              className="bg-amber-600 text-white hover:bg-amber-700"
              onClick={() => {
                onToggleRevision(true, notaRevisionDraft.trim() || undefined)
                setRevisionDialogOpen(false)
                toast.success("Expediente marcado con 'Requiere revisión'")
              }}
            >
              <Flag className="size-4" /> {expediente.requiereRevision ? "Actualizar nota" : "Marcar Requiere revisión"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de datos del Presunto Infractor */}
      <Dialog open={infractorOpen} onOpenChange={setInfractorOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Presunto Infractor</DialogTitle>
            <DialogDescription>Datos registrados en el expediente (para editarlos usá “Editar Datos del Expediente”).</DialogDescription>
          </DialogHeader>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-sm">
            <dt className="text-zinc-500">Nombre / Razón Social</dt>
            <dd className="font-medium text-white">{expediente.infractor.nombre || "Sin identificar"}</dd>
            <dt className="text-zinc-500">DNI / CUIT</dt>
            <dd className="font-mono text-zinc-200">{expediente.infractor.dni || "No informado"}</dd>
            <dt className="text-zinc-500">Domicilio</dt>
            <dd className="text-zinc-200">{expediente.infractor.domicilio || "No informado"}</dd>
            <dt className="text-zinc-500">Teléfono</dt>
            <dd className="text-zinc-300">{expediente.infractor.telefono || "No informado"}</dd>
            <dt className="text-zinc-500">Email</dt>
            <dd className="text-zinc-300">{expediente.infractor.email || "No informado"}</dd>
          </dl>
        </DialogContent>
      </Dialog>

      {/* Modal de Acta Original Congelada */}
      <Dialog open={actaOpen} onOpenChange={setActaOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Acta Original {expediente.acta}</DialogTitle>
            <DialogDescription>Congelada — Solo Lectura (espejo inmutable del acta física)</DialogDescription>
          </DialogHeader>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <dt className="text-zinc-500">Fecha</dt>
            <dd>{formatFecha(expediente.fechaCarga)}</dd>
            <dt className="text-zinc-500">Artículos</dt>
            <dd>{formatArticulosResumen(expediente)}</dd>
            <dt className="text-zinc-500">Presunto Infractor</dt>
            <dd>
              {expediente.infractor.nombre} · {expediente.infractor.dni}
            </dd>
            <dt className="text-zinc-500">Bien vinculado</dt>
            <dd>{expediente.dominio ?? expediente.catastro ?? "Sin bien vinculado"}</dd>
          </dl>
        </DialogContent>
      </Dialog>
      {/* Modal de Vista Previa e Impresión de Carátula Oficial */}
      <CaratulaPrintDialog expediente={expediente} open={caratulaPrintOpen} onOpenChange={setCaratulaPrintOpen} />
    </div>
  )
}

function InfoItem({ icon: Icon, label, children }: { icon: typeof User; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-zinc-800/80">
        <Icon className="size-4 text-zinc-400" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-zinc-500">{label}</dt>
        <dd className="mt-0.5 text-sm">{children}</dd>
      </div>
    </div>
  )
}
