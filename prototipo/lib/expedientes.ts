export const ESTADOS = [
  "Caratulado",
  "Notificado",
  "Allanado",
  "En Descargo",
  "Sentenciado",
  "En Recurso",
  "En Cumplimiento No Monetario",
  "En Procuración",
  "Archivo Definitivo",
] as const
export type Estado = (typeof ESTADOS)[number]

export const AREAS = [
  "Mesa de Entrada",
  "Secretaría",
  "Despacho del Juez",
  "Comisión Ejecutiva",
  "Archivo Físico",
  "Tránsito",
  "Bromatología",
  "Obras Públicas",
  "Catastro",
  "Ambiente",
  "Rentas",
] as const
export type Area = (typeof AREAS)[number]

export const CATEGORIAS_DOCUMENTALES = [
  "Carátula",
  "Descargo",
  "Cédula de Notificación",
  "Decreto",
  "Providencia",
  "Sentencia / Resolución",
  "Recurso / Apelación",
  "Constancia",
  "Otro",
] as const
export type CategoriaDocumental = (typeof CATEGORIAS_DOCUMENTALES)[number]

export const CAUSALES_ARCHIVO_ART38 = [
  "Pago Total Acreditado",
  "Cumplimiento de Sanción No Monetaria Acreditado",
  "Absolución Firme",
  "Prescripción Declarada",
] as const
export type CausalArchivo = (typeof CAUSALES_ARCHIVO_ART38)[number]

export const TIPOS_SANCION_NO_MONETARIA = [
  "Clausura",
  "Decomiso",
  "Inhabilitación",
  "Demolición",
  "Remediación",
  "Trabajo Comunitario",
  "Apercibimiento",
  "Otra",
] as const
export type TipoSancionNoMonetaria = (typeof TIPOS_SANCION_NO_MONETARIA)[number]

export const ESTADOS_SANCION_NO_MONETARIA = [
  "Pendiente / En Curso",
  "Cumplida",
  "Incumplida",
  "Baja",
] as const
export type EstadoSancionNoMonetaria = (typeof ESTADOS_SANCION_NO_MONETARIA)[number]

export const VALOR_UEC_ARS = 1200
export const USUARIO_ACTUAL = "Eze Cardozo"

export type ArticuloCatalogo = {
  codigo: string
  descripcion: string
  minimoUEC: number
  maximoUEC: number
}

export const CATALOGO_ARTICULOS: ArticuloCatalogo[] = [
  { codigo: "Art. 104 C.C.C.", descripcion: "Exceso de velocidad", minimoUEC: 50, maximoUEC: 350 },
  { codigo: "Art. 98 C.C.C.", descripcion: "Uso de teléfono al conducir", minimoUEC: 20, maximoUEC: 100 },
  { codigo: "Art. 56 C. Conv.", descripcion: "Ruidos molestos", minimoUEC: 15, maximoUEC: 120 },
  { codigo: "Art. 31 Ord. 1450", descripcion: "Residuos en vía pública", minimoUEC: 10, maximoUEC: 80 },
  { codigo: "Art. 89 C.C.C.", descripcion: "Estacionamiento prohibido", minimoUEC: 15, maximoUEC: 90 },
  { codigo: "Art. 12 Ord. 980", descripcion: "Habilitación comercial vencida", minimoUEC: 80, maximoUEC: 450 },
  { codigo: "Art. 112 C.C.C.", descripcion: "Conducir sin licencia habilitante", minimoUEC: 60, maximoUEC: 300 },
  { codigo: "Art. 68 C.C.C.", descripcion: "Falta de seguro obligatorio", minimoUEC: 40, maximoUEC: 220 },
  { codigo: "Art. 48 C.C.C.", descripcion: "Alcoholemia positiva", minimoUEC: 150, maximoUEC: 600 },
  { codigo: "Art. 102 C.C.C.", descripcion: "Cruce con semáforo en rojo", minimoUEC: 50, maximoUEC: 280 },
  { codigo: "Art. 106 C.C.C.", descripcion: "Falta de desmalezado en terreno baldío", minimoUEC: 25, maximoUEC: 180 },
  { codigo: "Art. 201 C.C.C.", descripcion: "Obra sin permiso municipal", minimoUEC: 40, maximoUEC: 320 },
]

export type ArticuloExpediente = {
  id: string
  codigo: string
  descripcion: string
  minimoUEC: number
  maximoUEC: number
  uecFijadas: number | null
  porcentajeReincidencia: number
  motivoReincidencia: string
  porcentajeDescuento: number
  motivoDescuento: string
  estado: "Activo" | "Baja"
}

export type CostoOperativo = {
  id: string
  concepto: string
  cantidad: number
  unidad: string
  costoUnitario: number
  estado: "Activo" | "Baja"
  motivoBaja?: string
}

export type SancionNoMonetaria = {
  id: string
  tipo: TipoSancionNoMonetaria
  descripcion: string
  plazo: string
  estado: EstadoSancionNoMonetaria
  motivoBaja?: string
}

export type PresuntoInfractor = {
  nombre: string
  dni: string
  domicilio: string
  telefono?: string
  email?: string
}

export type OtroInvolucrado = {
  id: string
  nombre: string
  documento: string
  domicilio: string
  rol: string
}

export const CANALES_DILIGENCIAMIENTO = [
  "Oficial Notificador",
  "Correo Postal",
  "Comparecencia Presencial",
  "Otro",
] as const
export type CanalDiligenciamiento = (typeof CANALES_DILIGENCIAMIENTO)[number]

export type Adjunto = {
  id?: string
  nombre: string
  tipo: "pdf" | "img" | "doc" | "xls"
  src?: string
  descripcion?: string
  estado?: "Activo" | "Baja"
  motivoBaja?: string
  tamanoBytes?: number
}

export type CategoriaHistorial = "entrada" | "estado" | "pase" | "modificacion"

export type TipoActuacion =
  | "Caratulación"
  | "Prueba"
  | "Notificación"
  | "Descargo"
  | "Pase"
  | "Decreto"
  | "Providencia"
  | "Sentencia"
  | "Recurso"
  | "Archivo"
  | "General"
  | "Control de Trámites"
  | "Cambio de Estado"
  | "Modificación"
  | "Pago"

