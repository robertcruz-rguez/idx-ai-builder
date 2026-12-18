# Evaluación estratégica — IDXBoost AI Builder

Fecha: 2026-12-17. Base: el prototipo de este repositorio y `agent-site-cms-dev` (producción).
Todo lo que sigue es análisis experto con evidencia del código. **Ninguna conclusión de UX está validada con agentes reales**: cada punto marcado como hipótesis necesita prueba con usuarios.

---

## 1. Diagnóstico ejecutivo

1. **Hoy el producto es un constructor guiado con un asistente que ejecuta operaciones.** Todavía no es vibe coding:
   - El chat entiende unas 25 instrucciones fijas.
   - No puede crear páginas.
   - No razona sobre intención ambigua.
   - La arquitectura correcta para llegar ahí ya existe: operaciones tipadas y validadas sobre el JSON del sitio, con historial. Lo que falta es vocabulario (operaciones y componentes) y un intérprete real (LLM con *tool calling* sobre esas operaciones).
2. **El mayor problema comercial no está en la interfaz, está en el catálogo.** `docs/pending/cr-02-ai-recipes.md` §4 (2026-12-08) dice que `listings`, `property-search` y `home-valuation` no tienen secciones publicadas. La receta "Get buyer leads", la promesa central de una empresa IDX, hoy genera una home sin listings y sin buscador. Ninguna mejora de UX compensa eso.
3. **El diferencial más fuerte ya está construido y el builder no lo muestra.** `packages/cms-elements/src/idx/assistant` y `agentTools.ts` (IX-16) implementan un AI Assistant para los visitantes del sitio: búsqueda por voz y texto sobre el MLS con herramientas de contexto. `platform.tsx` lo monta cuando el sitio tiene búsqueda. Ningún constructor generalista tiene eso.
4. **El modelo de costo limita el vibe coding.** La API real de rewrite trabaja a nivel de página o de sitio y tiene un cupo de 15 por tenant por día (`docs/dev/1210-api-generaciones-ai.md`). El vibe coding implica muchas instrucciones chicas a nivel de sección. Antes de prometerlo hay que decidir la granularidad y el costo por instrucción.
5. **Recomendación:** no invertir en más superficie de chat hasta resolver, en este orden:
   1. Publicar las secciones IDX.
   2. Listings con filtros (zona, tipo, precio).
   3. Operaciones de página.
   4. Reescritura por sección.
   Ese es el camino corto hacia un producto diferenciado.

---

## 2. Auditoría UX (sobre la implementación actual)

