# Análisis de Brechas (Gap Analysis) — `stage.civizer.com` vs. Especificaciones V2

**Proyecto:** Sistema de Gestión — Juzgado de Faltas (Comuna de Villa del Prado)  
**Documento:** `docs/v2_ajustes_stage/gap_analysis_stage.md`  
**Fecha:** 24/11/2026  
**Fuente de Evidencia:** Video de revisión [2026-11-23 23-27-30.mp4](file:///l:/Gemini&Antigravity/CIVIZER/V1/CONTEXTO/2026-11-23%2023-27-30.mp4) contrastado contra `specs/v2_ajustes_stage/`.

---

## 1. Matriz Priorizada de Brechas y Ajustes Requeridos

### Prioridad CRÍTICA (Bloqueantes funcionales y de integridad de datos)

| ID | Módulo | Comportamiento Actual en `stage` | Comportamiento Requerido (V2) | Spec / BD de Referencia |
| :--- | :--- | :--- | :--- | :--- |
| **GAP-01** | Expedientes | No permite editar Artículos, Infractor, Bien asociado ni Otros involucrados en el Expediente; obliga a volver al Acta y crear una Iteración. | Habilitar **Bloque Editable en lote** dentro del Expediente (3 roles) para Infractor, Bien único (1 Vehículo / 1 Inmueble), Artículos y Otros involucrados, con `razon_cambio` obligatoria, Regla 1 de 3 y $\ge 1$ artículo activo, sin tocar el Acta congelada. | `011_Expediente_v2.md` (`RF-EXP-03` a `RF-EXP-06`), `EXPEDIENTE_ARTICULO`, `EXPEDIENTE_INVOLUCRADO` |
| **GAP-02** | Actas | Permite seguir iterando un Acta que ya está en estado `Caratulada`. | Permitir iteraciones **únicamente antes de caratular** (`Labrada / Registrada` o `Iterada / Rectificada`). La última iteración es la caratulada; luego el Acta queda congelada definitivamente. | `001_ActaConstatacion_v2.md` (`RF-AC-13`, `RF-AC-15`) |
| **GAP-03** | Sanciones / Documentos | Al elegir `Resolución` en `+ Nueva entrada` no despliega el bloque estructurado de Sentencia ni existe fijación previa de UEC, costos operativos, sanciones no monetarias ni reincidencia/descuento por artículo. | Permitir a `Juez` / `Admin` fijar por artículo UEC (`[min..max]` o `0` UEC), Recargo por Reincidencia `%` y Descuento `%` (con motivos si $> 0$), múltiples costos operativos y sanciones no monetarias tanto **antes de la sentencia** (con bloque **Detalle de Liquidación**) como **precargado en `Sentencia / Resolución`**. Mantener **Pago Voluntario (-30%)** fuera de `+ Nueva Entrada` (con exclusión por artículo reincidente Art. 50 y transición automática a `Allanado`). | `015_SancionesPorExpediente_v2.md`, `013_Documentos_v2.md` (`RF-DOCV2-04`, `RF-DOCV2-07`) |
| **GAP-04** | Expedientes | No existe botón/modal para cambiar manualmente el Estado Procesal (solo hay botón fijo `Pasar a Pasa a Despacho` y botón fijo `Pasar a Archivo Definitivo`). | Reemplazar por acción dedicada **Cambiar Estado** (9 estados procesales base incluyendo `Allanado`, convirtiendo `Pendiente de revisión` en un marcador referencial `Requiere revisión`) con motivo obligatorio, confirmación **"¿Está seguro?"** y flujo de **2 ventanas encadenadas para `Archivo Definitivo`** (Advertencia Sentencia/Allanado → Causal Art. 38 + solo lectura). | `011_Expediente_v2.md` (`RF-EXP-14`, `RF-EXP-15`, `RF-EXP-18`) |
| **GAP-05** | Expedientes | Usa concepto "Custodia" con selector `Mesa / Área / Usuario` e input libre de Mesa. | Reemplazar por catálogo único **`AREA`** (`Pase de Área`) usando desplegable único de `AREA` en estado `Alta` (obligatorio, iniciando en *Mesa de Entrada*) + campo **Responsable** opcional + motivo obligatorio. *(Separación futura Ubicación vs. Área reservada en `EV-02`.)* | `011_Expediente_v2.md` (`RF-EXP-13`), `006_Areas.md` |
| **GAP-06** | Expedientes / BD | No existe pestaña ni almacenamiento de **Versionados** (imágenes estáticas) por cambios sustantivos. | Implementar `VERSION_EXPEDIENTE` (Opción A: Apertura, Bloque Editable, Recaratulación y Sanciones/Liquidación) con snapshot inmutable enlazado obligatoriamente al Movimiento origen (`id_tramite_expediente`). | `011_Expediente_v2.md` (`RF-EXP-10`), `modelo_relacional_bd_v2.md` |

### Prioridad MEDIA (Reglas de negocio y fricción operativa)

| ID | Módulo | Comportamiento Actual en `stage` | Comportamiento Requerido (V2) | Spec / BD de Referencia |
| :--- | :--- | :--- | :--- | :--- |
| **GAP-07** | Expedientes | El modal `Recaratular` solo pide `Motivo` sin mostrar la carátula; tras cambios no abre popup editable. | Abrir **popup de Recaratulación sugerida con texto editable** (aplicación opcional) tras guardar cambios en Bloque Editable, y mostrar siempre carátula actual + texto editable en el botón manual `Recaratular`. | `011_Expediente_v2.md` (`RF-EXP-07`, `RF-EXP-08`) |
| **GAP-08** | Documentos / Expedientes | No existe sugerencia de crear `Providencia` al modificar datos del expediente. | Tras guardar el Bloque Editable, sugerir de forma **no obligatoria** crear entrada `Providencia` precargada con `razon_cambio`. | `011_Expediente_v2.md` (`RF-EXP-09`), `013_Documentos_v2.md` (`RF-DOCV2-03`) |
| **GAP-09** | Actas | Al presionar `Caratular` pide `Custodia` (`Mesa / Área / Usuario`) y `Motivo`. | **Caratulación directa:** sin pedir custodia ni motivo; abre el Expediente automáticamente en estado `Caratulado` y área inicial `Mesa de Entrada` (`AREA`, habilitando edición de fecha y firma en iteraciones pre-caratulación). | `001_ActaConstatacion_v2.md` (`RF-AC-13`, `RF-AC-17`) |
| **GAP-10** | Actas | Incluye checkbox `"El inspector no es el del talonario"`. | Eliminar checkbox y aplicar **bloqueo estricto** si el Inspector Actuante no coincide con el titular del Talonario. | `001_ActaConstatacion_v2.md` (`RF-AC-04`) |
| **GAP-11** | Actas | `Notificación` es un desplegable cerrado de 5 opciones. | Convertir `notificacion_acto` en **campo de texto libre obligatorio** (dónde/cómo se notificó o dejó el acta). | `001_ActaConstatacion_v2.md` (`RF-AC-05`, `RF-AC-06`) |
| **GAP-12** | Actas / BD | En `Otros involucrados`, el campo `Rol` es un desplegable alimentado por tabla `Tipo_Rol_Involucrado`. | Cambiar `rol_involucrado` a **campo de texto libre obligatorio** y **desafectar la tabla `Tipo_Rol_Involucrado`** (manteniendo el bloque `Infractor` separado). | `001_ActaConstatacion_v2.md` (`RF-AC-10`), `modelo_relacional_bd_v2.md` |

### Prioridad UX / ORGANIZACIÓN DE PANTALLAS

| ID | Módulo | Comportamiento Actual en `stage` | Comportamiento Requerido (V2) | Spec de Referencia |
| :--- | :--- | :--- | :--- | :--- |
| **GAP-13** | Actas | El campo `Firma` es un desplegable (`Sin firma` / `Firmada`). | Cambiar a **checkbox booleano** (`acta_firmada`), manteniendo opcionales los datos del receptor aun si está marcado. | `001_ActaConstatacion_v2.md` (`RF-AC-07`) |
| **GAP-14** | Actas | El detalle del acta apila iteraciones e historial en una misma vista larga. | Separar el historial de auditoría y las iteraciones en una **pestaña dedicada a Historiales**. | `001_ActaConstatacion_v2.md` (`RF-AC-20`) |
| **GAP-15** | Expedientes | Custodia, Carátulas y Movimientos aparecen apilados verticalmente en la misma vista. | Organizar el Expediente en 2 pestañas superiores (**Detalle y Actuaciones** —con Historial unificado y filtro discreto de 5 opciones— y **Auditoría de Versiones**), con botón `Pase de Área` usando el catálogo único `AREA`. | `011_Expediente_v2.md` (`RF-EXP-12`, `RF-EXP-13`) |

---

## 2. Checklist de Verificación End-to-End en Próximo Despliegue de `stage` (Gherkin)

```gherkin
# language: es
Característica: Verificación integral de correcciones de stage (V2)

  Escenario: 01 - Flujo completo Acta (carga estricta + iteración previa + caratulación directa)
    Dado un formulario "En Blanco" asignado a un Inspector titular
    Cuando se valida bloqueo ante otro inspector, se carga notificación en texto libre obligatorio, firma en checkbox sin receptor y un involucrado con rol en texto libre
    Y se crea una iteración previa y luego se presiona "Caratular"
    Entonces se crea el Expediente directamente en "Mesa de Entrada" sin pedir custodia ni motivo
    Y el Acta queda congelada sin permitir nuevas iteraciones.

  Escenario: 02 - Flujo completo Expediente (Bloque Editable + Snapshot + Popup Carátula + Providencia opcional)
    Dado el Expediente abierto en "Mesa de Entrada"
    Cuando cualquiera de los 3 roles edita en lote Carátula, Presunto Infractor, Bien único, Artículos y Otros involucrados con razón obligatoria
    Entonces el Acta Original permanece intacta, se graba en Modificaciones, se crea una Versión estática en "Auditoría de Versiones", se ofrece Popup de Carátula editable (si aplica) y se sugiere opcionalmente una Providencia.

  Escenario: 03 - Flujo completo Sanciones Previas por Artículo, Detalle de Liquidación, Sentencia y Archivo Definitivo
    Dado el Expediente operado por "Juez de Faltas"
    Cuando fija UEC por artículo (incluyendo un artículo en 0 UEC), recargo por reincidencia % y descuento % por artículo con motivos, costos operativos y múltiples sanciones no monetarias
    Y luego abre "+ Nueva Entrada -> Sentencia / Resolución"
    Entonces el Detalle de Liquidación muestra el cálculo exacto por artículo y total en pesos más las sanciones adosadas, la Sentencia precarga todo automáticamente y genera un Snapshot en "Auditoría de Versiones"
    Y finalmente permite cambiar manualmente de estado hacia "Archivo Definitivo" desde "Cambiar Estado" con Causal Art. 38 y confirmación "¿Está seguro?".
```