export type Actuacion = {
  n: number
  titulo: string
  tipo: TipoActuacion
  categoriaHistorial: CategoriaHistorial
  categoriaDocumental?: CategoriaDocumental
  esCaratulacionInicial?: boolean
  usuario: string
  fecha: string
  descripcion: string
  via?: string
  responsable?: string
  adjuntos?: Adjunto[]
  fojaDesde?: number
  fojaHasta?: number
  baja?: boolean
  bajaMotivo?: string
  estadoCedula?: "Emitida" | "Notificada" | "No Entregada"
  canalDiligenciamiento?: CanalDiligenciamiento
  fechaIntentoNoEntrega?: string
  observacionesDiligenciamiento?: string
  nueva?: boolean
}

export type NuevaActuacion = Omit<Actuacion, "n" | "fecha" | "usuario"> & { usuario?: string }

export type TipoCambioVersion =
  | "Apertura"
  | "Bloque Editable"
  | "Recaratulación"
  | "Sanciones / Liquidación"
  | "Edición de Entrada"
  | "Adjunto en Entrada"
  | "Baja Lógica de Entrada"

export function clonarActuacion(entry: Actuacion): Actuacion {
  return {
    ...entry,
    adjuntos: entry.adjuntos ? entry.adjuntos.map((a) => ({ ...a })) : undefined,
  }
}

export type SnapshotExpediente = {
  caratula: string
  infractor: PresuntoInfractor
  dominio?: string
  catastro?: string
  articulos: ArticuloExpediente[]
  otrosInvolucrados: OtroInvolucrado[]
  costosOperativos: CostoOperativo[]
  sancionesNoMonetarias: SancionNoMonetaria[]
  uecCongelada: number
  pagoVoluntarioPagado?: boolean
}

export type VersionExpediente = {
  version: number
  tipoCambio: TipoCambioVersion
  fecha: string
  usuario: string
  razon: string
  resumenCambios: string
  snapshot: SnapshotExpediente
  snapshotEntradaAnterior?: Actuacion
}

export type Expediente = {
  numero: string
  caratula: string
  infractor: PresuntoInfractor
  dominio?: string
  catastro?: string
  fechaCarga: string
  area: Area
  responsableArea?: string
  foja: number
  fojasBase?: number
  estado: Estado
  acta: string
  articulos: ArticuloExpediente[]
  otrosInvolucrados: OtroInvolucrado[]
  costosOperativos: CostoOperativo[]
  sancionesNoMonetarias: SancionNoMonetaria[]
  notificacionFecha?: string
  descargoActivo?: boolean
  pagoVoluntarioPagado?: boolean
  pagoVoluntarioMontoARS?: number
  requiereRevision?: boolean
  notaRevision?: string
  revisionPor?: string
  revisionFecha?: string
  uecCongelada: number
  actuaciones: Actuacion[]
  versiones: VersionExpediente[]
}

export const ESTADOS_CON_SENTENCIA: Estado[] = [
  "Sentenciado",
  "En Recurso",
  "En Cumplimiento No Monetario",
  "En Procuración",
  "Archivo Definitivo",
]

export function tieneSentencia(e: Expediente) {
  return (
    ESTADOS_CON_SENTENCIA.includes(e.estado) ||
    e.actuaciones.some((a) => !a.baja && a.categoriaHistorial === "entrada" && a.tipo === "Sentencia")
  )
}

export function getArticulosActivos(e: Pick<Expediente, "articulos">) {
  return e.articulos.filter((a) => a.estado === "Activo")
}

export function formatArticulosResumen(e: Pick<Expediente, "articulos">) {
  const activos = getArticulosActivos(e)
  if (activos.length === 0) return "Sin artículos"
  return activos.map((a) => a.codigo).join(" · ")
}

export type CalculoArticulo = {
  uec: number
  baseARS: number
  porcentajeReincidencia: number
  montoReincidenciaARS: number
  subtotalConReincidenciaARS: number
  porcentajeDescuento: number
  montoDescuentoARS: number
  importeFinalARS: number
}

export function calcularArticulo(art: ArticuloExpediente, uecCongelada: number): CalculoArticulo {
  const uec = art.uecFijadas ?? 0
  const baseARS = uec * uecCongelada
  const porcentajeReincidencia = Math.max(0, art.porcentajeReincidencia || 0)
  const montoReincidenciaARS = Math.round(baseARS * (porcentajeReincidencia / 100))
  const subtotalConReincidenciaARS = baseARS + montoReincidenciaARS
  const porcentajeDescuento = Math.min(100, Math.max(0, art.porcentajeDescuento || 0))
  const montoDescuentoARS = Math.round(subtotalConReincidenciaARS * (porcentajeDescuento / 100))
  const importeFinalARS = Math.max(0, subtotalConReincidenciaARS - montoDescuentoARS)
  return {
    uec,
    baseARS,
    porcentajeReincidencia,
    montoReincidenciaARS,
    subtotalConReincidenciaARS,
    porcentajeDescuento,
    montoDescuentoARS,
    importeFinalARS,
  }
}

export type PagoVoluntarioArticulo = {
  id: string
  codigo: string
  descripcion: string
  minimoUEC: number
  porcentajeReincidencia: number
  excluidoPorReincidencia: boolean
  baseARS: number
  importeARS: number
}

export type LiquidacionResumen = {
  uecCongelada: number
  totalUEC: number
  articulosSinFijar: number
  subtotalMultasBaseARS: number
  totalReincidenciaARS: number
  totalDescuentosARS: number
  subtotalMultasNetoARS: number
  subtotalCostosARS: number
  totalGeneralARS: number
  minimoTotalUEC: number
  pagoVoluntarioArticulos: PagoVoluntarioArticulo[]
  pagoVoluntarioElegiblesCount: number
  pagoVoluntarioExcluidosCount: number
  todosReincidentes: boolean
  pagoVoluntarioBaseARS: number
  pagoVoluntarioTotalARS: number
}

