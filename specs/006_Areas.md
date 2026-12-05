# Especificación Funcional: 006 - Gestión del Padrón de Áreas

**Proyecto:** Sistema de Gestión — Juzgado de Faltas (Comuna de Villa del Prado)  
**Documento:** `specs/006_Areas.md`  
**Versión:** 1.1 (MVP — Catálogo Único de Áreas y Pases de Expediente)  
**Fecha de creación:** 05/11/2026  
**Fecha de última modificación:** 04/12/2026  
**Marco Normativo de Referencia:** Resolución Comunal N° 10/26 — Anexo I: Código de Convivencia Ciudadana (Art. 10, Art. 32 a 35: Sustanciación, solicitud de informes técnicos a dependencias comunales y pases de actuaciones).

---

## 1. Propósito y Resumen Funcional (QUÉ y POR QUÉ)

### 1.1. Qué se construye
El módulo de **Padrón de Áreas** administra el registro maestro y unificado (`AREA`) de todas las dependencias comunales y sectores funcionales del Tribunal de Faltas (tales como *Mesa de Entrada, Secretaría, Despacho del Juez, Comisión Ejecutiva, Archivo Físico, Catastro, Obras Públicas/Privadas, Tránsito, Bromatología, Ambiente y Rentas*), gestionando sus atributos (`id_area`, `nombre_area`, `descripcion`), su estado operativo (`Alta` / `Baja`), el registro de auditoría de sus modificaciones y la lógica condicional de baja (baja lógica cuando posee registros vinculados o baja física cuando carece de vínculos en el sistema).

> [!NOTE]
> **Unificación MVP (`AREA` única):** Para el MVP se unificaron los conceptos de *Ubicación del Expediente* y *Área* bajo esta única entidad `AREA`, utilizada tanto para Inspectores y Actas de Constatación como para el **Área actual y los Pases de Área** del Expediente (`011_Expediente_v2.md`). La eventual separación entre `AREA` y `UBICACION_EXPEDIENTE` (puesto/estantería física) quedó reservada como evolutivo **`EV-02`** en [docs/evolutivos.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/evolutivos.md).

### 1.2. Por qué es necesario
Dentro de la operatoria híbrida (física y digital) del Juzgado de Faltas, los expedientes se transfieren entre distintas dependencias comunales mediante **Pases de Área** asignados a puestos de responsabilidad funcional (y no a personas individuales), con el fin de rastrear en tiempo real dónde se encuentra físicamente el legajo en papel y gestionar pedidos de informes técnicos (ej. a Catastro u Obras Públicas). Asimismo, las actas e inspectores requieren referenciar el **Área Interviniente**. Contar con un padrón único de Áreas garantiza consistencia referencial, trazabilidad auditada y evita la eliminación física de áreas que formen parte del historial de causas o inspecciones.

---

## 2. Glosario de Dominio

Las definiciones formales, jurídicas y operativas de todos los términos empleados en esta especificación (*Área / Dependencia Funcional, Área en Alta, Área en Baja —Baja Lógica vs. Baja Física Condicional— y Registro de Auditoría de Área*) se encuentran centralizadas en el documento rector de terminología del proyecto:

- **Referencia obligatoria:** [docs/glosario.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/glosario.md) (Sección 7).

---

## 3. Alcance del MVP y Fuera de Alcance

### 3.1. Alcance Funcional (MVP)
- Registrar nuevas Áreas en un padrón único (sin distinción de tipos) con clave primaria subrogada (`id_area`), Nombre del Área (`nombre_area`, obligatorio y único) y Descripción (`descripcion`, opcional), asignándoles inicialmente el estado `Alta`.
- Validar la unicidad del `nombre_area` en todo el padrón de áreas.
- Modificar los datos de un Área (`nombre_area` y `descripcion`) directamente sobre su registro, asentando de forma obligatoria e inmutable la traza del cambio en el Registro de Auditoría (`AUDITORIA_AREA`) sin aplicar versionado de entidades.
- Evaluar automáticamente la existencia de registros vinculados al procesar la baja de un Área en estado `Alta`:
  - Ejecutar una **Baja Lógica** (transición al estado `Baja` con registro en auditoría) cuando el Área posea Pases de Expediente, Actas de Constatación, Inspectores u otros registros vinculados en el sistema.
  - Ejecutar una **Baja Física** (eliminación definitiva del registro en la base de datos) únicamente cuando el Área no posea ningún registro vinculado en el sistema.
