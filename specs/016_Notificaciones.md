# Especificación Funcional: Módulo de Notificaciones (`016_Notificaciones`)

## 1. Descripción y Alcance

La presente especificación define el comportamiento funcional y el modelo de datos lógico del **Módulo de Notificaciones** del Juzgado de Faltas. Este módulo administra la **Plantilla Propia de Cédula de Notificación** (`PLANTILLA_CEDULA_NOTIFICACION`), la emisión y edición de Cédulas de Notificación para un Expediente Contravencional (`NOTIFICACION`) —permitiendo incluir opcionalmente el **talón de liquidación de Pago Voluntario (-30%)** y/o la **transcripción de un Decreto o Sentencia**—, su **impresión / exportación a PDF**, su **subida como nueva Entrada Documental foliada en el Expediente** (`DOCUMENTO_EXPEDIENTE`), y el registro y seguimiento de su resultado de diligenciamiento (`Emitida`, `Notificada`, `No_Entregada` y `Baja` lógica) con auditoría inmutable.

> **Referencia de Glosario y Funcionalidades Futuras:** Las definiciones de *Cédula de Notificación (`NOTIFICACION`)*, *Plantilla Propia de Cédula de Notificación (`PLANTILLA_CEDULA_NOTIFICACION`)*, *Estados de la Notificación (`Emitida`, `Notificada`, `No Entregada`, `Baja`)* y *Registro de Auditoría de Notificación* se encuentran centralizadas en la sección 17 de [`docs/glosario.md`](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/glosario.md). La integración automática por servicio web con la API de Ciudadano Digital (CiDi) de la Provincia de Córdoba se pospone para una iteración futura y se encuentra documentada como **`FF-04`** en la sección 7 de [`docs/dudas_a_verificar.md`](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/dudas_a_verificar.md).

### Dentro del Alcance
*   Administrar y editar la **Plantilla Propia de Cédula de Notificación** (`PLANTILLA_CEDULA_NOTIFICACION`) con soporte de campos dinámicos del expediente y variables específicas de notificación y liquidación (`{{importe_pago_voluntario}}`, `{{unidades_uec_pago_voluntario}}`, `{{valor_uec_congelado}}`, `{{texto_decreto_o_resolucion}}`, `{{plazo_dias_habiles}}`), conservando auditoría inmutable.
*   Emitir Cédulas de Notificación sobre un Expediente activo autocompletando la plantilla propia, permitiendo incluir o excluir el talón de Pago Voluntario (siempre que no esté bloqueado por un Descargo activo) y/o el texto de un Decreto o Sentencia, y permitiendo al usuario editar libremente el contenido antes de confirmar.
*   Permitir **imprimir / descargar en PDF** la Cédula de Notificación generada y **subirla como una nueva Entrada Documental foliada en el Expediente** (`DOCUMENTO_EXPEDIENTE`), guardando el contenido exacto modificado por el usuario (`contenido_final_generado`) y vinculando `NOTIFICACION.id_documento_cedula` con `DOCUMENTO_EXPEDIENTE.id_documento` (habilitando así que luego se adjunten los escaneos del acuse firmado mediante `014_ArchivosAdjuntos`).
*   Gestionar el ciclo de estados de cada notificación entre **`Emitida`**, **`Notificada`**, **`No_Entregada`** y **`Baja`** (Baja Lógica).
*   Al registrar el estado **`Notificada`** indicando la `fecha_efectiva_notificacion`, calcular automáticamente la `fecha_vencimiento_5_dias_habiles` (para el indicador visual de `015_SancionesPorExpediente`) y **proponer al operador en el mismo paso** cambiar el Estado Procesal del Expediente a **`Notificado`**.
*   Registrar el estado **`No_Entregada`** exigiendo el motivo u observación del fracaso del diligenciamiento (domicilio cerrado, inexistente, rechazado, etc.).
*   Aplicar **Baja Lógica inmutable** (`estado = Baja`) con motivo obligatorio sobre notificaciones emitidas por error, registrando toda operación en `AUDITORIA_NOTIFICACION` y en el `Control de Trámites` (`HISTORIAL_TRAMITE_EXPEDIENTE`).
*   Otorgar permisos completos de lectura y escritura sobre el módulo a los 3 roles internos (`Secretaria del Juzgado`, `Juez de Faltas` y `Administrador`), y bloquear toda modificación cuando el Expediente se encuentre en `Archivo Definitivo`.

### Fuera de Alcance
*   La integración electrónica automatizada mediante API con la plataforma Ciudadano Digital (CiDi), pospuesta bajo `FF-04` en [`docs/dudas_a_verificar.md`](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/dudas_a_verificar.md).
*   La administración de las demás plantillas generales del Juzgado (*Descargo, Decreto, Sentencia, Apelación, Ordenanza, Carátula, Otro*), especificadas en `012_Plantillas.md`.
*   La lógica interna de validación de formatos y almacenamiento de archivos binarios escaneados (como la foto o PDF del acuse firmado), especificada en `014_ArchivosAdjuntos.md` sobre el `id_documento` de la entrada documental.

---

## 2. Requerimientos Funcionales (Notación EARS)

