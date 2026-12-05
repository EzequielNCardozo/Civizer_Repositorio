# Especificación Funcional: 013 - Módulo de Documentos / Entradas al Expediente (Versión 2 — Ajustes Stage)

**Proyecto:** Sistema de Gestión — Juzgado de Faltas (Comuna de Villa del Prado)  
**Documento:** `specs/v2_ajustes_stage/013_Documentos_v2.md`  
**Versión:** 2.1 (Ajustes funcionales sobre MVP — Aislada de `specs/013_Documentos.md`)  
**Fecha de creación:** 24/11/2026  
**Fecha de última modificación:** 05/12/2026  
**Marco Normativo de Referencia:** Resolución Comunal N° 10/26 — Anexo I: Código de Convivencia Ciudadana (Sustanciación, foliatura, providencias, descargos, resoluciones y recursos).

---

## 1. Propósito y Resumen Funcional (QUÉ y POR QUÉ)

### 1.1. Qué se construye
Esta especificación V2 actualiza el **Módulo de Documentos / Entradas al Expediente** (`DOCUMENTO_EXPEDIENTE`) incorporando las definiciones relevadas en `stage` y los ajustes posteriores:
1. **Catálogo Cerrado de 9 Categorías Documentales (Nombres Descriptivos):** Estandariza formalmente los 9 tipos de entrada separando `Decreto` de `Providencia`: `Carátula`, `Descargo`, `Cédula de Notificación`, `Decreto`, `Providencia`, `Sentencia / Resolución`, `Recurso / Apelación`, `Constancia` y `Otro`.
2. **Transición Automática sin Preguntas al Ingresar `Descargo`:** Al incorporar una entrada documental activa de categoría **`Descargo`** en un expediente en estado `Caratulado` o `Notificado`, el sistema **cambia automáticamente el estado del Expediente a `En Descargo` sin pedir confirmación** y bloquea automáticamente el Pago Voluntario (-30%). Si el expediente ya se encuentra en `Sentenciado` o instancia posterior, registra la entrada manteniendo el bloqueo de Pago Voluntario sin retroceder la sentencia.
3. **Providencia Sugerida (No Obligatoria) desde el Bloque Editable:** Define el flujo mediante el cual, tras confirmar cambios en el Bloque Editable del Expediente (`011_Expediente_v2.md`), el sistema ofrece incorporar una `Providencia` precargada con la razón de cambio y la próxima foja libre, quedando a decisión del usuario aceptarla u omitirla.
4. **Acoplamiento de `Sentencia / Resolución` con Liquidación por Artículo:** Al seleccionar la categoría `Sentencia / Resolución` en `+ Nueva Entrada`, el sistema habilita el bloque estructurado de Sentencia precargando las UEC, recargos por reincidencia (`%`) y descuentos (`%`) fijados por artículo, costos operativos y sanciones no monetarias (`015_SancionesPorExpediente_v2.md`), permitiendo consolidarlos a `Juez de Faltas` y `Administrador`.
5. **Separación Explícita de Pago Voluntario (-30%) y Pase de Área:** Confirma que tanto **Pago Voluntario (-30%)** (en la tarjeta de Artículos/Sanciones) como **Pase de Área** (botón dedicado debajo de `+ Nueva Entrada`) permanecen fuera del menú `+ Nueva Entrada`.
6. **Baja Lógica Exclusiva de Entradas Documentales:** Ratifica que únicamente las **Entradas Documentales activas** admiten Baja Lógica (con liberación de fojas reutilizables); los cambios de estado, pases y modificaciones son inmutables y no poseen botón de Baja Lógica.

### 1.2. Por qué es necesario
Evitar preguntas redundantes al ingresar un `Descargo` elimina fricción y errores operativos en Mesa de Entrada; separar `Providencia` de `Decreto` permite respaldar documentalmente ediciones de bloque; y acoplar `Sentencia / Resolución` con la liquidación por artículo (UEC, reincidencia `%` y descuento `%`) elimina la doble carga y garantiza consistencia de cálculos.

---

## 2. Alcance del MVP (V2) y Fuera de Alcance

