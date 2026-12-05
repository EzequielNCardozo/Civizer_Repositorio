# Especificación Funcional: 015 - Sanciones por Expediente, Fijación Previa y Liquidación (Versión 2 — Ajustes Stage)

**Proyecto:** Sistema de Gestión — Juzgado de Faltas (Comuna de Villa del Prado)  
**Documento:** `specs/v2_ajustes_stage/015_SancionesPorExpediente_v2.md`  
**Versión:** 2.1 (Ajustes funcionales sobre MVP — Aislada de `specs/015_SancionesPorExpediente.md`)  
**Fecha de creación:** 24/11/2026  
**Fecha de última modificación:** 04/12/2026  
**Marco Normativo de Referencia:** Resolución Comunal N° 10/26 — Creación de la Justicia de Faltas (Arts. 38, 39, 44, 48 y 50) y Anexo I: Código de Convivencia Ciudadana (Arts. 10, 15, 34, 36, 37 y 143: Escalas UEC, concurso de faltas, sanciones accesorias/no monetarias, costos operativos, reincidencias y pago voluntario).

---

## 1. Propósito y Resumen Funcional (QUÉ y POR QUÉ)

### 1.1. Qué se construye
Esta especificación V2 actualiza el **Módulo de Sanciones por Expediente y Liquidación** incorporando los criterios confirmados tras el relevamiento de `stage` y los ajustes normativos posteriores:
1. **Fijación Previa a la Sentencia por Artículo desde la Tabla de Infracciones / Sanciones:** Permite a `Juez de Faltas` y `Administrador` fijar y ajustar directamente en la sección de *Artículos e Infracciones / Sanciones* del Expediente (antes de dictar la Resolución/Sentencia):
   - Un monto fijo en **UEC por cada artículo activo**, validando el rango `[minimo_uec .. maximo_uec]` y **permitiendo `0` UEC** (absolución o aplicación exclusiva de sanción no monetaria).
   - Un **Recargo por Reincidencia en porcentaje (`%`) por artículo** (`>= 0%`), ingresado manualmente por el Juez/Administrador con **motivo obligatorio** cuando sea `> 0%` *(el cómputo automático de antecedentes pasa al evolutivo `EV-01` en [docs/evolutivos.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/evolutivos.md))*.
   - Un **Descuento en porcentaje (`0% .. 100%`) por artículo**, ingresado manualmente por el Juez/Administrador con **motivo obligatorio** cuando sea `> 0%` *(reemplaza el esquema anterior de descuento global)*.
   - Uno o múltiples **Costos Operativos Extras** en pesos (`concepto`, `cantidad`, `unidad_medida`, `costo_unitario_pesos` → `subtotal_pesos`).
   - Una o múltiples **Sanciones No Monetarias adicionales**.
2. **Bloque "Detalle de Liquidación":** Presenta permanentemente en la vista del Expediente el desglose completo por artículo (UEC, base en ARS, recargo por reincidencia en ARS, descuento en ARS, neto del artículo), la suma total de UEC, el subtotal de multas base, el total de recargos por reincidencia, el total de descuentos, el subtotal de multas neto, los costos operativos extras, el **Monto Total Liquidado en Pesos** y el listado adosado de todas las sanciones no monetarias vigentes.
3. **Precarga y Consolidación en `Sentencia / Resolución`:** Al cargar una entrada de tipo `Sentencia / Resolución` (`013_Documentos_v2.md`), el modal de Sentencia precarga los valores por artículo (UEC, reincidencia `%`, descuento `%`), costos operativos y sanciones no monetarias ya fijados en el Expediente (o permite definirlos en ese momento) y los consolida junto al fallo.
4. **Pago Voluntario (-30%) con Potestad por Artículo, Concurso (`0 UEC`), Costos Operativos y Transición a `Allanado`:** El **Pago Voluntario (-30%)** continúa operando como una **acción directa dentro de la sección de Artículos/Sanciones** (fuera del modal `+ Nueva entrada`), habilitada también para `Secretaria del Juzgado` mientras no exista un `Descargo` activo ni sentencia firme:
   - **Potestad por artículo (Arts. 37, 50 y 143):** Dentro del modal, el usuario puede elegir individualmente por cada artículo activo entre: (a) **`Aplicar -30%`** sobre el mínimo legal *(bloqueado si el artículo registra `porcentaje_reincidencia > 0%` por Art. 50)*, (b) **`Sin descuento (100%)`** *(liquida sin reducción —incluyendo recargo de reincidencia si existiera—)*, o (c) **`0 UEC (Concurso / Eximido — Art. 37)`** *(permitiendo dejar en `0 UEC` artículos absorbidos y aplicar la sanción más gravosa conforme las normas comunales)*.
   - **Costos Operativos Extras (Art. 50):** Se suman al **100%** (sin reducción del `-30%`) al total a abonar en Pago Voluntario conforme el Art. 50 (*"con más los gastos que se hubieran originado"*).
   - **Cambio automático de estado:** Al confirmar el Pago Voluntario, el Expediente pasa automáticamente al estado procesal **`Allanado`**.