*   **RF-NOT-01 (Administración Auditada de la Plantilla Propia de Cédula de Notificación):** Cuando un usuario con rol `Secretaria del Juzgado`, `Juez de Faltas` o `Administrador` actualiza el contenido base o los marcadores dinámicos de la plantilla propia en `PLANTILLA_CEDULA_NOTIFICACION`, el sistema debe verificar que todas las variables `{{...}}` pertenezcan al diccionario oficial de campos dinámicos, guardar la actualización, registrar la operación `MODIFICACION_PLANTILLA` en `AUDITORIA_NOTIFICACION` y mantener intactas todas las cédulas ya emitidas previamente en los expedientes.
*   **RF-NOT-02 (Instanciación y Autocompletado de Cédula de Notificación):** Cuando un usuario autorizado inicia la emisión de una Cédula de Notificación para un Expediente no archivado, el sistema debe cargar la plantilla activa de `PLANTILLA_CEDULA_NOTIFICACION` y autocompletar automáticamente las variables del expediente (`{{numero_expediente}}`, `{{autos_caratulados}}`, `{{nombre_infractor}}`, `{{dni_cuit}}`, `{{domicilio_real}}`, `{{numero_acta}}`, `{{codigo_articulo}}`, etc.), reemplazando por `[SIN DATO]` cualquier atributo opcional que sea nulo en la causa.
*   **RF-NOT-03 (Inclusión Opcional de Talón de Pago Voluntario y/o Decreto o Sentencia):** Mientras el usuario configura la emisión de una Cédula de Notificación, el sistema debe permitirle optar por incluir el **Talón de Liquidación de Pago Voluntario (-30%)** (recuperando `unidades_uec_netas`, `valor_uec_congelado` e `importe_pesos_sancion` de `015_SancionesPorExpediente`, siempre que el expediente no tenga `bloqueo_pago_voluntario_por_descargo = Verdadero`) y/o incluir la transcripción de un Decreto o Sentencia del expediente (`{{texto_decreto_o_resolucion}}`).
*   **RF-NOT-04 (Edición Libre en Pantalla e Impresión / Descarga en PDF):** Mientras el usuario revisa la Cédula de Notificación instanciada, el sistema debe permitirle editar libremente el texto autocompletado en pantalla y exportar o imprimir el documento resultante en formato PDF estándar A4.
*   **RF-NOT-05 (Emisión de Notificación y Subida como Entrada Documental Foliada en el Expediente):** Cuando el usuario confirma la emisión de la Cédula de Notificación y solicita subirla al Expediente indicando el rango de fojas (`foja_desde` y `foja_hasta` sin solapamiento según `013_Documentos`), el sistema debe crear la entrada documental en `DOCUMENTO_EXPEDIENTE` con el `contenido_final_generado` exacto modificado por el usuario, crear el registro en `NOTIFICACION` con estado inicial `Emitida` vinculado a `id_documento_cedula`, y asentar la operación `CREACION` en `AUDITORIA_NOTIFICACION` y en `HISTORIAL_TRAMITE_EXPEDIENTE`.
*   **RF-NOT-06 (Registro de Estado "Notificada" y Cálculo de 5 Días Hábiles):** Cuando un usuario autorizado actualiza el estado de una cédula a `Notificada` ingresando obligatoriamente la `fecha_efectiva_notificacion` (y opcionalmente los datos del receptor u observaciones del diligenciamiento), el sistema debe actualizar el estado en `NOTIFICACION` a `Notificada`, calcular y almacenar la `fecha_vencimiento_5_dias_habiles` a partir de dicha fecha efectiva, y registrar el cambio en `AUDITORIA_NOTIFICACION` y en `HISTORIAL_TRAMITE_EXPEDIENTE`.
*   **RF-NOT-07 (Propuesta Contextual de Cambio de Estado del Expediente a "Notificado" en el Mismo Paso):** Cuando el usuario confirma el paso de una notificación al estado `Notificada` y el Expediente aún no se encuentra en estado procesal `Notificado` (por ejemplo, se encuentra en `Caratulado`), el sistema debe proponer al operador en el mismo paso actualizar el Estado Procesal del Expediente a **`Notificado`**, ejecutando la transición y su registro en `HISTORIAL_TRAMITE_EXPEDIENTE` si el usuario lo confirma.
*   **RF-NOT-08 (Registro de Estado "No Entregada"):** Cuando un usuario autorizado informa que el diligenciamiento de una cédula no pudo concretarse seleccionando el estado `No_Entregada` e ingresando obligatoriamente el `motivo_no_entrega` (ej. domicilio inexistente, deshabitado, rechazo de recepción) y la fecha del intento, el sistema debe actualizar el estado de la notificación a `No_Entregada` y asentar la operación en `AUDITORIA_NOTIFICACION` y en `HISTORIAL_TRAMITE_EXPEDIENTE`.
*   **RF-NOT-09 (Baja Lógica Inmutable de Notificación):** Cuando un usuario autorizado solicita dar de baja una notificación en un Expediente no archivado e ingresa un `motivo_baja` obligatorio, el sistema debe cambiar el estado del registro en `NOTIFICACION` a `Baja` (Baja Lógica) sin eliminarlo físicamente y grabar la operación `BAJA_LOGICA` en `AUDITORIA_NOTIFICACION` y en `HISTORIAL_TRAMITE_EXPEDIENTE`.
*   **RF-NOT-10 (Prohibición de Eliminación Física):** Si cualquier usuario o proceso intenta eliminar físicamente un registro de `NOTIFICACION`, de `PLANTILLA_CEDULA_NOTIFICACION` o de `AUDITORIA_NOTIFICACION`, entonces el sistema debe rechazar e impedir la operación para preservar la trazabilidad procesal.
*   **RF-NOT-11 (Inmutabilidad en Expediente con Archivo Definitivo):** Si un usuario intenta emitir una nueva Cédula de Notificación, modificar el resultado de diligenciamiento o aplicar Baja Lógica a una notificación dentro de un Expediente cuyo estado procesal es `Archivo Definitivo`, entonces el sistema debe bloquear la operación e informar que el expediente se encuentra archivado en modo de solo lectura permanente.

