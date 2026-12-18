# PROGRESS — IDXBoost Website setup

## Dirección vigente
Asistente de configuración (CTO, dic 2026). El alcance de cuatro modelos se detuvo; su estado está en la rama `checkpoint/prototype-lab-4-models`.

## Completado y probado
- Inicio con dos entradas: Launch your site (recorrido directo) y Help me create my site (asistente conversacional directo).
- Cinco etapas con progreso en el encabezado, retroceso sin reiniciar y cambio entre conversación y formularios conservando el estado.
- Brokerage: búsqueda con resultados múltiples, confirmación con branding, carga manual validada.
- Agent profile: búsqueda con homónimos, confirmación, validación, foto, carga manual con MLS ID.
- Listings: propios, de la brokerage o búsqueda (texto libre o filtros), sin resultados inventados, preferencias de visualización.
- Website: template recomendado (catálogo real), branding de brokerage, páginas, contenido inicial editable con sugerencias.
- Preview & launch: preview completo navegable (desktop/tablet/mobile), dominio gratuito o propio con verificación simulada, lanzamiento simulado, sitio publicado en `view/?m=setup`, cambios sin publicar.

## Pruebas (Playwright, última ejecución)
| Suite | 1920×1080 | 1440×900 | 1366×768 | 768×1024 | 390×844 |
|---|---|---|---|---|---|
| tests/setup.js (producto) | 45/45 | 45/45 | 45/45 | 45/45 | 46/46 |
- Regresión de rutas anteriores a 1440×900: lab wizard 27/27, assisted 35/35, conversational 21/21, flow original 84/84.

## Limitaciones conocidas
- Directorios y feed MLS simulados (datos ficticios, 8 propiedades de muestra).
- Sin fotografía autorizada: ilustraciones de muestra + subida de foto del agente y logo.
- Contenido editable limitado a titular y texto de About (por diseño: configuración, no edición).

## Siguiente tarea concreta
- Validar con producto los puntos de docs/15 ("A validar").
