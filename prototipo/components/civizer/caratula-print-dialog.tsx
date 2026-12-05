"use client"

import { useState } from "react"
import { Download, Printer, Shield } from "lucide-react"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatFecha, formatFechaLarga, getArticulosActivos, type Expediente } from "@/lib/expedientes"
import { buildCaratulaPdf, downloadBlob } from "@/lib/pdf"

export function CaratulaPrintDialog({
  expediente,
  open,
  onOpenChange,
}: {
  expediente: Expediente
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [tab, setTab] = useState("frente")
  const [incluirMovimientos, setIncluirMovimientos] = useState(false)

  const activos = getArticulosActivos(expediente)
  const numeroEspaciado = expediente.numero.replace("/", " / ")
  const infraccionesTexto =
    activos.map((a) => `${a.codigo} (${a.descripcion})`).join(" · ") || "Código de Convivencia Ciudadana"

  const handleDownloadPdf = () => {
    const pdf = buildCaratulaPdf(expediente, incluirMovimientos)
    downloadBlob(pdf, `caratula_${expediente.numero.replace("/", "-")}.pdf`)
  }

  const handlePrint = () => {
    const win = window.open("", "_blank", "width=900,height=1050")
    if (!win) {
      handleDownloadPdf()
      return
    }
    const movimientosRows = incluirMovimientos
      ? [...expediente.actuaciones]
          .reverse()
          .map(
            (m) =>
              `<tr><td>${formatFecha(m.fecha)}</td><td>${m.titulo}</td><td></td><td>${m.usuario}</td></tr>`,
          )
          .join("")
      : ""
    const emptyCount = Math.max(0, 18 - (incluirMovimientos ? expediente.actuaciones.length : 0))
    const emptyRows = Array.from({ length: emptyCount })
      .map(() => `<tr><td>&nbsp;</td><td></td><td></td><td></td></tr>`)
      .join("")

    win.document.write(`<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8"/>
<title>Carátula — Expediente ${expediente.numero}</title>
<style>
  @page { size: A4; margin: 18mm; }
  body { font-family: Georgia, "Times New Roman", serif; color: #111; margin: 0; }
  .page { page-break-after: always; border: 1px solid #333; padding: 28px 34px; min-height: 245mm; box-sizing: border-box; position: relative; }
  .page:last-child { page-break-after: auto; }
  .acta { text-align: right; font-size: 13px; margin-bottom: 24px; }
  .escudo { font-size: 11px; font-weight: bold; letter-spacing: 0.08em; text-transform: uppercase; color: #333; margin-bottom: 6px; }
  h1 { font-size: 22px; margin: 0 0 4px; letter-spacing: 0.02em; }
  h2 { font-size: 17px; margin: 0 0 6px; font-weight: bold; }
  .loc { font-size: 14px; margin: 0 0 26px; padding-bottom: 12px; border-bottom: 1px solid #444; }
  .exp { font-size: 16px; font-weight: bold; margin: 0 0 24px; }
  .field { margin-bottom: 18px; }
  .label { font-weight: bold; font-size: 14px; display: block; margin-bottom: 4px; }
  .value { font-size: 14px; line-height: 1.5; }
  .footer { position: absolute; bottom: 20px; left: 34px; right: 34px; font-size: 10px; color: #555; border-top: 1px solid #ccc; padding-top: 8px; }
  table { width: 100%; border-collapse: collapse; margin-top: 14px; font-family: Arial, sans-serif; font-size: 11px; }
  th, td { border: 1px solid #222; padding: 7px 8px; text-align: left; height: 24px; }
  th { background: #f3f4f6; font-weight: bold; }
</style>
</head>
<body>
  <section class="page">
    <div class="acta"><strong>Acta N°:</strong> ${expediente.acta}</div>
    <div class="escudo">Comuna de Villa del Prado</div>
    <h1>JUSTICIA ADMINISTRATIVA DE FALTAS</h1>
    <h2>Juzgado Único</h2>
    <p class="loc">Localidad de Villa del Prado — Provincia de Córdoba</p>
    <p class="exp">EXPEDIENTE N°: ${numeroEspaciado}</p>
    <div class="field">
      <span class="label">APELLIDO Y NOMBRE / PRESUNTO INFRACTOR:</span>
      <span class="value">${expediente.infractor.nombre || "Sin identificar"}${expediente.infractor.dni ? ` (DNI/CUIT: ${expediente.infractor.dni})` : ""}</span>
    </div>
    <div class="field">
      <span class="label">Por supuesta infracción a:</span>
      <span class="value">${infraccionesTexto} — Código de Convivencia Ciudadana</span>
    </div>
    <div class="field">
      <span class="label">Iniciado el:</span>
      <span class="value">${formatFechaLarga(expediente.fechaCarga)}</span>
    </div>
    ${
      expediente.dominio || expediente.catastro
        ? `<div class="field"><span class="label">Bien vinculado:</span><span class="value">${[expediente.dominio ? `Patente ${expediente.dominio}` : "", expediente.catastro ? `Catastro ${expediente.catastro}` : ""].filter(Boolean).join(" / ")}</span></div>`
        : ""
    }
    <div class="field">
      <span class="label">Autos Caratulados:</span>
      <span class="value">${expediente.caratula}</span>
    </div>
    <div class="footer">Resolución Comunal N° 10/26 — Justicia Administrativa de Faltas — Comuna de Villa del Prado</div>
  </section>
  <section class="page">
    <h2 style="text-align:center;font-family:Arial,sans-serif;margin-bottom:6px;">CONTROL DE TRÁMITES</h2>
    <p style="text-align:center;font-family:Arial,sans-serif;font-size:11px;margin:0;">Expediente N° ${numeroEspaciado} · Acta N° ${expediente.acta}</p>
    <table>
      <thead>
        <tr><th style="width:16%">Fecha</th><th style="width:38%">Trámite</th><th style="width:18%">Firma</th><th style="width:28%">Observaciones</th></tr>
      </thead>
      <tbody>${movimientosRows}${emptyRows}</tbody>
    </table>
  </section>
</body>
</html>`)
    win.document.close()
    win.focus()
    win.print()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader className="pr-8">
          <DialogTitle>Carátula Oficial — Expediente N° {expediente.numero}</DialogTitle>
          <DialogDescription>
            Formato oficial de la Justicia Administrativa de Faltas (Comuna de Villa del Prado): frente de Carátula y planilla física Control de Trámites al dorso.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => v && setTab(v)} className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabsList className="bg-zinc-900">
              <TabsTrigger value="frente">Página 1 · Carátula (Frente)</TabsTrigger>
              <TabsTrigger value="dorso">Página 2 · Control de Trámites (Dorso)</TabsTrigger>
            </TabsList>
            <label className="flex items-center gap-2 text-xs text-zinc-300">
              <Checkbox
                checked={incluirMovimientos}
                onCheckedChange={(checked) => setIncluirMovimientos(checked === true)}
              />
              Precargar movimientos en Control de Trámites
            </label>
          </div>

          <TabsContent value="frente">
            <div className="mx-auto max-w-[560px] rounded-xl border border-zinc-300 bg-white p-7 text-zinc-900 shadow-lg">
              <div className="text-right font-serif text-xs text-zinc-700">
                Acta N°: <span className="font-mono font-semibold">{expediente.acta}</span>
              </div>

              <div className="mt-4 flex items-center gap-2.5 text-zinc-800">
                <span className="flex size-10 items-center justify-center rounded-full border-2 border-zinc-800">
                  <Shield className="size-5" />
                </span>
                <span className="font-serif text-[11px] font-bold uppercase tracking-widest">
                  Comuna de Villa del Prado
                </span>
              </div>

              <div className="mt-4 border-b border-zinc-300 pb-3 font-serif">
                <p className="text-lg font-bold tracking-tight text-zinc-950">JUSTICIA ADMINISTRATIVA DE FALTAS</p>
                <p className="text-base font-bold text-zinc-900">Juzgado Único</p>
                <p className="mt-1 text-xs text-zinc-700">Localidad de Villa del Prado · Provincia de Córdoba</p>
              </div>

              <div className="mt-5 flex flex-col gap-3.5 font-serif text-sm">
                <p className="font-bold text-zinc-950">
                  EXPEDIENTE N°: <span className="font-mono">{numeroEspaciado}</span>
                </p>

                <div>
                  <p className="text-xs font-bold uppercase text-zinc-700">APELLIDO Y NOMBRE:</p>
                  <p className="mt-0.5 text-zinc-950">
                    {expediente.infractor.nombre || "Sin identificar"}
                    {expediente.infractor.dni ? ` — DNI/CUIT ${expediente.infractor.dni}` : ""}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-bold text-zinc-700">Por supuesta infracción a:</p>
                  <p className="mt-0.5 text-zinc-950">{infraccionesTexto} — Código de Convivencia Ciudadana</p>
                </div>

                <p className="text-zinc-900">
                  <strong className="font-bold">Iniciado el:</strong> {formatFechaLarga(expediente.fechaCarga)}
                </p>

                {(expediente.dominio || expediente.catastro) && (
                  <p className="text-xs text-zinc-800">
                    <strong>Bien vinculado:</strong>{" "}
                    {[expediente.dominio ? `Patente ${expediente.dominio}` : "", expediente.catastro ? `Catastro ${expediente.catastro}` : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}

                <div>
                  <p className="text-xs font-bold text-zinc-700">Autos Caratulados:</p>
                  <p className="mt-0.5 leading-relaxed text-zinc-950">{expediente.caratula}</p>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="dorso">
            <div className="mx-auto max-w-[640px] rounded-xl border border-zinc-300 bg-white p-6 text-zinc-900 shadow-lg">
              <p className="text-center text-sm font-bold uppercase tracking-wider text-zinc-950">CONTROL DE TRÁMITES</p>
              <p className="mt-1 text-center text-xs text-zinc-600">
                Expediente N° {numeroEspaciado} · Acta N° {expediente.acta}
              </p>
              <table className="mt-4 w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-zinc-100">
                    <th className="w-24 border border-zinc-400 p-2 text-left font-semibold">Fecha</th>
                    <th className="border border-zinc-400 p-2 text-left font-semibold">Trámite</th>
                    <th className="w-24 border border-zinc-400 p-2 text-left font-semibold">Firma</th>
                    <th className="w-40 border border-zinc-400 p-2 text-left font-semibold">Observaciones</th>
                  </tr>
                </thead>
                <tbody>
                  {incluirMovimientos &&
                    [...expediente.actuaciones].reverse().map((m) => (
                      <tr key={m.n}>
                        <td className="border border-zinc-300 p-2 font-mono">{formatFecha(m.fecha)}</td>
                        <td className="border border-zinc-300 p-2">{m.titulo}</td>
                        <td className="border border-zinc-300 p-2"></td>
                        <td className="border border-zinc-300 p-2">{m.usuario}</td>
                      </tr>
                    ))}
                  {Array.from({ length: Math.max(4, 10 - (incluirMovimientos ? expediente.actuaciones.length : 0)) }).map(
                    (_, i) => (
                      <tr key={`blank-${i}`}>
                        <td className="h-7 border border-zinc-300 p-2">&nbsp;</td>
                        <td className="border border-zinc-300 p-2"></td>
                        <td className="border border-zinc-300 p-2"></td>
                        <td className="border border-zinc-300 p-2"></td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
          <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={handleDownloadPdf}>
            <Download className="size-4" /> Descargar PDF
          </Button>
          <Button className="bg-blue-600 text-white hover:bg-blue-700" onClick={handlePrint}>
            <Printer className="size-4" /> Imprimir Carátula
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
