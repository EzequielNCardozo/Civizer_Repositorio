# Especificación Funcional: 010 - Administración de Estados (Actas y Expedientes)

**Proyecto:** Sistema de Gestión — Juzgado de Faltas (Comuna de Villa del Prado)  
**Documento:** `specs/010_Estados_Ubicacion.md` *(se conserva el nombre de archivo por trazabilidad histórica)*  
**Versión:** 1.1 (MVP — Unificación de Ubicación en `AREA`)  
**Fecha de creación:** 08/11/2026  
**Fecha de última modificación:** 04/12/2026  
**Marco Normativo de Referencia:** Resolución Comunal N° 10/26 — Anexo I: Código de Convivencia Ciudadana (Art. 10 a 47: Ciclo de vida de Actas de Constatación y etapas procesales del Expediente Contravencional).

---

## 1. Propósito y Resumen Funcional (QUÉ y POR QUÉ)

### 1.1. Qué se construye
El módulo de **Administración de Estados** gestiona desde la sección de "Administración" dos catálogos paramétricos e independientes en la base de datos:
1. **`ESTADO_ACTA`:** Tabla propia que almacena los estados que puede adoptar un Acta de Constatación (los 5 estados base del sistema más los estados intermedios que agregue el usuario).
2. **`ESTADO_EXPEDIENTE`:** Tabla independiente que almacena los estados procesales que puede adoptar un Expediente Contravencional (los 9 estados base del sistema más los estados intermedios personalizados).

> [!NOTE]
> **Unificación de Ubicación en `AREA` y Marcador `Requiere revisión` (MVP):** La ubicación/dependencia donde se encuentra el expediente fue unificada con el catálogo único **`AREA`** especificado en [specs/006_Areas.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/specs/006_Areas.md) (separación futura reservada en **`EV-02`** en [docs/evolutivos.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/evolutivos.md)). Asimismo, el antiguo estado `Pendiente de revisión` fue retirado del catálogo de estados procesales y convertido en un **marcador referencial independiente (`requiere_revision` marcable/desmarcable)** sobre el Expediente (`011_Expediente_v2.md`) para indicar atención pendiente sin alterar el estado procesal real.

En el modelo de datos, `ESTADO_EXPEDIENTE` se vincula con `EXPEDIENTE` mediante `id_estado_expediente` (mientras que el área actual del expediente se vincula con `AREA` mediante `id_area_actual`), y `ACTA_CONSTATACION` se vincula exclusivamente con su propia tabla `ESTADO_ACTA`. El módulo aplica una regla de integridad estricta: **si un estado ya fue utilizado al menos una vez en algún registro (actual o histórico), no puede ser eliminado ni física ni lógicamente**.

### 1.2. Por qué es necesario
La dinámica procesal del Juzgado de Faltas requiere una arquitectura de "islas de estado" que contemple los hitos normativos obligatorios (como `Caratulado`, `Allanado`, `En Descargo`, `Sentenciado` o `Archivo Definitivo`), otorgando a la vez flexibilidad operativa al Tribunal para agregar nuevos **estados intermedios** (tanto para Actas como para Expedientes) desde la pestaña de Administración sin depender de desarrollos de software adicionales. Al mismo tiempo, prohibir tanto la baja física como la baja lógica de cualquier estado que haya sido utilizado garantiza que ningún acta ni expediente pierda su consistencia histórica o referencial.

---

## 2. Glosario de Dominio

Las definiciones formales, jurídicas y operativas de todos los términos empleados en esta especificación (*Tabla de Estados de Acta, Tabla de Estados de Expediente, Estado Intermedio Personalizado e Inmutabilidad por Uso —Prohibición de Baja Física y Lógica—*) se encuentran centralizadas en el documento rector de terminología del proyecto:

- **Referencia obligatoria:** [docs/glosario.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/glosario.md) (Sección 11).

---

## 3. Alcance del MVP y Fuera de Alcance

