# PROGRESS — Website Creation Prototype Lab

## Completado
- Fase 1: Prototype Lab en `/` (4 modelos al mismo nivel, estado por modelo, Continuar/Abrir). Original en `/original/` (`<base href="../">`). Pestaña "LAB" (volver / reiniciar) en todos los modelos.
- Fase 2: base compartida `lab/js` — `catalog.js` (catálogo real del CMS), `core.js` (estado, persistencia `idx-lab:<modelo>:v1`, buildSite con Home por template, estilo compuesto, contenido simulado sin datos inventados, setup), `app.js` (pasos, preview, editor de contenido por formularios, Help me write, setup con flujos, publicación, dashboard), `chat.js` (motor de conversación).
- Fase 3: `/wizard/` completo sin IA: template → marca → páginas → datos → contenido → setup y publicación → dashboard.
- Fase 4: `/assisted/` con recomendaciones en cada paso, Help me write, guía de setup y "Continue in chat" con estado compartido.
- Fase 5: `/conversational/` chat-first con componentes visuales en la conversación, edición de respuestas previas, editor de contenido superpuesto y setup en el chat.
- `view/?m=<modelo>` muestra la versión publicada (snapshot), navegable; los borradores posteriores no aparecen.
- Renderer compartido: menú hamburguesa del sitio ahora funcional en mobile.

## Pruebas (Playwright)
- tests/lab.js: 1440x900, 768x1024 y 390x844 — wizard 27/27·27/27·28/28, assisted 32/32·32/32·33/33, conversational 21/21·21/21·22/22.
- tests/flow.js (original): 1440x900 80/80, 390x844 76/76.

## Pendiente
- Evolución del modelo original (onboarding validado, setup + publicación + dashboard compartidos, responsive).
- QA en 1920x1080 y 1366x768, capturas comparativas, evaluación final.

## Problemas conocidos
- Sin fotografía autorizada: biblioteca ilustrada + subida de fotos propias.

## Siguiente tarea concreta
- Original: revisar preguntas (especialidades/audiencias del catálogo), conectar "Save draft" al setup y publicación compartidos.
