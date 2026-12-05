# Especificación Funcional: 001 - Gestión de Actas de Constatación (Versión 2 — Ajustes Stage)

**Proyecto:** Sistema de Gestión — Juzgado de Faltas (Comuna de Villa del Prado)  
**Documento:** `specs/v2_ajustes_stage/001_ActaConstatacion_v2.md`  
**Versión:** 2.1 (Ajustes funcionales sobre MVP — Aislada de `specs/001_ActaConstatacion.md`)  
**Fecha de creación:** 24/11/2026  
**Fecha de última modificación:** 03/12/2026  
**Marco Normativo de Referencia:** Resolución Comunal N° 10/26 — Creación de la Justicia de Faltas y Código de Convivencia Ciudadana (Arts. 10, 12, 13, 14, 15, 16, 24 y 30).

---

## 1. Propósito y Resumen Funcional (QUÉ y POR QUÉ)

### 1.1. Qué se construye
Esta especificación V2 actualiza las reglas de negocio del módulo de **Actas de Constatación**, que actúa como **espejo fiel e inmutable del documento físico** labrado por los inspectores comunales. Incorpora los ajustes definidos tras la validación de `stage`:
1. Bloqueo estricto de coincidencia entre **Inspector Actuante** e **Inspector titular del Talonario** (se elimina la excepción manual).
2. Campo **Notificación en el acto** como **texto libre obligatorio** (dónde/cómo se entregó o dejó el acta).
3. Indicador **Firma** como atributo **booleano** (casilla de verificación), manteniendo **opcionales** los datos del receptor (`Nombre`, `Documento`, `Carácter`) aun cuando esté marcada como firmada.
4. Bloque **Presunto Infractor** separado y campo **Rol** en **Otros involucrados** como **texto libre** (desafectando la tabla paramétrica `Tipo_Rol_Involucrado`).
5. **Iteraciones de Acta habilitadas únicamente antes de caratular (incluyendo edición de fecha y firma):** la última iteración vigente es la que se caratula y **habilita explícitamente la edición de la fecha/hora del hecho y de la firma/datos de receptor** (además del resto de campos de la constatación) manteniendo inmutables las iteraciones anteriores; una vez caratulada, el Acta queda congelada definitivamente sin admitir nuevas iteraciones (toda corrección posterior se gestiona dentro del Expediente según `011_Expediente_v2.md`).
6. **Caratulación directa:** al caratular se crea el Expediente automáticamente en estado `Caratulado` y área inicial **`Mesa de Entrada`** (`AREA`), sin solicitar motivo ni selector de custodia.
7. Separación del historial e iteraciones en una **pestaña dedicada** en la vista de detalle del Acta.

### 1.2. Por qué es necesario
El Acta de Constatación digital debe reflejar fielmente lo escrito en el talonario en papel sin imponer restricciones artificiales donde el inspector anota datos libres (notificación en el acto, roles de terceros o recepción incompleta), permitiendo subsanar antes de caratular errores de tipeo en cualquier dato del papel —incluyendo **fecha/hora** y **constancia de firma**—, pero garantizando control estricto de asignación de talonarios e inmutabilidad definitiva una vez caratulada.

---

## 2. Glosario de Dominio

Las definiciones base se mantienen en [glosario.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/glosario.md), con las siguientes precisiones para la V2:
- **Espejo del Documento Físico:** Principio operativo por el cual el Acta registrada refleja exactamente los datos asentados en el formulario en papel; cualquier error o rectificación detectada luego de la caratulación se analiza y corrige en el Expediente sin alterar el Acta congelada.
- **Iteración Pre-Caratulación:** Versión inmutable y numerada secuencialmente (`Iteración 1..N`) admitida exclusivamente mientras el Acta permanece en estado `Labrada / Registrada` o `Iterada / Rectificada` (antes de pasar a `Caratulada`), habilitando corregir cualquiera de sus datos constatados —incluyendo **fecha/hora del hecho** y **firma**— dejando intactas las versiones previas.

---

## 3. Alcance del MVP (V2) y Fuera de Alcance

