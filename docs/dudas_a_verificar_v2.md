# Registro de Dudas Funcionales y Definiciones Cerradas — V2 (Ajustes Stage)

**Proyecto:** Sistema de Gestión — Juzgado de Faltas (Comuna de Villa del Prado)  
**Documento:** `docs/v2_ajustes_stage/dudas_a_verificar_v2.md`  
**Fecha de creación:** 24/11/2026  
**Referencia base:** [dudas_a_verificar.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/dudas_a_verificar.md) (versión original preservada intacta).

---

## 1. Actualización de Dudas Históricas Impactadas por la Revisión de `stage`

| ID | Tema | Resolución Anterior (V1) | Nueva Definición Cerrada (V2 — 24/11/2026) | Impacto |
| :--- | :--- | :--- | :--- | :--- |
| **DV-01** | **Límite Final de Iteraciones del Acta** | Permitía iteraciones del Acta hasta antes de `Archivo Definitivo`. | **Actualizada y Cerrada:** Las iteraciones del Acta quedan habilitadas **exclusivamente antes de caratular**. Una vez caratulada la última iteración, el Acta se congela definitivamente y **no admite más iteraciones**. Todo cambio posterior se realiza en el **Bloque Editable del Expediente**. | `001_ActaConstatacion_v2.md`, `011_Expediente_v2.md`, `modelo_relacional_bd_v2.md`. |
| **DV-02** | **Momento de Habilitación de Iteraciones** | Permitía iterar después de cargar y después de caratular. | **Actualizada y Cerrada:** Solo se puede iterar mientras el Acta está en `Labrada / Registrada` o `Iterada / Rectificada` (pre-caratulación). La última iteración vigente es la que se caratula. | `001_ActaConstatacion_v2.md`. |

---

## 2. Nuevas Definiciones Funcionales Cerradas en la Revisión de `stage` (24/11/2026)

| ID | Módulo | Definición Funcional Confirmada | Estado |
| :--- | :--- | :--- | :--- |
| **DC-01** | `001_ActaConstatacion_v2` | **Inspector = Titular del Talonario:** Bloqueo estricto sin checkbox de excepción (`RF-5` de V1 queda cerrado). | **Cerrada** |
| **DC-02** | `001_ActaConstatacion_v2` | **Notificación y Firma en Acta:** `notificacion_acto` pasa a texto libre **obligatorio**; `acta_firmada` pasa a booleano (**checkbox**); datos del receptor permanecen **opcionales** aun con firma marcada (espejo del papel). | **Cerrada** |
| **DC-03** | `001_ActaConstatacion_v2` / BD | **Roles de Otros Involucrados:** El bloque `Infractor` permanece separado; el campo `Rol` de `Otros involucrados` pasa a **texto libre obligatorio** y se desafecta la tabla `Tipo_Rol_Involucrado`. | **Cerrada** |
| **DC-04** | `001_ActaConstatacion_v2` | **Caratulación Directa e Iteraciones Pre-Caratulación:** Al presionar `Caratular` no se pide custodia ni motivo; crea directamente el Expediente en `Caratulado` y área inicial **`Mesa de Entrada`** (`AREA`). En iteraciones pre-caratulación se habilita editar **fecha y firma**. | **Cerrada** |
| **DC-05** | `011_Expediente_v2` | **Bloque Editable en Lote (3 roles) e Impresión de Carátula:** Carátula, Presunto Infractor, Bien único (1 inmueble y/o 1 dominio; **no hay múltiples bienes**), Artículos y Otros involucrados editables desde un único botón con `razon_cambio` obligatoria, Regla 1 de 3 y $\ge 1$ artículo activo, sin tocar el Acta congelada. Carátula Oficial imprimible desde Autos Caratulados (Frente + Control de Trámites). | **Cerrada** |
| **DC-06** | `011_Expediente_v2` / `013_Documentos_v2` | **Recaratulación Editable, Providencia Opcional y Descargo Automático:** Popup con carátula sugerida editable si cambiaron sujeto/bien/artículos sin editar carátula a mano; `Providencia` sugerida pero **no obligatoria**; ingreso de `Descargo` cambia automáticamente a `En Descargo` sin preguntar (desde `Caratulado`/`Notificado`). | **Cerrada** |
| **DC-07** | `011_Expediente_v2` / BD | **Versionado Estático (`Auditoría de Versiones`):** Snapshot inmutable en `VERSION_EXPEDIENTE` ante apertura y cambios sustantivos (Bloque Editable, Recaratulación, Sanciones/Liquidación), en pestaña superior dedicada. | **Cerrada** |
| **DC-08** | `011_Expediente_v2` / `006_Areas` / `010_Estados_Ubicacion` | **Área Unificada (`AREA`), 9 Estados Procesales, Marcador `Requiere revisión` y Archivo en 2 Pasos:** Se unifican *Ubicación* y *Área* en el catálogo único **`AREA`** (obligatorio, inicial `Mesa de Entrada`) + `responsable_area` (opcional); separación futura reservada en `EV-02`. Se retira `Pendiente de revisión` del catálogo de estados (quedan **9 estados base**, incluyendo **`Allanado`**) y pasa a ser un **marcador referencial booleano `requiere_revision`** con nota opcional. **`Archivo Definitivo`** opera dentro de `Cambiar Estado` en **2 ventanas encadenadas** (Ventana 1: advertencia de Sentencia firme/Allanamiento + *"¿Está seguro?"* → Ventana 2: 4 causales Art. 38 + observación respaldatoria). Los Padrones (`PERSONA`, `VEHICULO`, `INMUEBLE`) operan de forma invisible como verificación y *autofill* en el MVP. | **Cerrada** |
| **DC-09** | `013_Documentos_v2` / `015_SancionesPorExpediente_v2` | **Fijación Previa por Artículo, Reincidencia/Descuento y Pago Voluntario Selectivo:** Solo `Juez de Faltas` y `Administrador` fijan **por artículo** UEC (`[min..max]` o `0`), **Recargo por Reincidencia (`%`)** y **Descuento (`%`)** (con motivo obligatorio si $> 0$), costos operativos y sanciones no monetarias, precargados en `Sentencia / Resolución`. En **Pago Voluntario (-30%)** (fuera de `+ Nueva Entrada`), el usuario elige artículo por artículo (`Aplicar -30%`, `Sin descuento 100%` o `0 UEC — Concurso Art. 37`), quedando bloqueado el `-30%` en artículos con reincidencia `> 0%` (Art. 50), sumando los **Costos Operativos Extras al 100%** (Art. 50) y pasando el expediente a **`Allanado`**. *(Seguimiento automático de antecedentes en [docs/evolutivos.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/evolutivos.md)).* | **Cerrada** |

---

## 3. Dudas Pendientes Heredadas de V1 (Sin Cambios)

Las dudas pendientes previas (`DV-04` a `DV-16` —incluyendo `DV-14` a `DV-16` de CiDi— y el catálogo de funcionalidades futuras `FF-01` a `FF-04` y riesgo `RO-01`) permanecen vigentes tal como están documentadas en [dudas_a_verificar.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/dudas_a_verificar.md).
