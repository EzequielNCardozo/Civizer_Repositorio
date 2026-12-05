"use client"

import { useMemo, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react"
import {
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  Eye,
  FilePlus2,
  FolderPlus,
  History,
  Lock,
  Paperclip,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  CAUSALES_ANULACION_ACTA,
  CAUSALES_DESESTIMACION_ART12,
  ENCABEZADO_TALONARIO_OFICIAL,
  ESTADOS_ACTA,
  INSPECTORES_DEMO,
  getInspectorById,
  getIteracionVigente,
  getTalonarioById,
  puedeIterarActa,
  validarDatosActa,
  validarInspectorCoincideTalonario,
  type ActaConstatacion,
  type AdjuntoActa,
  type CausalAnulacionActa,
  type CausalDesestimacionActa,
  type EstadoActa,
  type IteracionActa,
  type MedidaPrecautoria,
} from "@/lib/actas"
import {
  CATALOGO_ARTICULOS,
  USUARIO_ACTUAL,
  VALOR_UEC_ARS,
  crearSnapshotExpediente,
  formatFecha,
  nowIso,
  type ArticuloCatalogo,
  type Expediente,
  type OtroInvolucrado,
  type PresuntoInfractor,
} from "@/lib/expedientes"
import {
  lookupInmueble,
  lookupPersona,
  lookupVehiculo,
  upsertInmueble,
  upsertPersona,
  upsertVehiculo,
  type PadronesState,
} from "@/lib/padrones"
import { cn } from "@/lib/utils"
import { PageHeader } from "./page-header"

const ACTA_ESTADO_STYLE: Record<EstadoActa, string> = {
  "En Blanco": "border-zinc-700 bg-zinc-900 text-zinc-300",
  "Labrada / Registrada": "border-sky-500/30 bg-sky-500/10 text-sky-200",
  "Iterada / Rectificada": "border-indigo-500/30 bg-indigo-500/10 text-indigo-200",
  Caratulada: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
  Desestimada: "border-amber-500/30 bg-amber-500/10 text-amber-200",
  Anulada: "border-red-500/30 bg-red-500/10 text-red-200",
}

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor} className="text-xs text-zinc-300">
        {label}
      </Label>
      {children}
    </div>
  )
}

function iteracionFingerprint(it: Omit<IteracionActa, "version" | "fechaRegistro" | "usuario" | "motivoIteracion">) {
  return JSON.stringify(it)
}

