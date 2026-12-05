# Especificación Funcional: 011 - Módulo Core Procesal de Expedientes (Versión 2 — Ajustes Stage)

**Proyecto:** Sistema de Gestión — Juzgado de Faltas (Comuna de Villa del Prado)  
**Documento:** `specs/v2_ajustes_stage/011_Expediente_v2.md`  
**Versión:** 2.1 (Ajustes funcionales sobre MVP — Aislada de `specs/011_Expediente.md`)  
**Fecha de creación:** 24/11/2026  
**Fecha de última modificación:** 04/12/2026  
**Marco Normativo de Referencia:** Resolución Comunal N° 10/26 — Creación de la Justicia de Faltas y Anexo I: Código de Convivencia Ciudadana (Arts. 10 a 50: Apertura, sustanciación, descargo, allanamiento, sentencia, recurso, procuración y archivo definitivo del Art. 38 y 39).

---

## 1. Propósito y Resumen Funcional (QUÉ y POR QUÉ)

### 1.1. Qué se construye
Esta especificación V2 actualiza el **Módulo Core Procesal de Expedientes** para resolver las inconsistencias relevadas en `stage` y desacoplar completamente la gestión del Expediente respecto del Acta Original congelada:
1. **Edición en Bloque Unificada dentro del Expediente:** Habilita a los tres roles (`Secretaria del Juzgado`, `Juez de Faltas` y `Administrador`) a modificar en lote, desde un único botón **`Editar Datos del Expediente`** (eliminando los botones sueltos de `Recaratular` y `+ Agregar Involucrado`), los **Autos Caratulados**, el **Presunto Infractor**, el **Bien asociado único** (1 Vehículo y/o 1 Inmueble, sin múltiples bienes), los **Artículos e Infracciones** y **Otros involucrados** (rol en texto libre), exigiendo **Razón de cambio obligatoria** (`razon_cambio`).
2. **Popup de Recaratulación Sugerida (Editable y Opcional):** Ante cambios en el bloque que afecten Presunto Infractor, Bien o Artículos (sin haber editado manualmente la carátula en el formulario), ofrece una ventana con la nueva carátula autogenerada en texto editable para que el usuario la revise, edite y confirme solo si desea aplicarla.
3. **Providencia Sugerida (No Obligatoria):** Tras confirmar el bloque editable (y la eventual recaratulación), el sistema sugiere generar una entrada documental de tipo `Providencia` precargada con la razón del cambio, sin impedir guardar el cambio si el usuario decide omitirla.
4. **Impresión de Carátula Oficial del Expediente:** Incorpora un botón **`Imprimir Carátula`** directamente dentro del contenedor **Autos Caratulados** (habilitado en todos los estados, incluido `Archivo Definitivo`), generando el documento oficial de la **Comuna de Villa del Prado — Justicia Administrativa de Faltas (Juzgado Único)** con frente de Carátula (reflejando siempre los datos vigentes) y dorso con la planilla física **`CONTROL DE TRÁMITES`**.
5. **Versionado Estático del Expediente (`VERSION_EXPEDIENTE` — Pestaña `Auditoría de Versiones`):** Almacena una fotografía inmutable (*snapshot*) del contenido sustantivo del expediente (Carátula, Presunto Infractor, Bien asociado, Artículos, Otros involucrados y Sanciones/Liquidación) en la apertura (`Versión 1`) y en cada cambio sustantivo (Opción A).
6. **Área Unificada (`AREA`):** Sustituye el esquema de *Custodia (`Mesa / Área / Usuario`)* y la antigua tabla separada de ubicaciones por el catálogo maestro único **`AREA`** (`specs/006_Areas.md`, obligatorio, iniciando en **`Mesa de Entrada`**) acompañado de un campo **Responsable** opcional. Al realizar un **Pase de Área**, se indica únicamente el **Área** destino (la eventual separación futura entre *Ubicación Física* y *Área* queda reservada como evolutivo **`EV-02`** en `docs/evolutivos.md`).
7. **Catálogo de 9 Estados Procesales, Marcador `Requiere revisión` y Archivo Definitivo en 2 Pasos:** Retira `Pendiente de revisión` (y el antiguo `Pasa a Despacho`) del catálogo de estados procesales, convirtiéndolo en un **marcador referencial marcable/desmarcable (`requiere_revision` + `nota_revision` opcional)** que señala atención pendiente sin alterar el estado procesal ni bloquear el Pago Voluntario. Incorpora el estado **`Allanado`** (activado automáticamente al confirmar Pago Voluntario `-30%`) y consolida **`Archivo Definitivo`** dentro de **`Cambiar Estado`** mediante un **flujo de 2 ventanas encadenadas** (Ventana 1: advertencia normativa sobre requisito de Sentencia firme o Allanamiento + *"¿Está seguro?"* → Ventana 2: selección de causal Art. 38 + observación respaldatoria + confirmación irreversible).
8. **Organización Superior por Pestañas, Historial Unificado (Línea de Tiempo / Tabla) y Autofill de Padrones:** Ordena el detalle del Expediente en dos pestañas superiores —**`Detalle y Actuaciones`** (con bloques separados + **Historial de Actuaciones** unificado con conmutador `Línea de tiempo` / `Tabla`, jerarquía visual diferenciada y filtro discreto de 5 opciones) y **`Auditoría de Versiones`**, utilizando los padrones internos (`PERSONA`, `VEHICULO`, `INMUEBLE`) de forma silenciosa como servicio de verificación y *autofill* (sin menús ABM visibles al usuario en el MVP).

### 1.2. Por qué es necesario
Concentrar toda la modificación de datos sustantivos en un único formulario demarcado por bloques, proteger la inmutabilidad del Acta Original congelada, permitir imprimir la Carátula oficial para el legajo en papel, separar el estado procesal real del indicador referencial `Requiere revisión` y del Área (`AREA`), exigir doble validación para el Archivo Definitivo y respaldar cada modificación con `Auditoría de Versiones` garantiza agilidad operativa y seguridad jurídica completa.

---

## 2. Glosario de Dominio