export function calcularLiquidacion(
  e: Pick<Expediente, "articulos" | "costosOperativos" | "uecCongelada">,
): LiquidacionResumen {
  const uecCongelada = e.uecCongelada ?? VALOR_UEC_ARS
  const activos = getArticulosActivos(e)

  let totalUEC = 0
  let subtotalMultasBaseARS = 0
  let totalReincidenciaARS = 0
  let totalDescuentosARS = 0
  let subtotalMultasNetoARS = 0

  for (const art of activos) {
    const calc = calcularArticulo(art, uecCongelada)
    totalUEC += calc.uec
    subtotalMultasBaseARS += calc.baseARS
    totalReincidenciaARS += calc.montoReincidenciaARS
    totalDescuentosARS += calc.montoDescuentoARS
    subtotalMultasNetoARS += calc.importeFinalARS
  }

  const articulosSinFijar = activos.filter((item) => item.uecFijadas === null).length
  const minimoTotalUEC = activos.reduce((acc, item) => acc + item.minimoUEC, 0)
  const subtotalCostosARS = e.costosOperativos
    .filter((c) => c.estado === "Activo")
    .reduce((acc, c) => acc + c.cantidad * c.costoUnitario, 0)
  const totalGeneralARS = subtotalMultasNetoARS + subtotalCostosARS

  const pagoVoluntarioArticulos: PagoVoluntarioArticulo[] = activos.map((art) => {
    const rec = Math.max(0, art.porcentajeReincidencia || 0)
    const excluido = rec > 0
    const baseMin = art.minimoUEC * uecCongelada
    const importeARS = excluido ? Math.round(baseMin * (1 + rec / 100)) : Math.round(baseMin * 0.7)
    return {
      id: art.id,
      codigo: art.codigo,
      descripcion: art.descripcion,
      minimoUEC: art.minimoUEC,
      porcentajeReincidencia: rec,
      excluidoPorReincidencia: excluido,
      baseARS: baseMin,
      importeARS,
    }
  })

  const pagoVoluntarioElegiblesCount = pagoVoluntarioArticulos.filter((a) => !a.excluidoPorReincidencia).length
  const pagoVoluntarioExcluidosCount = pagoVoluntarioArticulos.filter((a) => a.excluidoPorReincidencia).length
  const todosReincidentes = activos.length > 0 && pagoVoluntarioElegiblesCount === 0
  const pagoVoluntarioBaseARS = pagoVoluntarioArticulos.reduce((acc, a) => acc + a.baseARS, 0)
  const pagoVoluntarioTotalARS = pagoVoluntarioArticulos.reduce((acc, a) => acc + a.importeARS, 0)

  return {
    uecCongelada,
    totalUEC,
    articulosSinFijar,
    subtotalMultasBaseARS,
    totalReincidenciaARS,
    totalDescuentosARS,
    subtotalMultasNetoARS,
    subtotalCostosARS,
    totalGeneralARS,
    minimoTotalUEC,
    pagoVoluntarioArticulos,
    pagoVoluntarioElegiblesCount,
    pagoVoluntarioExcluidosCount,
    todosReincidentes,
    pagoVoluntarioBaseARS,
    pagoVoluntarioTotalARS,
  }
}

export type ModoPagoVoluntarioArticulo = "descuento30" | "sinDescuento" | "ceroUEC"

export type PagoVoluntarioPersonalizadoItem = {
  id: string
  codigo: string
  descripcion: string
  minimoUEC: number
  porcentajeReincidencia: number
  excluidoPorReincidencia: boolean
  modoAplicado: ModoPagoVoluntarioArticulo
  baseARS: number
  importeARS: number
}

export type PagoVoluntarioPersonalizadoResumen = {
  items: PagoVoluntarioPersonalizadoItem[]
  subtotalMultasARS: number
  subtotalCostosARS: number
  totalARS: number
}

export function calcularPagoVoluntarioPersonalizado(
  e: Pick<Expediente, "articulos" | "costosOperativos" | "uecCongelada">,
  modosPorArticulo: Record<string, ModoPagoVoluntarioArticulo>,
  incluirCostosOperativos = true,
): PagoVoluntarioPersonalizadoResumen {
  const uecCongelada = e.uecCongelada ?? VALOR_UEC_ARS
  const activos = getArticulosActivos(e)
  const items: PagoVoluntarioPersonalizadoItem[] = activos.map((art) => {
    const rec = Math.max(0, art.porcentajeReincidencia || 0)
    const excluido = rec > 0
    const solicitado = modosPorArticulo[art.id] ?? (excluido ? "sinDescuento" : "descuento30")
    // Art. 50: si posee reincidencia > 0%, nunca permite "descuento30"
    const modoAplicado: ModoPagoVoluntarioArticulo = excluido && solicitado === "descuento30" ? "sinDescuento" : solicitado
    const baseARS = art.minimoUEC * uecCongelada
    let importeARS = 0
    if (modoAplicado === "descuento30") {
      importeARS = Math.round(baseARS * 0.7)
    } else if (modoAplicado === "sinDescuento") {
      importeARS = Math.round(baseARS * (1 + rec / 100))
    } else {
      importeARS = 0
    }
    return {
      id: art.id,
      codigo: art.codigo,
      descripcion: art.descripcion,
      minimoUEC: art.minimoUEC,
      porcentajeReincidencia: rec,
      excluidoPorReincidencia: excluido,
      modoAplicado,
      baseARS,
      importeARS,
    }
  })

  const subtotalMultasARS = items.reduce((acc, item) => acc + item.importeARS, 0)
  const subtotalCostosARS = incluirCostosOperativos
    ? e.costosOperativos
        .filter((c) => c.estado === "Activo")
        .reduce((acc, c) => acc + c.cantidad * c.costoUnitario, 0)
    : 0

  return {
    items,
    subtotalMultasARS,
    subtotalCostosARS,
    totalARS: subtotalMultasARS + subtotalCostosARS,
  }
}

export function crearSnapshotExpediente(
  e: Pick<
    Expediente,
    | "caratula"
    | "infractor"
    | "dominio"
    | "catastro"
    | "articulos"
    | "otrosInvolucrados"
    | "costosOperativos"
    | "sancionesNoMonetarias"
    | "uecCongelada"
    | "pagoVoluntarioPagado"
  >,
): SnapshotExpediente {
  return {
    caratula: e.caratula,
    infractor: { ...e.infractor },
    dominio: e.dominio,
    catastro: e.catastro,
    articulos: e.articulos.map((a) => ({ ...a })),
    otrosInvolucrados: e.otrosInvolucrados.map((p) => ({ ...p })),
    costosOperativos: e.costosOperativos.map((c) => ({ ...c })),
    sancionesNoMonetarias: e.sancionesNoMonetarias.map((s) => ({ ...s })),
    uecCongelada: e.uecCongelada,
    pagoVoluntarioPagado: e.pagoVoluntarioPagado,
  }
}

