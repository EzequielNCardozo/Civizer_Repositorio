"use client"

import { useMemo, useState } from "react"
import { ChevronLeft, ChevronRight, Eye, FilterX, Flag, Plus, Search } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { AREAS, ESTADOS, formatArticulosResumen, formatFecha, type Expediente } from "@/lib/expedientes"
import { EstadoBadge } from "./brand"
import { PageHeader } from "./page-header"

const PAGE_SIZE = 8
const TODOS = "Todos"
const TODAS = "Todas"

function normalize(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.\s-]/g, "")
    .toLowerCase()
}

export function ExpedientesList({
  expedientes,
  onOpen,
}: {
  expedientes: Expediente[]
  onOpen: (numero: string) => void
}) {
  const [query, setQuery] = useState("")
  const [estado, setEstado] = useState<string>(TODOS)
  const [area, setArea] = useState<string>(TODAS)
  const [soloRevision, setSoloRevision] = useState(false)
  const [desde, setDesde] = useState("")
  const [hasta, setHasta] = useState("")
  const [page, setPage] = useState(0)

  const filtered = useMemo(() => {
    const q = normalize(query)
    return expedientes.filter((e) => {
      if (estado !== TODOS && e.estado !== estado) return false
      if (area !== TODAS && e.area !== area) return false
      if (soloRevision && !e.requiereRevision) return false
      if (desde && e.fechaCarga < desde) return false
      if (hasta && e.fechaCarga > hasta) return false
      if (!q) return true
      const haystack = normalize(
        [
          e.numero,
          e.caratula,
          e.infractor.nombre,
          e.infractor.dni,
          e.dominio ?? "",
          e.catastro ?? "",
          e.acta,
          formatArticulosResumen(e),
        ].join(" "),
      )
      return haystack.includes(q)
    })
  }, [expedientes, query, estado, area, soloRevision, desde, hasta])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount - 1)
  const rows = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)
  const hasFilters = query || estado !== TODOS || area !== TODAS || soloRevision || desde || hasta

  const resetFilters = () => {
    setQuery("")
    setEstado(TODOS)
    setArea(TODAS)
    setSoloRevision(false)
    setDesde("")
    setHasta("")
    setPage(0)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        breadcrumb={["Tribunal de faltas", "Expedientes"]}
        title="Expedientes Administrativos"
        subtitle="Gestión, radicación y seguimiento procesal de causas."
        action={
          <Button
            className="bg-blue-600 text-white hover:bg-blue-700"
            onClick={() => toast.info("Los expedientes se caratulan automáticamente desde un Acta de constatación.")}
          >
            <Plus /> Radicar expediente
          </Button>
        }
      />

      <section className="rounded-2xl border border-zinc-800 bg-[#18181b] p-4 md:p-5" aria-label="Listado de expedientes">
        <div className="flex flex-col gap-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(0)
              }}
              aria-label="Buscar expedientes"
              placeholder="Buscar por N° expediente (ej. 00003/2026), DNI, apellido, carátula, patente o nomenclatura catastral..."
              className="h-12 rounded-xl border-zinc-700 bg-[#0e0e11] pl-11 text-base md:text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto_auto_auto]">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-zinc-400">Estado procesal</Label>
              <Select
                value={estado}
                onValueChange={(v) => {
                  setEstado((v as string) ?? TODOS)
                  setPage(0)
                }}
              >
                <SelectTrigger className="h-10 w-full border-zinc-700 bg-[#0e0e11]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={TODOS}>{TODOS}</SelectItem>
                  {ESTADOS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-zinc-400">Área</Label>
              <Select
                value={area}
                onValueChange={(v) => {
                  setArea((v as string) ?? TODAS)
                  setPage(0)
                }}
              >
                <SelectTrigger className="h-10 w-full border-zinc-700 bg-[#0e0e11]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={TODAS}>{TODAS}</SelectItem>
                  {AREAS.map((a) => (
                    <SelectItem key={a} value={a}>
                      {a}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="desde" className="text-xs text-zinc-400">
                Desde
              </Label>
              <Input
                id="desde"
                type="date"
                value={desde}
                onChange={(e) => {
                  setDesde(e.target.value)
                  setPage(0)
                }}
                className="h-10 border-zinc-700 bg-[#0e0e11] [color-scheme:dark]"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="hasta" className="text-xs text-zinc-400">
                Hasta
              </Label>
              <Input
                id="hasta"
                type="date"
                value={hasta}
                onChange={(e) => {
                  setHasta(e.target.value)
                  setPage(0)
                }}
                className="h-10 border-zinc-700 bg-[#0e0e11] [color-scheme:dark]"
              />
            </div>
            <div className="flex items-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSoloRevision((v) => !v)
                  setPage(0)
                }}
                className={
                  soloRevision
                    ? "h-10 border-amber-500/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/20"
                    : "h-10 border-zinc-700 bg-transparent text-zinc-300"
                }
              >
                <Flag className="size-4" /> Revisión
              </Button>
              <Button
                variant="outline"
                className="h-10 border-zinc-700 bg-transparent"
                onClick={resetFilters}
                disabled={!hasFilters}
              >
                <FilterX /> Limpiar
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-zinc-800">
            <Table className="min-w-[1080px]">
              <TableHeader>
                <TableRow className="border-blue-900/60 bg-blue-950/60 hover:bg-blue-950/60">
                  <TableHead className="h-11 pl-4 font-semibold text-blue-100">N° Exp</TableHead>
                  <TableHead className="font-semibold text-blue-100">Carátula / Autos</TableHead>
                  <TableHead className="font-semibold text-blue-100">Presunto Infractor / Bien</TableHead>
                  <TableHead className="font-semibold text-blue-100">Fecha de Apertura</TableHead>
                  <TableHead className="font-semibold text-blue-100">Área</TableHead>
                  <TableHead className="font-semibold text-blue-100">Estado Procesal</TableHead>
                  <TableHead className="pr-4 text-right font-semibold text-blue-100">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={7} className="py-12 text-center text-zinc-400">
                      No se encontraron expedientes con los filtros aplicados.
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((e) => (
                    <TableRow
                      key={e.numero}
                      tabIndex={0}
                      onClick={() => onOpen(e.numero)}
                      onKeyDown={(ev) => {
                        if (ev.key === "Enter") onOpen(e.numero)
                      }}
                      className="cursor-pointer border-zinc-800 hover:bg-rose-950/20 focus-visible:bg-rose-950/20 focus-visible:outline-none"
                    >
                      <TableCell className="pl-4 font-mono text-sm font-semibold text-white">{e.numero}</TableCell>
                      <TableCell className="max-w-[340px]">
                        <p className="truncate text-sm text-zinc-200" title={e.caratula}>
                          {e.caratula}
                        </p>
                        <p className="truncate text-xs text-zinc-500">
                          {formatArticulosResumen(e)}
                          {e.dominio ? ` · Dominio ${e.dominio}` : ""}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-zinc-200">{e.infractor.nombre || "Sin identificar"}</p>
                        <p className="font-mono text-xs text-zinc-500">
                          {e.infractor.dni ? `DNI/CUIT ${e.infractor.dni}` : ""}
                          {e.dominio ? ` · Patente ${e.dominio}` : ""}
                          {e.catastro ? ` · Catastro ${e.catastro}` : ""}
                        </p>
                      </TableCell>
                      <TableCell className="text-sm text-zinc-300">{formatFecha(e.fechaCarga)}</TableCell>
                      <TableCell>
                        <p className="text-sm text-zinc-300">{e.area}</p>
                        <p className="text-xs text-zinc-500">
                          Foja {e.foja}
                          {e.responsableArea ? ` · ${e.responsableArea}` : ""}
                        </p>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col items-start gap-1">
                          <EstadoBadge estado={e.estado} />
                          {e.requiereRevision && (
                            <span
                              title={e.notaRevision || "Marcado para revisión"}
                              className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-200"
                            >
                              <Flag className="size-3" /> Requiere revisión
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-blue-400 hover:bg-blue-500/10 hover:text-blue-300"
                          onClick={(ev) => {
                            ev.stopPropagation()
                            onOpen(e.numero)
                          }}
                        >
                          <Eye /> Ver
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-end gap-4 text-sm text-zinc-400">
            <span>
              {filtered.length === 0
                ? "0-0 de 0"
                : `${currentPage * PAGE_SIZE + 1}-${Math.min((currentPage + 1) * PAGE_SIZE, filtered.length)} de ${filtered.length}`}
            </span>
            <div className="flex items-center gap-1">
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="Página anterior"
                disabled={currentPage === 0}
                onClick={() => setPage(currentPage - 1)}
              >
                <ChevronLeft />
              </Button>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="Página siguiente"
                disabled={currentPage >= pageCount - 1}
                onClick={() => setPage(currentPage + 1)}
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
