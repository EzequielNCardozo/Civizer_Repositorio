# Especificación Funcional: Módulo de Plantillas (`012_Plantillas`)

## 1. Descripción y Alcance

La presente especificación define el comportamiento funcional y el modelo de datos lógico del **Módulo de Plantillas** del Juzgado de Faltas. Este módulo permite administrar un catálogo de modelos documentales reutilizables con **Campos Dinámicos (`{{variable}}`)** alineados al catálogo cerrado de 9 categorías documentales V2 (*Carátula, Descargo, Cédula de Notificación, Decreto, Providencia, Sentencia / Resolución, Recurso / Apelación, Constancia y Otro*) y aplicarlos sobre cualquier Expediente Contravencional activo. Al instanciar una plantilla sobre un expediente, el sistema autocompleta automáticamente las variables con los datos vigentes de la causa y permite al usuario editar libremente el texto resultante para **subirlo directamente como una nueva entrada documental en el expediente** (convirtiendo al sistema en origen nativo de documentos además de gemelo digital) y/o **imprimirlo / exportarlo a formato PDF**.

> **Referencia de Glosario:** Las definiciones de *Plantilla Documental (`PLANTILLA`)*, *Campos Dinámicos (Variables de Reemplazo)*, *Flujo Dual de Aplicación de Plantilla (Origen Digital + Impresión)*, *Inmutabilidad de Entradas Generadas ante Cambios de Plantilla*, *Plantilla en Alta (`Alta`) y en Baja (Baja Lógica vs. Baja Física Condicional)* y *Registro de Auditoría de Plantilla* se encuentran centralizadas en la sección 13 de [`docs/glosario.md`](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/glosario.md).

### Dentro del Alcance
*   Registrar nuevas plantillas documentales en el catálogo (`PLANTILLA`) asignando un nombre identificatorio unívoco, una categoría documental (`Carátula`, `Descargo`, `Cédula de Notificación`, `Decreto`, `Providencia`, `Sentencia / Resolución`, `Recurso / Apelación`, `Constancia`, `Otro`) y un cuerpo de texto enriquecido con marcadores de posición dinámicos (`{{variable}}`).
*   Proveer un selector de variables dinámicas predefinidas vinculadas a los atributos del Expediente, del Acta de Constatación (o su última iteración vigente), del Infractor, del Vehículo/Inmueble y de las Infracciones imputadas.
*   Modificar los datos y el contenido base de una plantilla existente dejando una traza inmutable en la tabla de auditoría (`AUDITORIA_PLANTILLA`) sin alterar ningún documento ya generado y subido previamente a los expedientes.
*   Instanciar una plantilla en estado `Alta` desde un Expediente (o desde el módulo de Plantillas seleccionando un expediente destino), reemplazando automáticamente todos los campos dinámicos `{{variable}}` con los valores vigentes de la causa.
*   Permitir la edición libre en pantalla del texto autocompletado y su vista previa antes de confirmar su emisión.
*   Guardar ("subir") el documento resultante —conservando exactamente el contenido final modificado por el usuario (`contenido_final_generado`)— como una nueva entrada documental en el Expediente (`DOCUMENTO_EXPEDIENTE`), exigiendo título, categoría y número de foja.
*   Exportar e imprimir en formato PDF cualquier plantilla instanciada y editada en pantalla, tanto antes como después de subirla al expediente.
*   Aplicar **Baja Lógica** (`estado = Baja`) al solicitar la baja de una plantilla que posea al menos un (`1`) documento generado y vinculado en cualquier expediente del sistema.
*   Aplicar **Baja Física** (eliminación definitiva de la base de datos) al solicitar la baja de una plantilla que posea cero (`0`) documentos vinculados en todo el sistema.
*   Permitir la reactivación (`Baja` a `Alta`) de plantillas dadas de baja lógicamente, dejando registro de auditoría.

### Fuera de Alcance
*   La plantilla específica de **Cédula de Notificación** (con talón de Pago Voluntario y/o transcripción de Decreto/Sentencia), la cual pertenece exclusivamente al módulo `015_Notificaciones`.
*   Las reglas detalladas de foliatura obligatoria, adjunción de archivos externos escaneados (imágenes/planos) y disparadores procesales al incorporar un documento al expediente (ej. bloqueo automático del beneficio de Pago Voluntario al subir un Descargo), que se especifican en detalle en `013_Documentos.md`.
*   La firma digital criptográfica (PKI/Token) embebida en el archivo PDF.

---

## 2. Requerimientos Funcionales (Notación EARS)

