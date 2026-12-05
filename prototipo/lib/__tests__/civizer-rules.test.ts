import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  ACTAS_INICIALES_V2,
  getIteracionVigente,
  puedeIterarActa,
  validarDatosActa,
  validarInspectorCoincideTalonario,
} from "../actas"
import {
  ESTADOS,
  EXPEDIENTES_INICIALES,
  VALOR_UEC_ARS,
  calcularArticulo,
  calcularLiquidacion,
  calcularPagoVoluntarioPersonalizado,
  clonarActuacion,
  getNextFreeFoja,
  getPagoVoluntarioEstado,
  hasFojaOverlap,
  type ArticuloExpediente,
  type Expediente,
} from "../expedientes"
import {
  PADRONES_INICIALES,
  lookupInmueble,
  lookupPersona,
  lookupVehiculo,
  upsertInmueble,
  upsertPersona,
  upsertVehiculo,
} from "../padrones"
import { renderPlantilla, validarVariablesPlantilla } from "../plantillas"

describe("Reglas de Negocio — Estados y Marcador Requiere Revisión", () => {
  it("mantiene exactamente 9 estados procesales base sin 'Pendiente de revisión'", () => {
    assert.equal(ESTADOS.length, 9)
    assert.ok(!(ESTADOS as readonly string[]).includes("Pendiente de revisión"))
  })

  it("el expediente 00008/2026 usa el marcador referencial requiereRevision sin alterar su estado procesal", () => {
    const exp = EXPEDIENTES_INICIALES.find((e) => e.numero === "00008/2026")
    assert.ok(exp)
    assert.equal(exp.estado, "Notificado")
    assert.equal(exp.requiereRevision, true)
  })
})

