export type PersonaPadron = {
  dni: string
  nombre: string
  domicilio: string
  telefono?: string
  email?: string
}

export type VehiculoPadron = {
  dominio: string
  tipo: string
  marcaModelo: string
  titularDni?: string
  titularNombre?: string
}

export type InmueblePadron = {
  catastro: string
  direccion: string
  barrio?: string
  titularDni?: string
  titularNombre?: string
}

export type PadronesState = {
  personas: PersonaPadron[]
  vehiculos: VehiculoPadron[]
  inmuebles: InmueblePadron[]
}

export function normalizeKey(val: string) {
  return val.replace(/[\s.\-/]/g, "").toUpperCase()
}

export const PADRONES_INICIALES: PadronesState = {
  personas: [
    {
      dni: "28.456.789",
      nombre: "Juan Carlos Gómez",
      domicilio: "Av. San Martín 450, Villa del Prado",
      telefono: "351-4821900",
      email: "jcgomez@correo.com",
    },
    {
      dni: "31.204.518",
      nombre: "Laura Beatriz Fernández",
      domicilio: "Calle Los Álamos 128, Villa del Prado",
      telefono: "351-5902311",
      email: "laura.fernandez@correo.com",
    },
    {
      dni: "30-71234567-8",
      nombre: "Pereyra Comercial S.R.L.",
      domicilio: "Av. Libertad 2010, Villa del Prado",
      telefono: "3547-421000",
      email: "administracion@pereyra.com.ar",
    },
    {
      dni: "22.987.110",
      nombre: "Carlos Alberto Rodríguez",
      domicilio: "Mitre 340, Villa del Prado",
      telefono: "351-6120987",
    },
    {
      dni: "27.650.320",
      nombre: "Rosa Díaz",
      domicilio: "Calle Rosa Díaz, Mnz. 41 Lote 14, B° Villa del Prado",
      telefono: "3547-512233",
    },
  ],
  vehiculos: [
    {
      dominio: "AE 482 KT",
      tipo: "Automóvil",
      marcaModelo: "Volkswagen Gol Trend 1.6",
      titularDni: "28.456.789",
      titularNombre: "Juan Carlos Gómez",
    },
    {
      dominio: "AF 109 LM",
      tipo: "Pick-up",
      marcaModelo: "Toyota Hilux 4x4",
      titularDni: "31.204.518",
      titularNombre: "Laura Beatriz Fernández",
    },
    {
      dominio: "AD 774 QP",
      tipo: "Motocicleta",
      marcaModelo: "Honda Wave 110S",
      titularDni: "22.987.110",
      titularNombre: "Carlos Alberto Rodríguez",
    },
  ],
  inmuebles: [
    {
      catastro: "31060201165011000",
      direccion: "Calle Rosa Díaz, Mnz. 41 Lote 14",
      barrio: "Villa del Prado",
      titularDni: "27.650.320",
      titularNombre: "Rosa Díaz",
    },
    {
      catastro: "03-02-114-008",
      direccion: "Av. Libertad 2010",
      barrio: "Centro Comunal",
      titularDni: "30-71234567-8",
      titularNombre: "Pereyra Comercial S.R.L.",
    },
    {
      catastro: "04-01-088-019",
      direccion: "Calle Los Aromos s/n, Mnz. 12 Lote 5",
      barrio: "Lomas del Prado",
      titularDni: "28.456.789",
      titularNombre: "Juan Carlos Gómez",
    },
  ],
}

export function lookupPersona(padrones: PadronesState, dni: string): PersonaPadron | undefined {
  const key = normalizeKey(dni)
  if (key.length < 6) return undefined
  return padrones.personas.find((p) => normalizeKey(p.dni) === key)
}

export function lookupVehiculo(padrones: PadronesState, dominio: string): VehiculoPadron | undefined {
  const key = normalizeKey(dominio)
  if (key.length < 5) return undefined
  return padrones.vehiculos.find((v) => normalizeKey(v.dominio) === key)
}

export function lookupInmueble(padrones: PadronesState, catastro: string): InmueblePadron | undefined {
  const key = normalizeKey(catastro)
  if (key.length < 6) return undefined
  return padrones.inmuebles.find((i) => normalizeKey(i.catastro) === key)
}

export function upsertPersona(padrones: PadronesState, persona: PersonaPadron): PadronesState {
  const key = normalizeKey(persona.dni)
  if (!key || !persona.nombre.trim()) return padrones
  const idx = padrones.personas.findIndex((p) => normalizeKey(p.dni) === key)
  if (idx >= 0) {
    const next = [...padrones.personas]
    next[idx] = { ...next[idx], ...persona }
    return { ...padrones, personas: next }
  }
  return { ...padrones, personas: [...padrones.personas, persona] }
}

export function upsertVehiculo(padrones: PadronesState, vehiculo: VehiculoPadron): PadronesState {
  const key = normalizeKey(vehiculo.dominio)
  if (!key) return padrones
  const idx = padrones.vehiculos.findIndex((v) => normalizeKey(v.dominio) === key)
  if (idx >= 0) {
    const next = [...padrones.vehiculos]
    next[idx] = { ...next[idx], ...vehiculo }
    return { ...padrones, vehiculos: next }
  }
  return { ...padrones, vehiculos: [...padrones.vehiculos, vehiculo] }
}

export function upsertInmueble(padrones: PadronesState, inmueble: InmueblePadron): PadronesState {
  const key = normalizeKey(inmueble.catastro)
  if (!key) return padrones
  const idx = padrones.inmuebles.findIndex((i) => normalizeKey(i.catastro) === key)
  if (idx >= 0) {
    const next = [...padrones.inmuebles]
    next[idx] = { ...next[idx], ...inmueble }
    return { ...padrones, inmuebles: next }
  }
  return { ...padrones, inmuebles: [...padrones.inmuebles, inmueble] }
}
