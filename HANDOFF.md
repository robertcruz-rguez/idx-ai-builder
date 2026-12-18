# HANDOFF

Repo estático (GitHub Pages, base `/idx-ai-builder/`). Sin backend ni IA real.

## Dirección vigente (CTO, dic 2026)
Asistente de configuración de sitios inmobiliarios: entrevista guiada → el sistema configura → el agente confirma → lanzamiento. Sin editor visual, sin IA constructora libre, sin selector de modelos. Ver `docs/15-website-setup.md`.

## Estructura del producto
- `/index.html` — producto (inicio con dos entradas + espacio de configuración).
- `product/js/directory.js` — proveedores simulados: brokerages, agentes, feed MLS (solo `NS.HOMES`, 8 muestras).
- `product/js/setup.js` — estado (`localStorage` `idx-setup:v1`), etapas, componentes `W.*` compartidos por conversación y recorrido directo, intérprete de texto libre, preview, publicación (snapshot con preset en `launch.published`).
- `product/css/setup.css` — sobre `lab/css/lab.css` (tokens y componentes base).
- Reutiliza `js/engine/*`, `js/ui/site-render.js`, `lab/js/catalog.js` y `lab/js/core.js` (`buildSite`, `registerPreset` con `accent`/`brandDark`, `suggest`, `decorate` con `logoLight`).
- `view/?m=setup` — sitio publicado.

## Material de la dirección anterior
- Rama `checkpoint/prototype-lab-4-models` (estado completo de los cuatro modelos).
- Rutas `/original/`, `/wizard/`, `/assisted/`, `/conversational/` siguen en `main` sin enlaces; su código (`js/ui/app.js`, `lab/js/app.js`, `lab/js/chat.js`) es material, no producto.

## Pruebas
- `node tests/setup.js <WxH>...` (producto). Las suites `tests/lab.js` y `tests/flow.js` cubren las rutas anteriores.

## Próximos pasos
- Validar con producto los puntos de docs/15 §"A validar".
- Sustituir los proveedores simulados por las fuentes reales cuando existan (mismas funciones: `searchBrokerages`, `searchAgents`, `searchListings`).
