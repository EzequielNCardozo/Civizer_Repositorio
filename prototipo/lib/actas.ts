import type { ArticuloCatalogo, OtroInvolucrado, PresuntoInfractor } from "./expedientes"

export const ESTADOS_ACTA = [
  "En Blanco",
  "Labrada / Registrada",
  "Iterada / Rectificada",
  "Caratulada",
  "Desestimada",
  "Anulada",
] as const
export type EstadoActa = (typeof ESTADOS_ACTA)[number]

export const CAUSALES_ANULACION_ACTA = ["Erróse", "Falta Reparable"] as const
export type CausalAnulacionActa = (typeof CAUSALES_ANULACION_ACTA)[number]

export const CAUSALES_DESESTIMACION_ART12 = [
  "Art. 12 inc. a — No se ajusta a requisitos formales",
  "Art. 12 inc. b — Los hechos no constituyen infracción",
  "Art. 12 inc. c — Imposible determinar responsable",
] as const
export type CausalDesestimacionActa = (typeof CAUSALES_DESESTIMACION_ART12)[number]

export const ENCABEZADO_TALONARIO_OFICIAL =
  "Comuna de Villa del Prado · Lucia Irusta n° 475 CP: 5101 · Justicia Administrativa de Faltas · Res. N° 10/26"

export type Inspector = {
  id: string
  legajo: string
  nombre: string
  area: string
}

export type Talonario = {
  id: string
  serie: string
  desde: number
  hasta: number
  inspectorId: string
}

export const INSPECTORES_DEMO: Inspector[] = [
  { id: "insp-1", legajo: "M.P. 4309", nombre: "Leonardo Acosta", area: "Bromatología" },
  { id: "insp-2", legajo: "LEG-204", nombre: "Pipo Pus", area: "Tránsito" },
  { id: "insp-3", legajo: "LEG-312", nombre: "María Gómez", area: "Obras Públicas" },
]

export const TALONARIOS_DEMO: Talonario[] = [
  { id: "tal-1", serie: "A", desde: 1, hasta: 50, inspectorId: "insp-1" },
  { id: "tal-2", serie: "A", desde: 51, hasta: 100, inspectorId: "insp-2" },
  { id: "tal-3", serie: "A", desde: 101, hasta: 150, inspectorId: "insp-3" },
]

export type MedidaPrecautoria = {
  id: string
  tipo: string
  bienAfectado: string
  motivo: string
}

export type AdjuntoActa = {
  id: string
  titulo: string
  categoria: string
  nombreArchivo: string
  src?: string
}

export type IteracionActa = {
  version: number
  fechaRegistro: string
  usuario: string
  motivoIteracion: string
  inspectorId: string
  fechaHecho: string
  horaHecho: string
  lugarHecho: string
  descripcionHecho: string
  notificacionActo: string
  actaFirmada: boolean
  receptorNombre: string
  receptorDocumento: string
  receptorCaracter: string
  infractor: PresuntoInfractor
  dominio: string
  catastro: string
  articulos: ArticuloCatalogo[]
  otrosInvolucrados: OtroInvolucrado[]
  medidasPrecautorias: MedidaPrecautoria[]
  adjuntos: AdjuntoActa[]
}

export type ActaConstatacion = {
  numero: string // 8 dígitos exactos: "00000020"
  talonarioId: string
  estado: EstadoActa
  congeladaDefinitiva: boolean
  expedienteNumero?: string
  causalAnulacion?: CausalAnulacionActa
  observacionAnulacion?: string
  causalDesestimacion?: CausalDesestimacionActa
  fundamentoDesestimacion?: string
  iteraciones: IteracionActa[]
}

export function getTalonarioById(talonarioId: string): Talonario | undefined {
  return TALONARIOS_DEMO.find((t) => t.id === talonarioId)
}

export function getInspectorById(inspectorId: string): Inspector | undefined {
  return INSPECTORES_DEMO.find((i) => i.id === inspectorId)
}

export function getIteracionVigente(acta: ActaConstatacion): IteracionActa | undefined {
  if (acta.iteraciones.length === 0) return undefined
  return acta.iteraciones[acta.iteraciones.length - 1]
}

export function puedeIterarActa(acta: ActaConstatacion): boolean {
  if (acta.congeladaDefinitiva) return false
  return acta.estado === "Labrada / Registrada" || acta.estado === "Iterada / Rectificada"
}

export function validarInspectorCoincideTalonario(talonarioId: string, inspectorId: string): boolean {
  const tal = getTalonarioById(talonarioId)
  if (!tal) return false
  return tal.inspectorId === inspectorId
}

export type ValidacionIteracionInput = {
  talonarioId: string
  inspectorId: string
  fechaHecho: string
  horaHecho: string
  lugarHecho: string
  descripcionHecho: string
  notificacionActo: string
  infractor: PresuntoInfractor
  dominio: string
  catastro: string
  articulos: ArticuloCatalogo[]
  otrosInvolucrados: OtroInvolucrado[]
  esIteracionPosterior?: boolean
  motivoIteracion?: string
  hoyIso?: string
}