### 3.1. Alcance Funcional (MVP)
- Administrar de forma separada e independiente dos tablas maestras de estados: `ESTADO_ACTA` y `ESTADO_EXPEDIENTE`.
- Proveer precargados e inamovibles (`es_base_sistema = Verdadero`) los 5 estados base de `ESTADO_ACTA`: `En Blanco`, `Labrada / Registrada`, `Anulada`, `Desestimada` y `Caratulada`.
- Proveer precargados e inamovibles (`es_base_sistema = Verdadero`) los 9 estados base de `ESTADO_EXPEDIENTE`: `Caratulado`, `Notificado`, `Allanado`, `En Descargo`, `Sentenciado`, `En Recurso`, `En Cumplimiento No Monetario`, `En Procuración` y `Archivo Definitivo`.
- Permitir agregar nuevos estados en `ESTADO_ACTA` y en `ESTADO_EXPEDIENTE` (configurados automáticamente como estados intermedios con `es_base_sistema = Falso`).
- Validar la unicidad del nombre dentro de cada una de las dos tablas por separado.
- Impedir de forma absoluta tanto la **Baja Lógica** como la **Baja Física** de cualquier Estado que haya sido utilizado al menos una vez (como valor actual o en el historial de cualquier Acta o Expediente) o que sea un estado base del sistema.
- Permitir quitar (**Baja Física**) un Estado intermedio personalizado únicamente cuando posea cero (`0`) usos (actuales e históricos) en todo el sistema.
- Registrar en auditoría toda creación, modificación de nombre/descripción o eliminación sin uso.
- Habilitar permisos completos de lectura y escritura a los roles `Secretaria del Juzgado`, `Juez de Faltas` y `Administrador`.

### 3.2. Fuera de Alcance
- Administración del catálogo unificado de **Áreas** utilizado para Inspectores, Actas y **Pases de Área** del Expediente (especificado en `specs/006_Areas.md`).
- Separación futura entre **Ubicación Física** (`UBICACION_EXPEDIENTE`) y **Área** (reservado como evolutivo **`EV-02`** en `docs/evolutivos.md`).
- Reglas de transición y operatoria transaccional de un expediente individual (corresponde a `specs/v2_ajustes_stage/011_Expediente_v2.md`).
- Ingesta e iteraciones de un Acta de Constatación individual (especificado en `specs/v2_ajustes_stage/001_ActaConstatacion_v2.md`).

---

## 4. Actores y Permisos del Sistema

En el módulo de **Administración de Estados**, los tres roles internos del Juzgado cuentan con permisos completos de lectura y escritura:

| Actor | Descripción de Rol Funcional | Permisos en el Módulo de Estados |
| :--- | :--- | :--- |
| **Secretaria del Juzgado** | Responsable administrativa de Mesa de Entrada y Secretaría del Tribunal de Faltas. | **Lectura y Escritura:** Visualizar los estados de acta y estados de expediente en la pestaña de Administración, agregar nuevos estados intermedios, editar descripciones/nombres personalizados y quitar físicamente aquellos personalizados que tengan cero (`0`) usos. |
| **Juez de Faltas** | Autoridad máxima del Tribunal de Faltas comunal (o Asesor Letrado subrogante según Art. 8). | **Lectura y Escritura:** Acceso total idéntico a la Secretaria del Juzgado para administrar ambos catálogos y auditar sus cambios. |
| **Administrador** | Perfil de soporte y administración integral del sistema. | **Lectura y Escritura:** Acceso total para administrar ambos catálogos y consultar su registro de auditoría. |

---

## 5. Requerimientos Funcionales (Notación EARS)

Cada requerimiento funcional sigue estrictamente los patrones de la **Notación EARS** (*Ubicuo, Dirigido por evento, Estado, Opcional, No deseado*), expresando un único comportamiento verificable por oración.

### 5.1. Control de Acceso y Estructura Independiente de Catálogos
- **RF-1 (Estado):** MIENTRAS el usuario autenticado posea el rol `Secretaria del Juzgado`, `Juez de Faltas` o `Administrador`, EL SISTEMA habilitará en la pestaña de "Administración" la visualización, alta, edición y eliminación condicional de registros en `ESTADO_ACTA` y `ESTADO_EXPEDIENTE`.
- **RF-2 (Ubicuo):** EL SISTEMA almacenará en dos tablas independientes de la base de datos: (1) los estados posibles del Acta de Constatación (`ESTADO_ACTA`) y (2) los estados procesales posibles del Expediente (`ESTADO_EXPEDIENTE`).
- **RF-3 (Ubicuo):** EL SISTEMA vinculará cada Acta de Constatación con la tabla `ESTADO_ACTA` (`id_estado_acta`) y vinculará cada Expediente con `ESTADO_EXPEDIENTE` (`id_estado_expediente`), delegando la dependencia/lugar del legajo al catálogo único `AREA` (`id_area_actual`, `specs/006_Areas.md`).

