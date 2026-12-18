# Decisiones UX — IDXBoost · Build it with AI (prototipo fase 3)

**Principio:** más capacidades en el sitio generado y menos complejidad para el agente.

## Flujo
- **Tres pasos visibles: Get started → Personalize → Review.** Preparing es una transición dentro de Personalize: el paso 2 aparece completo, pero el 3 todavía no está activo. La confirmación final ocurre en Review, en un diálogo, y no suma un paso.
- **Get started** conserva la pantalla de producción (`create-site-wizard.tsx`): el saludo, "Let's create your website", las dos tarjetas con su copy y el aviso "Continue where you left off" cuando hay un borrador. Solo cambia el texto de la tarjeta AI: "Answer a few quick questions. AI builds your site, then you refine it by chatting." El glifo ✦ usa el gradiente corporativo. Template conserva el flujo actual y queda fuera del alcance de este prototipo.

## Personalize (guiado, sin chat)
- **La IA conversacional no aparece durante la construcción.** El chat es una extensión que llega después, en Review. Ofrecer a la vez opciones, selección múltiple, Continue y chat generaba carga cognitiva.
- **Una pregunta a la vez.** Cada elección avanza con un clic: no hay botón Continue ni espera artificial (transición de entrada de 220 ms). Son seis preguntas, y elegir el estilo inicia la construcción:
  1. Mercado: la ciudad de cPanel, Miami u "Other area…" con un input en línea; Enter confirma.
  2. Foco principal.
  3. Clientes.
  4. Objetivo (receta).
  5. Tono.
  6. Estilo.
- **Biografía.** Se quitó la pregunta "Anything clients should know about you?": pedía biografía en lugar de una instrucción de construcción. La presentación inicial usa cPanel y las respuestas, sin inventar datos profesionales. La biografía se personaliza desde Ask AI ("Rewrite my bio: …").
- **Tarjetas de objetivo.** Muestran el orden real de la home que arma cada receta.
- **Opciones de negocio traducidas a los valores reales del esquema:**
  - Foco:
    - Luxury real estate → luxury + waterfront
    - Residential homes → first-time-buyers
    - Condos & investment → condos + investors
    - New developments → pre-construction
    - Real estate team → team
  - Clientes:
    - Buyers → buyers
    - Sellers → sellers
    - Both → buyers + sellers
    - International clients → international + buyers
- **Las sugerencias usan las reglas reales:** `defaultGoal`, `defaultTone` y `scoreLook`. Nada se preselecciona.
- **Chips editables.** Al tocar un chip se vuelve a esa pregunta y, al responder, se salta a la primera sin responder. History es un panel opcional.
- **Teclado.** Cada grupo de opciones es un `radiogroup` con navegación por flechas y una sola parada de tabulación.
- **Sin scroll general en escritorio** (1920, 1440, 1366). En mobile, scroll natural.

## Preparing
- Pantalla independiente con el título, las cinco fases reales de `step-generate.tsx` y checks circulares azules progresivos. No hay barra de progreso, para no repetir la misma información.
- Etiqueta "Simulated timing". Pasa sola a Review.

## Review
- **El sitio es el protagonista.**
  - El asistente ocupa `clamp(300px, 27vw, 420px)`, que da entre 24% y 28% según la prueba. La vista previa ocupa el resto.
  - El asistente se colapsa a un riel de 60 px.
  - La vista previa tiene scroll propio; el documento no hace scroll.