*   **RF-PLA-01 (Alta de Plantilla en el Catálogo):** Cuando un usuario con rol `Secretaria del Juzgado`, `Juez de Faltas` o `Administrador` solicita registrar una nueva plantilla con `nombre_plantilla` único, `tipo_categoria` válido (`Carátula`, `Descargo`, `Cédula de Notificación`, `Decreto`, `Providencia`, `Sentencia / Resolución`, `Recurso / Apelación`, `Constancia`, `Otro`) y `contenido_base` no vacío, el sistema debe crear el registro en `PLANTILLA` con estado inicial `Alta` y asentar la operación `CREACION` en `AUDITORIA_PLANTILLA`.
*   **RF-PLA-02 (Rechazo por Nombre de Plantilla Duplicado):** Si un usuario intenta registrar o renombrar una plantilla utilizando un `nombre_plantilla` que ya existe en otra plantilla del catálogo, entonces el sistema debe rechazar la operación e informar la colisión indicando el identificador y estado de la plantilla existente.
*   **RF-PLA-03 (Validación de Campos Dinámicos en la Plantilla):** Cuando un usuario guarda o actualiza el `contenido_base` de una plantilla que incluye marcadores con formato `{{variable}}`, el sistema debe verificar que todas las variables utilizadas pertenezcan al diccionario oficial de Campos Dinámicos soportados, rechazando el guardado e indicando el nombre del marcador inválido en caso de detectar una variable inexistente.
*   **RF-PLA-04 (Modificación Auditada sin Afectación Retroactiva):** Cuando un usuario autorizado modifica el `nombre_plantilla`, el `tipo_categoria` o el `contenido_base` de una plantilla existente, el sistema debe actualizar el registro en `PLANTILLA`, grabar en `AUDITORIA_PLANTILLA` los valores anteriores, los valores nuevos, la fecha/hora y el usuario autor, y mantener intacto el contenido de todos los documentos que hayan sido generados y subidos previamente a los expedientes a partir de dicha plantilla.
*   **RF-PLA-05 (Instanciación y Autocompletado de Campos Dinámicos):** Cuando un usuario selecciona un Expediente y aplica una plantilla que se encuentra en estado `Alta`, el sistema debe cargar el `contenido_base` en el editor de trabajo y reemplazar automáticamente cada marcador `{{variable}}` por el valor vigente correspondiente del Expediente (tomando los datos de la última iteración registrada en `ITERACION_ACTA` si existiera, o del `ACTA_CONSTATACION` original en su defecto).
*   **RF-PLA-06 (Tratamiento de Campos Dinámicos Sin Dato en el Expediente):** Si al instanciar una plantilla sobre un Expediente alguno de los campos dinámicos invocados carece de valor en la causa (por ejemplo, `{{dominio_vehiculo}}` en un expediente de obras privadas o `{{manzana_lote}}` en una falta de tránsito), entonces el sistema debe sustituir dicho marcador por la etiqueta editable `[SIN DATO]` resaltada visualmente para que el usuario pueda revisarla o ajustarla antes de emitir el documento.
*   **RF-PLA-07 (Edición Libre en Pantalla y Vista Previa):** Mientras el usuario trabaja sobre una plantilla instanciada para un Expediente, el sistema debe permitirle modificar libremente cualquier porción del texto autocompletado (agregando, editando o quitando párrafos y formatos) y previsualizar el diseño paginado final antes de imprimirlo o subirlo al expediente.
*   **RF-PLA-08 (Subida como Nueva Entrada Documental en el Expediente):** Cuando el usuario confirma la acción de **"Subir al Expediente"** sobre una plantilla instanciada y editada, y completa los metadatos requeridos de la entrada (`titulo_documento`, `tipo_categoria` y `numero_foja`), el sistema debe generar y persistir un nuevo registro en `DOCUMENTO_EXPEDIENTE` vinculado al `id_expediente` y al `id_plantilla_origen`, almacenando de forma estática e inmutable el texto exacto tal y como fue modificado por el usuario (`contenido_final_generado`) junto con su representación en PDF.
*   **RF-PLA-09 (Bloqueo de Subida en Expediente Archivado):** Si un usuario intenta subir una plantilla instanciada como nueva entrada documental en un Expediente cuyo estado procesal es `Archivo Definitivo`, entonces el sistema debe rechazar la incorporación al expediente informando que la causa se encuentra archivada en modo de solo lectura, permitiendo únicamente la impresión o descarga de copias informativas o de carátula.
*   **RF-PLA-10 (Impresión y Exportación a PDF):** Cuando el usuario solicita **"Imprimir / Descargar PDF"** desde el editor de plantilla instanciada o desde una entrada documental ya subida al expediente, el sistema debe renderizar el contenido exacto modificado por el usuario en un documento PDF estándar A4 listo para su descarga o envío directo a la cola de impresión física.
*   **RF-PLA-11 (Baja Lógica Condicional por Uso en Expedientes):** Si un usuario autorizado solicita dar de baja una plantilla que posee al menos un (`1`) documento vinculado en `DOCUMENTO_EXPEDIENTE`, entonces el sistema debe ejecutar una **Baja Lógica**, cambiando el estado de la plantilla a `Baja`, registrando el movimiento en `AUDITORIA_PLANTILLA` e impidiendo que sea seleccionada para nuevas instanciaciones sin afectar los documentos históricos.
*   **RF-PLA-12 (Baja Física Condicional por Ausencia de Uso y Reactivación):** Si un usuario autorizado solicita dar de baja una plantilla que posee cero (`0`) documentos vinculados en `DOCUMENTO_EXPEDIENTE`, entonces el sistema debe ejecutar una **Baja Física**, eliminando definitivamente el registro de `PLANTILLA`; mientras que si solicita reactivar una plantilla que se encuentra en estado `Baja`, el sistema debe restituir su estado a `Alta` y registrar la operación `REACTIVACION` en `AUDITORIA_PLANTILLA`.

