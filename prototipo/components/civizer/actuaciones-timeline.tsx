"use client"

import { useMemo, useRef, useState } from "react"
import {
  Archive,
  ArchiveX,
  ArrowRightLeft,
  BadgePercent,
  Camera,
  Check,
  Download,
  Eye,
  FileSpreadsheet,
  FileSignature,
  FileText,
  FolderInput,
  Gavel,
  ImageIcon,
  Mail,
  MessageSquareText,
  MoveRight,
  Paperclip,
  Pencil,
  PencilLine,
  Scale,
  ScrollText,
  Trash2,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  CANALES_DILIGENCIAMIENTO,
  clonarActuacion,
  formatFecha,
  type Actuacion,
  type Adjunto,
  type CanalDiligenciamiento,
  type CategoriaHistorial,
  type Expediente,
  type TipoActuacion,
} from "@/lib/expedientes"
import { buildPdf, downloadBlob } from "@/lib/pdf"
import { cn } from "@/lib/utils"
import type { ActionSubmit } from "./action-dialogs"

export type FiltroHistorial = "todo" | CategoriaHistorial

export const FILTROS_HISTORIAL: { key: FiltroHistorial; label: string }[] = [
  { key: "todo", label: "Todo" },
  { key: "entrada", label: "Entradas documentales" },
  { key: "estado", label: "Cambios de estado" },
  { key: "pase", label: "Pases" },
  { key: "modificacion", label: "Modificaciones" },
]

const TAMANO_MAXIMO_BYTES = 10 * 1024 * 1024 // 10 MB (014_ArchivosAdjuntos)

const META: Record<TipoActuacion, { icon: LucideIcon; color: string }> = {
  Caratulación: { icon: FolderInput, color: "text-zinc-300 bg-zinc-800 ring-zinc-700" },
  Prueba: { icon: Camera, color: "text-sky-300 bg-sky-950 ring-sky-800" },
  Notificación: { icon: Mail, color: "text-cyan-300 bg-cyan-950 ring-cyan-800" },
  Descargo: { icon: MessageSquareText, color: "text-amber-300 bg-amber-950 ring-amber-800" },
  Pase: { icon: MoveRight, color: "text-blue-300 bg-blue-950/70 ring-blue-900" },
  Decreto: { icon: ScrollText, color: "text-indigo-300 bg-indigo-950 ring-indigo-800" },
  Providencia: { icon: FileSignature, color: "text-sky-300 bg-sky-950 ring-sky-800" },
  Sentencia: { icon: Gavel, color: "text-violet-300 bg-violet-950 ring-violet-800" },
  Recurso: { icon: Scale, color: "text-fuchsia-300 bg-fuchsia-950 ring-fuchsia-800" },
  Archivo: { icon: Archive, color: "text-emerald-300 bg-emerald-950 ring-emerald-800" },
  General: { icon: FileText, color: "text-rose-300 bg-rose-950 ring-rose-800" },
  "Control de Trámites": { icon: PencilLine, color: "text-zinc-300 bg-zinc-900 ring-zinc-700" },
  "Cambio de Estado": { icon: ArrowRightLeft, color: "text-zinc-300 bg-zinc-900 ring-zinc-700" },
  Modificación: { icon: PencilLine, color: "text-zinc-300 bg-zinc-900 ring-zinc-700" },
  Pago: { icon: BadgePercent, color: "text-lime-300 bg-lime-950 ring-lime-800" },
}

const CATEGORIA_TAG: Record<CategoriaHistorial, string> = {
  entrada: "Entrada documental",
  estado: "Cambio de estado",
  pase: "Pase de área",
  modificacion: "Modificación",
}

type TimelineProps = {
  expediente: Expediente
  view: "timeline" | "tabla"
  filtro: FiltroHistorial
  onAction: ActionSubmit
  onUpdate: (n: number, patch: Partial<Actuacion>) => void
  onBaja: (entry: Actuacion, motivo: string) => void
  onEdit: (entry: Actuacion) => void
}

function addBusinessDays(date: string, days: number) {
  const result = new Date(`${date}T12:00:00Z`)
  let count = 0
  while (count < days) {
    result.setUTCDate(result.getUTCDate() + 1)
    if (result.getUTCDay() !== 0 && result.getUTCDay() !== 6) count++
  }
  return result.toISOString().slice(0, 10)
}

function inferAdjuntoTipo(filename: string): Adjunto["tipo"] {
  const ext = filename.split(".").pop()?.toLowerCase() ?? ""
  if (["png", "jpg", "jpeg", "webp", "gif"].includes(ext)) return "img"
  if (["xls", "xlsx", "csv"].includes(ext)) return "xls"
  if (["doc", "docx"].includes(ext)) return "doc"
  return "pdf"
}

