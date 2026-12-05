"use client"

import { ArrowUpRight } from "lucide-react"
import { formatFecha, type Expediente } from "@/lib/expedientes"
import { EstadoBadge } from "./brand"
import { PageHeader } from "./page-header"

export function EntradasFeed({ expedientes, onOpen }: { expedientes: Expediente[]; onOpen: (numero: string) => void }) {
  const feed = expedientes
    .flatMap((e) => e.actuaciones.map((a) => ({ exp: e, act: a })))
    .sort((a, b) => b.act.fecha.localeCompare(a.act.fecha))
    .slice(0, 25)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        breadcrumb={["Tribunal de faltas", "Expedientes", "Entradas / Actualizaciones"]}
        title="Entradas / Actualizaciones"
        subtitle="Últimas actuaciones registradas en todos los expedientes."
      />
      <ul className="flex flex-col divide-y divide-zinc-800 overflow-hidden rounded-2xl border border-zinc-800 bg-[#18181b]">
        {feed.map(({ exp, act }) => (
          <li key={`${exp.numero}-${act.n}`}>
            <button
              type="button"
              onClick={() => onOpen(exp.numero)}
              className="flex w-full flex-col gap-2 px-5 py-4 text-left transition-colors hover:bg-rose-950/20 sm:flex-row sm:items-center sm:gap-6"
            >
              <span className="w-28 shrink-0 font-mono text-xs text-zinc-400">{formatFecha(act.fecha, true)}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium text-white">
                  #{act.n} · {act.titulo}
                </span>
                <span className="truncate text-xs text-zinc-500">
                  <span className="font-mono text-zinc-300">{exp.numero}</span> · {exp.infractor.nombre} · {act.usuario}
                </span>
              </span>
              <EstadoBadge estado={exp.estado} />
              <ArrowUpRight className="hidden size-4 text-zinc-500 sm:block" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
