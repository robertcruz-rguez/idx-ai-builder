# 05 · Roadmap priorizado

Criterio: primero lo que rompe o contradice decisiones ya tomadas; después, lo que acerca el producto a tareas comerciales reales. Agregar funcionalidades no es lo mismo que mejorar el producto. Ningún ítem revierte decisiones vigentes.

## P0 — Críticos

### P0-1 · El editor en mobile no es usable
- **Problema:** el panel Ask AI entra abierto, ocupa el 38 % del alto y tapa el sitio. Los toques caen en el composer.
- **Evidencia:** QA-01, `audit-review-390x844.png`; la suite del repo se corta en 390.
- **Impacto:** el agente no puede revisar su sitio desde el teléfono.
- **Solución:** en ≤760 px, Ask AI entra colapsado como barra inferior de una línea (composer + ícono). Las sugerencias y el historial se abren como hoja a demanda, y el sitio queda libre.
- **Complejidad:** baja. **Riesgo:** bajo (solo CSS y estado inicial móvil).
- **Archivos:** `js/ui/app.js` (`renderReview`, `is-chat-open`), `css/app.css` (bloque `@media (max-width:760px)`).
- **Aceptación:** `tests/flow.js` completo en 390×844; `elementFromPoint` sobre cada sección devuelve la sección; chat ≤ 12 % del alto al entrar.

### P0-2 · Quitar los botones "Ask AI" por bloque
- **Problema:** hay 9 botones en el navegador y 1 en la barra contextual, contra la decisión vigente.
- **Evidencia:** QA-02; capturas del navegador y la barra; `published/published-11-navigator.jpg`.
- **Impacto:** duplica la vía de entrada a la IA y satura la interfaz.
- **Solución:** quitar `.native-section-ai`, `[data-chat-focus]` de `toolbarFor` y `.ai-context-open` de los paneles, junto con sus estilos exclusivos. El contexto de la sección se mantiene al seleccionarla, como ya ocurre.
- **Complejidad:** baja. **Riesgo:** bajo.
- **Archivos:** `js/ui/app.js` (tarjetas del navegador), `js/ui/editor.js`, `css/app.css`, `tests/flow.js` (checks "Contextual AI opens the main composer").
- **Aceptación:** 0 elementos `[aria-label^="Ask AI about"]` y `[data-chat-focus]`; el chat conserva "Editing … · Sección" al seleccionar.
- **Nota:** es el fix ya pedido. Quedó pendiente porque llegó esta auditoría y porque la sesión no tiene permiso de push al repo.

## P1 — Alto impacto

| ID | Problema | Evidencia | Solución | Complejidad / Riesgo | Archivos | Aceptación |
|---|---|---|---|---|---|---|
| P1-1 | La selección muta el estado por fuera del Store | QA-03 | `curSection()` devuelve un objeto derivado `{...section, system}` sin escribir en el estado | Baja / Bajo | `app.js` | El JSON en memoria es igual al persistido después de seleccionar |
| P1-2 | La conversación se pierde al volver | QA-04 | Persistir `msgs` (últimos 30) con el borrador; al volver, mostrar un separador "Earlier" | Baja / Bajo | `site-engine.js` (Store.save), `app.js` | Recargar → la conversación y el último "Undo" siguen visibles |
| P1-3 | La resolución de intenciones vive en la UI | `handleIntent` en `app.js` | Extraer un `resolve(intent, site, context) → { ops, message, select }` puro a `js/engine/resolve.js` | Media / Medio | `app.js`, `site-engine.js` | Tests unitarios del resolvedor sin DOM; `flow.js` sin regresiones |
| P1-4 | Las operaciones no tienen esquema declarativo ni trazabilidad | `OPS` con validación manual; historial con etiqueta | Esquema por operación (JSON Schema, compatible con zod) + `origin: 'ai' | 'manual'`, `request`, `ops` en cada paso del historial | Media / Bajo | `site-engine.js` | Cada entrada del historial muestra origen y operaciones; el validador rechaza operaciones fuera de esquema |
| P1-5 | "Hide" con diálogo nativo y papelera | QA-06 | Quitar `window.confirm` (hay Undo), ícono de ojo tachado como en la barra, toast con "Undo" | Baja / Bajo | `app.js`, `native-icons.js` | Ocultar desde el navegador no abre diálogos; ícono consistente |
| P1-6 | Tablet sin adaptar | QA-05 | En 761–1024 px: panel colapsable y entrando colapsado; vista previa al ancho completo | Baja / Bajo | `css/app.css`, `app.js` | En 768: vista previa ≥ 700 px; sin solapamiento en la barra |
| P1-7 | Setup y Preview inaccesibles en mobile | QA-07 | Menú "⋯" en la barra mobile con Setup y Preview | Baja / Bajo | `app.js`, `css/app.css` | Ambas acciones alcanzables en 390 |
| P1-8 | El panel de edición tapa la sección editada | `evidence/flow/1440x900-10-review-edit-hero.png` | Abrir el panel junto a la sección (al costado o debajo de la barra) evitando el área de contenido; si no hay espacio, desplazar la vista previa | Media / Medio | `app.js` (`placeOverlay`) | El texto editado queda visible mientras se escribe en 1366+ |
| P1-9 | Los objetivos de negocio no tienen camino (0/7) | `01-product-review.md` §3 | **Propuesta, no implementar sin aprobación:** primero las operaciones `addPage(recipe)` y "fijar propiedad destacada", con respuesta de "plan" antes de aplicar | Alta / Medio | Motor + recetas de página | Definidas en un documento de diseño aprobado |