---

## 3. Matriz de Transición de Estados de la Notificación (`NOTIFICACION`)

| Estado Origen | Disparador / Evento | Actor Autorizado | Estado Destino | Validaciones Clave |
| :--- | :--- | :--- | :--- | :--- |
| **[Nuevo]** | Emitir Cédula de Notificación desde plantilla propia (y subirla al expediente) | Secretaria del Juzgado / Juez de Faltas / Administrador | **Emitida** | Expediente no en `Archivo Definitivo`; domicilio de destino informado; si se sube a `DOCUMENTO_EXPEDIENTE`, valida rango `[foja_desde..foja_hasta]` sin solapamiento. Genera traza `CREACION` en `AUDITORIA_NOTIFICACION` y en `HISTORIAL_TRAMITE_EXPEDIENTE`. |
| **Emitida** | Registrar diligenciamiento exitoso | Secretaria del Juzgado / Juez de Faltas / Administrador | **Notificada** | Expediente no en `Archivo Definitivo`; `fecha_efectiva_notificacion` obligatoria. Calcula `fecha_vencimiento_5_dias_habiles` y propone en el mismo paso pasar el Expediente a estado `Notificado`. Genera traza `CAMBIO_ESTADO` en `AUDITORIA_NOTIFICACION` y en `HISTORIAL_TRAMITE_EXPEDIENTE`. |
| **Emitida** | Registrar diligenciamiento frustrado | Secretaria del Juzgado / Juez de Faltas / Administrador | **No_Entregada** | Expediente no en `Archivo Definitivo`; `motivo_no_entrega` y fecha del intento obligatorios. Genera traza `CAMBIO_ESTADO` en `AUDITORIA_NOTIFICACION` y en `HISTORIAL_TRAMITE_EXPEDIENTE`. |
| **Notificada / No_Entregada** | Rectificar resultado de diligenciamiento por error de carga | Secretaria del Juzgado / Juez de Faltas / Administrador | **Emitida / Notificada / No_Entregada** | Expediente no en `Archivo Definitivo`; exige observación/motivo de rectificación. Recalcula `fecha_vencimiento_5_dias_habiles` si aplica. Genera traza `RECTIFICACION` en `AUDITORIA_NOTIFICACION` y en `HISTORIAL_TRAMITE_EXPEDIENTE`. |
| **Emitida / Notificada / No_Entregada** | Solicitar Baja Lógica de la notificación | Secretaria del Juzgado / Juez de Faltas / Administrador | **Baja** | Expediente no en `Archivo Definitivo`; exige `motivo_baja` obligatorio. Conserva el registro histórico sin eliminación física. Genera traza `BAJA_LOGICA` en `AUDITORIA_NOTIFICACION` y en `HISTORIAL_TRAMITE_EXPEDIENTE`. |

---

## 4. Modelado Visual (Mermaid.js)

### 4.1. Diagrama de Estados de la Notificación (`stateDiagram-v2`)

```mermaid
stateDiagram-v2
    [*] --> Emitida : Emisión de Cédula desde Plantilla Propia [Subida a DOCUMENTO_EXPEDIENTE e Impresión PDF] (RF-NOT-05)
    Emitida --> Notificada : Diligenciamiento efectivo [Registra fecha_efectiva_notificacion y propone pasar Expte. a "Notificado"] (RF-NOT-06 / RF-NOT-07)
    Emitida --> No_Entregada : Diligenciamiento frustrado con motivo obligatorio (RF-NOT-08)
    No_Entregada --> Notificada : Rectificación auditada de resultado (RF-NOT-06)
    Notificada --> No_Entregada : Rectificación auditada de resultado (RF-NOT-08)
    Notificada --> Emitida : Rectificación auditada a estado Emitida
    No_Entregada --> Emitida : Rectificación auditada a estado Emitida
    Emitida --> Baja : Baja Lógica con motivo obligatorio (RF-NOT-09)
    Notificada --> Baja : Baja Lógica con motivo obligatorio (RF-NOT-09)
    No_Entregada --> Baja : Baja Lógica con motivo obligatorio (RF-NOT-09)

    note right of Notificada
        Calcula fecha_vencimiento_5_dias_habiles.
        Propone en el mismo paso actualizar el
        Estado Procesal del Expediente a "Notificado".
    end note

    note right of Baja
        Inmutable (Prohibida la Baja Física - RF-NOT-10).
    end note
```