### 5.2. Estados Base Precargados y Alta de Estados Intermedios
- **RF-4 (Ubicuo):** EL SISTEMA mantendrá precargados con el indicador `es_base_sistema = Verdadero` los cinco (5) estados base en la tabla `ESTADO_ACTA`: `En Blanco`, `Labrada / Registrada`, `Anulada`, `Desestimada` y `Caratulada`.
- **RF-5 (Ubicuo):** EL SISTEMA mantendrá precargados con el indicador `es_base_sistema = Verdadero` los nueve (9) estados base en la tabla `ESTADO_EXPEDIENTE`: `Caratulado`, `Notificado`, `Allanado`, `En Descargo`, `Sentenciado`, `En Recurso`, `En Cumplimiento No Monetario`, `En Procuración` y `Archivo Definitivo`.
- **RF-6 (Ubicuo):** EL SISTEMA exigirá en el alta de cualquier registro en `ESTADO_ACTA` o `ESTADO_EXPEDIENTE` el ingreso de un Nombre (`nombre`) obligatorio y permitirá el ingreso de una Descripción (`descripcion`) opcional.
- **RF-7 (Dirigido por evento):** CUANDO un usuario autorizado agregue un nuevo estado en `ESTADO_ACTA` o en `ESTADO_EXPEDIENTE`, EL SISTEMA lo creará automáticamente con el indicador `es_base_sistema = Falso` y comportamiento de **estado intermedio** de trámite.
- **RF-8 (No deseado):** SI el usuario intenta agregar o renombrar un registro cuyo `nombre` (normalizado sin distinción de mayúsculas/minúsculas) ya exista dentro de la misma tabla (`ESTADO_ACTA` o `ESTADO_EXPEDIENTE`), ENTONCES EL SISTEMA rechazará la operación e informará la duplicidad de nombre en dicho catálogo.

### 5.3. Edición y Auditoría
- **RF-9 (Estado):** MIENTRAS un estado de `ESTADO_ACTA` o de `ESTADO_EXPEDIENTE` posea el indicador `es_base_sistema = Verdadero`, EL SISTEMA permitirá editar únicamente su `descripcion` y bloqueará la modificación de su `nombre` para preservar la integridad de las reglas de negocio automáticas.
- **RF-10 (Estado):** MIENTRAS un estado posea `es_base_sistema = Falso`, EL SISTEMA permitirá modificar tanto su `nombre` como su `descripcion`.
- **RF-11 (Dirigido por evento):** CUANDO se agregue, modifique o elimine físicamente (sin uso) un registro en `ESTADO_ACTA` o `ESTADO_EXPEDIENTE`, EL SISTEMA asentará un registro inmutable en la bitácora de auditoría (`AUDITORIA_ESTADO`) con el catálogo afectado, la operación, los valores anteriores, los valores nuevos, la fecha-hora y el usuario autor.

### 5.4. Regla Estricta de Inmutabilidad por Uso (Prohibición de Baja Física y Lógica)
- **RF-12 (Ubicuo):** EL SISTEMA no aplicará Baja Lógica (inactivación) sobre los registros de `ESTADO_ACTA` ni `ESTADO_EXPEDIENTE`, permaneciendo todos los registros existentes en condición activa.
- **RF-13 (No deseado):** SI un usuario solicita quitar o eliminar un estado cuyo atributo sea `es_base_sistema = Verdadero`, ENTONCES EL SISTEMA bloqueará la operación e informará que los estados base del sistema no pueden ser eliminados.
- **RF-14 (No deseado):** SI un usuario solicita quitar o eliminar (física o lógicamente) un registro de `ESTADO_ACTA` o `ESTADO_EXPEDIENTE` que se encuentre vinculado a al menos un (1) Acta o Expediente (ya sea como estado actual o dentro de su historial de estados), ENTONCES EL SISTEMA rechazará y bloqueará la eliminación informando que el registro ya fue utilizado y no puede eliminarse ni física ni lógicamente.
- **RF-15 (Estado):** MIENTRAS un estado personalizado (`es_base_sistema = Falso`) posea exactamente cero (`0`) usos actuales e históricos en todo el sistema, EL SISTEMA permitirá quitarlo ejecutando su **Baja Física** (eliminación definitiva de la tabla correspondiente) previa confirmación del usuario.

