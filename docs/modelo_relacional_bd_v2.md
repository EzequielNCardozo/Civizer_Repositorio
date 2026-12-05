# Modelo Relacional Lógico de Base de Datos — Delta y Actualización V2 (Ajustes Stage)

**Proyecto:** Sistema de Gestión — Juzgado de Faltas (Comuna de Villa del Prado)  
**Documento:** `docs/v2_ajustes_stage/modelo_relacional_bd_v2.md`  
**Versión:** 2.1 (Delta conceptual sobre `docs/modelo_relacional_bd.md` — Aislado en subcarpeta)  
**Fecha:** 04/12/2026  
**Nivel de Normalización:** Tercera Forma Normal (`3FN`) — Enfoque Lógico Agnóstico de Motor de Base de Datos

---

## 1. Resumen de Cambios Estructurales respecto a V1 y `[Verified]-DB-CivizerJdF.drawio`

| Tipo de Cambio | Entidad / Tabla | Descripción Funcional y Estructural |
| :--- | :--- | :--- |
| **Desafectada (Eliminada)** | `Tipo_Rol_Involucrado` | Se elimina la tabla paramétrica de roles. El rol en `Otros involucrados` pasa a ser un atributo de **texto libre obligatorio** (`rol_involucrado`). |
| **Modificada** | `ACTA_CONSTATACION` / `ITERACION_ACTA` | Se agrega `congelada_definitiva` (Booleano: bloquea nuevas iteraciones al caratular). En la iteración: `notificacion_acto` pasa a **texto libre obligatorio**, `acta_firmada` pasa a **booleano** (checkbox), datos del receptor permanecen opcionales y el Inspector Actuante debe coincidir estrictamente con el titular del Talonario. |
| **Modificada** | `INVOLUCRADO_ITERACION` | Reemplaza la FK a `Tipo_Rol_Involucrado` por `rol_involucrado` (Texto libre obligatorio). |
| **Modificada** | `EXPEDIENTE` | Desacopla sus datos sustantivos del Acta Original congelada incorporando `id_persona_infractora` (nullable), `id_vehiculo` (nullable, **1 único dominio**) e `id_inmueble` (nullable, **1 único inmueble** — sin múltiples bienes) editables en el Bloque Editable; unifica la antigua ubicación física en **`id_area_actual`** ($\rightarrow$ `AREA`, inicial `Mesa de Entrada`) y suma `responsable_area_actual` (opcional). Los porcentajes de reincidencia y descuento pasan a nivel de artículo en `SANCION_EXPEDIENTE`. |
| **Nueva** | `EXPEDIENTE_ARTICULO` | Artículos e infracciones vigentes propios del Expediente (copiados de la última iteración del Acta al caratular), editables con Baja Lógica sin tocar el Acta congelada. |
| **Nueva** | `EXPEDIENTE_INVOLUCRADO` | Otros involucrados propios del Expediente (bloque separado del Presunto Infractor), con `rol_involucrado` en texto libre y Baja Lógica. |
| **Nueva** | `VERSION_EXPEDIENTE` | Almacena la fotografía estática inmutable (*snapshot*) del contenido sustantivo del Expediente (Opción A: Carátula, Presunto Infractor, Bien único, Artículos, Otros Involucrados y Sanciones/Liquidación por artículo), con FK obligatoria `id_tramite_expediente` al movimiento origen. |
| **Modificada** | `HISTORIAL_TRAMITE_EXPEDIENTE` | Incorpora `id_area_origen`, `id_area_destino`, `responsable_area_destino` (opcional), `valores_anteriores` y `valores_nuevos` para el Historial unificado (Estados, Pases de Área y Modificaciones) y su vínculo 1:0..1 con `VERSION_EXPEDIENTE`. |
| **Modificada** | `DOCUMENTO_EXPEDIENTE` | Amplía el enumerado `tipo_categoria` a 9 valores descriptivos: `Carátula`, `Descargo`, `Cédula de Notificación`, `Decreto`, `Providencia`, `Sentencia / Resolución`, `Recurso / Apelación`, `Constancia`, `Otro`. |
| **Modificada** | `SANCION_EXPEDIENTE` | Agrega referencia a `id_expediente_articulo`, admite `unidades_uec_base = 0`, amplía `modalidad_monetaria` con `Fijacion_Previa`, e incorpora `porcentaje_reincidencia`, `motivo_reincidencia`, `porcentaje_descuento` y `motivo_descuento` **a nivel de artículo** (reemplazando el descuento global). |
| **Unificada (MVP)** | `AREA` *(absorbe `UBICACION_EXPEDIENTE`)* | Se unifica `UBICACION_EXPEDIENTE` y `AREA` en el catálogo maestro único **`AREA`** (`specs/006_Areas.md`), utilizado tanto para Inspectores/Actas como para el área actual y los Pases de Área del Expediente. *(La eventual separación en dos tablas queda reservada como evolutivo **`EV-02`** en `docs/evolutivos.md`).* |

