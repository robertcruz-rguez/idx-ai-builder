# 01 · Revisión de producto

Perspectivas: **CEO / Chief Creative** y **agente inmobiliario no técnico**. Son marcos de evaluación: no representan opiniones de Alexander Augustin ni de Francisco Aguirre.

## 1. Primera impresión e identidad

- **Primera impresión:** buena. Se ve limpio y con la marca IDXBoost reconocible (logo, tipografía y colores verificados). El onboarding se completa en seis clics y se siente rápido: 2–17 ms entre preguntas.
- **¿Identidad propia o un generador más?** A mitad de camino.
  - Lo propio: lenguaje inmobiliario (objetivos de captación, cPanel, IDX, Listings, Recent Sales) y una IA que no usa mascota.
  - Lo genérico: el chat lateral con sugerencias es el patrón de Wix (Aria), Hostinger o Durable (ver §5). La diferencia real no está en la interfaz sino en lo que el sitio sabe hacer (inventario, búsqueda, captación), y eso hoy está **simulado**.
- **¿El agente entiende la propuesta de valor?** Entiende "me arman el sitio". Todavía no entiende "este sitio me trae clientes": las propiedades son ilustraciones, los testimonios son muestras y no hay nada que conecte el sitio con leads.

**Qué genera confianza:**
- Rótulos "Sample" y "not MLS data".
- Respuestas honestas ante lo no disponible.
- Undo visible.
- Datos de cPanel reutilizados.

**Qué transmite "prototipo":**
- Ilustraciones en lugar de fotos.
- Testimonios de muestra.
- "Simulated timing".
- `window.confirm`.
- Íconos de IA repetidos en cada tarjeta.
- Mobile inutilizable en el editor.
- "Start with a template" que solo muestra un aviso.

## 2. ¿Reduce el tiempo para crear y mantener un sitio?

- **Crear:** sí, como hipótesis razonable. Son seis decisiones y el resultado tiene estructura de un sitio inmobiliario completo (6 páginas, header y footer).
- **Mantener:** todavía no se puede afirmar. Las tareas de mantenimiento reales (una propiedad nueva destacada, una landing de campaña, una página de comunidad) **no están cubiertas** por las operaciones actuales.

## 3. Evaluación AI-first: objetivos de negocio

| Objetivo del agente | Cómo debería traducirse | Hoy en el prototipo | Dependencia de producción |
|---|---|---|---|
| Captar más compradores internacionales | Página/landing de audiencia (`addPage` + receta), copy multilingüe, formulario, listings filtrados por tipo | **No disponible:** responde honestamente que no crea páginas | `addPage`, recetas de página, filtros de Listings, ¿idiomas? |
| Destacar propiedades frente al mar | Listings filtrados (waterfront), hero con esa propiedad, copy | **Parcial:** solo reescribe el tono; no filtra | Filtros de Listings (no existen en `listings.types.ts`) |
| Atraer propietarios que quieren vender | Receta win-listings: valuación, ventas recientes, prueba social | **Parcial:** se puede agregar Recent Sales y existe la receta; no hay operación "cambiar a la receta X" | Sección `home-valuation` sin publicar en el catálogo |
| Promocionar un nuevo desarrollo | Página de desarrollo con galería, unidades, formulario | **No disponible** | Componente de desarrollo o pisos (no existe), ingesta de documentos |
| Mejorar la conversión de la home | Reordenar (búsqueda arriba), CTA y formulario visibles | **Parcial:** mover, agregar y ocultar funcionan; no hay criterio de conversión | Sin datos de analítica: no simularlos |
| Campaña para un mercado nuevo | Landing por zona + neighborhoods + listings de esa zona | **No disponible** | `addPage`, filtros por zona |
| Una nueva propiedad destacada | Agregar o fijar una propiedad en el hero o en Listings | **No disponible** | Selección de propiedad por MLS ID desde IDX |

**Conclusión:** hoy es un **editor con comandos en lenguaje natural**, no un builder orientado a objetivos. De los 7 objetivos, **0 están implementados, 3 parcialmente y 4 no están disponibles**. Las capacidades que faltan son de producto (operaciones y componentes), no de interfaz.

## 4. Retención: razones para volver

Ordenadas por valor recurrente para un agente. Nada de esto debe presentarse como existente.

| Tarea recurrente | Frecuencia típica (hipótesis) | ¿Cubierta hoy? | Qué falta |
|---|---|---|---|
| Destacar una propiedad nueva (listing propio) | Semanal | No | Fijar una propiedad por MLS ID en hero y Listings |
| Landing de campaña (open house, nuevo desarrollo, zona) | Mensual | No | `addPage` + recetas de landing |
| Actualizar Recent Sales como prueba social | Mensual | Parcial (sección agregable; los datos son de muestra) | Fuente `sold` real |
| Actualizar comunidades y mercados | Trimestral | Parcial (sección Neighborhoods con nombres de muestra) | Filtros por zona; contenido por comunidad |
| Ajustar copy y bio | Trimestral | **Sí** | — |
| SEO local por página | Trimestral | Solo título y descripción de la home en Setup | SEO por página, sugerido por IA |
| Formularios y captación | Puntual | No (formularios de muestra) | Integración con el CRM (no verificada) |

