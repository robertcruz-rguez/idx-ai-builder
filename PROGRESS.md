# PROGRESS — Website Creation Prototype Lab

## Completado
- Prototype Lab en `/` con los 4 modelos al mismo nivel (estado, Abrir/Continuar). Pestaña "LAB" en cada modelo (volver, reiniciar).
- 01 Original (`/original/`): onboarding revisado (especialidades validadas, Team como forma de trabajo, New developments sin componente no integrado), Website setup con Domain y Publish, estado publicado y sitio publicado navegable.
- Base compartida `lab/js` (catálogo real del CMS, estado, buildSite, contenido simulado, setup, publicación, dashboard, motor de chat).
- 02 Guided Wizard, 03 AI-Assisted Wizard (recomendaciones, Help me write, guía de setup, Continue in chat) y 04 Conversational Setup: recorridos completos hasta publicación y dashboard.
- `view/?m=<modelo>`: versión publicada navegable (menú mobile funcional).
- Documentación: `docs/14-prototype-lab.md` (decisiones, imágenes, evaluación, recomendación). Comparación visual: `docs/lab/four-models-1440.png`.

## Pruebas (última ejecución completa, Playwright)
| Suite | 1920×1080 | 1440×900 | 1366×768 | 768×1024 | 390×844 |
|---|---|---|---|---|---|
| lab · wizard | 27/27 | 27/27 | 27/27 | 27/27 | 28/28 |
| lab · assisted | 35/35 | 35/35 | 35/35 | 35/35 | 36/36 |
| lab · conversational | 21/21 | 21/21 | 21/21 | 21/21 | 22/22 |
| flow (original) | 84/84 | 84/84 | 84/84 | 84/84 | 80/80 |
| scenarios (original) | — | 39/39 | — | — | 39/39 |
- Además: sin superposiciones ni scroll horizontal entre 800 y 1320 px (comprobación puntual).

## Problemas conocidos / limitaciones
- Sin fotografía autorizada: biblioteca ilustrada marcada como muestra + subida de fotos propias.
- IA, cPanel, IDX, DNS, SSL, hosting y publicación son simulados.
- En el conversacional, el preview queda vacío hasta elegir template.

## Publicación
- Ver `git log -1`. GitHub Pages verificado tras el push.

## Siguiente tarea concreta
- Validar con producto los puntos de docs/14 §8.