### 3.1. Alcance Funcional (V2)
- Seleccionar un Formulario en Blanco de ocho (8) dígitos validando coincidencia obligatoria entre el Inspector Actuante y el titular del Talonario.
- Registrar la `Iteración 1` inmutable del Acta de Constatación con fecha, hora, lugar, constatación, notificación en el acto en texto libre obligatorio e indicador booleano de firma.
- Validar el cumplimiento de la Regla Polimórfica 1 de 3 identificadores (Presunto Infractor, Dominio Vehicular o Nomenclatura Catastral) y al menos un (1) artículo imputado.
- Registrar en bloques separados al Presunto Infractor y a Otros involucrados con su Rol en texto libre.
- Permitir cargar de forma opcional los datos del receptor de copia (nombre, documento y carácter) independientemente del estado booleano de firma.
- Generar nuevas iteraciones numeradas e inmutables (`Iteración 2..N`) exclusivamente antes de caratular el Acta, exigiendo motivo obligatorio y **habilitando la edición de fecha/hora del hecho y de la firma (checkbox y datos opcionales de receptor)** además del resto de datos del acta.
- Anular formularios en estado `En Blanco` por causal `Erróse` o `Falta Reparable` (Art. 15) sin generar expediente.
- Desestimar actas registradas o iteradas (Art. 12) bloqueando su caratulación e iteraciones.
- Caratular directamente la última iteración vigente sin solicitar motivo ni custodia, aperturando el Expediente 1 a 1 en **`Mesa de Entrada`** y congelando definitivamente el Acta.
- Consultar el detalle del Acta separando el contenido vigente de la pestaña dedicada de Historiales e Iteraciones.

### 3.2. Fuera de Alcance
- Edición de artículos, presunto infractor, bien asociado u otros involucrados una vez que el Acta fue `Caratulada` (se gestiona exclusivamente dentro del Expediente según `011_Expediente_v2.md`).
- Alta, baja y reasignación de Talonarios (`005_Talonarios.md`) y padrón de Inspectores (`004_Inspectores.md`).
- Liquidación de multas en UEC, Pago Voluntario y Sentencias (`015_SancionesPorExpediente_v2.md`).

---

## 4. Actores y Permisos del Sistema

| Actor | Descripción de Rol Funcional | Permisos en el Módulo de Actas de Constatación (V2) |
| :--- | :--- | :--- |
| **Secretaria del Juzgado** | Responsable administrativa de Mesa de Entrada y Secretaría. | Registrar actas, adjuntar digitalizaciones, iterar actas **antes de caratular** (incluyendo fecha y firma), anular formularios en blanco, caratular directamente, registrar desestimaciones y consultar pestaña de historiales. |
| **Juez de Faltas** | Autoridad máxima del Tribunal de Faltas comunal. | Acceso total idéntico a Secretaría, incluida la desestimación (Art. 12) y auditoría de historiales. |
| **Administrador** | Perfil de soporte y administración integral del sistema. | Acceso total a todas las operaciones del módulo y consulta de trazabilidad. |

---

## 5. Requerimientos Funcionales (Notación EARS)

### 5.1. Numeración, Talonario y Coincidencia Obligatoria de Inspector
- **RF-AC-01 (Ubicuo):** EL SISTEMA identificará cada Acta de Constatación mediante un número correlativo único de exactamente ocho (8) dígitos numéricos preexistente en un Talonario asignado.
- **RF-AC-02 (Estado):** MIENTRAS un formulario de talonario se encuentre en estado `En Blanco`, EL SISTEMA permitirá seleccionarlo para registrar una constatación (`Iteración 1`) o para anularlo por `Erróse` o `Falta Reparable`.
- **RF-AC-03 (No deseado):** SI el número de acta ingresado no existe en ningún talonario precargado o su estado es distinto de `En Blanco`, ENTONCES EL SISTEMA bloqueará la carga inicial e informará el motivo.
- **RF-AC-04 (No deseado):** SI el Inspector Actuante seleccionado no coincide con el Inspector al que se encuentra asignado el Talonario del formulario elegido, ENTONCES EL SISTEMA bloqueará la operación e impedirá guardar el acta (eliminando cualquier opción de excepción manual).