Las definiciones base residen en [glosario.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/glosario.md). Se incorporan las siguientes definiciones específicas de V2:
- **Bloque Editable del Expediente:** Conjunto de datos sustantivos propios de la causa contravencional (*Autos Caratulados, Presunto Infractor, Bien asociado único, Artículos e Infracciones y Otros involucrados*) que pueden modificarse en lote dentro del Expediente sin alterar el Acta Original congelada, asistido por verificación/autofill silencioso desde los padrones internos.
- **Versionado del Expediente (`VERSION_EXPEDIENTE` — `Auditoría de Versiones`):** Registro inmutable que conserva una imagen estática completa del estado sustantivo del expediente desde la apertura (`Versión 1`) y tras cada cambio de fondo (Bloque Editable, Recaratulación o Sanciones/Liquidación).
- **Área del Expediente con Responsable Opcional (`AREA`):** Dependencia o sector del catálogo maestro único `AREA` (`specs/006_Areas.md`, obligatorio, iniciando en `Mesa de Entrada`) donde se encuentra el expediente, junto con el dato opcional del responsable de su tenencia (`responsable_area`).
- **Estado `Allanado`:** Estado procesal al que transiciona automáticamente el Expediente cuando el presunto infractor se allana y se confirma el Pago Voluntario (-30%) conforme Arts. 39 y 50.
- **Marcador `Requiere revisión` (`requiere_revision`):** Indicador booleano referencial (marcable/desmarcable por cualquiera de los 3 roles, con `nota_revision` opcional) que permite a un usuario señalar a otro que el expediente tiene un pendiente o requiere estudio, **sin modificar su estado procesal**, sin bloquear el Pago Voluntario y sin generar snapshots en `Auditoría de Versiones`.
- **Carátula Oficial Imprimible:** Pieza institucional de la Justicia Administrativa de Faltas (Juzgado Único — Localidad de Villa del Prado) que reproduce el frente del legajo físico (`Acta N°`, `EXPEDIENTE N°`, `APELLIDO Y NOMBRE`, `Por supuesta infracción a`, `Iniciado el`, `Autos Caratulados`) y la planilla `CONTROL DE TRÁMITES` (`Fecha | Trámite | Firma | Observaciones`) al dorso.

---

## 3. Alcance del MVP (V2) y Fuera de Alcance

### 3.1. Alcance Funcional (V2)
- Aperturar automáticamente un Expediente 1 a 1 al caratular la última iteración de un Acta en estado `Caratulado`, área inicial **`Mesa de Entrada`** (`AREA`), con numeración `NNNNN/AAAA` y UEC congelada, copiando sus datos iniciales a las estructuras editables del Expediente y generando la **`Versión 1`** en `Auditoría de Versiones`.
- Habilitar la edición en lote desde **`Editar Datos del Expediente`** (para los 3 roles, mientras no esté en `Archivo Definitivo`) de Autos Caratulados, Presunto Infractor, Bien asociado único (1 Vehículo y/o 1 Inmueble), Artículos e Infracciones y Otros involucrados (rol en texto libre).
- Exigir `razon_cambio` obligatoria, Regla 1 de 3 identificadores y al menos un (1) artículo activo al confirmar el bloque editable, manteniendo intacta el Acta Original congelada.
- Mostrar un popup de **Recaratulación sugerida** con texto editable (de aplicación opcional) cuando cambien Presunto Infractor, Bien o Artículos sin edición manual previa de la carátula.
- Sugerir de forma no obligatoria la generación de una entrada documental de tipo `Providencia` tras editar el bloque del expediente.
- Permitir **Imprimir Carátula** directamente desde el contenedor **Autos Caratulados** (vista previa, impresión directa y descarga PDF en formato oficial de Villa del Prado con Planilla Control de Trámites, habilitado incluso en `Archivo Definitivo`).
- Mostrar al **Presunto Infractor** en la tarjeta de Autos Caratulados como control interactivo que despliega sus datos completos en una ventana flotante (separado de `Bien vinculado` y de `Otros Involucrados`).
- Gestionar **Pases de Área** (`Pase de Área`) seleccionando únicamente el **Área** destino obligatoria del catálogo único `AREA` (en estado `Alta`), un campo `responsable_area` opcional y un motivo obligatorio (sin selector de estado procesal).
- Habilitar el **Cambio manual de Estado Procesal** (`Cambiar Estado`) hacia cualquiera de los **9 estados** de `ESTADO_EXPEDIENTE` (`Caratulado`, `Notificado`, `Allanado`, `En Descargo`, `Sentenciado`, `En Recurso`, `En Cumplimiento No Monetario`, `En Procuración`, `Archivo Definitivo`) con confirmación *"¿Está seguro?"*, motivo obligatorio, flujo de **2 ventanas encadenadas para `Archivo Definitivo`** y validaciones del estado destino.
- Proveer el **marcador referencial `Requiere revisión`** (marcar/desmarcar con nota breve opcional, badge en cabecera/listado y filtro rápido en la tabla de expedientes) independiente del estado procesal.
- Estructurar la vista del Expediente en dos pestañas superiores (`Detalle y Actuaciones` y `Auditoría de Versiones`), con **Historial de Actuaciones** unificado (conmutador `Línea de tiempo` / `Tabla`, jerarquía visual diferenciada y filtro discreto de 5 opciones: `Todo`, `Entradas documentales`, `Cambios de estado`, `Pases`, `Modificaciones`).

### 3.2. Fuera de Alcance
- Asociación de múltiples inmuebles o múltiples dominios vehiculares a un mismo expediente (máximo 1 único inmueble y/o 1 único dominio por expediente).
- Modificaciones sobre el Acta Original una vez caratulada (congelada según `001_ActaConstatacion_v2.md`).
- Separación entre **Ubicación Física** (`UBICACION_EXPEDIENTE`) y **Área Comunal** (`AREA`) como dos catálogos distintos (`EV-02` en [docs/evolutivos.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/evolutivos.md)).
- Seguimiento automático de antecedentes / cálculo automático de reincidencias (`EV-01` / `FF-02` en [docs/evolutivos.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/evolutivos.md)), Libre Deuda (`FF-01`) y Cobranzas/Planes de Cuotas (`FF-03`).

---

## 4. Actores y Permisos del Sistema

| Actor | Descripción de Rol Funcional | Permisos en el Módulo Core de Expedientes (V2) |
| :--- | :--- | :--- |
| **Secretaria del Juzgado** | Responsable administrativa de Mesa de Entrada y Secretaría. | **Lectura y Escritura:** Consultar expedientes, imprimir carátula oficial, editar el Bloque Editable en lote (con razón obligatoria), ejecutar Pases de Área, cambiar estados procesales (con confirmaciones y validaciones), consultar `Auditoría de Versiones` y pasar a `Archivo Definitivo` cuando acredite causal legal Art. 38. |
| **Juez de Faltas** | Autoridad máxima del Tribunal de Faltas comunal. | **Lectura y Escritura:** Acceso total para operar el Bloque Editable, imprimir carátula, cambiar estados y áreas, auditar versiones y disponer archivo definitivo. |
| **Administrador** | Perfil de soporte y administración integral del sistema. | **Lectura y Escritura:** Acceso total idéntico a Juez y Secretaria. |

---