5. **Integración con Versionado (`VERSION_EXPEDIENTE`):** Todo alta, modificación o baja lógica de montos UEC, recargos por reincidencia, descuentos por artículo, costos operativos, sanciones no monetarias o confirmación de pago voluntario genera un asiento en el Historial y un nuevo Snapshot estático en **`Auditoría de Versiones`**.

### 1.2. Por qué es necesario
Durante la sustanciación de una causa con múltiples artículos imputados, una persona puede ser reincidente en una infracción específica y no en otra, o corresponder una atenuación particular sobre un artículo sin alterar los costos operativos ejecutados por la Comuna. Aplicar tanto el **recargo por reincidencia (`%`)** como el **descuento (`%`) a nivel de cada artículo** otorga precisión jurídica (conforme Arts. 44, 48 y 50) y transparencia total en el **Detalle de Liquidación**, sin depender aún del motor automático de antecedentes (`EV-01`).

---

## 2. Alcance del MVP (V2) y Fuera de Alcance

### 2.1. Alcance Funcional (V2)
- Permitir a `Juez de Faltas` y `Administrador` fijar por cada artículo activo del Expediente (tanto previamente desde la sección de Infracciones/Sanciones como dentro del modal de `Sentencia / Resolución`):
  - **UEC fijadas**, validando `[minimo_uec .. maximo_uec]` o permitiendo exactamente `0` UEC.
  - **Recargo por Reincidencia (`%`, $\ge 0$)** con motivo obligatorio si es `> 0%`.
  - **Descuento (`%`, `0..100`)** con motivo obligatorio si es `> 0%`.
- Calcular el importe neto de cada artículo utilizando la UEC congelada del Expediente:
  1. `base_articulo_ars = unidades_uec_fijadas * valor_uec_congelado_ars`
  2. `monto_reincidencia_ars = base_articulo_ars * (porcentaje_reincidencia / 100)`
  3. `subtotal_con_reincidencia_ars = base_articulo_ars + monto_reincidencia_ars`
  4. `monto_descuento_ars = subtotal_con_reincidencia_ars * (porcentaje_descuento / 100)`
  5. `importe_neto_articulo_ars = subtotal_con_reincidencia_ars - monto_descuento_ars`
- Permitir a `Juez de Faltas` y `Administrador` agregar, editar y dar de Baja Lógica múltiples **Costos Operativos Extras** en pesos y múltiples **Sanciones No Monetarias adicionales** con seguimiento de cumplimiento (`Pendiente / En Curso`, `Cumplida`, `Incumplida`, `Baja`).
- Exhibir en el bloque **"Detalle de Liquidación"** la suma total de UEC, el subtotal de multas base en ARS, el total de recargos por reincidencia en ARS, el total de descuentos en ARS, el subtotal neto de multas, el subtotal de costos operativos extras, el **Monto Total Liquidado en Pesos** y el listado adosado de sanciones no monetarias.
- Mantener la acción directa **Pago Voluntario (-30%)** en la sección de Artículos/Sanciones (fuera de `+ Nueva entrada`) accesible para `Secretaria del Juzgado`, `Juez de Faltas` y `Administrador`, bloqueando el `-30%` sobre cada artículo con `porcentaje_reincidencia > 0%` (Art. 50) y transicionando automáticamente el expediente al estado **`Allanado`** al confirmar.
- Registrar toda operación en `AUDITORIA_SANCION_EXPEDIENTE`, en el Historial (`Modificaciones`) y generar un Snapshot estático en `VERSION_EXPEDIENTE` (`Auditoría de Versiones`).
- Bloquear toda escritura cuando el Expediente esté en `Archivo Definitivo`.

