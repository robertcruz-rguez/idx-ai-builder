# 06 · Resumen ejecutivo

**Versión auditada:** `0e7059b` (repo y GitHub Pages, verificados el 2026-12-17/18).
**Cómo se evaluó:** recorrido real con Playwright en 5 resoluciones, una suite nueva de auditoría, axe-core y revisión manual del sitio publicado. No se modificó código funcional. No se hizo commit ni push.

## Veredicto

**¿Lo presentaríamos a Alexander y Francisco?** Sí, **en desktop y como prototipo de dirección**, después de corregir dos P0: el editor en mobile y los botones Ask AI por bloque. No lo presentaría como un producto AI-first. Hoy es un **onboarding muy bueno + un editor con comandos en lenguaje natural** sobre una arquitectura correcta. Las capacidades que lo harían diferencial (inventario real, páginas por objetivo, propiedades destacadas) todavía no existen.

## Preguntas difíciles esperables

**Desde negocio y creatividad (CEO):**
1. "¿Qué hace este sitio que Wix con Aria o Hostinger no hagan?" Respuesta honesta: IDX, inventario y búsqueda. Pero en este prototipo son muestras.
2. "¿Por qué volvería un agente la semana próxima?" Hoy, para cambiar textos o el estilo. Las tareas recurrentes (propiedad nueva, campaña, zona) no están.
3. "¿Esto reduce horas del equipo de servicios?" No está medido. Hace falta saber qué pedidos de personalización llegan hoy.
4. "¿Las fotos y testimonios que ve el cliente son reales?" No. Están rotulados, pero restan confianza en una demo.

**Desde tecnología (CTO):**
1. "¿Dónde está el LLM?" No hay ninguno. Hay reglas y plantillas detrás del contrato `LlmProvider`.
2. "¿Qué pasa si el modelo propone algo inválido?" El contrato correcto ya existe: `Store.apply` es atómico y valida. Falta formalizar los esquemas y el planificador del lado del servidor.
3. "¿Cuánto cuesta cada instrucción?" No está modelado. El cupo actual de producción (15 rewrites/día, a nivel de página) no sirve para este uso.
4. "¿Cómo auditamos lo que hizo la IA?" Hoy no se puede: el historial no guarda origen, pedido ni operaciones.
5. "¿Esto llega a `cms-elements`?" Solo si cada sección del prototipo existe y está publicada en el catálogo. Listings y búsqueda siguen en draft en producción.

## Maduro

- **Onboarding guiado:** 6 pasos, auto-avance en milisegundos, teclado completo, recomendaciones con reglas reales.
- **Contrato de operaciones:** puras, validadas, atómicas y reversibles; IA y edición manual sobre el mismo historial.
- **Honestidad del sistema:** rótulos de muestra y respuestas claras ante lo no disponible.
- **Marca verificada:** logo, isotipo de IA, tipografías y paleta.
- **Rendimiento del editor:** 2 ms por operación + render.

## Todavía de prototipo

- **IA basada en reglas:** ~25 comandos; 0 de 7 objetivos de negocio resueltos.
- **Datos ficticios:** ilustraciones, testimonios de muestra, generación simulada.
- **Mobile y tablet:** editor inutilizable en 390; layout sin adaptar en 768.
- **Fidelidad del CMS:** navegador, barra y paneles aproximados; Content/Styles ausentes.
- **Continuidad:** la conversación se pierde al volver.
- **CSS:** seis capas de iteraciones apiladas.

## Las cinco mejoras con mayor impacto

1. **Arreglar el editor en mobile** (P0-1): Ask AI colapsado como barra inferior.
2. **Quitar Ask AI por bloque** (P0-2): una sola vía hacia la IA, con contexto por selección.
3. **Sacar la resolución de intenciones de la UI y darle esquema y trazabilidad a las operaciones** (P1-3, P1-4): es la condición para enchufar un LLM sin reescribir.
4. **Persistir la conversación y corregir la mutación de estado** (P1-1, P1-2): continuidad y fuente única de verdad.
5. **Diseñar (no implementar todavía) `addPage(recipe)` y "propiedad destacada"** (P1-9): las dos operaciones que abren tareas comerciales recurrentes.

## Qué evitar

- **Agregar más superficie de chat o más animaciones** antes de tener más operaciones reales.
- **Simular análisis, recomendaciones automáticas o métricas de conversión** sin datos.
- **Dejar que el modelo genere HTML o CSS**, aunque el bloque `Html` exista en producción.
- **Reintroducir mascotas, Morphing Entity, Liquid Glass o íconos de IA por bloque.**
- **Afirmar paridad visual con el CMS** sin el CSSOM real.
- **Iterar el diseño sin correr las pruebas en navegador.** Varias iteraciones previas declaran "Playwright no disponible" (`docs/05`, `07`, `10`, `11`, `12`) y la regresión de mobile pasó sin detectarse.

## Siguiente iteración recomendada

**Iteración de estabilización + contrato.** No suma funcionalidades visibles; deja el prototipo listo para que lo vean dirección y tecnología y para conectar un LLM.

1. P0-1 y P0-2.
2. P1-1, P1-2, P1-5, P1-6 y P1-7.
3. P1-3 y P1-4: resolvedor puro, esquemas de operaciones y trazabilidad.
4. Suite separada por etapa y ejecutada en las 5 resoluciones en cada cambio.
5. En paralelo, un documento de diseño corto para `addPage(recipe)` y "propiedad destacada", para aprobar antes de construir.

## Documentos

- `01-product-review.md`: producto, objetivos de negocio, retención, benchmark y puntuaciones.
- `02-ux-review.md`: el recorrido en 15 etapas, fidelidad, desktop y mobile, confianza.
- `03-architecture-review.md`: capas, preparación para un LLM, conservar o refactorizar, seguridad.
- `04-functional-qa.md`: ejecuciones, 14 defectos, rendimiento.
- `05-prioritized-roadmap.md`: P0–P3 con criterios de aceptación.
- `evidence/`: capturas, resultados JSON de ambas suites y capturas del sitio publicado.
