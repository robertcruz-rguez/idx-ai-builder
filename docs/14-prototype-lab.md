# 14 — Website Creation Prototype Lab

Cuatro modelos activos, funcionales y comparables, publicados en GitHub Pages bajo `/idx-ai-builder/`. Todo es estático. La IA, cPanel, IDX/MLS, dominio, hosting, SSL y publicación son simulados: no se hace ninguna conexión externa.

| Modelo | URL | Concepto |
|---|---|---|
| Prototype Lab | `/` | Menú interno de evaluación, con el estado de cada modelo |
| 01 Original AI Website Builder | `/original/` | Creación y edición mediante IA |
| 02 Guided Wizard | `/wizard/` | Creación manual guiada, sin IA |
| 03 AI-Assisted Wizard | `/assisted/` | Wizard visual con asistencia contextual y paso a conversación |
| 04 Conversational Setup | `/conversational/` | Creación mediante conversación |
| Sitio publicado | `/view/?m=<modelo>` | Versión publicada (snapshot), navegable |

Cada modelo tiene:

- URL propia;
- estado independiente en `localStorage` (`idx-ai-builder:v1` el original, `idx-lab:<modelo>:v1` los nuevos);
- continuación de la sesión al recargar;
- reinicio completo y vuelta al Lab desde la pestaña lateral "LAB".

## 1. Base compartida (sin aplicaciones duplicadas)

- **`lab/js/catalog.js`:** catálogo real de `agent-site-cms/packages/catalog`.
  - **Site templates** (Bahía, Nocturno, Palma, Skyline), cada uno con su perfil (Individual agent, Luxury, Team, Pre-construction & condos) y su composición de Home.
  - **Paletas:** las 12 del catálogo.
  - **Font packs:** solo los 6 cuyas fuentes existen localmente.
  - **Button packs:** los 10 del catálogo.
  - **Estilos:** los 8 de la pantalla "Pick a style" de producto.
  - **Personalidad de marca:** los 5 tags de estilo del CMS (Luxury, Classic, Friendly, Modern, Minimal).
- **`lab/js/core.js`:**
  - estado y persistencia;
  - `buildSite()`: template + objetivo + páginas + ediciones + imágenes, reutilizando `compose()` y `makeSection()` del original;
  - estilo compuesto registrado como preset del renderer;
  - contenido simulado dependiente del contexto;
  - reglas de setup.
- **`lab/js/app.js`:**
  - pasos, preview y editor de contenido por formularios;
  - Help me write;
  - tareas de setup con flujos reales dentro del prototipo;
  - publicación y dashboard.
- **`lab/js/chat.js`:** un solo motor de conversación, usado por el panel "Continue in chat" del asistido y por el modelo conversacional.
- **Reutilizado del original sin cambios de diseño:**
  - renderer del sitio (`js/ui/site-render.js`), presets, recetas;
  - textos base (`copyFor`), campos editables por sección (`TEXT_FIELDS`);
  - íconos y fuentes locales.

Los tres modelos nuevos producen el mismo sitio a partir de las mismas decisiones. Solo cambia cómo se toman esas decisiones y qué asistencia recibe el usuario.

## 2. Qué se tomó de cada fuente

- **HTML de producto:**
  - "Choose a template" con filtros por perfil y preview de páginas con dispositivo;
  - "Pick a style", con 8 estilos y la opción "Mix your own";
  - "Check your details" desde cPanel, con redes y conexiones;
  - páginas "Coming soon";
  - "Getting started" como checklist accionable;
  - "Rewrite texts" con tono e instrucción;
  - en las propuestas de flujo: el paso de marca con color y logo, y el chat guiado que "entiende" una frase.
- **Correcciones a esa referencia:**
  - **Templates:** no se reproducen literalmente. Son sitios completos renderizados con composición distinta (editorial, gallery, classic, studio), no variaciones de color.
  - **Checklist de setup:** no permite marcar tareas sin hacerlas. Cada tarea abre su flujo y su estado responde a acciones reales.
  - **Personalidad de marca:** se separa de template y estilo, y gobierna voz, tipografía y dirección fotográfica.
  - **Páginas:** las que no existen se muestran deshabilitadas.
- **Squarespace:** template primero con preview completo, cambio de template sin perder el contenido, personalización de marca separada del template, edición de contenido sobre el sitio real y un checklist de lanzamiento antes de publicar.
- **Prototipo previo:** motor y renderer, recetas por objetivo, estilo de chat (botón degradado al escribir, "Thinking" animado), no inventar datos y omitir lo que falta.

## 3. Onboarding revisado

Se diferencian tipo de negocio, especialidad, audiencia, objetivo, personalidad, páginas y funcionalidades:

- **Cómo trabajás** (Individual agent / Team): recomienda Palma para equipos, cambia la voz ("we") y el eyebrow.
- **Mercado:** precargado desde cPanel. Cambia textos y SEO. Solo hay barrios si el mercado es conocido.
- **Especialidades** (Luxury homes, Waterfront, Condos, New developments): recomiendan template e imagen del hero y filtran las propiedades destacadas. New developments influye en el texto, pero **no activa un componente o página de desarrollos** porque no está integrado.
- **Clientes** (Buyers, Sellers, International buyers, Investors, First-time buyers, Families): definen voz, FAQ internacional, página Sold Properties sugerida y objetivo sugerido.
- **Objetivo** (Get buyer leads, Win listings, Build my brand): ordena la Home de cada template.
- **Personalidad de marca:** voz, fuentes, paleta y dirección fotográfica.

En el **Guided Wizard** no hay preguntas de perfil. El template define la composición y el objetivo por defecto.

En el **original**:

- "Team" pasa a ser una elección de forma de trabajo, ya no una especialidad;
- Waterfront es una especialidad propia;
- New developments ya no agrega una sección no integrada.

## 4. Funcionalidades por modelo

**01 Original:**

- mantiene onboarding, generación, editor visual, Ask AI con escenarios de negocio, deshacer/rehacer e identidad;
- nuevo: Website setup con Domain (verificación DNS simulada, con error recuperable y reintento) y Publish (checklist previo, publicación, estado "Published" o "Publish changes" y sitio publicado navegable).

**02 Guided Wizard:**

1. Template: filtros, preview con páginas y dispositivo, comparación lado a lado.
2. Brand: 8 estilos, Mix your own, logo y color de marca con control de contraste.
3. Pages: obligatorias, opcionales, IDX, Coming soon, menú resultante.
4. Your details: validados.
5. Content: formularios por página y sección, con imágenes; clic en el preview lleva al campo.
6. Set up & publish.
7. Dashboard.

**03 AI-Assisted Wizard:**

- el mismo wizard, más:
  - perfil del negocio;
  - recomendaciones explicadas en cada paso;
  - contenido redactado al llegar a Content;
  - **Help me write** por sección: contexto, 3 alternativas, pedido de información faltante, instrucción libre, preview, aceptar o descartar;
  - imágenes sugeridas;
  - guía de setup que abre la siguiente tarea y explica errores;
- **Continue in chat:** conserva todo, no repite preguntas, y al volver se continúa en el mismo punto.

**04 Conversational Setup:**

- la conversación es el recorrido: texto libre que se interpreta, con opciones como ayuda;
- tarjetas de template con preview;
- personalidad y estilos visuales dentro del chat;
- páginas y datos como componentes;
- contenido redactado con "Try other texts" y editor de contenido superpuesto;
- setup tarea por tarea dentro del chat y publicación;
- cada respuesta del usuario se puede tocar para editarla, y luego se vuelve al primer paso pendiente.

**Setup (02 a 04):** Business information, Domain (dominio propio, nombre nuevo o dirección gratuita), Hosting y SSL, IDX/MLS, SEO y Analytics opcional. Estados: pendiente, en progreso, completado, error, reintento y opcional.

- Obligatorios: Business information, SSL, SEO e IDX si hay páginas IDX.
- El dominio es opcional.
- No se inventan precios: la compra de un dominio nuevo se indica como parte del billing de IDXBoost, fuera del prototipo.

**Publicación y dashboard:**

- la publicación guarda un snapshot y crea un estado publicado persistente;
- `view/` muestra solo la versión publicada;
- los cambios posteriores quedan como borrador ("unpublished changes") hasta "Publish changes";
- dashboard: Overview, Content, Pages y Settings.

## 5. Imágenes

No hay fotografía inmobiliaria autorizada en los recursos disponibles:

- el repo del CMS solo trae `icon.png`;
- el catálogo usa `catalog-asset://` en un bucket sin acceso;
- los HTML de producto no traen imágenes;
- el HAR no incluye los cuerpos de las imágenes.

Por eso:

- se usa una biblioteca ilustrada curada, separada en Hero/fondos, Viviendas y edificios, Comunidades y Conceptual, siempre marcada como "Sample · not a listing";
- se permite **subir fotos propias** (redimensionadas en el navegador), logo y foto del agente;
- "Suggested" (modelos con IA) simula la generación eligiendo de la biblioteca según personalidad y mercado.

Requisitos para la generación real:

- **Proporciones:** hero 16:9 y 21:9, tarjetas 4:3, retrato 4:5, logo libre con transparencia.
- **Resolución:** al menos 2400 px de lado mayor para hero y 1200 px para tarjetas; WebP/AVIF con fallback JPEG.
- **Coherencia:** paleta y luz según la personalidad (Luxury: atardecer; Friendly: luz de día), sin texto incrustado ni marcas de agua.
- **Derechos:** licencia comercial para el agente y su broker, con registro de origen y prompt.
- **Restricciones:**
  - nunca presentar imágenes generadas como listings ni como lugares verificados;
  - las fotos de propiedades solo vienen de MLS o del agente;
  - nada de personas reales identificables.
