# 15 — IDXBoost Website setup: asistente de configuración

**Your real estate website, ready in minutes.**

Nueva dirección (CTO): un sistema ligero de configuración. Una entrevista guiada por IA identifica la brokerage, el agente, el MLS y las propiedades, y configura el sitio sobre templates profesionales. No es un website builder, no es una IA que construye libremente y no tiene editor visual.

> La IA guía. El sistema configura. El agente confirma. El sitio queda listo.

El estado anterior (Prototype Lab con cuatro modelos) quedó guardado en la rama `checkpoint/prototype-lab-4-models`.

## Experiencia

- **Inicio** (`/`): dos tarjetas, sin selector intermedio.
  - **Launch your site:** recorrido directo en cinco pasos con formularios breves.
  - **Help me create my site:** abre directamente el asistente conversacional.
- **Etapas** (indicador de progreso en el encabezado): Brokerage → Agent profile → Listings → Website → Preview & launch.
  - Se puede volver a cualquier etapa completada sin reiniciar. Al reconfirmarla, se continúa en la primera pendiente.
  - En la conversación, cada respuesta del agente también lleva a su etapa.
- **Una sola interfaz:** los componentes de cada etapa son los mismos en la conversación y en el recorrido directo. Se puede cambiar de modo en cualquier momento ("Ask the assistant" / "Switch to step-by-step") sin perder datos.
- **Vista previa** siempre accesible:
  - a la derecha en desktop, y con el botón Preview en mobile;
  - se actualiza a medida que se confirman datos;
  - "Full preview" permite recorrer todas las páginas en desktop, tablet y mobile, con la navegación del sitio funcionando.

## Qué configura la entrevista

**Brokerage**
- Búsqueda en el directorio por nombre, con varios resultados cuando el nombre es ambiguo.
- Confirmación con logo, colores, dirección, teléfono y Office ID.
- Opción de usar o no el branding de la brokerage.
- Si no está en el directorio, carga manual (nombre, dirección, teléfono, web, colores y logo) con validación.

**Agent profile**
- Búsqueda por nombre completo. Un nombre no identifica a una persona: hay dos "Jane Rivera" en oficinas distintas y se marca la de la oficina elegida.
- Confirmación de MLS ID, título, teléfono, email (validados), foto de perfil y una bio opcional.
- Carga manual con MLS ID obligatorio si no aparece.

**Listings**
- *"Would you like to display your own listings, your brokerage's listings, or properties from a specific search?"*
  - **Propios:** por MLS ID del agente.
  - **De la brokerage:** por Office ID.
  - **Búsqueda:** ciudad, tipo, rango de precio y dormitorios.
- Muestra la cantidad y un adelanto de los resultados, más preferencias de visualización (grid, list o carousel, y orden).
- El chat entiende frases como "condos in Miami under 1.5M".
- Si no hay coincidencias lo dice y no inventa resultados.

**Website**
- Template recomendado según las propiedades y la brokerage, elegido entre los cuatro reales del CMS. Ningún layout es arbitrario.
- Branding de la brokerage: logo (versión clara automática en encabezados oscuros) y colores. La tipografía la define el template.
- Páginas: Home, About, Contact, Listings, Search y Sold. Neighborhoods, Blog y Home Valuation aparecen como "coming soon".
- Contenido inicial escrito desde el perfil, editable en dos campos (titular de Home y texto de About), con "Suggest another".

**Preview & launch**
- Checklist de las cinco etapas.
- Dirección web: dirección gratuita o dominio propio, con verificación DNS simulada (primer intento con error y registros a cargar, reintento correcto).
- HTTPS y hosting indicados como automáticos.
- Lanzamiento simulado, sitio publicado en `/view/?m=setup` y "Publish changes" cuando se modifica algo después de publicar.

## Proveedores simulados (`product/js/directory.js`)

- **Directorio de brokerages:** 4 oficinas ficticias, con dominios `.example`.
- **Directorio de agentes:** 5 agentes ficticios, incluidos homónimos.
- **Feed MLS:** solo las 8 propiedades de muestra del prototipo, siempre rotuladas "Sample".

En la interfaz se indica que las búsquedas son simuladas. No hay conexiones externas.

## Qué se reutilizó y qué se dejó fuera

**Reutilizado**
- Renderer y CSS del sitio, presets y templates del catálogo real, `compose()` y `makeSection()`.
- `L.buildSite`, `L.registerPreset`, `L.suggest`, `L.decorate`.
- Visor publicado, tokens visuales, botón de envío con degradado y "Thinking" animado.
- Menú mobile funcional del sitio.

**Fuera de esta experiencia**
- Editor visual por secciones y Ask AI por bloque.
- Selector de estilos ("Mix your own") y personalidad de marca como paso aparte.
- Wizard por pantallas independientes, Prototype Lab y comparación de modelos.

Las rutas anteriores (`/original/`, `/wizard/`, `/assisted/`, `/conversational/`) siguen en el repositorio como material, sin enlaces desde el producto.

La IA de configuración del agente no aparece en el sitio público: son experiencias distintas.

## QA

- **`tests/setup.js`** prueba los dos recorridos de punta a punta, en 1920×1080, 1440×900, 1366×768, 768×1024 y 390×844. Cubre:
  - brokerage ambigua, inexistente y manual;
  - agente homónimo y manual con MLS ID;
  - validaciones y subida de foto;
  - búsqueda de listings con y sin resultados;
  - template y páginas;
  - preview completo;
  - dominio con error y reintento;
  - lanzamiento, persistencia, Save & exit y vuelta a una etapa con cambios sin publicar;
  - sitio publicado navegable (también con el menú mobile);
  - cambio entre conversación y formularios;
  - desbordamiento horizontal y errores de consola.
- Resultados en `PROGRESS.md`.

## A validar

- Fuente real del directorio de brokerages y agentes, y qué campos de branding entrega (logo claro y oscuro, colores, tipografía).
- Reglas del feed MLS: qué filtros admite y cómo se muestran las propiedades de la brokerage frente a las del agente (compliance de atribución).
- Si "Launch your site" debe asumir datos de cPanel ya confirmados y saltar etapas.
- Compra de dominios y planes: no se muestran precios.