- Reincorporar al estado `Alta` a un Área que se encuentre en estado `Baja` (baja lógica), dejando constancia en el Registro de Auditoría.
- Habilitar permisos completos de lectura y escritura sobre el padrón de Áreas a los roles `Secretaria del Juzgado`, `Juez de Faltas` y `Administrador`.

### 3.2. Fuera de Alcance
- Ejecución de los Pases de Área de un expediente particular y registro de fechas de envío/recepción del legajo físico (corresponde a `specs/v2_ajustes_stage/011_Expediente_v2.md`).
- Separación de un catálogo independiente de **Ubicaciones Físicas** (`UBICACION_EXPEDIENTE`) diferenciado de `AREA` (documentado como evolutivo **`EV-02`** en [docs/evolutivos.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/evolutivos.md)).
- Administración del Padrón de Inspectores (especificado en `specs/004_Inspectores.md`).
- Configuración de permisos de acceso al sistema basados en el Área (los permisos del sistema se rigen por los roles `Secretaria del Juzgado`, `Juez de Faltas` y `Administrador`).

---

## 4. Actores y Permisos del Sistema

En el módulo de **Padrón de Áreas**, los tres roles internos del Juzgado cuentan con permisos completos de lectura y escritura:

| Actor | Descripción de Rol Funcional | Permisos en el Módulo de Áreas |
| :--- | :--- | :--- |
| **Secretaria del Juzgado** | Responsable administrativa de Mesa de Entrada y Secretaría del Tribunal de Faltas. | **Lectura y Escritura:** Consultar el padrón de áreas y su auditoría, registrar nuevas áreas (`Alta`), modificar su nombre o descripción, solicitar la baja de un área (lógica o física según vinculación) y reincorporar áreas de `Baja` a `Alta`. |
| **Juez de Faltas** | Autoridad máxima del Tribunal de Faltas comunal (o Asesor Letrado subrogante según Art. 8). | **Lectura y Escritura:** Acceso total idéntico a la Secretaria del Juzgado para administrar el padrón de áreas y auditar el historial de modificaciones. |
| **Administrador** | Perfil de soporte y administración integral del sistema. | **Lectura y Escritura:** Acceso total para administrar el padrón de áreas y consultar el registro de auditoría. |

---

## 5. Requerimientos Funcionales (Notación EARS)

Cada requerimiento funcional sigue estrictamente los patrones de la **Notación EARS** (*Ubicuo, Dirigido por evento, Estado, Opcional, No deseado*), expresando un único comportamiento verificable por oración.

### 5.1. Control de Acceso y Permisos
- **RF-1 (Estado):** MIENTRAS el usuario autenticado posea el rol `Secretaria del Juzgado`, `Juez de Faltas` o `Administrador`, EL SISTEMA habilitará todas las operaciones de consulta, registro, modificación, baja y reincorporación sobre el Padrón de Áreas.

### 5.2. Registro e Identificación de Áreas
- **RF-2 (Ubicuo):** EL SISTEMA asignará a cada Área registrada una clave primaria interna subrogada e inmutable (`id_area`).
- **RF-3 (Ubicuo):** EL SISTEMA exigirá el ingreso del Nombre del Área (`nombre_area`) como campo obligatorio y permitirá el ingreso de una Descripción (`descripcion`) como campo opcional.
- **RF-4 (Dirigido por evento):** CUANDO un usuario autorizado confirme el registro inicial de una nueva Área válida, EL SISTEMA creará el registro asignándole automáticamente el estado `Alta`.
- **RF-5 (No deseado):** SI el usuario intenta registrar o modificar un Área ingresando un `nombre_area` (normalizado sin distinción de mayúsculas, minúsculas ni espacios extremos) que ya pertenezca a otra Área existente en el padrón (en estado `Alta` o `Baja`), ENTONCES EL SISTEMA rechazará la operación e informará que ya existe un Área con ese nombre.
- **RF-6 (No deseado):** SI el usuario intenta guardar el alta o la modificación de un Área dejando vacío el campo obligatorio `nombre_area`, ENTONCES EL SISTEMA impedirá el guardado e indicará que el Nombre del Área es obligatorio.