## 5. Requerimientos Funcionales (Notación EARS)

### 5.1. Apertura 1 a 1 y Desacoplamiento Inicial del Acta Congelada
- **RF-EXP-01 (Dirigido por evento):** CUANDO se confirme la caratulación directa de un Acta de Constatación (`001_ActaConstatacion_v2.md`), EL SISTEMA creará automáticamente un único Expediente (`1:1`), asignará el número correlativo `NNNNN/AAAA`, congelará el valor `Vigente` de la UEC, fijará estado inicial `Caratulado` y área inicial **`Mesa de Entrada`** (`AREA`), copiará desde la última iteración vigente del acta el Presunto Infractor, el Bien único (Vehículo y/o Inmueble), los Artículos (`EXPEDIENTE_ARTICULO`) y Otros involucrados (`EXPEDIENTE_INVOLUCRADO`), asentará el movimiento de apertura y generará la **Versión 1** en `VERSION_EXPEDIENTE`.
- **RF-EXP-02 (Ubicuo):** EL SISTEMA mantendrá desacoplados los datos vigentes del Expediente respecto de la tabla `ACTA_CONSTATACION` / `ITERACION_ACTA`, de modo que ninguna edición efectuada dentro del Expediente modifique el contenido histórico del Acta Original congelada.

### 5.2. Bloque Editable en Lote (Carátula, Presunto Infractor, Bien Único, Artículos y Otros Involucrados)
- **RF-EXP-03 (Estado):** MIENTRAS un Expediente no se encuentre en estado `Archivo Definitivo` (`es_solo_lectura = Falso`), EL SISTEMA habilitará a los roles `Secretaria del Juzgado`, `Juez de Faltas` y `Administrador` mediante un único botón **`Editar Datos del Expediente`** a modificar en un mismo formulario demarcado por bloques: (1) **Autos Caratulados**, (2) **Presunto Infractor**, (3) **Bien asociado único** (máximo 1 Vehículo y/o 1 Inmueble, sin múltiples bienes), (4) **Artículos e Infracciones** vigentes (`EXPEDIENTE_ARTICULO`), y (5) **Otros involucrados** (`EXPEDIENTE_INVOLUCRADO` con `rol_involucrado` en texto libre obligatorio, separados del Presunto Infractor).
- **RF-EXP-04 (Ubicuo):** EL SISTEMA exigirá al confirmar el guardado del Bloque Editable: (a) ingresar obligatoriamente el campo `razon_cambio`, (b) haber realizado al menos una modificación real, (c) preservar el cumplimiento de la Regla 1 de 3 identificadores (al menos uno entre Presunto Infractor, Vehículo o Inmueble), y (d) mantener al menos un (1) artículo en estado `Activo` en el Expediente.
- **RF-EXP-05 (No deseado):** SI el usuario intenta confirmar cambios en el Bloque Editable omitiendo `razon_cambio`, sin modificaciones reales, dejando el expediente sin ningún identificador (violando la Regla 1 de 3) o sin ningún artículo activo, ENTONCES EL SISTEMA bloqueará el guardado e informará la validación incumplida.
- **RF-EXP-06 (Dirigido por evento):** CUANDO se confirme un guardado válido del Bloque Editable, EL SISTEMA persistirá en una misma transacción atómica las actualizaciones del Expediente (dando Baja Lógica a artículos o involucrados retirados), insertará un asiento inmutable en el Historial (categoría **`Modificaciones`**) con valores anteriores, nuevos y `razon_cambio`, y creará una nueva versión estática en `VERSION_EXPEDIENTE` (`Auditoría de Versiones`) enlazada al movimiento recién generado.

### 5.3. Popup de Recaratulación Editable (Opcional) y Sugerencia de Providencia (No Obligatoria)
- **RF-EXP-07 (Dirigido por evento):** CUANDO una confirmación del Bloque Editable modifique el Presunto Infractor, el Bien asociado o los Artículos sin que el usuario haya editado manualmente la carátula en el formulario, EL SISTEMA desplegará una ventana emergente (*popup*) mostrando la carátula vigente y proponiendo la **nueva carátula autogenerada dentro de un campo de texto editable**, permitiendo al usuario revisar, ajustar libremente el texto y confirmar la recaratulación, o bien mantener la carátula actual sin revertir los cambios ya guardados del Bloque Editable.
- **RF-EXP-08 (Dirigido por evento):** CUANDO el usuario confirme la actualización de los Autos Caratulados (ya sea desde el Bloque Editable o desde el popup de recaratulación sugerida), EL SISTEMA mantendrá inalterado el número `NNNNN/AAAA`, actualizará `autos_caratulados_actual`, guardará la versión previa en `HISTORIAL_CARATULA_EXPEDIENTE`, registrará la modificación en el Historial y generará el snapshot correspondiente en `VERSION_EXPEDIENTE`.
- **RF-EXP-09 (Dirigido por evento):** CUANDO finalice el guardado del Bloque Editable (y la eventual recaratulación), EL SISTEMA sugerirá de manera **no obligatoria** generar una nueva entrada documental de tipo `Providencia` (`013_Documentos_v2.md`) precargada con la `razon_cambio`, permitiendo al usuario aceptarla o descartarla sin afectar los cambios ya persistidos.

### 5.4. Impresión de Carátula Oficial del Expediente
- **RF-EXP-17 (Ubicuo):** EL SISTEMA proveerá un botón **`Imprimir Carátula`** directamente dentro del contenedor **Autos Caratulados** del Expediente (habilitado en todos los estados procesales, incluido `Archivo Definitivo`, por tratarse de una operación de solo lectura) que genere una vista previa imprimible y descargable en PDF con el formato oficial de la Comuna de Villa del Prado:
  - **Página 1 (Frente — Carátula Oficial):** `Acta N°`, escudo y membrete `JUSTICIA ADMINISTRATIVA DE FALTAS · Juzgado Único · Localidad de Villa del Prado`, `EXPEDIENTE N°: NNNNN / AAAA`, `APELLIDO Y NOMBRE:` (Presunto Infractor vigente), `Por supuesta infracción a:` (artículos activos vigentes), `Iniciado el:` (fecha de apertura en formato largo en español) y `Autos Caratulados:` (carátula vigente).
  - **Página 2 (Dorso — Planilla Física):** tabla **`CONTROL DE TRÁMITES`** con columnas `Fecha`, `Trámite`, `Firma` y `Observaciones`.