### 4.2. Diagrama de Secuencia: Emisión de Cédula, Subida como Entrada Foliada y Registro de Estado "Notificada" (`sequenceDiagram`)

```mermaid
sequenceDiagram
    actor Operador as Usuario (Secretaria / Juez / Admin)
    participant UI as Interfaz de Notificaciones / Expediente
    participant Srv as Servicio de Notificaciones y Expedientes
    participant DB as Base de Datos Relacional

    Note over Operador,DB: Paso 1: Emisión de Cédula desde Plantilla Propia, Subida al Expediente e Impresión PDF
    Operador->>UI: En Expediente 00003/2026 selecciona "Emitir Cédula de Notificación"
    UI->>Srv: Instanciar PLANTILLA_CEDULA_NOTIFICACION para id_expediente = 3 (con Talón de Pago Voluntario)
    Srv->>DB: Consultar datos de EXPEDIENTE, PERSONA, ACTA/ITERACION y liquidación Pago Voluntario (015_SancionesPorExpediente)
    DB-->>Srv: Datos vigentes y monto de Pago Voluntario con UEC congelada
    Srv->>Srv: Reemplazar variables {{...}} en el cuerpo de la Cédula
    Srv-->>UI: Muestra Cédula autocompletada en Editor de Texto Enriquecido

    Operador->>UI: Ajusta el texto si lo requiere, indica fojas 4 a 4 y pulsa "Emitir, Subir al Expediente e Imprimir PDF"
    UI->>Srv: Guardar notificación y entrada documental (id_expediente = 3, fojas 4..4, contenido_final_generado)
    Srv->>DB: Validar Expediente != 'Archivo Definitivo' y no solapamiento de foja 4 en DOCUMENTO_EXPEDIENTE
    Srv->>DB: INSERT en DOCUMENTO_EXPEDIENTE (tipo_categoria = 'Cédula de Notificación', titulo = 'Cédula de Notificación', fojas 4..4)
    DB-->>Srv: id_documento_cedula = 22
    Srv->>DB: INSERT en NOTIFICACION (id_expediente = 3, id_documento_cedula = 22, estado = 'Emitida', contenido_final_cedula)
    Srv->>DB: INSERT en AUDITORIA_NOTIFICACION (CREACION) y en HISTORIAL_TRAMITE_EXPEDIENTE
    DB-->>Srv: Confirmación
    Srv-->>UI: Cédula emitida, incorporada en foja 4 del expediente y PDF generado para impresión

    Note over Operador,DB: Paso 2: Registro del Resultado "Notificada" y Propuesta de Cambio de Estado a "Notificado"
    Operador->>UI: Selecciona la Cédula emitida, marca estado "Notificada" e ingresa fecha_efectiva_notificacion = "10/11/2026"
    UI-->>Operador: Propone en el mismo paso: "¿Desea cambiar el Estado del Expediente a 'Notificado'?" (RF-NOT-07)
    Operador->>UI: Confirma resultado "Notificada" y acepta pasar el Expediente a "Notificado"
    UI->>Srv: Actualizar notificación a "Notificada" + transición de estado del Expediente
    Srv->>Srv: Calcular fecha_vencimiento_5_dias_habiles (+5 días hábiles desde 10/11/2026)
    Srv->>DB: UPDATE NOTIFICACION SET estado = 'Notificada', fecha_efectiva_notificacion = '2026-11-10', fecha_vencimiento_5_dias_habiles = ...
    Srv->>DB: UPDATE EXPEDIENTE SET id_estado_expediente = 'Notificado'
    Srv->>DB: INSERT en AUDITORIA_NOTIFICACION (CAMBIO_ESTADO) y en HISTORIAL_TRAMITE_EXPEDIENTE
    DB-->>Srv: Confirmación exitosa
    Srv-->>UI: Cédula en estado "Notificada" y Expediente en estado "Notificado" (listo para adjuntar acuse firmado en id_documento = 22)
```

### 4.3. Diagrama Entidad-Relación Lógico (`erDiagram`)