### 5.3. Modificación de Datos y Registro de Auditoría (Sin Versionado)
- **RF-7 (Dirigido por evento):** CUANDO un usuario autorizado confirme la modificación del `nombre_area` o de la `descripcion` de un Área, EL SISTEMA actualizará directamente los atributos sobre el registro existente sin crear una nueva versión de la entidad.
- **RF-8 (Dirigido por evento):** CUANDO se registre el alta inicial, la modificación de atributos (`nombre_area`, `descripcion`) o el cambio de estado (`Alta` $\leftrightarrow$ `Baja`) de un Área, EL SISTEMA insertará automáticamente en la misma transacción un registro inmutable en el historial de auditoría (`AUDITORIA_AREA`) conteniendo el tipo de operación, los valores anteriores, los valores nuevos, el motivo u observación, la fecha-hora exacta del sistema y el usuario autor.
- **RF-9 (Ubicuo):** EL SISTEMA preservará en modo de solo lectura todos los registros de `AUDITORIA_AREA`, impidiendo su edición o borrado mientras exista el Área auditada.

### 5.4. Regla Condicional de Baja (Baja Lógica vs. Baja Física) y Reincorporación
- **RF-10 (Dirigido por evento):** CUANDO un usuario autorizado solicite dar de baja a un Área que se encuentra en estado `Alta`, EL SISTEMA verificará automáticamente si dicha Área posee registros vinculados en el sistema (Pases de Expediente, Actas de Constatación, Inspectores asociados u otras actuaciones).
- **RF-11 (Estado):** MIENTRAS el Área a dar de baja posea al menos un (1) registro vinculado en el sistema, EL SISTEMA ejecutará únicamente una **Baja Lógica**, cambiando su estado de `Alta` a `Baja`, exigiendo un motivo de baja y conservando intacto el registro en la base de datos para mantener la integridad referencial.
- **RF-12 (Estado):** MIENTRAS el Área a dar de baja no posea ningún registro vinculado en todo el sistema (cero Pases de Expediente, cero Actas y cero Inspectores asociados), EL SISTEMA ejecutará una **Baja Física** previa confirmación del usuario, eliminando definitivamente el registro del Área de la base de datos.
- **RF-13 (Dirigido por evento):** CUANDO un usuario autorizado solicite reincorporar (pasar nuevamente a `Alta`) a un Área que se encuentra en estado `Baja` indicando el motivo de reincorporación, EL SISTEMA cambiará el estado del Área de `Baja` a `Alta` y registrará la operación en `AUDITORIA_AREA`.
- **RF-14 (Estado):** MIENTRAS se seleccione un Área para un nuevo Pase de Expediente, una nueva Acta o una nueva vinculación de Inspector, EL SISTEMA listará como seleccionables únicamente a las Áreas cuyo estado actual sea `Alta`.

### 5.5. Consulta del Padrón y de su Auditoría
- **RF-15 (Ubicuo):** EL SISTEMA permitirá buscar y filtrar Áreas en el padrón por Nombre del Área, texto en su Descripción y estado operativo (`Alta` o `Baja`).
- **RF-16 (Ubicuo):** EL SISTEMA permitirá visualizar desde el detalle de cualquier Área registrada (en estado `Alta` o `Baja`) el listado cronológico descendente de todos sus eventos en `AUDITORIA_AREA`.

---

## 6. Matriz de Transición de Estados del Área

En cumplimiento estricto del **Principio 5 de la Constitución**, la siguiente matriz regula el ciclo de vida transaccional de cada registro en la entidad `AREA`:

