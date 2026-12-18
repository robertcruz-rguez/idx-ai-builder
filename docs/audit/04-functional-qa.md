# 04 · QA funcional y visual

**Fecha de ejecución:** 2026-12-17/18.
**Versión auditada:** commit `0e7059b` de `robertcruz-rguez/idx-ai-builder`. Es el único commit del repo, así que no hay historial que revisar.
**Herramientas:** Playwright con Google Chrome (headless, SwiftShader) y axe-core 4.x para accesibilidad. La versión publicada se revisó con un navegador en la nube.

Todos los resultados de este documento son de esta ejecución. No se reutilizó evidencia anterior.

## 1. Qué se ejecutó

| Suite | Alcance | Resultado |
|---|---|---|
| `tests/flow.js` (la del repo, sin cambios) | Recorrido completo, de Get started a la confirmación | 1920×1080: **71/71**. 1440×900: **71/71**. 1366×768: **71/71**. 768×1024: **70/71**. 390×844: **se corta** (ver QA-01). 1440×900 con reduced motion: **71/71** |
| `tests/audit/audit-extra.js` (nueva, solo auditoría) | Teclado, persistencia, bordes del chat, diálogos, decisiones de producto, accesibilidad, rendimiento, tablet/mobile, reduced motion | **22/30**. Cuatro de los fallos son de la herramienta y no del producto (ver nota) |
| Sitio publicado (`https://robertcruz-rguez.github.io/idx-ai-builder/`) | Recorrido manual: los 6 pasos del onboarding, generación, editor, una instrucción al chat, Undo, navegador de páginas | Carga y funciona. Título `IDXBoost — Extension Base (prototype)`, igual que el `index.html` del commit. Evidencia `evidence/published/published-*.jpg` |

**Nota sobre los errores de consola:** los cuatro fallos "Sin errores de consola" de `audit-extra` son bloqueos CORS de axe-core cuando intenta leer las hojas de estilo bajo `file://`. Hice una ejecución separada sin axe y dio **0 errores**. La app no genera errores de consola en ningún recorrido de `flow.js`.

**No se pudo ejecutar:**
- **Lector de pantalla real** (NVDA o VoiceOver): no está disponible en el entorno. Solo verifiqué nombres accesibles y landmarks con axe.
- **Safari y Firefox.**
- **Dispositivos reales.**
- **Validación desde el shell de la URL publicada:** el proxy del entorno bloquea `github.io`, así que la revisé con el navegador en la nube y no con Playwright.

## 2. Defectos