```mermaid
erDiagram
    PLANTILLA_CEDULA_NOTIFICACION ||--o{ NOTIFICACION : "estructura"
    EXPEDIENTE ||--o{ NOTIFICACION : "cursa"
    DOCUMENTO_EXPEDIENTE |o--o| NOTIFICACION : "folia en legajo como"
    SANCION_EXPEDIENTE |o--o{ NOTIFICACION : "incluye talón de (opcional)"
    NOTIFICACION ||--o{ AUDITORIA_NOTIFICACION : "audita cambios en"
    PLANTILLA_CEDULA_NOTIFICACION ||--o{ AUDITORIA_NOTIFICACION : "audita edición en"
    USUARIO ||--o{ NOTIFICACION : "emite / diligencia"
    USUARIO ||--o{ AUDITORIA_NOTIFICACION : "ejecuta"

    PLANTILLA_CEDULA_NOTIFICACION {
        int id_plantilla_cedula PK
        string nombre_plantilla UK
        text contenido_base_cedula "Texto enriquecido con variables {{...}} y sección de talón"
        datetime fecha_ultima_modificacion
        int id_usuario_modificacion FK
    }

    NOTIFICACION {
        int id_notificacion PK
        int id_expediente FK
        int id_plantilla_cedula FK
        int id_documento_cedula FK "Nullable (FK a DOCUMENTO_EXPEDIENTE al subirse al legajo)"
        int id_sancion_pago_voluntario FK "Nullable (FK a SANCION_EXPEDIENTE si incluye talón)"
        string canal_diligenciamiento "Oficial_Notificador | Correo_Postal | Comparecencia_Presencial | Otro"
        string destinatario_nombre
        string domicilio_notificacion
        boolean incluye_talon_pago_voluntario
        text contenido_final_cedula "Copia estática exacta modificada por el usuario"
        string estado "Emitida | Notificada | No_Entregada | Baja"
        date fecha_emision
        date fecha_efectiva_notificacion "Nullable (Obligatorio cuando estado = Notificada)"
        date fecha_vencimiento_5_dias_habiles "Nullable (Calculada al pasar a Notificada)"
        date fecha_intento_no_entrega "Nullable (Obligatorio cuando estado = No_Entregada)"
        string motivo_no_entrega "Nullable (Obligatorio cuando estado = No_Entregada)"
        text observaciones_diligenciamiento "Nullable (Ej. quién recibió o datos del Oficial Notificador)"
        string motivo_baja "Nullable (Obligatorio cuando estado = Baja)"
        int id_usuario_emision FK
    }

    AUDITORIA_NOTIFICACION {
        int id_auditoria_notificacion PK
        int id_notificacion FK "Nullable (presente si audita NOTIFICACION)"
        int id_plantilla_cedula FK "Nullable (presente si audita PLANTILLA_CEDULA_NOTIFICACION)"
        string tipo_operacion "CREACION | CAMBIO_ESTADO | RECTIFICACION | BAJA_LOGICA | MODIFICACION_PLANTILLA"
        text valores_anteriores "Snapshot previo"
        text valores_nuevos "Snapshot nuevo"
        string motivo_observacion "Nullable"
        datetime fecha_hora_operacion
        int id_usuario_operacion FK
    }
```

---

## 5. Diccionario de Datos Lógico

### 5.1. Entidad: `PLANTILLA_CEDULA_NOTIFICACION`
| Atributo | Tipo Lógico | Obligatorio | Descripción y Reglas de Negocio |
| :--- | :--- | :---: | :--- |
| `id_plantilla_cedula` | Entero Autonumérico (PK) | Sí | Identificador único del modelo de Cédula de Notificación. |
| `nombre_plantilla` | Cadena (150) (UK) | Sí | Nombre descriptivo del modelo (ej. `"Cédula de Notificación y Emplazamiento Estándar"`). |
| `contenido_base_cedula` | Texto Enriquecido (Largo) | Sí | Cuerpo parametrizado con variables del expediente y marcadores específicos (`{{importe_pago_voluntario}}`, `{{unidades_uec_pago_voluntario}}`, `{{valor_uec_congelado}}`, `{{texto_decreto_o_resolucion}}`, `{{plazo_dias_habiles}}`). |
| `fecha_ultima_modificacion` | Fecha/Hora | Sí | Marca temporal de la última actualización de la plantilla. |
| `id_usuario_modificacion` | Entero (FK) | Sí | Último usuario (`Secretaria`, `Juez` o `Administrador`) que editó la plantilla. |