export function generarCaratulaSugerida(params: {
  infractor: PresuntoInfractor
  dominio?: string
  catastro?: string
  articulos: ArticuloExpediente[]
}) {
  const sujeto =
    params.infractor.nombre.trim() ||
    (params.dominio ? `TITULAR DOMINIO ${params.dominio}` : params.catastro ? `TITULAR CATASTRO ${params.catastro}` : "PRESUNTO INFRACTOR")
  const activos = params.articulos.filter((a) => a.estado === "Activo")
  const articulosTxt =
    activos.length > 0
      ? activos.map((a) => `${a.codigo.toLocaleUpperCase("es-AR")}${a.descripcion ? ` - ${a.descripcion.toLocaleUpperCase("es-AR")}` : ""}`).join(" Y ")
      : "INFRACCIÓN C.C.C."
  return `COMUNA DE VILLA DEL PRADO C/ ${sujeto.toLocaleUpperCase("es-AR")} S/ INFRACCIÓN ${articulosTxt}`
}

export type EstadoPagoVoluntario =
  | "disponible"
  | "vencido"
  | "bloqueado"
  | "bloqueado-reincidencia"
  | "sin-notificacion"
  | "acreditado"

export function getPagoVoluntarioEstado(e: Expediente, hoy = new Date().toISOString().slice(0, 10)) {
  if (e.pagoVoluntarioPagado || e.estado === "Allanado") {
    return { estado: "acreditado" as EstadoPagoVoluntario, diasRestantes: 0 }
  }
  const descargoActivo = e.descargoActivo ?? e.estado === "En Descargo"
  if (descargoActivo) return { estado: "bloqueado" as EstadoPagoVoluntario, diasRestantes: 0 }
  const liq = calcularLiquidacion(e)
  if (liq.todosReincidentes) return { estado: "bloqueado-reincidencia" as EstadoPagoVoluntario, diasRestantes: 0 }
  const fechaNotificacion =
    e.notificacionFecha ??
    e.actuaciones.find((a) => !a.baja && a.tipo === "Notificación")?.fecha.slice(0, 10)
  if (!fechaNotificacion) return { estado: "sin-notificacion" as EstadoPagoVoluntario, diasRestantes: 0 }

  const cursor = new Date(`${fechaNotificacion}T00:00:00Z`)
  const limite = new Date(`${hoy}T00:00:00Z`)
  let diasHabiles = 0
  cursor.setUTCDate(cursor.getUTCDate() + 1)
  while (cursor <= limite) {
    const dia = cursor.getUTCDay()
    if (dia !== 0 && dia !== 6) diasHabiles += 1
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  if (diasHabiles > 5) return { estado: "vencido" as EstadoPagoVoluntario, diasRestantes: 0 }
  return { estado: "disponible" as EstadoPagoVoluntario, diasRestantes: 5 - diasHabiles }
}

export const ESTADO_STYLES: Record<Estado, string> = {
  Caratulado: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
  Notificado: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  Allanado: "bg-lime-500/15 text-lime-300 border-lime-500/30",
  "En Descargo": "bg-amber-500/15 text-amber-300 border-amber-500/30",
  Sentenciado: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  "En Recurso": "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30",
  "En Cumplimiento No Monetario": "bg-teal-500/15 text-teal-300 border-teal-500/30",
  "En Procuración": "bg-orange-500/15 text-orange-300 border-orange-500/30",
  "Archivo Definitivo": "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
}

export const ESTADO_DOT: Record<Estado, string> = {
  Caratulado: "bg-zinc-400",
  Notificado: "bg-sky-400",
  Allanado: "bg-lime-400",
  "En Descargo": "bg-amber-400",
  Sentenciado: "bg-violet-400",
  "En Recurso": "bg-fuchsia-400",
  "En Cumplimiento No Monetario": "bg-teal-400",
  "En Procuración": "bg-orange-400",
  "Archivo Definitivo": "bg-emerald-400",
}

export function formatFecha(iso: string, conHora = false) {
  if (!iso) return "—"
  const [date, time] = iso.split("T")
  const [y, m, d] = date.split("-")
  const base = `${d}/${m}/${y}`
  return conHora && time ? `${base} ${time.slice(0, 5)}` : base
}

const MESES_ES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
]

export function formatFechaLarga(iso: string) {
  if (!iso) return "—"
  const [date] = iso.split("T")
  const [y, m, d] = date.split("-").map(Number)
  if (!y || !m || !d) return iso
  return `${d} de ${MESES_ES[m - 1] ?? ""} de ${y}.`
}

export function nowIso() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatARS(n: number) {
  return `$${Math.round(n).toLocaleString("es-AR")}`
}

export function hasFojaOverlap(expediente: Expediente, desde: number, hasta: number, excludeN?: number) {
  const legacyEnd =
    expediente.fojasBase ?? (expediente.actuaciones.some((item) => item.fojaDesde != null) ? 0 : expediente.foja)
  if (legacyEnd > 0 && desde <= legacyEnd && hasta >= 1) return true
  return expediente.actuaciones.some(
    (item) =>
      !item.baja &&
      item.n !== excludeN &&
      item.fojaDesde != null &&
      item.fojaHasta != null &&
      desde <= item.fojaHasta &&
      hasta >= item.fojaDesde,
  )
}

export function getNextFreeFoja(expediente: Expediente) {
  const legacyEnd =
    expediente.fojasBase ?? (expediente.actuaciones.some((item) => item.fojaDesde != null) ? 0 : expediente.foja)
  const ranges = [
    ...(legacyEnd > 0 ? [{ desde: 1, hasta: legacyEnd }] : []),
    ...expediente.actuaciones
      .filter((item) => !item.baja && item.fojaDesde != null && item.fojaHasta != null)
      .map((item) => ({ desde: item.fojaDesde!, hasta: item.fojaHasta! })),
  ].sort((a, b) => a.desde - b.desde)
  let next = 1
  for (const range of ranges) {
    if (range.desde > next) break
    if (range.hasta >= next) next = range.hasta + 1
  }
  return next
}