---

## 3. Matriz de Transición de Estados de la Plantilla (`PLANTILLA`)

| Estado Origen | Disparador / Evento | Actor Autorizado | Estado Destino | Validaciones Clave |
| :--- | :--- | :--- | :--- | :--- |
| **[Nuevo]** | Crear plantilla en el catálogo | Secretaria del Juzgado / Juez de Faltas / Administrador | **Alta** | `nombre_plantilla` obligatorio y único; `tipo_categoria` válido; `contenido_base` no vacío y con variables `{{...}}` pertenecientes al diccionario oficial. Genera traza `CREACION` en `AUDITORIA_PLANTILLA`. |
| **Alta** | Modificar nombre, categoría o contenido base | Secretaria del Juzgado / Juez de Faltas / Administrador | **Alta** | Unicidad de `nombre_plantilla` y validez de variables `{{...}}`. No altera documentos ya subidos a expedientes. Genera traza `MODIFICACION` en `AUDITORIA_PLANTILLA`. |
| **Alta** | Solicitar baja de plantilla (con documentos generados) | Secretaria del Juzgado / Juez de Faltas / Administrador | **Baja** | Se comprueba que existe $\ge 1$ registro en `DOCUMENTO_EXPEDIENTE` con `id_plantilla_origen = id_plantilla`. Aplica **Baja Lógica** (`estado = Baja`) y genera traza `BAJA_LOGICA` en `AUDITORIA_PLANTILLA`. |
| **Alta** | Solicitar baja de plantilla (sin documentos generados) | Secretaria del Juzgado / Juez de Faltas / Administrador | **[Eliminado Físicamente]** | Se comprueba que existen `0` registros en `DOCUMENTO_EXPEDIENTE` vinculados a la plantilla. Aplica **Baja Física** eliminando el registro de la base de datos. |
| **Baja** | Solicitar reactivación de plantilla | Secretaria del Juzgado / Juez de Faltas / Administrador | **Alta** | Verifica que no exista colisión de `nombre_plantilla` activo y registra la operación `REACTIVACION` en `AUDITORIA_PLANTILLA`. |

---

## 4. Modelado Visual (Mermaid.js)

### 4.1. Diagrama de Estados de la Plantilla (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
    [*] --> Alta : Creación de plantilla (RF-PLA-01)
    Alta --> Alta : Modificación de nombre, categoría o contenido base con auditoría (RF-PLA-04)
    Alta --> Baja : Solicitud de baja [Posee >= 1 documento generado en expedientes] (Baja Lógica - RF-PLA-11)
    Alta --> [*] : Solicitud de baja [Posee 0 documentos generados en expedientes] (Baja Física - RF-PLA-12)
    Baja --> Alta : Reactivación de plantilla con auditoría (RF-PLA-12)