### 5.2. Entidad: `NOTIFICACION`
| Atributo | Tipo Lógico | Obligatorio | Descripción y Reglas de Negocio |
| :--- | :--- | :---: | :--- |
| `id_notificacion` | Entero Autonumérico (PK) | Sí | Identificador único interno de la Cédula de Notificación emitida. |
| `id_expediente` | Entero (FK) | Sí | Referencia al Expediente Contravencional en `EXPEDIENTE`. |
| `id_plantilla_cedula` | Entero (FK) | Sí | Referencia a la plantilla propia utilizada (`PLANTILLA_CEDULA_NOTIFICACION`). |
| `id_documento_cedula` | Entero (FK) | No | Referencia a la Entrada Documental creada en `DOCUMENTO_EXPEDIENTE` (`013_Documentos`) al subir la cédula al legajo foliado. |
| `id_sancion_pago_voluntario` | Entero (FK) | No | Referencia a la liquidación de Pago Voluntario en `SANCION_EXPEDIENTE` (`015_SancionesPorExpediente`) cuando la cédula incluye el talón de pago. |
| `canal_diligenciamiento` | Enumerado | Sí | Medio utilizado: `Oficial_Notificador`, `Correo_Postal`, `Comparecencia_Presencial`, `Otro`. |
| `destinatario_nombre` | Cadena (200) | Sí | Nombre y apellido o razón social del destinatario notificado. |
| `domicilio_notificacion` | Cadena (250) | Sí | Domicilio postal o ubicación adonde se dirige la cédula. |
| `incluye_talon_pago_voluntario` | Booleano | Sí | Indica (`Verdadero` / `Falso`) si la cédula emitida incorpora el talón de Pago Voluntario (-30%). |
| `contenido_final_cedula` | Texto Enriquecido (Largo) | Sí | Copia estática e inmutable del contenido exacto de la cédula tal y como fue editado por el usuario al emitirla. |
| `estado` | Enumerado | Sí | Estado de la notificación: `Emitida`, `Notificada`, `No_Entregada` o `Baja` (Baja Lógica). |
| `fecha_emision` | Fecha | Sí | Fecha de emisión de la cédula. |
| `fecha_efectiva_notificacion` | Fecha | Condicional | Obligatoria cuando `estado = Notificada`. Fecha en que se concretó la entrega de la cédula. |
| `fecha_vencimiento_5_dias_habiles` | Fecha | Condicional | Fecha referencial calculada automáticamente sumando 5 días hábiles a `fecha_efectiva_notificacion`. |
| `fecha_intento_no_entrega` | Fecha | Condicional | Obligatoria cuando `estado = No_Entregada`. |
| `motivo_no_entrega` | Texto | Condicional | Obligatorio cuando `estado = No_Entregada` (ej. `"Domicilio cerrado en dos visitas"`, `"Rechaza recibir"`). |
| `observaciones_diligenciamiento` | Texto | No | Datos adicionales del Oficial Notificador o de la persona que recibió la cédula. |
| `motivo_baja` | Texto | Condicional | Obligatorio cuando `estado = Baja`. |
| `id_usuario_emision` | Entero (FK) | Sí | Usuario autenticado que emitió la cédula. |

### 5.3. Entidad: `AUDITORIA_NOTIFICACION`
| Atributo | Tipo Lógico | Obligatorio | Descripción y Reglas de Negocio |
| :--- | :--- | :---: | :--- |
| `id_auditoria_notificacion` | Entero Autonumérico (PK) | Sí | Identificador único del registro de auditoría de notificaciones. |
| `id_notificacion` | Entero (FK) | Condicional | Referencia a la notificación auditada en `NOTIFICACION`. |
| `id_plantilla_cedula` | Entero (FK) | Condicional | Referencia a `PLANTILLA_CEDULA_NOTIFICACION` cuando se audita la edición de la plantilla base. |
| `tipo_operacion` | Enumerado | Sí | `CREACION`, `CAMBIO_ESTADO`, `RECTIFICACION`, `BAJA_LOGICA`, `MODIFICACION_PLANTILLA`. |
| `valores_anteriores` | Texto Estructurado | No | Snapshot previo de los atributos antes del cambio (`NULO` en `CREACION`). |
| `valores_nuevos` | Texto Estructurado | Sí | Snapshot nuevo de los atributos tras la operación. |
| `motivo_observacion` | Texto | Condicional | Motivo de no entrega, rectificación o baja lógica. |
| `fecha_hora_operacion` | Fecha/Hora | Sí | Fecha y hora exacta de la operación. |
| `id_usuario_operacion` | Entero (FK) | Sí | Usuario autenticado responsable de la acción. |

---

## 6. Casos de Uso

### CU-NOT-01: Emitir Cédula de Notificación desde Plantilla Propia, Subir como Entrada Documental Foliada e Imprimir PDF
| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 09/11/2026 |
| **Fecha de modificación** | 09/11/2026 |
| **Identificador** | CU-NOT-01 |
| **Caso de Uso** | Emitir Cédula de Notificación desde Plantilla Propia, Subir como Entrada Documental Foliada e Imprimir PDF |
| **Nombre** | Emisión, Subida al Expediente e Impresión de Cédula de Notificación |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | El actor tiene sesión activa y el Expediente seleccionado no se encuentra en estado `Archivo Definitivo`. |
| **Identificación del Req. Funcional** | RF-NOT-02, RF-NOT-03, RF-NOT-04, RF-NOT-05, RF-NOT-11 |
| **Objetivo** | Generar una Cédula de Notificación autocompletando la plantilla propia del módulo (con opción de incluir talón de Pago Voluntario y/o Decreto/Sentencia), editarla libremente, incorporarla como entrada foliada en el expediente e imprimirla en PDF. |
| **Descripción** | 1. Desde el Expediente, el actor selecciona "Emitir Cédula de Notificación".<br>2. El sistema instancia `PLANTILLA_CEDULA_NOTIFICACION` autocompletando los datos vigentes del expediente y del destinatario.<br>3. El actor selecciona el `canal_diligenciamiento` (`Oficial_Notificador`, `Correo_Postal`, `Comparecencia_Presencial`, `Otro`), define si incluye el **Talón de Pago Voluntario (-30%)** y/o la transcripción de un Decreto/Sentencia, y edita libremente el texto en pantalla.<br>4. El actor indica el rango de fojas (`foja_desde`..`foja_hasta`) para incorporar la cédula al legajo y confirma la emisión.<br>5. El sistema verifica el no solapamiento de fojas (`013_Documentos`), crea el registro en `DOCUMENTO_EXPEDIENTE`, crea la notificación en `NOTIFICACION` en estado `Emitida` guardando el `contenido_final_cedula` estático, registra la auditoría en `AUDITORIA_NOTIFICACION` y en `HISTORIAL_TRAMITE_EXPEDIENTE`, y habilita la descarga/impresión del PDF A4. |
| **Alternativa** | **A1 (Talón de Pago Voluntario bloqueado por Descargo activo):** En el paso 3, si el expediente tiene `bloqueo_pago_voluntario_por_descargo = Verdadero`, la opción de incluir el talón de Pago Voluntario se muestra deshabilitada informando el motivo (RF-NOT-03).<br>**A2 (Conflicto de fojas al subir al expediente):** En el paso 5, si las fojas indicadas ya están ocupadas por otra entrada activa del expediente, el sistema solicita corregir el rango antes de emitir (RF-NOT-05). |