### 2.2. Fuera de Alcance
- Registro de pagos, cobros en Caja Comunal y planes de financiación en cuotas (`FF-03`).
- Consulta y cálculo automático de antecedentes/grados de reincidencia por DNI/CUIT (`EV-01` / `FF-02` en [docs/evolutivos.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/evolutivos.md)).

---

## 3. Requerimientos Funcionales (Notación EARS)

- **RF-SANV2-01 (Estado):** MIENTRAS un Expediente no se encuentre en `Archivo Definitivo`, EL SISTEMA habilitará únicamente a los roles `Juez de Faltas` y `Administrador` (tanto desde la sección de *Artículos e Infracciones / Sanciones* antes de la sentencia como desde el modal de `Sentencia / Resolución`) a fijar y editar por cada artículo activo las UEC, el porcentaje de recargo por reincidencia, el porcentaje de descuento, los Costos Operativos Extras y las Sanciones No Monetarias adicionales.
- **RF-SANV2-02 (No deseado):** SI un usuario con rol `Secretaria del Juzgado` intenta fijar o modificar montos UEC de sentencia/fijación previa, porcentajes de reincidencia o descuento por artículo, costos operativos, sanciones no monetarias o estados de cumplimiento, ENTONCES EL SISTEMA denegará la operación e informará falta de privilegios (conservando habilitada únicamente su acción de Pago Voluntario -30% mientras sea elegible).
- **RF-SANV2-03 (Ubicuo):** EL SISTEMA validará al fijar las `unidades_uec_base` de cada artículo activo en el Expediente que el valor ingresado cumpla alguna de las siguientes dos condiciones válidas: (a) se encuentre dentro del rango legal `[minimo_uec .. maximo_uec]` del artículo en `ARTICULO_INFRACCION`, o (b) sea exactamente igual a cero (`0`) para supuestos de absolución o aplicación exclusiva de sanción no monetaria.
- **RF-SANV2-04 (No deseado):** SI el usuario ingresa para un artículo una cantidad de UEC negativa, distinta de cero e inferior al `minimo_uec`, o superior al `maximo_uec`, ENTONCES EL SISTEMA rechazará el guardado e informará el rango legal permitido y la admisión de `0` UEC.
- **RF-SANV2-05 (Ubicuo):** EL SISTEMA calculará el importe base en pesos de cada artículo fijado utilizando de forma inmutable el valor congelado de UEC del Expediente (`base_articulo_ars = unidades_uec_fijadas * valor_uec_congelado_ars`).
- **RF-SANV2-06 (Opcional):** DONDE el `Juez de Faltas` o `Administrador` incorpore Costos Operativos Extras (`COSTO_OPERATIVO_EXPEDIENTE`) indicando `concepto`, `cantidad` (`> 0`), `unidad_medida` y `costo_unitario_pesos` (`> 0`), EL SISTEMA calculará `subtotal_pesos = cantidad * costo_unitario_pesos` y permitirá registrar múltiples renglones activos en el mismo Expediente sin aplicarles recargos por reincidencia ni descuentos de multa.
- **RF-SANV2-07 (Opcional):** DONDE el `Juez de Faltas` o `Administrador` incorpore Sanciones No Monetarias adicionales (`Clausura`, `Decomiso`, `Inhabilitación`, `Demolición`, `Remediación`, `Trabajo Comunitario`, `Apercibimiento`, `Otra`), EL SISTEMA permitirá registrar múltiples sanciones no monetarias activas por Expediente, cada una con su descripción/alcance, plazo y estado de cumplimiento (`Pendiente / En Curso`, `Cumplida`, `Incumplida`, `Baja`).
- **RF-SANV2-08 (Opcional):** DONDE el `Juez de Faltas` o `Administrador` aplique sobre un artículo activo un **Recargo por Reincidencia (`porcentaje_reincidencia >= 0`)** y/o un **Descuento (`porcentaje_descuento` entre `0.00` y `100.00`)**, EL SISTEMA exigirá ingresar obligatoriamente `motivo_reincidencia` si `porcentaje_reincidencia > 0` y `motivo_descuento` si `porcentaje_descuento > 0`, y calculará para dicho artículo: `monto_reincidencia_ars = base_articulo_ars * (porcentaje_reincidencia / 100)`, `subtotal_con_reincidencia_ars = base_articulo_ars + monto_reincidencia_ars`, `monto_descuento_ars = subtotal_con_reincidencia_ars * (porcentaje_descuento / 100)` e `importe_neto_articulo_ars = subtotal_con_reincidencia_ars - monto_descuento_ars`.
- **RF-SANV2-09 (No deseado):** SI el usuario ingresa para un artículo un `porcentaje_reincidencia < 0`, un `porcentaje_descuento < 0` o `> 100`, o intenta guardar un recargo o descuento mayor a `0` sin completar su motivo obligatorio respectivo, ENTONCES EL SISTEMA bloqueará el guardado e informará la validación incumplida.
- **RF-SANV2-10 (Ubicuo):** EL SISTEMA exhibirá en todo momento dentro de la tarjeta de Artículos e Infracciones del Expediente un bloque **"Detalle de Liquidación"** que muestre: (1) cada artículo activo con sus UEC fijadas, base ARS, recargo por reincidencia (`%`, `+ARS`, motivo), descuento (`%`, `-ARS`, motivo) e importe neto, (2) suma total de UEC y subtotal de multas base en ARS, (3) total de recargos por reincidencia en ARS, (4) total de descuentos por artículo en ARS, (5) subtotal neto de multas en ARS, (6) detalle y suma de costos operativos extras en ARS, (7) **Monto Total Liquidado en Pesos (`ARS`)**, y (8) listado adosado de todas las **Sanciones No Monetarias adicionales** vigentes.
- **RF-SANV2-11 (Dirigido por evento):** CUANDO un `Juez de Faltas` o `Administrador` abra el alta de `Sentencia / Resolución` (`013_Documentos_v2.md`), EL SISTEMA precargará automáticamente las UEC, recargos por reincidencia y descuentos fijados por artículo, los costos operativos y las sanciones no monetarias vigentes en el Expediente, permitiendo ajustarlos y consolidarlos en el acto de sentencia.
- **RF-SANV2-12 (Dirigido por evento):** CUANDO un usuario autorizado (`Secretaria del Juzgado`, `Juez de Faltas` o `Administrador`) accione el botón directo **Pago Voluntario (-30%)** desde la sección de Artículos/Sanciones (fuera del modal `+ Nueva entrada`) en un Expediente activo sin `Descargo` activo, sin Sentencia y no `Allanado`, EL SISTEMA habilitará la configuración **por artículo** dentro del modal de confirmación:
  - Por cada artículo activo, el usuario podrá elegir: (1) **`Aplicar -30%`** sobre el mínimo legal (`minimo_uec * 0.70 * valor_uec_congelado_ars`), (2) **`Sin descuento (100%)`** (`minimo_uec * (1 + porcentaje_reincidencia / 100) * valor_uec_congelado_ars`), o (3) **`0 UEC (Concurso / Eximido — Art. 37)`** (`$0`).
  - Para cada artículo activo con `porcentaje_reincidencia > 0`: EL SISTEMA **bloqueará la opción `Aplicar -30%` en ese artículo en particular** conforme al Art. 50, admitiendo únicamente `Sin descuento (100%)` o `0 UEC (Concurso Art. 37)`.
  - Si **todos** los artículos activos poseen `porcentaje_reincidencia > 0`, EL SISTEMA bloqueará el beneficio de reducción `-30%` informando la causal del Art. 50.
  - Los **Costos Operativos Extras** activos del expediente se sumarán al **100%** (sin reducción del 30%) al total de Pago Voluntario conforme al Art. 50.
  - Si transcurrieron más de 5 días hábiles desde la notificación, mostrará alerta informativa no bloqueante.
  - Al confirmar el Pago Voluntario, EL SISTEMA acreditará la liquidación (con al menos 1 artículo o costo con monto $> 0$ o confirmación expresa) y **cambiará automáticamente el estado del Expediente a `Allanado`**.