---

## 2. Diagrama Entidad-Relación Lógico V2 (Núcleo Actas — Expedientes — Versionados — Sanciones)

```mermaid
erDiagram
    INSPECTOR ||--o{ TALONARIO : "es titular exclusivo de"
    TALONARIO ||--|{ ACTA_CONSTATACION : "numera formularios"
    ACTA_CONSTATACION ||--o{ ITERACION_ACTA : "versiona solo pre-caratulación (1..N)"
    ITERACION_ACTA ||--|{ ITERACION_ARTICULO : "imputa artículos"
    ITERACION_ACTA ||--o{ INVOLUCRADO_ITERACION : "registra otros involucrados (rol libre)"
    ACTA_CONSTATACION ||--o| EXPEDIENTE : "origina 1 a 1 al caratular"

    ESTADO_EXPEDIENTE ||--o{ EXPEDIENTE : "define estado procesal"
    AREA ||--o{ EXPEDIENTE : "define área actual única (006_Areas)"
    UNIDAD_ECONOMICA_COMUNAL ||--o{ EXPEDIENTE : "congela UEC apertura"

    PERSONA |o--o{ EXPEDIENTE : "infractor principal (editable)"
    VEHICULO |o--o{ EXPEDIENTE : "vehículo único (editable)"
    INMUEBLE |o--o{ EXPEDIENTE : "inmueble único (editable)"

    EXPEDIENTE ||--|{ EXPEDIENTE_ARTICULO : "artículos vigentes (editable)"
    ARTICULO_INFRACCION ||--o{ EXPEDIENTE_ARTICULO : "tipifica"
    EXPEDIENTE ||--o{ EXPEDIENTE_INVOLUCRADO : "otros involucrados (rol libre)"
    PERSONA ||--o{ EXPEDIENTE_INVOLUCRADO : "participa como"

    EXPEDIENTE ||--o{ HISTORIAL_CARATULA_EXPEDIENTE : "audita recaratulaciones"
    EXPEDIENTE ||--|{ HISTORIAL_TRAMITE_EXPEDIENTE : "registra Movimientos y Pases"
    EXPEDIENTE ||--|{ VERSION_EXPEDIENTE : "guarda Snapshots estáticos (Opción A)"
    HISTORIAL_TRAMITE_EXPEDIENTE ||--o| VERSION_EXPEDIENTE : "origina versión enlazada"

    EXPEDIENTE ||--o{ DOCUMENTO_EXPEDIENTE : "folia entradas (9 categorías)"
    EXPEDIENTE ||--o{ SANCION_EXPEDIENTE : "fija UEC previa / sentencia / no monetarias"
    EXPEDIENTE_ARTICULO |o--o{ SANCION_EXPEDIENTE : "fundamenta sanción"
    EXPEDIENTE ||--o{ COSTO_OPERATIVO_EXPEDIENTE : "adiciona costos en pesos"
```

---

## 3. Diccionario de Datos Lógico (Entidades Nuevas y Modificadas)