### 2.1. Alcance Funcional (V2)
- Incorporar entradas documentales foliadas (`foja_desde..foja_hasta`) sin solapamiento bajo las 9 categorías cerradas: `Carátula`, `Descargo`, `Cédula de Notificación`, `Decreto`, `Providencia`, `Sentencia / Resolución`, `Recurso / Apelación`, `Constancia` y `Otro`.
- Sugerir automáticamente la próxima foja libre y permitir reutilizar rangos liberados por entradas en estado `Baja`.
- Ejecutar el pase **automático sin preguntar** a estado `En Descargo` y el bloqueo de Pago Voluntario (-30%) al incorporar una entrada `Descargo` en un expediente `Caratulado` o `Notificado`.
- Admitir la invocación opcional (no obligatoria) del alta de `Providencia` desde la edición en bloque del Expediente, precargando la `razon_cambio` como base del texto.
- Integrar el alta de categoría `Sentencia / Resolución` con el formulario estructurado de Sentencia y Liquidación por artículo (`015_SancionesPorExpediente_v2.md`) para `Juez de Faltas` y `Administrador`, proponiendo en el mismo acto el cambio de estado a `Sentenciado`.
- Mantener la Baja Lógica exclusiva para Entradas Documentales (liberando fojas y reactivando Pago Voluntario si era el último `Descargo` activo) y el bloqueo total en `Archivo Definitivo`.

### 2.2. Fuera de Alcance
- Liquidación de **Pago Voluntario (-30%)** dentro del modal `+ Nueva Entrada` (opera directamente en la sección de Artículos/Sanciones en `015_SancionesPorExpediente_v2.md`).
- **Pase de Área** dentro del desplegable `+ Nueva Entrada` (opera desde su botón dedicado en cabecera en `011_Expediente_v2.md`).
- Gestión física de archivos adjuntos binarios (`014_ArchivosAdjuntos.md`) y administración del catálogo de plantillas (`012_Plantillas.md`).

---

## 3. Requerimientos Funcionales (Notación EARS)

