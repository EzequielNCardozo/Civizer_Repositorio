# CIVIZER — Juzgado de Faltas (Comuna de Villa del Prado) · Versión 3 (V3)

Repositorio de la **Versión 3** del Sistema de Gestión del Juzgado de Faltas comunal bajo metodología *Spec-Driven Development (SDD)*, integrando las **especificaciones funcionales actualizadas**, la **documentación técnica/evolutivos** y el **prototipo funcional interactivo** en Next.js.

---

## Estructura del Repositorio

```text
V3/
├── specs/          # Especificaciones funcionales actualizadas (8 documentos)
├── docs/           # Modelo relacional V2, dudas, gap analysis y evolutivos (5 documentos)
├── prototipo/      # Aplicación web Next.js 16 + TypeScript + Tailwind (Civizer V3)
├── .gitignore      # Reglas de exclusión para GitHub / Vercel
└── README.md
```

---

## Novedades Clave de la Versión 3

1. **Módulo de Actas de Constatación (V2):**
   - Talonarios por inspector con **bloqueo estricto** (`Inspector Actuante == Titular del Talonario`, RF-AC-04).
   - Notificación en el acto en texto libre obligatorio, checkbox de firma + datos de receptor opcionales, Regla 1 de 3 con **autofill silencioso de padrones internos** (sin pantallas ABM visibles), múltiples artículos del Código de Convivencia, `Otros Involucrados` con rol libre, medidas precautorias y adjuntos.
   - Iteraciones exclusivamente **pre-caratulación**, anulación directa desde `En Blanco` (`Erróse` / `Falta Reparable`), desestimación Art. 12 y caratulación directa a `Caratulado` / `Mesa de Entrada` congelando definitivamente el acta.
2. **Expedientes, Sanciones y Pago Voluntario Selectivo:**
   - **9 estados procesales base** + marcador referencial independiente **`Requiere revisión`** (sin alterar estados ni bloquear Pago Voluntario).
   - **Catálogo unificado `AREA`** para Pases de Área e Inspectores (separación de Ubicaciones registrada como evolutivo `EV-02`).
   - **Pago Voluntario (-30%) por artículo** con control individual (`−30%`, `Sin descuento 100%` o `0 UEC — Concurso Art. 37`), bloqueo automático por reincidencia (`Art. 50`) y suma de **Costos Operativos Extras al 100%**.
   - **Archivo Definitivo en 2 ventanas encadenadas** (Ventana 1: advertencia Arts. 38–39 sobre Sentencia firme o Allanamiento → Ventana 2: selección de causal Art. 38 + observación respaldatoria).
   - **Impresión de Carátula Oficial** (Frente + Planilla Control de Trámites) directamente desde Autos Caratulados.
3. **Entradas Documentales, Auditoría de Versiones y Menú Institucional:**
   - Botones icónicos con tooltip en la parte inferior izquierda de cada Entrada Documental (`Editar`, `Adjuntar`, `Dar de baja lógica`).
   - Registro automático en **`Auditoría de Versiones`** ante cualquier edición, adjunto (alta/edición/baja) o baja lógica sobre una entrada documental, preservando una **snapshot inmutable de la versión anterior del documento**.
   - Todos los registros y auditorías muestran siempre el **nombre real del usuario autor** (nunca el rol ni el área).
   - Navegación con **`Inicio`**, **`Tribunal de faltas`** (`Actas de Constatación`, `Expedientes`, `Entradas / Actualizaciones`) y **`Administración`** (`Usuarios` + submenú `Configuración` con `Plantillas` funcional y vistas de referencia de `Áreas`, `UEC`, `Encabezado` y `Estados de Expediente`).

---

## Especificaciones y Documentación Incluidas

### `specs/`
- `001_ActaConstatacion_v2.md` — Ciclo completo de Actas, talonarios, iteraciones pre-caratulación y caratulación directa.
- `006_Areas.md` — Catálogo maestro unificado `AREA`.
- `010_Estados_Ubicacion.md` — 9 estados procesales base y marcador referencial `requiere_revision`.
- `011_Expediente_v2.md` — Bloque editable, `Auditoría de Versiones`, carátula imprimible, 2 popups de archivo definitivo y usuarios reales en auditorías.
- `012_Plantillas.md` — 9 categorías documentales, variables dinámicas (`{{area_expediente}}`), `[SIN DATO]`, reactivación y auditoría.
- `013_Documentos_v2.md` — Entradas documentales, descargo automático, providencia sugerida, acciones icónicas y versionado por entrada.
- `015_SancionesPorExpediente_v2.md` — Fijación por artículo (`0 UEC` permitido), reincidencia/descuento por artículo, Pago Voluntario selectivo y Costos Operativos al 100%.
- `016_Notificaciones.md` — Cédulas de notificación, canales de diligenciamiento y rectificaciones.

### `docs/`
- `modelo_relacional_bd_v2.md` — Modelo relacional lógico actualizado.
- `evolutivos.md` — Backlog de evolutivos (`EV-01` Reincidencias automáticas, `EV-02` Ubicaciones/Áreas separadas).
- `gap_analysis_stage.md` — Análisis de brechas contra relevamiento de stage.
- `dudas_a_verificar.md` y `dudas_a_verificar_v2.md` — Registro histórico de decisiones y definiciones cerradas.

---

## Cómo Ejecutar el Prototipo Localmente

**Requisitos:** Node.js `>= 20` y `pnpm`.

```bash
cd prototipo
pnpm install
pnpm dev
```

La aplicación quedará disponible en `http://localhost:3000`.

### Validación de Calidad (Typecheck, Tests y Build)

```bash
cd prototipo
pnpm typecheck   # Verificación estricta de TypeScript (tsc --noEmit)
pnpm test        # 14 tests automáticos de reglas de negocio
pnpm build       # Compilación de producción Next.js
```

---

## Despliegue en Vercel y Publicación en GitHub

### Publicar en GitHub
Desde la raíz de `V3/`:

```bash
git remote add origin https://github.com/<tu-usuario>/<tu-repo>.git
git push -u origin main
```

### Desplegar en Vercel
1. Importá el repositorio en Vercel.
2. En **Root Directory**, seleccioná **`prototipo`**.
3. Framework Preset: **Next.js** (Install: `pnpm install`, Build: `pnpm build`).