describe("Reglas de Negocio — Liquidación, Reincidencia, 0 UEC y Pago Voluntario Selectivo", () => {
  const artBase1: ArticuloExpediente = {
    id: "a1",
    codigo: "Art. 104 C.C.C.",
    descripcion: "Exceso de velocidad",
    minimoUEC: 50,
    maximoUEC: 350,
    uecFijadas: 100,
    porcentajeReincidencia: 0,
    motivoReincidencia: "",
    porcentajeDescuento: 0,
    motivoDescuento: "",
    estado: "Activo",
  }

  const artBase2: ArticuloExpediente = {
    id: "a2",
    codigo: "Art. 98 C.C.C.",
    descripcion: "Uso de teléfono al conducir",
    minimoUEC: 20,
    maximoUEC: 100,
    uecFijadas: 0, // 0 UEC permitido (Concurso Art. 37 / Eximido)
    porcentajeReincidencia: 0,
    motivoReincidencia: "",
    porcentajeDescuento: 0,
    motivoDescuento: "",
    estado: "Activo",
  }

  const artReincidente: ArticuloExpediente = {
    id: "a3",
    codigo: "Art. 102 C.C.C.",
    descripcion: "Cruce con semáforo en rojo",
    minimoUEC: 50,
    maximoUEC: 280,
    uecFijadas: 50,
    porcentajeReincidencia: 50,
    motivoReincidencia: "Segunda infracción",
    porcentajeDescuento: 10,
    motivoDescuento: "Atenuante",
    estado: "Activo",
  }

  it("permite 0 UEC en un artículo y calcula reincidencia + descuento por artículo sin afectar costos operativos", () => {
    const cZero = calcularArticulo(artBase2, 1000)
    assert.equal(cZero.uec, 0)
    assert.equal(cZero.importeFinalARS, 0)

    const cRec = calcularArticulo(artReincidente, 1000)
    // base 50*1000 = 50000; +50% = 75000; -10% = 67500
    assert.equal(cRec.baseARS, 50000)
    assert.equal(cRec.montoReincidenciaARS, 25000)
    assert.equal(cRec.subtotalConReincidenciaARS, 75000)
    assert.equal(cRec.montoDescuentoARS, 7500)
    assert.equal(cRec.importeFinalARS, 67500)

    const liq = calcularLiquidacion({
      uecCongelada: 1000,
      articulos: [artBase1, artBase2],
      costosOperativos: [
        { id: "c1", concepto: "Acarreo grúa", cantidad: 1, unidad: "servicio", costoUnitario: 35000, estado: "Activo" },
        { id: "c2", concepto: "Anulado", cantidad: 1, unidad: "u", costoUnitario: 99999, estado: "Baja" },
      ],
    })
    assert.equal(liq.totalUEC, 100)
    assert.equal(liq.subtotalMultasNetoARS, 100000)
    assert.equal(liq.subtotalCostosARS, 35000)
    assert.equal(liq.totalGeneralARS, 135000)
  })

  it("calcula Pago Voluntario selectivo por artículo (-30%, 100%, 0 UEC Concurso Art. 37) y suma Costos Operativos al 100% (Art. 50)", () => {
    const res = calcularPagoVoluntarioPersonalizado(
      {
        uecCongelada: 1000,
        articulos: [artBase1, artBase2],
        costosOperativos: [
          { id: "c1", concepto: "Notificación postal", cantidad: 1, unidad: "envío", costoUnitario: 8500, estado: "Activo" },
        ],
      },
      {
        a1: "descuento30", // 50 * 1000 * 0.7 = 35000
        a2: "ceroUEC", // 0 (Concurso ideal Art. 37)
      },
      true,
    )
    assert.equal(res.subtotalMultasARS, 35000)
    assert.equal(res.subtotalCostosARS, 8500)
    assert.equal(res.totalARS, 43500)
    assert.equal(res.items[0].modoAplicado, "descuento30")
    assert.equal(res.items[1].modoAplicado, "ceroUEC")
  })

  it("bloquea el -30% en Pago Voluntario si un artículo tiene reincidencia > 0% (Art. 50) aunque se solicite descuento30", () => {
    const res = calcularPagoVoluntarioPersonalizado(
      {
        uecCongelada: 1000,
        articulos: [artReincidente],
        costosOperativos: [],
      },
      { a3: "descuento30" },
      true,
    )
    assert.equal(res.items[0].excluidoPorReincidencia, true)
    assert.equal(res.items[0].modoAplicado, "sinDescuento")
    assert.equal(res.items[0].importeARS, 75000) // 50*1000*(1+0.5)
  })

  it("reporta estado 'bloqueado-reincidencia' cuando todos los artículos activos tienen reincidencia > 0%", () => {
    const exp: Expediente = {
      ...EXPEDIENTES_INICIALES[0],
      estado: "Notificado",
      descargoActivo: false,
      pagoVoluntarioPagado: false,
      notificacionFecha: "2026-05-10",
      articulos: [artReincidente],
    }
    const pv = getPagoVoluntarioEstado(exp, "2026-05-12")
    assert.equal(pv.estado, "bloqueado-reincidencia")
  })
})

