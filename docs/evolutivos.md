# Evolutivos Post-MVP — Sistema de Gestión Juzgado de Faltas

**Proyecto:** Sistema de Gestión — Juzgado de Faltas (Comuna de Villa del Prado)  
**Documento:** `docs/evolutivos.md`  
**Fecha de creación:** 03/12/2026  
**Marco Normativo de Referencia:** Resolución Comunal N° 10/26 — Creación de la Justicia de Faltas y Anexo I: Código de Convivencia Ciudadana (`CONTEXTO/Leyes y Codigos/JdF_CODIGO DE CONVIVENCIA.pdf`).

---

## 1. Propósito

Este documento centraliza las funcionalidades evolutivas **fuera del alcance del MVP**, detallando sus reglas normativas y funcionales relevadas para ser incorporadas en iteraciones posteriores sin recargar la entrega inicial.

---

## 2. EV-01 — Seguimiento de Antecedentes y Cálculo Automático de Reincidencias (`FF-02`)

### 2.1. Estrategia de Transición (MVP vs. Evolutivo)
- **En el MVP actual:** el porcentaje de recargo por reincidencia es **ingresado manualmente por el usuario autorizado** (de forma análoga al descuento porcentual), con motivo obligatorio, sin cálculo automático sobre expedientes históricos.
- **En el Evolutivo (`EV-01`):** el sistema incorporará un **Registro de Antecedentes por Persona (DNI/CUIT)** y el **cómputo automático de grados de reincidencia** cruzando expedientes con resolución condenatoria firme.

### 2.2. Reglas Normativas Reales del Código de Convivencia (Comuna de Villa del Prado)

> [!IMPORTANT]
> **Corrección normativa respecto del resumen previo en `FF-02` (`docs/dudas_a_verificar.md`):** La escala `+50%` (2ª) / `+100%` (3ª+) corresponde exclusivamente al **Art. 82** (terrenos baldíos/malezas) y **no** a la regla general del Código. La regla general se rige por los **Arts. 44, 48 y 50** detallados a continuación.

#### A. Definición y Ventana Temporal (Art. 44 — Resolución de Creación)
- Es reincidente quien, **habiendo sido condenado por una falta** mediante **resolución condenatoria firme**, incurre en **otra falta de la misma especie** dentro de los **dos (2) años** contados a partir de la fecha en que la resolución condenatoria anterior quedó firme.
- La determinación de la **especie de infracción** sigue la clasificación del Código de Convivencia Ciudadana.
- **Tope legal:** la agravación por reincidencia **no podrá exceder el máximo legal** fijado para la especie de sanción.

#### B. Escala General de Agravamiento (Art. 48 — Resolución de Creación)

| Grado de Reincidencia | Agravamiento en Multas | Agravamiento en Inhabilitación *(cuando la falta original la prevé)* |
| :--- | :--- | :--- |
| **1ª Reincidencia** | +1/4 (**+25%**) | Se amplía hasta **9 meses** |
| **2ª Reincidencia** | +1/2 (**+50%**) | Se amplía hasta **12 meses** |
| **3ª Reincidencia** | +3/4 (**+75%**) | Hasta **18 meses** *(obligatoriamente)* |
| **4ª Reincidencia en adelante** | Valor multa originaria × `(cantidad de reincidencias − 2)` *(4ª → ×2, 5ª → ×3, etc.)* | Duplica sucesivamente el plazo del grado anterior |
| **5ª Inhabilitación en adelante** | Aplica fórmula de grado correspondiente | Puede establecerse **inhabilitación permanente** |

#### C. Efectos Procesales y Bloqueos Derivados de la Reincidencia
1. **Bloqueo de Pago Voluntario (-30%) — Art. 50:** No corresponde reducción del 30% por allanamiento/pago voluntario cuando exista reincidencia.
2. **Exclusión de Amonestación — Art. 13 (Anexo I):** La amonestación aplica por única vez y siempre que no medie reincidencia en la misma especie.
3. **Revocación de Condena en Suspenso — Art. 17 (Anexo I):** La condena en suspenso aplica solo en primera condena (multa exclusiva); si dentro de **1 año** comete una nueva falta *(de cualquier especie)*, debe cumplir ambas condenas.
4. **Exclusión de Archivo por Subsanación — Art. 18 (Anexo I):** El archivo sin sanción por subsanación en plazo procede únicamente en primera infracción.
5. **Excepción al Tope de Inhabilitación — Art. 23 (Anexo I):** El tope general de 3 años de inhabilitación admite excepción por reincidencias.
6. **Graduación Judicial — Art. 12 (Anexo I):** El Juez debe valorar los antecedentes y reincidencias al fundar la sentencia.