### 3.1. `ACTA_CONSTATACION` e `ITERACION_ACTA` (Ajustes V2)
1. **`ACTA_CONSTATACION`**
   - **PK:** `id_acta` (Entero Autonumérico)
   - **UK:** `numero_acta_8_digitos` (Cadena(8))
   - **FK:** `id_talonario` $\rightarrow$ `TALONARIO.id_talonario`, `id_estado_acta` $\rightarrow$ `ESTADO_ACTA.id_estado_acta`
   - **Atributos clave V2:** `numero_iteracion_vigente` (Entero), `congelada_definitiva` (Booleano — pasa a `Verdadero` al caratular y bloquea nuevas iteraciones).
2. **`ITERACION_ACTA`** *(Habilitada únicamente antes de caratular)*
   - **PK:** `id_iteracion` (Entero Autonumérico)
   - **UK:** `(id_acta, numero_version_iteracion)`
   - **FK:** `id_acta`, `id_inspector_actuante` *(Regla de integridad: debe coincidir exactamente con el inspector titular de `TALONARIO`)*, `id_persona_infractora` (Nullable), `id_vehiculo` (Nullable, único), `id_inmueble` (Nullable, único), `id_usuario_autor`.
   - **Atributos clave V2:** `notificacion_acto` (Texto, **Obligatorio**), `acta_firmada` (Booleano, **Obligatorio**, checkbox), `receptor_nombre` (Cadena(150), **Opcional**), `receptor_documento` (Cadena(30), **Opcional**), `receptor_caracter` (Cadena(80), **Opcional**), `motivo_iteracion` (Texto, Obligatorio si `numero_version_iteracion >= 2`).
3. **`INVOLUCRADO_ITERACION`** *(Sin FK a `Tipo_Rol_Involucrado`)*
   - **PK:** `id_involucrado_iteracion`
   - **FK:** `id_iteracion` $\rightarrow$ `ITERACION_ACTA.id_iteracion`, `id_persona` $\rightarrow$ `PERSONA.id_persona`
   - **Atributos:** `rol_involucrado` (Cadena(120), **Texto libre obligatorio**), `observaciones` (Texto, Opcional).

### 3.2. `EXPEDIENTE` y sus Entidades Desacopladas del Acta Congelada
4. **`EXPEDIENTE`**
   - **PK:** `id_expediente`
   - **UK:** `numero_expediente_anual` (`NNNNN/AAAA`), `id_acta_origen` (Garantiza relación `1:1`)
   - **FK:**
     - `id_acta_origen` $\rightarrow$ `ACTA_CONSTATACION.id_acta` (Obligatorio, Único)
     - `id_estado_expediente` $\rightarrow$ `ESTADO_EXPEDIENTE.id_estado_expediente` (Obligatorio)
     - `id_area_actual` $\rightarrow$ `AREA.id_area` (Obligatorio; inicial `Mesa de Entrada` — unifica área y ubicación para el MVP)
     - `id_uec_congelada` $\rightarrow$ `UNIDAD_ECONOMICA_COMUNAL.id_uec` (Obligatorio)
     - `id_persona_infractora` $\rightarrow$ `PERSONA.id_persona` *(Nullable — Presunto Infractor vigente editable del expediente)*
     - `id_vehiculo` $\rightarrow$ `VEHICULO.id_vehiculo` *(Nullable — 1 único dominio editable; no admite múltiples vehículos)*
     - `id_inmueble` $\rightarrow$ `INMUEBLE.id_inmueble` *(Nullable — 1 único inmueble editable; no admite múltiples inmuebles)*
   - **Restricción Check (Regla 1 de 3):** Al menos uno entre `(id_persona_infractora, id_vehiculo, id_inmueble)` debe ser `NOT NULL`.
   - **Atributos nuevos/actualizados V2:**
     - `responsable_area_actual` (Cadena(150), **Opcional**)
     - `requiere_revision` (Booleano, Default `Falso` — marcador referencial independiente del estado procesal; reemplaza al antiguo estado `Pendiente de revisión`) y `nota_revision` (Cadena(250), Opcional).
     - `bloqueo_pago_voluntario_por_descargo` (Booleano), `es_solo_lectura` (Booleano), `causal_archivo_definitivo` (Enumerado Art. 38), `sentido_sentencia` (Enumerado).