export function buscarArticuloEnCatalogo(codigoTexto: string): ArticuloCatalogo {
  const limpio = codigoTexto.trim().toLowerCase()
  const found = CATALOGO_ARTICULOS.find(
    (item) => limpio.includes(item.codigo.toLowerCase()) || item.codigo.toLowerCase().includes(limpio),
  )
  if (found) return found
  return { codigo: codigoTexto.trim() || "Art. s/d", descripcion: "Infracción imputada", minimoUEC: 20, maximoUEC: 200 }
}

type SeedArticulo = Omit<
  ArticuloExpediente,
  "porcentajeReincidencia" | "motivoReincidencia" | "porcentajeDescuento" | "motivoDescuento"
> & {
  porcentajeReincidencia?: number
  motivoReincidencia?: string
  porcentajeDescuento?: number
  motivoDescuento?: string
}

type Seed = {
  numero: string
  caratula: string
  infractor: PresuntoInfractor
  dominio?: string
  catastro?: string
  fechaCarga: string
  area: Area
  responsableArea?: string
  foja: number
  estado: Estado
  acta: string
  articulos: SeedArticulo[]
  otrosInvolucrados?: OtroInvolucrado[]
  costosOperativos?: CostoOperativo[]
  sancionesNoMonetarias?: SancionNoMonetaria[]
  notificacionFecha?: string
  descargoActivo?: boolean
  pagoVoluntarioPagado?: boolean
  requiereRevision?: boolean
  notaRevision?: string
  uecCongelada?: number
  actuaciones?: Actuacion[]
  versiones?: VersionExpediente[]
}

function addDays(iso: string, days: number, time: string) {
  const [y, m, d] = iso.split("-").map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return `${dt.toISOString().slice(0, 10)}T${time}`
}

function buildActuaciones(e: Seed): Actuacion[] {
  const list: Omit<Actuacion, "n">[] = [
    {
      titulo: "Caratulación e Ingesta de Causa",
      tipo: "Caratulación",
      categoriaHistorial: "modificacion",
      esCaratulacionInicial: true,
      usuario: "Eze Cardozo",
      fecha: `${e.fechaCarga}T08:30`,
      descripcion: `Generación automática desde Acta de Constatación N° ${e.acta}. Se radica en Mesa de Entrada.`,
    },
  ]

  const order: Estado[] = [
    "Caratulado",
    "Notificado",
    "En Descargo",
    "Sentenciado",
    "En Recurso",
    "En Cumplimiento No Monetario",
    "En Procuración",
    "Archivo Definitivo",
  ]
  const idx = e.estado === "Allanado" ? 1 : order.indexOf(e.estado)

  if (idx >= 1) {
    list.push({
      titulo: "Diligenciamiento de Cédula de Notificación",
      tipo: "Notificación",
      categoriaHistorial: "entrada",
      categoriaDocumental: "Cédula de Notificación",
      usuario: "Martín López",
      fecha: `${e.notificacionFecha ?? addDays(e.fechaCarga, 3, "11:20").slice(0, 10)}T11:20`,
      via: "Formato papel",
      estadoCedula: "Notificada",
      descripcion:
        "Cédula diligenciada en el domicilio constituido. Plazo de 5 días hábiles para comparecer o abonar el pago voluntario.",
    })
  }
  if (e.estado === "Allanado") {
    list.push({
      titulo: "Cambio de estado: Notificado → Allanado",
      tipo: "Pago",
      categoriaHistorial: "estado",
      usuario: "María Laura Pérez",
      fecha: addDays(e.fechaCarga, 5, "10:15"),
      descripcion: "El presunto infractor se allana y acredita Pago Voluntario (-30% sobre el mínimo legal).",
    })
  }
  if (idx >= 2) {
    list.push({
      titulo: "Presentación de Descargo",
      tipo: "Descargo",
      categoriaHistorial: "entrada",
      categoriaDocumental: "Descargo",
      usuario: "Sofía Herrera",
      fecha: addDays(e.fechaCarga, 7, "09:45"),
      descripcion: "El infractor comparece y formula descargo, que se incorpora a las actuaciones.",
    })
  }
  if (idx >= 3) {
    list.push({
      titulo: "Pase a Despacho del Juez",
      tipo: "Pase",
      categoriaHistorial: "pase",
      usuario: "Sofía Herrera",
      responsable: "Dr. Carlos Méndez",
      fecha: addDays(e.fechaCarga, 9, "12:00"),
      descripcion: "Movimiento de Mesa de Entrada a Despacho del Juez. Observación: Se eleva el legajo físico para estudio.",
    })
  }
  if (idx >= 4) {
    const totalUEC = e.articulos.reduce((acc, a) => acc + (a.uecFijadas ?? 0), 0)
    list.push({
      titulo: "Sentencia Definitiva",
      tipo: "Sentencia",
      categoriaHistorial: "entrada",
      categoriaDocumental: "Sentencia / Resolución",
      usuario: "Dr. Carlos Méndez",
      fecha: addDays(e.fechaCarga, 15, "13:10"),
      descripcion: `Se dicta resolución definitiva por ${totalUEC} UEC (${formatARS(totalUEC * (e.uecCongelada ?? VALOR_UEC_ARS))}).`,
      adjuntos: [{ nombre: "sentencia_definitiva.pdf", tipo: "pdf" }],
    })
  }
  if (idx >= 5) {
    list.push({
      titulo: "Interposición de Recurso",
      tipo: "Recurso",
      categoriaHistorial: "entrada",
      categoriaDocumental: "Recurso / Apelación",
      usuario: "Sofía Herrera",
      fecha: addDays(e.fechaCarga, 18, "10:00"),
      descripcion: "Se incorpora recurso contra la sentencia para su tratamiento.",
    })
  }
  if (idx >= 6) {
    list.push({
      titulo: "Cambio de estado: Sentenciado → En Cumplimiento No Monetario",
      tipo: "Cambio de Estado",
      categoriaHistorial: "estado",
      usuario: "María Laura Pérez",
      fecha: addDays(e.fechaCarga, 30, "10:00"),
      descripcion: "Se dispone seguimiento de cumplimiento de las sanciones no monetarias.",
    })
  }
  if (idx >= 7) {
    list.push({
      titulo: "Cambio de estado: Sentenciado → En Procuración",
      tipo: "Cambio de Estado",
      categoriaHistorial: "estado",
      usuario: "María Laura Pérez",
      fecha: addDays(e.fechaCarga, 40, "10:00"),
      descripcion: "Vencido el plazo de cumplimiento, se remite con Certificado de Deuda firme para ejecución.",
    })
  }
  if (idx >= 8) {
    list.push({
      titulo: "Cambio de estado → Archivo Definitivo",
      tipo: "Archivo",
      categoriaHistorial: "estado",
      usuario: "María Laura Pérez",
      fecha: addDays(e.fechaCarga, 45, "09:00"),
      descripcion: "Causal Art. 38: Pago Total Acreditado. Se dispone el archivo definitivo en modo solo lectura.",
    })
  }
  return list.map((a, i) => ({ ...a, n: i + 1 })).reverse()
}