| Estado Origen | Disparador / Evento | Actor Autorizado | Estado Destino | Validaciones Clave |
| :--- | :--- | :--- | :--- | :--- |
| **`[ Inexistente / Nuevo Registro ]`** | Confirmar el registro inicial de una nueva Área en el Padrón. | Secretaria del Juzgado / Juez de Faltas / Administrador | **`Alta`** | 1. Campo `nombre_area` obligatorio y no vacío.<br>2. `nombre_area` único en todo el padrón.<br>3. Se genera registro inicial en `AUDITORIA_AREA`. |
| **`Alta`** | Confirmar la modificación de atributos (`nombre_area` o `descripcion`). | Secretaria del Juzgado / Juez de Faltas / Administrador | **`Alta`** | 1. Al menos un atributo modificado respecto al valor actual.<br>2. Unicidad de `nombre_area` si fue modificado.<br>3. Se actualiza la ficha sin versionar y se inserta traza en `AUDITORIA_AREA` con valores anteriores y nuevos. |
| **`Alta`** | Confirmar la solicitud de Baja de un Área **con registros vinculados** (Pases de Expediente, Actas, Inspectores, etc.). | Secretaria del Juzgado / Juez de Faltas / Administrador | **`Baja`** *(Baja Lógica)* | 1. El sistema comprueba que existe $\ge 1$ registro vinculado al `id_area`.<br>2. Motivo de baja obligatorio.<br>3. Se bloquea el borrado físico, pasa a estado `Baja`, deja de ser seleccionable para nuevas operaciones y se registra en `AUDITORIA_AREA`. |
| **`Alta`** | Confirmar la solicitud de Baja de un Área **sin registros vinculados**. | Secretaria del Juzgado / Juez de Faltas / Administrador | **`[ Eliminado Físicamente ]`** *(Baja Física)* | 1. El sistema comprueba que existen cero (0) registros vinculados al `id_area` en todo el sistema.<br>2. Confirmación explícita del usuario.<br>3. Eliminación física definitiva del registro en la base de datos. |
| **`Baja`** | Confirmar la reincorporación (paso nuevamente a `Alta`) del Área. | Secretaria del Juzgado / Juez de Faltas / Administrador | **`Alta`** | 1. Motivo de reincorporación obligatorio.<br>2. Se asienta traza en `AUDITORIA_AREA` y el área vuelve a estar habilitada en los selectores del sistema. |
| **`Baja`** | Confirmar la modificación de atributos (`nombre_area` o `descripcion`). | Secretaria del Juzgado / Juez de Faltas / Administrador | **`Baja`** | 1. Unicidad de `nombre_area` si fue modificado.<br>2. Se actualiza el registro manteniendo el estado `Baja` y se inserta traza en `AUDITORIA_AREA`. |

---

## 7. Modelado Visual Conceptual (Mermaid.js)

### 7.1. Diagrama de Estados del Área (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
    [*] --> Alta : Registro inicial de Área en el Padrón (RF-4)

    state Alta {
        [*] --> OperativaEnSistema
        OperativaEnSistema : Disponible para Pases de Expediente, Actas e Inspectores (RF-14)
        OperativaEnSistema : Permite edición auditada de nombre_area y descripcion (RF-7 / RF-8)
    }

    Alta --> Alta : Modificación de nombre_area o descripcion (Registra Auditoría - RF-7)
    Alta --> Baja : Solicitud de Baja CON registros vinculados (Baja Lógica - RF-11)
    Alta --> [*] : Solicitud de Baja SIN registros vinculados (Baja Física / Eliminación - RF-12)

    state Baja {
        [*] --> InactivaConHistorial
        InactivaConHistorial : No seleccionable para nuevos Pases ni nuevas Actas (RF-14)
        InactivaConHistorial : Conserva integridad en Expedientes, Actas e Inspectores históricos (RF-11)
    }

    Baja --> Alta : Reincorporación a Alta (Registra Auditoría - RF-13)
    Baja --> Baja : Modificación de nombre_area o descripcion (Registra Auditoría - RF-7)