#### D. Excepciones: Artículos con Escalas Propias de Reincidencia (Anexo I)
El motor evolutivo deberá soportar reglas de agravamiento específicas por artículo cuando la norma particular desplace la regla general del Art. 48:
- **Art. 82 (Baldíos / malezas):** 2ª infracción **+50%**, 3ª infracción y reincidencias **+100%** sobre la primera.
- **Arts. 214, 215 y 216 (Caños de escape / ruidos vehiculares):** 1ª reincidencia **+50%**; 2ª reincidencia **el doble** + inhabilitación (15 o 30 días).
- **Art. 103 (Tolueno / pegamentos):** 1ª reincidencia **doble** + clausura hasta 60 días; 2ª reincidencia **triple** + clausura hasta 90 días.
- **Art. 105 (Alcohol a menores en locales bailables):** 1ª reincidencia multa hasta el **doble** + clausura 15–160 días; 2ª reincidencia clausura 30–180 días e inhabilitación.
- **Art. 106 (Tabaco a menores) y Art. 287 (Extracción de áridos):** escalas fijas en UEC específicas por 1ª y 2ª reincidencia.
- **Art. 277 (Tala/poda de arbolado público):** multa **duplicada** en reincidencia.
- **Arts. 56, 58, 94, 142, 150, 162, 171, 188, 230, 235 y 263:** prevén agravamientos específicos de multa, clausura, secuestro, decomiso o inhabilitación por reincidencia.

#### E. Consulta Obligatoria de Antecedentes para Trámites Comunales (Art. 294 — Anexo I)
- Las oficinas comunales deben requerir informe previo de antecedentes ante la Justicia de Faltas para: titularidad de vehículos, registro de conducir, transferencia de inmuebles, habilitaciones comerciales/industriales, licencias de taxis/remis, Catastro y aprobación de planos *(vinculado directamente a `FF-01` Libre Deuda)*.

### 2.3. Alcance Funcional Previsto para `EV-01`
- Consultar automáticamente el historial de antecedentes por **DNI / CUIT** (y opcionalmente por Dominio/Catastro de referencia) al abrir o estudiar un expediente.
- Calcular el conteo de condenas firmes vigentes dentro de la ventana legal de **2 años** por **especie / capítulo** del Código (y detectar condenas en suspenso vigentes dentro de **1 año** según Art. 17).
- Mostrar una alerta visible en el expediente indicando antecedentes vigentes, grado de reincidencia detectado y aviso de inaplicabilidad del beneficio de Pago Voluntario (-30% — Art. 50).
- Sugerir automáticamente el porcentaje de agravamiento correspondiente (Art. 48 o regla particular del artículo), respetando el tope máximo legal y dejando la confirmación/graduación final a criterio del Juez.

---

## 3. EV-02 — Separación de Ubicación Física del Expediente vs. Área Comunal

### 3.1. Estrategia de Transición (MVP vs. Evolutivo)
- **En el MVP actual (Opción B — Catálogo Unificado `AREA`):** se unifican los conceptos de **Ubicación** y **Área** en una única entidad maestra **`AREA`** ([specs/006_Areas.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/specs/006_Areas.md)), que agrupa tanto las dependencias operativas del Tribunal (*Mesa de Entrada, Secretaría, Despacho del Juez, Comisión Ejecutiva, Archivo Físico*) como las áreas comunales (*Tránsito, Bromatología, Obras Públicas, Catastro, Ambiente, Rentas*). Al ejecutar un **Pase de Área**, el usuario indica únicamente el **Área** destino (`id_area_destino`) junto con el responsable opcional y motivo obligatorio.
- **En el Evolutivo (`EV-02`):** desacoplar nuevamente **Área Funcional** (`AREA`) de **Ubicación Física del Expediente** (`UBICACION_EXPEDIENTE`) como dos catálogos independientes con claves foráneas separadas en `EXPEDIENTE`.

### 3.2. Alcance Funcional Previsto para `EV-02`
- **`AREA` (Dependencia Comunal / Área de Origen):** catálogo exclusivo de dependencias emisoras y técnicas (*Tránsito, Bromatología, Obras Públicas, Catastro, Ambiente, Rentas*), administrado con baja lógica/física condicional (`Alta` / `Baja`), utilizado para el Padrón de Inspectores, Actas de Constatación e informes técnicos inter-áreas.
- **`UBICACION_EXPEDIENTE` (Ubicación Física del Legajo en Papel):** catálogo independiente bajo Administración (`specs/010_Estados_Ubicacion.md`) destinado a rastrear el puesto físico exacto, oficina, estantería o casillero donde reposa materialmente el legajo (*Mesa de Entrada, Secretaría, Despacho del Juez, Comisión Ejecutiva, Archivo Físico — Sector/Caja*), con regla estricta de **inmutabilidad por uso** (prohibida la baja física y lógica si posee $\ge 1$ uso actual o histórico).
- Permitir registrar y auditar independientemente el **Área Interviniente** (de origen o trámite técnico) y la **Ubicación Física** del legajo en papel, pudiendo opcionalmente vincular ubicaciones físicas hijas dentro de cada área comunal.

---

## 4. Otros Evolutivos Catalogados (Referencia Cruzada)

Los siguientes evolutivos continúan registrados en [docs/dudas_a_verificar.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/dudas_a_verificar.md#L64-L72):
- **`FF-01` — Módulo de Consultas Ciudadanas y Libre Deuda (Art. 294):** búsqueda cruzada por DNI/CUIT, Dominio y Nomenclatura Catastral para emisión de Certificados de Libre Deuda / Antecedentes.
- **`FF-03` — Módulo de Pagos, Cobranzas y Planes de Cuotas (Art. 14):** acreditación de recibos de Caja Comunal, imputación de cobros y planes de cuotas (hasta 12 por Juez, más de 12 por Comisión Ejecutiva).
- **`FF-04` — Integración Automática con Ciudadano Digital (CiDi):** despacho electrónico y acuses vía API provincial (Ley 10.618).