### 5.5. Versionado Estático (`Auditoría de Versiones`) y Organización del Historial
- **RF-EXP-10 (Dirigido por evento):** CUANDO ocurra cualquier cambio sustantivo en el Expediente o en sus Entradas Documentales —(1) apertura, (2) edición del Bloque Editable, (3) Recaratulación confirmada, (4) fijación, modificación, baja lógica de Sanciones/Liquidación o confirmación de Pago Voluntario (`015_SancionesPorExpediente_v2.md`), o (5) **edición de una Entrada Documental, actualización/rectificación de cédula, incorporación/edición/baja lógica de adjuntos sobre una entrada, o Baja Lógica de una Entrada Documental** (`013_Documentos_v2.md`)—, EL SISTEMA generará automáticamente un registro correlativo e inmutable en `VERSION_EXPEDIENTE` (`Versión 1..M`) indicando el tipo de cambio (`Apertura`, `Bloque Editable`, `Recaratulación`, `Sanciones / Liquidación`, `Edición de Entrada`, `Adjunto en Entrada` o `Baja Lógica de Entrada`), la imagen estática completa del expediente, la **snapshot inmutable de la versión anterior del documento** (`snapshot_entrada_anterior`) cuando el evento recaiga sobre una entrada documental, y su vínculo obligatorio (`id_tramite_expediente`) al movimiento origen.
- **RF-EXP-11 (Ubicuo):** EL SISTEMA prohibirá la generación de nuevas versiones en `VERSION_EXPEDIENTE` por eventos meramente administrativos de pase de área, marcado referencial `Requiere revisión`, cambios manuales de estado sin sanción o el alta inicial de entradas documentales comunes sin modificación posterior, manteniendo dichos eventos registrados en el Historial de Actuaciones.
- **RF-EXP-12 (Ubicuo):** EL SISTEMA organizará la vista de cada Expediente en dos pestañas superiores —**`Detalle y Actuaciones`** y **`Auditoría de Versiones`**— y presentará el **Historial de Actuaciones** unificado diferenciando visualmente las Entradas Documentales (tarjetas destacadas con fojas, adjuntos y barra inferior izquierda de acciones icónicas con tooltip: `Editar`, `Adjuntar` y `Dar de baja lógica`) de los Cambios de Estado, Pases de Área y Modificaciones (filas compactas sin botón de Baja Lógica), con un filtro discreto de 5 opciones (`Todo`, `Entradas documentales`, `Cambios de estado`, `Pases`, `Modificaciones`) y conmutador `Línea de tiempo` / `Tabla`.
- **RF-EXP-19 (Ubicuo):** EL SISTEMA registrará y exhibirá en **todos los registros, historiales y auditorías** (Historial de Actuaciones, `Auditoría de Versiones`, auditoría de plantillas, iteraciones de actas y marcador `Requiere revisión`) el **nombre real del usuario autor** que ejecutó la acción y **nunca el nombre del rol ni del área**.

### 5.6. Pases de Área (`AREA` Unificada), Marcador `Requiere revisión` y Cambio Manual de Estado Procesal
- **RF-EXP-13 (Estado):** MIENTRAS el Expediente no se encuentre en `Archivo Definitivo`, EL SISTEMA permitirá registrar un **Pase de Área** mediante un botón dedicado debajo de `+ Nueva Entrada`, exigiendo seleccionar únicamente el **Área** destino obligatoria del catálogo único `AREA` (en estado `Alta` y distinta de la actual), permitiendo completar opcionalmente `responsable_area`, e ingresando un motivo obligatorio (sin selector de estado procesal).
- **RF-EXP-14 (Estado):** MIENTRAS el Expediente no se encuentre en `Archivo Definitivo`, EL SISTEMA proveerá el botón dedicado **`Cambiar Estado`** debajo de `+ Nueva Entrada` (eliminando el botón independiente de *Archivo Definitivo*) que permitirá elegir cualquiera de los **9 estados** de `ESTADO_EXPEDIENTE` distintos del actual (`Caratulado`, `Notificado`, `Allanado`, `En Descargo`, `Sentenciado`, `En Recurso`, `En Cumplimiento No Monetario`, `En Procuración`, `Archivo Definitivo`), exigiendo obligatoriamente: (a) `motivo_cambio_estado`, (b) validaciones propias del estado destino, y (c) diálogo explícito de confirmación *"¿Está seguro?"* antes de persistir.
- **RF-EXP-15 (Dirigido por evento):** CUANDO el usuario seleccione un estado destino con reglas específicas en `Cambiar Estado`, EL SISTEMA aplicará las siguientes validaciones y efectos antes de confirmar:
  - `Sentenciado`: exigir sentido del fallo (`Condena` o `Absolución`) y referencia a la resolución.
  - `En Descargo`: mostrar banner informativo y activar automáticamente el bloqueo del beneficio de Pago Voluntario (-30%).
  - `En Procuración`: exigir referencia al Certificado de Deuda firme.
  - `Archivo Definitivo` (**flujo obligatorio de 2 ventanas encadenadas**):
    1. **Ventana 1 (Advertencia normativa):** advertir explícitamente que para archivar definitivamente debe existir una **Sentencia firme** cumplimentada o que el infractor se haya **Allanado** (Arts. 38 y 39), mostrando si el expediente actual acredita dicha condición, y exigir confirmación *"Estoy seguro, continuar"*.
    2. **Ventana 2 (Causal Art. 38 y confirmación final):** tras confirmar la Ventana 1, presentar el selector obligatorio de las **4 causales legales del Art. 38** (`Pago Total Acreditado`, `Cumplimiento de Sanción No Monetaria Acreditado`, `Absolución Firme` o `Prescripción Declarada`), la observación respaldatoria obligatoria y la confirmación final advirtiendo el paso irreversible a **modo de solo lectura** (`es_solo_lectura = Verdadero`) y área `Archivo Físico`.
- **RF-EXP-18 (Estado):** MIENTRAS el Expediente no se encuentre en `Archivo Definitivo`, EL SISTEMA habilitará a los 3 roles un control de marcado/desmarcado referencial **`Requiere revisión`** (`requiere_revision` booleano + `nota_revision` opcional) visible en la cabecera y en el listado de expedientes (con filtro rápido), el cual **no altera** el estado procesal, **no bloquea** el Pago Voluntario y **no genera** snapshots en `VERSION_EXPEDIENTE`.
- **RF-EXP-16 (No deseado):** SI el Expediente se encuentra en `Archivo Definitivo` (`es_solo_lectura = Verdadero`), ENTONCES EL SISTEMA bloqueará toda edición del Bloque Editable, marcador `Requiere revisión`, pase de área, cambio de estado procesal, incorporación o baja lógica de documentos y gestión de sanciones, conservando habilitadas únicamente las acciones de consulta e **`Imprimir Carátula`**.

---

## 6. Matriz de Transición de Estados del Expediente (V2)