const seeds: Seed[] = [
  {
    numero: "00003/2026",
    caratula:
      "COMUNA DE VILLA DEL PRADO C/ GÓMEZ, JUAN CARLOS S/ INFRACCIÓN ART. 104 C.C.C. - EXCESO DE VELOCIDAD Y ART. 98 C.C.C. - USO DE TELÉFONO AL CONDUCIR",
    infractor: {
      nombre: "Juan Carlos Gómez",
      dni: "28.456.789",
      domicilio: "Av. San Martín 450, Villa del Prado",
      telefono: "+54 351 482-9104",
      email: "jcgomez@correo.com",
    },
    dominio: "AE 482 KT",
    fechaCarga: "2026-09-28",
    area: "Despacho del Juez",
    responsableArea: "Dr. Carlos Méndez",
    foja: 18,
    estado: "En Descargo",
    acta: "A-00000010",
    notificacionFecha: "2026-10-09",
    descargoActivo: true,
    uecCongelada: 1200,
    articulos: [
      {
        id: "art-1",
        codigo: "Art. 104 C.C.C.",
        descripcion: "Exceso de velocidad",
        minimoUEC: 50,
        maximoUEC: 350,
        uecFijadas: 150,
        estado: "Activo",
      },
      {
        id: "art-2",
        codigo: "Art. 98 C.C.C.",
        descripcion: "Uso de teléfono al conducir",
        minimoUEC: 20,
        maximoUEC: 100,
        uecFijadas: 40,
        estado: "Activo",
      },
    ],
    otrosInvolucrados: [
      {
        id: "inv-1",
        nombre: "María López",
        documento: "27.145.220",
        domicilio: "Belgrano 124",
        rol: "Titular registral del vehículo",
      },
      {
        id: "inv-2",
        nombre: "Pedro Ruiz",
        documento: "31.908.114",
        domicilio: "Las Heras 620",
        rol: "Testigo presencial",
      },
      {
        id: "inv-3",
        nombre: "Dr. Luis Sosa",
        documento: "20-21887765-4",
        domicilio: "San Martín 55",
        rol: "Abogado patrocinante",
      },
    ],
    costosOperativos: [],
    sancionesNoMonetarias: [],
    actuaciones: [
      {
        n: 6,
        titulo: "Modificación de Datos del Expediente (Bloque Editable)",
        tipo: "Modificación",
        categoriaHistorial: "modificacion",
        usuario: "María Laura Pérez",
        fecha: "2026-10-19T14:20",
        descripcion:
          "Se incorporó Art. 98 C.C.C. y se vinculó al abogado patrocinante Dr. Luis Sosa. Razón: Ampliación verificada tras revisión de evidencia fotográfica.",
      },
      {
        n: 5,
        titulo: "Pase a Despacho del Juez",
        tipo: "Pase",
        categoriaHistorial: "pase",
        usuario: "Sofía Herrera",
        responsable: "Dr. Carlos Méndez",
        fecha: "2026-10-18T12:00",
        descripcion: "Movimiento de Mesa de Entrada a Despacho del Juez. Observación: Se eleva legajo físico con descargo adjunto.",
      },
      {
        n: 4,
        titulo: "Presentación de Descargo Escrito",
        tipo: "Descargo",
        categoriaHistorial: "entrada",
        categoriaDocumental: "Descargo",
        usuario: "Sofía Herrera",
        fecha: "2026-10-18T10:15",
        descripcion:
          "El infractor presenta escrito de descargo con patrocinio letrado, cuestionando la calibración del cinemómetro. Se bloquea automáticamente el beneficio de Pago Voluntario (-30%).",
        adjuntos: [{ nombre: "descargo_firmado.pdf", tipo: "pdf" }],
      },
      {
        n: 3,
        titulo: "Diligenciamiento de Cédula de Notificación",
        tipo: "Notificación",
        categoriaHistorial: "entrada",
        categoriaDocumental: "Cédula de Notificación",
        usuario: "Martín López",
        fecha: "2026-10-09T11:40",
        via: "Formato papel",
        estadoCedula: "Notificada",
        descripcion: "Cédula diligenciada en el domicilio constituido. Plazo de 5 días hábiles para comparecer.",
      },
      {
        n: 2,
        titulo: "Incorporación de Pruebas Fotográficas",
        tipo: "Prueba",
        categoriaHistorial: "entrada",
        categoriaDocumental: "Constancia",
        usuario: "Leonardo Acosta",
        fecha: "2026-10-01T16:05",
        descripcion: "Se incorporan registros del cinemómetro y fotografías del dominio y la señalización vial.",
        adjuntos: [
          { nombre: "radar_captura.png", tipo: "img", src: "/pruebas/radar-captura.png" },
          { nombre: "dominio_vehiculo.png", tipo: "img", src: "/pruebas/dominio-vehiculo.png" },
          { nombre: "senal_velocidad.png", tipo: "img", src: "/pruebas/senal-velocidad.png" },
        ],
      },
      {
        n: 1,
        titulo: "Caratulación e Ingesta de Causa",
        tipo: "Caratulación",
        categoriaHistorial: "modificacion",
        esCaratulacionInicial: true,
        usuario: "Eze Cardozo",
        fecha: "2026-09-28T08:30",
        descripcion: "Generación automática desde Acta de Constatación N° A-00000010. Se radica en Mesa de Entrada.",
      },
    ],
  },
  {
    numero: "00004/2026",
    caratula: "COMUNA DE VILLA DEL PRADO C/ ACOSTA, LUCÍA S/ INFRACCIÓN ART. 98 C.C.C. - USO DE TELÉFONO AL CONDUCIR",
    infractor: {
      nombre: "Lucía Acosta",
      dni: "38.902.117",
      domicilio: "Belgrano 1220, Villa del Prado",
      telefono: "+54 351 519-0021",
    },
    dominio: "AF 017 PL",
    fechaCarga: "2026-11-26",
    area: "Mesa de Entrada",
    foja: 2,
    estado: "Notificado",
    acta: "A-00000011",
    notificacionFecha: "2026-12-01",
    uecCongelada: 1200,
    articulos: [
      {
        id: "art-4-1",
        codigo: "Art. 98 C.C.C.",
        descripcion: "Uso de teléfono al conducir",
        minimoUEC: 20,
        maximoUEC: 100,
        uecFijadas: 60,
        estado: "Activo",
      },
    ],
    otrosInvolucrados: [
      {
        id: "inv-4-1",
        nombre: "Esteban Acosta",
        documento: "24.118.430",
        domicilio: "Belgrano 1220",
        rol: "Titular del vehículo",
      },
    ],
  },
  {
    numero: "00005/2026",
    caratula: "COMUNA DE VILLA DEL PRADO C/ LÓPEZ, ANA SOFÍA S/ INFRACCIÓN ART. 56 C.CONV. - RUIDOS MOLESTOS",
    infractor: { nombre: "Ana Sofía López", dni: "35.678.901", domicilio: "Rivadavia 88, Dpto. 3B" },
    fechaCarga: "2026-10-14",
    area: "Mesa de Entrada",
    foja: 3,
    estado: "Caratulado",
    acta: "A-00000012",
    uecCongelada: 1200,
    articulos: [
      {
        id: "art-5-1",
        codigo: "Art. 56 C. Conv.",
        descripcion: "Ruidos molestos",
        minimoUEC: 15,
        maximoUEC: 120,
        uecFijadas: 35,
        estado: "Activo",
      },
    ],
  },
  {
    numero: "00006/2026",
    caratula: "COMUNA DE VILLA DEL PRADO C/ ROMERO, VALENTINA S/ INFRACCIÓN ART. 31 ORD. 1450 - RESIDUOS EN VÍA PÚBLICA",
    infractor: { nombre: "Valentina Romero", dni: "40.221.765", domicilio: "Colón 1532" },
    catastro: "04-01-088-012",
    fechaCarga: "2026-10-10",
    area: "Mesa de Entrada",
    foja: 5,
    estado: "Notificado",
    acta: "A-00000013",
    notificacionFecha: "2026-10-13",
    uecCongelada: 1200,
    articulos: [
      {
        id: "art-6-1",
        codigo: "Art. 31 Ord. 1450",
        descripcion: "Residuos en vía pública",
        minimoUEC: 10,
        maximoUEC: 80,
        uecFijadas: 25,
        estado: "Activo",
      },
    ],
  },
  {
    numero: "00007/2026",
    caratula: "COMUNA DE VILLA DEL PRADO C/ FERNÁNDEZ, MARÍA LAURA S/ INFRACCIÓN ART. 89 C.C.C. - ESTACIONAMIENTO PROHIBIDO",
    infractor: { nombre: "María Laura Fernández", dni: "31.204.556", domicilio: "Sarmiento 765" },
    dominio: "AC 903 RS",
    fechaCarga: "2026-10-06",
    area: "Mesa de Entrada",
    foja: 6,
    estado: "Allanado",
    acta: "A-00000014",
    notificacionFecha: "2026-10-09",
    pagoVoluntarioPagado: true,
    uecCongelada: 1200,
    articulos: [
      {
        id: "art-7-1",
        codigo: "Art. 89 C.C.C.",
        descripcion: "Estacionamiento prohibido",
        minimoUEC: 15,
        maximoUEC: 90,
        uecFijadas: 15,
        estado: "Activo",
      },
    ],
  },
  {
    numero: "00008/2026",
    caratula: "COMUNA DE VILLA DEL PRADO C/ PEREYRA COMERCIAL S.R.L. S/ INFRACCIÓN ART. 12 ORD. 980 - HABILITACIÓN VENCIDA",
    infractor: { nombre: "Pereyra Comercial S.R.L.", dni: "30-71234567-8", domicilio: "Av. Libertad 2010" },
    catastro: "03-02-114-008",
    fechaCarga: "2026-09-22",
    area: "Despacho del Juez",
    responsableArea: "Dr. Carlos Méndez",
    foja: 14,
    estado: "Notificado",
    requiereRevision: true,
    notaRevision: "Verificar documentación de habilitación comercial en Despacho del Juez.",
    acta: "A-00000015",
    notificacionFecha: "2026-09-25",
    uecCongelada: 1200,
    articulos: [
      {
        id: "art-8-1",
        codigo: "Art. 12 Ord. 980",
        descripcion: "Habilitación comercial vencida",
        minimoUEC: 80,
        maximoUEC: 450,
        uecFijadas: 300,
        estado: "Activo",
      },
    ],
  },
  {
    numero: "00009/2026",
    caratula: "COMUNA DE VILLA DEL PRADO C/ RODRÍGUEZ, CARLOS ALBERTO S/ INFRACCIÓN ART. 112 C.C.C. - CONDUCIR SIN LICENCIA",
    infractor: { nombre: "Carlos Alberto Rodríguez", dni: "22.987.110", domicilio: "Mitre 340" },
    dominio: "AB 551 JD",
    fechaCarga: "2026-09-15",
    area: "Despacho del Juez",
    foja: 22,
    estado: "Sentenciado",
    acta: "A-00000016",
    uecCongelada: 1200,
    articulos: [
      {
        id: "art-9-1",
        codigo: "Art. 112 C.C.C.",
        descripcion: "Conducir sin licencia habilitante",
        minimoUEC: 60,
        maximoUEC: 300,
        uecFijadas: 200,
        estado: "Activo",
      },
    ],
  },
  {
    numero: "00010/2026",
    caratula: "COMUNA DE VILLA DEL PRADO C/ BENÍTEZ, HUGO S/ INFRACCIÓN ART. 68 C.C.C. - FALTA DE SEGURO OBLIGATORIO",
    infractor: { nombre: "Hugo Benítez", dni: "25.556.880", domicilio: "9 de Julio 1105" },
    dominio: "OPQ 448",
    fechaCarga: "2026-09-10",
    area: "Secretaría",
    foja: 11,
    estado: "En Descargo",
    descargoActivo: true,
    acta: "A-00000017",
    uecCongelada: 1200,
    articulos: [
      {
        id: "art-10-1",
        codigo: "Art. 68 C.C.C.",
        descripcion: "Falta de seguro obligatorio",
        minimoUEC: 40,
        maximoUEC: 220,
        uecFijadas: 120,
        estado: "Activo",
      },
    ],
  },
  {
    numero: "00011/2026",
    caratula: "COMUNA DE VILLA DEL PRADO C/ MARTÍNEZ, DIEGO S/ INFRACCIÓN ART. 48 C.C.C. - ALCOHOLEMIA POSITIVA",
    infractor: { nombre: "Diego Martínez", dni: "27.345.220", domicilio: "Urquiza 77" },
    dominio: "AD 220 MN",
    fechaCarga: "2026-08-12",
    area: "Secretaría",
    foja: 31,
    estado: "En Procuración",
    acta: "A-00000018",
    uecCongelada: 1200,
    articulos: [
      {
        id: "art-11-1",
        codigo: "Art. 48 C.C.C.",
        descripcion: "Alcoholemia positiva",
        minimoUEC: 150,
        maximoUEC: 600,
        uecFijadas: 500,
        estado: "Activo",
      },
    ],
  },
  {
    numero: "00012/2026",
    caratula: "COMUNA DE VILLA DEL PRADO C/ SOSA, RAMIRO S/ INFRACCIÓN ART. 102 C.C.C. - CRUCE CON SEMÁFORO EN ROJO",
    infractor: { nombre: "Ramiro Sosa", dni: "30.112.443", domicilio: "Pueyrredón 912" },
    dominio: "AA 776 GH",
    fechaCarga: "2026-06-03",
    area: "Archivo Físico",
    foja: 27,
    estado: "Archivo Definitivo",
    acta: "A-00000019",
    uecCongelada: 1200,
    articulos: [
      {
        id: "art-12-1",
        codigo: "Art. 102 C.C.C.",
        descripcion: "Cruce con semáforo en rojo",
        minimoUEC: 50,
        maximoUEC: 280,
        uecFijadas: 180,
        estado: "Activo",
      },
    ],
  },
]