5. **`EXPEDIENTE_ARTICULO`** *(Nueva — Artículos vigentes propios del Expediente)*
   - **PK:** `id_expediente_articulo`
   - **FK:** `id_expediente` $\rightarrow$ `EXPEDIENTE.id_expediente`, `id_articulo_infraccion` $\rightarrow$ `ARTICULO_INFRACCION.id_articulo_infraccion`, `id_usuario_registro`, `id_usuario_modificacion` (Nullable)
   - **Atributos:** `observacion_articulo` (Texto, Opcional), `estado` (`Activo` | `Baja`), `razon_baja` (Texto, Condicional), `fecha_alta` (Fecha/Hora), `fecha_baja` (Fecha/Hora, Nullable).
   - **Regla de Integridad:** Todo Expediente debe poseer al menos un (`1`) registro en estado `Activo` en `EXPEDIENTE_ARTICULO`.
6. **`EXPEDIENTE_INVOLUCRADO`** *(Nueva — Otros involucrados propios del Expediente)*
   - **PK:** `id_expediente_involucrado`
   - **FK:** `id_expediente` $\rightarrow$ `EXPEDIENTE.id_expediente`, `id_persona` $\rightarrow$ `PERSONA.id_persona`
   - **Atributos:** `rol_involucrado` (Cadena(120), **Texto libre obligatorio**), `observaciones` (Texto, Opcional), `estado` (`Activo` | `Baja`), `razon_baja` (Texto, Condicional), `fecha_alta` (Fecha/Hora).

### 3.3. Auditoría de Movimientos y Versionado Estático (Snapshots — Opción A)
7. **`HISTORIAL_TRAMITE_EXPEDIENTE`** *(Historial Unificado: Estados, Pases de Área y Modificaciones)*
   - **PK:** `id_tramite_expediente`
   - **FK:** `id_expediente`, `id_estado_origen` (Nullable), `id_estado_destino` (Nullable), `id_area_origen` (Nullable $\rightarrow$ `AREA.id_area`), `id_area_destino` (Nullable $\rightarrow$ `AREA.id_area`), `id_usuario_autor`.
   - **Atributos clave V2:** `tipo_tramite` (`Apertura` | `Edicion_Bloque` | `Recaratulacion` | `Pase_Area` | `Cambio_Estado` | `Documento` | `Sancion_Liquidacion` | `Archivo_Definitivo`), `responsable_area_destino` (Cadena(150), Opcional), `razon_observacion` (Texto, Obligatorio), `valores_anteriores` (Texto Estructurado, Nullable), `valores_nuevos` (Texto Estructurado, Nullable), `fecha_hora_tramite` (Fecha/Hora).
8. **`VERSION_EXPEDIENTE`** *(Nueva — Pestaña "Versionados", Opción A)*
   - **PK:** `id_version_expediente` (Entero Autonumérico)
   - **UK:** `(id_expediente, numero_version)`
   - **FK:**
     - `id_expediente` $\rightarrow$ `EXPEDIENTE.id_expediente` (Obligatorio)
     - `id_tramite_expediente` $\rightarrow$ `HISTORIAL_TRAMITE_EXPEDIENTE.id_tramite_expediente` (**Obligatorio — Enlace directo al Movimiento origen**)
     - `id_usuario_autor` $\rightarrow$ `USUARIO.id_usuario` (Obligatorio)
   - **Atributos:**
     - `numero_version` (Entero secuencial `1, 2, ..., M`)
     - `tipo_cambio_sustantivo` (`Apertura` | `Bloque_Editable` | `Recaratulacion` | `Sancion_Liquidacion`)
     - `snapshot_estructurado` (Texto Estructurado Inmutable conteniendo: carátula, infractor, bien único —vehículo/inmueble—, listado de artículos activos, listado de otros involucrados, sanciones monetarias/no monetarias, costos operativos, descuento `%` y Detalle de Liquidación total)
     - `razon_cambio` (Texto, Obligatorio)
     - `fecha_hora_version` (Fecha/Hora)
   - **Regla de Inmutabilidad:** Prohibida cualquier actualización o eliminación física/lógica sobre `VERSION_EXPEDIENTE`.

