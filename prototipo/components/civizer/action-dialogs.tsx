"use client"

import { useMemo, useRef, useState, type FormEvent, type ReactNode } from "react"
import { AlertTriangle, Check, FileUp, Info, Paperclip, Plus, Printer, ShieldAlert, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  AREAS,
  CANALES_DILIGENCIAMIENTO,
  CATEGORIAS_DOCUMENTALES,
  CAUSALES_ARCHIVO_ART38,
  ESTADOS,
  ESTADOS_SANCION_NO_MONETARIA,
  TIPOS_SANCION_NO_MONETARIA,
  VALOR_UEC_ARS,
  calcularArticulo,
  calcularLiquidacion,
  formatARS,
  formatArticulosResumen,
  getArticulosActivos,
  getNextFreeFoja,
  hasFojaOverlap,
  tieneSentencia,
  type Actuacion,
  type Adjunto,
  type Area,
  type ArticuloExpediente,
  type CanalDiligenciamiento,
  type CategoriaDocumental,
  type CausalArchivo,
  type CostoOperativo,
  type Estado,
  type EstadoSancionNoMonetaria,
  type Expediente,
  type NuevaActuacion,
  type SancionNoMonetaria,
  type TipoActuacion,
  type TipoSancionNoMonetaria,
} from "@/lib/expedientes"
import { buildPdf, downloadBlob } from "@/lib/pdf"
import { renderPlantilla, type PlantillaDocumental } from "@/lib/plantillas"
import type { VersionMeta } from "./civizer-app"
import type { DemoRole } from "./topbar"

export type ActionKey = "entrada" | "descargo" | "recurso" | "notificar" | "sentencia"
export type ActionSubmit = (actuacion: NuevaActuacion, patch?: Partial<Expediente>, versionMeta?: VersionMeta) => void
export type DialogProps = {
  expediente: Expediente
  role: DemoRole
  plantillas: PlantillaDocumental[]
  onClose: () => void
  onSubmit: ActionSubmit
}

const inputClass = "border-zinc-700 bg-[#0e0e11]"

function Shell({
  title,
  description,
  children,
  onClose,
  footer,
  wide = false,
}: {
  title: string
  description: ReactNode
  children: ReactNode
  onClose: () => void
  footer: ReactNode
  wide?: boolean
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={wide ? "max-h-[92vh] overflow-y-auto sm:max-w-3xl" : "max-h-[92vh] overflow-y-auto sm:max-w-xl"}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        <DialogFooter>{footer}</DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor} className="text-zinc-300">
        {label}
      </Label>
      {children}
    </div>
  )
}