```

### 4.2. Diagrama de Secuencia: Instanciación de Plantilla, Edición, Subida al Expediente e Impresión (`sequenceDiagram`)

```mermaid
sequenceDiagram
    actor Operador as Usuario (Secretaria / Juez / Admin)
    participant UI as Interfaz de Expediente / Editor de Plantillas
    participant Srv as Servicio de Plantillas y Documentos
    participant DB as Base de Datos Relacional

    Operador->>UI: Abre Expediente 00003/2026 y selecciona "Nueva Entrada desde Plantilla"
    UI->>Srv: Solicitar plantillas disponibles (estado = Alta)
    Srv->>DB: SELECT plantillas WHERE estado = 'Alta'
    DB-->>Srv: Listado de plantillas activas
    Srv-->>UI: Muestra selector de plantillas por categoría

    Operador->>UI: Elige plantilla "Decreto de Apertura a Prueba"
    UI->>Srv: Instanciar plantilla (id_plantilla, id_expediente)
    Srv->>DB: Consultar datos vigentes de EXPEDIENTE, ACTA/ITERACION, PERSONA, VEHICULO/INMUEBLE e INFRACCION
    DB-->>Srv: Datos consolidados del expediente
    Srv->>Srv: Reemplazar marcadores {{variable}} (o "[SIN DATO]" si algún campo opcional es nulo)
    Srv-->>UI: Carga texto autocompletado en Editor de Texto Enriquecido

    Operador->>UI: Modifica el texto libremente en el editor y previsualiza el documento
    alt Opción A: Solo Imprimir / Exportar PDF
        Operador->>UI: Pulsa "Imprimir / Descargar PDF"
        UI->>Srv: Renderizar PDF con el contenido editado en pantalla
        Srv-->>UI: Devuelve PDF A4 para impresión o descarga
    else Opción B: Subir como Nueva Entrada al Expediente (y opcionalmente Imprimir)
        Operador->>UI: Completa Título, Categoría, N° de Foja y pulsa "Subir al Expediente"
        UI->>Srv: Guardar entrada documental (id_expediente, id_plantilla, metadatos, contenido_final_generado)
        Srv->>DB: Verificar que EXPEDIENTE.estado != 'Archivo Definitivo'
        alt Expediente en Archivo Definitivo
            DB-->>Srv: Estado = Archivo Definitivo
            Srv-->>UI: Error: Expediente archivado en modo solo lectura (RF-PLA-09)
        else Expediente Activo
            DB-->>Srv: Estado válido
            Srv->>DB: INSERT en DOCUMENTO_EXPEDIENTE (guarda contenido_final_generado y PDF estático)
            Srv->>DB: INSERT en HISTORIAL_TRAMITE_EXPEDIENTE (incorporación de documento)
            DB-->>Srv: Confirmación (id_documento)
            Srv-->>UI: Entrada documental incorporada al expediente con opción de impresión inmediata
        end
    end