- **RF-DOCV2-01 (Ubicuo):** EL SISTEMA clasificará toda entrada documental de `DOCUMENTO_EXPEDIENTE` dentro del enumerado cerrado de 9 categorías: `Carátula`, `Descargo`, `Cédula de Notificación`, `Decreto`, `Providencia`, `Sentencia / Resolución`, `Recurso / Apelación`, `Constancia` u `Otro`, admitiendo generación con archivo adjunto, texto libre o plantilla (`012_Plantillas.md`).
- **RF-DOCV2-02 (Ubicuo):** EL SISTEMA sugerirá automáticamente el próximo rango de fojas libre en `foja_desde` y `foja_hasta`, bloqueará cualquier solapamiento con otra entrada en estado `Activo` del mismo expediente, y permitirá reutilizar fojas liberadas por entradas en estado `Baja`.
- **RF-DOCV2-03 (Opcional):** DONDE el usuario haya confirmado una modificación del Bloque Editable del Expediente (`011_Expediente_v2.md`) y acepte la sugerencia no obligatoria de crear una `Providencia`, EL SISTEMA abrirá el formulario de nueva entrada preseleccionando `tipo_categoria = Providencia`, la próxima foja libre y el texto precargado con la `razon_cambio`, permitiendo editarlo o aplicar una plantilla antes de confirmar.
- **RF-DOCV2-04 (Dirigido por evento):** CUANDO un usuario con rol `Juez de Faltas` o `Administrador` seleccione `tipo_categoria = Sentencia / Resolución` en el modal de Nueva Entrada (o acceda desde el atajo `Sentencia`), EL SISTEMA desplegará de forma integrada el bloque estructurado de **Sentencia y Liquidación** (`015_SancionesPorExpediente_v2.md`) precargando las UEC, porcentajes de reincidencia y porcentajes de descuento fijados por artículo, costos operativos y sanciones no monetarias ya cargados en el expediente (o permitiendo definirlos en ese paso), junto con el texto de sentencia y la casilla de propuesta de cambio de estado a `Sentenciado`.
- **RF-DOCV2-05 (No deseado):** SI un usuario con rol `Secretaria del Juzgado` selecciona `tipo_categoria = Sentencia / Resolución`, ENTONCES EL SISTEMA permitirá cargar la pieza documental referencial o texto/archivo de resolución, pero mantendrá bloqueada/solo lectura la fijación o modificación de UEC, recargos por reincidencia, descuentos por artículo, costos operativos y sanciones no monetarias (exclusivos de `Juez de Faltas` y `Administrador`).
- **RF-DOCV2-06 (Dirigido por evento):** CUANDO se incorpore una entrada activa de categoría **`Descargo`**, EL SISTEMA activará automáticamente `bloqueo_pago_voluntario_por_descargo = Verdadero` y, **si el Expediente se encuentra en estado `Caratulado` o `Notificado`, cambiará automáticamente el estado procesal a `En Descargo` sin requerir confirmación adicional**; si el Expediente ya se encuentra en `Sentenciado` o un estado posterior, registrará la entrada y mantendrá el bloqueo sin retroceder la sentencia. Si todas las entradas de categoría `Descargo` del expediente pasan a `Baja` lógica, EL SISTEMA levantará automáticamente el bloqueo de Pago Voluntario.
- **RF-DOCV2-07 (Ubicuo):** EL SISTEMA mantendrá las acciones de **Pago Voluntario (-30%)** y **Pase de Área** fuera del menú/modal `+ Nueva Entrada`.
- **RF-DOCV2-08 (Dirigido por evento):** CUANDO se edite una entrada documental activa, se actualice/rectifique el estado de una cédula, se incorpore/edite/dé de baja lógica un adjunto sobre una entrada, o se aplique **Baja Lógica** a una entrada documental activa ingresando `motivo_baja` obligatorio, EL SISTEMA persistirá la operación (liberando fojas reutilizables en caso de Baja Lógica), registrará la auditoría inmutable indicando siempre el **nombre del usuario autor** (nunca el rol) en el Historial (categoría `Modificaciones`) y generará automáticamente una nueva versión en **`Auditoría de Versiones`** (`VERSION_EXPEDIENTE`, `011_Expediente_v2.md`) indicando el tipo de cambio (`Edición de Entrada`, `Adjunto en Entrada` o `Baja Lógica de Entrada`) junto con una **snapshot inmutable de la versión anterior del documento** (`snapshot_entrada_anterior`). La Baja Lógica se aplicará **exclusivamente a Entradas Documentales** y no a eventos de Cambio de Estado, Pases o Modificaciones.
- **RF-DOCV2-10 (Ubicuo):** EL SISTEMA ubicará las acciones operativas de cada tarjeta de Entrada Documental activa —**`Editar`**, **`Adjuntar`** y **`Dar de baja lógica`**— en la **parte inferior izquierda** mediante botones únicamente icónicos con tooltip descriptivo al pasar el cursor por encima.
- **RF-DOCV2-09 (No deseado):** SI el Expediente se encuentra en `Archivo Definitivo`, ENTONCES EL SISTEMA bloqueará el alta, edición o Baja Lógica de cualquier entrada documental.

---

## 4. Matriz de Transición de Estados de la Entrada Documental (V2)

