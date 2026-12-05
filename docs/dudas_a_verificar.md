# Registro de Dudas Funcionales a Verificar con Stakeholders (Juzgado de Faltas)

**Fecha de creación:** 04/11/2026  
**Fecha de última modificación:** 22/11/2026  
**Módulo / Especificación relacionada:** `specs/001_ActaConstatacion.md`, `Módulo de Expedientes` y `specs/016_Notificaciones.md` (`FF-04` — CiDi)

---

## 1. Dudas Pendientes de Actas de Constatación (`001_ActaConstatacion`)

| ID | Tema | Descripción de la Duda / Ambigüedad | Impacto en el Sistema | Estado |
| :--- | :--- | :--- | :--- | :--- |
| **DV-01** | **Límite Final de Iteraciones del Acta** | ¿Hasta qué momento exacto del ciclo de vida procesal se permite crear nuevas iteraciones (rectificaciones/adiciones) sobre un Acta de Constatación? ¿Se bloquea definitivamente al pasar el expediente a estado *"Pasa a Despacho"*, al dictar *"Sentencia"*, o el Juez/Secretaria pueden iterar el acta en cualquier instancia previa al archivo? | Define la regla de bloqueo lógico superior en la Matriz de Transición de Estados del Acta de Constatación. | **Resuelta:** El Acta Original queda congelada en su tabla al cargarse/caratularse; las iteraciones (en tabla separada) y la recaratulación auditada se permiten en cualquier momento excepto cuando el expediente está en `Archivo Definitivo`. |
| **DV-02** | **Momento de Habilitación de Iteraciones (Antes vs. Después de Caratular)** | ¿La generación de una nueva iteración sobre el Acta de Constatación es válida antes de caratular (mientras está recién *Labrada / Registrada*), o solo se habilita después de que el acta ya fue **Caratulada** (originando eventual recaratulación)? | Define el estado origen habilitado para el disparador de iteración en la Matriz de Transición de Estados. | **Resuelta:** Una vez cargada el acta original (que queda congelada en su tabla), cualquier cambio posterior corresponde a un registro en la tabla de iteraciones (hasta antes del `Archivo Definitivo`). |
| **DV-03** | **Cardinalidad Acta - Expediente** | ¿Cuántas Actas de Constatación pueden ingresar o vincularse a un mismo Expediente? (Ej.: si se acumulan varias actas de constatación sobre un mismo infractor/inmueble en un único expediente según Art. 36 inc. a, o si la relación entre Acta de Constatación y Expediente es estrictamente 1 a 1). | Define la cardinalidad en el Modelo Entidad-Relación (`ACTA_CONSTATACION` vs. `EXPEDIENTE`) y las reglas de recaratulación/acumulación. | **Resuelta:** Relación estricta **1 Acta de Constatación = 1 Expediente**. |
| **DV-04** | **Vinculación con Actas de Control y Verificación previas** | Cuando un Acta de Constatación se labra por incumplimiento de un *Acta de Control y Verificación* previa (emplazamiento vencido), ¿se referencia solo como número/adjunto informativo o se vinculan formalmente ambos registros en el futuro módulo? | Impacta en la trazabilidad de antecedentes previos a la multa. | Pendiente de verificar |
| **DV-05** | **Caratulación sin Persona Identificada (Solo Dominio o Nomenclatura)** | Cuando se registra un Acta de Constatación donde solo se conoce el Dominio Vehicular o la Nomenclatura Catastral (infractor ausente/desconocido): ¿el acta pasa inmediatamente a estado **Caratulada** armando la carátula provisoria con el Dominio/Nomenclatura (y luego se recaratula al conocer el titular), o permanece en estado **Labrada / Registrada** hasta identificar a la persona en una iteración posterior? | Define si la transición de `Labrada / Registrada` a `Caratulada` exige el dato de Persona o admite cualquier identificador polimórfico (1 de 3). | Pendiente de verificar |