### 5.2. Registro de Constatación, Notificación Libre, Firma Booleana e Involucrados
- **RF-AC-05 (Ubicuo):** EL SISTEMA exigirá en toda carga de constatación la fecha y hora del hecho (no futura), el lugar de comisión, la descripción del hecho constatado, el Inspector Actuante (coincidente con el talonario) y el campo de texto libre obligatorio `notificacion_acto` indicando dónde y cómo se notificó o dejó el acta.
- **RF-AC-06 (No deseado):** SI el usuario intenta confirmar la carga de un Acta de Constatación dejando vacío el campo `notificacion_acto` o ingresando una fecha/hora futura, ENTONCES EL SISTEMA rechazará el guardado e indicará los campos obligatorios inválidos.
- **RF-AC-07 (Ubicuo):** EL SISTEMA representará la constancia de firma del acta mediante un indicador booleano (`acta_firmada`: Verdadero/Falso en formato casilla de verificación) y mantendrá como campos opcionales el nombre del receptor, documento del receptor y carácter del receptor independientemente de si `acta_firmada` se encuentra marcado o desmarcado.
- **RF-AC-08 (Ubicuo):** EL SISTEMA validará en cada registro de constatación la Regla Polimórfica 1 de 3 exigiendo completar al menos uno de los siguientes bloques: (1) Presunto Infractor (Persona Física o Jurídica), (2) Vehículo (1 único dominio), o (3) Inmueble (1 única nomenclatura catastral), y exigirá imputar como mínimo un (1) artículo vigente del Código de Convivencia.
- **RF-AC-09 (No deseado):** SI el usuario intenta guardar un Acta de Constatación sin completar al menos uno de los tres identificadores polimórficos o sin vincular al menos un (1) artículo del Código de Convivencia, ENTONCES EL SISTEMA impedirá el guardado e informará la regla incumplida.
- **RF-AC-10 (Ubicuo):** EL SISTEMA mantendrá el bloque del **Presunto Infractor** separado del bloque **Otros involucrados**, y permitirá registrar cero o más personas en **Otros involucrados** ingresando su `rol_involucrado` en un campo de texto libre obligatorio por cada involucrado agregado (sin dependencia de la tabla `Tipo_Rol_Involucrado`).
- **RF-AC-11 (Opcional):** DONDE el Inspector Actuante haya dispuesto medidas precautorias en el acto, EL SISTEMA permitirá registrar tipo de medida, bien afectado y motivo de imposición.
- **RF-AC-12 (Dirigido por evento):** CUANDO un usuario adjunte archivos digitalizados al Acta, EL SISTEMA exigirá título descriptivo y categoría documental antes de confirmar la subida.

### 5.3. Iteraciones Exclusivamente Pre-Caratulación (con Edición de Fecha y Firma) y Congelamiento Definitivo
- **RF-AC-13 (Estado):** MIENTRAS un Acta de Constatación se encuentre en estado `Labrada / Registrada` o `Iterada / Rectificada` (antes de ser caratulada), EL SISTEMA permitirá generar nuevas iteraciones numeradas e inmutables (`Iteración N+1`) precargadas con la iteración anterior (`N`) exigiendo un motivo obligatorio y al menos un cambio real, **habilitando explícitamente la edición de la fecha y hora del hecho (`fecha_hora_hecho`, validando que no sea futura) y de la firma (`acta_firmada` y los campos opcionales del receptor)** además de lugar, hecho, notificación, sujetos, bien y artículos.
- **RF-AC-14 (Ubicuo):** EL SISTEMA conservará inmutable en modo de solo lectura toda iteración confirmada (`Iteración 1..N`), registrando fecha-hora exacta, usuario autor, motivo y detalle de campos modificados.
- **RF-AC-15 (No deseado):** SI un usuario intenta generar una nueva iteración sobre un Acta de Constatación que ya se encuentra en estado `Caratulada`, `Anulada` o `Desestimada`, ENTONCES EL SISTEMA bloqueará la operación e informará que el Acta está congelada de forma definitiva y que toda rectificación posterior sobre una causa caratulada debe realizarse dentro del Expediente.
- **RF-AC-16 (No deseado):** SI el usuario intenta confirmar una iteración pre-caratulación sin motivo, sin cambios respecto de la iteración vigente, ingresando una fecha/hora futura, incumpliendo la Regla 1 de 3 o sin artículos imputados, ENTONCES EL SISTEMA rechazará la confirmación.