### 5.5. Consulta en la Pestaña de Administración
- **RF-16 (Ubicuo):** EL SISTEMA presentará en la pestaña de "Administración" las dos listas independientes (`Estados de Acta` y `Estados de Expediente`), indicando para cada ítem su Nombre, Descripción, Tipo (`Base del Sistema` vs. `Intermedio Personalizado`), Cantidad de Actas/Expedientes que lo utilizan (actual o históricamente) y si se encuentra habilitada o bloqueada la opción de quitarlo.

---

## 6. Matriz de Transición de Estados de los Catálogos (`ESTADO_ACTA`, `ESTADO_EXPEDIENTE`)

En cumplimiento estricto del **Principio 5 de la Constitución**, la siguiente matriz regula el ciclo de vida de cada ítem dentro de las dos tablas del módulo:

| Estado Origen | Disparador / Evento | Actor Autorizado | Estado Destino | Validaciones Clave |
| :--- | :--- | :--- | :--- | :--- |
| **`[ Inexistente / Nuevo Registro ]`** | Confirmar el alta de un nuevo Estado Intermedio (en `ESTADO_ACTA` o `ESTADO_EXPEDIENTE`). | Secretaria del Juzgado / Juez de Faltas / Administrador | **`Activo`** | 1. Campo `nombre` obligatorio y no vacío.<br>2. `nombre` único dentro de su tabla respectiva.<br>3. Se asigna `es_base_sistema = Falso` (comportamiento de estado intermedio).<br>4. Se registra en `AUDITORIA_ESTADO`. |
| **`Activo`** | Confirmar la modificación de `nombre` o `descripcion`. | Secretaria del Juzgado / Juez de Faltas / Administrador | **`Activo`** | 1. Si `es_base_sistema = Verdadero`, impide cambiar `nombre` y solo permite editar `descripcion`.<br>2. Si es personalizado, valida unicidad del nuevo `nombre` en su tabla.<br>3. Se actualiza el registro y se inserta traza en `AUDITORIA_ESTADO`. |
| **`Activo`** *(Con $\ge 1$ uso actual/histórico o `es_base_sistema = Verdadero`)* | Solicitud de quitar / dar de baja (física o lógica) el Estado. | Secretaria del Juzgado / Juez de Faltas / Administrador | **`Activo`** *(Bloqueado — Sin Cambio)* | 1. **Prohibición absoluta:** Si el registro tiene $\ge 1$ vínculo actual o histórico en Actas/Expedientes, o si `es_base_sistema = Verdadero`, **se bloquea tanto la baja física como la baja lógica**.<br>2. El registro permanece `Activo` e inmutable en su existencia. |
| **`Activo`** *(Personalizado con `0` usos)* | Confirmar la acción de quitar (Baja Física) un Estado intermedio sin uso. | Secretaria del Juzgado / Juez de Faltas / Administrador | **`[ Eliminado Físicamente ]`** | 1. Verifica `es_base_sistema = Falso`.<br>2. Verifica cero (`0`) referencias actuales y cero (`0`) referencias en el historial de Actas o Expedientes.<br>3. Previa confirmación del usuario, elimina físicamente el registro de su tabla y deja traza en `AUDITORIA_ESTADO`. |

---

## 7. Modelado Visual Conceptual (Mermaid.js)

### 7.1. Diagrama de Estados de un Registro de Estado (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
    [*] --> Activo_SinUso : Alta de Estado Intermedio personalizado (RF-6 / RF-7)
    [*] --> Activo_Protegido : Precarga de Estados Base del Sistema (RF-4 / RF-5)

    state Activo_SinUso {
        [*] --> DisponibleCeroUsos
        DisponibleCeroUsos : es_base_sistema = Falso y 0 vínculos en Actas/Expedientes
        DisponibleCeroUsos : Permite edición y permite quitar (Baja Física - RF-15)
    }

    Activo_SinUso --> [*] : Quitar / Baja Física (Permitido solo con 0 usos - RF-15)
    Activo_SinUso --> Activo_Protegido : Se utiliza por primera vez en un Acta o Expediente (>= 1 vínculo)

    state Activo_Protegido {
        [*] --> InamoviblePorUsoOBase
        InamoviblePorUsoOBase : Utilizado en >= 1 Acta/Expediente (actual o histórico) o es_base_sistema = Verdadero
        InamoviblePorUsoOBase : Prohibida su Baja Física y prohibida su Baja Lógica (RF-12 / RF-13 / RF-14)
    }