function buildVersionesIniciales(exp: Omit<Expediente, "versiones">): VersionExpediente[] {
  if (exp.numero === "00003/2026") {
    const v1Snapshot: SnapshotExpediente = {
      ...crearSnapshotExpediente(exp),
      caratula: "COMUNA DE VILLA DEL PRADO C/ GÓMEZ, JUAN CARLOS S/ INFRACCIÓN ART. 104 C.C.C. - EXCESO DE VELOCIDAD",
      articulos: exp.articulos.slice(0, 1).map((a) => ({ ...a })),
      otrosInvolucrados: exp.otrosInvolucrados.slice(0, 2).map((p) => ({ ...p })),
    }
    const v2Snapshot = crearSnapshotExpediente(exp)
    return [
      {
        version: 2,
        tipoCambio: "Bloque Editable",
        fecha: "2026-10-19T14:20",
        usuario: "María Laura Pérez",
        razon: "Ampliación verificada tras revisión de evidencia fotográfica.",
        resumenCambios: "Se agregó Art. 98 C.C.C., se incorporó Dr. Luis Sosa (Abogado patrocinante) y se actualizó carátula.",
        snapshot: v2Snapshot,
      },
      {
        version: 1,
        tipoCambio: "Apertura",
        fecha: `${exp.fechaCarga}T08:30`,
        usuario: "Eze Cardozo",
        razon: `Caratulación inicial desde Acta ${exp.acta}.`,
        resumenCambios: "Fotografía inicial del expediente al momento de la apertura.",
        snapshot: v1Snapshot,
      },
    ]
  }
  return [
    {
      version: 1,
      tipoCambio: "Apertura",
      fecha: `${exp.fechaCarga}T08:30`,
      usuario: "Eze Cardozo",
      razon: `Caratulación inicial desde Acta ${exp.acta}.`,
      resumenCambios: "Fotografía inicial del expediente al momento de la apertura.",
      snapshot: crearSnapshotExpediente(exp),
    },
  ]
}