| Estado Origen | Disparador / Evento | Actor Autorizado | Estado Destino | Validaciones Clave |
| :--- | :--- | :--- | :--- | :--- |
| **`[ Apertura desde Acta ]`** | Caratulación directa de la última iteración del Acta (`001_ActaConstatacion_v2.md`). | Secretaria / Juez / Administrador | **`Caratulado`** | 1. Relación `1:1` única.<br>2. Congela definitivamente el Acta Original y la UEC vigente.<br>3. Área inicial **`Mesa de Entrada`** (`AREA`, sin pedir custodia ni motivo).<br>4. Crea `Versión 1` en `Auditoría de Versiones` y movimiento de apertura. |
| **`Caratulado`** / **`Notificado`** | Incorporar entrada documental de categoría **`Descargo`** (`013_Documentos_v2.md`). | Secretaria / Juez / Administrador | **`En Descargo`** *(Automático sin preguntar)* | 1. Transición automática sin diálogo de confirmación.<br>2. Activa bloqueo de Pago Voluntario (-30%). |
| **`Caratulado`** / **`Notificado`** | Confirmar **Pago Voluntario (-30%)** (`015_SancionesPorExpediente_v2.md`). | Secretaria / Juez / Administrador | **`Allanado`** *(Automático)* | 1. Sin `Descargo` activo y sin Sentencia.<br>2. Potestad por artículo (`-30%`, `Sin descuento 100%` o `0 UEC Concurso Art. 37`), bloqueando `-30%` en artículos con reincidencia (Art. 50) y sumando Costos Operativos Extras.<br>3. Registra en Historial y genera Snapshot en `VERSION_EXPEDIENTE`. |
| **`Cualquier Estado Activo`** *(distinto de `Archivo Definitivo`)* | Confirmar **Bloque Editable** (`Editar Datos del Expediente`). | Secretaria / Juez / Administrador | **`[ Mismo Estado ]`** | 1. `razon_cambio` obligatoria + al menos un cambio real.<br>2. Regla 1 de 3 y $\ge 1$ artículo activo; máximo 1 Vehículo y/o 1 Inmueble.<br>3. No modifica el Acta Original.<br>4. Registra en `Modificaciones` + genera Snapshot + Popup Recaratulación editable (si aplica) + Sugerencia Providencia (opcional). |
| **`Cualquier Estado Activo`** | Marcar / desmarcar **`Requiere revisión`** (con nota breve opcional). | Secretaria / Juez / Administrador | **`[ Mismo Estado ]`** | 1. Marcador referencial independiente; no altera el estado procesal ni bloquea Pago Voluntario.<br>2. No genera Snapshot en `VERSION_EXPEDIENTE`. |
| **`Cualquier Estado Activo`** | Registrar **Pase de Área**. | Secretaria / Juez / Administrador | **`[ Mismo Estado ]`** | 1. Área destino obligatoria del catálogo único `AREA` (`Alta`, distinta de la actual) + motivo obligatorio.<br>2. Campo `responsable_area` opcional; sin selector de estado.<br>3. Registra en Historial (`Pases`) sin generar Snapshot. |
| **`Cualquier Estado Activo`** | **Cambio Manual de Estado** (`Cambiar Estado`) hacia `Notificado`, `Allanado`, `En Descargo`, `Sentenciado`, `En Recurso`, `En Cumplimiento No Monetario` o `En Procuración`. | Secretaria / Juez / Administrador | **`[ Estado Destino Elegido ]`** | 1. Motivo obligatorio + confirmación explícita **"¿Está seguro?"**.<br>2. Validaciones del estado destino (`En Descargo` bloquea Pago Voluntario; `Sentenciado` exige sentido del fallo y referencia; `En Procuración` exige Certificado de Deuda).<br>3. Registra en Historial (`Cambios de estado`). |
| **`Cualquier Estado Activo`** | **Cambio de Estado a `Archivo Definitivo`** (flujo de 2 ventanas dentro de `Cambiar Estado`). | Secretaria / Juez / Administrador | **`Archivo Definitivo`** | 1. **Ventana 1:** Advertencia normativa (requisito de Sentencia firme o Allanamiento Arts. 38–39) + confirmación **"Estoy seguro, continuar"**.<br>2. **Ventana 2:** Causal Art. 38 obligatoria + observación respaldatoria obligatoria + confirmación final irreversible (`es_solo_lectura = Verdadero` y área `Archivo Físico`). |
| **`Cualquier Estado`** *(incluido `Archivo Definitivo`)* | Accionar **`Imprimir Carátula`** desde Autos Caratulados. | Secretaria / Juez / Administrador | **`[ Mismo Estado ]`** | 1. Operación de solo lectura; refleja siempre los datos y carátula vigentes + Planilla Control de Trámites. |
| **`Archivo Definitivo`** | Cualquier intento de escritura, edición o pase. | Cualquier Actor | **`Archivo Definitivo`** *(Bloqueado)* | 1. Solo lectura permanente (`RF-EXP-16`). |

---

## 7. Modelado Visual Conceptual (Mermaid.js)

### 7.1. Diagrama de Estados y Operaciones Activas del Expediente V2 (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
    [*] --> Caratulado : Caratulación directa de Acta (Mesa de Entrada + Versión 1)

    state "Estados Activos (9 estados base + marcador referencial Requiere revisión)" as Activos {
        Caratulado --> Notificado : Cédula notificada / Cambio manual
        Caratulado --> EnDescargo : Entrada Descargo (automático) / Cambio manual
        Notificado --> EnDescargo : Entrada Descargo (automático) / Cambio manual
        Notificado --> Allanado : Confirmar Pago Voluntario (automático)
        Notificado --> Sentenciado : Sentencia / Cambio manual (Condena/Absolución)
        EnDescargo --> Sentenciado : Sentencia / Cambio manual (Condena/Absolución)
        Sentenciado --> EnRecurso : Recurso / Cambio manual
        EnRecurso --> Sentenciado : Decreto Comisión Ejecutiva
        Sentenciado --> EnCumplimientoNoMonetario : Sanción no monetaria / Cambio manual
        Sentenciado --> EnProcuracion : Certificado de Deuda / Cambio manual
        EnCumplimientoNoMonetario --> EnProcuracion : Incumplimiento + Certificado de Deuda

        state "Operaciones transversales en todo Estado Activo" as Ops {
            [*] --> BloqueEditable : Editar Datos del Expediente / Marcar Requiere revisión
            BloqueEditable --> PopupCaratula : Razón obligatoria + Modificación + Snapshot
            PopupCaratula --> SugerenciaProvidencia : Recaratulación editable (si aplica)
            SugerenciaProvidencia --> [*] : Providencia sugerida (no obligatoria)
        }
    }

    Activos --> ArchivoDefinitivo : Popup 1 (Advertencia Sentencia/Allanado) -> Popup 2 (Causal Art. 38 + Confirmación)

    state ArchivoDefinitivo {
        [*] --> SoloLecturaPermanente
        SoloLecturaPermanente : Bloqueo total de escritura (permite consulta e Imprimir Carátula)
    }