```

---

### 7.2. Diagrama de Secuencia: Alta de Estado Intermedio y Regla de Bloqueo de Baja por Uso (`sequenceDiagram`)

```mermaid
sequenceDiagram
    autonumber
    actor Usuario as Secretaria / Juez / Administrador
    participant ModuloAdmin as Módulo Administración de Estados
    participant TablasActasExp as Tablas ACTA_CONSTATACION / EXPEDIENTE e Historiales

    Note over Usuario,TablasActasExp: 1. Alta de un nuevo Estado Intermedio en ESTADO_EXPEDIENTE
    Usuario->>ModuloAdmin: Agrega Estado "En Verificación Catastral" en ESTADO_EXPEDIENTE
    ModuloAdmin->>ModuloAdmin: Valida nombre único en ESTADO_EXPEDIENTE y asigna es_base_sistema = Falso (RF-7 / RF-8)
    ModuloAdmin-->>Usuario: Confirma creación de Estado Intermedio (id_estado_expediente = 12, Usos = 0)

    Note over Usuario,TablasActasExp: 2. Intento de quitar un Estado (Evaluación de Uso RF-13 / RF-14 / RF-15)
    Usuario->>ModuloAdmin: Solicita quitar un Estado desde la pestaña de Administración
    ModuloAdmin->>TablasActasExp: Consulta cantidad de referencias actuales e históricas del ID seleccionado
    alt Es Estado Base (es_base_sistema = Verdadero) o posee >= 1 uso (actual o histórico)
        TablasActasExp-->>ModuloAdmin: Informa que es Base o posee >= 1 uso registrado
        ModuloAdmin-->>Usuario: Bloquea eliminación física y lógica e informa que el estado está en uso (RF-13 / RF-14)
    else Es personalizado (es_base_sistema = Falso) y posee 0 usos
        TablasActasExp-->>ModuloAdmin: Informa cero (0) usos en todo el sistema
        ModuloAdmin-->>Usuario: Solicita confirmación para quitar definitivamente el registro
        Usuario->>ModuloAdmin: Confirma eliminación
        ModuloAdmin->>ModuloAdmin: Ejecuta Baja Física en la tabla correspondiente y registra en AUDITORIA_ESTADO (RF-15)
        ModuloAdmin-->>Usuario: Confirma eliminación física
    end