- **RF-SANV2-13 (Dirigido por evento):** CUANDO se cree, modifique, cambie de estado o dé de Baja Lógica (con motivo obligatorio, prohibida la baja física) una sanción monetaria (UEC, reincidencia o descuento por artículo), sanción no monetaria, costo operativo o confirmación de Pago Voluntario, EL SISTEMA recalculará inmediatamente el **Detalle de Liquidación**, asentará la auditoría en `AUDITORIA_SANCION_EXPEDIENTE` y en el Historial (`Modificaciones` / `Cambios de estado`), y generará automáticamente un nuevo Snapshot estático en `VERSION_EXPEDIENTE` (`Auditoría de Versiones`).
- **RF-SANV2-14 (No deseado):** SI el Expediente se encuentra en estado `Archivo Definitivo`, ENTONCES EL SISTEMA bloqueará toda alta, edición, cambio de estado de cumplimiento, aplicación de recargos/descuentos o Baja Lógica sobre sanciones y costos.

---

## 4. Matriz de Transición de Estados de la Sanción por Expediente (V2)

| Estado Origen | Disparador / Evento | Actor Autorizado | Estado Destino | Validaciones Clave |
| :--- | :--- | :--- | :--- | :--- |
| **`[ Nuevo ]`** | Confirmar **Pago Voluntario (-30%)** desde sección Artículos/Sanciones (fuera de Nueva Entrada). | Secretaria / Juez / Administrador | **`Pendiente / En Curso`** *(Expediente pasa automáticamente a **`Allanado`**)* | 1. Expediente no en `Archivo Definitivo`, sin `Descargo` activo, sin Sentencia y no `Allanado`.<br>2. Al menos 1 artículo activo sin reincidencia (`porcentaje_reincidencia == 0`).<br>3. Artículos con reincidencia `> 0%` excluidos de la reducción `-30%` (Art. 50).<br>4. Alerta informativa (no bloqueante) si pasaron > 5 días hábiles.<br>5. Cambia estado del Expediente a `Allanado`, registra en Historial y genera Snapshot en `VERSION_EXPEDIENTE`. |
| **`[ Nuevo ]`** | Fijar UEC, recargo por reincidencia `%` y/o descuento `%` por artículo (previa a sentencia o en Sentencia) y/o Sanción No Monetaria adicional. | Juez de Faltas / Administrador | **`Pendiente / En Curso`** | 1. Expediente no en `Archivo Definitivo`.<br>2. Monetaria: `unidades_uec_base == 0` o `minimo_uec <= unidades_uec_base <= maximo_uec`.<br>3. `porcentaje_reincidencia >= 0` y `0 <= porcentaje_descuento <= 100` con motivos obligatorios si `> 0`.<br>4. Recalcula **Detalle de Liquidación**, registra en Historial y genera Snapshot en `VERSION_EXPEDIENTE`. |
| **`Pendiente / En Curso`** | Modificar UEC, recargo por reincidencia `%`, descuento `%` por artículo, costos operativos o consolidar en Sentencia. | Juez de Faltas / Administrador | **`Pendiente / En Curso`** | 1. Expediente no en `Archivo Definitivo`.<br>2. Valida rangos UEC o `0`, porcentajes y motivos obligatorios por artículo.<br>3. Recalcula Detalle, graba auditoría, Historial y Snapshot. |
| **`Pendiente / En Curso`** | Registrar cumplimiento o incumplimiento de sanción no monetaria. | Juez de Faltas / Administrador | **`Cumplida`** / **`Incumplida`** | 1. Observación respaldatoria obligatoria.<br>2. Graba auditoría, Historial y Snapshot. |
| **`Pendiente / En Curso`** / **`Cumplida`** / **`Incumplida`** | Aplicar **Baja Lógica** a sanción o costo operativo. | Juez de Faltas / Administrador | **`Baja`** | 1. `motivo_baja` obligatorio (prohibida baja física).<br>2. Excluye del Detalle de Liquidación, recalcula Total Final, registra Historial y Snapshot. |