```

---

### 7.2. Diagrama de Secuencia: Edición Auditada y Evaluación Condicional de Baja del Área (`sequenceDiagram`)

```mermaid
sequenceDiagram
    autonumber
    actor Usuario as Secretaria / Juez / Administrador
    participant ModuloArea as Módulo Padrón de Áreas
    participant ModulosConsumidores as Módulos Expediente / Actas / Inspectores

    Note over Usuario,ModulosConsumidores: 1. Modificación de nombre/descripción con Registro de Auditoría (sin versionado)
    Usuario->>ModuloArea: Modifica nombre_area / descripcion (id_area = 4) y confirma
    ModuloArea->>ModuloArea: Valida que nombre_area no esté vacío y sea único (RF-5 / RF-6)
    ModuloArea->>ModuloArea: Actualiza registro en AREA e inserta traza en AUDITORIA_AREA (RF-7 / RF-8)
    ModuloArea-->>Usuario: Confirma actualización y registro en auditoría

    Note over Usuario,ModulosConsumidores: 2. Solicitud de Baja de Área (Evaluación Condicional RF-10)
    Usuario->>ModuloArea: Solicita dar de Baja al Área (id_area = 4)
    ModuloArea->>ModulosConsumidores: Verifica si existen Pases de Expediente, Actas o Inspectores vinculados a id_area = 4
    alt Posee registros vinculados (>= 1 Pase, Acta o Inspector)
        ModulosConsumidores-->>ModuloArea: Informa existencia de registros vinculados
        ModuloArea-->>Usuario: Informa que se aplicará Baja Lógica y solicita Motivo de Baja
        Usuario->>ModuloArea: Ingresa Motivo de Baja y confirma
        ModuloArea->>ModuloArea: Cambia estado a "Baja" e inserta evento en AUDITORIA_AREA (RF-11)
        ModuloArea-->>Usuario: Confirma Baja Lógica (estado = "Baja", referencias históricas intactas)
    else No posee ningún registro vinculado (0 vínculos en el sistema)
        ModulosConsumidores-->>ModuloArea: Informa cero (0) registros vinculados
        ModuloArea-->>Usuario: Informa ausencia de vínculos y solicita confirmar Baja Física
        Usuario->>ModuloArea: Confirma eliminación
        ModuloArea->>ModuloArea: Elimina físicamente el registro de la base de datos (RF-12)
        ModuloArea-->>Usuario: Confirma Baja Física definitiva
    end
