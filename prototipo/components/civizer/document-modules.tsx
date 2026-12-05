"use client"

import { useState, type Dispatch, type ReactNode, type SetStateAction } from "react"
import {
  AlertTriangle,
  Archive,
  Download,
  Eye,
  FileText,
  History,
  Lock,
  Plus,
  Printer,
  RotateCcw,
  ScrollText,
  Tag,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  CATEGORIAS_DOCUMENTALES,
  USUARIO_ACTUAL,
  formatFecha,
  getNextFreeFoja,
  hasFojaOverlap,
  nowIso,
  type CategoriaDocumental,
  type Expediente,
} from "@/lib/expedientes"
import { buildPdf, downloadBlob } from "@/lib/pdf"
import {
  renderPlantilla,
  validarVariablesPlantilla,
  VARIABLES_PLANTILLA,
  type AuditoriaPlantilla,
  type PlantillaDocumental,
} from "@/lib/plantillas"
import { PageHeader } from "./page-header"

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

function makeAudit(operacion: AuditoriaPlantilla["operacion"], detalle: string): AuditoriaPlantilla {
  return {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    operacion,
    fecha: nowIso(),
    usuario: USUARIO_ACTUAL,
    detalle,
  }
}

export function PlantillasModule({
  expedientes,
  plantillas,
  onChangePlantillas,
  onEmit,
}: {
  expedientes: Expediente[]
  plantillas: PlantillaDocumental[]
  onChangePlantillas: Dispatch<SetStateAction<PlantillaDocumental[]>>
  onEmit: (
    expedienteNumero: string,
    titulo: string,
    categoria: CategoriaDocumental,
    texto: string,
    fojaDesde: number,
    fojaHasta: number,
  ) => void
}) {
  const [activeId, setActiveId] = useState<number | null>(null)
  const [editing, setEditing] = useState(false)
  const [auditTemplate, setAuditTemplate] = useState<PlantillaDocumental | null>(null)
  const [title, setTitle] = useState("")
  const [category, setCategory] = useState<CategoriaDocumental>("Providencia")
  const [body, setBody] = useState("")
  const [expedienteNumber, setExpedienteNumber] = useState(expedientes[0]?.numero ?? "")
  const [from, setFrom] = useState(expedientes[0] ? getNextFreeFoja(expedientes[0]) : 1)
  const [to, setTo] = useState(expedientes[0] ? getNextFreeFoja(expedientes[0]) : 1)

  const expediente = expedientes.find((item) => item.numero === expedienteNumber)
  const isExpedienteArchived = expediente?.estado === "Archivo Definitivo"
  const selectedTemplate = plantillas.find((item) => item.id === activeId)
  const preview = expediente ? renderPlantilla(body, expediente) : body
  const hasSinDato = preview.includes("[SIN DATO]")
  const folioOverlap = expediente ? hasFojaOverlap(expediente, from, to) : false

  // Validaciones RF-PLA-02 y RF-PLA-03 en modo edición
  const duplicateName =
    editing &&
    title.trim().length > 0 &&
    plantillas.some(
      (item) => item.id !== activeId && item.nombre.trim().toLocaleLowerCase("es-AR") === title.trim().toLocaleLowerCase("es-AR"),
    )
  const invalidVariables = editing ? validarVariablesPlantilla(body) : []

  const openTemplate = (template: PlantillaDocumental, shouldEdit = false) => {
    setActiveId(template.id)
    setTitle(template.nombre)
    setCategory(template.categoria)
    setBody(template.cuerpo)
    setExpedienteNumber(expedientes[0]?.numero ?? "")
    setFrom(expedientes[0] ? getNextFreeFoja(expedientes[0]) : 1)
    setTo(expedientes[0] ? getNextFreeFoja(expedientes[0]) : 1)
    setEditing(shouldEdit)
  }

  const close = () => {
    setActiveId(null)
    setEditing(false)
  }

  const saveTemplate = () => {
    if (!title.trim() || !body.trim() || duplicateName || invalidVariables.length > 0) return
    if (activeId == null) {
      onChangePlantillas((items) => [
        ...items,
        {
          id: Math.max(0, ...items.map((item) => item.id)) + 1,
          nombre: title.trim(),
          categoria: category,
          cuerpo: body,
          usos: 0,
          activa: true,
          auditoria: [makeAudit("CREACION", `Alta de plantilla "${title.trim()}" (${category}).`)],
        },
      ])
      toast.success(`Plantilla "${title.trim()}" creada`)
    } else {
      onChangePlantillas((items) =>
        items.map((item) =>
          item.id === activeId
            ? {
                ...item,
                nombre: title.trim(),
                categoria: category,
                cuerpo: body,
                auditoria: [
                  makeAudit("MODIFICACION", `Actualización de contenido/categoría (${category}).`),
                  ...(item.auditoria ?? []),
                ],
              }
            : item,
        ),
      )
      toast.success(`Plantilla "${title.trim()}" actualizada`)
    }
    setEditing(false)
  }

  const addTemplate = () => {
    setActiveId(null)
    setTitle("")
    setCategory("Providencia")
    setBody("")
    setExpedienteNumber(expedientes[0]?.numero ?? "")
    setFrom(expedientes[0] ? getNextFreeFoja(expedientes[0]) : 1)
    setTo(expedientes[0] ? getNextFreeFoja(expedientes[0]) : 1)
    setEditing(true)
  }

  const downloadOnlyPdf = () => {
    if (!expediente || !preview.trim()) return
    const pdf = buildPdf(title, preview)
    downloadBlob(pdf, `${expediente.numero.replace("/", "-")}-${title.toLowerCase().replaceAll(" ", "-")}.pdf`)
    toast.success("PDF generado sin modificar el expediente (RF-PLA-10)")
  }

  const emit = () => {
    if (!expediente || !selectedTemplate || !preview.trim() || isExpedienteArchived) return
    const pdf = buildPdf(title, preview)
    downloadBlob(pdf, `${expediente.numero.replace("/", "-")}-${title.toLowerCase().replaceAll(" ", "-")}.pdf`)
    onEmit(expediente.numero, title, selectedTemplate.categoria, preview, from, to)
    onChangePlantillas((items) =>
      items.map((item) => (item.id === selectedTemplate.id ? { ...item, usos: item.usos + 1 } : item)),
    )
    close()
  }

  const deactivate = (template: PlantillaDocumental) => {
    if (template.usos === 0) {
      onChangePlantillas((items) => items.filter((item) => item.id !== template.id))
      toast.success(`Plantilla "${template.nombre}" eliminada (sin uso histórico)`)
    } else {
      onChangePlantillas((items) =>
        items.map((item) =>
          item.id === template.id
            ? {
                ...item,
                activa: false,
                auditoria: [
                  makeAudit("BAJA_LOGICA", `Desactivada por baja lógica (${item.usos} usos históricos).`),
                  ...(item.auditoria ?? []),
                ],
              }
            : item,
        ),
      )
      toast.success(`Plantilla "${template.nombre}" dada de Baja Lógica`)
    }
  }

  const reactivate = (template: PlantillaDocumental) => {
    onChangePlantillas((items) =>
      items.map((item) =>
        item.id === template.id
          ? {
              ...item,
              activa: true,
              auditoria: [
                makeAudit("REACTIVACION", "Plantilla reactivada para emisión y selección en + Nueva Entrada."),
                ...(item.auditoria ?? []),
              ],
            }
          : item,
      ),
    )
    toast.success(`Plantilla "${template.nombre}" reactivada`)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        breadcrumb={["Administración", "Configuración", "Plantillas"]}
        title="Plantillas Documentales"
        subtitle="Catálogo reutilizable sincronizado con + Nueva Entrada, variables dinámicas y emisión sobre expedientes."
        action={
          <Button className="bg-blue-600 text-white hover:bg-blue-700" onClick={addTemplate}>
            <Plus /> Nueva Plantilla
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {plantillas.map((template) => (
          <article
            key={template.id}
            className={`flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-[#18181b] p-5 ${!template.activa ? "opacity-70" : ""}`}
          >
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-rose-900/60 bg-rose-950/40 text-rose-300">
                <ScrollText className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold text-white">{template.nombre}</h2>
                <p className="mt-1 text-sm text-zinc-400">
                  {template.categoria} · {template.usos ? `Usada ${template.usos} veces` : "Sin uso histórico"}
                </p>
              </div>
            </div>
            {!template.activa && (
              <span className="w-fit rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs text-amber-200">
                Inactiva (Baja Lógica)
              </span>
            )}
            <div className="mt-auto flex flex-wrap gap-2">
              {template.activa ? (
                <>
                  <Button
                    variant="outline"
                    className="border-zinc-700 bg-transparent"
                    onClick={() => openTemplate(template)}
                  >
                    <Eye /> Previsualizar
                  </Button>
                  <Button className="bg-blue-600 text-white" onClick={() => openTemplate(template)}>
                    <FileText /> Emitir
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={template.usos ? `Desactivar ${template.nombre}` : `Eliminar ${template.nombre}`}
                    onClick={() => deactivate(template)}
                  >
                    {template.usos ? <Archive /> : <X />}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Editar ${template.nombre}`}
                    onClick={() => openTemplate(template, true)}
                  >
                    <Tag />
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  className="border-emerald-700/60 bg-emerald-950/30 text-emerald-200 hover:bg-emerald-950/60"
                  onClick={() => reactivate(template)}
                >
                  <RotateCcw className="size-4" /> Reactivar
                </Button>
              )}
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Auditoría de ${template.nombre}`}
                onClick={() => setAuditTemplate(template)}
              >
                <History />
              </Button>
            </div>
          </article>
        ))}
      </div>

      {/* Modal Edición / Emisión */}
      <Dialog open={activeId !== null || editing} onOpenChange={(open) => !open && close()}>
        <DialogContent className="max-h-[94vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editing ? (activeId == null ? "Crear plantilla" : "Editar plantilla") : `Emitir: ${title}`}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Editá el cuerpo y agregá variables dinámicas autorizadas con los chips."
                : "Elegí el expediente y revisá el texto autocompletado antes de emitir o descargar PDF."}
            </DialogDescription>
          </DialogHeader>
          {editing ? (
            <div className="flex flex-col gap-4">
              <Field label="Nombre">
                <Input value={title} onChange={(event) => setTitle(event.target.value)} className="border-zinc-700 bg-[#0e0e11]" />
              </Field>
              {duplicateName && (
                <p role="alert" className="text-xs text-red-300">
                  Ya existe otra plantilla con este nombre exacto (RF-PLA-02).
                </p>
              )}
              <Field label="Categoría Documental">
                <Select value={category} onValueChange={(value) => value && setCategory(value as CategoriaDocumental)}>
                  <SelectTrigger className="w-full border-zinc-700 bg-[#0e0e11]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIAS_DOCUMENTALES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <div className="flex flex-wrap gap-2">
                {VARIABLES_PLANTILLA.map((variable) => (
                  <button
                    type="button"
                    key={variable}
                    onClick={() => setBody((value) => `${value}${value ? " " : ""}${variable}`)}
                    className="rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 font-mono text-[11px] text-blue-200 hover:bg-blue-500/20"
                  >
                    {variable}
                  </button>
                ))}
              </div>
              <Field label="Cuerpo de texto">
                <Textarea
                  rows={12}
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  className="border-zinc-700 bg-[#0e0e11] font-mono text-xs"
                />
              </Field>
              {invalidVariables.length > 0 && (
                <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
                  Variables no autorizadas detectadas (RF-PLA-03): <strong>{invalidVariables.join(", ")}</strong>. Usá solo los chips permitidos.
                </p>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Expediente">
                  <Select
                    value={expedienteNumber}
                    onValueChange={(value) => {
                      if (!value) return
                      setExpedienteNumber(value)
                      const next = expedientes.find((item) => item.numero === value)
                      setFrom(next ? getNextFreeFoja(next) : 1)
                      setTo(next ? getNextFreeFoja(next) : 1)
                    }}
                  >
                    <SelectTrigger className="w-full border-zinc-700 bg-[#0e0e11]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {expedientes.map((item) => (
                        <SelectItem key={item.numero} value={item.numero}>
                          {item.numero} · {item.infractor.nombre}
                          {item.estado === "Archivo Definitivo" ? " (Archivado)" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Foja Desde">
                  <Input
                    type="number"
                    min={1}
                    value={from}
                    disabled={isExpedienteArchived}
                    onChange={(event) => {
                      const value = Number(event.target.value)
                      setFrom(value)
                      if (to < value) setTo(value)
                    }}
                    className="border-zinc-700 bg-[#0e0e11]"
                  />
                </Field>
                <Field label="Foja Hasta">
                  <Input
                    type="number"
                    min={from}
                    value={to}
                    disabled={isExpedienteArchived}
                    onChange={(event) => setTo(Number(event.target.value))}
                    className="border-zinc-700 bg-[#0e0e11]"
                  />
                </Field>
              </div>

              {isExpedienteArchived && (
                <div role="alert" className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                  <Lock className="mt-0.5 size-4 shrink-0" />
                  <span>
                    El expediente <strong>{expediente?.numero}</strong> está en <strong>Archivo Definitivo</strong> (solo lectura, RF-PLA-09). No se puede incorporar como Entrada Documental, pero podés usar <strong>Solo Imprimir / Descargar PDF</strong>.
                  </span>
                </div>
              )}

              {hasSinDato && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                  <span>
                    Se detectaron marcadores <strong className="font-mono">[SIN DATO]</strong> por campos faltantes en el expediente (RF-PLA-06). Revisá o editá el texto antes de emitir.
                  </span>
                </div>
              )}

              {!isExpedienteArchived && folioOverlap && (
                <p role="alert" className="text-xs text-red-300">
                  El rango se superpone con fojas activas del expediente.
                </p>
              )}

              <Field label="Texto editable con variables resueltas">
                <Textarea
                  rows={14}
                  value={preview}
                  onChange={(event) => setBody(event.target.value)}
                  className="border-zinc-700 bg-[#0e0e11] font-mono text-xs leading-relaxed"
                />
              </Field>
            </div>
          )}
          <DialogFooter className="flex-wrap gap-2">
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={close}>
              Cerrar
            </Button>
            {editing ? (
              <Button
                className="bg-blue-600 text-white"
                disabled={!title.trim() || !body.trim() || duplicateName || invalidVariables.length > 0}
                onClick={saveTemplate}
              >
                Guardar Plantilla
              </Button>
            ) : (
              <>
                <Button
                  variant="outline"
                  className="border-zinc-700 bg-transparent text-zinc-200"
                  disabled={!expediente || !preview.trim()}
                  onClick={downloadOnlyPdf}
                >
                  <Printer className="size-4" /> Solo Imprimir / Descargar PDF
                </Button>
                <Button
                  className="bg-blue-600 text-white"
                  disabled={!expediente || isExpedienteArchived || to < from || folioOverlap}
                  onClick={emit}
                >
                  <Download /> Subir al Expediente e Imprimir PDF
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Auditoría de Plantilla */}
      <Dialog open={Boolean(auditTemplate)} onOpenChange={(open) => !open && setAuditTemplate(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Auditoría: {auditTemplate?.nombre}</DialogTitle>
            <DialogDescription>Historial de altas, modificaciones, bajas lógicas y reactivaciones.</DialogDescription>
          </DialogHeader>
          {auditTemplate?.auditoria && auditTemplate.auditoria.length > 0 ? (
            <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
              {auditTemplate.auditoria.map((a) => (
                <li key={a.id} className="rounded-xl border border-zinc-800 bg-[#121215] p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-200">{a.operacion}</span>
                    <span className="font-mono text-zinc-500">{formatFecha(a.fecha, true)}</span>
                  </div>
                  <p className="mt-1.5 text-zinc-300">{a.detalle}</p>
                  <p className="mt-1 text-[11px] text-zinc-500">Por {a.usuario}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500">Plantilla precargada de catálogo inicial. Aún no registra modificaciones en esta sesión.</p>
          )}
          <DialogFooter>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setAuditTemplate(null)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