---

## 5. Modelado Visual (Mermaid.js)

### 5.1. Diagrama de Estados (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
    [*] --> Pendiente_En_Curso : Fijación previa por artículo / Sentencia o Pago Voluntario (-30% -> Exp. Allanado)
    Pendiente_En_Curso --> Pendiente_En_Curso : Ajuste UEC, Reincidencia % o Descuento % por artículo / Consolidación en Sentencia
    Pendiente_En_Curso --> Cumplida : Constatación de cumplimiento [Solo Juez / Admin]
    Pendiente_En_Curso --> Incumplida : Constatación de incumplimiento [Solo Juez / Admin]
    Incumplida --> Cumplida : Cumplimiento posterior [Solo Juez / Admin]
    Pendiente_En_Curso --> Baja : Baja Lógica con motivo obligatorio [Solo Juez / Admin]
    Cumplida --> Baja : Baja Lógica con motivo obligatorio [Solo Juez / Admin]
    Incumplida --> Baja : Baja Lógica con motivo obligatorio [Solo Juez / Admin]

    note right of Pendiente_En_Curso
        Reincidencia % y Descuento % aplican por artículo.
        Artículo con Reincidencia > 0% no admite -30% de Pago Voluntario (Art. 50).
        Cada cambio recalcula el Detalle de Liquidación y crea Snapshot en Auditoría de Versiones.
    end note