function downloadAttachment(file: Adjunto, entry: Actuacion, expediente: Expediente) {
  if (file.src) {
    const anchor = document.createElement("a")
    anchor.href = file.src
    anchor.download = file.nombre
    anchor.click()
    return
  }
  downloadBlob(
    buildPdf(
      `Expediente ${expediente.numero} - ${entry.titulo}`,
      `${expediente.caratula}\n\n${entry.titulo}\n${formatFecha(entry.fecha, true)}\n\n${entry.descripcion}`,
    ),
    file.nombre,
  )
}

export function ActuacionesTimeline({ expediente, view, filtro, onAction, onUpdate, onBaja, onEdit }: TimelineProps) {
  const [bajaEntry, setBajaEntry] = useState<Actuacion | null>(null)
  const [bajaReason, setBajaReason] = useState("")

  // Cédula (actualizar o rectificar)
  const [cedulaEntry, setCedulaEntry] = useState<Actuacion | null>(null)
  const [cedulaMode, setCedulaMode] = useState<"Notificada" | "No Entregada">("Notificada")
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().slice(0, 10))
  const [fechaIntento, setFechaIntento] = useState(new Date().toISOString().slice(0, 10))
  const [canal, setCanal] = useState<CanalDiligenciamiento>("Oficial Notificador")
  const [obsDiligenciamiento, setObsDiligenciamiento] = useState("")
  const [deliveryReason, setDeliveryReason] = useState("")
  const [rectifyReason, setRectifyReason] = useState("")
  const [passToNotificado, setPassToNotificado] = useState(true)

  // Gestión / Vista previa de adjunto individual
  const [previewTarget, setPreviewTarget] = useState<{ entry: Actuacion; index: number } | null>(null)
  const [adjDescDraft, setAdjDescDraft] = useState("")
  const [adjBajaMotivo, setAdjBajaMotivo] = useState("")
  const [confirmAdjBaja, setConfirmAdjBaja] = useState(false)

  // Carga de adjunto en entrada existente
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [attachTargetEntry, setAttachTargetEntry] = useState<Actuacion | null>(null)

  const archived = expediente.estado === "Archivo Definitivo"
  const isRectification = Boolean(
    cedulaEntry?.estadoCedula === "Notificada" || cedulaEntry?.estadoCedula === "No Entregada",
  )

  const filteredActuaciones = useMemo(() => {
    if (filtro === "todo") return expediente.actuaciones
    return expediente.actuaciones.filter((entry) => entry.categoriaHistorial === filtro)
  }, [expediente.actuaciones, filtro])

  const openCedulaModal = (entry: Actuacion) => {
    setCedulaEntry(entry)
    setCedulaMode(entry.estadoCedula === "No Entregada" ? "No Entregada" : "Notificada")
    setEffectiveDate(new Date().toISOString().slice(0, 10))
    setFechaIntento(entry.fechaIntentoNoEntrega ?? new Date().toISOString().slice(0, 10))
    setCanal(entry.canalDiligenciamiento ?? "Oficial Notificador")
    setObsDiligenciamiento(entry.observacionesDiligenciamiento ?? "")
    setDeliveryReason("")
    setRectifyReason("")
    setPassToNotificado(entry.estadoCedula === "Emitida")
  }

  const emitStatus = () => {
    if (!cedulaEntry) return
    if (isRectification && !rectifyReason.trim()) return

    const snapshotAnterior = clonarActuacion(cedulaEntry)
    const rectPrefix = isRectification ? `[RECTIFICACIÓN · Motivo: ${rectifyReason.trim()}]\n` : ""
    const obsLine = obsDiligenciamiento.trim() ? `\nReceptor / Observaciones: ${obsDiligenciamiento.trim()}` : ""

    if (cedulaMode === "Notificada") {
      const due = addBusinessDays(effectiveDate, 5)
      onUpdate(cedulaEntry.n, {
        estadoCedula: "Notificada",
        canalDiligenciamiento: canal,
        observacionesDiligenciamiento: obsDiligenciamiento.trim() || undefined,
      })
      onAction(
        {
          titulo: isRectification ? "Rectificación de Cédula (Notificada)" : "Cédula Notificada",
          tipo: "Cambio de Estado",
          categoriaHistorial: "estado",
          estadoCedula: "Notificada",
          canalDiligenciamiento: canal,
          observacionesDiligenciamiento: obsDiligenciamiento.trim() || undefined,
          descripcion: `${rectPrefix}Canal: ${canal}. Fecha efectiva: ${formatFecha(effectiveDate)}. Plazo de 5 días hábiles hasta ${formatFecha(due)}.${passToNotificado ? " Expediente actualizado a Notificado." : ""}${obsLine}`,
        },
        {
          notificacionFecha: effectiveDate,
          ...(passToNotificado ? { estado: "Notificado" } : {}),
        },
        {
          tipoCambio: "Edición de Entrada",
          razon: `${isRectification ? "Rectificación" : "Actualización"} de cédula en Entrada #${cedulaEntry.n} (${cedulaEntry.estadoCedula ?? "Emitida"} → Notificada).`,
          resumenCambios: `Canal: ${canal} · Fecha efectiva: ${formatFecha(effectiveDate)}.${isRectification ? ` Motivo: ${rectifyReason.trim()}` : ""}`,
          snapshotEntradaAnterior: snapshotAnterior,
        },
      )
    } else {
      onUpdate(cedulaEntry.n, {
        estadoCedula: "No Entregada",
        canalDiligenciamiento: canal,
        fechaIntentoNoEntrega: fechaIntento,
        observacionesDiligenciamiento: obsDiligenciamiento.trim() || undefined,
      })
      onAction(
        {
          titulo: isRectification ? "Rectificación de Cédula (No Entregada)" : "Cédula No Entregada",
          tipo: "Modificación",
          categoriaHistorial: "modificacion",
          estadoCedula: "No Entregada",
          canalDiligenciamiento: canal,
          fechaIntentoNoEntrega: fechaIntento,
          observacionesDiligenciamiento: obsDiligenciamiento.trim() || undefined,
          descripcion: `${rectPrefix}Canal: ${canal}. Fecha de intento: ${formatFecha(fechaIntento)}. Motivo de devolución: ${deliveryReason.trim()}${obsLine}`,
        },
        undefined,
        {
          tipoCambio: "Edición de Entrada",
          razon: `${isRectification ? "Rectificación" : "Actualización"} de cédula en Entrada #${cedulaEntry.n} (${cedulaEntry.estadoCedula ?? "Emitida"} → No Entregada).`,
          resumenCambios: `Canal: ${canal} · Intento: ${formatFecha(fechaIntento)} · Motivo: ${deliveryReason.trim()}`,
          snapshotEntradaAnterior: snapshotAnterior,
        },
      )
    }
    setCedulaEntry(null)
    setPassToNotificado(true)
    setDeliveryReason("")
    setRectifyReason("")
  }

  const openAttachmentModal = (entry: Actuacion, index: number) => {
    const file = entry.adjuntos?.[index]
    if (!file) return
    setPreviewTarget({ entry, index })
    setAdjDescDraft(file.descripcion ?? "")
    setAdjBajaMotivo("")
    setConfirmAdjBaja(false)
  }

  const saveAttachmentDescription = () => {
    if (!previewTarget) return
    const { entry, index } = previewTarget
    const snapshotAnterior = clonarActuacion(entry)
    const list = [...(entry.adjuntos ?? [])]
    const current = list[index]
    if (!current) return
    list[index] = { ...current, descripcion: adjDescDraft.trim() || undefined }
    onUpdate(entry.n, { adjuntos: list })
    onAction(
      {
        titulo: `Descripción de adjunto actualizada (#${entry.n})`,
        tipo: "Modificación",
        categoriaHistorial: "modificacion",
        descripcion: `Archivo: ${current.nombre}. Nueva descripción: ${adjDescDraft.trim() || "(vacía)"}.`,
      },
      undefined,
      {
        tipoCambio: "Adjunto en Entrada",
        razon: `Actualización de descripción de adjunto “${current.nombre}” en Entrada #${entry.n}.`,
        resumenCambios: `Descripción: “${current.descripcion || "(vacía)"}” → “${adjDescDraft.trim() || "(vacía)"}”.`,
        snapshotEntradaAnterior: snapshotAnterior,
      },
    )
    toast.success("Descripción del adjunto guardada y versionada")
    setPreviewTarget({ entry: { ...entry, adjuntos: list }, index })
  }

  const bajaAttachment = () => {
    if (!previewTarget || !adjBajaMotivo.trim()) return
    const { entry, index } = previewTarget
    const snapshotAnterior = clonarActuacion(entry)
    const list = [...(entry.adjuntos ?? [])]
    const current = list[index]
    if (!current) return
    list[index] = { ...current, estado: "Baja", motivoBaja: adjBajaMotivo.trim() }
    onUpdate(entry.n, { adjuntos: list })
    onAction(
      {
        titulo: `Baja Lógica de adjunto en Entrada #${entry.n}`,
        tipo: "Modificación",
        categoriaHistorial: "modificacion",
        descripcion: `Archivo dado de baja: ${current.nombre}. Motivo: ${adjBajaMotivo.trim()}`,
      },
      undefined,
      {
        tipoCambio: "Adjunto en Entrada",
        razon: `Baja Lógica de adjunto “${current.nombre}” en Entrada #${entry.n}: ${adjBajaMotivo.trim()}`,
        resumenCambios: `El archivo pasó de Activo a Baja Lógica. Se conserva snapshot de la versión anterior del documento.`,
        snapshotEntradaAnterior: snapshotAnterior,
      },
    )
    toast.success("Adjunto marcado como Baja Lógica y versionado")
    setPreviewTarget(null)
    setConfirmAdjBaja(false)
    setAdjBajaMotivo("")
  }

  const triggerAttachFile = (entry: Actuacion) => {
    setAttachTargetEntry(entry)
    fileInputRef.current?.click()
  }

  const handleFileInputChange = (files: FileList | null) => {
    if (!files || files.length === 0 || !attachTargetEntry) return
    const entry = attachTargetEntry
    const snapshotAnterior = clonarActuacion(entry)
    const accepted: Adjunto[] = []
    const rejected: string[] = []
    const readPromises: Promise<void>[] = []

    Array.from(files).forEach((f) => {
      if (f.size > TAMANO_MAXIMO_BYTES) {
        rejected.push(`${f.name} (supera 10 MB)`)
        return
      }
      readPromises.push(
        new Promise((resolve) => {
          const reader = new FileReader()
          reader.onload = () => {
            accepted.push({
              id: `adj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              nombre: f.name,
              tipo: inferAdjuntoTipo(f.name),
              src: typeof reader.result === "string" ? reader.result : undefined,
              estado: "Activo",
              tamanoBytes: f.size,
            })
            resolve()
          }
          reader.onerror = () => resolve()
          reader.readAsDataURL(f)
        }),
      )
    })

    Promise.all(readPromises).then(() => {
      if (rejected.length > 0) {
        toast.error(`Archivos rechazados (límite 10 MB): ${rejected.join(", ")}`)
      }
      if (accepted.length > 0) {
        const nextAdjuntos = [...(entry.adjuntos ?? []), ...accepted]
        onUpdate(entry.n, { adjuntos: nextAdjuntos })
        onAction(
          {
            titulo: `Adjunto incorporado en Entrada #${entry.n}`,
            tipo: "Modificación",
            categoriaHistorial: "modificacion",
            descripcion: `Se incorporaron ${accepted.length} archivo(s) a "${entry.titulo}": ${accepted.map((a) => a.nombre).join(", ")}.`,
          },
          undefined,
          {
            tipoCambio: "Adjunto en Entrada",
            razon: `Incorporación de ${accepted.length} adjunto(s) en Entrada #${entry.n} (“${entry.titulo}”).`,
            resumenCambios: `Archivos agregados: ${accepted.map((a) => a.nombre).join(", ")}. Adjuntos previos: ${(entry.adjuntos ?? []).length}.`,
            snapshotEntradaAnterior: snapshotAnterior,
          },
        )
        toast.success(`${accepted.length} adjunto(s) agregado(s) y registrado(s) en Auditoría de Versiones`)
      }
      setAttachTargetEntry(null)
      if (fileInputRef.current) fileInputRef.current.value = ""
    })
  }

  const activePreviewFile = previewTarget ? previewTarget.entry.adjuntos?.[previewTarget.index] : undefined

  const content =
    filteredActuaciones.length === 0 ? (
      <div className="rounded-xl border border-dashed border-zinc-800 bg-[#121215] px-4 py-10 text-center text-sm text-zinc-500">
        No hay movimientos registrados para el filtro seleccionado.
      </div>
    ) : view === "tabla" ? (
      <div className="overflow-x-auto rounded-xl border border-zinc-800">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-zinc-900 text-zinc-400">
            <tr>
              <th className="p-3">#</th>
              <th className="p-3">Título</th>
              <th className="p-3">Categoría</th>
              <th className="p-3">Fojas</th>
              <th className="p-3">Fecha</th>
              <th className="p-3">Estado</th>
            </tr>
          </thead>
          <tbody>
            {filteredActuaciones.map((entry) => {
              const isDoc = entry.categoriaHistorial === "entrada"
              return (
                <tr
                  key={entry.n}
                  className={cn(
                    "border-t border-zinc-800",
                    entry.baja && "opacity-50",
                    !isDoc && "bg-zinc-950/40 text-zinc-400",
                  )}
                >
                  <td className="p-3 font-mono text-xs">{entry.n}</td>
                  <td className={cn("p-3", isDoc ? "font-medium text-zinc-100" : "text-xs", entry.baja && "line-through")}>
                    {entry.titulo}
                  </td>
                  <td className="p-3 text-xs">{entry.categoriaDocumental ?? CATEGORIA_TAG[entry.categoriaHistorial]}</td>
                  <td className="p-3 text-xs">
                    {entry.fojaDesde != null
                      ? `Fojas ${entry.fojaDesde}${entry.fojaHasta && entry.fojaHasta !== entry.fojaDesde ? `–${entry.fojaHasta}` : ""}`
                      : "—"}
                  </td>
                  <td className="p-3 font-mono text-xs">{formatFecha(entry.fecha, true)}</td>
                  <td className="p-3 text-xs">{entry.baja ? "Baja" : entry.estadoCedula ?? "Activa"}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    ) : (
      <ol className="relative flex flex-col gap-3">
        {filteredActuaciones.map((entry, index) => {
          const { icon: Icon, color } = META[entry.tipo] ?? META.General
          const isDoc = entry.categoriaHistorial === "entrada"
          const canEditOrBaja = isDoc && !entry.esCaratulacionInicial && !entry.baja && !archived
          const attachments = entry.adjuntos ?? []

          // Eventos de Cambio de Estado, Pases y Modificaciones: compactos y discretos
          if (!isDoc) {
            return (
              <li key={entry.n} className="relative flex items-stretch gap-3">
                <div className="flex w-10 shrink-0 flex-col items-center">
                  <span
                    className={cn(
                      "z-10 mt-1.5 flex size-7 shrink-0 items-center justify-center rounded-full ring-1",
                      color,
                    )}
                  >
                    <Icon className="size-3.5" />
                  </span>
                  {index !== filteredActuaciones.length - 1 && <span className="mt-1 w-px flex-1 bg-zinc-800/80" />}
                </div>
                <article
                  className={cn(
                    "flex flex-1 flex-col gap-1 rounded-xl border border-zinc-800/70 bg-[#0e0e11] px-3.5 py-2.5 text-xs",
                    entry.nueva && "border-zinc-700 bg-zinc-900/60",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-zinc-800/80 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-zinc-400">
                        {CATEGORIA_TAG[entry.categoriaHistorial]}
                      </span>
                      <span className="font-medium text-zinc-200">{entry.titulo}</span>
                      {entry.responsable && (
                        <span className="text-[11px] text-zinc-400">· Resp.: {entry.responsable}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                      <span>{entry.usuario}</span>
                      <span>·</span>
                      <time dateTime={entry.fecha} className="font-mono">
                        {formatFecha(entry.fecha, true)}
                      </time>
                    </div>
                  </div>
                  <p className="whitespace-pre-line text-zinc-400">{entry.descripcion}</p>
                </article>
              </li>
            )
          }

          // Entradas Documentales: tarjetas protagonistas completas
          return (
            <li key={entry.n} className="relative flex gap-3">
              <div className="flex w-10 shrink-0 flex-col items-center">
                <span className={cn("z-10 flex size-10 shrink-0 items-center justify-center rounded-full ring-1", color)}>
                  <Icon className="size-4" />
                </span>
                {index !== filteredActuaciones.length - 1 && <span className="mt-1 w-px flex-1 bg-zinc-800" />}
              </div>
              <article
                className={cn(
                  "mb-1 flex-1 rounded-2xl border border-zinc-800 bg-[#151519] p-4 md:p-5",
                  entry.nueva && "border-rose-800/70 ring-1 ring-rose-800/40",
                  entry.baja && "border-zinc-800 opacity-60",
                )}
              >
                <header className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-zinc-800 px-2 py-0.5 font-mono text-xs text-zinc-300">
                        Entrada #{entry.n}
                      </span>
                      {entry.categoriaDocumental && (
                        <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-xs text-blue-200">
                          {entry.categoriaDocumental}
                        </span>
                      )}
                      {entry.baja && (
                        <span className="rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 text-xs text-red-300">
                          Baja
                        </span>
                      )}
                      {entry.estadoCedula && (
                        <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-xs text-cyan-200">
                          Cédula: {entry.estadoCedula}
                        </span>
                      )}
                      {entry.fojaDesde != null && (
                        <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-xs text-zinc-300">
                          Fojas {entry.fojaDesde}
                          {entry.fojaHasta !== entry.fojaDesde ? `–${entry.fojaHasta}` : ""}
                        </span>
                      )}
                    </div>
                    <h3 className={cn("mt-2 text-lg font-semibold text-white", entry.baja && "line-through")}>
                      {entry.titulo}
                    </h3>
                  </div>
                  <time dateTime={entry.fecha} className="font-mono text-xs text-zinc-400">
                    {formatFecha(entry.fecha, true)}
                  </time>
                </header>

                <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-400">
                  <div className="flex gap-1">
                    <dt>Usuario:</dt>
                    <dd className="text-zinc-200">{entry.usuario}</dd>
                  </div>
                  <div className="flex gap-1">
                    <dt>Tipo:</dt>
                    <dd className="text-zinc-200">{entry.tipo}</dd>
                  </div>
                  {entry.via && (
                    <div className="flex gap-1">
                      <dt>Vía:</dt>
                      <dd className="text-zinc-200">{entry.via}</dd>
                    </div>
                  )}
                  {entry.canalDiligenciamiento && (
                    <div className="flex gap-1">
                      <dt>Canal:</dt>
                      <dd className="text-cyan-200">{entry.canalDiligenciamiento}</dd>
                    </div>
                  )}
                  {entry.fechaIntentoNoEntrega && (
                    <div className="flex gap-1">
                      <dt>Intento:</dt>
                      <dd className="text-amber-200">{formatFecha(entry.fechaIntentoNoEntrega)}</dd>
                    </div>
                  )}
                </dl>

                {entry.observacionesDiligenciamiento && (
                  <p className="mt-1.5 text-xs text-cyan-200/80">
                    Diligenciamiento: {entry.observacionesDiligenciamiento}
                  </p>
                )}

                <p className={cn("mt-3 whitespace-pre-line text-pretty text-sm leading-relaxed text-zinc-300", entry.baja && "line-through")}>
                  {entry.descripcion}
                </p>

                {entry.bajaMotivo && <p className="mt-2 text-xs text-red-300">Motivo de baja: {entry.bajaMotivo}</p>}

                {attachments.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {attachments.map((file, idx) => {
                      const isFileBaja = file.estado === "Baja"
                      const FileIcon =
                        file.tipo === "img" ? ImageIcon : file.tipo === "xls" ? FileSpreadsheet : FileText
                      return (
                        <button
                          key={file.id ?? `${file.nombre}-${idx}`}
                          type="button"
                          onClick={() => openAttachmentModal(entry, idx)}
                          className={cn(
                            "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition-colors",
                            isFileBaja
                              ? "border-red-900/50 bg-red-950/20 text-zinc-500 line-through"
                              : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-blue-600",
                          )}
                          title={
                            isFileBaja
                              ? `Baja Lógica: ${file.motivoBaja ?? "sin motivo"}`
                              : file.descripcion || "Ver / gestionar adjunto"
                          }
                        >
                          <FileIcon className={cn("size-4", isFileBaja ? "text-zinc-500" : "text-rose-400")} />
                          <span>{file.nombre}</span>
                          {isFileBaja ? (
                            <span className="rounded bg-red-950 px-1.5 py-0.5 text-[10px] text-red-300 no-underline">
                              Baja
                            </span>
                          ) : (
                            <Eye className="size-3.5 text-zinc-400" />
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}

                {!archived && !entry.baja && (entry.estadoCedula || canEditOrBaja) && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/70 pt-3">
                    <div className="flex items-center gap-1.5">
                      {canEditOrBaja && (
                        <>
                          <IconActionButton
                            label="Editar"
                            icon={Pencil}
                            onClick={() => onEdit(entry)}
                          />
                          <IconActionButton
                            label="Adjuntar"
                            icon={Paperclip}
                            onClick={() => triggerAttachFile(entry)}
                          />
                          <IconActionButton
                            label="Dar de baja lógica"
                            icon={ArchiveX}
                            danger
                            onClick={() => {
                              setBajaEntry(entry)
                              setBajaReason("")
                            }}
                          />
                        </>
                      )}
                    </div>
                    {entry.estadoCedula && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-cyan-800/60 bg-transparent text-cyan-200"
                        onClick={() => openCedulaModal(entry)}
                      >
                        {entry.estadoCedula === "Emitida" ? "Actualizar cédula" : "Rectificar cédula"}
                      </Button>
                    )}
                  </div>
                )}
              </article>
            </li>
          )
        })}
      </ol>
    )

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpeg,.jpg"
        className="hidden"
        onChange={(event) => handleFileInputChange(event.target.files)}
      />

      {content}

      {/* Modal Baja Lógica de Entrada */}
      <Dialog open={Boolean(bajaEntry)} onOpenChange={(open) => !open && setBajaEntry(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dar de Baja Lógica</DialogTitle>
            <DialogDescription>
              La entrada documental no se elimina. Se marca como Baja y sus fojas quedan liberadas y disponibles nuevamente.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="baja-motivo">Motivo obligatorio</Label>
            <Textarea
              id="baja-motivo"
              value={bajaReason}
              onChange={(event) => setBajaReason(event.target.value)}
              rows={3}
              className="border-zinc-700 bg-[#0e0e11]"
              required
            />
          </div>
          <DialogFooter>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setBajaEntry(null)}>
              Cancelar
            </Button>
            <Button
              className="bg-blue-600 text-white hover:bg-blue-700"
              disabled={!bajaReason.trim()}
              onClick={() => {
                if (bajaEntry && bajaReason.trim()) onBaja(bajaEntry, bajaReason.trim())
                setBajaEntry(null)
              }}
            >
              Confirmar baja
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Actualizar / Rectificar Cédula */}
      <Dialog open={Boolean(cedulaEntry)} onOpenChange={(open) => !open && setCedulaEntry(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{isRectification ? "Rectificar Estado de Cédula" : "Estado de Cédula"}</DialogTitle>
            <DialogDescription>
              {isRectification
                ? `Estado actual: ${cedulaEntry?.estadoCedula}. Toda rectificación exige motivo y queda asentada en el historial.`
                : "El registro de diligenciamiento físico queda en el historial de actuaciones."}
            </DialogDescription>
          </DialogHeader>

          <div className="flex gap-2">
            <Button
              type="button"
              variant={cedulaMode === "Notificada" ? "default" : "outline"}
              className={cedulaMode === "Notificada" ? "bg-blue-600" : "border-zinc-700 bg-transparent"}
              onClick={() => setCedulaMode("Notificada")}
            >
              Notificada
            </Button>
            <Button
              type="button"
              variant={cedulaMode === "No Entregada" ? "default" : "outline"}
              className={cedulaMode === "No Entregada" ? "bg-blue-600" : "border-zinc-700 bg-transparent"}
              onClick={() => setCedulaMode("No Entregada")}
            >
              No Entregada
            </Button>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Canal de diligenciamiento</Label>
            <Select value={canal} onValueChange={(v) => v && setCanal(v as CanalDiligenciamiento)}>
              <SelectTrigger className="w-full border-zinc-700 bg-[#0e0e11]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CANALES_DILIGENCIAMIENTO.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {cedulaMode === "Notificada" ? (
            <>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="fecha-efectiva">Fecha efectiva de notificación</Label>
                <Input
                  id="fecha-efectiva"
                  type="date"
                  value={effectiveDate}
                  onChange={(event) => setEffectiveDate(event.target.value)}
                  className="border-zinc-700 bg-[#0e0e11] [color-scheme:dark]"
                />
              </div>
              <label className="flex items-center gap-3 rounded-xl border border-blue-500/30 bg-blue-500/10 p-3 text-sm text-blue-100">
                <Checkbox
                  checked={passToNotificado}
                  onCheckedChange={(checked) => setPassToNotificado(checked === true)}
                />
                ¿Desea pasar el estado del expediente a Notificado?
              </label>
              <p className="text-xs text-zinc-500">El plazo de 5 días hábiles se calcula desde la fecha efectiva indicada.</p>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="fecha-intento">Fecha del intento fallido</Label>
                <Input
                  id="fecha-intento"
                  type="date"
                  value={fechaIntento}
                  onChange={(event) => setFechaIntento(event.target.value)}
                  className="border-zinc-700 bg-[#0e0e11] [color-scheme:dark]"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="motivo-no-entregada">Motivo obligatorio de no entrega</Label>
                <Textarea
                  id="motivo-no-entregada"
                  value={deliveryReason}
                  onChange={(event) => setDeliveryReason(event.target.value)}
                  rows={2}
                  placeholder="Ej. Domicilio cerrado, se mudó, dirección inexistente..."
                  className="border-zinc-700 bg-[#0e0e11]"
                  required
                />
              </div>
            </>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="obs-diligenciamiento">Receptor / Oficial notificador / Observaciones (opcional)</Label>
            <Input
              id="obs-diligenciamiento"
              value={obsDiligenciamiento}
              onChange={(event) => setObsDiligenciamiento(event.target.value)}
              placeholder="Ej. Recibió titular DNI 28.456.789 / Diligenció Oficial M. López"
              className="border-zinc-700 bg-[#0e0e11]"
            />
          </div>

          {isRectification && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="motivo-rectificacion">Motivo de rectificación (obligatorio)</Label>
              <Textarea
                id="motivo-rectificacion"
                value={rectifyReason}
                onChange={(event) => setRectifyReason(event.target.value)}
                rows={2}
                placeholder="Justificá por qué se rectifica el resultado anterior del diligenciamiento..."
                className="border-zinc-700 bg-[#0e0e11]"
                required
              />
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setCedulaEntry(null)}>
              Cancelar
            </Button>
            <Button
              className="bg-blue-600 text-white hover:bg-blue-700"
              disabled={
                (isRectification && !rectifyReason.trim()) ||
                (cedulaMode === "Notificada" ? !effectiveDate : !fechaIntento || !deliveryReason.trim())
              }
              onClick={emitStatus}
            >
              <Check /> Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Vista Previa / Gestión de Adjunto Individual (014_ArchivosAdjuntos) */}
      <Dialog open={Boolean(previewTarget && activePreviewFile)} onOpenChange={(open) => !open && setPreviewTarget(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="size-5 text-rose-400" />
              {activePreviewFile?.nombre}
            </DialogTitle>
            <DialogDescription>
              Entrada #{previewTarget?.entry.n} · {previewTarget?.entry.titulo}
              {activePreviewFile?.estado === "Baja" ? " · ESTADO: BAJA LÓGICA" : ""}
            </DialogDescription>
          </DialogHeader>

          {activePreviewFile && previewTarget && (
            <div className="flex flex-col gap-4">
              {activePreviewFile.estado === "Baja" && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
                  Este archivo fue dado de Baja Lógica. Motivo: <strong>{activePreviewFile.motivoBaja}</strong>
                </div>
              )}

              {/* Vista previa */}
              <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#0e0e11] p-4">
                {activePreviewFile.tipo === "img" && activePreviewFile.src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activePreviewFile.src}
                    alt={activePreviewFile.nombre}
                    className="mx-auto max-h-72 rounded-lg object-contain"
                  />
                ) : activePreviewFile.tipo === "pdf" && activePreviewFile.src ? (
                  <iframe
                    src={activePreviewFile.src}
                    title={activePreviewFile.nombre}
                    className="h-72 w-full rounded-lg border border-zinc-800"
                  />
                ) : (
                  <div className="flex flex-col gap-2 text-xs text-zinc-300">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                      Vista previa del documento ({activePreviewFile.tipo.toUpperCase()})
                    </p>
                    <p className="whitespace-pre-line rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-zinc-300">
                      {`COMUNA DE VILLA DEL PRADO — EXPEDIENTE ${expediente.numero}\n${previewTarget.entry.titulo}\nFecha: ${formatFecha(previewTarget.entry.fecha, true)}\n\n${previewTarget.entry.descripcion}`}
                    </p>
                  </div>
                )}
              </div>

              {/* Descripción editable */}
              {!archived && activePreviewFile.estado !== "Baja" && !previewTarget.entry.baja && (
                <div className="flex flex-col gap-2 rounded-xl border border-zinc-800 bg-zinc-900/40 p-3">
                  <Label htmlFor="adj-desc" className="text-xs text-zinc-400">
                    Descripción / nota referencial del adjunto
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="adj-desc"
                      value={adjDescDraft}
                      onChange={(e) => setAdjDescDraft(e.target.value)}
                      placeholder="Ej. Escaneo firmado de comprobante..."
                      className="border-zinc-700 bg-[#0e0e11]"
                    />
                    <Button size="sm" variant="outline" className="border-zinc-700 bg-transparent" onClick={saveAttachmentDescription}>
                      Guardar
                    </Button>
                  </div>
                </div>
              )}

              {/* Baja lógica individual */}
              {!archived && activePreviewFile.estado !== "Baja" && !previewTarget.entry.baja && (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-3">
                  {!confirmAdjBaja ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-300 hover:bg-red-950/40 hover:text-red-200"
                      onClick={() => setConfirmAdjBaja(true)}
                    >
                      <Trash2 className="size-3.5" /> Dar de Baja Lógica este adjunto
                    </Button>
                  ) : (
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="adj-baja-motivo" className="text-xs text-red-200">
                        Motivo obligatorio de Baja Lógica del archivo
                      </Label>
                      <Textarea
                        id="adj-baja-motivo"
                        rows={2}
                        value={adjBajaMotivo}
                        onChange={(e) => setAdjBajaMotivo(e.target.value)}
                        placeholder="Ej. Archivo subido por error / escaneo ilegible..."
                        className="border-red-900/60 bg-[#0e0e11]"
                      />
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setConfirmAdjBaja(false)}>
                          Cancelar
                        </Button>
                        <Button
                          size="sm"
                          className="bg-red-600 text-white hover:bg-red-700"
                          disabled={!adjBajaMotivo.trim()}
                          onClick={bajaAttachment}
                        >
                          Confirmar Baja Lógica
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            {activePreviewFile && previewTarget && (
              <Button
                variant="outline"
                className="border-zinc-700 bg-transparent"
                onClick={() => downloadAttachment(activePreviewFile, previewTarget.entry, expediente)}
              >
                <Download className="size-4" /> Descargar
              </Button>
            )}
            <Button className="bg-blue-600 text-white" onClick={() => setPreviewTarget(null)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function IconActionButton({
  label,
  icon: Icon,
  danger = false,
  onClick,
}: {
  label: string
  icon: LucideIcon
  danger?: boolean
  onClick: () => void
}) {
  return (
    <div className="group relative inline-flex">
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={onClick}
        className={cn(
          "inline-flex size-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
          danger
            ? "text-zinc-400 hover:border-red-900/70 hover:bg-red-950/40 hover:text-red-300"
            : "text-zinc-400 hover:border-zinc-600 hover:bg-zinc-800 hover:text-white",
        )}
      >
        <Icon className="size-3.5" aria-hidden="true" />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] font-medium text-zinc-100 opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {label}
      </span>
    </div>
  )
}
