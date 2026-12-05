import { formatFecha, formatFechaLarga, getArticulosActivos, type Expediente } from "./expedientes"

function toPdfText(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
}

function wrap(text: string, max = 90) {
  const out: string[] = []
  for (const paragraph of text.split("\n")) {
    if (!paragraph.trim()) {
      out.push("")
      continue
    }
    let line = ""
    for (const word of paragraph.split(/\s+/)) {
      if ((line + " " + word).trim().length > max) {
        out.push(line)
        line = word
      } else {
        line = (line + " " + word).trim()
      }
    }
    if (line) out.push(line)
  }
  return out
}

function compileMultiPagePdf(pageStreams: string[]) {
  // Objects: 1=Catalog, 2=Pages, 3=Font F1 (Helvetica), 4=Font F2 (Helvetica-Bold),
  // then for each page i: (5 + i*2)=Page, (6 + i*2)=Contents
  const pageIds = pageStreams.map((_, i) => 5 + i * 2)
  const objects: string[] = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
  ]

  pageStreams.forEach((ops, i) => {
    const contentId = 6 + i * 2
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`,
    )
    objects.push(`<< /Length ${ops.length} >>\nstream\n${ops}\nendstream`)
  })

  let pdf = "%PDF-1.4\n"
  const offsets: number[] = []
  objects.forEach((obj, i) => {
    offsets.push(pdf.length)
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`
  })
  const xref = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return new Blob([pdf], { type: "application/pdf" })
}

/** Builds a minimal single-page PDF so demo attachments open in any viewer. */
export function buildPdf(title: string, body: string) {
  const lines = wrap(body).slice(0, 52)
  const ops = [
    "BT",
    "/F2 15 Tf",
    "56 790 Td",
    `(${toPdfText(title)}) Tj`,
    "/F1 10 Tf",
    "0 -28 Td",
    "14 TL",
    ...lines.map((l) => `(${toPdfText(l)}) '`),
    "ET",
  ].join("\n")
  return compileMultiPagePdf([ops])
}