```

### 5.2. Diagrama de Secuencia: Fijación por Artículo, Detalle de Liquidación y Consolidación en Sentencia (`sequenceDiagram`)

```mermaid
sequenceDiagram
    autonumber
    actor Juez as Juez de Faltas / Administrador
    participant UI as Expediente (Infracciones / Sanciones y Detalle)
    participant San as Servicio Sanciones y Liquidación (V2)
    participant Ver as Historial y Auditoría de Versiones

    Note over Juez,Ver: Etapa 1 — Fijación previa por artículo antes de la Sentencia
    Juez->>UI: Art. 104: 100 UEC + Reincidencia 25% ("1ª reincidencia Art. 48")
    Juez->>UI: Art. 98: 40 UEC + Descuento 10% ("Atenuante primera falta")
    Juez->>UI: Agrega Costo Operativo ("Acarreo" 1 viaje x $20.000) y Sanción No Monetaria
    UI->>San: Valida rangos UEC (min..max o 0), porcentajes y motivos obligatorios por artículo
    San->>San: Calcula cada artículo individualmente (Base + Reincidencia - Descuento) y suma Costos Operativos
    San->>Ver: Registra Auditoría, Modificación en Historial y Snapshot en Auditoría de Versiones
    San-->>UI: Actualiza bloque "Detalle de Liquidación" con desglose completo y Total en Pesos

    Note over Juez,Ver: Etapa 2 — Dictado formal de Sentencia / Resolución
    Juez->>UI: Abre "+ Nueva Entrada" -> "Sentencia / Resolución"
    UI->>San: Precarga UEC, Reincidencia % y Descuento % por artículo, costos y sanciones no monetarias
    Juez->>UI: Confirma texto de sentencia y cambio a "Sentenciado"
    San->>Ver: Consolida liquidación en Sentencia + Historial + Snapshot