- **Páginas.** Hay pestañas para Home, About y Contact, más las páginas de sistema Search, Exclusive Listings y Sold Properties. Si la sección de listings está seleccionada, un clic en una propiedad abre Property Detail.
- **Responsive.** Desktop, tablet (768 px) y mobile (390 px). La vista previa usa *container queries* sobre el marco, así el sitio responde al ancho elegido sin iframe.
- **Edición contextual, sin inspector permanente.** Al seleccionar una sección aparecen una etiqueta y una barra oscura arriba a la derecha. Cada herramienta abre un panel temporal que se cierra con Escape o con la ×:

  | Sección | Herramientas |
  |---|---|
  | Hero | Edit, Image, Refine with AI, Design |
  | Listings | source, layout, columnas, cantidad, conteo (esquema real) |
  | Navigation | visibilidad, etiqueta y orden |
  | Agent profile | foto, datos y contacto (origen cPanel) |
  | Mortgage | valores iniciales |

  Además, todas las secciones movibles tienen subir, bajar y ocultar.
- **Undo / Redo** en la barra superior, con Ctrl+Z y Ctrl+Shift+Z, y como acción "Undo" en cada mensaje del asistente.
- **Website setup** es una vista propia: General, Agent info, SEO e Integraciones.
- **Confirmación final.** El diálogo "Create your site as a draft?" resume las páginas, el layout, el estilo y la dirección del sitio. Aclara que no se publica nada. El resultado se simula.

## Ask AI (la IA como extensión del Review)
- **El panel se llama "Ask AI".** La palabra IA ya tiene una relación cognitiva clara: no hace falta explicar qué es un "assistant".
- **Primer mensaje:** "Here's your first version". Explica qué se construyó, que la presentación sale de cPanel y cómo seguir construyendo. Review funciona como workspace de construcción continua, no como pantalla de aprobación.
- **Instrucciones sobre las operaciones reales:**
  - Mover secciones por nombre ("Move the property search above the agent introduction").
  - Agregar o volver a mostrar secciones del catálogo en la página indicada.
  - Reescribir la bio con el texto del agente, sin teléfonos, emails ni URLs.
  - Si piden algo no disponible, como crear páginas, la respuesta lo dice sin modificar el sitio.
- **Sugerencias.** Se calculan según el estado de la home y siempre ejecutan una operación real.
- **Feedback al terminar.** Toda operación aplicada marca su sección con un borde de 1 px del gradiente que se desvanece.
- **El composer funciona desde el primer momento.** "Refine with AI", en la barra de una sección, también pasa por el mismo chat: hay una sola vía para la IA.
- **Se retiró la forma orgánica WebGL.** El encabezado lleva un punto con el gradiente corporativo, que late mientras la IA procesa. Los estados se comunican con Lightning Flow, no con una mascota.

## Lightning Flow
- **Thinking:** una línea de 1 px, con un tramo de gradiente más largo que en la versión anterior para que se perciba, con el gradiente #EF3D4E → #AE2865 recorre el borde del composer (`conic-gradient` animado con `@property`). No usa glow.
- **Refining:**
  - La energía pasa a la sección que se modifica: solo esa sección tiene el borde en movimiento y su texto se atenúa.
  - Cuando llega el cambio, el texto nuevo aparece con una revelación horizontal corta.
  - El cambio se puede deshacer.
- La animación solo comunica estados de trabajo. Fuera de ellos no hay movimiento decorativo.

## Identidad
- Tokens copiados de `apps/dashboard/app/globals.css`, confirmados en el repo de producción:
  - `--idx-blue` #157edc.
  - `--idx-ink` #2b3547.
  - `--idx-gradient` #ef3d4e → #ae2865.
  - Radios de 4 y 6 px.
  - Botón primario en tinta (ink), como en el dashboard.
- **Tipografía:** Montserrat para títulos y Open Sans para texto (`layout.tsx`), servidas en local.
- **Logo:** `components/brand/idxboost-logo.svg`, idéntico al del HAR de idxboost.com.
- **Iconos:** trazo de lucide, la librería que usa el dashboard.
- **Sin verde:** checks y confirmaciones en azul. El `--success` verde del dashboard no se usa.
- **Estilos del dashboard y del sitio, separados.** `app.css` es el dashboard. `site.css` es el sitio generado y solo lee variables del Style Preset real: paleta, Color Schemes, fuentes, radios y relleno de botones, y espaciado.