La retención va a venir de las **tareas comerciales recurrentes** (propiedades, campañas, zonas), no de los cambios de estilo. Hoy el prototipo cubre mejor lo segundo.

## 5. Benchmark competitivo

**Fuente:** relevamiento de la fase 1 (`ai-builder-research.zip` → `02-competitor-benchmark.md`, fuera de este repo; consultas del 2026-12-17). Las marcas indican el origen: [O] observado, [D] documentación oficial, [R] reseña, [I] inferido. En esta auditoría no se crearon cuentas ni se ejecutaron flujos de generación.

| Patrón | Quién lo usa | Por qué serviría a un agente | Costo para IDXBoost |
|---|---|---|---|
| **Plan antes de aplicar** (modo Plan) | Lovable [D], Bolt Plan Mode [D] | Para pedidos grandes ("landing para compradores internacionales"): ver qué se va a crear antes de aceptarlo genera control | Bajo en UI; requiere planificador real |
| **Undo por mensaje** | Hostinger [D] | Ya existe aquí ("Undo" en la respuesta) | — |
| **Personalidad que filtra paletas y fuentes** | Squarespace Blueprint [R] | Ya existe aquí de forma equivalente (estilo recomendado según foco y mercado) | — |
| **Arranque desde un sitio existente (URL)** | Durable [D], 10Web [D] | Muchos agentes ya tienen sitio: importar bio, testimonios reales y marca evitaría las muestras | Medio-alto (scraping y consentimiento) |
| **Preguntar por el look solo cuando importa** | Lovable design guidance [D] | Refuerza la idea de quitar el tono como pregunta aparte | Bajo |
| **Selección + panel visual + "Apply"** | v0 Design mode [D], Lovable toolbar [D] | Equivale a la barra contextual existente; confirma el patrón | — |
| **Sitemap primero, luego diseño** | Relume [D] | Para agencias o equipos, no para un agente individual | No recomendado ahora |
| **Editor de código expuesto** | Bolt, v0, Lovable | **No aplica:** contradice "sin código arbitrario" | No hacerlo |

**Diferenciación sostenible:** ningún competidor del listado nace con IDX/MLS, búsqueda, inventario propio y el asistente de visitantes que ya existe en producción (IX-16). Esa es la ventaja. El chat no lo es.

## 6. ¿Puede ser una ventaja competitiva?

Sí, con una condición: que el primer sitio salga con **inventario y búsqueda reales** y que Ask AI ejecute **tareas comerciales** (páginas de zona, campañas, propiedades destacadas) dentro de un vocabulario cerrado. Si se queda en "cambiá el tono y el color", es paridad con Wix o Hostinger, sin su ecosistema.

## 7. Puntuaciones (0–100)

| Dimensión | Puntaje | Justificación con evidencia |
|---|---|---|
| Visión de producto | **72** | Clara y bien acotada (IA sobre operaciones del CMS, sin código). Falta traducirla a tareas comerciales concretas (§3, §4) |
| Diferenciación comercial | **48** | La diferencia (IDX, inventario, leads) existe en producción pero no se ve en el prototipo; la interfaz es un patrón de mercado |
| Experiencia AI-first | **45** | ~25 comandos reales con Undo y respuestas honestas; 0/7 objetivos de negocio resueltos; sin plan ni razonamiento |
| Onboarding | **82** | 6 pasos, auto-avance, teclado completo, recomendaciones reales. Le restan la pregunta de tono redundante, las ilustraciones repetidas y las inconsistencias de nombres |
| UX/UI | **64** | Desktop sólido. Le restan mobile roto (QA-01, QA-07), tablet sin adaptar, el panel que tapa lo que se edita, la papelera para ocultar, el contraste y los íconos de IA duplicados |
| Fidelidad al CMS | **55** | Marca, tipografías y paleta verificadas; navegador, barra y paneles aproximados sin CSSOM; Content/Styles ausentes |
| Facilidad de uso para agentes | **66** | El onboarding y las sugerencias se entienden solos; el alcance del chat no se descubre (no hay forma de saber qué entiende) y mobile no sirve |
| Arquitectura | **70** | Operaciones puras, atómicas y reversibles con un contrato listo para un LLM; resolución de intenciones dentro de la UI, mutación fuera del Store, CSS apilado |
| Preparación para IA real | **58** | Contrato de operaciones y forma de provider correctos; faltan esquemas compartidos, planificador, trazabilidad y resumen de contexto |
| Calidad funcional | **68** | 71/71 en desktop y reduced motion; mobile se corta; 14 defectos, 2 P0 |
| Rendimiento | **85** | 2 ms por operación + render, 329 nodos; 668 KB de fuentes (74 % del peso) y estado inflado por data-URI |
| Potencial de retención | **40** | Las tareas recurrentes de un agente (propiedades, campañas, zonas) no están cubiertas |
