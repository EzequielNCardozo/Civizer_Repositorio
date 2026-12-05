"use client"

import { useMemo, useState, type Dispatch, type FormEvent, type SetStateAction } from "react"
import { AlertTriangle, Check, CheckCircle2, FileText, Plus, Sparkles, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  CATALOGO_ARTICULOS,
  generarCaratulaSugerida,
  getArticulosActivos,
  type ArticuloExpediente,
  type Expediente,
  type OtroInvolucrado,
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
import type { ActionSubmit } from "./action-dialogs"

const inputClass = "border-zinc-700 bg-[#0e0e11]"

type BloqueEditableDialogProps = {
  expediente: Expediente
  padrones: PadronesState
  onUpdatePadrones: Dispatch<SetStateAction<PadronesState>>
  open: boolean
  onClose: () => void
  onCommit: ActionSubmit
  onOpenProvidencia: (razon: string) => void
}

export function BloqueEditableDialog({
  expediente,
  padrones,
  onUpdatePadrones,
  open,
  onClose,
  onCommit,
  onOpenProvidencia,
}: BloqueEditableDialogProps) {
  const [step, setStep] = useState<"form" | "recaratular" | "providencia">("form")

  // Sección 1: Autos Caratulados
  const [caratula, setCaratula] = useState(expediente.caratula)

  // Sección 2: Presunto Infractor
  const [infNombre, setInfNombre] = useState(expediente.infractor.nombre)
  const [infDni, setInfDni] = useState(expediente.infractor.dni)
  const [infDomicilio, setInfDomicilio] = useState(expediente.infractor.domicilio)
  const [infTelefono, setInfTelefono] = useState(expediente.infractor.telefono ?? "")
  const [infEmail, setInfEmail] = useState(expediente.infractor.email ?? "")

  // Sección 3: Bien Asociado Único
  const [dominio, setDominio] = useState(expediente.dominio ?? "")
  const [catastro, setCatastro] = useState(expediente.catastro ?? "")

  // Sección 4: Artículos e Infracciones
  const [articulos, setArticulos] = useState<ArticuloExpediente[]>(() => expediente.articulos.map((a) => ({ ...a })))
  const [articuloToAdd, setArticuloToAdd] = useState(CATALOGO_ARTICULOS[0].codigo)

  // Sección 5: Otros Involucrados (rol texto libre)
  const [otros, setOtros] = useState<OtroInvolucrado[]>(() => expediente.otrosInvolucrados.map((p) => ({ ...p })))
  const [otroNombre, setOtroNombre] = useState("")
  const [otroDoc, setOtroDoc] = useState("")
  const [otroDomicilio, setOtroDomicilio] = useState("")
  const [otroRol, setOtroRol] = useState("")

  // Sección 6: Razón del cambio
  const [razon, setRazon] = useState("")

  // Estado para popups encadenados
  const [suggestedCaratula, setSuggestedCaratula] = useState("")
  const [savedRazon, setSavedRazon] = useState("")
  const [autofillMsg, setAutofillMsg] = useState<{ persona?: string; vehiculo?: string; inmueble?: string }>({})

  const handleDniChange = (val: string) => {
    setInfDni(val)
    const found = lookupPersona(padrones, val)
    if (found) {
      setInfNombre(found.nombre)
      setInfDomicilio(found.domicilio)
      if (found.telefono) setInfTelefono(found.telefono)
      if (found.email) setInfEmail(found.email)
      setAutofillMsg((m) => ({ ...m, persona: `Verificado en padrón interno (${found.nombre})` }))
    } else {
      setAutofillMsg((m) => ({ ...m, persona: undefined }))
    }
  }

  const handleDominioChange = (val: string) => {
    setDominio(val)
    const found = lookupVehiculo(padrones, val)
    if (found) {
      setAutofillMsg((m) => ({
        ...m,
        vehiculo: `Verificado: ${found.tipo} ${found.marcaModelo}${found.titularNombre ? ` · Titular: ${found.titularNombre}` : ""}`,
      }))
    } else {
      setAutofillMsg((m) => ({ ...m, vehiculo: undefined }))
    }
  }

  const handleCatastroChange = (val: string) => {
    setCatastro(val)
    const found = lookupInmueble(padrones, val)
    if (found) {
      setAutofillMsg((m) => ({
        ...m,
        inmueble: `Verificado: ${found.direccion}${found.titularNombre ? ` · Titular: ${found.titularNombre}` : ""}`,
      }))
    } else {
      setAutofillMsg((m) => ({ ...m, inmueble: undefined }))
    }
  }

  const articulosActivos = useMemo(() => articulos.filter((a) => a.estado === "Activo"), [articulos])

  const cambiosDetectados = useMemo(() => {
    const lista: string[] = []
    const caratulaCambio = caratula.trim() !== expediente.caratula.trim()
    const infractorCambio =
      infNombre.trim() !== expediente.infractor.nombre.trim() ||
      infDni.trim() !== expediente.infractor.dni.trim() ||
      infDomicilio.trim() !== expediente.infractor.domicilio.trim() ||
      infTelefono.trim() !== (expediente.infractor.telefono ?? "").trim() ||
      infEmail.trim() !== (expediente.infractor.email ?? "").trim()
    const bienCambio =
      dominio.trim() !== (expediente.dominio ?? "").trim() || catastro.trim() !== (expediente.catastro ?? "").trim()
    const origArts = getArticulosActivos(expediente)
      .map((a) => a.codigo)
      .sort()
      .join("|")
    const newArts = articulosActivos
      .map((a) => a.codigo)
      .sort()
      .join("|")
    const articulosCambio = origArts !== newArts
    const otrosCambio = JSON.stringify(otros) !== JSON.stringify(expediente.otrosInvolucrados)

    if (caratulaCambio) lista.push("Autos Caratulados")
    if (infractorCambio) lista.push("Presunto Infractor")
    if (bienCambio) lista.push("Bien asociado")
    if (articulosCambio) lista.push("Artículos e Infracciones")
    if (otrosCambio) lista.push("Otros Involucrados")

    return {
      lista,
      hasAny: lista.length > 0,
      caratulaCambio,
      afectaCaratulaSugerida: (infractorCambio || bienCambio || articulosCambio) && !caratulaCambio,
    }
  }, [
    caratula,
    expediente,
    infNombre,
    infDni,
    infDomicilio,
    infTelefono,
    infEmail,
    dominio,
    catastro,
    articulosActivos,
    otros,
  ])

  const hasIdentificador1de3 = Boolean(infNombre.trim() || infDni.trim() || dominio.trim() || catastro.trim())

  const validationError = useMemo(() => {
    if (!cambiosDetectados.hasAny) return "Realizá al menos una modificación en alguno de los bloques para guardar."
    if (!hasIdentificador1de3) return "Regla 1 de 3: debés mantener al menos un Presunto Infractor, Vehículo o Inmueble."
    if (articulosActivos.length === 0) return "El expediente debe conservar al menos un (1) artículo activo."
    if (!caratula.trim()) return "Los Autos Caratulados no pueden quedar vacíos."
    if (!razon.trim()) return "Ingresá la razón del cambio obligatoria."
    return null
  }, [cambiosDetectados.hasAny, hasIdentificador1de3, articulosActivos.length, caratula, razon])

  const addArticulo = () => {
    const cat = CATALOGO_ARTICULOS.find((a) => a.codigo === articuloToAdd)
    if (!cat) return
    if (articulosActivos.some((a) => a.codigo === cat.codigo)) return
    setArticulos((prev) => [
      ...prev,
      {
        id: `art-${Date.now()}`,
        codigo: cat.codigo,
        descripcion: cat.descripcion,
        minimoUEC: cat.minimoUEC,
        maximoUEC: cat.maximoUEC,
        uecFijadas: cat.minimoUEC,
        porcentajeReincidencia: 0,
        motivoReincidencia: "",
        porcentajeDescuento: 0,
        motivoDescuento: "",
        estado: "Activo",
      },
    ])
  }

  const removeArticulo = (id: string) => {
    setArticulos((prev) => prev.map((a) => (a.id === id ? { ...a, estado: "Baja" } : a)))
  }

  const addOtro = () => {
    if (!otroNombre.trim() || !otroRol.trim()) return
    setOtros((prev) => [
      ...prev,
      {
        id: `inv-${Date.now()}`,
        nombre: otroNombre.trim(),
        documento: otroDoc.trim() || "No informado",
        domicilio: otroDomicilio.trim() || "No informado",
        rol: otroRol.trim(),
      },
    ])
    setOtroNombre("")
    setOtroDoc("")
    setOtroDomicilio("")
    setOtroRol("")
  }

  const saveForm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (validationError) return

    const infractorFinal = {
      nombre: infNombre.trim(),
      dni: infDni.trim(),
      domicilio: infDomicilio.trim(),
      ...(infTelefono.trim() ? { telefono: infTelefono.trim() } : {}),
      ...(infEmail.trim() ? { email: infEmail.trim() } : {}),
    }

    // Indexado silencioso en padrones internos (verificación/autofill futuro)
    onUpdatePadrones((prev) => {
      let next = prev
      if (infractorFinal.dni && infractorFinal.nombre) {
        next = upsertPersona(next, infractorFinal)
      }
      if (dominio.trim()) {
        next = upsertVehiculo(next, {
          dominio: dominio.trim(),
          tipo: "Vehículo",
          marcaModelo: "Registrado en expediente",
          titularDni: infractorFinal.dni || undefined,
          titularNombre: infractorFinal.nombre || undefined,
        })
      }
      if (catastro.trim()) {
        next = upsertInmueble(next, {
          catastro: catastro.trim(),
          direccion: infractorFinal.domicilio || "Sin dirección",
          titularDni: infractorFinal.dni || undefined,
          titularNombre: infractorFinal.nombre || undefined,
        })
      }
      return next
    })

    const resumen = `Secciones modificadas: ${cambiosDetectados.lista.join(", ")}.`

    onCommit(
      {
        titulo: "Modificación de Datos del Expediente (Bloque Editable)",
        tipo: "Modificación",
        categoriaHistorial: "modificacion",
        descripcion: `${resumen} Razón: ${razon.trim()}. (Acta Original ${expediente.acta} preservada intacta).`,
      },
      {
        caratula: caratula.trim(),
        infractor: infractorFinal,
        dominio: dominio.trim() || undefined,
        catastro: catastro.trim() || undefined,
        articulos,
        otrosInvolucrados: otros,
      },
      {
        tipoCambio: cambiosDetectados.caratulaCambio && cambiosDetectados.lista.length === 1 ? "Recaratulación" : "Bloque Editable",
        razon: razon.trim(),
        resumenCambios: resumen,
      },
    )

    setSavedRazon(razon.trim())

    if (cambiosDetectados.afectaCaratulaSugerida) {
      setSuggestedCaratula(
        generarCaratulaSugerida({
          infractor: infractorFinal,
          dominio: dominio.trim() || undefined,
          catastro: catastro.trim() || undefined,
          articulos,
        }),
      )
      setStep("recaratular")
    } else {
      setStep("providencia")
    }
  }

  const confirmRecaratulacion = () => {
    if (!suggestedCaratula.trim()) return
    onCommit(
      {
        titulo: "Recaratulación de Autos Caratulados",
        tipo: "Modificación",
        categoriaHistorial: "modificacion",
        descripcion: `Carátula anterior: ${expediente.caratula}\nNueva carátula: ${suggestedCaratula.trim()}\nMotivo: ${savedRazon}`,
      },
      { caratula: suggestedCaratula.trim() },
      {
        tipoCambio: "Recaratulación",
        razon: savedRazon,
        resumenCambios: `Actualización de Autos Caratulados conservando N° ${expediente.numero}.`,
      },
    )
    setStep("providencia")
  }

  if (!open) return null

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose()
      }}
    >
      {step === "form" && (
        <DialogContent className="max-h-[94vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Editar Datos del Expediente {expediente.numero}</DialogTitle>
            <DialogDescription>
              Modificá en lote los bloques del expediente sin alterar el Acta Original congelada ({expediente.acta}). Se generará auditoría y nueva versión estática.
            </DialogDescription>
          </DialogHeader>

          <form id="bloque-editable-form" className="flex flex-col gap-5" onSubmit={saveForm}>
            {/* Bloque 1: Autos Caratulados */}
            <fieldset className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-[#121215] p-4">
              <legend className="px-2 text-xs font-semibold uppercase tracking-widest text-rose-300">
                1. Autos Caratulados (Carátula)
              </legend>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="be-caratula" className="text-zinc-300">
                  Título vigente de carátula
                </Label>
                <Textarea
                  id="be-caratula"
                  rows={2}
                  value={caratula}
                  onChange={(e) => setCaratula(e.target.value)}
                  className={inputClass}
                  required
                />
                <p className="text-xs text-zinc-500">
                  Si modificás Presunto Infractor, Bien o Artículos sin editar este campo manualmente, al guardar se te ofrecerá una recaratulación sugerida.
                </p>
              </div>
            </fieldset>

            {/* Bloque 2: Presunto Infractor */}
            <fieldset className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-[#121215] p-4">
              <legend className="px-2 text-xs font-semibold uppercase tracking-widest text-blue-300">
                2. Presunto Infractor
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="be-inf-nombre" className="text-zinc-300">
                    Nombre y Apellido / Razón Social
                  </Label>
                  <Input
                    id="be-inf-nombre"
                    value={infNombre}
                    onChange={(e) => setInfNombre(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="be-inf-dni" className="text-zinc-300">
                    DNI / CUIT (verificación y autofill)
                  </Label>
                  <Input
                    id="be-inf-dni"
                    value={infDni}
                    onChange={(e) => handleDniChange(e.target.value)}
                    className={inputClass}
                  />
                  {autofillMsg.persona && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
                      <CheckCircle2 className="size-3.5" /> {autofillMsg.persona}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <Label htmlFor="be-inf-dom" className="text-zinc-300">
                    Domicilio
                  </Label>
                  <Input
                    id="be-inf-dom"
                    value={infDomicilio}
                    onChange={(e) => setInfDomicilio(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="be-inf-tel" className="text-zinc-300">
                    Teléfono (opcional)
                  </Label>
                  <Input
                    id="be-inf-tel"
                    value={infTelefono}
                    onChange={(e) => setInfTelefono(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="be-inf-mail" className="text-zinc-300">
                    Email (opcional)
                  </Label>
                  <Input
                    id="be-inf-mail"
                    value={infEmail}
                    onChange={(e) => setInfEmail(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </fieldset>

            {/* Bloque 3: Bien Asociado Único */}
            <fieldset className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-[#121215] p-4">
              <legend className="px-2 text-xs font-semibold uppercase tracking-widest text-emerald-300">
                3. Bien Asociado Único (Máx. 1 Vehículo y/o 1 Inmueble)
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="be-dominio" className="text-zinc-300">
                    Vehículo — Dominio / Patente (autofill)
                  </Label>
                  <Input
                    id="be-dominio"
                    value={dominio}
                    onChange={(e) => handleDominioChange(e.target.value)}
                    placeholder="Ej. AE 482 KT (opcional)"
                    className={inputClass}
                  />
                  {autofillMsg.vehiculo && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
                      <CheckCircle2 className="size-3.5" /> {autofillMsg.vehiculo}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="be-catastro" className="text-zinc-300">
                    Inmueble — Nomenclatura Catastral (autofill)
                  </Label>
                  <Input
                    id="be-catastro"
                    value={catastro}
                    onChange={(e) => handleCatastroChange(e.target.value)}
                    placeholder="Ej. 03-02-114-008 (opcional)"
                    className={inputClass}
                  />
                  {autofillMsg.inmueble && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
                      <CheckCircle2 className="size-3.5" /> {autofillMsg.inmueble}
                    </span>
                  )}
                </div>
              </div>
            </fieldset>

            {/* Bloque 4: Artículos e Infracciones */}
            <fieldset className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-[#121215] p-4">
              <legend className="px-2 text-xs font-semibold uppercase tracking-widest text-amber-300">
                4. Artículos e Infracciones (Mínimo 1 activo)
              </legend>
              <ul className="flex flex-col gap-2">
                {articulosActivos.map((art) => (
                  <li
                    key={art.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-[#0e0e11] px-3 py-2 text-sm"
                  >
                    <div>
                      <span className="font-medium text-zinc-100">{art.codigo}</span>
                      <span className="text-zinc-400"> — {art.descripcion}</span>
                      <span className="ml-2 font-mono text-xs text-zinc-500">
                        ({art.minimoUEC}–{art.maximoUEC} UEC)
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      disabled={articulosActivos.length <= 1}
                      aria-label={`Quitar ${art.codigo}`}
                      onClick={() => removeArticulo(art.id)}
                      className="text-zinc-400 hover:text-red-300"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </li>
                ))}
              </ul>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Select value={articuloToAdd} onValueChange={(v) => v && setArticuloToAdd(v)}>
                  <SelectTrigger className={`${inputClass} w-full flex-1`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATALOGO_ARTICULOS.map((cat) => (
                      <SelectItem key={cat.codigo} value={cat.codigo}>
                        {cat.codigo} — {cat.descripcion} ({cat.minimoUEC}–{cat.maximoUEC} UEC)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button type="button" variant="outline" className="border-zinc-700 bg-transparent" onClick={addArticulo}>
                  <Plus className="size-4" /> Agregar artículo
                </Button>
              </div>
            </fieldset>

            {/* Bloque 5: Otros Involucrados */}
            <fieldset className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-[#121215] p-4">
              <legend className="px-2 text-xs font-semibold uppercase tracking-widest text-violet-300">
                5. Otros Involucrados (Rol en texto libre obligatorio)
              </legend>
              {otros.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {otros.map((p) => (
                    <li
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-[#0e0e11] px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-medium text-zinc-100">{p.nombre}</span>
                        <span className="ml-2 rounded-full border border-blue-500/25 bg-blue-500/10 px-2 py-0.5 text-[11px] text-blue-200">
                          {p.rol}
                        </span>
                        <span className="ml-2 font-mono text-zinc-400">
                          DNI/CUIT {p.documento} · {p.domicilio}
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label={`Quitar a ${p.nombre}`}
                        onClick={() => setOtros((prev) => prev.filter((item) => item.id !== p.id))}
                        className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-red-300"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <Input
                  value={otroNombre}
                  onChange={(e) => setOtroNombre(e.target.value)}
                  placeholder="Nombre y apellido"
                  className={inputClass}
                />
                <Input
                  value={otroRol}
                  onChange={(e) => setOtroRol(e.target.value)}
                  placeholder="Rol (texto libre, ej. Apoderado)"
                  className={inputClass}
                />
                <Input
                  value={otroDoc}
                  onChange={(e) => setOtroDoc(e.target.value)}
                  placeholder="DNI / CUIT"
                  className={inputClass}
                />
                <Input
                  value={otroDomicilio}
                  onChange={(e) => setOtroDomicilio(e.target.value)}
                  placeholder="Domicilio"
                  className={inputClass}
                />
              </div>
              <div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!otroNombre.trim() || !otroRol.trim()}
                  className="border-zinc-700 bg-transparent"
                  onClick={addOtro}
                >
                  <Plus className="size-4" /> Agregar otro involucrado
                </Button>
              </div>
            </fieldset>

            {/* Bloque 6: Razón del cambio */}
            <div className="flex flex-col gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
              <Label htmlFor="be-razon" className="text-amber-200">
                Razón del cambio (obligatoria)
              </Label>
              <Textarea
                id="be-razon"
                rows={3}
                value={razon}
                onChange={(e) => setRazon(e.target.value)}
                placeholder="Explicá el fundamento de las modificaciones realizadas (quedará auditado en Modificaciones y en Auditoría de Versiones)..."
                className={inputClass}
                required
              />
            </div>

            {validationError && (
              <div role="alert" className="flex items-center gap-2 text-xs text-amber-300">
                <AlertTriangle className="size-4 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}
          </form>

          <DialogFooter>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              form="bloque-editable-form"
              type="submit"
              disabled={Boolean(validationError)}
              className="bg-blue-600 text-white hover:bg-blue-700"
            >
              <Check className="size-4" /> Guardar modificaciones
            </Button>
          </DialogFooter>
        </DialogContent>
      )}

      {step === "recaratular" && (
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="size-5 text-amber-300" />
              Recaratulación sugerida (opcional)
            </DialogTitle>
            <DialogDescription>
              Los cambios del bloque ya fueron guardados y versionados. Podés actualizar los Autos Caratulados editando la propuesta o mantener la carátula actual.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-xs">
              <p className="font-semibold uppercase tracking-wide text-zinc-500">Carátula vigente</p>
              <p className="mt-1 text-zinc-300">{expediente.caratula}</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="recaratula-sugerida" className="text-zinc-200">
                Nueva carátula propuesta (editable)
              </Label>
              <Textarea
                id="recaratula-sugerida"
                rows={3}
                value={suggestedCaratula}
                onChange={(e) => setSuggestedCaratula(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={() => setStep("providencia")}>
              Mantener carátula actual
            </Button>
            <Button
              className="bg-blue-600 text-white hover:bg-blue-700"
              disabled={!suggestedCaratula.trim()}
              onClick={confirmRecaratulacion}
            >
              <Check className="size-4" /> Confirmar recaratulación
            </Button>
          </DialogFooter>
        </DialogContent>
      )}

      {step === "providencia" && (
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="size-5 text-blue-400" />
              ¿Crear entrada documental de Providencia?
            </DialogTitle>
            <DialogDescription>
              Los datos del expediente ya están guardados y versionados. ¿Deseás generar una entrada foliada de tipo <strong>Providencia</strong> respaldando esta modificación?
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-xs text-zinc-300">
            <p className="font-semibold text-zinc-400">Motivo que se precargará en la Providencia:</p>
            <p className="mt-1 text-zinc-100">{savedRazon}</p>
          </div>
          <DialogFooter>
            <Button variant="outline" className="border-zinc-700 bg-transparent" onClick={onClose}>
              Omitir por ahora
            </Button>
            <Button
              className="bg-blue-600 text-white hover:bg-blue-700"
              onClick={() => {
                onClose()
                onOpenProvidencia(savedRazon)
              }}
            >
              <FileText className="size-4" /> Crear Providencia
            </Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  )
}