| # | Hallazgo | Evidencia | Juicio |
|---|---|---|---|
| U1 | La pregunta "Anything clients should know about you?" cortaba el ritmo del wizard y pedía biografía, no una instrucción de construcción | `QS` de la versión anterior: textarea, Skip y Build | **Eliminada.** La biografía pasa a Ask AI ("Rewrite my bio: …") |
| U2 | Las tarjetas de objetivo mostraban barras abstractas: no decían qué cambia en el sitio | Versión anterior de `showQ` (barras `gcard__mini`) | **Corregido:** cada tarjeta muestra el orden real de su home según la receta |
| U3 | Una sección oculta solo se recuperaba con Undo | `setHidden` sin camino inverso en la UI | **Corregido:** "Show the testimonials" y "Add …" la vuelven a mostrar |
| U4 | Las sugerencias del chat eran genéricas y no enseñaban qué se puede pedir | Versión anterior de `suggestions()` | **Corregido:** sugerencias que ejecutan operaciones reales según el estado de la home (reordenar si la búsqueda está debajo de la intro, agregar listings si faltan, bio) |
| U5 | Los cambios estructurales (agregar, mover, mostrar) no tenían feedback localizado | `S.changed` solo animaba campos de texto | **Corregido:** borde de 1 px con el gradiente que se desvanece en la sección afectada, solo después de una operación real |
| U6 | Review comunica "sitio terminado" ("Your site is ready") cuando el modelo es construcción continua | Mensaje inicial | **Corregido:** "Here's your first version…" e invitación a seguir construyendo |
| U7 | La pregunta de *focus* no cambia la estructura del sitio: solo el copy y el orden de estilos sugeridos | `compose()` usa focus en `stats` y en el copy; `recommendLooks` | **Hipótesis:** es la pregunta de menor valor. Antes de quitarla, medir si los agentes la perciben como útil o si conviene derivarla de sus propios listings (rango de precios y tipo) |
| U8 | En mobile, la barra contextual y sus paneles tapan buena parte de la vista previa | Captura `390x844-12-review-listings.png` | **P2.** En mobile, conviene limitar la edición a Ask AI y dejar la edición fina para desktop. Hipótesis |
| U9 | "Stats" muestra valores cualitativos (mercado, especialidad) porque el agente no dio cifras | `makeSection('stats')` | **P1.** Es contenido débil. Ocultarlo por defecto o llenarlo con ventas cerradas reales vía IDX (la fuente `sold` existe) |
| U10 | Testimonios de muestra | `makeSection('testimonials')`, `sample: true` | **P0 para producción:** nunca publicar reseñas de ejemplo. Omitir hasta que el agente cargue las suyas (en producción ya existe `testimonial_fallback` en el plan) |
| U11 | Hay dos caminos de edición (barra contextual y chat) | `editor.js`, `app.js` | **Correcto.** El chat sirve para intención y la barra para precisión. No unificar |
| U12 | La identidad de la IA está en su comportamiento: Lightning Flow, la sección afectada y el feedback al terminar | `app.css`, `.is-refining`, `.is-updated` | **Correcto.** Sin mascota y sin gradientes fuera de los estados de trabajo |
| U13 | La vista previa usa ilustraciones de muestra en lugar de los listings del agente | `sampleFixtures.ts`: "el dashboard no tiene proxy de IDX" | **P1 de negocio.** El momento de mayor impacto es ver *mis* propiedades en *mi* sitio, y hoy no puede ocurrir en el dashboard |

**Qué sobra:** nada grave después de esta iteración. **Qué falta:** U10, U13, operaciones de página y una forma visible de enterarse de lo que la IA no puede hacer, además de la respuesta honesta que ya da.

---

## 3. Perspectiva del negocio inmobiliario

Capacidades verificadas en el código:

| Necesidad del agente | Capacidad real | Estado |
|---|---|---|
| Mostrar sus listings | `Listings` (source exclusive/sold, layouts) | En código. **Sin secciones publicadas** para recetas |
| Búsqueda de propiedades | `QuickSearch`, `MapSearch`, página `search` | En código. `property-search-band` está en draft |
| Captar propietarios | Rol `home-valuation`, widget `Form` | `home-valuation` está en draft |
| Ventas recientes como prueba social | Listings `source: 'sold'`, rol `recent-sales` (IX-23) | En código |
| Calculadora | `MortgageCalculator` | En código |
| Comunidades y desarrollos | Rol `neighborhoods`; página "Neighborhoods" marcada **Coming soon** en `step-your-site.tsx` | Parcial: Listings no filtra por zona |
| Asistente para visitantes | IX-16 `AiAssistant`, `agentTools`, `voiceIntent` | En código, montado con la búsqueda |
| Marca personal | About, perfil de cPanel, Style Presets | En código |
| Leads hacia el CRM | El HAR muestra eventos a `crm.idxboost.app` desde el sitio de marketing | Existe un CRM. No verifiqué su integración con los sitios generados |

**Conclusión:** la diferenciación frente a Wix, Lovable o Hostinger no está en el chat. Está en cuatro cosas:
1. Sitios que nacen con búsqueda y listings reales del MLS.
2. Páginas de comunidad con inventario filtrado.
3. Un asistente para compradores que conoce el inventario.
4. Leads que llegan al CRM.

Hoy los puntos 1 y 2 están bloqueados por el catálogo y por la falta de filtros en Listings.

---

## 4. Perspectiva de CEO