```

---

### 7.3. Modelo Entidad-Relación Conceptual: Tablas Independientes de Estados y Vínculo con `AREA` (`erDiagram`)

```mermaid
erDiagram
    ESTADO_ACTA ||--o{ ACTA_CONSTATACION : "define estado actual de"
    ESTADO_ACTA ||--o{ HISTORIAL_ESTADO_ACTA : "referenciado en historial de"

    ESTADO_EXPEDIENTE ||--o{ EXPEDIENTE : "define estado procesal actual de"
    ESTADO_EXPEDIENTE ||--o{ HISTORIAL_ESTADO_EXPEDIENTE : "referenciado en historial de"

    AREA ||--o{ EXPEDIENTE : "define área actual de (006_Areas)"

    USUARIO_SISTEMA ||--o{ AUDITORIA_ESTADO : "administra"

    ESTADO_ACTA {
        identificador id_estado_acta PK "Tabla propia de estados del Acta"
        texto nombre_estado_acta UK "En Blanco, Labrada, Anulada, Desestimada, Caratulada + Intermedios"
        texto descripcion "Descripción operativa opcional"
        booleano es_base_sistema "Verdadero en los 5 base; Falso en intermedios agregados"
        fecha_hora fecha_hora_creacion
    }

    ESTADO_EXPEDIENTE {
        identificador id_estado_expediente PK "Tabla independiente de estados del Expediente"
        texto nombre_estado_expediente UK "Los 9 estados base + Estados Intermedios agregados"
        texto descripcion "Descripción procesal opcional"
        booleano es_base_sistema "Verdadero en los 9 base; Falso en intermedios agregados"
        fecha_hora fecha_hora_creacion
    }

    AREA {
        identificador id_area PK "Catálogo maestro unificado (specs/006_Areas.md)"
        texto nombre_area UK
        texto estado "Alta | Baja"
    }

    EXPEDIENTE {
        identificador id_expediente PK
        texto numero_expediente_anual UK "NNNNN/AAAA"
        identificador id_estado_expediente FK "Une independientemente con ESTADO_EXPEDIENTE"
        identificador id_area_actual FK "Une con catálogo único AREA (inicial: Mesa de Entrada)"
    }

    ACTA_CONSTATACION {
        identificador id_acta PK
        texto numero_acta_8_digitos UK
        identificador id_estado_acta FK "Une con su propia tabla ESTADO_ACTA"
    }

    HISTORIAL_ESTADO_ACTA {
        identificador id_hist_estado_acta PK
        identificador id_acta FK
        identificador id_estado_acta FK "Impide eliminar el estado si fue usado históricamente"
    }

    HISTORIAL_ESTADO_EXPEDIENTE {
        identificador id_hist_estado_exp PK
        identificador id_expediente FK
        identificador id_estado_expediente FK "Impide eliminar el estado si fue usado históricamente"
    }

    AUDITORIA_ESTADO {
        identificador id_auditoria_est PK
        texto tabla_afectada "ESTADO_ACTA | ESTADO_EXPEDIENTE"
        identificador id_registro_afectado
        texto tipo_operacion "Alta | Modificacion | Baja_Fisica_Sin_Uso"
        texto valores_anteriores
        texto valores_nuevos
        fecha_hora fecha_hora_operacion
        identificador id_usuario_autor FK
    }

    USUARIO_SISTEMA {
        identificador id_usuario PK
        texto nombre_apellido
        texto rol_funcional "Secretaria del Juzgado | Juez de Faltas | Administrador"
    }
```

---

## 8. Especificación de Casos de Uso (Plantilla Vertical Estricta)

En cumplimiento del **Principio 3 de la Constitución** y la convención de `GEMINI.md`, todos los Casos de Uso utilizan sin excepción la tabla vertical obligatoria de 11 filas.

### 8.1. CU-ESU-01: Agregar Nuevo Estado Intermedio (de Acta o de Expediente)

| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 08/11/2026 |
| **Fecha de modificación** | 04/12/2026 |
| **Identificador** | CU-ESU-01 |
| **Caso de Uso** | Agregar Nuevo Estado Intermedio (de Acta o de Expediente) |
| **Nombre** | Creación de un estado intermedio personalizado en su tabla independiente |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | 1. El actor ha iniciado sesión en el sistema con cualquiera de los roles internos autorizados. |
| **Identificación del Req. Funcional** | RF-1, RF-2, RF-6, RF-7, RF-8, RF-11 |
| **Objetivo** | Incorporar desde la pestaña de "Administración" un nuevo estado intermedio en `ESTADO_ACTA` o `ESTADO_EXPEDIENTE` para que esté disponible en la operatoria de Actas o Expedientes. |
| **Descripción** | 1. El actor accede a la pestaña de "Administración" $\rightarrow$ sección "Estados".<br>2. El actor selecciona el catálogo independiente donde desea agregar el ítem: `Estados de Acta` o `Estados de Expediente`, y pulsa "Agregar".<br>3. El actor ingresa el Nombre (`nombre`) obligatorio y, opcionalmente, una Descripción (`descripcion`).<br>4. El actor confirma el alta.<br>5. El sistema valida que el `nombre` no esté vacío y no exista previamente dentro de esa misma tabla.<br>6. El sistema inserta el registro en la tabla correspondiente (`ESTADO_ACTA` o `ESTADO_EXPEDIENTE` con `es_base_sistema = Falso` como estado intermedio), registra el evento en `AUDITORIA_ESTADO` e informa el éxito de la operación. |
| **Alternativa** | **A1 (Nombre duplicado en la misma tabla):** Si en el paso 5 el `nombre` ingresado ya existe dentro del mismo catálogo seleccionado, el sistema rechaza el alta e informa que ya existe un registro con ese nombre (RF-8).<br>**A2 (Campo Nombre vacío):** Si el actor omite ingresar el campo obligatorio `nombre`, el sistema impide guardar y solicita completarlo (RF-6). |

---

### 8.2. CU-ESU-02: Modificar un Estado en Administración

| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 08/11/2026 |
| **Fecha de modificación** | 04/12/2026 |
| **Identificador** | CU-ESU-02 |
| **Caso de Uso** | Modificar un Estado en Administración |
| **Nombre** | Edición auditada del nombre o descripción de un estado |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | 1. El actor ha iniciado sesión en el sistema.<br>2. El estado seleccionado existe en su tabla respectiva. |
| **Identificación del Req. Funcional** | RF-1, RF-6, RF-8, RF-9, RF-10, RF-11 |
| **Objetivo** | Actualizar la descripción de cualquier estado, o renombrar un estado intermedio personalizado, dejando traza en auditoría. |
| **Descripción** | 1. El actor selecciona un registro dentro de `Estados de Acta` o `Estados de Expediente` y pulsa "Editar".<br>2. Si el registro es un estado base del sistema (`es_base_sistema = Verdadero`), el sistema mantiene bloqueado el campo `nombre` y habilita únicamente la edición de `descripcion`. Si es personalizado (`es_base_sistema = Falso`), habilita ambos campos.<br>3. El actor realiza los cambios y confirma.<br>4. El sistema valida la unicidad del `nombre` (si fue modificado), actualiza el registro en la tabla correspondiente y asienta los valores anteriores y nuevos en `AUDITORIA_ESTADO`. |
| **Alternativa** | **A1 (Intento de renombrar un Estado Base del Sistema):** Si se intenta alterar el `nombre` de uno de los 5 estados base de Acta o de los 9 estados base de Expediente, el sistema rechaza el cambio de nombre e informa que solo puede editarse su descripción (RF-9).<br>**A2 (Colisión de nombre con otro registro de la misma tabla):** Si el nuevo `nombre` ya existe en otro registro de la misma tabla, el sistema bloquea la edición e informa la duplicidad (RF-8). |

---

### 8.3. CU-ESU-03: Quitar un Estado Intermedio sin Uso (y Bloqueo Total cuando está en Uso)

| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 08/11/2026 |
| **Fecha de modificación** | 04/12/2026 |
| **Identificador** | CU-ESU-03 |
| **Caso de Uso** | Quitar un Estado Intermedio sin Uso (y Bloqueo Total cuando está en Uso) |
| **Nombre** | Eliminación física de un estado intermedio con cero usos y bloqueo de baja física/lógica si fue utilizado |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | 1. El actor ha iniciado sesión en el sistema.<br>2. El estado existe en su tabla respectiva. |
| **Identificación del Req. Funcional** | RF-1, RF-11, RF-12, RF-13, RF-14, RF-15 |
| **Objetivo** | Permitir quitar de la base de datos un estado intermedio personalizado que jamás haya sido utilizado (`0` usos), e impedir de forma absoluta cualquier eliminación (física o lógica) si el estado es base del sistema o si ya fue utilizado en algún Acta o Expediente. |
| **Descripción** | 1. El actor localiza un registro en `Estados de Acta` o `Estados de Expediente` dentro de la pestaña de "Administración" y selecciona la opción "Quitar / Eliminar".<br>2. El sistema verifica primero si se trata de un estado base (`es_base_sistema = Verdadero`) y luego consulta la cantidad total de referencias actuales e históricas del registro en Actas o Expedientes.<br>3. **Caso sin uso y no base (`0` vínculos):** Si el registro no es base del sistema y posee exactamente `0` usos actuales e históricos, el sistema solicita confirmación al usuario y ejecuta la **Baja Física**, eliminándolo definitivamente de su tabla y asentando el evento en `AUDITORIA_ESTADO`. |
| **Alternativa** | **A1 (Bloqueo por encontrarse en uso actual o histórico):** Si en el paso 2 el sistema detecta que el Estado fue asignado al menos una vez a un Acta o Expediente (actualmente o en su historial), el sistema bloquea la operación e informa que no puede eliminarse ni física ni lógicamente por encontrarse utilizado (RF-12 / RF-14).<br>**A2 (Bloqueo por ser Estado Base del Sistema):** Si el registro tiene `es_base_sistema = Verdadero`, el sistema impide eliminarlo incluso si aún no registra causas asociadas (RF-13). |

---

### 8.4. CU-ESU-04: Visualizar y Consultar Estados de Acta y Estados de Expediente

| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 08/11/2026 |
| **Fecha de modificación** | 04/12/2026 |
| **Identificador** | CU-ESU-04 |
| **Caso de Uso** | Visualizar y Consultar Estados de Acta y Estados de Expediente |
| **Nombre** | Consulta de las dos tablas independientes de estados en la pestaña de Administración |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | 1. El actor ha iniciado sesión en el sistema. |
| **Identificación del Req. Funcional** | RF-1, RF-2, RF-3, RF-4, RF-5, RF-16 |
| **Objetivo** | Visualizar en la pestaña de "Administración" los estados que puede tener un Acta de Constatación y los estados que puede tener un Expediente, junto con su contador de uso y su bitácora de auditoría. |
| **Descripción** | 1. El actor ingresa a la pestaña de "Administración" $\rightarrow$ "Estados".<br>2. El sistema presenta dos secciones independientes correspondientes a `ESTADO_ACTA` y `ESTADO_EXPEDIENTE`.<br>3. En cada sección se lista cada registro mostrando su Nombre, Descripción, distinción visual de si es `Base del Sistema` o `Intermedio Personalizado`, y el contador de cuántas Actas o Expedientes lo utilizan.<br>4. El actor puede filtrar por nombre o abrir el historial de auditoría (`AUDITORIA_ESTADO`) para verificar quién creó, modificó o quitó registros. |
| **Alternativa** | **A1 (Filtro sin coincidencias):** Si el término buscado no coincide con ningún estado de la sección activa, el sistema informa que no se encontraron registros. |

---

## 9. Criterios de Aceptación (Notación Gherkin)

En cumplimiento de `GEMINI.md` y del **Principio 6 de la Constitución**, se detallan los escenarios de prueba funcionales en notación Gherkin (`Dado / Cuando / Entonces`).

```gherkin
# language: es
Característica: Administración independiente de Estados de Acta y Estados de Expediente con bloqueo de baja por uso

  Escenario: 01 - Visualización de tablas independientes de Estados de Acta y Estados de Expediente en Administración
    Dado que el usuario ha iniciado sesión con cualquiera de los roles internos ("Secretaria del Juzgado", "Juez de Faltas" o "Administrador")
    Cuando accede a la pestaña de "Administración" y abre la configuración de "Estados"
    Entonces el sistema muestra de forma independiente la tabla de "Estados de Acta" (con sus 5 estados base) y la tabla de "Estados de Expediente" (con sus 9 estados base)

  Escenario: 02 - Alta exitosa de un nuevo Estado Intermedio de Expediente
    Dado que el usuario se encuentra en la pestaña de "Administración" de "Estados"
    Cuando agrega en la tabla "Estados de Expediente" el nuevo estado "En Verificación de Obra" con descripción "Estado intermedio de constatación técnica"
    Entonces el sistema crea "En Verificación de Obra" en la tabla "ESTADO_EXPEDIENTE" marcado como estado intermedio no base
    Y queda disponible para ser asignado a los Expedientes de forma independiente a su Área

  Escenario: 03 - Alta exitosa de un nuevo Estado Intermedio en la tabla propia de Actas de Constatación
    Dado que el usuario se encuentra en la sección "Estados de Acta" dentro de "Administración"
    Cuando agrega el nuevo estado "En Revisión de Inspector"
    Entonces el sistema lo registra en la tabla "ESTADO_ACTA" como un estado intermedio personalizado con 0 usos

  Escenario: 04 - Bloqueo absoluto de eliminación física y lógica cuando un Estado ya fue utilizado
    Dado que el estado intermedio "En Verificación de Obra" ya fue asignado al menos a un Expediente (como valor actual o en su historial)
    Cuando el usuario intenta quitar o dar de baja dicho estado desde la pestaña de "Administración"
    Entonces el sistema bloquea la operación
    Y muestra un mensaje informando que un estado que ha sido utilizado no puede eliminarse ni física ni lógicamente

  Escenario: 05 - Eliminación física exitosa de un Estado Intermedio personalizado con cero usos
    Dado que el usuario agregó por error el estado intermedio "Pendiente Temporal" en "ESTADO_EXPEDIENTE" (o en "ESTADO_ACTA")
    Y dicho registro no es base del sistema y posee exactamente 0 usos actuales e históricos
    Cuando el usuario selecciona la opción "Quitar" y confirma la operación
    Entonces el sistema elimina físicamente el registro de su tabla correspondiente y asienta la operación en la auditoría

  Escenario: 06 - Protección de los Estados Base del Sistema frente a eliminación o cambio de nombre
    Dado que el estado "En Descargo" en "ESTADO_EXPEDIENTE" (o "Caratulada" en "ESTADO_ACTA") es un estado base del sistema
    Cuando el usuario intenta eliminarlo o cambiar su nombre
    Entonces el sistema bloquea la eliminación y el cambio de nombre permitiendo editar únicamente su descripción
```