- **Modelos:** uno de texto que produzca operaciones y textos estructurados (el mismo contrato que el `MockProvider`) y uno de imagen solo para fondos e imágenes conceptuales.

## 6. Evaluación comparativa

| Criterio | 01 Original | 02 Wizard | 03 Asistido | 04 Conversacional |
|---|---|---|---|---|
| Facilidad de creación | Alta: 5 respuestas generan todo | Media: el usuario decide cada paso | Alta: decide aceptando recomendaciones | Alta si escribe bien; más lenta para revisar |
| Calidad del sitio | Buena, depende de la receta | Buena: template completo | Buena + textos adaptados | Igual al asistido |
| Personalización de marca | Estilo y voz unidos | Estilos, mezcla, logo, color | Más personalidad recomendada | Igual, dentro del chat |
| Cantidad de decisiones | Pocas al inicio, muchas en el editor | ~6 pasos con valores por defecto | ~7 pasos, varios con sugerencia | ~8 turnos |
| Carga cognitiva | Alta en el editor visual | Baja y predecible | Baja; la IA explica | Media: mucho texto en pantalla |
| Utilidad real de la IA | Generar y cambiar por objetivos | — | Recomendar, redactar, guiar el setup | Conducir todo el proceso |
| Control del usuario | Alto, pero con más riesgo | Total | Total: acepta o descarta | Alto, con edición de respuestas |
| Claridad de la configuración | Setup en una página | Tareas con estado | Tareas + guía de la siguiente acción | Tarea por tarea en el chat |
| Facilidad de publicación | 3 clics tras completar SEO | Checklist bloqueante claro | Igual + guía | Igual dentro del chat |
| Alineación con el feedback | Parcial: IA como editora | Alta: CMS liviano | **La más alta**: IA guía | Alta en su modalidad |
| Potencial comercial | Demo llamativa | Base sólida y vendible | Diferencial sin vender "IA" | Entrada alternativa atractiva |

Lectura por perspectiva (marcos de evaluación, no opiniones atribuidas a nadie):

- **CEO / Chief Creative:** el valor diferencial está en templates completos y marca con personalidad. El asistido mantiene esa calidad y agrega guía sin convertir la IA en el producto.
- **CTO (producto):** la IA aporta más como guía (recomendaciones explicadas, borradores aceptables, siguiente tarea) que como editora. Los tres modelos nuevos reutilizan una sola base y el catálogo real.
- **UX/UI:**
  - el wizard es el más predecible;
  - el asistido reduce decisiones sin ocultar el control;
  - el chat funciona, pero el historial crece y obliga a desplazarse;
  - en todos, el editor de contenido conecta cada campo con su lugar en el preview.
- **Agente no técnico:** puede terminar y publicar en los tres sin ayuda. El asistido le ahorra el texto en blanco (redacción y SEO sugerido) y le explica el error de dominio.
- **QA:** ver sección 7.

**Recomendación de producto:** adoptar el **AI-Assisted Wizard** como recorrido principal, con el **Guided Wizard** como la misma experiencia sin IA (para brokers o agentes que no la quieran) y el **Conversational Setup** como entrada alternativa sobre el mismo estado, no como producto aparte.

Del original conviene conservar:

- la generación inicial a partir de pocas respuestas;
- los pedidos por objetivo de negocio (llevados a recomendaciones y "Help me write", no a un editor permanente);
- el estilo de interacción del chat.

## 7. QA

Pruebas automatizadas con Playwright:

- **`tests/lab.js`:** recorrido completo de cada modelo nuevo: validaciones, cambio wizard–chat, error y reintento de dominio, publicación, persistencia, cambios sin publicar, sitio publicado navegable (incluido el menú mobile), desbordamiento horizontal y consola.
- **`tests/flow.js`** y **`tests/scenarios.js`:** el original, incluida la publicación.

Resoluciones: 1920×1080, 1440×900, 1366×768, 768×1024 y 390×844. Además, se verificó sin superposiciones ni desplazamiento horizontal entre 800 y 1320 px.

Resultados de la última ejecución en `PROGRESS.md`.

## 8. Simulado y pendiente de validación

- **Simulado:** IA (reglas locales deterministas), datos de cPanel, IDX/MLS, verificación DNS, disponibilidad de dominios, SSL, hosting, publicación y analítica.
- **A validar con producto:**
  - catálogo de páginas (Neighborhoods, Blog y Home Valuation figuran como Coming soon);
  - si Investors y First-time buyers son audiencias o especialidades;
  - qué font packs y fuentes se incluyen;
  - compra de dominios y planes (no se muestran precios);
  - si la personalidad de marca debe estar también en el wizard manual.
