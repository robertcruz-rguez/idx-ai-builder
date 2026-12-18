# 03 · Revisión de arquitectura

Perspectiva: **CTO**. Se revisó el código del commit `0e7059b` y se lo comparó con `agent-site-cms-dev` (producción).

## 1. Mapa actual

| Capa | Archivo | Responsabilidad | Juicio |
|---|---|---|---|
| Datos de referencia | `js/engine/data.js` (69 l.) | Presets, recetas, perfil y propiedades copiados de producción | **Conservar.** Hay que regenerarlos desde el repo productivo, no editarlos a mano |
| Proveedor | `js/engine/provider.js` (139 l.) | `MockProvider` con la forma de `LlmProvider`; copy por plantillas | **Conservar el contrato**, reemplazar la implementación |
| Motor | `js/engine/site-engine.js` (319 l.) | `compose()`, 13 operaciones validadas (`OPS`), `Store` con historial y persistencia, `parseIntent()` | **Conservar el núcleo.** Mover `parseIntent` fuera del motor (ver §3) |
| Render | `js/ui/site-render.js` (195 l.) | JSON → HTML del sitio con variables del preset y container queries; todo texto pasa por `esc()` | **Conservar** como vista previa. En producción el render es `cms-elements` |
| Editor | `js/ui/editor.js` (108 l.) | Barra contextual y paneles por rol | Refactorizar los controles de IA (QA-02) |
| App | `js/ui/app.js` (845 l.) | Pantallas, onboarding, chat, **resolución de intenciones**, navegador, setup, confirmación | **Refactorizar:** concentra lógica de negocio dentro de la UI |
| Estilos | `css/app.css` (543 l.) | Dashboard | **Refactorizar:** al menos 6 capas de iteraciones apiladas (`.aidot` definido 2 veces, `.idx-ai-mark` en 5 bloques, 16 `!important`) |

## 2. Respuestas a las preguntas del CTO

**¿La IA dirige la experiencia o es una capa superficial?**
Hoy es una **capa de comandos**. `parseIntent()` reconoce unos 25 patrones por expresión regular y `handleIntent()` (en `app.js`) los traduce a operaciones. No hay razonamiento sobre objetivos: "quiero captar compradores internacionales" no produce un plan. La parte valiosa es que **la IA y la edición manual pasan por las mismas operaciones y el mismo historial**. Esa es la base correcta para una IA real.

**¿Está bien separada la responsabilidad entre intención, generación, validación, estado y render?**

| Responsabilidad | Dónde está | ¿Separada? |
|---|---|---|
| Intención | `parseIntent` (motor) + `handleIntent` (UI) | **No:** la resolución de la sección destino, los mensajes y la composición de operaciones viven en `app.js` |
| Generación de texto | `MockProvider` | Sí |
| Validación | Cada función de `OPS` con reglas manuales (rango de pageSize, schemes, longitud ≤ 600) | Parcial: no hay esquema declarativo y la validación de producción usa zod |
| Estado | `Store` | Sí, salvo QA-03 (la selección muta el estado) |
| Render | `site-render.js` | Sí |

**¿Las operaciones son deterministas, reversibles, trazables y validadas?**
- **Deterministas:** sí, son funciones puras sobre una copia.
- **Reversibles:** sí, por snapshot completo: 60 en memoria y 20 persistidos.
- **Trazables:** solo en parte. Cada paso del historial guarda una etiqueta, pero no quién lo originó (IA o manual), el texto del pedido ni las operaciones aplicadas. Sin eso no hay auditoría ni medición.
- **Validadas:** sí, con reglas mínimas.
- **Transaccionales:** sí. `apply([...ops])` valida todo sobre la copia antes de confirmar, así que un plan de varias operaciones es atómico. Es una propiedad valiosa: hay que conservarla.

**¿Se integra después un LLM real?**
Sí, sin reescribir nada, porque las operaciones ya son el contrato:

1. **Definir `OPS` como esquemas JSON/zod.** Reutilizar los de producción: `ListingsContent`, `RewriteInputSchema`, roles del catálogo.
2. **Planificador en el servidor** (`apps/ai-worker`): recibe el pedido, un resumen del sitio (páginas, secciones, roles, ids; no el HTML) y el manifiesto de operaciones permitidas, y devuelve `{ plan: Op[], questions?: string[], explanation }` con salida estructurada. El provider de producción ya usa `responses.parse` con esquema.
3. **El cliente aplica el plan con `Store.apply(plan)`**, que ya es atómico, y muestra un resumen antes de los planes grandes.
4. **`parseIntent` queda como respaldo determinista** y atajo de costo cero para los comandos frecuentes.

