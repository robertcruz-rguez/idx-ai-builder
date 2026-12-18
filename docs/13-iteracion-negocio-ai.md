# 13 — Iteración: onboarding de 5 preguntas, estilos diferenciados y Ask AI orientado a negocio

Base: commit `0e7059b` y auditoría en `docs/audit/`. Sigue siendo un prototipo estático, compatible con GitHub Pages. No hay proveedores de IA reales, backend ni credenciales. Todas las respuestas de Ask AI salen de `MockProvider` y de reglas locales.

## 1. Onboarding

| Pregunta | Efecto en el sitio |
|---|---|
| Mercado | Textos del hero, búsqueda, contacto y SEO. Barrios **solo** si el mercado es conocido (Miami Beach, Miami). Con un mercado personalizado no se inventan comunidades. Se omiten y se informa en el chat. |
| Enfoque | Imagen del hero, filtro y título de las propiedades destacadas (Luxury properties, Featured condos, Homes for sale, New condos). *Developments* añade el bloque de proyecto. *Team* cambia el eyebrow. |
| Clientes | *Sellers* añade la tasación antes del CTA. *International* adapta el subtítulo, el CTA (“Schedule a virtual tour”) y añade preguntas frecuentes de compra desde el exterior. |
| Objetivo | La receta real de la página de inicio (`buyer-leads`, `win-listings`, `build-brand`). |
| Estilo | Preset, tono de los textos, composición y tratamiento de imagen, todo en una sola decisión. |

- Tono y estilo se fusionaron: `STYLE_TONE` asigna professional (Bahía), luxury (Nocturno), warm (Palma) y bold (Skyline). La experiencia sigue guiada, visual y sin chat.
- La etiqueta “Recommended” pasó al pie de la tarjeta, así no tapa la vista previa.
- Las tres tarjetas de objetivo usan imágenes distintas.

## 2. Calidad visual

### Estilos diferenciados por composición

Se usan solo las capacidades del preset: variables CSS, layout del hero y tarjetas.

- **Bahía (editorial):** texto a la izquierda, overlay en degradado, tarjetas sin borde.
- **Nocturno (gallery):** hero alto y centrado, tarjetas 4:5 con el texto sobre la foto, imagen desaturada.
- **Palma (classic):** texto del hero enmarcado, títulos centrados, tarjetas redondeadas con padding, tono cálido.
- **Skyline (studio):** hero partido texto/imagen, tarjetas cuadradas, precio en sans, más contraste.

### Fotografía: limitación documentada

Busqué fotografía autorizada en los recursos de IDXBoost disponibles:

- el repo `agent-site-cms`: solo hay `apps/dashboard/app/icon.png`;
- el catálogo: assets `catalog-asset://<sha>` en un bucket al que no hay acceso;
- el seed: no trae imágenes;
- el HAR: solo fondos de idxboost.com, logos de partners y favicons.

**No hay fotografías de propiedades con licencia que se puedan usar.** No se tomaron imágenes de terceros. Como solución transitoria:

- se rediseñaron las 11 escenas ilustradas (arquitectura, agua, grúa de desarrollo, villa) con un estilo más sobrio;
- cada estilo aplica su propio tratamiento de imagen;
- todas siguen marcadas como *Sample*.

En producción, la fuente correcta son las fotos MLS de cada listado y el banco de imágenes de IDXBoost, cuando esté accesible.

### Testimonios y placeholders

- No se generan testimonios ficticios. Se agregan después con “Add a client review” en Ask AI, que pide la cita real, o desde el editor.
- No se agregan placeholders vacíos. Las secciones sin datos del agente se omiten y el primer mensaje del chat lo dice.

## 3. Ask AI orientado a negocio

`parseGoal()` reconoce siete escenarios comerciales y dos extra. Cada escenario se resuelve con operaciones validadas del `Store`, de modo que un solo Undo lo revierte por completo.

| Escenario | Tipo | Resultado |
|---|---|---|
| Compradores internacionales | Plan → Apply | Página *International Buyers* (header, propiedades, FAQ, formulario), enlace en el menú y subtítulo del hero |
| Propiedades frente al agua | Plan → Apply | Hero con imagen y título frente al agua, listado filtrado por `waterfront` |
| Captar vendedores | Plan → Apply | Tasación justo después del hero, ventas recientes, CTA “What's my home worth?” |
| Promocionar un desarrollo | Pregunta → Plan | Pide el nombre (texto libre u opción de ejemplo). Crea la página, el enlace en el menú y un adelanto en la página de inicio |
| Campaña / open house | Pregunta → Plan | Tipo y fecha. Página de campaña con hipoteca y formulario |
| Destacar una propiedad | Directo | El hero muestra la propiedad (dirección, precio, datos, “Schedule a showing”) |
| Nuevo mercado | Plan → Apply | Textos, SEO y respuestas con el mercado nuevo. Barrios ocultos si el mercado es desconocido |
| Reseña real (extra) | Pregunta → Directo | Testimonio con la cita del cliente |
| Landing temática (extra) | Plan → Apply | Página con header, propiedades filtradas y formulario |

Cómo se comportan:

- **Cambios simples:** se aplican directo y muestran Undo.
- **Cambios estructurales:** se proponen como un plan de 2 o 3 pasos, con dos acciones de texto: *Apply* y *Change something*. Responder “yes” también aplica; cualquier otro texto descarta el plan sin bloquear al usuario.
- **Preguntas:** las opciones son sugerencias en la zona de contexto. El campo de texto sigue libre y el placeholder guía la respuesta.
- **Contexto:** se conserva la página y la sección seleccionadas. Al aplicar, la vista previa va a la página creada y resalta solo lo que cambió.
- **Sugerencias:** hasta tres, según el estado del sitio. Por ejemplo, no se sugiere “Reach international buyers” si esa página ya existe.
- **Continuidad:** la conversación se guarda en el borrador (últimos 40 mensajes). Al volver, Ask AI saluda y propone el siguiente paso.

**Capacidades propuestas** (no existen hoy en el CMS y quedan marcadas en el chat cuando se usan):

- recetas de página por objetivo (`createPage` existe, las recetas no);
- filtros en Listings: `minPrice`, `type`, `waterfront`;
- hero con propiedad destacada (`featureProperty`);
- componentes `development-showcase` y `campaign-hero`;
- importar reseñas reales.

## 4. Estabilización UX/UI

- **Edición:** el panel de edición se acopla en lugar del chat (escritorio) o como hoja inferior (mobile). Ya no tapa la sección; en mobile el contenido editado se desplaza por encima del panel.
- **Ask AI en bloques:** se quitó de la barra contextual, del navegador y de los popovers. El refinamiento por sección escribe en el campo de texto del panel.
- **Lightning:** solo en el composer (pensando) y en “Generate”. Se eliminó el efecto decorativo al pasar el cursor por los controles.
- **Mobile:** Ask AI arranca colapsado (cabecera y composer). Se expande al enfocar o con el botón.
- **Tablet (761–1024 px):** arranca como riel para dejar el ancho a la vista previa.
- **Ocultar secciones:** ya no usa `window.confirm`. Aplica el cambio y muestra un aviso con Deshacer (5 s).
- **Seleccionar una sección** ya no modifica el estado (QA-03 de la auditoría).
- **Accesibilidad:**
  - se eliminó el `<main>` anidado del sitio (landmarks duplicados);
  - se corrigió el contraste de notas y variaciones de precio.
  - Queda pendiente el azul original de “Save draft” (#157edc, 4.15:1), que es un control del CMS y no se tocó.
- **Diálogo de confirmación:** “Save your site as a draft?”, con la lista de páginas y el objetivo.
- **Sin cambios:** el escritorio, el navegador flotante, los controles nativos, el isotipo original, “Website Builder” como cabecera global y “Ask AI” como cabecera del chat.

## 5. Evaluación por perspectiva

**Alexander (CEO)**
- La demo ya cuenta una historia comercial: en cinco respuestas el agente ve un sitio que refleja su negocio y luego pide resultados (“más compradores internacionales”) en vez de editar bloques.
- Riesgo: sin fotografía real, la percepción de calidad queda por debajo de un sitio en producción. Es la principal dependencia para una demo con clientes.

**Francisco (CTO)**
- Todo cambio pasa por operaciones tipadas y validadas, con snapshot y undo. Es el mismo contrato que tendría un planner con LLM real.
- Las capacidades nuevas están aisladas y señaladas como propuestas. Ninguna exige infraestructura en el prototipo.
- Para producción hacen falta los filtros de Listings y una API de creación de páginas por receta.

**Head of UX/UI**
- El panel acoplado resuelve el principal problema de la auditoría (el popover tapaba el contenido).
- El chat sigue siendo conversación: los planes son texto con dos acciones, sin tarjetas ni formularios.
- Pendientes:
  - en tablet, el riel podría mostrar las sugerencias;
  - las opciones de las preguntas podrían anunciarse mejor por lector de pantalla.

**Agente inmobiliario**
- Las peticiones están en su idioma: open house, vendedores, desarrollo nuevo, destacar una propiedad.
- Valora que no se inventen reseñas ni barrios.
- Pediría ver sus propias fotos y listados MLS desde el principio.

## 6. Pruebas

| Suite | 1920×1080 | 1440×900 | 1366×768 | 768×1024 | 390×844 |
|---|---|---|---|---|---|
| `tests/flow.js` | 80/80 | 80/80 | 80/80 | 80/80 | 76/76 |
| `tests/flow.js` (movimiento reducido) | — | 80/80 | — | — | 76/76 |
| `tests/scenarios.js` (7 escenarios + reseña + landing + contexto) | 39/39 | 39/39 | 39/39 | 39/39 | 39/39 |

- **`tests/audit/audit-extra.js`:** 28/31. Los 3 fallos son errores CORS de axe-core inyectado bajo `file://`, ruido de la herramienta. Por HTTP bajo `/idx-ai-builder/` hay 0 errores de consola y 0 recursos fallidos.
- **Comparación antes/después:** `docs/comparison/before-after-<resolución>.png`.

Cómo ejecutar:

```
npm i -D playwright
node tests/flow.js 1920x1080 1440x900 1366x768 768x1024 390x844
node tests/scenarios.js 1920x1080 1440x900 1366x768 768x1024 390x844
```

`CHROME` define la ruta del navegador si no está en `/usr/bin/google-chrome`.