| Estado Origen | Disparador / Evento | Actor Autorizado | Estado Destino | Validaciones Clave |
| :--- | :--- | :--- | :--- | :--- |
| **`[ Nuevo ]`** | Incorporar entrada manual, desde plantilla, `Providencia` sugerida, `Descargo` o `Sentencia / Resolución`. | Secretaria / Juez / Administrador *(Liquidación en `Sentencia / Resolución`: solo Juez / Admin)* | **`Activo`** | 1. Expediente no en `Archivo Definitivo`.<br>2. Categoría válida del enumerado de 9 tipos.<br>3. Rango `[foja_desde..foja_hasta]` válido y sin solapamiento con entradas activas.<br>4. Si es `Descargo`: bloquea Pago Voluntario y **pasa automáticamente a `En Descargo` sin preguntar** desde `Caratulado`/`Notificado`.<br>5. Si es `Sentencia / Resolución` con liquidación: consolida UEC/reincidencia/descuento por artículo, costos y sanciones no monetarias, propone `Sentenciado` y genera Snapshot en `VERSION_EXPEDIENTE`. |
| **`Activo`** | Editar metadatos o rango de fojas. | Secretaria / Juez / Administrador | **`Activo`** | 1. Expediente no en `Archivo Definitivo`.<br>2. Sin solapamiento de fojas.<br>3. Recalcula bloqueo de Pago Voluntario si cambia hacia/desde `Descargo`.<br>4. Graba auditoría inmutable. |
| **`Activo`** | Solicitar Baja Lógica con `motivo_baja` obligatorio. | Secretaria / Juez / Administrador | **`Baja`** | 1. Expediente no en `Archivo Definitivo`.<br>2. Aplicable solo a Entradas Documentales.<br>3. Libera fojas ocupadas (reutilizables) y recalcula bloqueo de Pago Voluntario si era `Descargo`.<br>4. Prohibida eliminación física. |
| **`Baja`** | Intento de edición o borrado físico. | Cualquier Actor | **`Baja`** *(Bloqueado)* | 1. Constancia histórica inmutable. |

---

## 5. Modelado Visual (Mermaid.js)

### 5.1. Diagrama de Estados (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
    [*] --> Activo : Alta manual, plantilla, Providencia sugerida, Descargo (auto En Descargo) o Sentencia / Resolución
    Activo --> Activo : Edición auditada de metadatos / fojas sin solapamiento
    Activo --> Baja : Baja Lógica con motivo obligatorio (Libera fojas reutilizables y recalcula bloqueo Descargo)

    note right of Activo
        9 Categorías V2: Carátula, Descargo, Cédula de Notificación,
        Decreto, Providencia, Sentencia / Resolución,
        Recurso / Apelación, Constancia, Otro.
    end note
```

### 5.2. Diagrama de Secuencia: Descargo Automático, Providencia Sugerida y Sentencia / Resolución (`sequenceDiagram`)

```mermaid
sequenceDiagram
    autonumber
    actor Usuario as Secretaria / Juez / Administrador
    participant Exp as Expediente (V2)
    participant Doc as Módulo Documentos (V2)
    participant San as Módulo Sanciones (V2)
    participant Ver as Auditoría de Versiones

    Note over Usuario,Ver: Flujo A — Entrada "Descargo" con pase automático sin preguntar
    Usuario->>Doc: Carga entrada categoría "Descargo" en expediente "Notificado"
    Doc->>Exp: Cambia estado automáticamente a "En Descargo" y bloquea Pago Voluntario (-30%)

    Note over Usuario,Ver: Flujo B — Providencia sugerida (no obligatoria) tras Bloque Editable
    Exp-->>Usuario: Sugiere crear "Providencia" precargada con razon_cambio
    opt Usuario acepta generar Providencia
        Usuario->>Doc: Confirma fojas sugeridas y texto de Providencia
        Doc->>Doc: Valida no solapamiento y persiste DOCUMENTO_EXPEDIENTE (tipo = Providencia)
    end

    Note over Usuario,Ver: Flujo C — Nueva Entrada "Sentencia / Resolución" (Juez / Admin)
    Usuario->>Doc: Selecciona "+ Nueva Entrada" -> "Sentencia / Resolución"
    Doc->>San: Consulta UEC, reincidencia % y descuento % por artículo, costos y sanciones no monetarias
    San-->>Doc: Retorna liquidación precargada
    Usuario->>Doc: Revisa/ajusta liquidación por artículo, redacta fallo y confirma "Sentenciado"
    Doc->>San: Consolida liquidación y calcula Total en Pesos
    Doc->>Ver: Registra entrada foliada y genera nuevo Snapshot en VERSION_EXPEDIENTE