### CU-NOT-02: Registrar Resultado de Diligenciamiento (`Notificada` con Propuesta de Estado o `No Entregada`)
| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 09/11/2026 |
| **Fecha de modificación** | 09/11/2026 |
| **Identificador** | CU-NOT-02 |
| **Caso de Uso** | Registrar Resultado de Diligenciamiento (`Notificada` con Propuesta de Estado o `No Entregada`) |
| **Nombre** | Carga de Resultado de Diligenciamiento de Cédula |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | El actor tiene sesión activa, el Expediente no está en `Archivo Definitivo` y existe una notificación en estado `Emitida` (o pendiente de rectificación). |
| **Identificación del Req. Funcional** | RF-NOT-06, RF-NOT-07, RF-NOT-08, RF-NOT-11 |
| **Objetivo** | Asentar el resultado físico/operativo del diligenciamiento de la cédula (`Notificada` o `No_Entregada`), calculando el vencimiento de 5 días hábiles y proponiendo pasar el expediente a estado `Notificado` cuando la entrega fue efectiva. |
| **Descripción** | 1. El actor selecciona una Cédula de Notificación en estado `Emitida` y elige "Registrar Resultado".<br>2. Si la cédula fue entregada, el actor selecciona el estado **`Notificada`**, ingresa la `fecha_efectiva_notificacion` y las `observaciones_diligenciamiento`.<br>3. El sistema calcula automáticamente la `fecha_vencimiento_5_dias_habiles` y le propone al operador en el mismo paso cambiar el Estado Procesal del Expediente a **`Notificado`**.<br>4. Al confirmar, el sistema actualiza `NOTIFICACION.estado = Notificada`, actualiza el estado del expediente si fue aceptado, y registra la traza inmutable en `AUDITORIA_NOTIFICACION` y en `HISTORIAL_TRAMITE_EXPEDIENTE`. *(Posteriormente, el operador puede adjuntar el escaneo del acuse firmado sobre el `id_documento_cedula` mediante `014_ArchivosAdjuntos`).* |
| **Alternativa** | **A1 (Diligenciamiento frustrado - `No_Entregada`):** En el paso 2, si la cédula no pudo entregarse, el actor selecciona **`No_Entregada`**, ingresa obligatoriamente la `fecha_intento_no_entrega` y el `motivo_no_entrega`; el sistema actualiza el estado a `No_Entregada` sin proponer el paso del expediente a `Notificado` y graba la auditoría en `AUDITORIA_NOTIFICACION` (RF-NOT-08). |

### CU-NOT-03: Configurar Plantilla Propia de Cédula o Dar de Baja Lógica una Notificación
| Campo | Detalle |
| :--- | :--- |
| **Fecha de creación** | 09/11/2026 |
| **Fecha de modificación** | 09/11/2026 |
| **Identificador** | CU-NOT-03 |
| **Caso de Uso** | Configurar Plantilla Propia de Cédula o Dar de Baja Lógica una Notificación |
| **Nombre** | Edición de Plantilla de Cédula y Baja Lógica Inmutable de Notificación |
| **Actores** | Secretaria del Juzgado, Juez de Faltas, Administrador |
| **Pre-Condición** | El actor se encuentra autenticado con sesión activa en el sistema. |
| **Identificación del Req. Funcional** | RF-NOT-01, RF-NOT-09, RF-NOT-10, RF-NOT-11 |
| **Objetivo** | Actualizar el diseño y variables de la plantilla propia de Cédula de Notificación o dar de Baja Lógica una notificación emitida por error, manteniendo auditoría inmutable. |
| **Descripción** | 1. **Para editar la plantilla propia:** El actor accede a la configuración de `PLANTILLA_CEDULA_NOTIFICACION`, modifica el diseño o las variables `{{...}}` y guarda; el sistema valida las variables, actualiza la plantilla y graba `MODIFICACION_PLANTILLA` en `AUDITORIA_NOTIFICACION` sin afectar las cédulas ya emitidas.<br>2. **Para dar de Baja Lógica una notificación:** Desde un Expediente no archivado, el actor selecciona una notificación emitida por error, elige "Dar de Baja Lógica", ingresa el `motivo_baja` obligatorio y confirma; el sistema cambia `NOTIFICACION.estado = Baja` sin borrarla físicamente y registra `BAJA_LOGICA` en `AUDITORIA_NOTIFICACION` y en `HISTORIAL_TRAMITE_EXPEDIENTE`. |
| **Alternativa** | **A1 (Omisión de motivo de baja):** En el paso 2, si no se ingresa el `motivo_baja`, el sistema rechaza la baja lógica (RF-NOT-09).<br>**A2 (Intento de eliminación física):** Cualquier intento de borrado físico es rechazado por el sistema (RF-NOT-10). |