### 3.4. Documentos y Sanciones (Ajustes V2)
9. **`DOCUMENTO_EXPEDIENTE`**
   - **Ajuste:** `tipo_categoria` adopta los 9 valores cerrados: `Carátula`, `Descargo`, `Cédula de Notificación`, `Decreto`, `Providencia`, `Sentencia / Resolución`, `Recurso / Apelación`, `Constancia`, `Otro`.
10. **`SANCION_EXPEDIENTE`**
    - **FK adicional:** `id_expediente_articulo` $\rightarrow$ `EXPEDIENTE_ARTICULO.id_expediente_articulo` (Nullable; presente en sanciones monetarias fijadas por artículo).
    - **Ajustes de atributos por artículo:**
      - `modalidad_monetaria`: `Pago_Voluntario_30` | `Fijacion_Previa` | `Sentencia_Firme` | `Nulo`.
      - `unidades_uec_base`: Decimal(10,2) — **Regla de integridad:** si `modalidad_monetaria` es `Fijacion_Previa` o `Sentencia_Firme`, debe cumplir `(unidades_uec_base = 0) OR (minimo_uec <= unidades_uec_base <= maximo_uec)`.
      - `porcentaje_reincidencia` (Decimal(6,2), Default `0.00`, Rango `>= 0.00`) y `motivo_reincidencia` (Texto, **Obligatorio** si `porcentaje_reincidencia > 0`). Si `porcentaje_reincidencia > 0`, dicho artículo queda excluido de la reducción `-30%` de Pago Voluntario (Art. 50).
      - `porcentaje_descuento` (Decimal(5,2), Default `0.00`, Rango `0.00..100.00`) y `motivo_descuento` (Texto, **Obligatorio** si `porcentaje_descuento > 0`).
      - `id_documento_resolucion` (FK Nullable $\rightarrow$ `DOCUMENTO_EXPEDIENTE.id_documento`, vincula la sanción cuando se consolida en `Sentencia / Resolución`).
    - **Fórmula consolidada por artículo y Detalle de Liquidación del Expediente:**
      - Por cada artículo activo $i$:
        - $\text{base}_i = \text{unidades\_uec\_base}_i \times \text{valor\_uec\_congelado\_ars}$
        - $\text{reincidencia}_i = \text{base}_i \times (\text{porcentaje\_reincidencia}_i / 100)$
        - $\text{descuento}_i = (\text{base}_i + \text{reincidencia}_i) \times (\text{porcentaje\_descuento}_i / 100)$
        - $\text{neto}_i = \text{base}_i + \text{reincidencia}_i - \text{descuento}_i$
      - Consolidado del Expediente:
        - $\text{Subtotal Multas Base ARS} = \sum \text{base}_i$
        - $\text{Total Recargos Reincidencia ARS} = \sum \text{reincidencia}_i$
        - $\text{Total Descuentos Artículos ARS} = \sum \text{descuento}_i$
        - $\text{Subtotal Multas Neto ARS} = \sum \text{neto}_i$
        - $\text{Subtotal Costos Operativos ARS} = \sum (\text{cantidad}_j \times \text{costo\_unitario\_pesos}_j)$
        - $\text{Monto Total Liquidado ARS} = \text{Subtotal Multas Neto ARS} + \text{Subtotal Costos Operativos ARS}$
      - *Adosado:* Listado de todos los registros activos en `SANCION_EXPEDIENTE` con `naturaleza_sancion = No_Monetaria`.