```

---

## 6. Casos de Uso (Plantilla Vertical Estricta)

### 6.1. CU-DOCV2-01: Incorporar Providencia Sugerida tras Edición del Bloque Editable

| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 24/11/2026 |
| **Fecha de modificación** | 03/12/2026 |
| **Identificador** | CU-DOCV2-01 |
| **Caso de Uso** | Incorporar Providencia Sugerida tras Edición del Bloque Editable |
| **Nombre** | Alta opcional y asistida de Providencia foliada vinculada a un cambio del expediente |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | 1. El actor acaba de confirmar un cambio en el Bloque Editable del Expediente (`CU-EXPV2-01`) con `razon_cambio` registrada.<br>2. El Expediente no está en `Archivo Definitivo`. |
| **Identificación del Req. Funcional** | RF-DOCV2-01, RF-DOCV2-02, RF-DOCV2-03, RF-DOCV2-09 |
| **Objetivo** | Facilitar la foliatura de una `Providencia` que deje constancia documental de las modificaciones realizadas al bloque del expediente, manteniendo su generación como opcional. |
| **Descripción** | 1. Al finalizar la edición del Bloque Editable (y la eventual recaratulación), el sistema muestra la sugerencia *"¿Crear entrada documental de Providencia?"*.<br>2. Si el actor acepta, el sistema abre el formulario de Nueva Entrada con `tipo_categoria = Providencia`, `foja_desde` y `foja_hasta` sugeridos correlativamente y el campo de texto precargado con la `razon_cambio`.<br>3. El actor ajusta el título, fojas, texto o plantilla (o adjunta archivo) y confirma.<br>4. El sistema valida la no superposición de fojas contra entradas activas, persiste el registro en `DOCUMENTO_EXPEDIENTE` con estado `Activo` y lo muestra como tarjeta documental en el Historial. |
| **Alternativa** | **A1 (Actor omite generar la Providencia):** En el paso 1, si el actor declina la sugerencia, el sistema cierra el aviso manteniendo intactos los cambios del Bloque Editable y la nueva Versión estática (RF-DOCV2-03).<br>**A2 (Solapamiento de fojas):** En el paso 4, si el actor modificó manualmente el rango de fojas y colisiona con una entrada activa, el sistema rechaza el guardado indicando la foja ocupada (RF-DOCV2-02). |

---

### 6.2. CU-DOCV2-02: Registrar Entrada Documental de Tipo Sentencia / Resolución Integrada con Liquidación por Artículo

| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 24/11/2026 |
| **Fecha de modificación** | 03/12/2026 |
| **Identificador** | CU-DOCV2-02 |
| **Caso de Uso** | Registrar Entrada Documental de Tipo Sentencia / Resolución Integrada con Liquidación por Artículo |
| **Nombre** | Alta foliada de Sentencia / Resolución consolidando UEC, reincidencia y descuento por artículo, costos y sanciones |
| **Actores** | Juez de Faltas, Administrador *(Secretaria del Juzgado solo pieza referencial sin fijación de sanciones)* |
| **Pre-Condición** | 1. El usuario posee sesión autenticada.<br>2. El Expediente está activo (no en `Archivo Definitivo`) y posee al menos un artículo activo. |
| **Identificación del Req. Funcional** | RF-DOCV2-01, RF-DOCV2-02, RF-DOCV2-04, RF-DOCV2-05, RF-DOCV2-07, RF-DOCV2-09 |
| **Objetivo** | Incorporar la `Sentencia / Resolución` en el índice foliado del expediente consolidando en el mismo acto las UEC, porcentajes de reincidencia y descuento por artículo, costos operativos, sanciones no monetarias, texto del fallo y propuesta de cambio a `Sentenciado`. |
| **Descripción** | 1. El actor selecciona `+ Nueva Entrada` y elige `Sentencia / Resolución` (o el atajo `Sentencia`).<br>2. El sistema sugiere el rango de fojas libres y, para `Juez de Faltas` o `Administrador`, despliega el bloque estructurado de **Sentencia y Liquidación** precargado con las UEC, recargos por reincidencia y descuentos por artículo, costos operativos y sanciones no monetarias previamente fijados.<br>3. El actor revisa o ajusta los valores por artículo (validando `[min..max]` o `0` UEC y motivos obligatorios cuando reincidencia o descuento sean `> 0%`), costos operativos, sanciones no monetarias y el texto del fallo.<br>4. El sistema actualiza el **Detalle de Liquidación** con el Total Final en pesos y propone marcar el cambio de estado a `Sentenciado`.<br>5. El actor confirma; el sistema persiste la entrada foliada `Sentencia / Resolución`, consolida la liquidación (`015_SancionesPorExpediente_v2.md`), actualiza el estado si fue aceptado y genera un Snapshot en `Auditoría de Versiones`. |
| **Alternativa** | **A1 (Usuario con rol Secretaria del Juzgado):** En el paso 2, el sistema mantiene bloqueada/solo lectura la edición de sanciones, UEC, reincidencia, descuento y costos, permitiendo únicamente cargar la pieza documental referencial en `Nueva entrada` (RF-DOCV2-05).<br>**A2 (UEC fuera de rango legal o falta de motivo en reincidencia/descuento > 0):** El sistema bloquea la confirmación e informa el error de validación.<br>**A3 (Solapamiento de fojas):** Si las fojas elegidas colisionan con una entrada activa, el sistema rechaza el guardado (RF-DOCV2-02). |

---

## 7. Criterios de Aceptación (Notación Gherkin)

```gherkin
# language: es
Característica: Gestión de Entradas Documentales V2 (Descargo automático, Providencia sugerida y Sentencia integrada por artículo)

  Escenario: 01 - Pase automático a En Descargo sin preguntar al cargar un Descargo en expediente Notificado
    Dado que el Expediente "00004/2026" se encuentra en estado "Notificado" con Pago Voluntario (-30%) disponible
    Cuando la "Secretaria del Juzgado" carga una entrada documental de categoría "Descargo"
    Entonces el sistema no muestra pregunta de confirmación de estado
    Y al guardar cambia automáticamente el estado del Expediente a "En Descargo" y bloquea el Pago Voluntario (-30%).

  Escenario: 02 - Aceptación de Providencia sugerida tras editar el Bloque Editable
    Dado que el usuario confirmó un cambio en el Bloque Editable del Expediente "00003/2026" con la razón "Se corrige titularidad por informe catastral"
    Cuando el usuario acepta la sugerencia no obligatoria de generar una Providencia
    Entonces el sistema abre el alta documental con categoría "Providencia", próxima foja libre y el texto precargado con la razón de cambio
    Y al confirmar registra la Providencia en el Historial como tarjeta documental con Baja Lógica habilitada.

  Escenario: 03 - Reutilización de fojas tras Baja Lógica de una entrada documental
    Dado que una entrada documental activa ocupa las fojas "19 a 20" del Expediente "00003/2026"
    Cuando el usuario ejecuta "Dar de Baja Lógica" sobre esa entrada ingresando un motivo obligatorio
    Entonces la entrada queda marcada como "Baja" sin eliminarse físicamente
    Y el rango de fojas "19 a 20" queda liberado y habilitado para utilizarse en una nueva entrada documental.

  Escenario: 04 - Carga de Sentencia / Resolución precargando UEC, reincidencia y descuento por artículo
    Dado que el "Juez de Faltas" ya fijó previamente en "00003/2026" "100 UEC" y "25%" de reincidencia en el Art. 104 y "40 UEC" con "10%" de descuento en el Art. 98
    Cuando abre "+ Nueva Entrada" y selecciona "Sentencia / Resolución"
    Entonces el bloque de Sentencia precarga exactamente esos valores por artículo y el Total en Pesos actualizado.

  Escenario: 05 - Restricción de fijación de sanciones en Sentencia / Resolución para Secretaria del Juzgado
    Dado que el usuario ha iniciado sesión con rol "Secretaria del Juzgado"
    Cuando abre "+ Nueva Entrada" y selecciona categoría "Sentencia / Resolución"
    Entonces puede adjuntar o registrar la entrada documental foliada
    Pero mantiene deshabilitada la edición de UEC, recargos por reincidencia, descuentos por artículo, costos operativos y sanciones no monetarias.
```