describe("Reglas de Negocio — Foliado, Plantillas y Padrones Silenciosos", () => {
  it("detecta solapamiento de fojas, excluye la entrada en edición y reutiliza fojas tras Baja Lógica", () => {
    const exp: Expediente = {
      ...EXPEDIENTES_INICIALES[0],
      fojasBase: 1,
      actuaciones: [
        {
          n: 2,
          titulo: "Entrada activa",
          tipo: "Providencia",
          categoriaHistorial: "entrada",
          usuario: "Admin",
          fecha: "2026-05-11T10:00",
          descripcion: "ok",
          fojaDesde: 2,
          fojaHasta: 4,
        },
        {
          n: 3,
          titulo: "Entrada dada de baja",
          tipo: "Providencia",
          categoriaHistorial: "entrada",
          usuario: "Admin",
          fecha: "2026-05-11T11:00",
          descripcion: "baja",
          fojaDesde: 5,
          fojaHasta: 6,
          baja: true,
        },
      ],
    }
    assert.equal(hasFojaOverlap(exp, 3, 5), true)
    assert.equal(hasFojaOverlap(exp, 3, 5, 2), false) // excluyendo entrada #2 en edición
    assert.equal(hasFojaOverlap(exp, 5, 6), false) // fojas liberadas por baja lógica
    assert.equal(getNextFreeFoja(exp), 5)
  })

  it("valida variables no autorizadas y resuelve [SIN DATO] + {{area_expediente}} en plantillas", () => {
    assert.deepEqual(validarVariablesPlantilla("Hola {{numero_expediente}} y {{area_expediente}}"), [])
    assert.deepEqual(validarVariablesPlantilla("Mal {{variable_trucha}} y {{otra_mala}}"), [
      "{{variable_trucha}}",
      "{{otra_mala}}",
    ])

    const expSinBien: Expediente = {
      ...EXPEDIENTES_INICIALES[0],
      dominio: undefined,
      catastro: undefined,
      area: "Secretaría",
      estado: "Notificado",
      uecCongelada: VALOR_UEC_ARS,
    }
    const rendered = renderPlantilla(
      "Area={{area_expediente}} Estado={{estado_expediente}} Dom={{dominio_vehiculo}}",
      expSinBien,
      "2026-05-20",
    )
    assert.equal(rendered, "Area=Secretaría Estado=Notificado Dom=[SIN DATO]")
  })

  it("consulta y actualiza padrones internos silenciosos normalizando puntuación", () => {
    const p = lookupPersona(PADRONES_INICIALES, "28456789")
    assert.equal(p?.nombre, "Juan Carlos Gómez")
    const v = lookupVehiculo(PADRONES_INICIALES, "ae482kt")
    assert.equal(v?.marcaModelo, "Volkswagen Gol Trend 1.6")
    const inm = lookupInmueble(PADRONES_INICIALES, "31060201165011000")
    assert.equal(inm?.titularNombre, "Rosa Díaz")

    const next1 = upsertPersona(PADRONES_INICIALES, {
      dni: "40.111.222",
      nombre: "Nueva Persona",
      domicilio: "Calle Falsa 123",
    })
    assert.equal(lookupPersona(next1, "40111222")?.nombre, "Nueva Persona")

    const next2 = upsertVehiculo(next1, { dominio: "AG 999 ZZ", tipo: "Auto", marcaModelo: "Fiat Cronos" })
    assert.equal(lookupVehiculo(next2, "ag999zz")?.marcaModelo, "Fiat Cronos")

    const next3 = upsertInmueble(next2, { catastro: "99-88-77-66", direccion: "Av. Nueva 100" })
    assert.equal(lookupInmueble(next3, "99887766")?.direccion, "Av. Nueva 100")
  })
})