```

### 7.2. Diagrama de Secuencia: Bloque Editable, Snapshot, Recaratulación y Providencia (`sequenceDiagram`)

```mermaid
sequenceDiagram
    autonumber
    actor Usuario as Secretaria / Juez / Admin
    participant UI as Expediente (Editar Datos del Expediente)
    participant Srv as Servicio de Expedientes
    participant Hist as Historial (Modificaciones)
    participant Ver as Auditoría de Versiones (VERSION_EXPEDIENTE)
    participant Doc as Módulo Documentos

    Usuario->>UI: Modifica en lote Carátula, Infractor, Bien único, Artículos y/o Otros Involucrados
    Usuario->>UI: Ingresa "Razón de cambio" obligatoria y confirma
    UI->>Srv: Valida Regla 1 de 3, >= 1 artículo activo y cambios reales
    alt Validación fallida
        Srv-->>UI: Rechaza guardado e informa regla incumplida (RF-EXP-05)
    else Validación exitosa
        Srv->>Srv: Actualiza EXPEDIENTE, EXPEDIENTE_ARTICULO y EXPEDIENTE_INVOLUCRADO (Acta intacta)
        Srv->>Hist: INSERT Modificación (antes/después + razón + autor) -> retorna id_movimiento
        Srv->>Ver: INSERT VERSION_EXPEDIENTE (Snapshot estático enlazado a id_movimiento)
        opt Cambió Infractor, Bien o Artículos sin editar manualmente la carátula
            Srv-->>UI: Abre Popup 1: Recaratulación sugerida (texto editable)
            opt Usuario decide confirmar recaratulación
                Usuario->>UI: Revisa/edita carátula sugerida y confirma
                UI->>Srv: Actualiza carátula + INSERT HISTORIAL_CARATULA + INSERT Modificación + INSERT Snapshot
            end
        end
        UI-->>Usuario: Abre Popup 2: Sugiere generar Providencia (precargada con razón)
        opt Usuario acepta generar Providencia
            Usuario->>Doc: Confirma alta foliada de Providencia (013_Documentos_v2)
            Doc->>Hist: Asienta entrada documental en Historial
        end
    end
