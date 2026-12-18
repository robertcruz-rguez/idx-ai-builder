# HANDOFF

Repo estático (GitHub Pages, base `/idx-ai-builder/`). Sin backend ni IA real.

## Estructura
- `/index.html` — Prototype Lab (menú interno, `lab/css/menu.css`).
- `/original/` — modelo 01, el prototipo previo intacto (`js/engine`, `js/ui`, `css/`). Usa `<base href="../">`.
- `/wizard/`, `/assisted/`, `/conversational/` — modelos 02–04 sobre una base compartida en `lab/js` y `lab/css`.
- `lab/js/labbar.js` — pestaña lateral "LAB" (volver / reiniciar) en los 4 modelos.

## Decisiones vigentes
- Catálogo real de `agent-site-cms/packages/catalog`: 4 site templates (Bahía · Individual agent, Nocturno · Luxury, Palma · Team, Skyline · Pre-construction & condos), 12 paletas, font packs, button packs, tags Luxury/Classic/Friendly/Modern/Minimal = personalidad de marca.
- Solo font packs con fuentes locales (editorial, classic, modern, clean, gallery, studio).
- Páginas: Home (obligatoria), About, Contact, Search, Exclusive Listings, Sold Properties. Neighborhoods, Blog y Home Valuation = "Coming soon" (referencia de producto).
- Sin fotografía autorizada disponible: biblioteca ilustrada curada (`NS.SCENES`) + subida de imágenes propias.
- No se inventan testimonios, premios, cifras ni años de experiencia.

## Pruebas
- `node tests/flow.js <WxH>` y `node tests/scenarios.js <WxH>` (original). Requieren Playwright; `CHROME` para la ruta del navegador.

## Modelos nuevos (02–04)
- `lab/js/app.js`: controlador compartido (pasos, `G.*` componentes reutilizados también por el chat, setup, publicación, dashboard). `A.customRender` permite al conversacional usar su layout.
- `lab/js/chat.js`: motor de conversación (pasos `business, goal, template, brand, pages, details, content, setup`), interpretación de texto libre, edición de respuestas (`chat-edit-step`), panel "Continue in chat" del asistido y layout conversacional.
- Estado por modelo en `idx-lab:<modelo>:v1`; publicación = snapshot en `publish.snapshot`, leído por `view/`.
- Original: publicación en `store.published` y `store.pub` (dominio), persistidos en `idx-ai-builder:v1`.

## Próximos pasos posibles
- Validar con producto el catálogo de páginas y las audiencias (ver docs/14 §8).
- Sustituir la biblioteca ilustrada por fotografía con licencia cuando exista.
