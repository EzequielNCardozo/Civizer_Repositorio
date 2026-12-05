"use client"

import { useState } from "react"
import { Eye, FileText, History, Layers, Paperclip, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { calcularArticulo, calcularLiquidacion, formatARS, formatFecha, type Expediente, type VersionExpediente } from "@/lib/expedientes"

const TIPO_BADGE: Record<VersionExpediente["tipoCambio"], string> = {
  Apertura: "border-zinc-700 bg-zinc-900 text-zinc-300",
  "Bloque Editable": "border-blue-500/30 bg-blue-500/10 text-blue-200",
  Recaratulación: "border-amber-500/30 bg-amber-500/10 text-amber-200",
  "Sanciones / Liquidación": "border-violet-500/30 bg-violet-500/10 text-violet-200",
  "Edición de Entrada": "border-cyan-500/30 bg-cyan-500/10 text-cyan-200",
  "Adjunto en Entrada": "border-sky-500/30 bg-sky-500/10 text-sky-200",
  "Baja Lógica de Entrada": "border-red-500/30 bg-red-500/10 text-red-200",
}

export function VersionesTab({ expediente }: { expediente: Expediente }) {
  const [selected, setSelected] = useState<VersionExpediente | null>(null)
  const latestVersion = expediente.versiones[0]?.version ?? 1
  const selectedLiq = selected ? calcularLiquidacion(selected.snapshot) : null

  return (
    <section aria-labelledby="versiones-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="versiones-title" className="text-xl font-semibold text-white">
            Auditoría de Versiones
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Snapshots estáticos e inmutables generados ante cambios en el expediente o en sus entradas documentales (Apertura, Bloque Editable, Sanciones/Liquidación, Ediciones, Adjuntos y Bajas Lógicas).
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs text-zinc-300">
          <Layers className="size-3.5 text-rose-400" />
          {expediente.versiones.length} {expediente.versiones.length === 1 ? "versión registrada" : "versiones registradas"}
        </span>
      </div>

      <ol className="flex flex-col gap-3">
        {expediente.versiones.map((v) => {
          const isCurrent = v.version === latestVersion
          const liq = calcularLiquidacion(v.snapshot)
          return (
            <li
              key={v.version}
              className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-[#18181b] p-4 md:flex-row md:items-center md:justify-between md:p-5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-zinc-800 px-2 py-0.5 font-mono text-xs font-semibold text-white">
                    <History className="size-3.5 text-zinc-400" />
                    Versión #{v.version}
                  </span>
                  {isCurrent ? (
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                      Versión Vigente
                    </span>
                  ) : (
                    <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 text-xs text-zinc-400">
                      Versión Anterior
                    </span>
                  )}
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs ${TIPO_BADGE[v.tipoCambio]}`}>
                    {v.tipoCambio}
                  </span>
                  {v.snapshotEntradaAnterior && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                      <FileText className="size-3 text-cyan-300" />
                      Entrada #{v.snapshotEntradaAnterior.n}
                    </span>
                  )}
                  <span className="font-mono text-xs text-zinc-500">{formatFecha(v.fecha, true)}</span>
                </div>

                <p className="mt-2 text-sm font-medium text-zinc-100">{v.razon}</p>
                <p className="mt-1 text-xs text-zinc-400">{v.resumenCambios}</p>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                  <span className="inline-flex items-center gap-1">
                    <User className="size-3.5" /> {v.usuario}
                  </span>
                  <span>
                    Artículos activos: <strong className="text-zinc-300">{v.snapshot.articulos.filter((a) => a.estado === "Activo").length}</strong>
                  </span>
                  <span>
                    Total UEC: <strong className="font-mono text-zinc-300">{liq.totalUEC}</strong> ({formatARS(liq.totalGeneralARS)})
                  </span>
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                className="shrink-0 border-zinc-700 bg-transparent text-zinc-200 hover:bg-zinc-800"
                onClick={() => setSelected(v)}
              >
                <Eye className="size-4" /> Ver snapshot completo
              </Button>
            </li>
          )
        })}
      </ol>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
          {selected && selectedLiq && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2">
                  Snapshot — Versión #{selected.version}
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-normal ${TIPO_BADGE[selected.tipoCambio]}`}>
                    {selected.tipoCambio}
                  </span>
                </DialogTitle>
                <DialogDescription>
                  Registrada el {formatFecha(selected.fecha, true)} por {selected.usuario} · Solo lectura inmutable.
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-col gap-4 text-sm">
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Razón del cambio</p>
                  <p className="mt-1 text-zinc-100">{selected.razon}</p>
                  <p className="mt-1 text-xs text-zinc-400">{selected.resumenCambios}</p>
                </div>

                {selected.snapshotEntradaAnterior && (
                  <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-cyan-200">
                        <FileText className="size-3.5" />
                        Snapshot de la Versión Anterior del Documento — Entrada #{selected.snapshotEntradaAnterior.n}
                      </p>
                      <span className="font-mono text-[11px] text-cyan-200/80">
                        {formatFecha(selected.snapshotEntradaAnterior.fecha, true)} · {selected.snapshotEntradaAnterior.usuario}
                      </span>
                    </div>

                    <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
                      <div>
                        <dt className="text-zinc-500">Título anterior</dt>
                        <dd className="font-medium text-white">{selected.snapshotEntradaAnterior.titulo}</dd>
                      </div>
                      <div>
                        <dt className="text-zinc-500">Categoría / Tipo</dt>
                        <dd className="text-zinc-200">
                          {selected.snapshotEntradaAnterior.categoriaDocumental ?? selected.snapshotEntradaAnterior.tipo}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-zinc-500">Fojas / Estado</dt>
                        <dd className="font-mono text-zinc-200">
                          {selected.snapshotEntradaAnterior.fojaDesde != null
                            ? `Fojas ${selected.snapshotEntradaAnterior.fojaDesde}${
                                selected.snapshotEntradaAnterior.fojaHasta &&
                                selected.snapshotEntradaAnterior.fojaHasta !== selected.snapshotEntradaAnterior.fojaDesde
                                  ? `–${selected.snapshotEntradaAnterior.fojaHasta}`
                                  : ""
                              }`
                            : "—"}
                          {selected.snapshotEntradaAnterior.estadoCedula
                            ? ` · Cédula ${selected.snapshotEntradaAnterior.estadoCedula}`
                            : ""}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-3">
                      <p className="text-[11px] uppercase tracking-wide text-zinc-500">Contenido anterior del documento</p>
                      <p className="mt-1 whitespace-pre-line rounded-lg border border-zinc-800 bg-[#0e0e11] p-3 text-xs leading-relaxed text-zinc-200">
                        {selected.snapshotEntradaAnterior.descripcion || "(Sin texto)"}
                      </p>
                    </div>

                    <div className="mt-3">
                      <p className="flex items-center gap-1 text-[11px] uppercase tracking-wide text-zinc-500">
                        <Paperclip className="size-3" />
                        Adjuntos en la versión anterior ({selected.snapshotEntradaAnterior.adjuntos?.length ?? 0})
                      </p>
                      {selected.snapshotEntradaAnterior.adjuntos && selected.snapshotEntradaAnterior.adjuntos.length > 0 ? (
                        <ul className="mt-1.5 flex flex-col gap-1">
                          {selected.snapshotEntradaAnterior.adjuntos.map((adj, idx) => (
                            <li
                              key={adj.id ?? `${adj.nombre}-${idx}`}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-1.5 text-xs"
                            >
                              <span className={adj.estado === "Baja" ? "text-zinc-500 line-through" : "text-zinc-200"}>
                                {adj.nombre}
                                {adj.descripcion ? ` — ${adj.descripcion}` : ""}
                              </span>
                              <span className="font-mono text-[10px] text-zinc-400">
                                {adj.estado === "Baja" ? `Baja (${adj.motivoBaja ?? "sin motivo"})` : "Activo"}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-xs text-zinc-500">Sin archivos adjuntos en la versión anterior.</p>
                      )}
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-zinc-800 bg-[#121215] p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Autos Caratulados</p>
                  <p className="mt-1 font-medium text-white">{selected.snapshot.caratula}</p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-zinc-800 bg-[#121215] p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Presunto Infractor</p>
                    <p className="mt-1 font-medium text-zinc-100">{selected.snapshot.infractor.nombre || "Sin identificar"}</p>
                    <p className="font-mono text-xs text-zinc-400">DNI/CUIT: {selected.snapshot.infractor.dni || "—"}</p>
                    <p className="text-xs text-zinc-400">Domicilio: {selected.snapshot.infractor.domicilio || "—"}</p>
                  </div>
                  <div className="rounded-xl border border-zinc-800 bg-[#121215] p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Bien Asociado Único</p>
                    <p className="mt-1 text-zinc-200">
                      {selected.snapshot.dominio ? `Patente: ${selected.snapshot.dominio}` : "Sin vehículo vinculado"}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {selected.snapshot.catastro ? `Catastro: ${selected.snapshot.catastro}` : "Sin inmueble vinculado"}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-800 bg-[#121215] p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Artículos e Infracciones</p>
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {selected.snapshot.articulos
                      .filter((a) => a.estado === "Activo")
                      .map((a) => {
                        const calc = calcularArticulo(a, selected.snapshot.uecCongelada)
                        return (
                          <li key={a.id} className="flex flex-col gap-1 rounded-lg bg-zinc-900/70 px-3 py-2 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span>
                                <strong className="text-zinc-100">{a.codigo}</strong> — {a.descripcion} (rango {a.minimoUEC}–{a.maximoUEC} UEC)
                              </span>
                              <span className="font-mono text-zinc-200">
                                {calc.uec} UEC · Neto {formatARS(calc.importeFinalARS)}
                              </span>
                            </div>
                            {(calc.porcentajeReincidencia > 0 || calc.porcentajeDescuento > 0) && (
                              <div className="flex flex-wrap gap-3 text-[11px] text-zinc-400">
                                <span>Base {formatARS(calc.baseARS)}</span>
                                {calc.porcentajeReincidencia > 0 && (
                                  <span className="text-amber-300">
                                    +Reincidencia {calc.porcentajeReincidencia}% (+{formatARS(calc.montoReincidenciaARS)})
                                    {a.motivoReincidencia ? ` · ${a.motivoReincidencia}` : ""}
                                  </span>
                                )}
                                {calc.porcentajeDescuento > 0 && (
                                  <span className="text-emerald-300">
                                    −Descuento {calc.porcentajeDescuento}% (−{formatARS(calc.montoDescuentoARS)})
                                    {a.motivoDescuento ? ` · ${a.motivoDescuento}` : ""}
                                  </span>
                                )}
                              </div>
                            )}
                          </li>
                        )
                      })}
                  </ul>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-2.5 text-xs">
                    <span className="text-zinc-400">
                      Suma UEC: <strong className="font-mono text-zinc-100">{selectedLiq.totalUEC} UEC</strong>
                      {selectedLiq.totalReincidenciaARS > 0 ? (
                        <>
                          {" "}· Reincidencia:{" "}
                          <strong className="font-mono text-amber-300">+{formatARS(selectedLiq.totalReincidenciaARS)}</strong>
                        </>
                      ) : null}
                      {selectedLiq.totalDescuentosARS > 0 ? (
                        <>
                          {" "}· Descuentos:{" "}
                          <strong className="font-mono text-emerald-300">−{formatARS(selectedLiq.totalDescuentosARS)}</strong>
                        </>
                      ) : null}
                      {" "}· Costos:{" "}
                      <strong className="font-mono text-zinc-100">{formatARS(selectedLiq.subtotalCostosARS)}</strong>
                    </span>
                    <span className="font-mono text-sm font-semibold text-white">
                      Total: {formatARS(selectedLiq.totalGeneralARS)} ARS
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-800 bg-[#121215] p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Otros Involucrados</p>
                  {selected.snapshot.otrosInvolucrados.length === 0 ? (
                    <p className="mt-1 text-xs text-zinc-500">Sin otros involucrados registrados en esta versión.</p>
                  ) : (
                    <ul className="mt-2 flex flex-col gap-1.5">
                      {selected.snapshot.otrosInvolucrados.map((p) => (
                        <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-300">
                          <span>
                            <strong className="text-zinc-100">{p.nombre}</strong> — {p.rol}
                          </span>
                          <span className="font-mono text-zinc-400">
                            DNI/CUIT {p.documento} · {p.domicilio}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setSelected(null)}>
                  Cerrar
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