export function ActasModuleV2({
  actas,
  onChangeActas,
  expedientes,
  padrones,
  onUpdatePadrones,
  onOpenExpediente,
  onCreateExpediente,
}: {
  actas: ActaConstatacion[]
  onChangeActas: Dispatch<SetStateAction<ActaConstatacion[]>>
  expedientes: Expediente[]
  padrones: PadronesState
  onUpdatePadrones: Dispatch<SetStateAction<PadronesState>>
  onOpenExpediente: (numero: string) => void
  onCreateExpediente: (expediente: Expediente) => void
}) {
  const [query, setQuery] = useState("")
  const [estadoFiltro, setEstadoFiltro] = useState<"Todas" | EstadoActa>("Todas")
  const [detailNumero, setDetailNumero] = useState<string | null>(null)
  const [detailTab, setDetailTab] = useState("datos")

  // Modal Carga (Iteración 1) o Nueva Iteración Pre-Caratulación (Iteración N+1)
  const [formMode, setFormMode] = useState<"cargar" | "iterar" | null>(null)
  const [formActaNumero, setFormActaNumero] = useState<string | null>(null)
  const [inspectorId, setInspectorId] = useState(INSPECTORES_DEMO[0].id)
  const [fechaHecho, setFechaHecho] = useState(new Date().toISOString().slice(0, 10))
  const [horaHecho, setHoraHecho] = useState("10:00")
  const [lugarHecho, setLugarHecho] = useState("")
  const [descripcionHecho, setDescripcionHecho] = useState("")
  const [notificacionActo, setNotificacionActo] = useState("")
  const [actaFirmada, setActaFirmada] = useState(false)
  const [receptorNombre, setReceptorNombre] = useState("")
  const [receptorDocumento, setReceptorDocumento] = useState("")
  const [receptorCaracter, setReceptorCaracter] = useState("")
  const [infractor, setInfractor] = useState<PresuntoInfractor>({
    nombre: "",
    dni: "",
    domicilio: "",
    telefono: "",
    email: "",
  })
  const [dominio, setDominio] = useState("")
  const [catastro, setCatastro] = useState("")
  const [articulos, setArticulos] = useState<ArticuloCatalogo[]>([])
  const [selectedArtCodigo, setSelectedArtCodigo] = useState<string>(CATALOGO_ARTICULOS[0].codigo)
  const [otros, setOtros] = useState<OtroInvolucrado[]>([])
  const [otroNombre, setOtroNombre] = useState("")
  const [otroDoc, setOtroDoc] = useState("")
  const [otroDom, setOtroDom] = useState("")
  const [otroRol, setOtroRol] = useState("")
  const [medidas, setMedidas] = useState<MedidaPrecautoria[]>([])
  const [medTipo, setMedTipo] = useState("Secuestro preventivo")
  const [medBien, setMedBien] = useState("")
  const [medMotivo, setMedMotivo] = useState("")
  const [adjuntos, setAdjuntos] = useState<AdjuntoActa[]>([])
  const [adjTitulo, setAdjTitulo] = useState("")
  const [adjCategoria, setAdjCategoria] = useState("Evidencia Fotográfica")
  const [motivoIteracion, setMotivoIteracion] = useState("")
  const [actualizarPadron, setActualizarPadron] = useState(false)
  const [padronAutoMsg, setPadronAutoMsg] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement | null>(null)

  // Modal Anulación directa desde En Blanco
  const [anularActa, setAnularActa] = useState<ActaConstatacion | null>(null)
  const [causalAnulacion, setCausalAnulacion] = useState<CausalAnulacionActa>("Erróse")
  const [obsAnulacion, setObsAnulacion] = useState("")

  // Modal Desestimación Art. 12
  const [desestimarActa, setDesestimarActa] = useState<ActaConstatacion | null>(null)
  const [causalDesest, setCausalDesest] = useState<CausalDesestimacionActa>(CAUSALES_DESESTIMACION_ART12[0])
  const [fundamentoDesest, setFundamentoDesest] = useState("")

  // Modal Caratulación directa
  const [caratularActa, setCaratularActa] = useState<ActaConstatacion | null>(null)

  const filteredActas = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("es-AR")
    return actas.filter((a) => {
      if (estadoFiltro !== "Todas" && a.estado !== estadoFiltro) return false
      if (!q) return true
      const vig = getIteracionVigente(a)
      const tal = getTalonarioById(a.talonarioId)
      const titular = tal ? getInspectorById(tal.inspectorId) : undefined
      const hay = [
        a.numero,
        a.estado,
        a.expedienteNumero ?? "",
        titular?.nombre ?? "",
        titular?.legajo ?? "",
        vig?.infractor.nombre ?? "",
        vig?.infractor.dni ?? "",
        vig?.dominio ?? "",
        vig?.catastro ?? "",
        vig?.lugarHecho ?? "",
      ]
        .join(" ")
        .toLocaleLowerCase("es-AR")
      return hay.includes(q)
    })
  }, [actas, estadoFiltro, query])

  const detailActa = detailNumero ? actas.find((a) => a.numero === detailNumero) : undefined
  const detailVigente = detailActa ? getIteracionVigente(detailActa) : undefined
  const formActa = formActaNumero ? actas.find((a) => a.numero === formActaNumero) : undefined
  const formTalonario = formActa ? getTalonarioById(formActa.talonarioId) : undefined
  const formTitular = formTalonario ? getInspectorById(formTalonario.inspectorId) : undefined

  const personaPadronMatch = lookupPersona(padrones, infractor.dni)
  const vehiculoPadronMatch = lookupVehiculo(padrones, dominio)
  const inmueblePadronMatch = lookupInmueble(padrones, catastro)

  const personaDiffersFromPadron = Boolean(
    personaPadronMatch &&
      (personaPadronMatch.nombre !== infractor.nombre.trim() ||
        personaPadronMatch.domicilio !== infractor.domicilio.trim()),
  )

  const openLoadBlank = (acta: ActaConstatacion) => {
    const tal = getTalonarioById(acta.talonarioId)
    setFormActaNumero(acta.numero)
    setFormMode("cargar")
    setInspectorId(tal?.inspectorId ?? INSPECTORES_DEMO[0].id)
    setFechaHecho(new Date().toISOString().slice(0, 10))
    setHoraHecho("10:00")
    setLugarHecho("")
    setDescripcionHecho("")
    setNotificacionActo("")
    setActaFirmada(false)
    setReceptorNombre("")
    setReceptorDocumento("")
    setReceptorCaracter("")
    setInfractor({ nombre: "", dni: "", domicilio: "", telefono: "", email: "" })
    setDominio("")
    setCatastro("")
    setArticulos([])
    setOtros([])
    setMedidas([])
    setAdjuntos([])
    setMotivoIteracion("")
    setActualizarPadron(false)
    setPadronAutoMsg(null)
  }

  const openNewIteration = (acta: ActaConstatacion) => {
    const vig = getIteracionVigente(acta)
    if (!vig || !puedeIterarActa(acta)) return
    setFormActaNumero(acta.numero)
    setFormMode("iterar")
    setInspectorId(vig.inspectorId)
    setFechaHecho(vig.fechaHecho)
    setHoraHecho(vig.horaHecho)
    setLugarHecho(vig.lugarHecho)
    setDescripcionHecho(vig.descripcionHecho)
    setNotificacionActo(vig.notificacionActo)
    setActaFirmada(vig.actaFirmada)
    setReceptorNombre(vig.receptorNombre)
    setReceptorDocumento(vig.receptorDocumento)
    setReceptorCaracter(vig.receptorCaracter)
    setInfractor({ ...vig.infractor })
    setDominio(vig.dominio)
    setCatastro(vig.catastro)
    setArticulos(vig.articulos.map((a) => ({ ...a })))
    setOtros(vig.otrosInvolucrados.map((o) => ({ ...o })))
    setMedidas(vig.medidasPrecautorias.map((m) => ({ ...m })))
    setAdjuntos(vig.adjuntos.map((a) => ({ ...a })))
    setMotivoIteracion("")
    setActualizarPadron(false)
    setPadronAutoMsg(null)
  }

  const handleDniChange = (val: string) => {
    const match = lookupPersona(padrones, val)
    if (match) {
      setInfractor({
        dni: val,
        nombre: match.nombre,
        domicilio: match.domicilio,
        telefono: match.telefono ?? "",
        email: match.email ?? "",
      })
      setPadronAutoMsg(`Autocompletado desde padrón interno: ${match.nombre}`)
    } else {
      setInfractor((prev) => ({ ...prev, dni: val }))
      setPadronAutoMsg(null)
    }
  }

  const addArticulo = () => {
    const found = CATALOGO_ARTICULOS.find((c) => c.codigo === selectedArtCodigo)
    if (!found) return
    if (articulos.some((a) => a.codigo === found.codigo)) {
      toast.info("El artículo ya está agregado al acta")
      return
    }
    setArticulos((prev) => [...prev, found])
  }

  const addOtro = () => {
    if (!otroNombre.trim() || !otroRol.trim()) {
      toast.error("Ingresá nombre y rol en texto libre obligatorio")
      return
    }
    setOtros((prev) => [
      ...prev,
      {
        id: `otro-${Date.now()}`,
        nombre: otroNombre.trim(),
        documento: otroDoc.trim() || "No informado",
        domicilio: otroDom.trim() || "No informado",
        rol: otroRol.trim(),
      },
    ])
    setOtroNombre("")
    setOtroDoc("")
    setOtroDom("")
    setOtroRol("")
  }

  const addMedida = () => {
    if (!medTipo.trim() || !medBien.trim() || !medMotivo.trim()) return
    setMedidas((prev) => [
      ...prev,
      {
        id: `med-${Date.now()}`,
        tipo: medTipo.trim(),
        bienAfectado: medBien.trim(),
        motivo: medMotivo.trim(),
      },
    ])
    setMedBien("")
    setMedMotivo("")
  }

  const handleAttachActaFile = (files: FileList | null) => {
    if (!files || files.length === 0) return
    Array.from(files).forEach((f) => {
      const reader = new FileReader()
      reader.onload = () => {
        setAdjuntos((prev) => [
          ...prev,
          {
            id: `adj-a-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            titulo: adjTitulo.trim() || f.name,
            categoria: adjCategoria,
            nombreArchivo: f.name,
            src: typeof reader.result === "string" ? reader.result : undefined,
          },
        ])
        setAdjTitulo("")
      }
      reader.readAsDataURL(f)
    })
    if (fileRef.current) fileRef.current.value = ""
  }

  const validationError = formActa
    ? validarDatosActa({
        talonarioId: formActa.talonarioId,
        inspectorId,
        fechaHecho,
        horaHecho,
        lugarHecho,
        descripcionHecho,
        notificacionActo,
        infractor,
        dominio,
        catastro,
        articulos,
        otrosInvolucrados: otros,
        esIteracionPosterior: formMode === "iterar",
        motivoIteracion,
      })
    : null

  const inspectorMismatch = formActa ? !validarInspectorCoincideTalonario(formActa.talonarioId, inspectorId) : false

  const submitForm = () => {
    if (!formActa || !formMode || validationError) return

    const draftPayload: Omit<IteracionActa, "version" | "fechaRegistro" | "usuario" | "motivoIteracion"> = {
      inspectorId,
      fechaHecho,
      horaHecho,
      lugarHecho: lugarHecho.trim(),
      descripcionHecho: descripcionHecho.trim(),
      notificacionActo: notificacionActo.trim(),
      actaFirmada,
      receptorNombre: receptorNombre.trim(),
      receptorDocumento: receptorDocumento.trim(),
      receptorCaracter: receptorCaracter.trim(),
      infractor: {
        nombre: infractor.nombre.trim(),
        dni: infractor.dni.trim(),
        domicilio: infractor.domicilio.trim(),
        ...(infractor.telefono?.trim() ? { telefono: infractor.telefono.trim() } : {}),
        ...(infractor.email?.trim() ? { email: infractor.email.trim() } : {}),
      },
      dominio: dominio.trim().toUpperCase(),
      catastro: catastro.trim(),
      articulos,
      otrosInvolucrados: otros,
      medidasPrecautorias: medidas,
      adjuntos,
    }

    if (formMode === "iterar") {
      const vig = getIteracionVigente(formActa)
      if (vig) {
        const prevPayload: Omit<IteracionActa, "version" | "fechaRegistro" | "usuario" | "motivoIteracion"> = {
          inspectorId: vig.inspectorId,
          fechaHecho: vig.fechaHecho,
          horaHecho: vig.horaHecho,
          lugarHecho: vig.lugarHecho,
          descripcionHecho: vig.descripcionHecho,
          notificacionActo: vig.notificacionActo,
          actaFirmada: vig.actaFirmada,
          receptorNombre: vig.receptorNombre,
          receptorDocumento: vig.receptorDocumento,
          receptorCaracter: vig.receptorCaracter,
          infractor: vig.infractor,
          dominio: vig.dominio,
          catastro: vig.catastro,
          articulos: vig.articulos,
          otrosInvolucrados: vig.otrosInvolucrados,
          medidasPrecautorias: vig.medidasPrecautorias,
          adjuntos: vig.adjuntos,
        }
        if (iteracionFingerprint(prevPayload) === iteracionFingerprint(draftPayload)) {
          toast.error("Modificá al menos un dato real del acta para generar una nueva iteración (RF-AC-16).")
          return
        }
      }
    }

    const nextVersion = formActa.iteraciones.length + 1
    const nuevaIteracion: IteracionActa = {
      ...draftPayload,
      version: nextVersion,
      fechaRegistro: nowIso(),
      usuario: USUARIO_ACTUAL,
      motivoIteracion:
        formMode === "cargar" ? "Carga inicial fiel al acta física (Iteración 1)." : motivoIteracion.trim(),
    }

    // Actualización silenciosa de padrones solo si no existía o si el usuario tildó explícitamente actualizar
    if (draftPayload.infractor.dni && draftPayload.infractor.nombre) {
      if (!personaPadronMatch || actualizarPadron) {
        onUpdatePadrones((prev) => upsertPersona(prev, draftPayload.infractor))
      }
    }
    if (draftPayload.dominio && !vehiculoPadronMatch) {
      onUpdatePadrones((prev) =>
        upsertVehiculo(prev, {
          dominio: draftPayload.dominio,
          tipo: "Vehículo registrado en acta",
          marcaModelo: "Sin especificar",
          titularDni: draftPayload.infractor.dni || undefined,
          titularNombre: draftPayload.infractor.nombre || undefined,
        }),
      )
    }
    if (draftPayload.catastro && !inmueblePadronMatch) {
      onUpdatePadrones((prev) =>
        upsertInmueble(prev, {
          catastro: draftPayload.catastro,
          direccion: draftPayload.lugarHecho,
          titularDni: draftPayload.infractor.dni || undefined,
          titularNombre: draftPayload.infractor.nombre || undefined,
        }),
      )
    }

    onChangeActas((prev) => {
      const updated = prev.map((a) =>
        a.numero === formActa.numero
          ? {
              ...a,
              estado: (formMode === "cargar" ? "Labrada / Registrada" : "Iterada / Rectificada") as EstadoActa,
              iteraciones: [...a.iteraciones, nuevaIteracion],
            }
          : a,
      )
      // Si el talonario se quedó sin actas En Blanco, agrega la siguiente correlativa dentro de su rango
      const tal = getTalonarioById(formActa.talonarioId)
      if (tal && !updated.some((a) => a.talonarioId === tal.id && a.estado === "En Blanco")) {
        const maxNum = Math.max(
          tal.desde - 1,
          ...updated.filter((a) => a.talonarioId === tal.id).map((a) => Number(a.numero) || 0),
        )
        if (maxNum + 1 <= tal.hasta) {
          updated.push({
            numero: String(maxNum + 1).padStart(8, "0"),
            talonarioId: tal.id,
            estado: "En Blanco",
            congeladaDefinitiva: false,
            iteraciones: [],
          })
        }
      }
      return updated
    })

    toast.success(
      formMode === "cargar"
        ? `Acta ${formActa.numero} registrada (Iteración 1)`
        : `Iteración #${nextVersion} guardada en Acta ${formActa.numero}`,
    )
    setFormMode(null)
    setDetailNumero(formActa.numero)
    setDetailTab("datos")
  }

  const confirmAnulacion = () => {
    if (!anularActa || !obsAnulacion.trim()) return
    onChangeActas((prev) =>
      prev.map((a) =>
        a.numero === anularActa.numero
          ? {
              ...a,
              estado: "Anulada",
              congeladaDefinitiva: true,
              causalAnulacion,
              observacionAnulacion: obsAnulacion.trim(),
            }
          : a,
      ),
    )
    toast.success(`Formulario ${anularActa.numero} anulado (${causalAnulacion})`)
    setAnularActa(null)
    setObsAnulacion("")
  }

  const confirmDesestimacion = () => {
    if (!desestimarActa || !fundamentoDesest.trim()) return
    onChangeActas((prev) =>
      prev.map((a) =>
        a.numero === desestimarActa.numero
          ? {
              ...a,
              estado: "Desestimada",
              congeladaDefinitiva: true,
              causalDesestimacion: causalDesest,
              fundamentoDesestimacion: fundamentoDesest.trim(),
            }
          : a,
      ),
    )
    toast.success(`Acta ${desestimarActa.numero} desestimada conforme Art. 12`)
    setDesestimarActa(null)
    setFundamentoDesest("")
  }

  const confirmCaratulacion = () => {
    if (!caratularActa) return
    const vig = getIteracionVigente(caratularActa)
    if (!vig) return

    const latest = Math.max(0, ...expedientes.map((item) => Number(item.numero.slice(0, 5)) || 0)) + 1
    const expNumero = `${String(latest).padStart(5, "0")}/2026`
    const nombreInfractor =
      vig.infractor.nombre ||
      (vig.dominio ? `Titular del vehículo ${vig.dominio}` : `Titular del inmueble ${vig.catastro}`)
    const primaryArt = vig.articulos[0]
    const inspector = getInspectorById(vig.inspectorId)

    const baseExp: Omit<Expediente, "versiones"> = {
      numero: expNumero,
      caratula: `COMUNA DE VILLA DEL PRADO C/ ${nombreInfractor.toLocaleUpperCase("es-AR")} S/ INFRACCIÓN ${primaryArt.codigo}`,
      infractor: {
        nombre: nombreInfractor,
        dni: vig.infractor.dni || "No informado",
        domicilio: vig.infractor.domicilio || vig.lugarHecho,
        ...(vig.infractor.telefono ? { telefono: vig.infractor.telefono } : {}),
        ...(vig.infractor.email ? { email: vig.infractor.email } : {}),
      },
      ...(vig.dominio ? { dominio: vig.dominio } : {}),
      ...(vig.catastro ? { catastro: vig.catastro } : {}),
      fechaCarga: vig.fechaHecho,
      area: "Mesa de Entrada",
      foja: 1,
      fojasBase: 1,
      estado: "Caratulado",
      acta: `A-${caratularActa.numero}`,
      uecCongelada: VALOR_UEC_ARS,
      articulos: vig.articulos.map((art, idx) => ({
        id: `art-${Date.now()}-${idx}`,
        codigo: art.codigo,
        descripcion: art.descripcion,
        minimoUEC: art.minimoUEC,
        maximoUEC: art.maximoUEC,
        uecFijadas: art.minimoUEC,
        porcentajeReincidencia: 0,
        motivoReincidencia: "",
        porcentajeDescuento: 0,
        motivoDescuento: "",
        estado: "Activo",
      })),
      otrosInvolucrados: vig.otrosInvolucrados,
      costosOperativos: [],
      sancionesNoMonetarias: [],
      actuaciones: [
        {
          n: 1,
          titulo: "Caratulación desde Acta de Constatación",
          tipo: "Caratulación",
          categoriaHistorial: "modificacion",
          esCaratulacionInicial: true,
          usuario: USUARIO_ACTUAL,
          fecha: nowIso(),
          descripcion: [
            `Acta N° ${caratularActa.numero} (Iteración vigente #${vig.version} congelada definitivamente).`,
            `Inspector: ${inspector ? `${inspector.nombre} (${inspector.legajo})` : vig.inspectorId}`,
            `Fecha/Hora hecho: ${formatFecha(vig.fechaHecho)} ${vig.horaHecho} hs · Lugar: ${vig.lugarHecho}`,
            `Hecho: ${vig.descripcionHecho}`,
            `Notificación en el acto: ${vig.notificacionActo}`,
            `Firma: ${vig.actaFirmada ? `Sí${vig.receptorNombre ? ` (${vig.receptorNombre})` : ""}` : "No firmada"}`,
          ].join("\n"),
          fojaDesde: 1,
          fojaHasta: 1,
        },
      ],
    }

    const newExpediente: Expediente = {
      ...baseExp,
      versiones: [
        {
          version: 1,
          tipoCambio: "Apertura",
          fecha: nowIso(),
          usuario: USUARIO_ACTUAL,
          razon: `Caratulación directa desde Acta N° ${caratularActa.numero} (Iteración #${vig.version}).`,
          resumenCambios: "Apertura del expediente en Mesa de Entrada. El Acta queda congelada definitivamente.",
          snapshot: crearSnapshotExpediente(baseExp),
        },
      ],
    }

    onChangeActas((prev) =>
      prev.map((a) =>
        a.numero === caratularActa.numero
          ? {
              ...a,
              estado: "Caratulada",
              congeladaDefinitiva: true,
              expedienteNumero: expNumero,
            }
          : a,
      ),
    )

    setCaratularActa(null)
    setDetailNumero(null)
    toast.success(`Expediente ${expNumero} caratulado en Mesa de Entrada. Acta ${caratularActa.numero} congelada.`)
    onCreateExpediente(newExpediente)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        breadcrumb={["Tribunal de faltas", "Actas de Constatación"]}
        title="Actas de Constatación"
        subtitle="Gestión de talonarios por inspector, captura fiel al papel, iteraciones pre-caratulación y pase directo a Mesa de Entrada."
        action={
          <Button
            className="bg-blue-600 text-white hover:bg-blue-700"
            onClick={() => {
              const firstBlank = actas.find((a) => a.estado === "En Blanco")
              if (firstBlank) openLoadBlank(firstBlank)
              else toast.info("No hay formularios En Blanco disponibles en los talonarios activos.")
            }}
          >
            <Plus /> Cargar Acta En Blanco
          </Button>
        }
      />

      {/* Membrete y resumen de talonarios */}
      <div className="rounded-2xl border border-zinc-800 bg-[#18181b] p-4">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
          Encabezado Oficial de Talonarios · Solo Lectura
        </p>
        <p className="mt-1 font-mono text-xs text-zinc-200">{ENCABEZADO_TALONARIO_OFICIAL}</p>
      </div>

      {/* Buscador y filtros */}
      <section className="rounded-2xl border border-zinc-800 bg-[#18181b] p-4 md:p-5">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por N° de 8 dígitos, inspector, presunto infractor, patente, catastro o lugar..."
            className="max-w-xl border-zinc-700 bg-[#0e0e11]"
          />
          <div className="flex flex-wrap gap-1.5">
            {(["Todas", ...ESTADOS_ACTA] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setEstadoFiltro(st)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs transition-colors",
                  estadoFiltro === st
                    ? "border-blue-500/50 bg-blue-600/20 font-medium text-blue-200"
                    : "border-zinc-800 bg-[#121215] text-zinc-400 hover:text-zinc-200",
                )}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-zinc-800">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="bg-blue-950/60 text-blue-100">
              <tr>
                <th className="p-3">N° Acta (8 dígitos)</th>
                <th className="p-3">Talonario / Titular</th>
                <th className="p-3">Fecha / Hora</th>
                <th className="p-3">Presunto Infractor / Bien</th>
                <th className="p-3">Iteración</th>
                <th className="p-3">Estado</th>
                <th className="p-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredActas.map((acta) => {
                const tal = getTalonarioById(acta.talonarioId)
                const titular = tal ? getInspectorById(tal.inspectorId) : undefined
                const vig = getIteracionVigente(acta)
                return (
                  <tr key={acta.numero} className="border-t border-zinc-800 hover:bg-zinc-900/50">
                    <td className="p-3 font-mono font-semibold text-white">
                      {acta.numero}
                      {acta.expedienteNumero && (
                        <span className="block text-[11px] font-normal text-emerald-300">
                          Exp. {acta.expedienteNumero}
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-xs text-zinc-300">
                      <span className="font-medium text-zinc-100">{titular?.nombre ?? "—"}</span>
                      <span className="block text-zinc-500">
                        {titular?.legajo} · {titular?.area} (Serie {tal?.serie} {tal?.desde}–{tal?.hasta})
                      </span>
                    </td>
                    <td className="p-3 font-mono text-xs text-zinc-300">
                      {vig ? `${formatFecha(vig.fechaHecho)} ${vig.horaHecho}` : "—"}
                    </td>
                    <td className="p-3 text-xs text-zinc-300">
                      {vig ? (
                        <>
                          <span className="font-medium text-zinc-100">{vig.infractor.nombre || "Sin identificar"}</span>
                          <span className="block text-zinc-500">
                            {vig.dominio ? `Patente ${vig.dominio}` : vig.catastro ? `Catastro ${vig.catastro}` : vig.lugarHecho}
                          </span>
                        </>
                      ) : acta.estado === "Anulada" ? (
                        <span className="text-red-300">Anulada ({acta.causalAnulacion})</span>
                      ) : (
                        <span className="text-zinc-500">Formulario disponible</span>
                      )}
                    </td>
                    <td className="p-3 font-mono text-xs text-zinc-400">
                      {vig ? `Iter. #${vig.version}` : "—"}
                      {acta.congeladaDefinitiva && (
                        <span className="ml-1.5 inline-flex items-center gap-0.5 text-[10px] text-zinc-500">
                          <Lock className="size-3" /> Congelada
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <span className={cn("inline-flex rounded-full border px-2.5 py-0.5 text-xs", ACTA_ESTADO_STYLE[acta.estado])}>
                        {acta.estado}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        {acta.estado === "En Blanco" ? (
                          <>
                            <Button size="sm" className="bg-blue-600 text-white hover:bg-blue-700" onClick={() => openLoadBlank(acta)}>
                              <FilePlus2 className="size-3.5" /> Cargar Acta
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-red-900/60 bg-transparent text-red-300 hover:bg-red-950/40"
                              onClick={() => {
                                setAnularActa(acta)
                                setCausalAnulacion("Erróse")
                                setObsAnulacion("")
                              }}
                            >
                              <Ban className="size-3.5" /> Anular
                            </Button>
                          </>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-zinc-700 bg-transparent text-zinc-200"
                            onClick={() => {
                              setDetailNumero(acta.numero)
                              setDetailTab("datos")
                            }}
                          >
                            <Eye className="size-3.5" /> Ver / Gestionar
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* MODAL CARGA (ITERACIÓN 1) / NUEVA ITERACIÓN PRE-CARATULACIÓN */}
      <Dialog open={Boolean(formMode && formActa)} onOpenChange={(open) => !open && setFormMode(null)}>
        <DialogContent className="max-h-[94vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              {formMode === "cargar"
                ? `Carga de Acta N° ${formActa?.numero} (Iteración 1)`
                : `Nueva Iteración Pre-Caratulación — Acta N° ${formActa?.numero} (Iteración #${(formActa?.iteraciones.length ?? 0) + 1})`}
            </DialogTitle>
            <DialogDescription>
              {formMode === "cargar"
                ? "Captura fiel al documento físico. El Inspector Actuante debe coincidir con el titular del talonario (bloqueo estricto)."
                : "Editá cualquier campo (incluso fecha/hora o firma/receptor). Se conservará la iteración anterior intacta."}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-5">
            {/* Membrete + Talonario */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 text-xs">
              <p className="font-mono text-zinc-200">{ENCABEZADO_TALONARIO_OFICIAL}</p>
              <p className="mt-1 text-zinc-400">
                Talonario Serie <strong className="text-zinc-200">{formTalonario?.serie}</strong> ({formTalonario?.desde}–{formTalonario?.hasta}) · Titular asignado:{" "}
                <strong className="text-emerald-300">
                  {formTitular?.nombre} ({formTitular?.legajo} · {formTitular?.area})
                </strong>
              </p>
            </div>

            {formMode === "iterar" && (
              <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3">
                <Field label="Motivo obligatorio de la nueva iteración (RF-AC-16)" htmlFor="motivo-iter">
                  <Textarea
                    id="motivo-iter"
                    rows={2}
                    value={motivoIteracion}
                    onChange={(e) => setMotivoIteracion(e.target.value)}
                    placeholder="Ej. Corrección de hora de constatación y carga de receptor que firmó el duplicado..."
                    className="border-indigo-700/60 bg-[#0e0e11]"
                  />
                </Field>
              </div>
            )}

            {/* 1. Inspector + Fecha/Hora/Lugar */}
            <fieldset className="flex flex-col gap-3 rounded-xl border border-zinc-800 p-4">
              <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                1. Inspector y Circunstancias del Hecho
              </legend>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Inspector Actuante">
                  <Select value={inspectorId} onValueChange={(v) => v && setInspectorId(v)}>
                    <SelectTrigger className={cn("w-full border-zinc-700 bg-[#0e0e11]", inspectorMismatch && "border-red-500")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {INSPECTORES_DEMO.map((insp) => (
                        <SelectItem key={insp.id} value={insp.id}>
                          {insp.nombre} ({insp.legajo})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Fecha del hecho" htmlFor="acta-fecha">
                  <Input
                    id="acta-fecha"
                    type="date"
                    max={new Date().toISOString().slice(0, 10)}
                    value={fechaHecho}
                    onChange={(e) => setFechaHecho(e.target.value)}
                    className="border-zinc-700 bg-[#0e0e11] [color-scheme:dark]"
                  />
                </Field>
                <Field label="Hora del hecho" htmlFor="acta-hora">
                  <Input
                    id="acta-hora"
                    type="time"
                    value={horaHecho}
                    onChange={(e) => setHoraHecho(e.target.value)}
                    className="border-zinc-700 bg-[#0e0e11] [color-scheme:dark]"
                  />
                </Field>
              </div>

              {inspectorMismatch && (
                <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0 text-red-400" />
                  <span>
                    <strong>Bloqueo estricto (RF-AC-04):</strong> el formulario <strong>{formActa?.numero}</strong> pertenece al talonario de{" "}
                    <strong>{formTitular?.nombre}</strong>. No se puede guardar el acta con otro inspector actuante.
                  </span>
                </div>
              )}

              <Field label="Lugar de constatación" htmlFor="acta-lugar">
                <Input
                  id="acta-lugar"
                  value={lugarHecho}
                  onChange={(e) => setLugarHecho(e.target.value)}
                  placeholder="Ej. Calle Rosa Díaz, Mnz. 41 Lote 14, B° Villa del Prado"
                  className="border-zinc-700 bg-[#0e0e11]"
                />
              </Field>
              <Field label="Hecho constatado" htmlFor="acta-hecho">
                <Textarea
                  id="acta-hecho"
                  rows={3}
                  value={descripcionHecho}
                  onChange={(e) => setDescripcionHecho(e.target.value)}
                  placeholder="Descripción textual de la infracción observada por el inspector..."
                  className="border-zinc-700 bg-[#0e0e11]"
                />
              </Field>
            </fieldset>

            {/* 2. Notificación en el acto y Firma */}
            <fieldset className="flex flex-col gap-3 rounded-xl border border-zinc-800 p-4">
              <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                2. Notificación en el Acto y Firma (RF-AC-05)
              </legend>
              <Field label="Notificación en el acto (texto libre obligatorio)" htmlFor="acta-notif">
                <Textarea
                  id="acta-notif"
                  rows={2}
                  value={notificacionActo}
                  onChange={(e) => setNotificacionActo(e.target.value)}
                  placeholder="Ej. Se entrega copia en mano / Terreno baldío sin ocupantes, se deja copia en Comuna..."
                  className="border-zinc-700 bg-[#0e0e11]"
                />
              </Field>
              <label className="flex items-center gap-2.5 text-sm text-zinc-200">
                <Checkbox checked={actaFirmada} onCheckedChange={(c) => setActaFirmada(c === true)} />
                Acta firmada por el notificado / receptor en el lugar
              </label>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Nombre del receptor (opcional)">
                  <Input
                    value={receptorNombre}
                    onChange={(e) => setReceptorNombre(e.target.value)}
                    placeholder="Si firmó o recibió"
                    className="border-zinc-700 bg-[#0e0e11]"
                  />
                </Field>
                <Field label="DNI del receptor (opcional)">
                  <Input
                    value={receptorDocumento}
                    onChange={(e) => setReceptorDocumento(e.target.value)}
                    placeholder="Documento"
                    className="border-zinc-700 bg-[#0e0e11]"
                  />
                </Field>
                <Field label="Carácter (opcional)">
                  <Input
                    value={receptorCaracter}
                    onChange={(e) => setReceptorCaracter(e.target.value)}
                    placeholder="Ej. Titular, Encargado, Familiar"
                    className="border-zinc-700 bg-[#0e0e11]"
                  />
                </Field>
              </div>
            </fieldset>

            {/* 3. Regla 1 de 3: Presunto Infractor + Vehículo + Inmueble con autofill silencioso */}
            <fieldset className="flex flex-col gap-3 rounded-xl border border-zinc-800 p-4">
              <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                3. Regla 1 de 3 — Presunto Infractor, Vehículo y/o Inmueble (Autofill silencioso)
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="DNI / CUIT del Presunto Infractor">
                  <Input
                    value={infractor.dni}
                    onChange={(e) => handleDniChange(e.target.value)}
                    placeholder="Ej. 28.456.789 o 27.650.320"
                    className="border-zinc-700 bg-[#0e0e11]"
                  />
                </Field>
                <Field label="Nombre y Apellido / Razón Social">
                  <Input
                    value={infractor.nombre}
                    onChange={(e) => setInfractor((p) => ({ ...p, nombre: e.target.value }))}
                    placeholder="Ej. Juan Carlos Gómez"
                    className="border-zinc-700 bg-[#0e0e11]"
                  />
                </Field>
                <Field label="Domicilio (espejo del papel)">
                  <Input
                    value={infractor.domicilio}
                    onChange={(e) => setInfractor((p) => ({ ...p, domicilio: e.target.value }))}
                    className="border-zinc-700 bg-[#0e0e11]"
                  />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Teléfono (opcional)">
                    <Input
                      value={infractor.telefono ?? ""}
                      onChange={(e) => setInfractor((p) => ({ ...p, telefono: e.target.value }))}
                      className="border-zinc-700 bg-[#0e0e11]"
                    />
                  </Field>
                  <Field label="Email (opcional)">
                    <Input
                      value={infractor.email ?? ""}
                      onChange={(e) => setInfractor((p) => ({ ...p, email: e.target.value }))}
                      className="border-zinc-700 bg-[#0e0e11]"
                    />
                  </Field>
                </div>
              </div>

              {padronAutoMsg && (
                <p className="flex items-center gap-1.5 text-xs text-emerald-300">
                  <Sparkles className="size-3.5" /> {padronAutoMsg} (snapshot fiel al papel).
                </p>
              )}

              {personaDiffersFromPadron && (
                <label className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  <Checkbox checked={actualizarPadron} onCheckedChange={(c) => setActualizarPadron(c === true)} />
                  Los datos difieren del padrón interno. Actualizar también el padrón con este valor (opcional; por defecto solo espejo del papel).
                </label>
              )}

              <div className="grid gap-3 border-t border-zinc-800 pt-3 sm:grid-cols-2">
                <div>
                  <Field label="Vehículo (Dominio / Patente — máx. 1)">
                    <Input
                      value={dominio}
                      onChange={(e) => setDominio(e.target.value.toUpperCase())}
                      placeholder="Ej. AE 482 KT"
                      className="border-zinc-700 bg-[#0e0e11] font-mono uppercase"
                    />
                  </Field>
                  {vehiculoPadronMatch && (
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-200">
                      <span>
                        Verificado: {vehiculoPadronMatch.marcaModelo}
                        {vehiculoPadronMatch.titularNombre ? ` · Titular: ${vehiculoPadronMatch.titularNombre}` : ""}
                      </span>
                      {!infractor.nombre && vehiculoPadronMatch.titularDni && (
                        <button
                          type="button"
                          className="underline hover:text-white"
                          onClick={() => handleDniChange(vehiculoPadronMatch.titularDni!)}
                        >
                          Usar titular
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div>
                  <Field label="Inmueble (Nomenclatura Catastral — máx. 1)">
                    <Input
                      value={catastro}
                      onChange={(e) => setCatastro(e.target.value)}
                      placeholder="Ej. 31060201165011000"
                      className="border-zinc-700 bg-[#0e0e11] font-mono"
                    />
                  </Field>
                  {inmueblePadronMatch && (
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-200">
                      <span>
                        Verificado: {inmueblePadronMatch.direccion}
                        {inmueblePadronMatch.titularNombre ? ` · Titular: ${inmueblePadronMatch.titularNombre}` : ""}
                      </span>
                      {!infractor.nombre && inmueblePadronMatch.titularDni && (
                        <button
                          type="button"
                          className="underline hover:text-white"
                          onClick={() => handleDniChange(inmueblePadronMatch.titularDni!)}
                        >
                          Usar titular
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </fieldset>

            {/* 4. Artículos imputados (1..N) */}
            <fieldset className="flex flex-col gap-3 rounded-xl border border-zinc-800 p-4">
              <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                4. Artículos Imputados (1..N del Código de Convivencia)
              </legend>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Select value={selectedArtCodigo} onValueChange={(v) => v && setSelectedArtCodigo(v)}>
                  <SelectTrigger className="flex-1 border-zinc-700 bg-[#0e0e11]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATALOGO_ARTICULOS.map((art) => (
                      <SelectItem key={art.codigo} value={art.codigo}>
                        {art.codigo} — {art.descripcion} ({art.minimoUEC}–{art.maximoUEC} UEC)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button type="button" variant="outline" className="border-zinc-700 bg-transparent" onClick={addArticulo}>
                  <Plus className="size-4" /> Agregar artículo
                </Button>
              </div>
              {articulos.length > 0 && (
                <ul className="flex flex-col gap-1.5">
                  {articulos.map((art) => (
                    <li
                      key={art.codigo}
                      className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs"
                    >
                      <span>
                        <strong className="text-white">{art.codigo}</strong> · {art.descripcion}{" "}
                        <span className="font-mono text-zinc-400">({art.minimoUEC}–{art.maximoUEC} UEC)</span>
                      </span>
                      <button
                        type="button"
                        aria-label={`Quitar ${art.codigo}`}
                        onClick={() => setArticulos((prev) => prev.filter((a) => a.codigo !== art.codigo))}
                        className="text-zinc-400 hover:text-red-300"
                      >
                        <X className="size-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </fieldset>

            {/* 5. Otros Involucrados (rol texto libre obligatorio) */}
            <fieldset className="flex flex-col gap-3 rounded-xl border border-zinc-800 p-4">
              <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                5. Otros Involucrados (Testigos, Propietarios, Denunciantes — Rol libre obligatorio)
              </legend>
              <div className="grid gap-2 sm:grid-cols-4">
                <Input
                  value={otroNombre}
                  onChange={(e) => setOtroNombre(e.target.value)}
                  placeholder="Nombre y Apellido"
                  className="border-zinc-700 bg-[#0e0e11]"
                />
                <Input
                  value={otroRol}
                  onChange={(e) => setOtroRol(e.target.value)}
                  placeholder="Rol (obligatorio: Testigo...)"
                  className="border-zinc-700 bg-[#0e0e11]"
                />
                <Input
                  value={otroDoc}
                  onChange={(e) => setOtroDoc(e.target.value)}
                  placeholder="DNI (opcional)"
                  className="border-zinc-700 bg-[#0e0e11]"
                />
                <div className="flex gap-2">
                  <Input
                    value={otroDom}
                    onChange={(e) => setOtroDom(e.target.value)}
                    placeholder="Domicilio"
                    className="border-zinc-700 bg-[#0e0e11]"
                  />
                  <Button type="button" size="sm" variant="outline" className="border-zinc-700 bg-transparent" onClick={addOtro}>
                    <Plus className="size-4" />
                  </Button>
                </div>
              </div>
              {otros.length > 0 && (
                <ul className="flex flex-col gap-1.5">
                  {otros.map((o) => (
                    <li key={o.id} className="flex items-center justify-between rounded-lg bg-zinc-900 px-3 py-1.5 text-xs">
                      <span>
                        <strong className="text-zinc-100">{o.nombre}</strong> —{" "}
                        <span className="text-blue-300">{o.rol}</span> · DNI {o.documento}
                      </span>
                      <button type="button" onClick={() => setOtros((prev) => prev.filter((item) => item.id !== o.id))}>
                        <X className="size-3.5 text-zinc-400 hover:text-red-300" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </fieldset>

            {/* 6. Medidas Precautorias y Adjuntos (opcionales) */}
            <div className="grid gap-4 sm:grid-cols-2">
              <fieldset className="flex flex-col gap-2.5 rounded-xl border border-zinc-800 p-4">
                <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  6. Medidas Precautorias (Opcional)
                </legend>
                <Input
                  value={medTipo}
                  onChange={(e) => setMedTipo(e.target.value)}
                  placeholder="Tipo (Clausura, Secuestro, Decomiso...)"
                  className="border-zinc-700 bg-[#0e0e11] text-xs"
                />
                <Input
                  value={medBien}
                  onChange={(e) => setMedBien(e.target.value)}
                  placeholder="Bien afectado"
                  className="border-zinc-700 bg-[#0e0e11] text-xs"
                />
                <div className="flex gap-2">
                  <Input
                    value={medMotivo}
                    onChange={(e) => setMedMotivo(e.target.value)}
                    placeholder="Motivo"
                    className="border-zinc-700 bg-[#0e0e11] text-xs"
                  />
                  <Button type="button" size="sm" variant="outline" className="border-zinc-700 bg-transparent" onClick={addMedida}>
                    <Plus className="size-3.5" />
                  </Button>
                </div>
                {medidas.map((m) => (
                  <div key={m.id} className="flex items-center justify-between rounded-lg bg-zinc-900 px-2.5 py-1.5 text-xs">
                    <span>
                      <strong>{m.tipo}</strong> · {m.bienAfectado}
                    </span>
                    <button type="button" onClick={() => setMedidas((prev) => prev.filter((i) => i.id !== m.id))}>
                      <Trash2 className="size-3.5 text-zinc-400" />
                    </button>
                  </div>
                ))}
              </fieldset>

              <fieldset className="flex flex-col gap-2.5 rounded-xl border border-zinc-800 p-4">
                <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  7. Adjuntos del Acta (Opcional)
                </legend>
                <Input
                  value={adjTitulo}
                  onChange={(e) => setAdjTitulo(e.target.value)}
                  placeholder="Título descriptivo del adjunto"
                  className="border-zinc-700 bg-[#0e0e11] text-xs"
                />
                <div className="flex gap-2">
                  <Select value={adjCategoria} onValueChange={(v) => v && setAdjCategoria(v)}>
                    <SelectTrigger className="flex-1 border-zinc-700 bg-[#0e0e11] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Acta Original">Acta Original</SelectItem>
                      <SelectItem value="Evidencia Fotográfica">Evidencia Fotográfica</SelectItem>
                      <SelectItem value="Informe Técnico">Informe Técnico</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="border-zinc-700 bg-transparent"
                    onClick={() => fileRef.current?.click()}
                  >
                    <Paperclip className="size-3.5" /> Archivo
                  </Button>
                  <input
                    ref={fileRef}
                    type="file"
                    multiple
                    accept=".pdf,.png,.jpg,.jpeg"
                    className="hidden"
                    onChange={(e) => handleAttachActaFile(e.target.files)}
                  />
                </div>
                {adjuntos.map((a) => (
                  <div key={a.id} className="flex items-center justify-between rounded-lg bg-zinc-900 px-2.5 py-1.5 text-xs">
                    <span className="truncate">
                      <strong>{a.titulo}</strong> ({a.categoria})
                    </span>
                    <button type="button" onClick={() => setAdjuntos((prev) => prev.filter((i) => i.id !== a.id))}>
                      <X className="size-3.5 text-zinc-400" />
                    </button>
                  </div>
                ))}
              </fieldset>
            </div>

            {validationError && !inspectorMismatch && (
              <p role="alert" className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                <AlertTriangle className="size-4 shrink-0" /> {validationError}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setFormMode(null)}>
              Cancelar
            </Button>
            <Button
              className="bg-blue-600 text-white hover:bg-blue-700"
              disabled={Boolean(validationError)}
              onClick={submitForm}
            >
              <Check /> {formMode === "cargar" ? "Guardar Acta (Iteración 1)" : "Guardar Nueva Iteración"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL DETALLE DEL ACTA (VISTA ESTRUCTURADA + PESTAÑA HISTORIALES — SIN BOTÓN DE IMPRESIÓN) */}
      <Dialog open={Boolean(detailActa)} onOpenChange={(open) => !open && setDetailNumero(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
          {detailActa && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle className="font-mono">Acta de Constatación N° {detailActa.numero}</DialogTitle>
                  <span className={cn("rounded-full border px-2.5 py-0.5 text-xs", ACTA_ESTADO_STYLE[detailActa.estado])}>
                    {detailActa.estado}
                  </span>
                </div>
                <DialogDescription>{ENCABEZADO_TALONARIO_OFICIAL}</DialogDescription>
              </DialogHeader>

              {detailActa.congeladaDefinitiva && (
                <div className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900/80 px-3 py-2 text-xs text-zinc-300">
                  <Lock className="size-4 shrink-0 text-amber-300" />
                  <span>
                    <strong>Acta congelada definitivamente</strong> ({detailActa.estado}). No admite nuevas iteraciones ni modificaciones; cualquier corrección posterior en causas caratuladas se realiza mediante el Bloque Editable del Expediente.
                  </span>
                </div>
              )}

              <Tabs value={detailTab} onValueChange={(v) => v && setDetailTab(v)}>
                <TabsList className="grid w-full grid-cols-2 bg-zinc-900">
                  <TabsTrigger value="datos">
                    Datos del Acta ({detailVigente ? `Iteración #${detailVigente.version}` : "Sin carga"})
                  </TabsTrigger>
                  <TabsTrigger value="historial">
                    <History className="mr-1.5 size-3.5" /> Historiales e Iteraciones ({detailActa.iteraciones.length})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="datos" className="mt-4 flex flex-col gap-4">
                  {detailActa.estado === "Anulada" && (
                    <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
                      <p className="font-semibold">Formulario Anulado — Causal: {detailActa.causalAnulacion}</p>
                      <p className="mt-1 text-xs">{detailActa.observacionAnulacion}</p>
                    </div>
                  )}
                  {detailActa.estado === "Desestimada" && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                      <p className="font-semibold">Desestimada — {detailActa.causalDesestimacion}</p>
                      <p className="mt-1 text-xs">{detailActa.fundamentoDesestimacion}</p>
                    </div>
                  )}
                  {detailVigente ? (
                    <div className="flex flex-col gap-4 text-sm">
                      <dl className="grid gap-3 rounded-xl border border-zinc-800 bg-[#121215] p-4 sm:grid-cols-2">
                        <div>
                          <dt className="text-xs text-zinc-500">Inspector Actuante</dt>
                          <dd className="font-medium text-zinc-100">
                            {(() => {
                              const i = getInspectorById(detailVigente.inspectorId)
                              return i ? `${i.nombre} · ${i.legajo} (${i.area})` : detailVigente.inspectorId
                            })()}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-zinc-500">Fecha y Hora del Hecho</dt>
                          <dd className="font-mono text-zinc-100">
                            {formatFecha(detailVigente.fechaHecho)} · {detailVigente.horaHecho} hs
                          </dd>
                        </div>
                        <div className="sm:col-span-2">
                          <dt className="text-xs text-zinc-500">Lugar de Constatación</dt>
                          <dd className="text-zinc-100">{detailVigente.lugarHecho}</dd>
                        </div>
                        <div className="sm:col-span-2">
                          <dt className="text-xs text-zinc-500">Hecho Constatado</dt>
                          <dd className="whitespace-pre-line text-zinc-200">{detailVigente.descripcionHecho}</dd>
                        </div>
                        <div className="sm:col-span-2">
                          <dt className="text-xs text-zinc-500">Notificación en el Acto</dt>
                          <dd className="whitespace-pre-line text-zinc-200">{detailVigente.notificacionActo}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-zinc-500">Firma en el Acta</dt>
                          <dd className="text-zinc-100">{detailVigente.actaFirmada ? "Sí, firmada" : "No firmada"}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-zinc-500">Receptor</dt>
                          <dd className="text-zinc-200">
                            {detailVigente.receptorNombre
                              ? `${detailVigente.receptorNombre}${detailVigente.receptorDocumento ? ` (DNI ${detailVigente.receptorDocumento})` : ""}${detailVigente.receptorCaracter ? ` · ${detailVigente.receptorCaracter}` : ""}`
                              : "No informado"}
                          </dd>
                        </div>
                      </dl>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-zinc-800 bg-[#121215] p-4">
                          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Presunto Infractor</p>
                          <p className="mt-1 font-medium text-white">{detailVigente.infractor.nombre || "Sin identificar"}</p>
                          <p className="text-xs text-zinc-400">DNI/CUIT: {detailVigente.infractor.dni || "—"}</p>
                          <p className="text-xs text-zinc-400">Domicilio: {detailVigente.infractor.domicilio || "—"}</p>
                        </div>
                        <div className="rounded-xl border border-zinc-800 bg-[#121215] p-4">
                          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Bienes Vinculados</p>
                          <p className="mt-1 text-xs text-zinc-300">
                            Vehículo: <strong className="font-mono text-white">{detailVigente.dominio || "—"}</strong>
                          </p>
                          <p className="mt-1 text-xs text-zinc-300">
                            Inmueble: <strong className="font-mono text-white">{detailVigente.catastro || "—"}</strong>
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl border border-zinc-800 bg-[#121215] p-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                          Artículos Imputados ({detailVigente.articulos.length})
                        </p>
                        <ul className="mt-2 flex flex-col gap-1.5 text-xs">
                          {detailVigente.articulos.map((art) => (
                            <li key={art.codigo} className="text-zinc-200">
                              <strong className="text-white">{art.codigo}</strong> — {art.descripcion}{" "}
                              <span className="font-mono text-zinc-400">({art.minimoUEC}–{art.maximoUEC} UEC)</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {detailVigente.otrosInvolucrados.length > 0 && (
                        <div className="rounded-xl border border-zinc-800 bg-[#121215] p-4">
                          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Otros Involucrados</p>
                          <ul className="mt-2 flex flex-col gap-1 text-xs text-zinc-300">
                            {detailVigente.otrosInvolucrados.map((o) => (
                              <li key={o.id}>
                                <strong className="text-white">{o.nombre}</strong> ({o.rol}) · DNI {o.documento}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {detailVigente.medidasPrecautorias.length > 0 && (
                        <div className="rounded-xl border border-zinc-800 bg-[#121215] p-4">
                          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Medidas Precautorias</p>
                          <ul className="mt-2 flex flex-col gap-1 text-xs text-zinc-300">
                            {detailVigente.medidasPrecautorias.map((m) => (
                              <li key={m.id}>
                                <strong className="text-white">{m.tipo}</strong> — {m.bienAfectado} ({m.motivo})
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {detailVigente.adjuntos.length > 0 && (
                        <div className="rounded-xl border border-zinc-800 bg-[#121215] p-4">
                          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Adjuntos del Acta</p>
                          <ul className="mt-2 flex flex-wrap gap-2">
                            {detailVigente.adjuntos.map((adj) => (
                              <li key={adj.id} className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200">
                                {adj.titulo} · <span className="text-zinc-400">{adj.categoria}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-zinc-500">Sin iteraciones registradas.</p>
                  )}
                </TabsContent>

                <TabsContent value="historial" className="mt-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-zinc-400">
                      Cada iteración preserva un snapshot inmutable. Las iteraciones solo están habilitadas antes de caratular.
                    </p>
                    {puedeIterarActa(detailActa) && (
                      <Button
                        size="sm"
                        className="bg-indigo-600 text-white hover:bg-indigo-700"
                        onClick={() => openNewIteration(detailActa)}
                      >
                        <Plus className="size-3.5" /> Nueva Iteración
                      </Button>
                    )}
                  </div>
                  <ol className="flex flex-col gap-3">
                    {[...detailActa.iteraciones].reverse().map((it) => (
                      <li key={it.version} className="rounded-xl border border-zinc-800 bg-[#121215] p-4 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded bg-zinc-800 px-2 py-0.5 font-mono font-semibold text-white">
                            Iteración #{it.version}
                          </span>
                          <span className="font-mono text-zinc-400">
                            {formatFecha(it.fechaRegistro, true)} · {it.usuario}
                          </span>
                        </div>
                        <p className="mt-2 font-medium text-indigo-200">Motivo: {it.motivoIteracion}</p>
                        <p className="mt-1 text-zinc-400">
                          Hecho: {formatFecha(it.fechaHecho)} {it.horaHecho} hs · Firma: {it.actaFirmada ? "Sí" : "No"} · Artículos:{" "}
                          {it.articulos.map((a) => a.codigo).join(", ")}
                        </p>
                      </li>
                    ))}
                  </ol>
                </TabsContent>
              </Tabs>

              <DialogFooter className="flex-wrap gap-2">
                {puedeIterarActa(detailActa) && (
                  <>
                    <Button
                      variant="outline"
                      className="border-indigo-700/60 bg-transparent text-indigo-200"
                      onClick={() => openNewIteration(detailActa)}
                    >
                      <Plus className="size-4" /> Nueva Iteración
                    </Button>
                    <Button
                      variant="outline"
                      className="border-amber-700/60 bg-transparent text-amber-200"
                      onClick={() => {
                        setDesestimarActa(detailActa)
                        setCausalDesest(CAUSALES_DESESTIMACION_ART12[0])
                        setFundamentoDesest("")
                      }}
                    >
                      Desestimar (Art. 12)
                    </Button>
                    <Button className="bg-emerald-600 text-white hover:bg-emerald-700" onClick={() => setCaratularActa(detailActa)}>
                      <FolderPlus className="size-4" /> Caratular Expediente
                    </Button>
                  </>
                )}
                {detailActa.expedienteNumero && (
                  <Button
                    className="bg-blue-600 text-white hover:bg-blue-700"
                    onClick={() => {
                      const num = detailActa.expedienteNumero!
                      setDetailNumero(null)
                      onOpenExpediente(num)
                    }}
                  >
                    Abrir Expediente {detailActa.expedienteNumero}
                  </Button>
                )}
                <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setDetailNumero(null)}>
                  Cerrar
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* MODAL ANULACIÓN DIRECTA DESDE EN BLANCO */}
      <Dialog open={Boolean(anularActa)} onOpenChange={(open) => !open && setAnularActa(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Anular Formulario En Blanco N° {anularActa?.numero}</DialogTitle>
            <DialogDescription>
              Anulación directa del papel físico inutilizado (RF-AC-13), sin necesidad de cargar hechos ni personas.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <Field label="Causal de anulación">
              <Select value={causalAnulacion} onValueChange={(v) => v && setCausalAnulacion(v as CausalAnulacionActa)}>
                <SelectTrigger className="w-full border-zinc-700 bg-[#0e0e11]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CAUSALES_ANULACION_ACTA.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Observación obligatoria" htmlFor="obs-anulacion">
              <Textarea
                id="obs-anulacion"
                rows={3}
                value={obsAnulacion}
                onChange={(e) => setObsAnulacion(e.target.value)}
                placeholder="Ej. Formulario manchado/tachado al labrar en la vía pública..."
                className="border-zinc-700 bg-[#0e0e11]"
              />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setAnularActa(null)}>
              Cancelar
            </Button>
            <Button className="bg-red-600 text-white hover:bg-red-700" disabled={!obsAnulacion.trim()} onClick={confirmAnulacion}>
              Confirmar Anulación
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL DESESTIMACIÓN ART. 12 */}
      <Dialog open={Boolean(desestimarActa)} onOpenChange={(open) => !open && setDesestimarActa(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Desestimar Acta N° {desestimarActa?.numero} (Art. 12)</DialogTitle>
            <DialogDescription>
              El acta quedará en estado final Desestimada (congelada definitivamente) y no generará expediente.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <Field label="Causal normativa (Art. 12)">
              <Select value={causalDesest} onValueChange={(v) => v && setCausalDesest(v as CausalDesestimacionActa)}>
                <SelectTrigger className="w-full border-zinc-700 bg-[#0e0e11]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CAUSALES_DESESTIMACION_ART12.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Fundamento obligatorio" htmlFor="fund-desest">
              <Textarea
                id="fund-desest"
                rows={3}
                value={fundamentoDesest}
                onChange={(e) => setFundamentoDesest(e.target.value)}
                placeholder="Fundamento formal de la desestimación..."
                className="border-zinc-700 bg-[#0e0e11]"
              />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setDesestimarActa(null)}>
              Cancelar
            </Button>
            <Button
              className="bg-amber-600 text-white hover:bg-amber-700"
              disabled={!fundamentoDesest.trim()}
              onClick={confirmDesestimacion}
            >
              Confirmar Desestimación
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL CARATULACIÓN DIRECTA */}
      <Dialog open={Boolean(caratularActa)} onOpenChange={(open) => !open && setCaratularActa(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Caratular Acta N° {caratularActa?.numero}</DialogTitle>
            <DialogDescription>
              Acción directa (RF-AC-15): se creará un Expediente 1:1 en estado <strong>Caratulado</strong> y área{" "}
              <strong>Mesa de Entrada</strong>, tomando la última iteración vigente. El Acta quedará congelada definitivamente.
            </DialogDescription>
          </DialogHeader>
          {caratularActa && getIteracionVigente(caratularActa) && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-100">
              <p className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="size-4" /> Iteración vigente #{getIteracionVigente(caratularActa)!.version} lista para caratular
              </p>
              <p className="mt-1">
                Presunto Infractor: <strong>{getIteracionVigente(caratularActa)!.infractor.nombre || "Sin identificar"}</strong>
              </p>
              <p className="mt-0.5">
                Artículos: {getIteracionVigente(caratularActa)!.articulos.map((a) => a.codigo).join(", ")}
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setCaratularActa(null)}>
              Cancelar
            </Button>
            <Button className="bg-emerald-600 text-white hover:bg-emerald-700" onClick={confirmCaratulacion}>
              <FolderPlus className="size-4" /> Confirmar y Abrir Expediente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