/** Builds the 2-page official Villa del Prado Carátula + Control de Trámites PDF. */
export function buildCaratulaPdf(expediente: Expediente, incluirMovimientos = false) {
  const activos = getArticulosActivos(expediente)
  const infraccionesTxt =
    activos.map((a) => `${a.codigo} (${a.descripcion})`).join(", ") || "Codigo de Convivencia Ciudadana"
  const numeroEspaciado = expediente.numero.replace("/", " / ")
  const caratulaLines = wrap(expediente.caratula, 68)
  const infraccionesLines = wrap(`${infraccionesTxt} — Codigo de Convivencia Ciudadana`, 68)

  const page1Ops: string[] = [
    // Frame
    "0.7 w 42 52 511 748 re S",
    // Acta N° top right
    "BT /F1 11 Tf 360 765 Td",
    `(Acta N.: ${toPdfText(expediente.acta)}) Tj ET`,
    // Institutional header
    "BT /F2 11 Tf 72 720 Td (COMUNA DE VILLA DEL PRADO) Tj ET",
    "BT /F2 17 Tf 72 690 Td (JUSTICIA ADMINISTRATIVA DE FALTAS) Tj ET",
    "BT /F2 14 Tf 72 666 Td (Juzgado Unico) Tj ET",
    "BT /F1 11 Tf 72 642 Td (Localidad de Villa del Prado - Prov. de Cordoba) Tj ET",
    "0.5 w 72 628 m 523 628 l S",
    // Expediente number
    "BT /F2 13 Tf 72 595 Td",
    `(EXPEDIENTE N.: ${toPdfText(numeroEspaciado)}) Tj ET`,
    // Apellido y Nombre
    "BT /F2 11 Tf 72 552 Td (APELLIDO Y NOMBRE / PRESUNTO INFRACTOR:) Tj ET",
    "BT /F1 12 Tf 72 532 Td",
    `(${toPdfText(expediente.infractor.nombre || "Sin identificar")}${expediente.infractor.dni ? `  (DNI/CUIT: ${toPdfText(expediente.infractor.dni)})` : ""}) Tj ET`,
    // Por supuesta infracción a
    "BT /F2 11 Tf 72 492 Td (Por supuesta infraccion a:) Tj ET",
    `BT /F1 11 Tf 72 474 Td 15 TL ${infraccionesLines.map((l) => `(${toPdfText(l)}) '`).join(" ")} ET`,
    // Iniciado el
    "BT /F2 11 Tf 72 410 Td",
    `(Iniciado el: ${toPdfText(formatFechaLarga(expediente.fechaCarga))}) Tj ET`,
    // Bien vinculado (si existe)
    ...(expediente.dominio || expediente.catastro
      ? [
          "BT /F2 11 Tf 72 380 Td (Bien vinculado:) Tj ET",
          `BT /F1 11 Tf 170 380 Td (${toPdfText([expediente.dominio ? `Patente ${expediente.dominio}` : "", expediente.catastro ? `Catastro ${expediente.catastro}` : ""].filter(Boolean).join(" / "))}) Tj ET`,
        ]
      : []),
    // Autos Caratulados
    "BT /F2 11 Tf 72 340 Td (Autos Caratulados:) Tj ET",
    `BT /F1 11 Tf 72 322 Td 16 TL ${caratulaLines.map((l) => `(${toPdfText(l)}) '`).join(" ")} ET`,
    // Footer
    "BT /F1 9 Tf 72 74 Td (Resolucion Comunal N. 10/26 - Justicia Administrativa de Faltas - Villa del Prado) Tj ET",
  ]

  // Page 2: CONTROL DE TRAMITES
  const page2Ops: string[] = [
    "BT /F2 14 Tf 195 790 Td (CONTROL DE TRAMITES) Tj ET",
    `BT /F1 10 Tf 48 768 Td (Expediente N.: ${toPdfText(numeroEspaciado)}   |   Acta N.: ${toPdfText(expediente.acta)}) Tj ET`,
    // Table outline (x: 48..547, y: 80..750)
    "0.7 w 48 80 499 670 re S",
    // Header row bottom line (y = 724)
    "48 724 m 547 724 l S",
    // Column dividers: Fecha (48..120), Tramite (120..310), Firma (310..395), Observaciones (395..547)
    "120 80 m 120 750 l S",
    "310 80 m 310 750 l S",
    "395 80 m 395 750 l S",
    "BT /F2 10 Tf 62 733 Td (Fecha) Tj ET",
    "BT /F2 10 Tf 185 733 Td (Tramite) Tj ET",
    "BT /F2 10 Tf 338 733 Td (Firma) Tj ET",
    "BT /F2 10 Tf 435 733 Td (Observaciones) Tj ET",
  ]

  const rows = incluirMovimientos ? [...expediente.actuaciones].reverse().slice(0, 18) : []
  const rowHeight = 32
  for (let i = 0; i < 20; i++) {
    const y = 724 - (i + 1) * rowHeight
    if (y < 84) break
    page2Ops.push(`0.4 w 48 ${y} m 547 ${y} l S`)
    const item = rows[i]
    if (item) {
      const textY = y + 12
      page2Ops.push(`BT /F1 8 Tf 54 ${textY} Td (${toPdfText(formatFecha(item.fecha))}) Tj ET`)
      page2Ops.push(`BT /F1 8 Tf 126 ${textY} Td (${toPdfText(item.titulo.slice(0, 34))}) Tj ET`)
      page2Ops.push(`BT /F1 8 Tf 401 ${textY} Td (${toPdfText(item.usuario.slice(0, 26))}) Tj ET`)
    }
  }

  return compileMultiPagePdf([page1Ops.join("\n"), page2Ops.join("\n")])
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