```

### 7.3. Modelo Entidad-Relación Conceptual V2 (`erDiagram`)

```mermaid
erDiagram
    ACTA_CONSTATACION ||--|| EXPEDIENTE : "origina 1 a 1 (congelada)"
    ESTADO_EXPEDIENTE ||--o{ EXPEDIENTE : "define estado actual (9 base)"
    AREA ||--o{ EXPEDIENTE : "define área actual (006_Areas)"
    PERSONA |o--o{ EXPEDIENTE : "presunto infractor vigente (editable)"
    VEHICULO |o--o{ EXPEDIENTE : "vehículo único vigente (editable)"
    INMUEBLE |o--o{ EXPEDIENTE : "inmueble único vigente (editable)"
    EXPEDIENTE ||--|{ EXPEDIENTE_ARTICULO : "contiene artículos vigentes (editable)"
    ARTICULO_INFRACCION ||--o{ EXPEDIENTE_ARTICULO : "tipifica"
    EXPEDIENTE ||--o{ EXPEDIENTE_INVOLUCRADO : "vincula otros involucrados (rol texto libre)"
    PERSONA ||--o{ EXPEDIENTE_INVOLUCRADO : "participa como"
    EXPEDIENTE ||--o{ HISTORIAL_CARATULA_EXPEDIENTE : "audita recaratulaciones"
    EXPEDIENTE ||--|{ HISTORIAL_TRAMITE_EXPEDIENTE : "registra Historial (Estados, Pases, Modificaciones)"
    EXPEDIENTE ||--|{ VERSION_EXPEDIENTE : "resguarda Snapshots en Auditoría de Versiones"
    HISTORIAL_TRAMITE_EXPEDIENTE ||--o| VERSION_EXPEDIENTE : "origina versión enlazada"

    EXPEDIENTE {
        identificador id_expediente PK
        texto numero_expediente_anual UK
        identificador id_acta_origen FK,UK
        texto autos_caratulados_actual
        identificador id_estado_expediente FK
        identificador id_area_actual FK "Obligatorio -> AREA (inicial: Mesa de Entrada)"
        texto responsable_area_actual "Opcional"
        identificador id_persona_infractora FK "Nullable (Regla 1 de 3)"
        identificador id_vehiculo FK "Nullable (1 único dominio)"
        identificador id_inmueble FK "Nullable (1 único inmueble)"
        booleano requiere_revision "Marcador referencial independiente del estado"
        texto nota_revision "Opcional"
        booleano es_solo_lectura
    }

    EXPEDIENTE_ARTICULO {
        identificador id_expediente_articulo PK
        identificador id_expediente FK
        identificador id_articulo_infraccion FK
        texto observacion_articulo "Opcional"
        texto estado "Activo | Baja"
        texto razon_baja "Condicional"
    }

    EXPEDIENTE_INVOLUCRADO {
        identificador id_expediente_involucrado PK
        identificador id_expediente FK
        identificador id_persona FK
        texto rol_involucrado "Texto libre obligatorio"
        texto observaciones "Opcional"
        texto estado "Activo | Baja"
    }

    VERSION_EXPEDIENTE {
        identificador id_version_expediente PK
        identificador id_expediente FK
        entero numero_version "1, 2, ..., M"
        identificador id_tramite_expediente FK "Enlace obligatorio al movimiento origen"
        texto tipo_cambio_sustantivo "Apertura | Bloque_Editable | Recaratulacion | Sancion_Liquidacion | Edicion_Entrada | Adjunto_Entrada | Baja_Logica_Entrada"
        texto snapshot_estructurado "Imagen estática inmutable del estado sustantivo"
        texto snapshot_entrada_anterior "Nullable: copia inmutable de la entrada documental previa al cambio"
        texto razon_cambio
        fecha_hora fecha_hora_version
        identificador id_usuario_autor FK "Nombre del usuario real (nunca rol)"
    }
```

---

## 8. Especificación de Casos de Uso (Plantilla Vertical Estricta)

### 8.1. CU-EXPV2-01: Editar Bloque Sustantivo del Expediente en Lote con Versionado, Recaratulación Sugerida y Providencia Opcional

| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 24/11/2026 |
| **Fecha de modificación** | 03/12/2026 |
| **Identificador** | CU-EXPV2-01 |
| **Caso de Uso** | Editar Bloque Sustantivo del Expediente en Lote con Versionado, Recaratulación Sugerida y Providencia Opcional |
| **Nombre** | Modificación unificada de Carátula, Presunto Infractor, Bien único, Artículos y Otros Involucrados |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | 1. El usuario posee sesión activa con cualquiera de los 3 roles autorizados.<br>2. El Expediente existe y no se encuentra en estado `Archivo Definitivo` (`es_solo_lectura = Falso`). |
| **Identificación del Req. Funcional** | RF-EXP-02, RF-EXP-03, RF-EXP-04, RF-EXP-05, RF-EXP-06, RF-EXP-07, RF-EXP-08, RF-EXP-09, RF-EXP-10, RF-EXP-12 |
| **Objetivo** | Permitir modificar en un único formulario demarcado por bloques la Carátula, el Presunto Infractor, el Bien único, los Artículos y Otros Involucrados sin alterar el Acta Original congelada, generando auditoría en `Modificaciones`, snapshot en `Auditoría de Versiones`, recaratulación sugerida (cuando aplique) y sugerencia opcional de `Providencia`. |
| **Descripción** | 1. El actor pulsa el botón unificado **`Editar Datos del Expediente`**.<br>2. El actor realiza en lote uno o más cambios en cualquiera de los 5 bloques demarcados (Autos Caratulados, Presunto Infractor, Bien único, Artículos e Infracciones, Otros Involucrados con rol en texto libre).<br>3. El actor redacta obligatoriamente la `razon_cambio` y confirma.<br>4. El sistema valida la Regla 1 de 3, la existencia de al menos un artículo activo y que existan cambios reales.<br>5. El sistema guarda los cambios únicamente en las estructuras del Expediente (dejando intacta el Acta Original), inserta el registro de auditoría en el Historial (categoría **`Modificaciones`**) y genera una nueva imagen estática inmutable en la pestaña **`Auditoría de Versiones`** (`VERSION_EXPEDIENTE`).<br>6. Si se modificó Presunto Infractor, Bien o Artículos sin editar manualmente la carátula, el sistema abre el **Popup 1 de Recaratulación sugerida** editable; el actor puede confirmarla (generando historial y versión) o mantener la carátula actual.<br>7. Finalmente, el sistema abre el **Popup 2 de sugerencia de Providencia** precargada con `razon_cambio`; el actor elige si la crea o la omite. |
| **Alternativa** | **A1 (Omisión de razón de cambio o sin cambios reales):** En el paso 4, el sistema rechaza el guardado e indica el campo o modificación requerida (RF-EXP-05).<br>**A2 (Violación de Regla 1 de 3 o cero artículos activos):** En el paso 4, si se quitan todos los identificadores o todos los artículos, el sistema bloquea la confirmación (RF-EXP-05).<br>**A3 (Usuario omite la Recaratulación en Popup 1):** En el paso 6, el expediente conserva su carátula previa y los cambios del bloque + versión permanecen guardados (RF-EXP-07).<br>**A4 (Usuario descarta generar la Providencia en Popup 2):** En el paso 7, el proceso finaliza normalmente sin exigir Providencia (RF-EXP-09).<br>**A5 (Expediente en Archivo Definitivo):** El botón `Editar Datos del Expediente` permanece deshabilitado (RF-EXP-16). |

---

### 8.2. CU-EXPV2-02: Registrar Pase de Área y Cambiar Estado Procesal Manualmente

| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 24/11/2026 |
| **Fecha de modificación** | 04/12/2026 |
| **Identificador** | CU-EXPV2-02 |
| **Caso de Uso** | Registrar Pase de Área y Cambiar Estado Procesal Manualmente |
| **Nombre** | Gestión unificada de Pase de Área (catálogo único `AREA`, con responsable opcional) y Cambio manual auditado de Estado Procesal |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | 1. El usuario posee sesión activa con un rol autorizado.<br>2. El Expediente no se encuentra en estado `Archivo Definitivo`. |
| **Identificación del Req. Funcional** | RF-EXP-11, RF-EXP-12, RF-EXP-13, RF-EXP-14, RF-EXP-15, RF-EXP-16 |
| **Objetivo** | Actualizar el Área actual del legajo desde `Pase de Área` (seleccionando únicamente el Área destino del catálogo `AREA`, con responsable opcional y sin selector de estado) o transicionar manualmente el Estado Procesal desde `Cambiar Estado` garantizando confirmación explícita del usuario y las validaciones normativas del estado destino. |
| **Descripción** | 1. **Pase de Área:** El actor selecciona **`Pase de Área`** (debajo de `+ Nueva Entrada`), elige únicamente el **Área** destino obligatoria del catálogo `AREA` (en estado `Alta` y distinta de la actual), opcionalmente completa `responsable_area`, ingresa el motivo obligatorio y confirma; el sistema actualiza el área actual y registra un evento compacto en el Historial (categoría **`Pases`**).<br>2. **Marcador `Requiere revisión`:** El actor activa o desactiva el marcador referencial en la cabecera (ingresando opcionalmente una nota breve), sin alterar el estado procesal ni generar Snapshot.<br>3. **Cambio Manual de Estado Procesal:** El actor selecciona **`Cambiar Estado`**, elige cualquier estado destino de los **9 estados** de `ESTADO_EXPEDIENTE` distinto del actual, redacta la razón obligatoria y completa las validaciones del estado destino (`Sentenciado` / `En Procuración`).<br>4. **Flujo de 2 ventanas para `Archivo Definitivo`:** Si el destino elegido es `Archivo Definitivo`, primero se abre la **Ventana 1** advirtiendo que debe haber Sentencia firme o que el infractor se haya allanado (Arts. 38–39) y exigiendo confirmar *"Estoy seguro, continuar"*; al confirmar, pasa a la **Ventana 2** donde elige una de las 4 causales Art. 38, redacta la observación respaldatoria obligatoria y confirma el paso irreversible a modo solo lectura y área `Archivo Físico`. |
| **Alternativa** | **A1 (Cancelación en el diálogo "¿Está seguro?"):** En el paso 3, si el actor cancela, el estado procesal no sufre alteraciones (RF-EXP-14).<br>**A2 (Falta de validaciones del estado destino):** Si se selecciona `Archivo Definitivo` sin Causal Art. 38 u observación respaldatoria, `Sentenciado` sin referencia o `En Procuración` sin Certificado de Deuda, el sistema bloquea la transición (RF-EXP-15).<br>**A3 (Misma área o mismo estado actual):** El sistema impide seleccionar el valor actualmente vigente.<br>**A4 (Expediente en Archivo Definitivo):** Ambas acciones quedan permanentemente bloqueadas (RF-EXP-16). |

---

### 8.3. CU-EXPV2-03: Imprimir Carátula Oficial del Expediente (Frente y Planilla Control de Trámites)

| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 03/12/2026 |
| **Fecha de modificación** | 03/12/2026 |
| **Identificador** | CU-EXPV2-03 |
| **Caso de Uso** | Imprimir Carátula Oficial del Expediente (Frente y Planilla Control de Trámites) |
| **Nombre** | Vista previa, impresión física y descarga PDF de la Carátula Oficial de Villa del Prado |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | 1. El usuario posee sesión activa con un rol autorizado.<br>2. El Expediente existe (en cualquier estado procesal, incluido `Archivo Definitivo`). |
| **Identificación del Req. Funcional** | RF-EXP-16, RF-EXP-17 |
| **Objetivo** | Permitir emitir desde el contenedor **Autos Caratulados** la Carátula Oficial imprimible del legajo físico (con los datos vigentes del expediente y la planilla `CONTROL DE TRÁMITES` al dorso). |
| **Descripción** | 1. El actor accede al detalle del Expediente y pulsa el botón **`Imprimir Carátula`** ubicado dentro del contenedor **Autos Caratulados**.<br>2. El sistema despliega una vista previa oficial que muestra: (a) **Frente — Carátula Oficial** (`Acta N°`, membrete `JUSTICIA ADMINISTRATIVA DE FALTAS · Juzgado Único · Localidad de Villa del Prado`, `EXPEDIENTE N°`, `APELLIDO Y NOMBRE`, `Por supuesta infracción a`, `Iniciado el` en fecha larga española y `Autos Caratulados` vigentes); y (b) **Dorso — Planilla `CONTROL DE TRÁMITES`** (`Fecha | Trámite | Firma | Observaciones`).<br>3. El actor elige **Imprimir** (salida optimizada para impresora) o **Descargar PDF** (documento oficial de 2 páginas listo para archivar o imprimir). |
| **Alternativa** | **A1 (Expediente recaratulado previamente):** La carátula impresa refleja automáticamente la última carátula y artículos vigentes sin alterar el número `NNNNN/AAAA`.<br>**A2 (Expediente en Archivo Definitivo):** La impresión permanece habilitada al ser una operación de solo lectura (RF-EXP-17). |

---

## 9. Criterios de Aceptación (Notación Gherkin)

```gherkin
# language: es
Característica: Gestión Core de Expedientes V2 (Bloque Editable, Auditoría de Versiones, Estados, Pases de Área y Carátula Imprimible)

  Escenario: 01 - Edición en lote desde "Editar Datos del Expediente" con Snapshot en Auditoría de Versiones
    Dado que existe el Expediente "00003/2026" en estado "Caratulado" originado en el Acta congelada "A-00000010"
    Cuando la "Secretaria del Juzgado" abre "Editar Datos del Expediente", cambia al Presunto Infractor y agrega a "Carlos Ruiz" con rol libre "Apoderado"
    Y completa la razón de cambio obligatoria "Informe catastral acredita titularidad real" y confirma
    Entonces el sistema guarda todos los cambios en el Expediente sin modificar el Acta Original "A-00000010"
    Y registra el detalle en el Historial bajo la categoría "Modificaciones" (fila compacta sin Baja Lógica)
    Y crea automáticamente una nueva versión estática en la pestaña superior "Auditoría de Versiones".

  Escenario: 02 - Popup de Recaratulación editable opcional y sugerencia no obligatoria de Providencia
    Dado que el usuario confirmó un cambio de Presunto Infractor y Artículos en "Editar Datos del Expediente" sin editar la carátula manualmente
    Cuando el sistema despliega el Popup 1 de Recaratulación sugerida editable y el usuario confirma la nueva carátula
    Y luego aparece el Popup 2 sugiriendo crear una Providencia y el usuario decide omitirlo
    Entonces el sistema actualiza la carátula manteniendo el número "00003/2026" y genera la nueva versión
    Y finaliza sin obligar a cargar una Providencia.

  Escenario: 03 - Pase de Área con Responsable opcional sin selector de estado
    Dado que el Expediente "00003/2026" se encuentra en el área "Mesa de Entrada"
    Cuando el usuario pulsa "Pase de Área", elige el área destino "Despacho del Juez", completa Responsable con "Dr. López" e ingresa el motivo "Pase para estudio"
    Entonces el sistema actualiza el área actual del expediente sin mostrar selector de estado procesal
    Y asienta un evento compacto en el Historial bajo la categoría "Pases" sin generar nueva versión en "Auditoría de Versiones".

  Escenario: 04 - Activación del marcador referencial "Requiere revisión" sin alterar el estado procesal
    Dado que el Expediente "00004/2026" está en estado "Notificado" con Pago Voluntario (-30%) disponible
    Cuando el usuario activa el marcador "Requiere revisión" con la nota "Verificar notificación en domicilio"
    Entonces el expediente mantiene su estado procesal "Notificado" y conserva disponible el Pago Voluntario
    Y muestra el indicador visual "Requiere revisión" en cabecera y listado sin generar nueva versión en "Auditoría de Versiones".

  Escenario: 05 - Cambio manual a Archivo Definitivo en 2 ventanas encadenadas con Causal Art. 38
    Dado que el Expediente "00003/2026" se encuentra en estado "Sentenciado"
    Cuando el usuario abre "Cambiar Estado", elige "Archivo Definitivo" y confirma en la Ventana 1 de advertencia (Sentencia firme o Allanamiento) que está seguro
    Y en la Ventana 2 selecciona la causal Art. 38 "Pago Total Acreditado", ingresa la observación respaldatoria y confirma
    Entonces el expediente pasa a estado "Archivo Definitivo" en el área "Archivo Físico" con modo solo lectura permanente
    Y bloquea ediciones, pases y entradas pero mantiene habilitado el botón "Imprimir Carátula".

  Escenario: 06 - Impresión de Carátula Oficial desde el contenedor Autos Caratulados
    Dado que el usuario visualiza el Expediente "00003/2026" (activo o en Archivo Definitivo)
    Cuando pulsa "Imprimir Carátula" dentro del contenedor "Autos Caratulados"
    Entonces el sistema despliega la vista previa oficial de Villa del Prado (Frente con Acta N°, Expediente N°, Presunto Infractor, artículos vigentes, fecha de apertura larga y Autos Caratulados + Dorso con Planilla Control de Trámites)
    Y permite imprimir directamente o descargar el PDF oficial.
```