## P2 — Evolución y preparación técnica

| ID | Problema | Solución | Complejidad / Riesgo | Aceptación |
|---|---|---|---|---|
| P2-1 | Contraste insuficiente (18 nodos) | Ajustar los grises secundarios y el azul del botón (o texto ink) hasta ≥ 4,5:1 | Baja / Bajo | axe sin `color-contrast` |
| P2-2 | `<main>` duplicado | Render del sitio dentro de `<div role="document">` o cambiar el `<main>` del sitio por `<div>` en la vista previa | Baja / Bajo | axe sin violaciones de landmarks |
| P2-3 | CSS apilado (6 capas, 16 `!important`) | Consolidar los componentes de IA y del navegador en una sola sección con tokens | Media / Medio (regresión visual) | Capturas idénticas antes y después en 5 resoluciones |
| P2-4 | Imágenes como data-URI en el estado | Referencias `assetId` + mapa de assets | Media / Medio | `localStorage` < 30 KB por sitio de muestra |
| P2-5 | Fuentes de los 4 presets siempre cargadas (668 KB) | Cargar solo las del preset activo y las de las mini vistas previas en el paso de estilo | Baja / Bajo | Editor < 400 KB de fuentes |
| P2-6 | Terminología inconsistente | Un glosario: "Get buyer leads" o "Attract more buyers", "Save draft" en todo el recorrido | Baja / Bajo | Un nombre por concepto |
| P2-7 | El alcance del chat no se descubre | Un "What can I ask?" con categorías reales de operaciones, generado desde el manifiesto de operaciones | Baja / Bajo | Cada ejemplo listado ejecuta una operación real |
| P2-8 | Las suites se cortan ante el primer fallo | Dividir `flow.js` por etapa con estado sembrado | Media / Bajo | Un fallo en mobile no oculta el resto de los checks |

## P3 — Experimentos opcionales

| ID | Experimento | Hipótesis a validar |
|---|---|---|
| P3-1 | Fusionar tono y estilo en una sola pregunta | El agente no distingue "cómo suena" de "cómo se ve"; 5 pasos completan igual o mejor |
| P3-2 | Arrancar desde el sitio actual del agente (URL) | Reduce el contenido de muestra (bio, testimonios reales); medir cuántos agentes lo usan |
| P3-3 | Mostrar el asistente para visitantes (IX-16) como capacidad incluida en el sitio generado | Aumenta la percepción de valor al cerrar la venta |

## Conservar

- Onboarding guiado de 6 pasos con auto-avance y chips editables.
- Preparing honesto con fases reales.
- `Store.apply` atómico con Undo por mensaje y persistencia.
- Respuestas honestas ante lo no disponible.
- Rótulos de muestra.
- Isotipo original como marca del panel.
- Navegador flotante de páginas y secciones.
- Lightning del composer como indicador funcional.
- Validación de esquema en Listings.

## Eliminar

- Los botones Ask AI por bloque.
- `window.confirm`.
- La papelera para ocultar.
- Las capas CSS muertas (`.aidot` duplicado, `workspace-mark`).
- La etiqueta "Simulated timing" en cualquier versión que vean clientes.
- Cualquier testimonio de muestra en un sitio publicable.
