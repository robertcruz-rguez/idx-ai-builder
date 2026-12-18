# IDXBoost — Website Creation Prototype Lab

Prototipo estático (GitHub Pages) con cuatro modelos de creación de sitios, comparables entre sí:

| Modelo | Ruta |
|---|---|
| Prototype Lab (menú interno) | `/` |
| 01 Original AI Website Builder | `/original/` |
| 02 Guided Wizard | `/wizard/` |
| 03 AI-Assisted Wizard | `/assisted/` |
| 04 Conversational Setup | `/conversational/` |
| Sitio publicado | `/view/?m=<modelo>` |

Detalle, decisiones, evaluación y QA: `docs/14-prototype-lab.md`. Estado: `PROGRESS.md`. Continuidad: `HANDOFF.md`.

Pruebas (Windows, PowerShell):

```
npm i -D playwright
node tests\lab.js 1440x900 390x844
node tests\flow.js 1440x900
```

---

# IDXBoost — Build it with AI (prototipo navegable)

Abrí `index.html` en Chrome. Funciona con `file://` y no necesita servidor, dependencias ni red: las fuentes son locales.

## Estructura
```
index.html
css/app.css          estilos del dashboard (tokens de globals.css)
css/site.css         estilos del sitio generado (variables del Style Preset)
css/fonts.css        Montserrat/Open Sans + fuentes de los 4 presets (woff2 locales)
js/engine/data.js    datos reales: presets, recetas, perfil y propiedades de muestra
js/engine/provider.js  MockProvider (forma LlmProvider) + contrato ClaudeProvider
js/engine/site-engine.js  reglas de @idx/ai, compose(), operaciones validadas, Store (undo/redo/persistencia), parseIntent()
js/ui/site-render.js render JSON -> sitio
js/ui/editor.js      barra contextual y paneles
js/ui/app.js         pantallas y conversación
tests/flow.js        validación Playwright (5 resoluciones)
tests/scenarios.js   7 escenarios comerciales de Ask AI con plan, aplicar y deshacer
evidence/            capturas por viewport
docs/                decisiones UX, mapeo al CMS, simulado y pruebas
```

## Separación lógica / UI
El motor (`js/engine`) no toca el DOM. El chat y los paneles solo emiten **operaciones**: `setContent`, `setStyle`, `setListings`, `setHidden`, `moveSection`, `addSection`, `setPreset`, `setNavigation`, `setProfile`, `setSettings`, `setMeta`, `setAnswers`, `addPage` y `featureProperty`.

El `Store` valida cada operación sobre una copia del JSON del sitio. Si pasa, guarda el historial y persiste. Para conectar un modelo real alcanza con reemplazar `MockProvider` por un proveedor que llame al worker con los esquemas `section_copy` y `section_rewrite`, y validar su salida igual que hoy `copy.ts`.

No se modificó el repositorio productivo.

## Publicar en GitHub Pages
Crear un repositorio vacío, subir el contenido de esta carpeta (index.html en la raíz), y en Settings > Pages seleccionar Deploy from a branch, main, / (root). El prototipo es estático; la IA es simulada. No incluir HAR, credenciales ni repositorios productivos. Revisar permisos de publicación de marca y datos de muestra.

## Base actualizada
Se conserva el isotipo original de la versión original-mark, sin morphing ni fondo rojo/gris añadido al botón contextual. Se conserva Lightning del chat.

## Iteración 13: negocio primero
Onboarding de 5 preguntas, cuatro estilos con composición propia, sin testimonios inventados y Ask AI con siete escenarios comerciales (plan breve, aplicar, deshacer). Detalle, limitación fotográfica, evaluación y pruebas: `docs/13-iteracion-negocio-ai.md`. Comparación antes/después: `docs/comparison/`.