```

---

### 7.3. Modelo Entidad-Relación Conceptual (`erDiagram`)

```mermaid
erDiagram
    AREA ||--o{ AUDITORIA_AREA : "registra cambios en"
    USUARIO_SISTEMA ||--o{ AUDITORIA_AREA : "ejecuta operación"
    AREA ||--o{ VINCULO_EXPEDIENTE_ACTA_INSPECTOR : "interviene / recibe pases en"

    AREA {
        identificador id_area PK "Clave primaria subrogada inmutable"
        texto nombre_area UK "Nombre único del área o dependencia (ej. Catastro, Mesa de Entrada)"
        texto descripcion "Descripción opcional de funciones o alcance del área"
        texto estado "Alta | Baja"
        fecha_hora fecha_hora_creacion "Marca temporal de alta inicial"
        fecha_hora fecha_hora_ultima_modificacion "Marca temporal de última actualización"
    }

    AUDITORIA_AREA {
        identificador id_auditoria_area PK
        identificador id_area FK "Área auditada"
        texto tipo_operacion "Alta_Inicial | Modificacion_Datos | Baja_Logica | Reincorporacion_Alta"
        texto valores_anteriores "Detalle de los campos antes del cambio (nulo en Alta_Inicial)"
        texto valores_nuevos "Detalle de los campos después del cambio"
        texto motivo_observacion "Justificación en baja lógica, reincorporación o edición"
        fecha_hora fecha_hora_operacion "Instante exacto de la operación"
        identificador id_usuario_autor FK "Secretaria, Juez o Administrador que realizó el cambio"
    }

    USUARIO_SISTEMA {
        identificador id_usuario PK
        texto nombre_apellido
        texto rol_funcional "Secretaria del Juzgado | Juez de Faltas | Administrador"
    }

    VINCULO_EXPEDIENTE_ACTA_INSPECTOR {
        identificador id_vinculo PK
        identificador id_area FK "Determina si aplica Baja Lógica (si existe) o Baja Física (si no existe)"
    }
```

---

## 8. Especificación de Casos de Uso (Plantilla Vertical Estricta)

En cumplimiento del **Principio 3 de la Constitución** y la convención de `GEMINI.md`, todos los Casos de Uso utilizan sin excepción la tabla vertical obligatoria de 11 filas.

### 8.1. CU-ARE-01: Registrar Nueva Área en el Padrón

| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 05/11/2026 |
| **Fecha de modificación** | 05/11/2026 |
| **Identificador** | CU-ARE-01 |
| **Caso de Uso** | Registrar Nueva Área en el Padrón |
| **Nombre** | Alta inicial de una dependencia comunal o sector funcional en el padrón unificado de Áreas |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | 1. El actor ha iniciado sesión en el sistema con cualquiera de los roles internos autorizados. |
| **Identificación del Req. Funcional** | RF-1, RF-2, RF-3, RF-4, RF-5, RF-6, RF-8 |
| **Objetivo** | Incorporar una nueva Área en estado `Alta` al padrón unificado para que pueda utilizarse en Pases de Expediente, Actas e Inspectores. |
| **Descripción** | 1. El actor accede al módulo de Padrón de Áreas y selecciona la opción "Nueva Área".<br>2. El actor ingresa el Nombre del Área (`nombre_area`, ej. *"Catastro"* o *"Obras Públicas"*).<br>3. Opcionalmente, el actor ingresa una Descripción (`descripcion`).<br>4. El actor confirma el registro.<br>5. El sistema valida que `nombre_area` no esté vacío y no exista previamente en el padrón.<br>6. El sistema crea el registro del Área con un `id_area` único en estado `Alta`, genera el asiento inicial en `AUDITORIA_AREA` con la fecha/hora y el usuario autor, e informa el éxito de la operación. |
| **Alternativa** | **A1 (Nombre de Área duplicado):** Si en el paso 5 el `nombre_area` ingresado ya pertenece a otra Área registrada (en estado `Alta` o `Baja`), el sistema rechaza el guardado e informa que ya existe un Área con ese nombre (RF-5).<br>**A2 (Nombre de Área vacío):** Si el actor omite completar el campo obligatorio `nombre_area`, el sistema impide confirmar el registro y solicita ingresarlo (RF-6). |

---

### 8.2. CU-ARE-02: Modificar Datos de un Área (con Registro de Auditoría)

| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 05/11/2026 |
| **Fecha de modificación** | 05/11/2026 |
| **Identificador** | CU-ARE-02 |
| **Caso de Uso** | Modificar Datos de un Área (con Registro de Auditoría) |
| **Nombre** | Actualización de nombre o descripción de un Área dejando traza inmutable en auditoría |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | 1. El actor ha iniciado sesión en el sistema.<br>2. El Área a editar existe en el padrón (en estado `Alta` o `Baja`). |
| **Identificación del Req. Funcional** | RF-1, RF-3, RF-5, RF-6, RF-7, RF-8, RF-9 |
| **Objetivo** | Actualizar el nombre o la descripción de un Área directamente sobre su registro, conservando en la bitácora de auditoría los valores anteriores y los valores nuevos. |
| **Descripción** | 1. El actor selecciona un Área del padrón y elige la opción "Editar Área".<br>2. El sistema presenta los datos actuales (`nombre_area` y `descripcion`).<br>3. El actor modifica el `nombre_area` y/o la `descripcion` e ingresa opcionalmente una observación del cambio.<br>4. El actor confirma la modificación.<br>5. El sistema valida que `nombre_area` no esté vacío ni colisione con el nombre de otra Área existente.<br>6. El sistema actualiza los campos en la entidad `AREA` y registra en la misma transacción una fila inmutable en `AUDITORIA_AREA` detallando los valores anteriores, los valores nuevos, la fecha/hora y el usuario autor. |
| **Alternativa** | **A1 (Colisión de Nombre de Área al editar):** Si el nuevo `nombre_area` ingresado ya corresponde a otra Área distinta de la que se está editando, el sistema bloquea la actualización e informa la duplicidad (RF-5).<br>**A2 (Confirmación sin cambios):** Si el actor confirma el formulario sin haber modificado ningún dato respecto a los valores actuales, el sistema no realiza escrituras ni genera registros de auditoría redundantes. |

---

### 8.3. CU-ARE-03: Dar de Baja un Área (Baja Lógica vs. Baja Física Condicional) y Reincorporar a Alta

| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 05/11/2026 |
| **Fecha de modificación** | 05/11/2026 |
| **Identificador** | CU-ARE-03 |
| **Caso de Uso** | Dar de Baja un Área (Baja Lógica vs. Baja Física Condicional) y Reincorporar a Alta |
| **Nombre** | Procesamiento condicional de baja (lógica si posee vínculos o física si no los posee) y reincorporación a Alta |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | 1. El actor ha iniciado sesión en el sistema.<br>2. El Área seleccionada se encuentra registrada en el padrón. |
| **Identificación del Req. Funcional** | RF-1, RF-8, RF-10, RF-11, RF-12, RF-13, RF-14 |
| **Objetivo** | Dar de baja a un Área aplicando automáticamente baja lógica (`Baja`) cuando tiene Pases de Expediente, Actas o Inspectores asociados, o baja física (eliminación definitiva) cuando no posee ningún registro vinculado; así como permitir volver a estado `Alta` a un Área en `Baja`. |
| **Descripción** | 1. El actor selecciona un Área en estado `Alta` y acciona la opción "Dar de Baja".<br>2. El sistema verifica automáticamente si existen registros vinculados al `id_area` (Pases de Expediente, Actas de Constatación, Inspectores, etc.).<br>3. **Caso con registros vinculados (Baja Lógica):** El sistema informa que el Área posee registros asociados, solicita ingresar el motivo de baja y, al confirmar el actor, cambia el estado del Área a `Baja` y guarda el evento en `AUDITORIA_AREA`.<br>4. **Caso sin registros vinculados (Baja Física):** Si el sistema comprueba que el Área no tiene ningún registro vinculado, advierte al actor que se procederá a la eliminación física definitiva y, tras su confirmación, borra el registro de la base de datos. |
| **Alternativa** | **A1 (Reincorporación de estado Baja a estado Alta):** Si el actor selecciona un Área que se encuentra en estado `Baja` y elige la opción "Dar de Alta / Reincorporar", el sistema solicita el motivo de reincorporación, cambia su estado nuevamente a `Alta` y registra la traza en `AUDITORIA_AREA` (RF-13).<br>**A2 (Omisión de motivo en Baja Lógica o Reincorporación):** Si el actor intenta confirmar una baja lógica o una reincorporación dejando en blanco el motivo justificativo, el sistema impide completar la transición y exige dicho campo. |

---

### 8.4. CU-ARE-04: Consultar Padrón de Áreas e Historial de Auditoría

| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 05/11/2026 |
| **Fecha de modificación** | 05/11/2026 |
| **Identificador** | CU-ARE-04 |
| **Caso de Uso** | Consultar Padrón de Áreas e Historial de Auditoría |
| **Nombre** | Búsqueda de Áreas por estado, nombre o descripción y consulta de su bitácora de auditoría |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | 1. El actor ha iniciado sesión en el sistema. |
| **Identificación del Req. Funcional** | RF-1, RF-9, RF-14, RF-15, RF-16 |
| **Objetivo** | Consultar el listado de Áreas en estado `Alta` y `Baja` y auditar el historial completo de modificaciones y cambios de estado de cada Área. |
| **Descripción** | 1. El actor ingresa al listado del Padrón de Áreas.<br>2. El sistema muestra la tabla de Áreas indicando su ID, Nombre del Área, Descripción y Estado (`Alta` o `Baja`).<br>3. El actor filtra el listado por estado (`Alta` / `Baja`) o busca por coincidencia de texto en `nombre_area` o `descripcion`.<br>4. El actor selecciona un Área y abre su "Historial de Auditoría".<br>5. El sistema despliega en orden cronológico descendente todas las operaciones registradas en `AUDITORIA_AREA` (alta inicial, ediciones con valores anteriores y nuevos, bajas lógicas y reincorporaciones, con fecha, hora y usuario autor). |
| **Alternativa** | **A1 (Búsqueda sin resultados):** Si ninguna Área coincide con el filtro ingresado, el sistema informa que no se encontraron registros para el criterio de búsqueda. |

---

## 9. Criterios de Aceptación (Notación Gherkin)

En cumplimiento de `GEMINI.md` y del **Principio 6 de la Constitución**, se detallan los escenarios de prueba funcionales en notación Gherkin (`Dado / Cuando / Entonces`).

```gherkin
# language: es
Característica: Gestión, auditoría y baja condicional del Padrón de Áreas

  Escenario: 01 - Registro exitoso de una nueva Área en estado Alta
    Dado que el usuario ha iniciado sesión con el rol "Secretaria del Juzgado"
    Y no existe ninguna Área registrada con el nombre "Catastro"
    Cuando registra una nueva Área con nombre "Catastro" y descripción "Dirección de Catastro Comunal para informes parcelarios"
    Entonces el sistema crea el registro del Área con un identificador interno único y estado "Alta"
    Y genera el registro inicial en el historial de auditoría del Área con fecha, hora y usuario autor

  Escenario: 02 - Modificación de datos de un Área con generación de registro de auditoría sin versionado
    Dado que existe el Área con identificador "4", nombre "Obras Publicas" y descripción "Control de obras" en estado "Alta"
    Cuando el usuario modifica el nombre a "Obras Públicas y Privadas" y confirma la edición
    Entonces el sistema actualiza el nombre sobre el mismo registro del Área "4" sin crear un nuevo identificador de Área
    Y registra una entrada inmutable en la auditoría indicando el valor anterior "Obras Publicas" y el valor nuevo "Obras Públicas y Privadas"

  Escenario: 03 - Baja Lógica (paso a estado Baja) cuando el Área posee Pases de Expediente, Actas o Inspectores vinculados
    Dado que el Área "Catastro" se encuentra en estado "Alta"
    Y dicha Área tiene al menos un Pase de Expediente o una actuación vinculada en el sistema
    Cuando el usuario solicita dar de baja al Área "Catastro" ingresando el motivo "Reestructuración administrativa comunal"
    Entonces el sistema conserva el registro en la base de datos cambiando su estado a "Baja"
    Y registra el evento de baja lógica en el historial de auditoría del Área
    Y el Área "Catastro" deja de aparecer como opción seleccionable para nuevos Pases de Expediente manteniendo intacta su referencia en los pases históricos

  Escenario: 04 - Baja Física (eliminación definitiva) cuando el Área no posee ningún registro vinculado
    Dado que el Área "Archivo Anexo Temporal" fue dada de alta recientemente y se encuentra en estado "Alta"
    Y el Área "Archivo Anexo Temporal" tiene cero Pases de Expediente, cero Actas y cero Inspectores vinculados en todo el sistema
    Cuando el usuario solicita dar de baja al Área "Archivo Anexo Temporal" y confirma la eliminación
    Entonces el sistema ejecuta una baja física eliminando definitivamente el registro del Área de la base de datos

  Escenario: 05 - Reincorporación exitosa de un Área desde el estado Baja al estado Alta
    Dado que el Área "Catastro" se encuentra en estado "Baja" por una baja lógica previa
    Cuando el usuario selecciona la opción de reincorporar al Área "Catastro" indicando el motivo "Reactivación de dependencia"
    Entonces el sistema cambia el estado del Área "Catastro" a "Alta"
    Y asienta la reincorporación en su historial de auditoría
    Y el Área vuelve a estar habilitada en los selectores del sistema

  Escenario: 06 - Rechazo de registro o edición por duplicidad de Nombre del Área
    Dado que ya existe en el padrón un Área con el nombre "Mesa de Entrada"
    Cuando un usuario intenta registrar una nueva Área ingresando el nombre "Mesa de Entrada" (o "mesa de entrada")
    Entonces el sistema rechaza la operación
    Y muestra un mensaje indicando que ya existe un Área registrada con ese nombre
```