---

## 2. Dudas Pendientes de Unidad Económica Comunal (`002_UEC`)

| ID | Tema | Descripción de la Duda / Ambigüedad | Impacto en el Sistema | Estado |
| :--- | :--- | :--- | :--- | :--- |
| **DV-06** | **Criterio Temporal de UEC: Momento de Caratulación vs. Fecha del Hecho (Art. 15°)** | Operativamente se definió que el nuevo valor de UEC aplica desde que se ingresa en el sistema para nuevas caratulaciones/sanciones (sin efecto retroactivo aunque la fecha de vigencia declarada sea anterior). Sin embargo, el Art. 15° del Anexo I del Código de Convivencia expresa: *"computado a la fecha de la comisión del hecho"*. ¿Se ratifica que el sistema debe congelar la UEC vigente al momento de la carga/caratulación en el sistema y no buscar históricamente la UEC del día en que el inspector labró el papel? | Define si la consulta de valor UEC desde los módulos consumidores se hace por `estado = Vigente` al momento de la transacción en sistema o por cruce con `fecha_hora_hecho`. | Pendiente de verificar |

---

## 3. Dudas Pendientes de Infracciones y Sanciones (`003_InfraccionesSanciones`)

| ID | Tema | Descripción de la Duda / Ambigüedad | Impacto en el Sistema | Estado |
| :--- | :--- | :--- | :--- | :--- |
| **DV-07** | **Indicador de Admisión de Pago Voluntario por Artículo** | Ciertos artículos del Código de Convivencia (ej. Art. 143 sobre desagote de efluentes en vía pública) establecen expresamente que *no aplica el beneficio del pago voluntario* (Art. 37). ¿Es relevante para el stakeholder incluir en el catálogo un indicador booleano (`admite_pago_voluntario`) por cada artículo para bloquear o advertir automáticamente esa opción al liquidar en el expediente, o esa decisión la evalúa manualmente el Juez/Secretaria en cada caso? | Define si se agrega el atributo booleano `admite_pago_voluntario` en la entidad `ARTICULO_INFRACCION` y la validación automática en el módulo de Expediente. | Pendiente de verificar |

---

## 4. Dudas Pendientes de Padrón de Inspectores (`004_Inspectores`)

| ID | Tema | Descripción de la Duda / Ambigüedad | Impacto en el Sistema | Estado |
| :--- | :--- | :--- | :--- | :--- |
| **DV-08** | **Datos de Contacto del Inspector (Teléfono / Email)** | Además de los datos identificatorios obligatorios (`numero_legajo`, `nombre`, `apellido`, `dni`), ¿el Juzgado requiere almacenar datos de contacto del Inspector (como `telefono` o `correo_electronico`) en el padrón para comunicaciones internas o citaciones a ratificar actas? | Define si se incorporan atributos opcionales de contacto en la entidad `INSPECTOR`. | Pendiente de verificar |

---

## 5. Dudas Pendientes de Gestión de Talonarios (`005_Talonarios`)

| ID | Tema | Descripción de la Duda / Ambigüedad | Impacto en el Sistema | Estado |
| :--- | :--- | :--- | :--- | :--- |
| **DV-09** | **Extravío o Destrucción de Talonario Físico con Actas en Blanco** | En caso de que un talonario físico en papel se extravíe, sea sustraído o se deteriore en la vía pública teniendo aún actas en blanco sin utilizar, ¿el Juzgado requiere un botón de *"Anular actas disponibles por extravío de talonario"* que pase en lote las actas restantes a estado `Anulada`, o las anulan individualmente desde el módulo de Actas? | Define si se agrega un disparador masivo de anulación por extravío en `005_Talonarios`. | Pendiente de verificar |

---

## 6. Dudas Generales del Expediente (Extraídas del Relevamiento Previo)