---

## 7. Criterios de Aceptación (Notación Gherkin)

```gherkin
# language: es
Característica: Gestión de Cédulas de Notificación con Plantilla Propia, Subida al Expediente y Resultado de Diligenciamiento

  Antecedentes:
    Dado que el usuario ha iniciado sesión con un rol autorizado ("Secretaria del Juzgado", "Juez de Faltas" o "Administrador")
    Y existe el Expediente "00003/2026" en estado "Caratulado" cuyo infractor es "Juan Pérez" con domicilio en "Av. San Martín 450" y última foja ocupada igual a 3

  Escenario: Escenario 1 - Emisión de Cédula de Notificación con talón de Pago Voluntario, subida como entrada foliada e impresión PDF
    Dado que el Expediente "00003/2026" no posee descargos activos y tiene una liquidación de Pago Voluntario por "$84.000"
    Cuando el usuario selecciona "Emitir Cédula de Notificación", marca incluir el talón de Pago Voluntario, edita el texto autocompletado e indica subirla en la foja 4
    Entonces el sistema crea la entrada documental en "DOCUMENTO_EXPEDIENTE" en la foja 4
    Y registra la notificación en "NOTIFICACION" en estado "Emitida" con el contenido final exacto modificado por el usuario
    Y habilita la descarga e impresión del documento PDF A4.

  Escenario: Escenario 2 - Registro de resultado "Notificada" con cálculo de 5 días hábiles y propuesta de cambio de estado a "Notificado"
    Dado que en el Expediente "00003/2026" (en estado "Caratulado") existe una Cédula de Notificación en estado "Emitida"
    Cuando el usuario registra el resultado de la cédula como "Notificada" indicando la fecha efectiva "10/11/2026"
    Entonces el sistema calcula y guarda la fecha de vencimiento de los 5 días hábiles posteriores
    Y le propone al usuario en el mismo paso cambiar el Estado Procesal del Expediente a "Notificado"
    Y al confirmar el usuario, la cédula queda en estado "Notificada" y el Expediente "00003/2026" pasa a estado "Notificado" dejando registro en "AUDITORIA_NOTIFICACION" y en "HISTORIAL_TRAMITE_EXPEDIENTE".

  Escenario: Escenario 3 - Registro de resultado "No Entregada" cuando fracasa el diligenciamiento
    Dado que en el Expediente "00003/2026" existe una Cédula de Notificación en estado "Emitida"
    Cuando el usuario registra el resultado como "No_Entregada" ingresando la fecha de intento "11/11/2026" y el motivo "Inmueble deshabitado sin buzón"
    Entonces la notificación pasa al estado "No_Entregada" conservando el motivo ingresado
    Y el sistema graba la operación "CAMBIO_ESTADO" en "AUDITORIA_NOTIFICACION" y en "HISTORIAL_TRAMITE_EXPEDIENTE".

  Escenario: Escenario 4 - Inmutabilidad de las cédulas ya emitidas frente a modificaciones posteriores en la plantilla propia de cédula
    Dado que en el Expediente "00003/2026" ya se emitió y subió la Cédula de Notificación de foja 4
    Cuando un usuario modifica el texto de "PLANTILLA_CEDULA_NOTIFICACION" para futuras notificaciones
    Entonces el sistema actualiza la plantilla propia y registra "MODIFICACION_PLANTILLA" en "AUDITORIA_NOTIFICACION"
    Pero el "contenido_final_cedula" de la notificación ya emitida en el Expediente "00003/2026" permanece inalterado.

  Escenario: Escenario 5 - Baja Lógica inmutable de una notificación emitida por error
    Dado que en el Expediente "00003/2026" se emitió una segunda cédula por error en estado "Emitida"
    Cuando el usuario solicita darle "Baja Lógica" ingresando el motivo "Cédula duplicada por error operativo"
    Entonces la notificación pasa a estado "Baja" sin ser eliminada físicamente de la base de datos
    Y se registra un asiento inmutable "BAJA_LOGICA" en "AUDITORIA_NOTIFICACION" y en "HISTORIAL_TRAMITE_EXPEDIENTE".

  Escenario: Escenario 6 - Bloqueo de emisión o modificación de notificaciones en un expediente en Archivo Definitivo
    Dado que el Expediente "00001/2026" se encuentra en estado procesal "Archivo Definitivo"
    Cuando el usuario intenta emitir una nueva cédula, cambiar el estado de una existente o darle baja lógica en "00001/2026"
    Entonces el sistema bloquea la operación informando que el expediente se encuentra archivado en modo de solo lectura permanente.
```