**¿Se reutilizan las capacidades del CMS?**
Los datos sí: recetas, presets, esquema de Listings y fixtures. Los componentes no: el render es propio del prototipo. Es razonable para un prototipo, pero **cada sección nueva del prototipo tiene que existir en `cms-elements` y en el catálogo**, o la promesa no llega a producción. Dependencias abiertas: secciones de Listings y búsqueda sin publicar, ningún endpoint de reescritura por sección y ninguna operación de creación de páginas.

**¿Cómo se controlan los costos, la latencia, el contexto y los errores?**
- **Contexto:** enviar un resumen tipado del sitio (~1–3 KB) y no el JSON completo, que hoy pesa ~150 KB por las imágenes inline.
- **Costo:**
  - Atajos deterministas antes de llamar al modelo.
  - Cupo por plan aplicado, no por llamada.
  - Un modelo chico para clasificar y uno mayor solo para planes de varias operaciones o redacción.
- **Latencia:** el prototipo simula 520–900 ms. Con LLM conviene usar streaming del Thinking, aplicación optimista solo para atajos deterministas y un timeout con respaldo.
- **Errores:**
  - Si la validación falla, devolver el error al modelo (máximo 2 reintentos).
  - Si sigue fallando, responder honestamente sin aplicar nada. Este comportamiento ya existe para los pedidos no soportados.
- **Observabilidad:** registrar cada pedido con intención, plan, operaciones aplicadas o rechazadas, Undo posterior, tokens y latencia. **Los pedidos no resueltos son el backlog de producto.**

**¿Permite vibe coding sin código arbitrario?**
Sí, si se mantiene la regla: **el modelo solo emite operaciones de un vocabulario cerrado**. Lo que falta para expresar objetivos de negocio son operaciones como `addPage(recipe)` y `setListingsFilter(area, type, price)`, más componentes nuevos del catálogo. El bloque `Html` de producción existe pero sanitiza los scripts. No debe ser una salida del modelo.

## 3. Conservar, refactorizar o eliminar

| Elemento | Decisión | Motivo |
|---|---|---|
| `Store.apply` atómico + historial | **Conservar** | Es exactamente lo que necesita un planificador LLM |
| `OPS` | **Conservar y formalizar** como esquemas compartidos con el servidor | Contrato único entre cliente, servidor y modelo |
| `parseIntent` | **Conservar como respaldo** y moverlo a `js/engine/intents.js` | Comandos sin costo; tests unitarios fáciles |
| `handleIntent` en `app.js` | **Refactorizar** hacia `js/engine/resolve.js`: intención → `{ ops, message }` puro | Hoy no se puede testear sin DOM, y el LLM necesita el mismo resolvedor |
| `curSection()` que escribe `system` | **Corregir** (QA-03) | Rompe la fuente única de verdad |
| Historial por snapshot completo | **Conservar por ahora**; pasar a parches (JSON Patch) si el sitio crece | 150 KB × 60 snapshots en memoria es aceptable hoy y no escala |
| Imágenes como data-URI en el estado | **Cambiar** a referencias (`assetId`) | Inflan `localStorage` y el contexto del modelo |
| Mensajes del chat fuera del estado persistido | **Persistir** como parte de la sesión (QA-04) | Continuidad y trazabilidad |
| Capas CSS apiladas | **Consolidar** en un único archivo de componentes de IA + tokens | Riesgo alto de regresión visual en cada iteración |
| `tests/flow.js` | **Conservar y separar** por etapa | Hoy un fallo temprano corta todo el recorrido (pasó en 390) |

## 4. Seguridad

- **Sin credenciales** en el repo; `.gitignore` excluye `.env` y `*.har`.
- **Render seguro:** el contenido del usuario se escapa (`esc()`) antes de insertarse con `innerHTML`.
- **Redacción de datos de contacto** en la bio (`redactContact`), igual que la API real.
- **Para producción:** el proveedor LLM solo en el worker. Nunca claves en el frontend publicado (GitHub Pages es público).

## 5. Alcance del prototipo y alcance productivo

| Aspecto | Prototipo (GitHub Pages) | Producción |
|---|---|---|
| Estado | `localStorage` del navegador | `site_drafts` / versiones de página en el servidor |
| IA | Reglas + plantillas | Worker con LLM, cupos y registro |
| Render | `site-render.js` | `cms-elements` |
| Datos | Fixtures de muestra | IDX/MLS real y cPanel |
| Publicación | Simulada | Flujo de publicación del CMS |