### 5.4. Caratulación Directa, Anulación, Desestimación y Vista por Pestañas
- **RF-AC-17 (Dirigido por evento):** CUANDO un usuario autorizado ejecute la acción **Caratular** sobre un Acta en estado `Labrada / Registrada` o `Iterada / Rectificada`, EL SISTEMA tomará automáticamente la **última iteración vigente (`N`)**, cambiará el estado del Acta a `Caratulada`, congelará definitivamente el Acta bloqueando nuevas iteraciones y solicitará al Módulo de Expedientes la apertura directa 1 a 1 en estado `Caratulado` y área inicial **`Mesa de Entrada`** (catálogo `AREA`), **sin exigir motivo ni selector de custodia**.
- **RF-AC-18 (Dirigido por evento):** CUANDO un usuario autorizado anule un formulario `En Blanco` indicando causal `Erróse` o `Falta Reparable` (Art. 15) y observación obligatoria, EL SISTEMA cambiará el estado a `Anulada` sin generar Expediente.
- **RF-AC-19 (Dirigido por evento):** CUANDO un usuario autorizado desestime un Acta en estado `Labrada / Registrada` o `Iterada / Rectificada` invocando una causal del Art. 12 y fundamento obligatorio, EL SISTEMA cambiará el estado a `Desestimada` e inmovilizará definitivamente el Acta.
- **RF-AC-20 (Ubicuo):** EL SISTEMA organizará la vista de detalle de cada Acta de Constatación separando los datos de la iteración vigente (o congelada) en una vista principal y agrupando el historial de auditoría y la línea de tiempo de iteraciones en una **pestaña dedicada a Historiales**.

---

## 6. Matriz de Transición de Estados del Acta de Constatación (V2)

| Estado Origen | Disparador / Evento | Actor Autorizado | Estado Destino | Validaciones Clave |
| :--- | :--- | :--- | :--- | :--- |
| **`En Blanco`** | Confirmar registro inicial (`Iteración 1`) del acta física labrada. | Secretaria del Juzgado / Juez de Faltas / Administrador | **`Labrada / Registrada`** | 1. N° de 8 dígitos en estado `En Blanco`.<br>2. **Inspector Actuante == Inspector titular del Talonario** (bloqueo estricto).<br>3. Fecha/hora no futura y `notificacion_acto` texto libre obligatorio.<br>4. Regla 1 de 3 (Presunto Infractor, Vehículo único o Inmueble único) y $\ge 1$ artículo.<br>5. `acta_firmada` booleano; receptor opcional; `rol_involucrado` texto libre en Otros involucrados. |
| **`En Blanco`** | Anular formulario físico por error de confección o falta reparable (Art. 15). | Secretaria del Juzgado / Juez de Faltas / Administrador | **`Anulada`** | 1. Causal obligatoria (`Erróse` o `Falta Reparable`) y observación.<br>2. Estado terminal: impide iterar o caratular. |
| **`Labrada / Registrada`** | Generar nueva iteración (`Iteración 2`) antes de caratular. | Secretaria del Juzgado / Juez de Faltas / Administrador | **`Iterada / Rectificada`** | 1. Permitido **solo antes de caratular**.<br>2. Habilita editar **fecha/hora** (no futura) y **firma/receptor**, además del resto de campos.<br>3. Motivo obligatorio y al menos un cambio real.<br>4. Conserva `Iteración 1` inmutable y valida Regla 1 de 3 + $\ge 1$ artículo. |
| **`Iterada / Rectificada`** | Generar nueva iteración (`Iteración N+1`) antes de caratular. | Secretaria del Juzgado / Juez de Faltas / Administrador | **`Iterada / Rectificada`** | 1. Permitido **solo antes de caratular** (incluyendo edición de fecha y firma).<br>2. Motivo obligatorio, cambio real e inmutabilidad de iteraciones previas (`1..N`). |
| **`Labrada / Registrada`** o **`Iterada / Rectificada`** | Confirmar acción directa **Caratular**. | Secretaria del Juzgado / Juez de Faltas / Administrador | **`Caratulada`** | 1. Toma la **última iteración vigente (`N`)**.<br>2. **Sin modal de custodia ni pedido de motivo**.<br>3. Abre Expediente 1 a 1 en estado `Caratulado` y área inicial **`Mesa de Entrada`** (`AREA`).<br>4. **Congela definitivamente el Acta** (bloquea nuevas iteraciones; cambios futuros van al Expediente). |
| **`Labrada / Registrada`** o **`Iterada / Rectificada`** | Dictar desestimación por causales del Art. 12. | Juez de Faltas / Secretaria del Juzgado / Administrador | **`Desestimada`** | 1. Causal Art. 12 (inc. a, b o c) y fundamento obligatorio.<br>2. Estado terminal: inmoviliza el acta e impide caratular o iterar. |
| **`Caratulada`** / **`Anulada`** / **`Desestimada`** | Intento de nueva iteración o edición. | Cualquier Actor | **`[ Mismo Estado — Bloqueado ]`** | 1. Prohibición absoluta de nuevas iteraciones.<br>2. Si está `Caratulada`, redirige/informa que las modificaciones se ejecutan en el Expediente. |