export function validarDatosActa(input: ValidacionIteracionInput): string | null {
  if (!validarInspectorCoincideTalonario(input.talonarioId, input.inspectorId)) {
    const tal = getTalonarioById(input.talonarioId)
    const titular = tal ? getInspectorById(tal.inspectorId) : undefined
    return `Bloqueo estricto (RF-AC-04): el Inspector Actuante debe coincidir exactamente con el titular del talonario (${titular ? `${titular.nombre} · ${titular.legajo}` : "titular asignado"}).`
  }
  if (!input.fechaHecho) return "Ingresá la fecha del hecho."
  const hoy = input.hoyIso ?? new Date().toISOString().slice(0, 10)
  if (input.fechaHecho > hoy) return "La fecha del hecho no puede ser futura (RF-AC-06)."
  if (!input.horaHecho) return "Ingresá la hora del hecho."
  if (!input.lugarHecho.trim()) return "Ingresá el lugar de constatación."
  if (!input.descripcionHecho.trim()) return "Describí el hecho constatado."
  if (!input.notificacionActo.trim()) {
    return "El campo 'Notificación en el acto' es obligatorio en texto libre (RF-AC-05)."
  }
  const hasPersona = Boolean(input.infractor.nombre.trim() || input.infractor.dni.trim())
  const hasVehiculo = Boolean(input.dominio.trim())
  const hasInmueble = Boolean(input.catastro.trim())
  if (!hasPersona && !hasVehiculo && !hasInmueble) {
    return "Regla 1 de 3 (RF-AC-08): completá al menos Presunto Infractor, Vehículo o Inmueble."
  }
  if (input.articulos.length === 0) {
    return "Imputá al menos un (1) artículo vigente del Código de Convivencia (RF-AC-08)."
  }
  for (const otro of input.otrosInvolucrados) {
    if (!otro.nombre.trim() || !otro.rol.trim()) {
      return "Cada persona en 'Otros Involucrados' requiere nombre y rol en texto libre obligatorio (RF-AC-10)."
    }
  }
  if (input.esIteracionPosterior && !input.motivoIteracion?.trim()) {
    return "Toda nueva iteración pre-caratulación exige un motivo obligatorio (RF-AC-16)."
  }
  return null
}

export const ACTAS_INICIALES_V2: ActaConstatacion[] = [
  {
    numero: "00000003",
    talonarioId: "tal-1",
    estado: "Labrada / Registrada",
    congeladaDefinitiva: false,
    iteraciones: [
      {
        version: 1,
        fechaRegistro: "2026-05-17T12:10",
        usuario: "María Laura Pérez",
        motivoIteracion: "Carga inicial fiel al acta física (Iteración 1).",
        inspectorId: "insp-1",
        fechaHecho: "2026-05-17",
        horaHecho: "11:25",
        lugarHecho: "Calle Rosa Díaz, Mnz. 41 Lote 14, B° Villa del Prado",
        descripcionHecho:
          "El terreno presenta evidente descuido. Pastizales altos impiden hacer un control más minucioso del lote (malezas).",
        notificacionActo:
          "El terreno está deshabitado. Se deja la copia en la Comuna de Villa del Prado para que actúe de forma pertinente (terreno baldío sin cerco).",
        actaFirmada: false,
        receptorNombre: "",
        receptorDocumento: "",
        receptorCaracter: "",
        infractor: {
          nombre: "Rosa Díaz",
          dni: "27.650.320",
          domicilio: "Calle Rosa Díaz, Mnz. 41 Lote 14, B° Villa del Prado",
        },
        dominio: "",
        catastro: "31060201165011000",
        articulos: [
          {
            codigo: "Art. 106 C.C.C.",
            descripcion: "Falta de desmalezado en terreno baldío",
            minimoUEC: 25,
            maximoUEC: 180,
          },
        ],
        otrosInvolucrados: [],
        medidasPrecautorias: [],
        adjuntos: [
          {
            id: "adj-acta-3",
            titulo: "Escaneo Acta Física N° 00000003",
            categoria: "Acta Original",
            nombreArchivo: "2_ACTA_ejemplo.jpeg",
          },
        ],
      },
    ],
  },
  {
    numero: "00000020",
    talonarioId: "tal-1",
    estado: "En Blanco",
    congeladaDefinitiva: false,
    iteraciones: [],
  },
  {
    numero: "00000051",
    talonarioId: "tal-2",
    estado: "En Blanco",
    congeladaDefinitiva: false,
    iteraciones: [],
  },
  {
    numero: "00000101",
    talonarioId: "tal-3",
    estado: "En Blanco",
    congeladaDefinitiva: false,
    iteraciones: [],
  },
]