```

### 4.3. Diagrama Entidad-Relación Lógico (`erDiagram`)

```mermaid
erDiagram
    PLANTILLA ||--o{ AUDITORIA_PLANTILLA : "registra cambios en"
    PLANTILLA ||--o{ DOCUMENTO_EXPEDIENTE : "origina (opcional)"
    EXPEDIENTE ||--o{ DOCUMENTO_EXPEDIENTE : "contiene"
    USUARIO ||--o{ PLANTILLA : "crea"
    USUARIO ||--o{ AUDITORIA_PLANTILLA : "ejecuta"
    USUARIO ||--o{ DOCUMENTO_EXPEDIENTE : "sube / genera"

    PLANTILLA {
        int id_plantilla PK
        string nombre_plantilla UK "Nombre único descriptivo de la plantilla"
        string tipo_categoria "Carátula | Descargo | Cédula de Notificación | Decreto | Providencia | Sentencia / Resolución | Recurso / Apelación | Constancia | Otro"
        text contenido_base "Cuerpo de texto enriquecido con variables {{...}}"
        string estado "Alta | Baja"
        datetime fecha_alta
        int id_usuario_alta FK
        datetime fecha_ultima_modificacion "Nullable"
        int id_usuario_modificacion FK "Nullable"
    }

    AUDITORIA_PLANTILLA {
        int id_auditoria_plantilla PK
        int id_plantilla FK
        string tipo_operacion "CREACION | MODIFICACION | BAJA_LOGICA | REACTIVACION"
        text valores_anteriores "Snapshot previo (incluye contenido_base anterior)"
        text valores_nuevos "Snapshot nuevo (incluye contenido_base nuevo)"
        datetime fecha_hora_operacion
        int id_usuario_operacion FK
    }

    DOCUMENTO_EXPEDIENTE {
        int id_documento PK
        int id_expediente FK
        int id_plantilla_origen FK "Nullable (presente cuando nació de una plantilla)"
        string titulo_documento
        string tipo_categoria "Carátula | Descargo | Cédula de Notificación | Decreto | Providencia | Sentencia / Resolución | Recurso / Apelación | Constancia | Otro"
        int numero_foja
        text contenido_final_generado "Nullable (copia estática exacta modificada por el usuario)"
        string ruta_archivo_pdf "Referencia al PDF generado o archivo digitalizado"
        datetime fecha_incorporacion
        int id_usuario_incorporacion FK
    }
```

---

## 5. Diccionario de Datos Lógico

### 5.1. Entidad: `PLANTILLA`
| Atributo | Tipo Lógico | Obligatorio | Descripción y Reglas de Negocio |
| :--- | :--- | :---: | :--- |
| `id_plantilla` | Entero Autonumérico (PK) | Sí | Identificador único interno de la plantilla en el catálogo. |
| `nombre_plantilla` | Cadena (150) (UK) | Sí | Nombre descriptivo único de la plantilla (ej. `"Decreto de Citación y Emplazamiento"`). |
| `tipo_categoria` | Enumerado | Sí | Categoría documental por defecto al aplicar la plantilla (catálogo cerrado de 9 categorías V2): `Carátula`, `Descargo`, `Cédula de Notificación`, `Decreto`, `Providencia`, `Sentencia / Resolución`, `Recurso / Apelación`, `Constancia`, `Otro`. |
| `contenido_base` | Texto Enriquecido (Largo) | Sí | Cuerpo de la plantilla con formato (encabezados, párrafos, tablas, negritas) y marcadores dinámicos `{{variable}}`. |
| `estado` | Enumerado | Sí | Estado en el catálogo: `Alta` o `Baja`. |
| `fecha_alta` | Fecha/Hora | Sí | Marca temporal de creación de la plantilla. |
| `id_usuario_alta` | Entero (FK) | Sí | Usuario que creó la plantilla. |
| `fecha_ultima_modificacion` | Fecha/Hora | No | Marca temporal de la última edición sobre la plantilla. |
| `id_usuario_modificacion` | Entero (FK) | No | Último usuario que modificó la plantilla. |

### 5.2. Entidad: `AUDITORIA_PLANTILLA`
| Atributo | Tipo Lógico | Obligatorio | Descripción y Reglas de Negocio |
| :--- | :--- | :---: | :--- |
| `id_auditoria_plantilla` | Entero Autonumérico (PK) | Sí | Identificador único del registro de auditoría. |
| `id_plantilla` | Entero (FK) | Sí | Referencia a la plantilla auditada en `PLANTILLA`. |
| `tipo_operacion` | Enumerado | Sí | `CREACION`, `MODIFICACION`, `BAJA_LOGICA`, `REACTIVACION`. |
| `valores_anteriores` | Texto Estructurado | No | Copia de los atributos y del `contenido_base` antes del cambio (`NULO` en `CREACION`). |
| `valores_nuevos` | Texto Estructurado | Sí | Copia de los atributos y del `contenido_base` después del cambio. |
| `fecha_hora_operacion` | Fecha/Hora | Sí | Fecha y hora exacta de la operación. |
| `id_usuario_operacion` | Entero (FK) | Sí | Usuario autenticado que ejecutó el cambio. |

### 5.3. Catálogo Oficial de Campos Dinámicos Soportados (`{{variable}}`)
| Variable Dinámica | Origen del Dato en el Expediente | Comportamiento si es Nulo |
| :--- | :--- | :--- |
| `{{numero_expediente}}` | `EXPEDIENTE.numero_expediente` (`NNNNN/AAAA`) | Nunca es nulo en un expediente creado. |
| `{{autos_caratulados}}` | `EXPEDIENTE.autos_caratulados` | Nunca es nulo en un expediente creado. |
| `{{estado_expediente}}` | `ESTADO_EXPEDIENTE.nombre_estado` actual | Nunca es nulo. |
| `{{area_expediente}}` | `AREA.nombre_area` actual del Expediente (`006_Areas`) | Nunca es nulo. |
| `{{fecha_actual}}` | Fecha del sistema al momento de instanciar (`DD/MM/AAAA`) | Nunca es nulo. |
| `{{numero_acta}}` | `ACTA_CONSTATACION.numero_acta` (con letra de serie) | Nunca es nulo. |
| `{{fecha_acta}}` | Fecha de constatación vigente (última `ITERACION_ACTA` o `ACTA_CONSTATACION`) | Nunca es nulo. |
| `{{hora_acta}}` | Hora de constatación vigente | Reemplaza por `[SIN DATO]`. |
| `{{lugar_constatacion}}` | Ubicación / domicilio del hecho constatado vigente | Reemplaza por `[SIN DATO]`. |
| `{{resumen_falta}}` | Descripción / observaciones de la falta constatada vigente | Reemplaza por `[SIN DATO]`. |
| `{{inspector_actuante}}` | Apellido, Nombre y Legajo del Inspector vinculado al acta | Reemplaza por `[SIN DATO]`. |
| `{{nombre_infractor}}` | Apellido y Nombre o Razón Social del sujeto imputado en el acta/iteración | Reemplaza por `[SIN DATO]`. |
| `{{dni_cuit}}` | DNI o CUIT del sujeto imputado | Reemplaza por `[SIN DATO]`. |
| `{{domicilio_real}}` | Domicilio postal registrado del sujeto imputado | Reemplaza por `[SIN DATO]`. |
| `{{dominio_vehiculo}}` | Dominio/Patente, marca y modelo del vehículo involucrado | Reemplaza por `[SIN DATO]`. |
| `{{manzana_lote}}` | Nomenclatura catastral (`Circ-Sec-Mz-Par` / `Manzana - Lote`) del inmueble | Reemplaza por `[SIN DATO]`. |
| `{{codigo_articulo}}` | Lista de códigos de artículos normativos imputados en el acta/iteración | Reemplaza por `[SIN DATO]`. |
| `{{descripcion_infraccion}}` | Denominación normativa de las infracciones imputadas | Reemplaza por `[SIN DATO]`. |

---

## 6. Casos de Uso

### CU-PLA-01: Crear y Modificar Plantilla con Campos Dinámicos en el Catálogo
| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 08/11/2026 |
| **Fecha de modificación** | 08/11/2026 |
| **Identificador** | CU-PLA-01 |
| **Caso de Uso** | Crear y Modificar Plantilla con Campos Dinámicos en el Catálogo |
| **Nombre** | Administración de Plantillas Documentales |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | El actor se encuentra autenticado con sesión activa en el sistema. |
| **Identificación del Req. Funcional** | RF-PLA-01, RF-PLA-02, RF-PLA-03, RF-PLA-04 |
| **Objetivo** | Crear una nueva plantilla documental o actualizar el contenido y metadatos de una existente utilizando campos dinámicos parametrizados y conservando auditoría completa. |
| **Descripción** | 1. El actor accede a la sección de Administración de Plantillas y selecciona crear una nueva plantilla o editar una existente.<br>2. El actor ingresa o modifica el `nombre_plantilla`, selecciona el `tipo_categoria` (`Descargo`, `Decreto`, `Sentencia_Resolucion`, `Apelacion_Recurso`, `Ordenanza`, `Caratula`, `Otro`) y redacta el `contenido_base` insertando variables desde el selector de Campos Dinámicos (`{{numero_expediente}}`, `{{nombre_infractor}}`, etc.).<br>3. El sistema valida la unicidad del nombre y verifica que todos los marcadores `{{...}}` existan en el catálogo oficial de variables.<br>4. El sistema guarda los cambios en `PLANTILLA`, registra la operación (`CREACION` o `MODIFICACION`) con los valores previos y nuevos en `AUDITORIA_PLANTILLA`, y mantiene inalterados los documentos que ya hubieran sido subidos previamente a los expedientes. |
| **Alternativa** | **A1 (Nombre de plantilla duplicado):** En el paso 3, si ya existe otra plantilla con el mismo `nombre_plantilla`, el sistema rechaza el guardado e informa la duplicidad (RF-PLA-02).<br>**A2 (Variable dinámica inválida):** En el paso 3, si el texto contiene un marcador `{{...}}` que no figura en el catálogo oficial de campos dinámicos, el sistema bloquea el guardado y señala la variable desconocida para su corrección (RF-PLA-03). |

### CU-PLA-02: Aplicar Plantilla sobre un Expediente, Editar Contenido, Subir como Nueva Entrada e Imprimir PDF
| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 08/11/2026 |
| **Fecha de modificación** | 08/11/2026 |
| **Identificador** | CU-PLA-02 |
| **Caso de Uso** | Aplicar Plantilla sobre un Expediente, Editar Contenido, Subir como Nueva Entrada e Imprimir PDF |
| **Nombre** | Instanciación, Edición, Subida al Expediente e Impresión de Plantilla |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | El actor tiene sesión activa, existe al menos un Expediente registrado y existe al menos una plantilla en estado `Alta`. |
| **Identificación del Req. Funcional** | RF-PLA-05, RF-PLA-06, RF-PLA-07, RF-PLA-08, RF-PLA-09, RF-PLA-10 |
| **Objetivo** | Instanciar una plantilla sobre un Expediente autocompletando sus campos dinámicos, editar libremente el texto en pantalla y subirlo como nueva entrada documental en el expediente y/o imprimirlo en PDF. |
| **Descripción** | 1. Desde la vista de un Expediente (al elegir agregar una nueva entrada documental) o desde el módulo de Plantillas seleccionando el Expediente destino, el actor elige una plantilla en estado `Alta`.<br>2. El sistema recupera los datos vigentes del Expediente y reemplaza automáticamente las variables `{{...}}` en el editor de texto enriquecido.<br>3. El actor revisa la vista previa y realiza las modificaciones particulares que considere necesarias sobre el texto autocompletado.<br>4. El actor selecciona **"Subir al Expediente"**, completando el `titulo_documento`, el `tipo_categoria` (preseleccionado según la plantilla) y el `numero_foja`.<br>5. El sistema verifica que el expediente no esté en `Archivo Definitivo`, crea el nuevo registro en `DOCUMENTO_EXPEDIENTE` guardando exactamente el `contenido_final_generado` modificado por el usuario y su archivo PDF, y asienta la incorporación en `HISTORIAL_TRAMITE_EXPEDIENTE`.<br>6. Opcionalmente, el actor pulsa **"Imprimir / Descargar PDF"** para obtener la copia impresa en papel. |
| **Alternativa** | **A1 (Campo dinámico sin dato en el expediente):** En el paso 2, si una variable invocada por la plantilla es nula en el expediente (ej. `{{dominio_vehiculo}}` en una causa de comercio), el sistema inserta `[SIN DATO]` resaltado para que el usuario lo edite antes de emitir el documento (RF-PLA-06).<br>**A2 (Solo imprimir sin subir al expediente):** En el paso 4, si el actor solo desea imprimir el documento en papel (por ejemplo, una carátula o un borrador para firma hológrafa) sin guardarlo aún como entrada documental, pulsa directamente **"Imprimir / Descargar PDF"** y el sistema genera el PDF sin insertar registros en `DOCUMENTO_EXPEDIENTE` (RF-PLA-10).<br>**A3 (Expediente en Archivo Definitivo):** En el paso 5, si el expediente se encuentra en `Archivo Definitivo`, el sistema bloquea la acción de "Subir al Expediente" informando que el legajo es de solo lectura, permitiendo únicamente la descarga/impresión de copias (RF-PLA-09). |

### CU-PLA-03: Dar de Baja una Plantilla (Baja Lógica vs. Baja Física Condicional) y Reactivar Plantilla
| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 08/11/2026 |
| **Fecha de modificación** | 08/11/2026 |
| **Identificador** | CU-PLA-03 |
| **Caso de Uso** | Dar de Baja una Plantilla (Baja Lógica vs. Baja Física Condicional) y Reactivar Plantilla |
| **Nombre** | Baja Condicional y Reactivación de Plantillas |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | El actor tiene sesión activa y la plantilla seleccionada existe en el catálogo `PLANTILLA`. |
| **Identificación del Req. Funcional** | RF-PLA-11, RF-PLA-12 |
| **Objetivo** | Desactivar o eliminar una plantilla del catálogo aplicando Baja Lógica si ya fue utilizada en algún expediente o Baja Física si nunca tuvo uso, o bien reactivar una plantilla inactiva. |
| **Descripción** | 1. El actor selecciona una plantilla en estado `Alta` y solicita su baja.<br>2. El sistema consulta la cantidad de documentos generados en `DOCUMENTO_EXPEDIENTE` que referencian a `id_plantilla_origen = id_plantilla`.<br>3. Si el conteo es mayor o igual a uno ($\ge 1$), el sistema ejecuta una **Baja Lógica**, cambiando `PLANTILLA.estado = Baja` y registrando `BAJA_LOGICA` en `AUDITORIA_PLANTILLA`.<br>4. Si el conteo es exactamente cero (`0`), el sistema ejecuta una **Baja Física**, eliminando definitivamente el registro de `PLANTILLA`. |
| **Alternativa** | **A1 (Reactivación de plantilla en Baja Lógica):** Si el actor selecciona una plantilla que se encuentra en estado `Baja` y solicita su reactivación, el sistema cambia su estado a `Alta` y registra la operación `REACTIVACION` en `AUDITORIA_PLANTILLA` (RF-PLA-12). |

---

## 7. Criterios de Aceptación (Notación Gherkin)

```gherkin
# language: es
Característica: Gestión de Plantillas Documentales con Campos Dinámicos y Aplicación en Expedientes

  Antecedentes:
    Dado que el usuario ha iniciado sesión con un rol autorizado ("Secretaria del Juzgado", "Juez de Faltas" o "Administrador")

  Escenario: Escenario 1 - Creación exitosa de una plantilla con campos dinámicos válidos
    Dado que no existe ninguna plantilla con el nombre "Decreto de Citación a Descargo"
    Cuando el usuario crea la plantilla "Decreto de Citación a Descargo" en la categoría "Decreto" con el texto "En los autos {{autos_caratulados}} (Expte. {{numero_expediente}}), cítese a {{nombre_infractor}}..."
    Entonces el sistema registra la plantilla en estado "Alta"
    Y genera un registro en "AUDITORIA_PLANTILLA" con tipo de operación "CREACION".

  Escenario: Escenario 2 - Rechazo de guardado por variable dinámica inexistente en el diccionario
    Dado que el usuario está redactando una nueva plantilla en el catálogo
    Cuando ingresa en el contenido base el marcador desconocido "{{color_ojos_infractor}}" e intenta guardar
    Entonces el sistema rechaza la operación
    Y muestra un mensaje indicando que la variable "{{color_ojos_infractor}}" no pertenece al catálogo oficial de campos dinámicos.

  Escenario: Escenario 3 - Instanciación de plantilla en un expediente, edición libre y subida como nueva entrada documental
    Dado que el Expediente "00003/2026" se encuentra en estado "En Descargo" y su infractor es "Juan Pérez" con DNI "25123456"
    Y existe la plantilla en estado "Alta" llamada "Acta de Comparecencia y Descargo"
    Cuando el usuario aplica dicha plantilla sobre el Expediente "00003/2026"
    Entonces el sistema autocompleta automáticamente "{{numero_expediente}}" con "00003/2026" y "{{nombre_infractor}}" con "Juan Pérez"
    Y cuando el usuario agrega el párrafo particular "El compareciente acompaña croquis de obra." y confirma "Subir al Expediente" en la foja 4
    Entonces el sistema guarda un nuevo registro en "DOCUMENTO_EXPEDIENTE" con el contenido final exacto modificado por el usuario y su archivo PDF.

  Escenario: Escenario 4 - Inmutabilidad de los documentos ya subidos al expediente frente a cambios posteriores en la plantilla base
    Dado que en el Expediente "00003/2026" se subió el documento de foja 4 originado desde la plantilla "Acta de Comparecencia y Descargo"
    Cuando un usuario modifica el contenido base de la plantilla "Acta de Comparecencia y Descargo" en el catálogo general
    Entonces el sistema actualiza el catálogo y registra el cambio en "AUDITORIA_PLANTILLA"
    Pero el contenido y el PDF del documento de foja 4 del Expediente "00003/2026" permanecen exactamente iguales a como fueron guardados originalmente.

  Escenario: Escenario 5 - Bloqueo de subida de plantilla en un expediente en Archivo Definitivo
    Dado que el Expediente "00001/2026" se encuentra en estado procesal "Archivo Definitivo"
    Cuando el usuario instancia una plantilla e intenta ejecutar la acción "Subir al Expediente" sobre "00001/2026"
    Entonces el sistema rechaza la subida informando que el expediente se encuentra archivado en modo de solo lectura
    Pero mantiene habilitada la opción de "Imprimir / Descargar PDF" para copias informativas o de carátula.

  Escenario: Escenario 6 - Baja Lógica versus Baja Física condicional según uso en expedientes
    Dado que la plantilla "Decreto Tipo A" fue utilizada para generar 2 documentos en expedientes y la plantilla "Borrador Prueba" tiene 0 documentos generados
    Cuando el usuario solicita dar de baja la plantilla "Decreto Tipo A"
    Entonces el sistema ejecuta una Baja Lógica cambiando su estado a "Baja" y conservando su registro en la base de datos
    Y cuando el usuario solicita dar de baja la plantilla "Borrador Prueba"
    Entonces el sistema ejecuta una Baja Física eliminando definitivamente el registro "Borrador Prueba" de la base de datos.
```