---

## 7. Modelado Visual Conceptual (Mermaid.js)

### 7.1. Diagrama de Estados del Acta de Constatación V2 (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
    [*] --> EnBlanco : Precarga de Talonario (8 dígitos)

    EnBlanco --> LabradaRegistrada : Registrar Constatación (Iteración 1 / Inspector == Talonario / Notificación texto obligatorio)
    EnBlanco --> Anulada : Anular por "Erróse" o "Falta Reparable" (Art. 15)

    LabradaRegistrada --> IteradaRectificada : Nueva Iteración N+1 (Solo pre-caratulación; edita fecha, firma y demás datos)
    IteradaRectificada --> IteradaRectificada : Nueva Iteración N+1 (Solo pre-caratulación)

    LabradaRegistrada --> Caratulada : Caratulación directa (Abre Expediente en Mesa de Entrada)
    IteradaRectificada --> Caratulada : Caratulación directa de última Iteración vigente N

    LabradaRegistrada --> Desestimada : Desestimar Acta (Art. 12)
    IteradaRectificada --> Desestimada : Desestimar Acta (Art. 12)

    state Caratulada {
        [*] --> ActaCongeladaDefinitiva
        ActaCongeladaDefinitiva : Bloqueo total de nuevas iteraciones
        ActaCongeladaDefinitiva : Rectificaciones posteriores se gestionan en el Expediente
    }

    Anulada --> [*]
    Desestimada --> [*]
```

### 7.2. Diagrama de Secuencia: Carga, Iteración Pre-Caratulación y Caratulación Directa (`sequenceDiagram`)

```mermaid
sequenceDiagram
    autonumber
    actor Usuario as Secretaria / Juez / Admin
    participant Acta as Módulo Actas (V2)
    participant Talonario as Padrón Talonarios
    participant Exp as Módulo Expedientes (V2)

    Usuario->>Acta: Selecciona N° de Acta (8 dígitos) e Inspector Actuante
    Acta->>Talonario: Valida estado "En Blanco" y coincidencia exacta de Inspector
    alt Inspector no coincide con titular del Talonario
        Talonario-->>Acta: Discrepancia de titularidad
        Acta-->>Usuario: Bloquea operación (RF-AC-04 — sin opción de excepción)
    else Formulario válido y coincidente
        Usuario->>Acta: Ingresa fecha, hechos, notificación texto libre, firma checkbox, sujetos/bienes y artículos
        Acta->>Acta: Valida notificacion_acto no vacío, Regla 1 de 3 y >= 1 artículo
        Acta-->>Usuario: Confirma Iteración 1 inmutable (Estado: Labrada / Registrada)

        opt Corrección previa a caratular (incluye fecha y firma)
            Usuario->>Acta: Registra Iteración N+1 editando fecha, firma u otros datos + motivo obligatorio
            Acta-->>Usuario: Conserva versiones previas y marca Iteración N+1 como vigente
        end

        Usuario->>Acta: Presiona "Caratular" (sin modal de custodia ni motivo)
        Acta->>Acta: Toma última iteración vigente N y congela definitivamente el Acta
        Acta->>Exp: Solicita apertura directa 1 a 1 (Estado: Caratulado, Área: Mesa de Entrada)
        Exp-->>Acta: Retorna N° Expediente (NNNNN/AAAA) y copia datos iniciales al Expediente
        Acta-->>Usuario: Confirma Acta Caratulada (congelada) y muestra enlace al Expediente
    end