| ID | Severidad | Defecto | Evidencia | Reproducción |
|---|---|---|---|---|
| QA-01 | **P0** | En 390×844 el panel Ask AI entra abierto, ocupa el 38 % inferior de la pantalla y tapa el sitio. Los clics sobre contenido debajo caen en el `textarea`. La suite del propio repo se corta ahí | `audit-review-390x844.png`; `elementFromPoint` sobre el título de Listings devuelve `#rvInput`; corte de `flow.js` en `page.click(... listings .s-h2)` | Mobile → entrar al editor → hacer scroll hasta Listings → tocar el título |
| QA-02 | **P0** (contradice una decisión vigente) | Siguen los botones **"Ask AI" por bloque**: 9 en el navegador de secciones ("Ask AI about Header", etc.) y 1 en la barra contextual. El navegador también hace el fondo de los íconos rosa | `audit-navigator-ask-ai-per-block.png`, `audit-toolbar-ask-ai.png`, `published/published-11-navigator.jpg` | Abrir el navegador de páginas, o seleccionar cualquier sección |
| QA-03 | P1 | Seleccionar una sección **muta el estado del sitio por fuera del Store**: `curSection()` escribe `section.system`. Rompe la fuente única de verdad, no queda en el historial y hace que el sitio restaurado no sea idéntico al que estaba en memoria | Script de diff: las claves persistidas no tienen `system`; en memoria, tras seleccionar, sí | Seleccionar el hero → comparar `store.site` con `localStorage` |
| QA-04 | P1 | Al volver ("Continue where you left off") **se pierde la conversación**. Solo aparece "Welcome back…" y desaparecen el contexto y el "Undo" de cada mensaje | `audit-resume-1440.png`; 1 mensaje visible tras volver | Hacer cambios por chat → recargar → Continue |
| QA-05 | P1 | En 768×1024 el panel ocupa el 39 % del ancho y la vista previa queda en 436 px. En la barra superior, "Website Builder" se pisa con el botón Undo | `audit-review-768x1024.png`; check de `flow.js` "25-30 %" = 0.391 | Tablet vertical → editor |
| QA-06 | P1 | "Hide" en el navegador usa `window.confirm()`, un diálogo nativo que corta el flujo y no se puede diseñar. La barra contextual oculta sin confirmar. El ícono es una **papelera** aunque la acción es ocultar y es reversible | Dialog capturado: "Hide this section? You can undo this change." | Navegador → papelera en cualquier sección |
| QA-07 | P1 | En mobile no se puede llegar a **Website setup** ni a **Preview**: tienen la clase `only-desk` y no hay ruta alternativa | Barra en `audit-review-390x844.png` | 390×844 → editor |
| QA-08 | P2 | **Contraste insuficiente** (axe, serious): 6 nodos en Get started (textos secundarios) y 12 en el editor, incluidos el botón **Save draft** y las direcciones de las tarjetas | `audit-extra-results.json` → `axe.start-1440`, `axe.review-1440` | — |
| QA-09 | P2 | **Landmarks:** el `<main>` del sitio renderizado queda dentro del `<main>` de la app (axe: `landmark-no-duplicate-main`, `landmark-main-is-top-level`) | Ídem | — |
| QA-10 | P2 | Los chips de respuesta usan `role="listitem"` en un `<button>` (axe: `aria-allowed-role`) | Ídem | — |
| QA-11 | P2 | El placeholder del composer se corta y aparecen flechas de scroll del `textarea` en anchos intermedios (aprox. 1040 y 768) | `published/published-09-editor.jpg`, `audit-review-768x1024.png` | — |
| QA-12 | P2 | En la tarjeta Bahía, la etiqueta "Recommended for you" tapa el titular de la mini vista previa | `published/published-07-style-step.jpg` | Paso 6 del onboarding |
| QA-13 | P2 | **Terminología inconsistente** en el mismo recorrido: "Get buyer leads" (chip) contra "Attract more buyers" (tarjeta); "Save draft" (barra) contra "Create draft site" (diálogo); "Your website" (paso) contra "Your site is ready" | Capturas del onboarding y la confirmación | — |
| QA-14 | P3 | Un segundo envío mientras la IA piensa no se pierde (el texto queda en el composer), pero tampoco hay aviso de que no se envió | `audit-extra`: 1 mensaje de usuario, texto conservado | Enviar dos instrucciones seguidas |

## 3. Lo que funciona y está verificado

- **Onboarding completo solo con teclado:** 1 Tab por pregunta, flechas para moverse y Enter para elegir, con foco visible (outline sólido de 2 px).
- **Latencia de las elecciones del onboarding:** entre 2 y 17 ms del clic a la siguiente pregunta, medida dentro de la página en las cinco resoluciones.
- **Instrucciones de chat** con efecto real y Undo: mover, mostrar u ocultar, agregar, bio, estilo, listings y navegación (checks de `flow.js`). Las no soportadas reciben una respuesta guiada y no tocan el sitio.
- **Undo/Redo** por la barra y por el mensaje; el historial sobrevive a la recarga (recortado a 20).
- **Movimiento reducido:** Lightning Flow y las transiciones quedan efectivamente apagadas (duración 1e-6 s).
- **Validación de esquema:** Listings rechaza 40 propiedades (rango válido: 4–24).
- **Sin overflow horizontal** en ninguna de las cinco resoluciones.

## 4. Rendimiento (medido)

| Métrica | Valor |
|---|---|
| Aplicar una operación + re-render completo de la vista previa | Mediana **2 ms**, p95 **2,6 ms** (20 operaciones) |
| Nodos del DOM en el editor | 329 |
| Estado persistido en `localStorage` | 150 KB (las imágenes de muestra van como data-URI SVG dentro de las secciones) |
| Peso estático | 899 KB en total: fuentes 668 KB, JS 153 KB, CSS 71 KB |

**Lectura:** el re-render completo no es un problema con este tamaño de sitio. Las fuentes son el 74 % del peso: se cargan las de los cuatro presets aunque se use uno solo. El `localStorage` puede llegar al límite de ~5 MB con sitios más grandes, porque guarda las imágenes inline.