export const EXPEDIENTES_INICIALES: Expediente[] = seeds.map((s) => {
  const base: Omit<Expediente, "versiones"> = {
    numero: s.numero,
    caratula: s.caratula,
    infractor: s.infractor,
    dominio: s.dominio,
    catastro: s.catastro,
    fechaCarga: s.fechaCarga,
    area: s.area,
    responsableArea: s.responsableArea,
    foja: s.foja,
    fojasBase: s.foja,
    estado: s.estado,
    acta: s.acta,
    articulos: s.articulos.map((a) => ({
      ...a,
      porcentajeReincidencia: a.porcentajeReincidencia ?? 0,
      motivoReincidencia: a.motivoReincidencia ?? "",
      porcentajeDescuento: a.porcentajeDescuento ?? 0,
      motivoDescuento: a.motivoDescuento ?? "",
    })),
    otrosInvolucrados: s.otrosInvolucrados ?? [],
    costosOperativos: s.costosOperativos ?? [],
    sancionesNoMonetarias: s.sancionesNoMonetarias ?? [],
    notificacionFecha: s.notificacionFecha,
    descargoActivo: s.descargoActivo,
    pagoVoluntarioPagado: s.pagoVoluntarioPagado,
    requiereRevision: s.requiereRevision,
    notaRevision: s.notaRevision,
    uecCongelada: s.uecCongelada ?? VALOR_UEC_ARS,
    actuaciones: s.actuaciones ?? buildActuaciones(s),
  }
  return {
    ...base,
    versiones: s.versiones ?? buildVersionesIniciales(base),
  }
})