| ID | Tema | Descripción de la Duda / Ambigüedad | Impacto en el Sistema | Estado |
| :--- | :--- | :--- | :--- | :--- |
| **DV-10** | **Marca de Agua / Leyenda "ES COPIA" en Impresiones** | ¿Las impresiones emitidas por el sistema para entregar al administrado o adjuntar deben llevar impresa automáticamente la leyenda *"ES COPIA"*? | Impacta en el diseño de las plantillas de impresión. | Pendiente de verificar |
| **DV-11** | **Registro de Entrega de Copias al Infractor** | En caso de que el presunto infractor solicite copia total o parcial del expediente o del acta: ¿está permitido entregársela y debe quedar registrado en el historial de auditoría que se entregó una copia (con fecha y fojas)? | Impacta en los casos de uso de trazabilidad documental del expediente. | Pendiente de verificar |
| **DV-12** | **Desarchivado de Expedientes** | ¿Se puede reabrir o desarchivar un expediente que ya se encuentra en *"Archivo Definitivo"* (por ejemplo, ante la presentación de un recurso extraordinario/revisión según Art. 46 o por error administrativo)? | Define si el estado *"Archivo Definitivo"* es un estado terminal absoluto o si admite una transición excepcional de reapertura auditada. | Pendiente de verificar |
| **DV-13** | **Eventos Exactos que Disparan Notificación** | ¿En qué casos exactos es obligatorio generar una Cédula de Notificación al infractor frente a actuaciones de mero trámite (conforme Art. 28 del Código de Convivencia)? | Define las alertas y disparadores entre el Módulo de Expedientes y el Módulo de Notificaciones. | Pendiente de verificar |

---

## 7. Funcionalidades Futuras (Fuera del Alcance del MVP — Post-MVP / V2)

