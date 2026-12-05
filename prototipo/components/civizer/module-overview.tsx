"use client"

import { Activity, ArrowUpRight, Construction, Flag, FolderOpen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ESTADOS, formatFecha, type Expediente } from "@/lib/expedientes"
import { EstadoBadge } from "./brand"
import { PageHeader } from "./page-header"

export function ModulePlaceholder({ title, onGoExpedientes }: { title: string; onGoExpedientes: () => void }) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader breadcrumb={["Tribunal de faltas", title]} title={title} />
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-zinc-800 bg-[#18181b] px-6 py-16 text-center">
        <Construction className="size-10 text-zinc-500" aria-hidden="true" />
        <p className="max-w-md text-pretty text-zinc-400">
          El módulo <strong className="text-zinc-200">{title}</strong> figura como referencia visual en esta demostración.
        </p>
        <Button className="bg-blue-600 text-white hover:bg-blue-700" onClick={onGoExpedientes}>
          <FolderOpen /> Ir a Expedientes
        </Button>
      </div>
    </div>
  )
}

export function Inicio({
  expedientes,
  onGoExpedientes,
  onGoEntradas,
  onOpenExpediente,
}: {
  expedientes: Expediente[]
  onGoExpedientes: () => void
  onGoEntradas: () => void
  onOpenExpediente: (numero: string) => void
}) {
  const conRevision = expedientes.filter((e) => e.requiereRevision && e.estado !== "Archivo Definitivo")
  const recentFeed = expedientes
    .flatMap((e) => e.actuaciones.map((a) => ({ exp: e, act: a })))
    .sort((a, b) => b.act.fecha.localeCompare(a.act.fecha))
    .slice(0, 6)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        breadcrumb={["Inicio"]}
        title="Bienvenido, Eze"
        subtitle="Resumen del estado procesal del Juzgado de Faltas — Comuna de Villa del Prado."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={onGoEntradas}>
              <Activity /> Entradas / Actualizaciones
            </Button>
            <Button className="bg-blue-600 text-white hover:bg-blue-700" onClick={onGoExpedientes}>
              <FolderOpen /> Ver expedientes
            </Button>
          </div>
        }
      />

      {/* KPIs de los 9 estados procesales */}
      <section aria-label="Expedientes por estado procesal" className="flex flex-col gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
          Estados Procesales ({ESTADOS.length} estados base)
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {ESTADOS.map((s) => (
            <li key={s} className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-[#18181b] p-4">
              <EstadoBadge estado={s} className="self-start" />
              <span className="font-mono text-3xl font-semibold text-white">
                {expedientes.filter((e) => e.estado === s).length}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Expedientes marcados con Requiere revisión */}
        <section className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-[#18181b] p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flag className="size-4 text-amber-400" />
              <h2 className="text-base font-semibold text-white">Marcados: Requiere revisión</h2>
            </div>
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-xs text-amber-200">
              {conRevision.length}
            </span>
          </div>
          {conRevision.length === 0 ? (
            <p className="text-sm text-zinc-500">No hay expedientes marcados para revisión en este momento.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-zinc-800">
              {conRevision.map((e) => (
                <li key={e.numero} className="py-2.5 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onOpenExpediente(e.numero)}
                    className="flex w-full items-start justify-between gap-3 rounded-lg p-1.5 text-left transition-colors hover:bg-zinc-900"
                  >
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-white">
                        <span className="font-mono">{e.numero}</span>
                        <EstadoBadge estado={e.estado} />
                      </p>
                      <p className="mt-0.5 truncate text-xs text-zinc-400">{e.infractor.nombre}</p>
                      {e.notaRevision && <p className="mt-1 text-xs text-amber-200/90">Nota: {e.notaRevision}</p>}
                    </div>
                    <ArrowUpRight className="mt-1 size-4 shrink-0 text-zinc-500" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Últimas Entradas / Actualizaciones (resumen) */}
        <section className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-[#18181b] p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="size-4 text-rose-400" />
              <h2 className="text-base font-semibold text-white">Últimas Entradas / Actualizaciones</h2>
            </div>
            <Button size="sm" variant="ghost" className="text-xs text-blue-400 hover:text-blue-300" onClick={onGoEntradas}>
              Ver todas
            </Button>
          </div>
          <ul className="flex flex-col divide-y divide-zinc-800">
            {recentFeed.map(({ exp, act }) => (
              <li key={`${exp.numero}-${act.n}`} className="py-2 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => onOpenExpediente(exp.numero)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg p-1.5 text-left transition-colors hover:bg-zinc-900"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-100">
                      #{act.n} · {act.titulo}
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      <span className="font-mono text-zinc-300">{exp.numero}</span> · {formatFecha(act.fecha, true)} · {act.usuario}
                    </p>
                  </div>
                  <ArrowUpRight className="size-4 shrink-0 text-zinc-500" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
