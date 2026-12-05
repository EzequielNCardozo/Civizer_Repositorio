"use client"

import { useMemo, useState } from "react"
import { AlertTriangle, BadgePercent, Check, Plus, ShieldAlert, SlidersHorizontal, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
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
import {
  ESTADOS_SANCION_NO_MONETARIA,
  TIPOS_SANCION_NO_MONETARIA,
  calcularArticulo,
  calcularLiquidacion,
  calcularPagoVoluntarioPersonalizado,
  formatARS,
  getArticulosActivos,
  getPagoVoluntarioEstado,
  tieneSentencia,
  type ArticuloExpediente,
  type CostoOperativo,
  type EstadoSancionNoMonetaria,
  type Expediente,
  type ModoPagoVoluntarioArticulo,
  type SancionNoMonetaria,
  type TipoSancionNoMonetaria,
} from "@/lib/expedientes"
import { Checkbox } from "@/components/ui/checkbox"
import type { ActionSubmit } from "./action-dialogs"
import type { DemoRole } from "./topbar"

const inputClass = "border-zinc-700 bg-[#0e0e11]"

const SANCTION_BADGE: Record<EstadoSancionNoMonetaria, string> = {
  "Pendiente / En Curso": "border-amber-500/30 bg-amber-500/10 text-amber-200",
  Cumplida: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  Incumplida: "border-red-500/30 bg-red-500/10 text-red-300",
  Baja: "border-zinc-700 bg-zinc-900 text-zinc-400 line-through",
}

export function SancionesCard({
  expediente,
  role,
  onAction,
}: {
  expediente: Expediente
  role: DemoRole
  onAction: ActionSubmit
}) {
  const [pagoOpen, setPagoOpen] = useState(false)
  const [modosPV, setModosPV] = useState<Record<string, ModoPagoVoluntarioArticulo>>({})
  const [incluirCostosPV, setIncluirCostosPV] = useState(true)
  const [manageOpen, setManageOpen] = useState(false)
  const [bajaTarget, setBajaTarget] = useState<{ kind: "costo" | "sancion"; id: string; label: string } | null>(null)
  const [bajaMotivo, setBajaMotivo] = useState("")
  const [estadoTarget, setEstadoTarget] = useState<{ id: string; tipo: string; nextEstado: EstadoSancionNoMonetaria } | null>(null)
  const [estadoObs, setEstadoObs] = useState("")

  // Draft para gestión previa de liquidación por artículo (solo Juez / Admin)
  const [articulosDraft, setArticulosDraft] = useState<ArticuloExpediente[]>([])
  const [costosDraft, setCostosDraft] = useState<CostoOperativo[]>([])
  const [sancionesDraft, setSancionesDraft] = useState<SancionNoMonetaria[]>([])
  const [newConcepto, setNewConcepto] = useState("")
  const [newCantidad, setNewCantidad] = useState("1")
  const [newUnidad, setNewUnidad] = useState("global")
  const [newUnitario, setNewUnitario] = useState("")
  const [newTipo, setNewTipo] = useState<TipoSancionNoMonetaria>("Clausura")
  const [newDesc, setNewDesc] = useState("")
  const [newPlazo, setNewPlazo] = useState("")

  const archived = expediente.estado === "Archivo Definitivo"
  const canManage = (role === "Juez de Faltas" || role === "Administrador") && !archived
  const payment = getPagoVoluntarioEstado(expediente)
  const descargoActivo = expediente.descargoActivo ?? expediente.estado === "En Descargo"
  const activos = getArticulosActivos(expediente)
  const costosActivos = expediente.costosOperativos.filter((c) => c.estado === "Activo")
  const sancionesActivas = expediente.sancionesNoMonetarias.filter((s) => s.estado !== "Baja")
  const liquidacion = calcularLiquidacion(expediente)

  const pagoBloqueado =
    descargoActivo ||
    tieneSentencia(expediente) ||
    Boolean(expediente.pagoVoluntarioPagado) ||
    expediente.estado === "Allanado" ||
    liquidacion.todosReincidentes ||
    archived

  const openPagoModal = () => {
    const initial: Record<string, ModoPagoVoluntarioArticulo> = {}
    for (const art of activos) {
      initial[art.id] = art.porcentajeReincidencia > 0 ? "sinDescuento" : "descuento30"
    }
    setModosPV(initial)
    setIncluirCostosPV(costosActivos.length > 0)
    setPagoOpen(true)
  }

  const pvResumen = useMemo(
    () => calcularPagoVoluntarioPersonalizado(expediente, modosPV, incluirCostosPV),
    [expediente, modosPV, incluirCostosPV],
  )

  const openManage = () => {
    setArticulosDraft(expediente.articulos.map((a) => ({ ...a, uecFijadas: a.uecFijadas ?? a.minimoUEC })))
    setCostosDraft(expediente.costosOperativos.map((c) => ({ ...c })))
    setSancionesDraft(expediente.sancionesNoMonetarias.map((s) => ({ ...s })))
    setNewConcepto("")
    setNewCantidad("1")
    setNewUnidad("global")
    setNewUnitario("")
    setNewDesc("")
    setNewPlazo("")
    setManageOpen(true)
  }

  const updateArtDraft = (id: string, patch: Partial<ArticuloExpediente>) => {
    setArticulosDraft((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } : x)))
  }

  const draftLiquidacion = useMemo(
    () =>
      calcularLiquidacion({
        articulos: articulosDraft,
        costosOperativos: costosDraft,
        uecCongelada: expediente.uecCongelada,
      }),
    [articulosDraft, costosDraft, expediente.uecCongelada],
  )

  const draftError = useMemo(() => {
    for (const art of articulosDraft.filter((a) => a.estado === "Activo")) {
      const val = art.uecFijadas ?? 0
      if (val < 0 || (val !== 0 && (val < art.minimoUEC || val > art.maximoUEC))) {
        return `${art.codigo}: las UEC deben ser 0 o encontrarse entre ${art.minimoUEC} y ${art.maximoUEC}.`
      }
      if (art.porcentajeReincidencia < 0) {
        return `${art.codigo}: el porcentaje de reincidencia no puede ser negativo.`
      }
      if (art.porcentajeReincidencia > 0 && !art.motivoReincidencia.trim()) {
        return `${art.codigo}: ingresá el motivo obligatorio para el recargo por reincidencia (${art.porcentajeReincidencia}%).`
      }
      if (art.porcentajeDescuento < 0 || art.porcentajeDescuento > 100) {
        return `${art.codigo}: el porcentaje de descuento debe estar entre 0% y 100%.`
      }
      if (art.porcentajeDescuento > 0 && !art.motivoDescuento.trim()) {
        return `${art.codigo}: ingresá el motivo obligatorio para el descuento (${art.porcentajeDescuento}%).`
      }
    }
    return null
  }, [articulosDraft])

  const saveLiquidacion = () => {
    if (draftError) return
    const resumen = [
      `Total ${draftLiquidacion.totalUEC} UEC (Base ${formatARS(draftLiquidacion.subtotalMultasBaseARS)})`,
      draftLiquidacion.totalReincidenciaARS > 0 ? `Reincidencias +${formatARS(draftLiquidacion.totalReincidenciaARS)}` : "",
      draftLiquidacion.totalDescuentosARS > 0 ? `Descuentos -${formatARS(draftLiquidacion.totalDescuentosARS)}` : "",
      draftLiquidacion.subtotalCostosARS > 0 ? `Costos ${formatARS(draftLiquidacion.subtotalCostosARS)}` : "",
      `→ Total ${formatARS(draftLiquidacion.totalGeneralARS)}`,
    ]
      .filter(Boolean)
      .join(" · ")

    onAction(
      {
        titulo: "Actualización de Sanciones y Liquidación",
        tipo: "Modificación",
        categoriaHistorial: "modificacion",
        descripcion: resumen,
      },
      {
        articulos: articulosDraft,
        costosOperativos: costosDraft,
        sancionesNoMonetarias: sancionesDraft,
      },
      {
        tipoCambio: "Sanciones / Liquidación",
        razon: "Fijación / ajuste por artículo de UEC, recargos por reincidencia, descuentos, costos o sanciones no monetarias.",
        resumenCambios: resumen,
      },
    )
    setManageOpen(false)
    toast.success("Liquidación y sanciones actualizadas")
  }

  const savePayment = () => {
    const detalleArts = pvResumen.items
      .map((a) => {
        if (a.modoAplicado === "ceroUEC") {
          return `${a.codigo}: 0 UEC (Concurso / Eximido Art. 37 · $0)`
        }
        if (a.modoAplicado === "sinDescuento") {
          return `${a.codigo}: sin -30%${a.excluidoPorReincidencia ? ` (reincidencia +${a.porcentajeReincidencia}% Art. 50)` : " (decisión del operador)"} (${formatARS(a.importeARS)})`
        }
        return `${a.codigo}: ${a.minimoUEC} UEC mín. −30% (${formatARS(a.importeARS)})`
      })
      .join(" | ")
    const costosTxt =
      pvResumen.subtotalCostosARS > 0 ? ` + Costos Operativos Extras (100% Art. 50): ${formatARS(pvResumen.subtotalCostosARS)}.` : ""
    const desc = `Allanamiento y Pago Voluntario confirmado (${detalleArts}).${costosTxt} Total liquidado: ${formatARS(pvResumen.totalARS)} ARS. Estado cambiado automáticamente a Allanado.`

    onAction(
      {
        titulo: "Allanamiento — Pago Voluntario (-30%) confirmado",
        tipo: "Pago",
        categoriaHistorial: "estado",
        descripcion: desc,
      },
      {
        pagoVoluntarioPagado: true,
        pagoVoluntarioMontoARS: pvResumen.totalARS,
        estado: "Allanado",
      },
      {
        tipoCambio: "Sanciones / Liquidación",
        razon: "Allanamiento del presunto infractor con Pago Voluntario (-30%) selectivo por artículo.",
        resumenCambios: desc,
      },
    )
    setPagoOpen(false)
    toast.success("Pago Voluntario confirmado — Expediente en estado Allanado")
  }

  return (
    <section aria-labelledby="infracciones-title" className="flex flex-col rounded-2xl border border-zinc-800 bg-[#18181b] p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="infracciones-title" className="text-base font-semibold text-white">
            Artículos e Infracciones / Sanciones Asignadas
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            {activos.length} {activos.length === 1 ? "artículo activo" : "artículos activos"} · UEC Congelada:{" "}
            <span className="font-mono font-semibold text-blue-300">{formatARS(liquidacion.uecCongelada)} ARS</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-200">
            {tieneSentencia(expediente)
              ? "Multa de Sentencia"
              : expediente.pagoVoluntarioPagado || expediente.estado === "Allanado"
                ? "Allanado · Pago Voluntario"
                : "Liquidación en trámite"}
          </span>
          {canManage ? (
            <Button size="sm" variant="outline" className="h-8 border-zinc-700 bg-transparent text-xs" onClick={openManage}>
              <SlidersHorizontal className="size-3.5" /> Fijar / Liquidar
            </Button>
          ) : (
            !archived && (
              <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-400">
                Solo Juez / Admin
              </span>
            )
          )}
        </div>
      </div>

      {/* Lista de Artículos con desglose individual de Reincidencia y Descuento */}
      <ul className="mt-4 flex flex-col gap-2.5">
        {activos.map((art) => {
          const calc = calcularArticulo(art, liquidacion.uecCongelada)
          return (
            <li key={art.id} className="rounded-xl border border-zinc-800 bg-[#121215] p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-zinc-100">
                    {art.codigo} — {art.descripcion}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Rango legal: {art.minimoUEC} a {art.maximoUEC} UEC (admite 0 UEC)
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-semibold text-white">{calc.uec} UEC</p>
                  <p className="font-mono text-xs text-zinc-300">{formatARS(calc.importeFinalARS)} ARS</p>
                </div>
              </div>
              {(calc.porcentajeReincidencia > 0 || calc.porcentajeDescuento > 0) && (
                <div className="mt-2 flex flex-wrap gap-1.5 border-t border-zinc-800/80 pt-2 text-[11px]">
                  <span className="rounded bg-zinc-900 px-2 py-0.5 font-mono text-zinc-400">
                    Base: {formatARS(calc.baseARS)}
                  </span>
                  {calc.porcentajeReincidencia > 0 && (
                    <span
                      title={art.motivoReincidencia}
                      className="rounded-full border border-orange-500/30 bg-orange-500/10 px-2 py-0.5 text-orange-200"
                    >
                      Reincidencia +{calc.porcentajeReincidencia}% (+{formatARS(calc.montoReincidenciaARS)}) · Sin -30% Art. 50
                    </span>
                  )}
                  {calc.porcentajeDescuento > 0 && (
                    <span
                      title={art.motivoDescuento}
                      className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-200"
                    >
                      Descuento −{calc.porcentajeDescuento}% (−{formatARS(calc.montoDescuentoARS)})
                    </span>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {/* Costos Operativos y Sanciones No Monetarias */}
      {(costosActivos.length > 0 || sancionesActivas.length > 0) && (
        <div className="mt-3 flex flex-col gap-2 rounded-xl border border-zinc-800 bg-[#121215] p-3.5 text-xs">
          {costosActivos.length > 0 && (
            <div>
              <p className="font-semibold uppercase tracking-wide text-zinc-500">Costos Operativos Extras</p>
              <ul className="mt-1.5 flex flex-col gap-1">
                {costosActivos.map((c) => (
                  <li key={c.id} className="flex justify-between gap-2 text-zinc-300">
                    <span>
                      {c.concepto} ({c.cantidad} {c.unidad} × {formatARS(c.costoUnitario)})
                    </span>
                    <span className="font-mono text-zinc-100">{formatARS(c.cantidad * c.costoUnitario)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {sancionesActivas.length > 0 && (
            <div className={costosActivos.length > 0 ? "border-t border-zinc-800 pt-2" : ""}>
              <p className="font-semibold uppercase tracking-wide text-zinc-500">Sanciones No Monetarias</p>
              <ul className="mt-1.5 flex flex-col gap-1.5">
                {sancionesActivas.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 text-zinc-300">
                    <span>
                      <strong className="text-zinc-100">{s.tipo}:</strong> {s.descripcion} ({s.plazo})
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] ${SANCTION_BADGE[s.estado]}`}>
                      {s.estado}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Pie: Detalle de Liquidación con Suma de UEC y Cálculo Total en Pesos */}
      <div className="mt-4 rounded-xl border border-blue-900/50 bg-blue-950/20 p-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-300">Detalle de Liquidación</p>
        <dl className="mt-2.5 flex flex-col gap-1.5 text-sm">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-zinc-400">Suma total de UEC ({activos.length} art.)</dt>
            <dd className="font-mono font-semibold text-white">
              {liquidacion.totalUEC} UEC × {formatARS(liquidacion.uecCongelada)} = {formatARS(liquidacion.subtotalMultasBaseARS)}
            </dd>
          </div>
          {liquidacion.totalReincidenciaARS > 0 && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <dt className="text-orange-300">Recargos por reincidencia (por artículo)</dt>
              <dd className="font-mono text-orange-300">+{formatARS(liquidacion.totalReincidenciaARS)}</dd>
            </div>
          )}
          {liquidacion.totalDescuentosARS > 0 && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <dt className="text-emerald-300">Descuentos aplicados (por artículo)</dt>
              <dd className="font-mono text-emerald-300">−{formatARS(liquidacion.totalDescuentosARS)}</dd>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 text-xs">
            <dt className="text-zinc-400">Costos operativos extras</dt>
            <dd className="font-mono text-zinc-200">{formatARS(liquidacion.subtotalCostosARS)}</dd>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-blue-900/50 pt-2">
            <dt className="font-semibold text-white">Total en Pesos</dt>
            <dd className="font-mono text-lg font-bold text-white">{formatARS(liquidacion.totalGeneralARS)} ARS</dd>
          </div>
          {(expediente.pagoVoluntarioPagado || expediente.estado === "Allanado") && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-lime-500/30 bg-lime-500/10 px-2.5 py-1.5 text-xs text-lime-200">
              <span>Pago Voluntario liquidado (Allanado)</span>
              <span className="font-mono font-semibold">
                {formatARS(expediente.pagoVoluntarioMontoARS ?? liquidacion.pagoVoluntarioTotalARS)} ARS
              </span>
            </div>
          )}
        </dl>
      </div>

      {liquidacion.todosReincidentes && !archived && !tieneSentencia(expediente) && !descargoActivo && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-orange-500/30 bg-orange-500/10 p-3 text-xs text-orange-200">
          <AlertTriangle className="size-4 shrink-0" />
          Pago Voluntario (-30%) bloqueado: todos los artículos activos registran reincidencia (Art. 50).
        </div>
      )}

      {payment.estado === "vencido" && !pagoBloqueado && (
        <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          El plazo de 5 días hábiles venció. Puede otorgar el Pago Voluntario igualmente a criterio de Secretaría o del Juez.
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button className="bg-blue-600 text-white hover:bg-blue-700" disabled={pagoBloqueado} onClick={openPagoModal}>
          <BadgePercent className="size-4" /> Pago Voluntario (-30%)
        </Button>
      </div>

      {/* Modal de Pago Voluntario / Allanamiento (potestad por artículo + 0 UEC Concurso Art. 37 + Costos Art. 50) */}
      <Dialog open={pagoOpen} onOpenChange={setPagoOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader className="pr-8">
            <DialogTitle>Confirmar Allanamiento / Pago Voluntario (-30%)</DialogTitle>
            <DialogDescription>
              Elegí el criterio para cada artículo: aplicar −30% sobre el mínimo legal (UEC {formatARS(liquidacion.uecCongelada)}), liquidar sin descuento (100%) o fijar 0 UEC por absorción/concurso (Art. 37). Los artículos con reincidencia no admiten −30% (Art. 50). Al confirmar, el expediente pasará a <strong>Allanado</strong>.
            </DialogDescription>
          </DialogHeader>

          <ul className="flex flex-col gap-2.5">
            {pvResumen.items.map((a) => (
              <li key={a.id} className="flex flex-col gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-zinc-100">
                      {a.codigo} — {a.descripcion}
                    </p>
                    <p className="mt-0.5 text-zinc-400">
                      Mínimo legal: {a.minimoUEC} UEC ({formatARS(a.baseARS)})
                      {a.excluidoPorReincidencia ? ` · Reincidencia +${a.porcentajeReincidencia}% (sin -30% Art. 50)` : ""}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-white">{formatARS(a.importeARS)} ARS</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={a.modoAplicado === "descuento30" ? "default" : "outline"}
                    disabled={a.excluidoPorReincidencia}
                    onClick={() => setModosPV((prev) => ({ ...prev, [a.id]: "descuento30" }))}
                    className={
                      a.modoAplicado === "descuento30"
                        ? "h-7 bg-emerald-600 text-xs text-white hover:bg-emerald-700"
                        : "h-7 border-zinc-700 bg-transparent text-xs text-zinc-300"
                    }
                  >
                    Aplicar −30%
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={a.modoAplicado === "sinDescuento" ? "default" : "outline"}
                    onClick={() => setModosPV((prev) => ({ ...prev, [a.id]: "sinDescuento" }))}
                    className={
                      a.modoAplicado === "sinDescuento"
                        ? "h-7 bg-amber-600 text-xs text-white hover:bg-amber-700"
                        : "h-7 border-zinc-700 bg-transparent text-xs text-zinc-300"
                    }
                  >
                    Sin descuento (100%)
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={a.modoAplicado === "ceroUEC" ? "default" : "outline"}
                    onClick={() => setModosPV((prev) => ({ ...prev, [a.id]: "ceroUEC" }))}
                    className={
                      a.modoAplicado === "ceroUEC"
                        ? "h-7 bg-zinc-700 text-xs text-white hover:bg-zinc-600"
                        : "h-7 border-zinc-700 bg-transparent text-xs text-zinc-300"
                    }
                  >
                    0 UEC (Concurso Art. 37)
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          {costosActivos.length > 0 && (
            <label className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-[#121215] px-4 py-3 text-xs text-zinc-200">
              <span className="flex items-center gap-2.5">
                <Checkbox checked={incluirCostosPV} onCheckedChange={(c) => setIncluirCostosPV(c === true)} />
                <span>
                  Sumar <strong>Costos Operativos Extras al 100%</strong> (Art. 50 — {costosActivos.length}{" "}
                  {costosActivos.length === 1 ? "concepto" : "conceptos"})
                </span>
              </span>
              <span className="font-mono font-semibold text-white">{formatARS(liquidacion.subtotalCostosARS)}</span>
            </label>
          )}

          <div className="flex items-center justify-between rounded-xl border border-blue-900/50 bg-blue-950/20 px-4 py-3 text-sm">
            <div>
              <span className="font-medium text-white">Total a abonar</span>
              <p className="text-xs text-zinc-400">
                Multas: {formatARS(pvResumen.subtotalMultasARS)} · Costos operativos: {formatARS(pvResumen.subtotalCostosARS)}
              </p>
            </div>
            <span className="font-mono text-base font-bold text-white">{formatARS(pvResumen.totalARS)} ARS</span>
          </div>

          <DialogFooter>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setPagoOpen(false)}>
              Cancelar
            </Button>
            <Button className="bg-blue-600 text-white hover:bg-blue-700" disabled={pagoBloqueado} onClick={savePayment}>
              <Check className="size-4" /> Confirmar Pago Voluntario (Allanado)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Fijación Previa y Liquidación por Artículo (Solo Juez / Admin) */}
      <Dialog open={manageOpen} onOpenChange={setManageOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader className="pr-8">
            <DialogTitle>Fijar Sanciones y Liquidación — Expediente {expediente.numero}</DialogTitle>
            <DialogDescription>
              Determiná por artículo las UEC (rango legal o 0 UEC), el recargo por reincidencia (%) y el descuento (%). Estos valores se precargarán automáticamente al dictar Sentencia.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-5">
            {/* UEC, Reincidencia y Descuento por artículo */}
            <div className="flex flex-col gap-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                Artículos imputados (UEC, Reincidencia % y Descuento % por artículo)
              </p>
              {articulosDraft
                .filter((a) => a.estado === "Activo")
                .map((art) => {
                  const calc = calcularArticulo(art, expediente.uecCongelada)
                  return (
                    <div key={art.id} className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-[#0e0e11] p-3.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-zinc-100">
                            {art.codigo} — {art.descripcion}
                          </p>
                          <p className="text-xs text-zinc-500">
                            Rango legal: {art.minimoUEC}–{art.maximoUEC} UEC (o 0 UEC) · Base: {formatARS(calc.baseARS)}
                          </p>
                        </div>
                        <span className="rounded-md border border-blue-900/60 bg-blue-950/30 px-2.5 py-1 font-mono text-xs font-semibold text-blue-200">
                          Neto artículo: {formatARS(calc.importeFinalARS)} ARS
                        </span>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        <div className="flex flex-col gap-1">
                          <Label className="text-xs text-zinc-400">UEC fijadas</Label>
                          <Input
                            type="number"
                            min={0}
                            max={art.maximoUEC}
                            value={art.uecFijadas ?? 0}
                            onChange={(e) => {
                              const val = Number(e.target.value)
                              updateArtDraft(art.id, { uecFijadas: Number.isNaN(val) ? 0 : val })
                            }}
                            className={inputClass}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <Label className="text-xs text-orange-300">Recargo Reincidencia (%)</Label>
                          <Input
                            type="number"
                            min={0}
                            value={art.porcentajeReincidencia}
                            onChange={(e) => updateArtDraft(art.id, { porcentajeReincidencia: Number(e.target.value) || 0 })}
                            className={inputClass}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <Label className="text-xs text-emerald-300">Descuento (%)</Label>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            value={art.porcentajeDescuento}
                            onChange={(e) => updateArtDraft(art.id, { porcentajeDescuento: Number(e.target.value) || 0 })}
                            className={inputClass}
                          />
                        </div>
                      </div>

                      {(art.porcentajeReincidencia > 0 || art.porcentajeDescuento > 0) && (
                        <div className="grid gap-3 sm:grid-cols-2">
                          {art.porcentajeReincidencia > 0 && (
                            <div className="flex flex-col gap-1">
                              <Label className="text-xs text-orange-200">Motivo de reincidencia (obligatorio)</Label>
                              <Input
                                value={art.motivoReincidencia}
                                onChange={(e) => updateArtDraft(art.id, { motivoReincidencia: e.target.value })}
                                placeholder="Ej. 1ª reincidencia Art. 48 (+25%)"
                                className={inputClass}
                              />
                            </div>
                          )}
                          {art.porcentajeDescuento > 0 && (
                            <div className="flex flex-col gap-1">
                              <Label className="text-xs text-emerald-200">Motivo del descuento (obligatorio)</Label>
                              <Input
                                value={art.motivoDescuento}
                                onChange={(e) => updateArtDraft(art.id, { motivoDescuento: e.target.value })}
                                placeholder="Ej. Atenuante por primera falta"
                                className={inputClass}
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
            </div>

            {/* Costos Operativos Extras con etiquetas explícitas */}
            <div className="flex flex-col gap-2.5 border-t border-zinc-800 pt-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Costos Operativos Extras</p>
                <p className="text-xs text-zinc-500">
                  Gastos comunales a cargo del infractor (desmalezado, acarreo, maquinaria). No llevan recargo por reincidencia ni descuento de multa.
                </p>
              </div>
              {costosDraft
                .filter((c) => c.estado === "Activo")
                .map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2 rounded-lg bg-zinc-900 px-3 py-2 text-xs">
                    <span>
                      {c.concepto} ({c.cantidad} {c.unidad} × {formatARS(c.costoUnitario)})
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-zinc-100">{formatARS(c.cantidad * c.costoUnitario)}</span>
                      <button
                        type="button"
                        aria-label={`Dar de baja lógica costo ${c.concepto}`}
                        onClick={() => {
                          setBajaTarget({ kind: "costo", id: c.id, label: c.concepto })
                          setBajaMotivo("")
                        }}
                        className="text-zinc-400 hover:text-red-300"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              <div className="grid items-end gap-2 sm:grid-cols-[1fr_84px_110px_124px_auto]">
                <div className="flex flex-col gap-1">
                  <Label className="text-xs text-zinc-400">Concepto</Label>
                  <Input
                    value={newConcepto}
                    onChange={(e) => setNewConcepto(e.target.value)}
                    placeholder="Ej. Desmalezado / Acarreo"
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label className="text-xs text-zinc-400">Cantidad</Label>
                  <Input
                    type="number"
                    min={1}
                    value={newCantidad}
                    onChange={(e) => setNewCantidad(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label className="text-xs text-zinc-400">Unidad</Label>
                  <Input
                    value={newUnidad}
                    onChange={(e) => setNewUnidad(e.target.value)}
                    placeholder="m², horas, global"
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label className="text-xs text-zinc-400">Costo unitario ($)</Label>
                  <Input
                    type="number"
                    min={1}
                    value={newUnitario}
                    onChange={(e) => setNewUnitario(e.target.value)}
                    placeholder="Ej. 20000"
                    className={inputClass}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="border-zinc-700 bg-transparent"
                  onClick={() => {
                    const qty = Number(newCantidad)
                    const unit = Number(newUnitario)
                    if (!newConcepto.trim() || !(qty > 0) || !(unit > 0)) return
                    setCostosDraft((prev) => [
                      ...prev,
                      {
                        id: `costo-${Date.now()}`,
                        concepto: newConcepto.trim(),
                        cantidad: qty,
                        unidad: newUnidad.trim() || "global",
                        costoUnitario: unit,
                        estado: "Activo",
                      },
                    ])
                    setNewConcepto("")
                    setNewCantidad("1")
                    setNewUnidad("global")
                    setNewUnitario("")
                  }}
                >
                  <Plus className="size-4" />
                </Button>
              </div>
            </div>

            {/* Sanciones No Monetarias */}
            <div className="flex flex-col gap-2.5 border-t border-zinc-800 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Sanciones No Monetarias</p>
              {sancionesDraft
                .filter((s) => s.estado !== "Baja")
                .map((s) => (
                  <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-zinc-900 px-3 py-2 text-xs">
                    <span>
                      <strong>{s.tipo}:</strong> {s.descripcion} ({s.plazo})
                    </span>
                    <div className="flex items-center gap-2">
                      <Select
                        value={s.estado}
                        onValueChange={(v) => {
                          if (!v) return
                          const next = v as EstadoSancionNoMonetaria
                          if (next === "Cumplida" || next === "Incumplida") {
                            setEstadoTarget({ id: s.id, tipo: s.tipo, nextEstado: next })
                            setEstadoObs("")
                          } else {
                            setSancionesDraft((prev) => prev.map((x) => (x.id === s.id ? { ...x, estado: next } : x)))
                          }
                        }}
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
                        aria-label={`Dar de baja lógica sanción ${s.tipo}`}
                        onClick={() => {
                          setBajaTarget({ kind: "sancion", id: s.id, label: `${s.tipo}: ${s.descripcion}` })
                          setBajaMotivo("")
                        }}
                        className="text-zinc-400 hover:text-red-300"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              <div className="grid items-end gap-2 sm:grid-cols-[150px_1fr_120px_auto]">
                <div className="flex flex-col gap-1">
                  <Label className="text-xs text-zinc-400">Tipo</Label>
                  <Select value={newTipo} onValueChange={(v) => v && setNewTipo(v as TipoSancionNoMonetaria)}>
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
                </div>
                <div className="flex flex-col gap-1">
                  <Label className="text-xs text-zinc-400">Descripción / alcance</Label>
                  <Input
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Detalle de la medida"
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label className="text-xs text-zinc-400">Plazo</Label>
                  <Input
                    value={newPlazo}
                    onChange={(e) => setNewPlazo(e.target.value)}
                    placeholder="Ej. 10 días"
                    className={inputClass}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="border-zinc-700 bg-transparent"
                  onClick={() => {
                    if (!newDesc.trim()) return
                    setSancionesDraft((prev) => [
                      ...prev,
                      {
                        id: `snm-${Date.now()}`,
                        tipo: newTipo,
                        descripcion: newDesc.trim(),
                        plazo: newPlazo.trim() || "A cumplir",
                        estado: "Pendiente / En Curso",
                      },
                    ])
                    setNewDesc("")
                    setNewPlazo("")
                  }}
                >
                  <Plus className="size-4" />
                </Button>
              </div>
            </div>

            {/* Resumen en vivo */}
            <div className="rounded-xl border border-blue-900/50 bg-blue-950/20 p-3.5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-zinc-300">
                  Total UEC: <strong className="font-mono text-white">{draftLiquidacion.totalUEC}</strong> · Base:{" "}
                  <strong className="font-mono text-white">{formatARS(draftLiquidacion.subtotalMultasBaseARS)}</strong>
                  {draftLiquidacion.totalReincidenciaARS > 0 && (
                    <>
                      {" "}
                      · Reinc.: <strong className="font-mono text-orange-300">+{formatARS(draftLiquidacion.totalReincidenciaARS)}</strong>
                    </>
                  )}
                  {draftLiquidacion.totalDescuentosARS > 0 && (
                    <>
                      {" "}
                      · Desc.: <strong className="font-mono text-emerald-300">−{formatARS(draftLiquidacion.totalDescuentosARS)}</strong>
                    </>
                  )}
                  {" "}
                  · Costos: <strong className="font-mono text-white">{formatARS(draftLiquidacion.subtotalCostosARS)}</strong>
                </span>
                <span className="font-mono text-base font-bold text-white">
                  Total: {formatARS(draftLiquidacion.totalGeneralARS)} ARS
                </span>
              </div>
            </div>

            {draftError && (
              <p role="alert" className="flex items-center gap-2 text-xs text-red-300">
                <ShieldAlert className="size-4 shrink-0" /> {draftError}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setManageOpen(false)}>
              Cancelar
            </Button>
            <Button className="bg-blue-600 text-white hover:bg-blue-700" disabled={Boolean(draftError)} onClick={saveLiquidacion}>
              <Check className="size-4" /> Guardar liquidación
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Diálogo motivo obligatorio de Baja Lógica (Costo / Sanción No Monetaria) */}
      <Dialog open={Boolean(bajaTarget)} onOpenChange={(o) => !o && setBajaTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Motivo obligatorio de Baja Lógica</DialogTitle>
            <DialogDescription>
              Indicá el motivo para dar de baja lógica: <strong>{bajaTarget?.label}</strong>. El registro se conserva para auditoría.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={bajaMotivo}
            onChange={(e) => setBajaMotivo(e.target.value)}
            placeholder="Ej. Error de carga / Medida dejada sin efecto"
            className={inputClass}
          />
          <DialogFooter>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setBajaTarget(null)}>
              Cancelar
            </Button>
            <Button
              className="bg-blue-600 text-white hover:bg-blue-700"
              disabled={!bajaMotivo.trim()}
              onClick={() => {
                if (!bajaTarget || !bajaMotivo.trim()) return
                if (bajaTarget.kind === "costo") {
                  setCostosDraft((prev) =>
                    prev.map((x) => (x.id === bajaTarget.id ? { ...x, estado: "Baja", motivoBaja: bajaMotivo.trim() } : x)),
                  )
                } else {
                  setSancionesDraft((prev) =>
                    prev.map((x) => (x.id === bajaTarget.id ? { ...x, estado: "Baja", motivoBaja: bajaMotivo.trim() } : x)),
                  )
                }
                setBajaTarget(null)
              }}
            >
              Confirmar baja lógica
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Diálogo observación respaldatoria obligatoria al marcar Cumplida / Incumplida */}
      <Dialog open={Boolean(estadoTarget)} onOpenChange={(o) => !o && setEstadoTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar sanción como {estadoTarget?.nextEstado}</DialogTitle>
            <DialogDescription>
              Ingresá la observación respaldatoria obligatoria para <strong>{estadoTarget?.tipo}</strong>.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={estadoObs}
            onChange={(e) => setEstadoObs(e.target.value)}
            placeholder="Ej. Acta de constatación de cumplimiento / informe de inspección"
            className={inputClass}
          />
          <DialogFooter>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setEstadoTarget(null)}>
              Cancelar
            </Button>
            <Button
              className="bg-blue-600 text-white hover:bg-blue-700"
              disabled={!estadoObs.trim()}
              onClick={() => {
                if (!estadoTarget || !estadoObs.trim()) return
                setSancionesDraft((prev) =>
                  prev.map((x) =>
                    x.id === estadoTarget.id
                      ? { ...x, estado: estadoTarget.nextEstado, descripcion: `${x.descripcion} [${estadoTarget.nextEstado}: ${estadoObs.trim()}]` }
                      : x,
                  ),
                )
                setEstadoTarget(null)
              }}
            >
              Confirmar estado
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