- **¿Producto diferenciado o demo de IA?** Hoy, una demo bien hecha de un buen flujo. Pasa a ser producto diferenciado cuando la primera versión del sitio trae inventario real, búsqueda y captación de leads sin intervención manual.
- **¿Por qué elegirían IDXBoost?** Porque el sitio vende propiedades desde el día uno. "Tu sitio con IA en un minuto" ya es commodity.
- **¿Reduce el tiempo hasta tener un sitio funcional?** El onboarding toma 6 clics (hipótesis: menos de un minuto). Pero si falta inventario, el sitio no es funcional para el negocio.
- **¿Reduce la personalización manual?** Solo si Ask AI cubre los pedidos frecuentes de soporte: reordenar, agregar secciones, páginas de comunidad, bio. Primero hay que medir qué piden hoy los clientes al equipo de servicios (dato que no tengo).
- **Aprobaría:**
  - Publicar las secciones IDX.
  - Filtros en Listings.
  - Operaciones de página con recetas de página.
  - Ask AI con tool calling sobre las operaciones existentes.
  - Reescritura por sección, con un costo controlado.
- **Rechazaría:**
  - Generación de código, CSS o layout libre.
  - Imágenes generadas de propiedades: riesgo de representación engañosa en un rubro regulado.
  - Testimonios o cifras inventadas.
  - Mascotas y animación decorativa.
- **Priorizaría antes de producción:**
  - Cero contenido de muestra publicable (U10).
  - Listings y búsqueda publicados.
  - Cupo y costo por instrucción definidos.

---

## 5. Distancia con la visión de vibe coding

| Instrucción | Prototipo | Producción | Qué falta |
|---|---|---|---|
| Create a page for luxury condos in Brickell | Respuesta honesta: no disponible | `createPage` existe (`apps/dashboard/lib/pages.ts`) | Operación `addPage` + receta de página "community" + **filtros de zona y tipo en Listings** (no existen) |
| Add my exclusive listings to the homepage | **Implementado** (`addSection`) | El componente existe, la sección no está publicada | Publicar `listings-grid` / `listings-carousel` |
| Create a landing page for international buyers | No disponible | `createPage` + recetas | `addPage` + receta de página por audiencia. Viable con la arquitectura actual |
| Make this section more elegant | **Simulado:** el mock reescribe con el tono luxury | El rewrite real es por página | Endpoint de reescritura **por sección** y decisión de cupo |
| Move the property search above the agent introduction | **Implementado** (`moveSection` por roles) | El editor ya reordena | Solo traducir la intención a la operación |
| Add a mortgage calculator | **Implementado** | Componente y rol existentes | Publicar la sección de catálogo para el rol `mortgage` (no lo verifiqué en el seed) |
| Rewrite my biography using this information | **Implementado:** usa el texto del agente sin datos de contacto (no hay LLM) | La API filtra teléfonos, emails y URLs | Pasar el texto como `instruction` a la reescritura real del About |

**Clasificación:**
- **Implementadas en el prototipo:** estilo, tono, acortar, titular, listings (layout, cantidad, columnas, fuente), agregar, mostrar u ocultar secciones del catálogo, reordenar por roles, bio, navegación, scheme y alineación, imagen de muestra, undo y redo.
- **Simuladas:** toda redacción (MockProvider), los tiempos de generación, las variaciones de imagen y la creación del borrador.
- **Posibles con la arquitectura actual:** `addPage` con recetas de página, tool calling sobre las operaciones existentes, reescritura por sección y un plan previo con confirmación para cambios grandes.
- **Requieren componentes u operaciones nuevas:** filtros de Listings por zona, tipo y precio; páginas de comunidad; testimonios importados de fuentes reales.
- **No recomendadas:** código o CSS arbitrario, layout libre por chat, imágenes de propiedades generadas por IA, contenido inventado.

**Review como workspace de construcción continua: sí.** El cambio conceptual ya está en el copy y en las sugerencias. El cambio estructural pendiente es que las instrucciones grandes ("crea una página…") muestren antes un **plan** (qué páginas y secciones va a crear), lo apliquen como un solo paso deshacible y lo marquen en la vista previa.

---

## 6. Matriz de mejoras