describe("Reglas de Negocio — Módulo Actas de Constatación V2", () => {
  it("aplica bloqueo estricto cuando el Inspector Actuante no coincide con el titular del talonario (RF-AC-04)", () => {
    assert.equal(validarInspectorCoincideTalonario("tal-1", "insp-1"), true)
    assert.equal(validarInspectorCoincideTalonario("tal-1", "insp-2"), false)

    const actaBase = ACTAS_INICIALES_V2[0]
    const vig = getIteracionVigente(actaBase)!
    const err = validarDatosActa({
      talonarioId: "tal-1",
      inspectorId: "insp-2", // distinto al titular insp-1
      fechaHecho: vig.fechaHecho,
      horaHecho: vig.horaHecho,
      lugarHecho: vig.lugarHecho,
      descripcionHecho: vig.descripcionHecho,
      notificacionActo: vig.notificacionActo,
      infractor: vig.infractor,
      dominio: vig.dominio,
      catastro: vig.catastro,
      articulos: vig.articulos,
      otrosInvolucrados: vig.otrosInvolucrados,
      hoyIso: "2026-05-20",
    })
    assert.ok(err && err.includes("RF-AC-04"))
  })

  it("exige fecha no futura, notificación en el acto, Regla 1 de 3 y motivo en iteraciones posteriores", () => {
    const vig = getIteracionVigente(ACTAS_INICIALES_V2[0])!
    const baseValid = {
      talonarioId: "tal-1",
      inspectorId: "insp-1",
      fechaHecho: "2026-05-17",
      horaHecho: "11:25",
      lugarHecho: vig.lugarHecho,
      descripcionHecho: vig.descripcionHecho,
      notificacionActo: vig.notificacionActo,
      infractor: vig.infractor,
      dominio: "",
      catastro: vig.catastro,
      articulos: vig.articulos,
      otrosInvolucrados: [],
      hoyIso: "2026-05-20",
    }
    assert.equal(validarDatosActa(baseValid), null)

    assert.ok(validarDatosActa({ ...baseValid, fechaHecho: "2026-05-25" })?.includes("futura"))
    assert.ok(validarDatosActa({ ...baseValid, notificacionActo: "   " })?.includes("Notificación en el acto"))
    assert.ok(
      validarDatosActa({
        ...baseValid,
        infractor: { nombre: "", dni: "", domicilio: "" },
        dominio: "",
        catastro: "",
      })?.includes("Regla 1 de 3"),
    )
    assert.ok(
      validarDatosActa({
        ...baseValid,
        esIteracionPosterior: true,
        motivoIteracion: "",
      })?.includes("RF-AC-16"),
    )
  })

  it("permite iterar en Labrada/Iterada y congela definitivamente al Caratular", () => {
    const labrada = ACTAS_INICIALES_V2[0]
    assert.equal(puedeIterarActa(labrada), true)
    assert.equal(puedeIterarActa({ ...labrada, estado: "Caratulada", congeladaDefinitiva: true }), false)
    assert.equal(puedeIterarActa({ ...labrada, estado: "En Blanco" }), false)
  })
})

describe("Auditoría de Entradas Documentales y Usuarios Reales (Sin Roles)", () => {
  it("clonarActuacion genera una snapshot profunda inmutable de la entrada anterior y sus adjuntos", () => {
    const original = EXPEDIENTES_INICIALES[0].actuaciones.find((a) => a.adjuntos && a.adjuntos.length > 0)!
    const snap = clonarActuacion(original)
    assert.notEqual(snap, original)
    assert.notEqual(snap.adjuntos, original.adjuntos)
    assert.equal(snap.titulo, original.titulo)
    // Mutar copia no afecta original y viceversa
    snap.adjuntos![0].descripcion = "Editada"
    assert.notEqual(original.adjuntos![0].descripcion, "Editada")
  })

  it("todos los registros y auditorías iniciales indican nombre de usuario real y no un rol/área", () => {
    const rolesProhibidos = new Set([
      "Secretaría",
      "Secretaria del Juzgado",
      "Juez de Faltas",
      "Mesa de Entrada",
      "Oficial Notificador",
      "Inspectoría",
      "Sistema Civizer",
      "Administrador",
    ])
    for (const exp of EXPEDIENTES_INICIALES) {
      for (const act of exp.actuaciones) {
        assert.equal(rolesProhibidos.has(act.usuario), false, `Actuación #${act.n} de ${exp.numero} usa rol "${act.usuario}"`)
      }
      for (const v of exp.versiones) {
        assert.equal(rolesProhibidos.has(v.usuario), false, `Versión #${v.version} de ${exp.numero} usa rol "${v.usuario}"`)
      }
    }
    for (const acta of ACTAS_INICIALES_V2) {
      for (const it of acta.iteraciones) {
        assert.equal(rolesProhibidos.has(it.usuario), false, `Acta ${acta.numero} iter #${it.version} usa rol "${it.usuario}"`)
      }
    }
  })
})