```

---

## 6. Casos de Uso (Plantilla Vertical Estricta)

### 6.1. CU-SANV2-01: Fijar Previamente UEC, Recargo por Reincidencia y Descuento por Artículo, Costos Operativos y Sanciones No Monetarias

| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 24/11/2026 |
| **Fecha de modificación** | 03/12/2026 |
| **Identificador** | CU-SANV2-01 |
| **Caso de Uso** | Fijar Previamente UEC, Recargo por Reincidencia y Descuento por Artículo, Costos Operativos y Sanciones No Monetarias |
| **Nombre** | Determinación progresiva de liquidación por artículo y visualización consolidada en Detalle antes de la Sentencia |
| **Actores** | Juez de Faltas, Administrador |
| **Pre-Condición** | 1. El actor inició sesión con rol `Juez de Faltas` o `Administrador`.<br>2. El Expediente no está en `Archivo Definitivo` y posee al menos un artículo activo y una `valor_uec_congelado_ars`. |
| **Identificación del Req. Funcional** | RF-SANV2-01, RF-SANV2-02, RF-SANV2-03, RF-SANV2-04, RF-SANV2-05, RF-SANV2-06, RF-SANV2-07, RF-SANV2-08, RF-SANV2-09, RF-SANV2-10, RF-SANV2-13, RF-SANV2-14 |
| **Objetivo** | Permitir al Juez o Administrador graduar por cada artículo las UEC (incluyendo `0` UEC), el recargo por reincidencia (`%`) y el descuento (`%`) con sus motivos obligatorios, cargar costos operativos extras y múltiples sanciones no monetarias antes de sentenciar, visualizando el cálculo consolidado en el **Detalle de Liquidación**. |
| **Descripción** | 1. El actor accede a la sección *Artículos e Infracciones / Sanciones* del Expediente y pulsa **Fijar / Liquidar**.<br>2. Para cada artículo activo, ingresa: (a) **UEC fijadas** dentro de `[minimo_uec .. maximo_uec]` o exactamente `0` UEC; (b) opcionalmente **Recargo por Reincidencia (`%`)** ($\ge 0$) con `motivo_reincidencia` obligatorio si `> 0`; y (c) opcionalmente **Descuento (`%`)** (`0..100`) con `motivo_descuento` obligatorio si `> 0`.<br>3. Opcionalmente, agrega uno o más renglones de **Costos Operativos Extras** (`concepto`, `cantidad`, `unidad_medida`, `costo_unitario_pesos`) y una o más **Sanciones No Monetarias adicionales**.<br>4. El actor confirma; el sistema calcula cada artículo (`Base + Reincidencia - Descuento`), suma los costos operativos sin afectarlos por recargos ni descuentos de multa, actualiza el **Detalle de Liquidación**, asienta el evento en el Historial (`Modificaciones`) y genera un Snapshot estático en `Auditoría de Versiones`. |
| **Alternativa** | **A1 (UEC fuera de rango y distinto de cero):** En el paso 2, si el monto ingresado es negativo, mayor al máximo o menor al mínimo sin ser `0`, el sistema rechaza el guardado e informa el rango legal (RF-SANV2-04).<br>**A2 (Recargo o descuento inválido o sin motivo):** En el paso 2, si `porcentaje_reincidencia < 0`, `porcentaje_descuento` está fuera de `0..100` o alguno es `> 0` sin su motivo obligatorio, el sistema bloquea el guardado (RF-SANV2-09).<br>**A3 (Usuario con rol Secretaria del Juzgado):** Si intenta editar montos UEC, reincidencia, descuento, costos o sanciones no monetarias, el sistema deniega la edición por falta de privilegios (RF-SANV2-02).<br>**A4 (Expediente en Archivo Definitivo):** Toda edición se encuentra bloqueada (RF-SANV2-14). |

---

### 6.2. CU-SANV2-02: Liquidar Pago Voluntario (-30%) por Artículo Elegible y Pasar a Estado Allanado

| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 24/11/2026 |
| **Fecha de modificación** | 03/12/2026 |
| **Identificador** | CU-SANV2-02 |
| **Caso de Uso** | Liquidar Pago Voluntario (-30%) por Artículo Elegible y Pasar a Estado Allanado |
| **Nombre** | Aplicación directa de Pago Voluntario (-30%) con exclusión de artículos reincidentes (Art. 50) y pase automático a Allanado |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | 1. El actor tiene sesión activa con un rol autorizado.<br>2. El Expediente no está en `Archivo Definitivo`, no posee `Descargo` activo, no tiene Sentencia firme ni se encuentra ya en estado `Allanado`.<br>3. Existe al menos un (1) artículo activo sin reincidencia (`porcentaje_reincidencia == 0`). |
| **Identificación del Req. Funcional** | RF-SANV2-05, RF-SANV2-10, RF-SANV2-12, RF-SANV2-13, RF-SANV2-14 |
| **Objetivo** | Permitir confirmar el allanamiento y liquidación de Pago Voluntario (-30% sobre el mínimo legal con UEC congelada únicamente para los artículos sin reincidencia según Art. 50), actualizando automáticamente el estado del Expediente a **`Allanado`**. |
| **Descripción** | 1. El actor pulsa el botón directo **Pago Voluntario (-30%)** en la sección de Artículos/Sanciones del Expediente.<br>2. El sistema verifica ausencia de Descargo activo; si transcurrieron más de 5 días hábiles desde la notificación, muestra un aviso informativo no bloqueante.<br>3. El sistema presenta el desglose artículo por artículo: aplica `-30%` sobre `minimo_uec * valor_uec_congelado_ars` a cada artículo sin reincidencia, y excluye del `-30%` a cualquier artículo que tenga `porcentaje_reincidencia > 0%` (indicando expresamente *"Sin reducción -30% por reincidencia — Art. 50"*).<br>4. El actor confirma; el sistema registra la liquidación de Pago Voluntario, **actualiza automáticamente el estado del Expediente a `Allanado`**, asienta el evento en el Historial y genera un nuevo Snapshot en `Auditoría de Versiones`. |
| **Alternativa** | **A1 (Bloqueo por Descargo activo):** Si existe al menos un `Descargo` en estado `Activo`, el botón queda bloqueado informando la causal (RF-SANV2-12).<br>**A2 (Todos los artículos activos poseen reincidencia > 0%):** El botón `Pago Voluntario (-30%)` queda bloqueado conforme al Art. 50 del Código (RF-SANV2-12).<br>**A3 (Cancelación tras aviso de 5 días hábiles vencidos):** Si el actor decide no otorgar el beneficio por plazo vencido, cancela la operación sin modificar el estado ni generar liquidación. |

---

## 7. Criterios de Aceptación (Notación Gherkin)

```gherkin
# language: es
Característica: Fijación previa de UEC, Reincidencia y Descuento por Artículo, Costos Operativos y Pago Voluntario a Allanado (V2)

  Antecedentes:
    Dado que el Expediente "00003/2026" está activo con una UEC congelada de "$1.000"
    Y posee imputados el "Art. 104" (rango 50 a 350 UEC) y el "Art. 98" (rango 20 a 100 UEC)

  Escenario: 01 - Fijación por artículo con Reincidencia en un artículo, Descuento en otro y Costo Operativo aparte
    Dado que el usuario inició sesión con rol "Juez de Faltas"
    Cuando fija "100 UEC" para el "Art. 104" con Recargo por Reincidencia del "25%" y motivo "1ª reincidencia Art. 48"
    Y fija "40 UEC" para el "Art. 98" con Descuento del "10%" y motivo "Atenuante por primera falta"
    Y agrega el costo operativo "Acarreo con grúa" de "1 viaje" a "$20.000"
    Entonces el sistema calcula para Art. 104: Base "$100.000", Reincidencia "+$25.000", Neto "$125.000"
    Y calcula para Art. 98: Base "$40.000", Descuento "-$4.000", Neto "$36.000"
    Y muestra en el "Detalle de Liquidación": Total UEC "140 UEC", Multas Base "$140.000", Recargos Reincidencia "+$25.000", Descuentos "-$4.000", Multas Neto "$161.000", Costos Operativos "$20.000" y Total en Pesos "$181.000"
    Y registra el evento en el Historial y crea una nueva versión estática en "Auditoría de Versiones".

  Escenario: 02 - Exclusión del descuento -30% de Pago Voluntario únicamente para el artículo con reincidencia (Art. 50)
    Dado que el Expediente "00004/2026" está en estado "Notificado" sin descargos activos
    Y posee el "Art. 104" con Reincidencia del "25%" y el "Art. 98" sin reincidencia ("0%")
    Cuando la "Secretaria del Juzgado" abre el modal "Pago Voluntario (-30%)"
    Entonces el sistema aplica la reducción del "-30%" únicamente al mínimo legal del "Art. 98"
    Y excluye del "-30%" al "Art. 104" informando "Sin reducción -30% por reincidencia (Art. 50)"
    Y al confirmar cambia automáticamente el estado del Expediente a "Allanado".

  Escenario: 03 - Bloqueo total de Pago Voluntario cuando todos los artículos activos tienen reincidencia
    Dado que todos los artículos activos del Expediente "00004/2026" poseen un Recargo por Reincidencia mayor a "0%"
    Cuando cualquier usuario consulta la tarjeta de Artículos e Infracciones
    Entonces el botón "Pago Voluntario (-30%)" permanece bloqueado informando la restricción del Art. 50.

  Escenario: 04 - Rechazo al cargar recargo por reincidencia o descuento mayor a 0 sin motivo
    Dado que el "Juez de Faltas" ingresa un Recargo por Reincidencia del "25%" en el "Art. 104" dejando vacío el motivo
    Cuando intenta guardar la liquidación
    Entonces el sistema rechaza el guardado exigiendo completar el motivo obligatorio del artículo.

  Escenario: 05 - Precarga automática en Sentencia / Resolución de la liquidación por artículo
    Dado que el "Juez de Faltas" ya fijó previamente los montos UEC, recargos por reincidencia y descuentos por artículo en "00003/2026"
    Cuando abre "+ Nueva Entrada" y selecciona "Sentencia / Resolución"
    Entonces el bloque de Sentencia precarga exactamente las UEC, porcentajes de reincidencia, porcentajes de descuento, costos operativos y sanciones no monetarias ya fijadas.
```