```

### 7.3. Modelo Entidad-Relación Conceptual V2 (`erDiagram`)

```mermaid
erDiagram
    INSPECTOR ||--o{ TALONARIO : "es titular exclusivo de"
    TALONARIO ||--|{ ACTA_CONSTATACION : "contiene formularios (8 dígitos)"
    ACTA_CONSTATACION ||--o{ ITERACION_ACTA : "versiona solo antes de caratular (1..N)"
    ITERACION_ACTA ||--|{ ITERACION_ARTICULO : "imputa artículos (1..N)"
    ITERACION_ACTA ||--o{ INVOLUCRADO_ITERACION : "registra otros involucrados con rol texto libre"
    ITERACION_ACTA ||--o{ MEDIDA_PRECAUTORIA : "dispone (0..N)"
    ACTA_CONSTATACION ||--o{ ADJUNTO_ACTA : "resguarda digitalizaciones"
    ACTA_CONSTATACION ||--o| EXPEDIENTE : "origina 1 a 1 al caratular (última iteración N)"

    ACTA_CONSTATACION {
        identificador id_acta PK
        texto numero_acta_8_digitos UK
        identificador id_talonario FK
        identificador id_estado_acta FK
        entero numero_iteracion_vigente
        booleano congelada_definitiva "Verdadero al pasar a Caratulada"
        fecha_hora fecha_creacion_registro
    }

    ITERACION_ACTA {
        identificador id_iteracion PK
        identificador id_acta FK
        entero numero_version_iteracion "1..N (Solo pre-caratulación)"
        identificador id_inspector_actuante FK "Debe coincidir con titular del talonario"
        fecha_hora fecha_hora_hecho "Editable en iteraciones pre-caratulación (no futura)"
        texto lugar_hecho
        texto descripcion_hecho
        texto notificacion_acto "Texto libre OBLIGATORIO (dónde/cómo se dejó)"
        booleano acta_firmada "Checkbox booleano editable en iteraciones"
        texto receptor_nombre "Opcional (editable en iteraciones)"
        texto receptor_documento "Opcional (editable en iteraciones)"
        texto receptor_caracter "Opcional (editable en iteraciones)"
        identificador id_persona_infractora FK "Nullable (Bloque Presunto Infractor - Regla 1 de 3)"
        identificador id_vehiculo FK "Nullable (1 único dominio - Regla 1 de 3)"
        identificador id_inmueble FK "Nullable (1 único inmueble - Regla 1 de 3)"
        texto motivo_iteracion "Obligatorio para N >= 2"
        fecha_hora fecha_hora_registro
        identificador id_usuario_autor FK
    }

    INVOLUCRADO_ITERACION {
        identificador id_involucrado_iteracion PK
        identificador id_iteracion FK
        identificador id_persona FK
        texto rol_involucrado "Texto libre obligatorio (reemplaza Tipo_Rol_Involucrado)"
        texto observaciones "Opcional"
    }
```

---

## 8. Especificación de Casos de Uso (Plantilla Vertical Estricta)

### 8.1. CU-ACV2-01: Registrar Acta de Constatación (Espejo Físico con Validación Estricta de Talonario)

| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 24/11/2026 |
| **Fecha de modificación** | 03/12/2026 |
| **Identificador** | CU-ACV2-01 |
| **Caso de Uso** | Registrar Acta de Constatación (Espejo Físico con Validación Estricta de Talonario) |
| **Nombre** | Carga inicial inmutable de Acta con notificación texto libre, firma checkbox y bloqueo de inspector |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | 1. El usuario posee sesión autenticada con rol autorizado.<br>2. El formulario de 8 dígitos existe en un Talonario asignado en estado `En Blanco`.<br>3. El padrón de Inspectores y el catálogo normativo están precargados. |
| **Identificación del Req. Funcional** | RF-AC-01, RF-AC-02, RF-AC-03, RF-AC-04, RF-AC-05, RF-AC-06, RF-AC-07, RF-AC-08, RF-AC-09, RF-AC-10, RF-AC-11, RF-AC-12, RF-AC-14 |
| **Objetivo** | Registrar la `Iteración 1` de un Acta de Constatación como espejo fiel del documento físico, garantizando coincidencia estricta Inspector–Talonario, notificación obligatoria en texto libre, firma booleana y rol libre para otros involucrados. |
| **Descripción** | 1. El actor ingresa o selecciona el número de acta de 8 dígitos en estado `En Blanco` y el Inspector Actuante.<br>2. El sistema valida que el Inspector Actuante coincida exactamente con el inspector titular del Talonario.<br>3. El actor completa fecha y hora del hecho, lugar, constatación y redacta obligatoriamente el campo de texto libre `notificacion_acto`.<br>4. El actor marca o desmarca la casilla booleana `acta_firmada` y, si figuran en el papel, completa opcionalmente los datos del receptor (`Nombre`, `Documento`, `Carácter`).<br>5. El actor selecciona uno o más artículos infringidos y completa al menos uno de los 3 identificadores polimórficos (bloque `Presunto Infractor`, `Vehículo` único o `Inmueble` único).<br>6. Opcionalmente, agrega personas en `Otros involucrados` escribiendo su `rol_involucrado` en texto libre, y carga medidas precautorias y adjuntos.<br>7. El actor confirma el alta; el sistema persiste la `Iteración 1` inmutable y actualiza el estado del acta a `Labrada / Registrada`. |
| **Alternativa** | **A1 (Inspector no coincide con el titular del talonario):** En el paso 2, el sistema bloquea el registro sin permitir excepción manual (RF-AC-04).<br>**A2 (Campo de notificación vacío):** En el paso 7, si `notificacion_acto` está vacío, el sistema rechaza el guardado (RF-AC-06).<br>**A3 (Acta firmada sin datos de receptor):** Si `acta_firmada` está marcado con datos del receptor vacíos, el sistema permite guardar sin error (RF-AC-07).<br>**A4 (Incumplimiento Regla 1 de 3 o sin artículos):** Si no se ingresó ningún identificador o ningún artículo, el sistema impide el guardado (RF-AC-09).<br>**A5 (Otro involucrado sin rol en texto libre):** Si se agrega una persona en `Otros involucrados` dejando vacío `rol_involucrado`, el sistema solicita completar el rol antes de confirmar (RF-AC-10). |

---

### 8.2. CU-ACV2-02: Generar Iteración Pre-Caratulación (con Edición de Fecha y Firma) y Caratular Directamente el Acta

| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 24/11/2026 |
| **Fecha de modificación** | 03/12/2026 |
| **Identificador** | CU-ACV2-02 |
| **Caso de Uso** | Generar Iteración Pre-Caratulación (con Edición de Fecha y Firma) y Caratular Directamente el Acta |
| **Nombre** | Rectificación pre-caratulación (incluyendo fecha y firma), consulta de historiales y caratulación directa a Mesa de Entrada |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | 1. El Acta existe en estado `Labrada / Registrada` o `Iterada / Rectificada`.<br>2. Existe un valor de UEC `Vigente` configurado en el sistema. |
| **Identificación del Req. Funcional** | RF-AC-13, RF-AC-14, RF-AC-15, RF-AC-16, RF-AC-17, RF-AC-20 |
| **Objetivo** | Permitir rectificar o completar datos mediante nuevas iteraciones inmutables únicamente antes de caratular —incluyendo la corrección de **fecha/hora del hecho** y de **firma/receptor**—, consultar el historial en su pestaña dedicada y ejecutar la caratulación directa de la última iteración vigente congelando el Acta de forma definitiva. |
| **Descripción** | 1. El actor accede al detalle del Acta, visualizando la iteración vigente en la vista principal y el registro cronológico de cambios/iteraciones en la pestaña **Historiales**.<br>2. Si necesita rectificar o completar datos antes de caratular, selecciona **Nueva Iteración**, edita los campos necesarios —**incluyendo `fecha_hora_hecho` y `acta_firmada` / datos del receptor**—, ingresa el motivo obligatorio y confirma; el sistema crea la `Iteración N+1` inmutable como vigente.<br>3. Cuando el acta está lista, el actor acciona **Caratular**.<br>4. Sin solicitar selector de custodia ni motivo de caratulación, el sistema solicita confirmación breve, toma la última iteración vigente (`N`), cambia el estado del Acta a `Caratulada`, marca `congelada_definitiva = Verdadero` y apertura automáticamente el Expediente 1 a 1 en estado `Caratulado` y área inicial **`Mesa de Entrada`** (`AREA`).<br>5. A partir de ese instante, la acción de **Nueva Iteración** queda deshabilitada permanentemente sobre el Acta. |
| **Alternativa** | **A1 (Intento de iterar un Acta ya Caratulada):** Si el acta se encuentra en estado `Caratulada` (`congelada_definitiva = Verdadero`), el sistema bloquea la creación de nuevas iteraciones e indica que las modificaciones deben efectuarse en el Expediente vinculado (RF-AC-15).<br>**A2 (Iteración sin motivo, fecha futura o sin cambios reales):** Si en el paso 2 se omite el motivo, se ingresa una fecha futura o no se modifica ningún campo respecto de la iteración vigente, el sistema rechaza la creación de la iteración (RF-AC-16).<br>**A3 (Acta Anulada o Desestimada):** Si el acta está en estado terminal `Anulada` o `Desestimada`, el sistema bloquea tanto nuevas iteraciones como la caratulación (RF-AC-15). |

---

## 9. Criterios de Aceptación (Notación Gherkin)

```gherkin
# language: es
Característica: Gestión de Actas de Constatación V2 (Espejo físico, edición de fecha y firma en iteraciones y caratulación directa)

  Escenario: 01 - Bloqueo estricto cuando el Inspector Actuante no coincide con el titular del Talonario
    Dado que el formulario de acta "00000120" en estado "En Blanco" pertenece al Talonario asignado al Inspector "LEG-204 - Pipo Pus"
    Cuando la Secretaria del Juzgado intenta cargar la constatación seleccionando al Inspector "LEG-9901 - Carlos Demo"
    Entonces el sistema bloquea el guardado del acta
    Y no ofrece ninguna opción de excepción para omitir la validación de titularidad del talonario.

  Escenario: 02 - Alta exitosa con notificación en texto libre obligatoria, firma marcada y receptor vacío
    Dado que el formulario "00000120" pertenece al Inspector "LEG-204 - Pipo Pus"
    Cuando la Secretaria ingresa fecha y hora válidas, lugar, constatación y completa el campo de notificación libre con "Entregada en portón principal del lote"
    Y marca la casilla booleana "Firmada" dejando vacíos los campos de Nombre, Documento y Carácter del receptor
    Y vincula un Presunto Infractor, un artículo del Código de Convivencia y agrega a "Juan Pérez" en "Otros involucrados" con el rol en texto libre "Vecino lindero"
    Entonces el sistema guarda la "Iteración 1" inmutable en estado "Labrada / Registrada" sin exigir datos del receptor.

  Escenario: 03 - Edición de fecha y firma en una iteración pre-caratulación
    Dado que el acta "00000120" posee "Iteración 1" en estado "Labrada / Registrada" con firma desmarcada y fecha "2026-10-05"
    Cuando la Secretaria genera la "Iteración 2" corrigiendo la fecha del hecho a "2026-10-04", marcando la casilla "Firmada" e ingresando el motivo "Error de transcripción del acta en papel"
    Entonces el sistema conserva inmutable la "Iteración 1"
    Y guarda la "Iteración 2" como vigente con la nueva fecha y constancia de firma.

  Escenario: 04 - Caratulación directa a Mesa de Entrada sin pedir motivo ni custodia
    Dado que el acta "00000120" posee "Iteración 2" vigente en estado "Iterada / Rectificada"
    Cuando el usuario presiona "Caratular" sobre el acta
    Entonces el sistema caratula directamente la "Iteración 2" sin solicitar motivo ni selector de custodia
    Y crea el Expediente vinculado en estado "Caratulado" y área inicial "Mesa de Entrada"
    Y congela definitivamente el acta pasando su estado a "Caratulada".

  Escenario: 05 - Bloqueo de nuevas iteraciones una vez que el Acta está Caratulada
    Dado que el acta "00000120" se encuentra en estado "Caratulada" con expediente "00003/2026" abierto
    Cuando cualquier usuario intenta generar una nueva iteración desde el módulo de Actas de Constatación
    Entonces el sistema bloquea la acción e informa que el acta está congelada y que los cambios posteriores se realizan dentro del Expediente "00003/2026".
```
