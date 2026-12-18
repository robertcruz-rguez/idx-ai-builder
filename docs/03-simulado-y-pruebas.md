# Qué está simulado y resultados de prueba

## Simulado
- **Generación y redacción:**
  - `MockProvider` es determinista y no usa red.
  - Los textos salen de plantillas por tono y objetivo.
  - "Shorter" acorta frases.
  - Los cambios de tono reescriben con la plantilla del tono pedido.
- **Tiempos de Preparing.** El pipeline real es BullMQ, con `composing` y `writing` por página.
- **Imágenes "Generate variations".** Son variantes nocturnas de las escenas de muestra y no se generan con IA.
- **"Create draft site".** No crea ni publica nada.
- **Propiedades, mapa y Property Detail.** Son datos de muestra del repositorio y no son datos MLS.
- **Bio desde Ask AI.** Usa el texto del agente tal como lo escribe, sin datos de contacto. En producción iría como `instruction` a la reescritura real.
- **Interpretación del chat Ask AI:**
  - Un analizador de intenciones (`parseIntent`) reconoce: estilo, reescritura y tono, listings (cantidad, layout, columnas, recent sales), agregar Mortgage Calculator, ocultar secciones, cambiar el titular, renombrar enlaces del menú, scheme y alineación, imagen, undo y redo.
  - Fuera de eso, responde con sugerencias guiadas.
- **Persistencia.** Usa `localStorage` del navegador y retoma con "Continue where you left off". No es el `site_drafts` real.
- **Perfil.** Usa la muestra de cPanel (Jane Rivera). No hay lectura real de cPanel.

## Lo que no se usó porque no se entregó
Los prototipos V4, V5, V5.1 y V5.2 y las referencias de Lightning Flow no venían en esta sesión. Lightning Flow está implementado a partir de la descripción del brief. Esta versión aplica el ajuste acordado: onboarding guiado sin chat, Ask AI solo en Review, sin forma orgánica WebGL y sin barra en Preparing.

## Validación (Playwright + Google Chrome, `tests/flow.js`)

| Viewport | Resultado |
|---|---|
| 1920×1080 | 63/63 |
| 1440×900 | 63/63 |
| 1366×768 | 63/63 |
| 390×844 (mobile) | 59/59 (no aplican los checks de dispositivo, colapso ni Setup, que en mobile no están) |
| 1440×900 con `prefers-reduced-motion` | 63/63 |

### Qué cubren las pruebas
- **Inicio y Personalize:**
  - Personalize no tiene composer de chat. Ninguna de las preguntas 1 a 6 tiene Continue y cada clic muestra la siguiente pregunta en 2 a 12 ms (medido en la página).
  - "Other area…" acepta texto y avanza con Enter. Editar un chip lleva a la primera pregunta sin responder.
  - Las opciones de negocio se guardan como valores válidos del esquema y las recomendaciones salen de las reglas reales.
  - No hay scroll general en escritorio.
- **Preparing:** es una pantalla independiente, sin barra de progreso; sus checks son azules y pasa sola a Review.
- **Review:**
  - El panel se llama "Ask AI" y ocupa entre 24 % y 28 % del ancho; el documento no hace scroll.
  - "Refine with AI" deja el mensaje en el chat.
  - La composición coincide con la receta y las propiedades están rotuladas.
  - Funcionan la edición contextual, el refinamiento por chat (solo se ilumina la sección afectada, con Lightning Flow en el composer), y deshacer y rehacer.
  - Listings valida el esquema y rechaza 40 propiedades. El estilo cambia por chat. La navegación permite renombrar y reordenar.
  - Funcionan las páginas, la vista previa responsive, el colapso del asistente, Setup (abrir y cerrar) y la confirmación.
- **Calidad general:** ningún control sin nombre accesible, sin overflow horizontal y sin errores de consola.

- **Vibe coding.** Las pruebas cubren mover la búsqueda sobre la intro (con Undo), reescribir la bio sin datos de contacto, ocultar y volver a mostrar testimonios, agregar Recent Sales a la home y la respuesta honesta a "Create a page…" sin cambios en el sitio.

### Evidencia
- Capturas: `evidence/<viewport>-NN-*.png`.
- Detalle de cada check: `tests/results.json` y `tests/results-reduced.json`.

### No validado
- Lector de pantalla real (solo nombres accesibles y regiones `aria-live`).
- Safari y Firefox.
- Rendimiento en equipos lentos.

Para correr las pruebas: `NODE_PATH=<playwright> node tests/flow.js [1440x900 ...]`.