function FilePicker({ files, setFiles }: { files: File[]; setFiles: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault()
          setFiles([...files, ...Array.from(event.dataTransfer.files)])
        }}
        className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-[#0e0e11] px-4 py-5 text-center text-sm hover:border-blue-500"
      >
        <FileUp className="size-5 text-zinc-400" />
        <span>Arrastrá archivos o seleccioná uno o varios</span>
        <span className="text-xs text-zinc-500">PDF, DOC, DOCX, XLS, XLSX, PNG, JPEG, JPG</span>
      </button>
      <input
        ref={input}
        type="file"
        multiple
        accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpeg,.jpg"
        className="sr-only"
        aria-label="Adjuntar archivos"
        onChange={(event) => {
          setFiles([...files, ...Array.from(event.target.files ?? [])])
          event.target.value = ""
        }}
      />
      {files.map((file, index) => (
        <div key={`${file.name}-${index}`} className="flex items-center justify-between gap-2 rounded-lg bg-zinc-900 px-3 py-2 text-sm">
          <span className="flex min-w-0 items-center gap-2 truncate">
            <Paperclip className="size-4 shrink-0 text-zinc-500" />
            {file.name}
          </span>
          <button
            type="button"
            aria-label={`Quitar ${file.name}`}
            onClick={() => setFiles(files.filter((_, i) => i !== index))}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-800"
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  )
}

function detectTipoAdjunto(file: File): Adjunto["tipo"] {
  const lower = file.name.toLowerCase()
  if (file.type.startsWith("image/") || /\.(png|jpe?g)$/.test(lower)) return "img"
  if (/\.(docx?)$/.test(lower)) return "doc"
  if (/\.(xlsx?)$/.test(lower)) return "xls"
  return "pdf"
}

function asAdjuntos(files: File[]): Adjunto[] {
  return files.map((file, idx) => ({
    id: `adj-${Date.now()}-${idx}`,
    nombre: file.name,
    tipo: detectTipoAdjunto(file),
    src: URL.createObjectURL(file),
    estado: "Activo",
    tamanoBytes: file.size,
  }))
}

function mapCategoriaToTipo(categoria: CategoriaDocumental): TipoActuacion {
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

function validateArticulosUEC(articulos: ArticuloExpediente[]) {
  for (const art of articulos.filter((a) => a.estado === "Activo")) {
    if (art.uecFijadas === null || Number.isNaN(art.uecFijadas)) {
      return `Completá las UEC para ${art.codigo} (rango ${art.minimoUEC}–${art.maximoUEC} o 0).`
    }
    if (art.uecFijadas !== 0 && (art.uecFijadas < art.minimoUEC || art.uecFijadas > art.maximoUEC)) {
      return `${art.codigo}: el valor debe ser 0 o estar entre ${art.minimoUEC} y ${art.maximoUEC} UEC.`
    }
    if (art.porcentajeReincidencia < 0 || Number.isNaN(art.porcentajeReincidencia)) {
      return `${art.codigo}: el recargo por reincidencia debe ser mayor o igual a 0%.`
    }
    if (art.porcentajeReincidencia > 0 && !art.motivoReincidencia.trim()) {
      return `${art.codigo}: ingresá el motivo obligatorio para el recargo por reincidencia (${art.porcentajeReincidencia}%).`
    }
    if (art.porcentajeDescuento < 0 || art.porcentajeDescuento > 100 || Number.isNaN(art.porcentajeDescuento)) {
      return `${art.codigo}: el descuento debe estar entre 0% y 100%.`
    }
    if (art.porcentajeDescuento > 0 && !art.motivoDescuento.trim()) {
      return `${art.codigo}: ingresá el motivo obligatorio para el descuento (${art.porcentajeDescuento}%).`
    }
  }
  return null
}

type EntradaDialogBaseProps = DialogProps & {
  initialCategory?: CategoriaDocumental
  initialTitle?: string
  initialText?: string
  lockedSentenciaMode?: boolean
  editingEntry?: Actuacion
}

export function EntradaDialogBase({
  expediente,
  role,
  plantillas,
  onClose,
  onSubmit,
  initialCategory = "Providencia",
  initialTitle,
  initialText,
  lockedSentenciaMode = false,
  editingEntry,
}: EntradaDialogBaseProps) {
  const activeTemplates = useMemo(() => plantillas.filter((t) => t.activa), [plantillas])
  const initialTemplate = useMemo(
    () =>
      !initialText && (initialCategory === "Descargo" || initialCategory === "Sentencia / Resolución")
        ? activeTemplates.find((t) => t.categoria === initialCategory)
        : undefined,
    [activeTemplates, initialCategory, initialText],
  )

  const [category, setCategory] = useState<CategoriaDocumental>(initialCategory)
  const [title, setTitle] = useState(
    initialTitle ?? (lockedSentenciaMode ? "Sentencia / Resolución" : initialTemplate?.nombre ?? ""),
  )
  const [templateName, setTemplateName] = useState(initialTemplate?.nombre ?? "ninguna")
  const [text, setText] = useState(
    initialText ??
      (lockedSentenciaMode
        ? `VISTOS: las actuaciones, el Acta ${expediente.acta} y la prueba incorporada.\nCONSIDERANDO: los hechos acreditados y la normativa aplicable (${formatArticulosResumen(expediente)}).\nRESUELVO: ____________________`
        : initialTemplate
          ? renderPlantilla(initialTemplate.cuerpo, expediente)
          : ""),
  )
  const [from, setFrom] = useState(editingEntry?.fojaDesde ?? getNextFreeFoja(expediente))
  const [to, setTo] = useState(editingEntry?.fojaHasta ?? getNextFreeFoja(expediente))
  const [files, setFiles] = useState<File[]>([])
  const [applySuggestedState, setApplySuggestedState] = useState(
    initialCategory === "Sentencia / Resolución" || initialCategory === "Recurso / Apelación",
  )

  // Bloque estructurado de Sentencia / Liquidación (precargado desde el expediente)
  const [articulosDraft, setArticulosDraft] = useState<ArticuloExpediente[]>(() =>
    expediente.articulos.map((a) => ({ ...a, uecFijadas: a.uecFijadas ?? a.minimoUEC })),
  )
  const [costosDraft, setCostosDraft] = useState<CostoOperativo[]>(() => expediente.costosOperativos.map((c) => ({ ...c })))
  const [sancionesDraft, setSancionesDraft] = useState<SancionNoMonetaria[]>(() =>
    expediente.sancionesNoMonetarias.map((s) => ({ ...s })),
  )
  const [newCostoConcepto, setNewCostoConcepto] = useState("")
  const [newCostoCantidad, setNewCostoCantidad] = useState("1")
  const [newCostoUnidad, setNewCostoUnidad] = useState("global")
  const [newCostoUnitario, setNewCostoUnitario] = useState("")
  const [newSancionTipo, setNewSancionTipo] = useState<TipoSancionNoMonetaria>("Clausura")
  const [newSancionDesc, setNewSancionDesc] = useState("")
  const [newSancionPlazo, setNewSancionPlazo] = useState("")

  const isSentencia = category === "Sentencia / Resolución"
  const isDescargo = category === "Descargo"
  const canEditSentencia = role === "Juez de Faltas" || role === "Administrador"
  const readOnlyFullSentencia = lockedSentenciaMode && !canEditSentencia
  const autoDescargoTransitions = expediente.estado === "Caratulado" || expediente.estado === "Notificado"
  const suggestedState: Estado | undefined =
    category === "Sentencia / Resolución"
      ? "Sentenciado"
      : category === "Recurso / Apelación"
        ? "En Recurso"
        : undefined

  const overlap = hasFojaOverlap(expediente, from, to, editingEntry?.n)
  const matchingTemplates = activeTemplates.filter((t) => t.categoria === category)

  const liquidacionPreview = useMemo(
    () =>
      calcularLiquidacion({
        articulos: articulosDraft,
        costosOperativos: costosDraft,
        uecCongelada: expediente.uecCongelada,
      }),
    [articulosDraft, costosDraft, expediente.uecCongelada],
  )

  const sentenciaError = useMemo(() => {
    if (!isSentencia || !canEditSentencia) return null
    return validateArticulosUEC(articulosDraft)
  }, [isSentencia, canEditSentencia, articulosDraft])

  const setCategoryValue = (value: CategoriaDocumental) => {
    setCategory(value)
    setTemplateName("ninguna")
    setApplySuggestedState(value === "Sentencia / Resolución" || value === "Recurso / Apelación")
    if (value === "Sentencia / Resolución" && !text.trim()) {
      setText(
        `VISTOS: las actuaciones, el Acta ${expediente.acta} y la prueba incorporada.\nCONSIDERANDO: los hechos acreditados y la normativa aplicable (${formatArticulosResumen(expediente)}).\nRESUELVO: ____________________`,
      )
      if (!title.trim()) setTitle("Sentencia / Resolución")
    }
  }

  const useTemplate = (value: string) => {
    setTemplateName(value)
    const template = activeTemplates.find((item) => item.nombre === value)
    if (template) {
      setText(renderPlantilla(template.cuerpo, expediente))
      setTitle((current) => current || template.nombre)
    }
  }

  const addCosto = () => {
    const qty = Number(newCostoCantidad)
    const unit = Number(newCostoUnitario)
    if (!newCostoConcepto.trim() || !(qty > 0) || !(unit > 0)) return
    setCostosDraft((prev) => [
      ...prev,
      {
        id: `costo-${Date.now()}`,
        concepto: newCostoConcepto.trim(),
        cantidad: qty,
        unidad: newCostoUnidad.trim() || "global",
        costoUnitario: unit,
        estado: "Activo",
      },
    ])
    setNewCostoConcepto("")
    setNewCostoCantidad("1")
    setNewCostoUnidad("global")
    setNewCostoUnitario("")
  }

  const addSancion = () => {
    if (!newSancionDesc.trim()) return
    setSancionesDraft((prev) => [
      ...prev,
      {
        id: `snm-${Date.now()}`,
        tipo: newSancionTipo,
        descripcion: newSancionDesc.trim(),
        plazo: newSancionPlazo.trim() || "A cumplir",
        estado: "Pendiente / En Curso",
      },
    ])
    setNewSancionDesc("")
    setNewSancionPlazo("")
  }

  const disabled =
    readOnlyFullSentencia ||
    !title.trim() ||
    (!text.trim() && files.length === 0 && !editingEntry) ||
    from < 1 ||
    to < from ||
    overlap ||
    Boolean(sentenciaError)

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (disabled) return

    let nextEstado: Estado | undefined
    if (isDescargo) {
      if (autoDescargoTransitions) nextEstado = "En Descargo"
    } else if (applySuggestedState && suggestedState && (!isSentencia || canEditSentencia)) {
      nextEstado = suggestedState
    }

    const patch: Partial<Expediente> = {
      foja: Math.max(expediente.foja, to),
      ...(nextEstado ? { estado: nextEstado } : {}),
      ...(isDescargo ? { descargoActivo: true } : {}),
    }

    let versionMeta: VersionMeta | undefined
    let descripcionFinal = text.trim()

    if (isSentencia && canEditSentencia) {
      const normalizedArticulos = articulosDraft.map((a) => ({
        ...a,
        porcentajeReincidencia: Math.max(0, a.porcentajeReincidencia || 0),
        motivoReincidencia: a.porcentajeReincidencia > 0 ? a.motivoReincidencia.trim() : "",
        porcentajeDescuento: Math.min(100, Math.max(0, a.porcentajeDescuento || 0)),
        motivoDescuento: a.porcentajeDescuento > 0 ? a.motivoDescuento.trim() : "",
      }))
      patch.articulos = normalizedArticulos
      patch.costosOperativos = costosDraft
      patch.sancionesNoMonetarias = sancionesDraft

      const resumenLiquidacion = [
        `Liquidación consolidada: ${liquidacionPreview.totalUEC} UEC (Base ${formatARS(liquidacionPreview.subtotalMultasBaseARS)}).`,
        liquidacionPreview.totalReincidenciaARS > 0
          ? `Recargo reincidencia: +${formatARS(liquidacionPreview.totalReincidenciaARS)}.`
          : "",
        liquidacionPreview.totalDescuentosARS > 0
          ? `Descuentos por artículo: -${formatARS(liquidacionPreview.totalDescuentosARS)}.`
          : "",
        liquidacionPreview.subtotalCostosARS > 0
          ? `Costos operativos: ${formatARS(liquidacionPreview.subtotalCostosARS)}.`
          : "",
        `Total liquidado: ${formatARS(liquidacionPreview.totalGeneralARS)}.`,
      ]
        .filter(Boolean)
        .join(" ")

      descripcionFinal = `${resumenLiquidacion}\n\n${text.trim()}`
      versionMeta = {
        tipoCambio: "Sanciones / Liquidación",
        razon: `Consolidación de Sentencia / Resolución (${title.trim()}).`,
        resumenCambios: resumenLiquidacion,
      }
    }

    onSubmit(
      {
        titulo: title.trim(),
        tipo: mapCategoriaToTipo(category),
        categoriaHistorial: "entrada",
        categoriaDocumental: category,
        descripcion: descripcionFinal,
        adjuntos: asAdjuntos(files),
        fojaDesde: from,
        fojaHasta: to,
      },
      patch,
      versionMeta,
    )
  }

  const print = () =>
    downloadBlob(
      buildPdf(title || category, text),
      `${expediente.numero.replace("/", "-")}-${(title || category).toLowerCase().replaceAll(" ", "-")}.pdf`,
    )

  return (
    <Shell
      wide
      title={
        editingEntry
          ? `Editar entrada documental #${editingEntry.n}`
          : lockedSentenciaMode
            ? "Sentencia / Resolución"
            : "Nueva entrada documental"
      }
      description={`Expediente ${expediente.numero} · próxima foliatura sugerida: foja ${getNextFreeFoja(expediente)}. Los rangos activos no se pueden superponer.`}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={onClose}>
            {readOnlyFullSentencia ? "Cerrar" : "Cancelar"}
          </Button>
          {!readOnlyFullSentencia && (
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={print} disabled={!text.trim()}>
              <Printer /> Imprimir PDF
            </Button>
          )}
          <Button type="submit" form="entrada-form" className="bg-blue-600 text-white hover:bg-blue-700" disabled={disabled}>
            {editingEntry ? "Guardar cambios" : isSentencia ? "Guardar sentencia" : "Guardar entrada"}
          </Button>
        </>
      }
    >
      <form id="entrada-form" className="flex flex-col gap-4" onSubmit={save}>
        {isSentencia && !canEditSentencia && (
          <div role="note" className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">
            <ShieldAlert className="size-4 shrink-0" />
            <span>
              <strong>Solo Juez / Administrador:</strong>{" "}
              {lockedSentenciaMode
                ? "vista de solo lectura para Secretaria del Juzgado."
                : "podés adjuntar la pieza documental referencial, pero la fijación de UEC, costos, sanciones no monetarias y descuentos permanece bloqueada."}
            </span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Categoría Documental">
            <Select
              value={category}
              disabled={lockedSentenciaMode}
              onValueChange={(value) => value && setCategoryValue(value as CategoriaDocumental)}
            >
              <SelectTrigger className={`${inputClass} w-full`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIAS_DOCUMENTALES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Título" htmlFor="entry-title">
            <Input
              id="entry-title"
              value={title}
              disabled={readOnlyFullSentencia}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Título de la entrada"
              required
              className={inputClass}
            />
          </Field>
        </div>

        {!readOnlyFullSentencia && (
          <Field label="Aplicar Plantilla Documental (opcional)">
            <Select value={templateName} onValueChange={(value) => value && useTemplate(value)}>
              <SelectTrigger className={`${inputClass} w-full`}>
                <SelectValue placeholder="Sin plantilla" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ninguna">Sin plantilla</SelectItem>
                {matchingTemplates.map((template) => (
                  <SelectItem key={template.id} value={template.nombre}>
                    {template.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}

        {isDescargo && (
          <div role="alert" className="flex flex-col gap-1 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="size-4 shrink-0" />
              Bloqueo automático de Pago Voluntario (-30%) y cambio de estado
            </div>
            <p className="text-xs text-amber-200/90">
              {autoDescargoTransitions
                ? `Al guardar este Descargo, el expediente pasará automáticamente de “${expediente.estado}” a “En Descargo” (sin confirmación adicional) y quedará bloqueado el Pago Voluntario.`
                : `El expediente se encuentra en “${expediente.estado}”: se registrará el Descargo y se mantendrá bloqueado el Pago Voluntario sin retroceder la instancia actual.`}
            </p>
          </div>
        )}

        {isSentencia && (
          <section className="flex flex-col gap-4 rounded-xl border border-zinc-800 bg-[#121215] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-white">Liquidación y Sanciones de Sentencia</h3>
                <p className="text-xs text-zinc-400">
                  Precargada con los valores fijados en el expediente · UEC congelada {formatARS(expediente.uecCongelada)} ARS.
                </p>
              </div>
              <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 font-mono text-xs text-blue-200">
                Total: {formatARS(liquidacionPreview.totalGeneralARS)}
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="text-xs font-medium uppercase tracking-wide text-zinc-400">
                UEC, Reincidencia (%) y Descuento (%) por artículo
              </span>
              {articulosDraft
                .filter((a) => a.estado === "Activo")
                .map((art) => {
                  const calc = calcularArticulo(art, expediente.uecCongelada)
                  return (
                    <div key={art.id} className="flex flex-col gap-3 rounded-lg border border-zinc-800 bg-[#0e0e11] p-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-zinc-100">
                            {art.codigo} — {art.descripcion}
                          </p>
                          <p className="text-xs text-zinc-500">
                            Rango legal: {art.minimoUEC}–{art.maximoUEC} UEC (o 0 UEC) · Base {formatARS(calc.baseARS)}
                          </p>
                        </div>
                        <span className="rounded-md bg-zinc-900 px-2 py-1 font-mono text-xs font-semibold text-white">
                          Neto: {formatARS(calc.importeFinalARS)}
                        </span>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-3">
                        <div className="flex flex-col gap-1">
                          <Label className="text-xs text-zinc-400">UEC fijadas</Label>
                          <Input
                            type="number"
                            min={0}
                            max={art.maximoUEC}
                            disabled={!canEditSentencia}
                            value={art.uecFijadas ?? 0}
                            onChange={(event) => {
                              const val = Number(event.target.value)
                              setArticulosDraft((prev) =>
                                prev.map((item) => (item.id === art.id ? { ...item, uecFijadas: Number.isNaN(val) ? 0 : val } : item)),
                              )
                            }}
                            className={inputClass}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <Label className="text-xs text-amber-300">Recargo Reincidencia (%)</Label>
                          <Input
                            type="number"
                            min={0}
                            disabled={!canEditSentencia}
                            value={art.porcentajeReincidencia}
                            onChange={(event) => {
                              const val = Math.max(0, Number(event.target.value) || 0)
                              setArticulosDraft((prev) =>
                                prev.map((item) => (item.id === art.id ? { ...item, porcentajeReincidencia: val } : item)),
                              )
                            }}
                            className={inputClass}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <Label className="text-xs text-emerald-300">Descuento (%)</Label>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            disabled={!canEditSentencia}
                            value={art.porcentajeDescuento}
                            onChange={(event) => {
                              const val = Math.min(100, Math.max(0, Number(event.target.value) || 0))
                              setArticulosDraft((prev) =>
                                prev.map((item) => (item.id === art.id ? { ...item, porcentajeDescuento: val } : item)),
                              )
                            }}
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <div className="flex flex-col gap-1">
                          <Label className="text-xs text-zinc-400">
                            {art.porcentajeReincidencia > 0 ? "Motivo reincidencia (obligatorio)" : "Motivo reincidencia"}
                          </Label>
                          <Input
                            disabled={!canEditSentencia}
                            value={art.motivoReincidencia}
                            onChange={(event) => {
                              const val = event.target.value
                              setArticulosDraft((prev) =>
                                prev.map((item) => (item.id === art.id ? { ...item, motivoReincidencia: val } : item)),
                              )
                            }}
                            placeholder="Ej. Reincidencia Art. 48 (25%)"
                            className={inputClass}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <Label className="text-xs text-zinc-400">
                            {art.porcentajeDescuento > 0 ? "Motivo descuento (obligatorio)" : "Motivo descuento"}
                          </Label>
                          <Input
                            disabled={!canEditSentencia}
                            value={art.motivoDescuento}
                            onChange={(event) => {
                              const val = event.target.value
                              setArticulosDraft((prev) =>
                                prev.map((item) => (item.id === art.id ? { ...item, motivoDescuento: val } : item)),
                              )
                            }}
                            placeholder="Ej. Atenuante por regularización"
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </div>
                  )
                })}
            </div>

            {canEditSentencia && (
              <>
                <div className="flex flex-col gap-2 border-t border-zinc-800 pt-3">
                  <span className="text-xs font-medium uppercase tracking-wide text-zinc-400">Costos Operativos Extras</span>
                  {costosDraft.filter((c) => c.estado === "Activo").length > 0 && (
                    <ul className="flex flex-col gap-1.5">
                      {costosDraft
                        .filter((c) => c.estado === "Activo")
                        .map((c) => (
                          <li key={c.id} className="flex items-center justify-between gap-2 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs">
                            <span>
                              {c.concepto} ({c.cantidad} {c.unidad} × {formatARS(c.costoUnitario)})
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-zinc-200">{formatARS(c.cantidad * c.costoUnitario)}</span>
                              <button
                                type="button"
                                aria-label={`Quitar costo ${c.concepto}`}
                                onClick={() =>
                                  setCostosDraft((prev) => prev.map((x) => (x.id === c.id ? { ...x, estado: "Baja" } : x)))
                                }
                                className="text-zinc-400 hover:text-red-300"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          </li>
                        ))}
                    </ul>
                  )}
                  <div className="grid items-end gap-2 sm:grid-cols-[1fr_76px_100px_125px_auto]">
                    <div className="flex flex-col gap-1">
                      <Label htmlFor="sent-costo-concepto" className="text-xs text-zinc-400">
                        Concepto
                      </Label>
                      <Input
                        id="sent-costo-concepto"
                        value={newCostoConcepto}
                        onChange={(e) => setNewCostoConcepto(e.target.value)}
                        placeholder="Ej. Desmalezado"
                        className={inputClass}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label htmlFor="sent-costo-cantidad" className="text-xs text-zinc-400">
                        Cantidad
                      </Label>
                      <Input
                        id="sent-costo-cantidad"
                        type="number"
                        min={1}
                        value={newCostoCantidad}
                        onChange={(e) => setNewCostoCantidad(e.target.value)}
                        placeholder="1"
                        className={inputClass}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label htmlFor="sent-costo-unidad" className="text-xs text-zinc-400">
                        Unidad
                      </Label>
                      <Input
                        id="sent-costo-unidad"
                        value={newCostoUnidad}
                        onChange={(e) => setNewCostoUnidad(e.target.value)}
                        placeholder="global / m² / hs"
                        className={inputClass}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label htmlFor="sent-costo-unitario" className="text-xs text-zinc-400">
                        Costo unitario ($)
                      </Label>
                      <Input
                        id="sent-costo-unitario"
                        type="number"
                        min={1}
                        value={newCostoUnitario}
                        onChange={(e) => setNewCostoUnitario(e.target.value)}
                        placeholder="Ej. 15000"
                        className={inputClass}
                      />
                    </div>
                    <Button type="button" size="sm" variant="outline" className="h-9 border-zinc-700 bg-transparent" onClick={addCosto}>
                      <Plus className="size-4" />
                    </Button>
                  </div>
                </div>

                <div className="flex flex-col gap-2 border-t border-zinc-800 pt-3">
                  <span className="text-xs font-medium uppercase tracking-wide text-zinc-400">Sanciones No Monetarias</span>
                  {sancionesDraft.filter((s) => s.estado !== "Baja").length > 0 && (
                    <ul className="flex flex-col gap-1.5">
                      {sancionesDraft
                        .filter((s) => s.estado !== "Baja")
                        .map((s) => (
                          <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs">
                            <span>
                              <strong>{s.tipo}:</strong> {s.descripcion} ({s.plazo})
                            </span>
                            <div className="flex items-center gap-2">
                              <Select
                                value={s.estado}
                                onValueChange={(val) =>
                                  val &&
                                  setSancionesDraft((prev) =>
                                    prev.map((x) => (x.id === s.id ? { ...x, estado: val as EstadoSancionNoMonetaria } : x)),
                                  )
                                }
                              >
                                <SelectTrigger className="h-7 border-zinc-700 bg-[#0e0e11] text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {ESTADOS_SANCION_NO_MONETARIA.filter((st) => st !== "Baja").map((st) => (
                                    <SelectItem key={st} value={st}>
                                      {st}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <button
                                type="button"
                                aria-label={`Dar de baja ${s.tipo}`}
                                onClick={() =>
                                  setSancionesDraft((prev) => prev.map((x) => (x.id === s.id ? { ...x, estado: "Baja" } : x)))
                                }
                                className="text-zinc-400 hover:text-red-300"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          </li>
                        ))}
                    </ul>
                  )}
                  <div className="grid gap-2 sm:grid-cols-[150px_1fr_110px_auto]">
                    <Select value={newSancionTipo} onValueChange={(v) => v && setNewSancionTipo(v as TipoSancionNoMonetaria)}>
                      <SelectTrigger className={`${inputClass} w-full`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TIPOS_SANCION_NO_MONETARIA.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      value={newSancionDesc}
                      onChange={(e) => setNewSancionDesc(e.target.value)}
                      placeholder="Descripción / alcance"
                      className={inputClass}
                    />
                    <Input
                      value={newSancionPlazo}
                      onChange={(e) => setNewSancionPlazo(e.target.value)}
                      placeholder="Plazo"
                      className={inputClass}
                    />
                    <Button type="button" size="sm" variant="outline" className="border-zinc-700 bg-transparent" onClick={addSancion}>
                      <Plus className="size-4" />
                    </Button>
                  </div>
                </div>
              </>
            )}

            {sentenciaError && (
              <p role="alert" className="text-xs text-red-300">
                {sentenciaError}
              </p>
            )}
          </section>
        )}

        {suggestedState && (!isSentencia || canEditSentencia) && (
          <label className="flex items-center gap-3 rounded-xl border border-blue-500/30 bg-blue-500/10 p-3 text-sm text-blue-100">
            <Checkbox checked={applySuggestedState} onCheckedChange={(checked) => setApplySuggestedState(checked === true)} />
            Sugerencia de estado: ¿Cambiar el estado del expediente a “{suggestedState}”?
          </label>
        )}

        {!isDescargo && !suggestedState && (
          <div className="flex gap-2 rounded-xl border border-zinc-700 bg-zinc-900/60 p-3 text-sm text-zinc-300">
            <Info className="size-4 shrink-0 text-zinc-400" />
            Se conserva el estado procesal actual del expediente.
          </div>
        )}

        <Field label={files.length > 0 ? "Texto editable (opcional al adjuntar archivos)" : "Texto editable"} htmlFor="entry-text">
          <Textarea
            id="entry-text"
            rows={isSentencia ? 5 : 8}
            value={text}
            disabled={readOnlyFullSentencia}
            onChange={(event) => setText(event.target.value)}
            placeholder="Redactá el contenido documental o adjuntá archivos digitalizados..."
            className={`${inputClass} font-mono text-xs leading-relaxed`}
            required={files.length === 0}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Foja Desde" htmlFor="foja-desde">
            <Input
              id="foja-desde"
              type="number"
              min={1}
              disabled={readOnlyFullSentencia}
              value={from}
              onChange={(event) => {
                const value = Number(event.target.value)
                setFrom(value)
                if (to < value) setTo(value)
              }}
              className={inputClass}
            />
          </Field>
          <Field label="Foja Hasta" htmlFor="foja-hasta">
            <Input
              id="foja-hasta"
              type="number"
              min={from}
              disabled={readOnlyFullSentencia}
              value={to}
              onChange={(event) => setTo(Number(event.target.value))}
              className={inputClass}
            />
          </Field>
        </div>

        {overlap && (
          <p role="alert" className="text-sm text-red-300">
            El rango se superpone con fojas activas. Elegí un rango libre o da de baja lógica la entrada anterior.
          </p>
        )}

        {!readOnlyFullSentencia && (
          <Field label="Archivos Adjuntos (1 a N)">
            <FilePicker files={files} setFiles={setFiles} />
          </Field>
        )}
      </form>
    </Shell>
  )
}

export function EntradaDialog(props: DialogProps) {
  return <EntradaDialogBase {...props} initialCategory="Decreto" />
}
export function DescargoDialog(props: DialogProps) {
  return <EntradaDialogBase {...props} initialCategory="Descargo" />
}
export function RecursoDialog(props: DialogProps) {
  return <EntradaDialogBase {...props} initialCategory="Recurso / Apelación" />
}
export function SentenciaDialog(props: DialogProps) {
  return <EntradaDialogBase {...props} initialCategory="Sentencia / Resolución" lockedSentenciaMode />
}

export function PaseDialog({ expediente, onClose, onSubmit }: DialogProps) {
  const availableAreas = AREAS.filter((item) => item !== expediente.area)
  const [area, setArea] = useState<Area>(availableAreas[0] ?? AREAS[0])
  const [responsable, setResponsable] = useState("")
  const [note, setNote] = useState("")

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!note.trim() || area === expediente.area) return
    onSubmit(
      {
        titulo: `Pase a ${area}`,
        tipo: "Pase",
        categoriaHistorial: "pase",
        responsable: responsable.trim() || undefined,
        descripcion: `Pase de área de ${expediente.area} a ${area}.${responsable.trim() ? ` Responsable: ${responsable.trim()}.` : ""} Motivo: ${note.trim()}`,
      },
      {
        area,
        responsableArea: responsable.trim() || undefined,
      },
    )
  }

  return (
    <Shell
      title="Pase de Área"
      description={`Área actual: ${expediente.area}. El pase de área no altera el estado procesal ni genera versión.`}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={onClose}>
            Cancelar
          </Button>
          <Button form="pase-form" type="submit" className="bg-blue-600 text-white hover:bg-blue-700" disabled={!note.trim()}>
            Registrar pase
          </Button>
        </>
      }
    >
      <form id="pase-form" className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <Field label="Área destino (obligatoria)">
          <Select value={area} onValueChange={(value) => value && setArea(value as Area)}>
            <SelectTrigger className={`${inputClass} w-full`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableAreas.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Responsable (opcional)" htmlFor="pase-responsable">
          <Input
            id="pase-responsable"
            value={responsable}
            onChange={(event) => setResponsable(event.target.value)}
            placeholder="Ej. Dr. Carlos Méndez"
            className={inputClass}
          />
        </Field>
        <Field label="Motivo / Observación (obligatoria)" htmlFor="pase-observacion">
          <Textarea
            id="pase-observacion"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            required
            placeholder="Indicá el motivo del pase físico del legajo..."
            className={inputClass}
          />
        </Field>
      </form>
    </Shell>
  )
}

export function CambiarEstadoDialog({ expediente, onClose, onSubmit }: DialogProps) {
  const availableStates = ESTADOS.filter((s) => s !== expediente.estado)
  const [targetState, setTargetState] = useState<Estado>(availableStates[0] ?? "Notificado")
  const [reason, setReason] = useState("")
  const [sentidoFallo, setSentidoFallo] = useState<"Condena" | "Absolución">("Condena")
  const [refResolucion, setRefResolucion] = useState("")
  const [certificadoDeuda, setCertificadoDeuda] = useState("")
  const [causalArchivo, setCausalArchivo] = useState<CausalArchivo>(CAUSALES_ARCHIVO_ART38[0])
  const [obsArchivo, setObsArchivo] = useState("")
  const [step, setStep] = useState<"select" | "confirm" | "archivo-warn" | "archivo-causal">("select")

  const tieneSentenciaOAllanado =
    tieneSentencia(expediente) || expediente.estado === "Allanado" || Boolean(expediente.pagoVoluntarioPagado)

  const validationError = useMemo(() => {
    if (!reason.trim()) return "Ingresá la razón obligatoria del cambio de estado."
    if (targetState === "Sentenciado" && !refResolucion.trim()) {
      return "Para pasar a Sentenciado debés ingresar la referencia a la resolución."
    }
    if (targetState === "En Procuración" && !certificadoDeuda.trim()) {
      return "Para pasar a En Procuración debés indicar la referencia al Certificado de Deuda firme."
    }
    return null
  }, [reason, targetState, refResolucion, certificadoDeuda])

  const executeChange = () => {
    const details = [`Cambio manual de estado: ${expediente.estado} → ${targetState}.`, `Razón: ${reason.trim()}.`]
    const patch: Partial<Expediente> = { estado: targetState }

    if (targetState === "En Descargo") {
      patch.descargoActivo = true
      details.push("Se bloquea automáticamente el beneficio de Pago Voluntario (-30%).")
    }
    if (targetState === "Allanado") {
      patch.pagoVoluntarioPagado = true
    }
    if (targetState === "Sentenciado") {
      details.push(`Sentido del fallo: ${sentidoFallo}. Referencia resolución: ${refResolucion.trim()}.`)
    }
    if (targetState === "En Procuración") {
      details.push(`Certificado de Deuda firme: ${certificadoDeuda.trim()}.`)
    }
    if (targetState === "Archivo Definitivo") {
      patch.area = "Archivo Físico"
      patch.requiereRevision = false
      details.push(
        `Causal legal Art. 38: ${causalArchivo}. Observación respaldatoria: ${obsArchivo.trim()}. Modo solo lectura permanente activado.`,
      )
    }

    onSubmit(
      {
        titulo: `Cambio de estado: ${expediente.estado} → ${targetState}`,
        tipo: targetState === "Archivo Definitivo" ? "Archivo" : "Cambio de Estado",
        categoriaHistorial: "estado",
        descripcion: details.join(" "),
      },
      patch,
    )
  }

  const dialogTitle =
    step === "archivo-warn"
      ? "Advertencia previa — Archivo Definitivo (Arts. 38 y 39)"
      : step === "archivo-causal"
        ? "Seleccionar Causal de Archivo Definitivo (Art. 38)"
        : step === "confirm"
          ? "¿Está seguro de cambiar el estado?"
          : "Cambiar Estado Procesal"

  const dialogDescription =
    step === "archivo-warn"
      ? `Expediente ${expediente.numero} · Paso 1 de 2: verificación de Sentencia firme o Allanamiento.`
      : step === "archivo-causal"
        ? `Expediente ${expediente.numero} · Paso 2 de 2: elegí la causal legal e ingresá la observación respaldatoria.`
        : step === "confirm"
          ? `Expediente ${expediente.numero} · de “${expediente.estado}” a “${targetState}”.`
          : `Estado actual: ${expediente.estado}. Seleccioná el estado destino e indicá la razón obligatoria.`

  return (
    <Shell
      title={dialogTitle}
      description={dialogDescription}
      onClose={onClose}
      footer={
        step === "archivo-warn" ? (
          <>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setStep("select")}>
              Cancelar / Volver
            </Button>
            <Button className="bg-amber-600 text-white hover:bg-amber-700" onClick={() => setStep("archivo-causal")}>
              <Check /> Sí, estoy seguro — Continuar
            </Button>
          </>
        ) : step === "archivo-causal" ? (
          <>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setStep("archivo-warn")}>
              Volver
            </Button>
            <Button
              className="bg-emerald-600 text-white hover:bg-emerald-700"
              disabled={!obsArchivo.trim()}
              onClick={executeChange}
            >
              <Check /> Confirmar Archivo Definitivo
            </Button>
          </>
        ) : step === "confirm" ? (
          <>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setStep("select")}>
              Volver a revisar
            </Button>
            <Button className="bg-blue-600 text-white hover:bg-blue-700" onClick={executeChange}>
              <Check /> Sí, confirmar cambio
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              className="bg-blue-600 text-white hover:bg-blue-700"
              disabled={Boolean(validationError)}
              onClick={() => setStep(targetState === "Archivo Definitivo" ? "archivo-warn" : "confirm")}
            >
              Continuar
            </Button>
          </>
        )
      }
    >
      {step === "archivo-warn" ? (
        <div className="flex flex-col gap-3">
          <div role="alert" className="flex gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
            <AlertTriangle className="mt-0.5 size-5 shrink-0" />
            <div className="flex flex-col gap-1.5">
              <p className="font-semibold">Verificación obligatoria antes de archivar</p>
              <p className="text-xs leading-relaxed text-amber-200/90">
                Conforme a los <strong>Arts. 38 y 39 del Código de Convivencia</strong>, para enviar un expediente a{" "}
                <strong>Archivo Definitivo</strong> debe existir una <strong>Sentencia firme</strong> cumplimentada o que el presunto infractor se haya <strong>Allanado</strong> al pago voluntario (o haya operado prescripción).
              </p>
              <p className="mt-1 rounded-lg border border-zinc-800 bg-[#0e0e11] px-3 py-2 text-xs">
                Estado verificado del expediente:{" "}
                {tieneSentenciaOAllanado ? (
                  <strong className="text-emerald-300">Acredita Sentencia o Allanamiento previo ({expediente.estado}).</strong>
                ) : (
                  <strong className="text-red-300">
                    No registra Sentencia ni estado Allanado (estado actual: {expediente.estado}).
                  </strong>
                )}
              </p>
              <p className="text-xs text-amber-100">
                ¿Está seguro que desea continuar para elegir la causal de Archivo Definitivo?
              </p>
            </div>
          </div>
        </div>
      ) : step === "archivo-causal" ? (
        <div className="flex flex-col gap-4">
          <div role="alert" className="flex gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>
              <strong>Acción irreversible:</strong> al confirmar, el expediente pasará a <strong>Archivo Definitivo</strong> (área{" "}
              <strong>Archivo Físico</strong>) en <strong>modo solo lectura permanente</strong>.
            </span>
          </div>
          <Field label="Causal legal de archivo — Art. 38 (obligatoria)">
            <Select value={causalArchivo} onValueChange={(v) => v && setCausalArchivo(v as CausalArchivo)}>
              <SelectTrigger className={`${inputClass} w-full`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CAUSALES_ARCHIVO_ART38.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Observación respaldatoria (obligatoria)" htmlFor="obs-archivo">
            <Textarea
              id="obs-archivo"
              rows={3}
              value={obsArchivo}
              onChange={(e) => setObsArchivo(e.target.value)}
              placeholder="Detalle de comprobante de pago, acta de cumplimiento, sentencia absolutoria o prescripción..."
              className={inputClass}
              required
            />
          </Field>
        </div>
      ) : step === "confirm" ? (
        <div className="flex flex-col gap-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3.5 text-sm text-zinc-200">
            ¿Está seguro que desea cambiar manualmente el estado del expediente <strong>{expediente.numero}</strong> de{" "}
            <strong>{expediente.estado}</strong> a <strong>{targetState}</strong>?
          </div>
          <div className="rounded-lg border border-zinc-800 bg-[#0e0e11] p-3 text-xs text-zinc-400">
            <p>
              <strong className="text-zinc-200">Razón:</strong> {reason}
            </p>
            {targetState === "Sentenciado" && (
              <p className="mt-1">
                <strong className="text-zinc-200">Fallo:</strong> {sentidoFallo} · Ref.: {refResolucion}
              </p>
            )}
            {targetState === "En Procuración" && (
              <p className="mt-1">
                <strong className="text-zinc-200">Certificado de Deuda:</strong> {certificadoDeuda}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <Field label="Estado destino">
            <Select value={targetState} onValueChange={(value) => value && setTargetState(value as Estado)}>
              <SelectTrigger className={`${inputClass} w-full`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {availableStates.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          {targetState === "En Descargo" && (
            <div role="alert" className="flex gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
              <AlertTriangle className="size-4 shrink-0" />
              Al pasar el expediente a <strong>En Descargo</strong> se bloqueará automáticamente el beneficio de Pago Voluntario (-30%).
            </div>
          )}

          {targetState === "Sentenciado" && (
            <div className="grid gap-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 sm:grid-cols-2">
              <Field label="Sentido del fallo (obligatorio)">
                <Select value={sentidoFallo} onValueChange={(v) => v && setSentidoFallo(v as "Condena" | "Absolución")}>
                  <SelectTrigger className={`${inputClass} w-full`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Condena">Condena</SelectItem>
                    <SelectItem value="Absolución">Absolución</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Referencia a resolución (obligatoria)" htmlFor="ref-resolucion">
                <Input
                  id="ref-resolucion"
                  value={refResolucion}
                  onChange={(e) => setRefResolucion(e.target.value)}
                  placeholder="Ej. Res. N° 142/2026"
                  className={inputClass}
                />
              </Field>
            </div>
          )}

          {targetState === "En Procuración" && (
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3">
              <Field label="Referencia al Certificado de Deuda firme (obligatoria)" htmlFor="cert-deuda">
                <Input
                  id="cert-deuda"
                  value={certificadoDeuda}
                  onChange={(e) => setCertificadoDeuda(e.target.value)}
                  placeholder="Ej. Cert. Deuda N° 088/2026"
                  className={inputClass}
                />
              </Field>
            </div>
          )}

          {targetState === "Archivo Definitivo" && (
            <div className="flex gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              <Info className="size-4 shrink-0" />
              Al continuar se abrirá la ventana de advertencia (Sentencia firme / Allanamiento) y luego la selección de Causal Art. 38.
            </div>
          )}

          <Field label="Razón del cambio (obligatoria)" htmlFor="estado-razon">
            <Textarea
              id="estado-razon"
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Indicá el motivo por el cual se cambia el estado procesal..."
              className={inputClass}
              required
            />
          </Field>
        </div>
      )}
    </Shell>
  )
}

function buildCedulaBody(expediente: Expediente, includePayment: boolean, decisionEntry?: Actuacion) {
  const liq = calcularLiquidacion(expediente)
  const parts: string[] = [
    `COMUNA DE VILLA DEL PRADO\nJUZGADO DE FALTAS\n\nCÉDULA DE NOTIFICACIÓN\nExpediente N° ${expediente.numero}\nAutos: ${expediente.caratula}\n\nDestinatario: ${expediente.infractor.nombre} — DNI/CUIT ${expediente.infractor.dni}\nDomicilio: ${expediente.infractor.domicilio}\n\nSe le hace saber que se le imputa ${formatArticulosResumen(expediente)}, conforme Acta ${expediente.acta}. Dispone de CINCO (5) días hábiles desde la recepción para comparecer y ejercer su defensa.`,
  ]

  if (includePayment) {
    const detalleArts = liq.pagoVoluntarioArticulos
      .map((a) =>
        a.excluidoPorReincidencia
          ? `  - ${a.codigo}: Sin reducción -30% por reincidencia Art. 50 (${formatARS(a.importeARS)})`
          : `  - ${a.codigo}: Mínimo ${a.minimoUEC} UEC con -30% = ${formatARS(a.importeARS)}`,
      )
      .join("\n")
    const totalConCostos = liq.pagoVoluntarioTotalARS + liq.subtotalCostosARS
    parts.push(
      `--- TALÓN DE PAGO VOLUNTARIO (-30% · Art. 50) ---\nUEC Congelada: ${formatARS(liq.uecCongelada)} ARS\n${detalleArts}${liq.subtotalCostosARS > 0 ? `\n  - Costos Operativos Extras (100%): ${formatARS(liq.subtotalCostosARS)}` : ""}\nIMPORTE TOTAL PAGO VOLUNTARIO: ${formatARS(totalConCostos)} ARS\nLugar de pago: Caja Comunal de Villa del Prado.`,
    )
  }

  if (decisionEntry) {
    parts.push(
      `--- TRANSCRIPCIÓN DE ${decisionEntry.categoriaDocumental?.toUpperCase() ?? "RESOLUCIÓN"} (Entrada #${decisionEntry.n}) ---\n${decisionEntry.titulo}\n${decisionEntry.descripcion}`,
    )
  }

  parts.push("Firma y sello: __________________________")
  return parts.join("\n\n")
}

export function CedulaDialog({ expediente, onClose, onSubmit }: DialogProps) {
  const descargoActivo = expediente.descargoActivo ?? expediente.estado === "En Descargo"
  const todosReincidentes = calcularLiquidacion(expediente).todosReincidentes
  const disabledPayment = descargoActivo || todosReincidentes || expediente.estado === "Archivo Definitivo"
  const resoluciones = useMemo(
    () =>
      expediente.actuaciones.filter(
        (a) =>
          !a.baja &&
          a.categoriaHistorial === "entrada" &&
          (a.categoriaDocumental === "Decreto" ||
            a.categoriaDocumental === "Providencia" ||
            a.categoriaDocumental === "Sentencia / Resolución"),
      ),
    [expediente.actuaciones],
  )

  const [canal, setCanal] = useState<CanalDiligenciamiento>("Oficial Notificador")
  const [includePayment, setIncludePayment] = useState(!disabledPayment)
  const [includeDecision, setIncludeDecision] = useState(false)
  const [selectedDecisionN, setSelectedDecisionN] = useState<string>(resoluciones[0] ? String(resoluciones[0].n) : "")
  const [text, setText] = useState(() => buildCedulaBody(expediente, !disabledPayment, undefined))
  const [from, setFrom] = useState(getNextFreeFoja(expediente))
  const [to, setTo] = useState(getNextFreeFoja(expediente))
  const overlap = hasFojaOverlap(expediente, from, to)

  const refreshText = (nextPayment: boolean, nextDecision: boolean, nextDecisionN: string) => {
    const entry = nextDecision ? resoluciones.find((r) => String(r.n) === nextDecisionN) : undefined
    setText(buildCedulaBody(expediente, nextPayment, entry))
  }

  return (
    <Shell
      wide
      title="Cédula de Notificación"
      description="Plantilla propia editable para diligenciamiento en formato papel. El talón de Pago Voluntario y las resoluciones se inyectan directamente en el texto y PDF."
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="cedula-form"
            className="bg-blue-600 text-white hover:bg-blue-700"
            disabled={expediente.estado === "Archivo Definitivo" || overlap || to < from}
          >
            Subir al Expediente e Imprimir PDF
          </Button>
        </>
      }
    >
      <form
        id="cedula-form"
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          const pdf = buildPdf("Cedula de Notificacion", text)
          downloadBlob(pdf, `cedula_${expediente.numero.replace("/", "-")}.pdf`)
          onSubmit(
            {
              titulo: "Cédula de Notificación — Emitida",
              tipo: "Notificación",
              categoriaHistorial: "entrada",
              categoriaDocumental: "Cédula de Notificación",
              via: canal,
              canalDiligenciamiento: canal,
              estadoCedula: "Emitida",
              fojaDesde: from,
              fojaHasta: to,
              descripcion: `${includePayment ? "Incluye talón de Pago Voluntario (-30%). " : ""}${includeDecision ? "Incluye transcripción de Decreto/Sentencia. " : ""}Canal: ${canal}. Domicilio: ${expediente.infractor.domicilio}.`,
              adjuntos: [
                {
                  id: `adj-ced-${Date.now()}`,
                  nombre: `cedula_${expediente.numero.replace("/", "-")}.pdf`,
                  tipo: "pdf",
                  estado: "Activo",
                  src: URL.createObjectURL(pdf),
                },
              ],
            },
            { foja: Math.max(expediente.foja, to) },
          )
        }}
      >
        <div className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
          <Field label="Canal de diligenciamiento">
            <Select value={canal} onValueChange={(v) => v && setCanal(v as CanalDiligenciamiento)}>
              <SelectTrigger className={`${inputClass} w-full`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CANALES_DILIGENCIAMIENTO.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <label className="flex items-start gap-3 text-sm text-zinc-200">
            <Checkbox
              checked={includePayment}
              disabled={disabledPayment}
              onCheckedChange={(checked) => {
                const next = checked === true
                setIncludePayment(next)
                refreshText(next, includeDecision, selectedDecisionN)
              }}
            />
            <span>
              Incluir Talón de Pago Voluntario (-30%)
              {disabledPayment && (
                <span className="text-xs text-zinc-500">
                  {" "}
                  (
                  {todosReincidentes
                    ? "deshabilitado por reincidencia en todos los artículos — Art. 50"
                    : "deshabilitado por Descargo activo o archivo"}
                  )
                </span>
              )}
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm text-zinc-200">
            <Checkbox
              checked={includeDecision}
              disabled={resoluciones.length === 0}
              onCheckedChange={(checked) => {
                const next = checked === true
                setIncludeDecision(next)
                refreshText(includePayment, next, selectedDecisionN)
              }}
            />
            <span>
              Incluir transcripción de Decreto / Providencia / Sentencia
              {resoluciones.length === 0 && <span className="text-xs text-zinc-500"> (sin resoluciones cargadas en el expediente)</span>}
            </span>
          </label>
          {includeDecision && resoluciones.length > 0 && (
            <Select
              value={selectedDecisionN}
              onValueChange={(v) => {
                if (!v) return
                setSelectedDecisionN(v)
                refreshText(includePayment, true, v)
              }}
            >
              <SelectTrigger className={`${inputClass} w-full`}>
                <SelectValue placeholder="Elegir decreto o sentencia a transcribir" />
              </SelectTrigger>
              <SelectContent>
                {resoluciones.map((r) => (
                  <SelectItem key={r.n} value={String(r.n)}>
                    Entrada #{r.n} — {r.titulo} ({r.categoriaDocumental})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Foja Desde">
            <Input
              type="number"
              min={1}
              value={from}
              onChange={(event) => {
                const value = Number(event.target.value)
                setFrom(value)
                if (to < value) setTo(value)
              }}
              className={inputClass}
            />
          </Field>
          <Field label="Foja Hasta">
            <Input
              type="number"
              min={from}
              value={to}
              onChange={(event) => setTo(Number(event.target.value))}
              className={inputClass}
            />
          </Field>
        </div>
        {overlap && (
          <p role="alert" className="text-sm text-red-300">
            El rango se superpone con fojas activas del expediente.
          </p>
        )}
        <Field label="Texto editable" htmlFor="cedula-text">
          <Textarea
            id="cedula-text"
            rows={12}
            value={text}
            onChange={(event) => setText(event.target.value)}
            className={`${inputClass} font-mono text-xs leading-relaxed`}
          />
        </Field>
      </form>
    </Shell>
  )
}

export const ACTION_DIALOGS: Record<ActionKey, (props: DialogProps) => ReactNode> = {
  entrada: EntradaDialog,
  descargo: DescargoDialog,
  recurso: RecursoDialog,
  notificar: CedulaDialog,
  sentencia: SentenciaDialog,
}
