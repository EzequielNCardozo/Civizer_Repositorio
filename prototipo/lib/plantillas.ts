import {
  formatARS,
  formatArticulosResumen,
  formatFecha,
  VALOR_UEC_ARS,
  type CategoriaDocumental,
  type Expediente,
} from "./expedientes"

export type AuditoriaPlantilla = {
  id: string
  operacion: "CREACION" | "MODIFICACION" | "BAJA_LOGICA" | "REACTIVACION"
  fecha: string
  usuario: string
  detalle: string
}

export type PlantillaDocumental = {
  id: number
  nombre: string
  categoria: CategoriaDocumental
  cuerpo: string
  usos: number
  activa: boolean
  auditoria?: AuditoriaPlantilla[]
}

export const VARIABLES_PLANTILLA = [
  "{{numero_expediente}}",
  "{{autos_caratulados}}",
  "{{estado_expediente}}",
  "{{area_expediente}}",
  "{{fecha_actual}}",
  "{{numero_acta}}",
  "{{fecha_acta}}",
  "{{nombre_infractor}}",
  "{{documento_infractor}}",
  "{{domicilio_infractor}}",
  "{{dominio_vehiculo}}",
  "{{nomenclatura_inmueble}}",
  "{{articulos_infringidos}}",
  "{{valor_uec}}",
] as const

export const PLANTILLAS_INICIALES: PlantillaDocumental[] = [
  {
    id: 1,
    nombre: "Carátula",
    categoria: "Carátula",
    cuerpo:
      "COMUNA DE VILLA DEL PRADO\nJUZGADO DE FALTAS\n\n{{autos_caratulados}}\nExpediente N° {{numero_expediente}}\nActa N° {{numero_acta}} ({{fecha_acta}})\n\nPresunto Infractor: {{nombre_infractor}} — DNI/CUIT {{documento_infractor}}\nDomicilio: {{domicilio_infractor}}\nArtículos: {{articulos_infringidos}}\nValor UEC Congelada: {{valor_uec}}",
    usos: 4,
    activa: true,
  },
  {
    id: 2,
    nombre: "Decreto de Citación",
    categoria: "Decreto",
    cuerpo:
      "COMUNA DE VILLA DEL PRADO\nJUZGADO DE FALTAS\n\nDECRETO DE CITACIÓN — {{fecha_actual}}\nExpediente N° {{numero_expediente}} ({{estado_expediente}} · {{area_expediente}})\nAutos: {{autos_caratulados}}\n\nCítese a {{nombre_infractor}}, DNI/CUIT {{documento_infractor}}, con domicilio en {{domicilio_infractor}}, para que comparezca y ejerza su derecho de defensa.\nArtículos imputados: {{articulos_infringidos}}.",
    usos: 2,
    activa: true,
  },
  {
    id: 3,
    nombre: "Providencia de Modificación",
    categoria: "Providencia",
    cuerpo:
      "COMUNA DE VILLA DEL PRADO\nJUZGADO DE FALTAS\n\nPROVIDENCIA — {{fecha_actual}}\nExpediente N° {{numero_expediente}}\nAutos: {{autos_caratulados}}\n\nTéngase presente la modificación registrada en los datos del expediente conforme las constancias obrantes.\nMotivo / Fundamento: ____________________\nNotifíquese y agréguese a sus antecedentes.",
    usos: 1,
    activa: true,
  },
  {
    id: 4,
    nombre: "Acta de Descargo",
    categoria: "Descargo",
    cuerpo:
      "COMUNA DE VILLA DEL PRADO\nJUZGADO DE FALTAS\n\nDESCARGO — Expediente N° {{numero_expediente}} ({{fecha_actual}})\nAutos: {{autos_caratulados}}\nComparece {{nombre_infractor}}, DNI/CUIT {{documento_infractor}}, con domicilio en {{domicilio_infractor}}, y manifiesta: ____________________",
    usos: 0,
    activa: true,
  },
  {
    id: 5,
    nombre: "Sentencia Condenatoria",
    categoria: "Sentencia / Resolución",
    cuerpo:
      "COMUNA DE VILLA DEL PRADO\nJUZGADO DE FALTAS\n\nSENTENCIA — Expediente N° {{numero_expediente}} ({{fecha_actual}})\nAutos: {{autos_caratulados}}\n\nVISTOS: Acta N° {{numero_acta}} y {{articulos_infringidos}}.\nRESUELVO: imponer la sanción que corresponda conforme la normativa vigente.\nValor UEC congelada: {{valor_uec}}",
    usos: 1,
    activa: true,
  },
  {
    id: 6,
    nombre: "Oficio / Constancia",
    categoria: "Constancia",
    cuerpo:
      "COMUNA DE VILLA DEL PRADO\nJUZGADO DE FALTAS\n\nOFICIO — Expediente N° {{numero_expediente}} ({{fecha_actual}})\nAutos: {{autos_caratulados}}\nA: ____________________\nSe solicita informar sobre ____________________.\nDominio: {{dominio_vehiculo}} · Catastro: {{nomenclatura_inmueble}}",
    usos: 0,
    activa: true,
  },
]

const VALID_VAR_SET = new Set<string>(VARIABLES_PLANTILLA)

export function validarVariablesPlantilla(text: string): string[] {
  const matches = text.match(/{{[a-zA-Z0-9_]+}}/g) ?? []
  const invalid: string[] = []
  for (const token of matches) {
    if (!VALID_VAR_SET.has(token) && !invalid.includes(token)) {
      invalid.push(token)
    }
  }
  return invalid
}

export function renderPlantilla(text: string, expediente: Expediente, hoyIso = new Date().toISOString().slice(0, 10)) {
  const values: Record<string, string> = {
    numero_expediente: expediente.numero,
    autos_caratulados: expediente.caratula,
    estado_expediente: expediente.estado,
    area_expediente: expediente.area,
    fecha_actual: formatFecha(hoyIso),
    numero_acta: expediente.acta,
    fecha_acta: formatFecha(expediente.fechaCarga),
    nombre_infractor: expediente.infractor.nombre?.trim() || "[SIN DATO]",
    documento_infractor: expediente.infractor.dni?.trim() || "[SIN DATO]",
    domicilio_infractor: expediente.infractor.domicilio?.trim() || "[SIN DATO]",
    dominio_vehiculo: expediente.dominio?.trim() || "[SIN DATO]",
    nomenclatura_inmueble: expediente.catastro?.trim() || "[SIN DATO]",
    articulos_infringidos: formatArticulosResumen(expediente),
    valor_uec: `${formatARS(expediente.uecCongelada ?? VALOR_UEC_ARS)} ARS`,
  }
  return text.replace(/{{([a-z_]+)}}/g, (token, key: string) => values[key] ?? token)
}