| ID | Módulo / Funcionalidad | Descripción y Alcance Pospuesto para Futura Versión |
| :--- | :--- | :--- |
| **FF-01** | **Módulo de Consultas Ciudadanas y Libre Deuda (Apartado 4.8)** | Búsqueda cruzada por DNI, Dominio (patente) o Nomenclatura Catastral para la emisión formal del Certificado de Libre Multa / Libre Deuda requerido para trámites comunales (licencia de conducir, habilitaciones, transferencias). Se pospone para cuando el sistema cuente con el historial digital consolidado. |
| **FF-02** | **Seguimiento de Antecedentes y Cálculo Automático de Reincidencias (`EV-01`)** | Consulta automática de antecedentes por DNI/CUIT y cómputo automático de grados de reincidencia conforme a los **Arts. 44, 48 y 50** del Código de Convivencia (ventana de 2 años desde condena firme de misma especie, escala general +25% / +50% / +75% / múltiplos y excepciones por artículo como Art. 82, 214–216, etc., más bloqueo de Pago Voluntario `-30%`). Queda fuera del MVP (en el MVP el porcentaje de reincidencia se ingresa manualmente por artículo); detalle completo en [docs/evolutivos.md](file:///l:/Gemini&Antigravity/CIVIZER/V1/docs/evolutivos.md). |
| **FF-03** | **Módulo de Pagos, Cobranzas y Planes de Cuotas** | Registro de acreditación de pagos efectuados en Caja Municipal (comprobantes/recibos), imputación de pagos totales o parciales y gestión de planes de financiación en cuotas sobre las liquidaciones del expediente. Se desarrollará como un módulo independiente en la siguiente iteración. |
| **FF-04** | **Integración Automática con API de Ciudadano Digital (CiDi)** | Envío electrónico automatizado de Cédulas de Notificación y recepción de constancias/acuses mediante integración por servicio web con la plataforma Ciudadano Digital (CiDi) de la Provincia de Córdoba. Se pospone para una iteración futura posterior al MVP. *(Confirmado 22/11/2026: la Comuna ya cuenta con adhesión normativa a la Ley Provincial N° 10.618 / convenio activo y ya existe contacto técnico con Provincia para la integración por API. Ver dudas pendientes `DV-14`, `DV-15` y `DV-16` en la sección 9).* |

---

## 8. Riesgos Técnicos y Operativos Identificados (`Riesgos`)

| ID | Módulo Relacionado | Descripción del Riesgo | Impacto | Mitigación Sugerida (Etapa de Planificación / Desarrollo) |
| :--- | :--- | :--- | :--- | :--- |
| **RO-01** | **`014_ArchivosAdjuntos` (Gestión de Almacenamiento)** | La regla de negocio de inmutabilidad establece únicamente la **Baja Lógica** para los archivos adjuntos (`ARCHIVO_ADJUNTO`), sin contemplar la eliminación física de archivos binarios cargados por error o descartados. | Crecimiento acumulativo del espacio de almacenamiento en disco/repositorio de objetos a mediano y largo plazo por retención indefinida de archivos en estado `Baja` (especialmente imágenes de alta resolución y documentos escaneados pesados). | Definir en la etapa de arquitectura técnica (`plan/`) cuotas de tamaño máximo por archivo, compresión automática sin pérdida perceptible para imágenes al subir, y políticas de almacenamiento en frío (*cold storage*) o purga administrativa autorizada de archivos en `Baja` tras un período legal de retención. |

---

## 9. Dudas Pendientes de Integración con Ciudadano Digital — CiDi (`016_Notificaciones` / `FF-04`)

| ID | Tema | Descripción de la Duda / Ambigüedad | Impacto en el Sistema | Estado |
| :--- | :--- | :--- | :--- | :--- |
| **DV-14** | **Regla Legal de Perfeccionamiento de Notificación Electrónica (CiDi)** | ¿A partir de qué evento exacto el sistema debe marcar una notificación enviada por CiDi como `Notificada` y comenzar el cómputo de los 5 días hábiles (descargo / pago voluntario) o de las 72 horas (apelación): *primer día hábil administrativo siguiente a la puesta a disposición en CiDi* (criterio general Ley 10.618 / Decreto 750/19), *primer martes o viernes posterior* (días de nota), o *fecha y hora de lectura efectiva* del ciudadano (si la API provincial provee dicho dato)? | Define la regla automática de transición de `Emitida / Enviada_CiDi` a `Notificada`, el cálculo de `fecha_efectiva_notificacion` y `fecha_vencimiento_5_dias_habiles`, y el momento en que se propone el paso del Expediente a `Notificado`. | Pendiente de verificar |
| **DV-15** | **Nivel Mínimo de Cuenta CiDi Exigible al Infractor (Nivel 1 vs. Nivel 2)** | ¿El Juzgado considerará jurídicamente válida la notificación electrónica por CiDi para infractores que posean únicamente **CiDi Nivel 1**, o exigirá exclusivamente **CiDi Nivel 2** (derivando automáticamente a los ciudadanos con Nivel 1 o sin cuenta CiDi al canal físico por Oficial Notificador / Correo Postal)? | Define la validación previa al despacho por API CiDi, los atributos a almacenar en `PERSONA` (`nivel_cidi`) y la regla de fallback automático hacia `No_Entregada` / canal físico. | Pendiente de verificar |
| **DV-16** | **Firma y Sello del Juez en Cédulas PDF enviadas por CiDi (Art. 20 inc. d)** | El Art. 20 inc. d del Código de Convivencia exige *firma y sello del Juez y sello del Juzgado* en toda cédula bajo pena de nulidad. ¿El documento PDF adjunto que se envíe a través de CiDi llevará **Firma Digital** (certificado con validez legal), firma facsimilar escaneada reglamentada por el Tribunal, o deberá ser firmado externamente antes de su despacho electrónico? | Define el flujo de generación/aprobación previa de la cédula PDF en `016_Notificaciones`, la incorporación o no de un estado intermedio *Pendiente de Firma*, y el requisito de adjunto binario para el envío por API CiDi (límite 10 MB). | Pendiente de verificar |