| ID | Problema | Evidencia | Solución | Impacto | Complejidad | Riesgo | Prioridad | Estado |
|---|---|---|---|---|---|---|---|---|
| M1 | La home de "Get buyer leads" sale sin listings ni búsqueda | cr-02-ai-recipes §4 | Publicar `listings-*` y `property-search-band` | Muy alto: es la promesa central | Media (catálogo) | Bajo | **P0** | Pendiente (producción) |
| M2 | Testimonios de muestra publicables | `testimonial_fallback`, prototipo | Omitir sin datos reales y bloquear la publicación con contenido "sample" | Alto: confianza y riesgo legal | Baja | Bajo | **P0** | Pendiente (producción) |
| M3 | La pregunta biográfica en el wizard | Versión anterior | Eliminada; bio en Ask AI | Medio | Baja | Bajo | P0 | **Hecho** |
| M4 | El chat no enseña qué puede hacer | `suggestions()` | Sugerencias accionables según el estado | Alto: descubrimiento | Baja | Bajo | P1 | **Hecho** |
| M5 | No se podía reordenar ni recuperar secciones por lenguaje natural | `parseIntent` | Intenciones move, show y add por roles | Alto | Baja | Bajo | P1 | **Hecho** |
| M6 | Sin feedback localizado en los cambios estructurales | `S.changed` | Borde de gradiente que se desvanece | Medio | Baja | Bajo | P1 | **Hecho** |
| M7 | Las tarjetas de objetivo no muestran el resultado | Barras abstractas | Orden real de la home | Medio | Baja | Bajo | P1 | **Hecho** |
| M8 | Interpretación por reglas fijas | `parseIntent` | LLM con tool calling sobre `OPS` (mismos esquemas) en el worker | Muy alto: vibe coding real | Alta | Medio (costo, errores) | **P1** | Propuesta |
| M9 | No se pueden crear páginas | Intent `page` | `addPage` + recetas de página | Alto | Media | Medio | P1 | Propuesta |
| M10 | Listings sin filtros | `listings.types.ts` | Filtros de zona, tipo y precio en el contenido | Muy alto: comunidades | Media-alta (IDX) | Medio | **P1** | Propuesta |
| M11 | El rewrite real es por página y con cupo de 15/día | API 1210 | Endpoint por sección + cupo por instrucción | Alto | Media | Medio (costo) | P1 | Propuesta |
| M12 | La vista previa no muestra los listings reales del agente | `sampleFixtures.ts` | Proxy IDX de solo lectura para la vista previa | Alto: el momento "es mío" | Media | Bajo | P2 | Propuesta |
| M13 | El asistente de visitantes no aparece en el builder | IX-16 | Mostrarlo como capacidad incluida ("Your site answers buyers 24/7") | Alto en ventas | Baja | Bajo | P2 | Propuesta |
| M14 | Edición fina en mobile | Captura 390 | En mobile: vista previa + Ask AI; edición fina en desktop | Medio | Baja | Bajo | P2 | Hipótesis |
| M15 | Stats sin cifras | `makeSection('stats')` | Ocultar o usar ventas cerradas reales | Medio | Media | Bajo | P2 | Propuesta |
| M16 | Pregunta de focus de bajo impacto | `compose()` | Medir y, si se confirma, derivarla de los listings del agente | Bajo-medio | Media | Bajo | P3 | Hipótesis |

---

## 7. Visión de producto

- **Corto plazo (0–3 meses).** Primero sitios que venden:
  - M1, M2, M12.
  - Lanzar wizard + Ask AI con las operaciones actuales.
  - Medir el tiempo hasta publicar, el porcentaje publicado sin soporte, las instrucciones más pedidas y las que no se entendieron.
- **Mediano plazo (3–12 meses).** Vibe coding acotado:
  - M8 (tool calling sobre operaciones validadas), M9 + M10 (páginas de comunidad y de audiencia con inventario filtrado) y M11.
  - Plan previo y un solo Undo para instrucciones grandes.
  - El catálogo y las recetas pasan a ser el "lenguaje" que entiende la IA.
- **Largo plazo (1–5 años).** El sitio como agente comercial:
  - El asistente de visitantes (IX-16), el CRM y el sitio comparten contexto.
  - La IA propone cambios con datos ("tu página de Brickell recibe tráfico pero no leads: ¿sumamos un formulario de valuación?") y el agente aprueba.
  - IDXBoost mantiene el control de componentes, cumplimiento MLS y rendimiento; el agente controla la intención.

**Producto que construiría:** el que publica el inventario y capta leads desde el primer minuto y deja evolucionar el sitio con frases dentro de un vocabulario inmobiliario que crece con el catálogo. No construiría un editor de código con IA.
