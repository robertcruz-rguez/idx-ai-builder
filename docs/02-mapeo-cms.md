# Mapeo prototipo ↔ CMS real (agent-site-cms-dev)

"En código" significa que el contrato existe en el repositorio. No es prueba de que esté habilitado en producción: `AI_ENABLED` vale `false` por defecto en `compose.prod.yaml`.

| Prototipo | Fuente real | Estado según el repo |
|---|---|---|
| Get started (2 tarjetas, borrador) | `apps/dashboard/app/create-site/create-site-wizard.tsx` | En código. AI depende de `aiAvailability` (`AI_ENABLED` + worker) |
| Preguntas de Personalize | `packages/ai/src/schemas.ts`: `AboutYouSchema`, `YourSiteSchema`, `FOCUS`, `CLIENTS`, `GOALS`, `TONES` | En código. Hoy es un wizard de formulario de 5 pasos (`AI_STEPS`) |
| Sugerencias de goal / tone | `defaultGoal`, `defaultTone` (`schemas.ts`) | Portadas tal cual |
| Orden de estilos | `scoreLook` / `recommendLooks`, `TONE_TAGS`, `FOCUS_TAGS` (`looks.ts`) + tags del seed | Portadas. El seed no aplica desempate |
| Bahía, Nocturno, Palma, Skyline | `db/init/13-catalog-seed.sql` (`style_preset` v1 published): paleta, `colorSchemes`, fuentes, botones, `image.radius`, `spacing` | Datos copiados. Nocturno usa `page.colorScheme = darkest` |
| Composición por receta | `packages/ai/src/recipes/{buyer-leads,win-listings,build-brand}.ts` | Slots y orden copiados |
| `listings`, `property-search`, `home-valuation` | `docs/pending/cr-02-ai-recipes.md` §4 (2026-12-08) | **Sin candidatas publicadas** (en draft). El prototipo las muestra para enseñar la experiencia objetivo |
| Omisión de press / video | `GenerationPlan.omitted`; `build-brand` sin datos | Simulado: el prototipo omite los slots sin contenido |
| Fases de Preparing | `step-generate.tsx` (5 fases), estados `queued → composing → writing → succeeded` | Textos reales. Duración simulada |
| Header / footer | `hdr-topbar-logo-left-menu-call-email-login`, `ftr-three-columns-legal` | Claves reales. El render es una aproximación |
| Listings (source, layout, columns, pageSize, showCount, viewAll) | `cms-elements/src/blocks/Listings/listings.types.ts` | Esquema real; valida el rango 4–24 |
| Recent Sales | Listings `source: 'sold'`, rol `recent-sales` (IX-23) | En código |
| Quick Search | `blocks/QuickSearch/quickSearch.types.ts` (`defaultMode`, `placeholder`, `advancedLabel`) | Textos reales |
| Map Search (página Search) | `blocks/MapSearch` | Vista ilustrativa |
| Property Detail | `idx/components/PropertyDetail`, `samplePropertyPage` | Vista ilustrativa |
| Mortgage Calculator | `blocks/MortgageCalculator` (500 000 / 7 % / 20 % / 30 años) | Defaults reales |
| Navigation | `NavigationLinks` | Etiqueta, visibilidad y orden |
| Agent profile / contacto | `packages/cpanel` `SAMPLE_AGENT_PROFILE` (Jane Rivera, `isSample`) | Perfil de muestra real |
| Propiedades y fotos | `cms-elements/src/idx/sampleFixtures.ts` (direcciones ficticias, ilustraciones SVG) | Datos de muestra reales; siempre rotulados "Sample" |
| Neighborhoods | Rol `neighborhoods` (`neighborhoods-cards`) | Nombres de barrios de muestra |
| Refine with AI | `RewriteInputSchema` (tone + instruction ≤ 500), `rewrite-popover.tsx` | Contrato real; respuesta mock |
| Proveedor | `packages/ai/src/provider/types.ts` (`LlmProvider`: `name`, `modelFor`, `generate`) | `MockProvider` con la misma forma; `ClaudeProvider` es solo el contrato |
| Tokens / logo / fuentes | `apps/dashboard/app/globals.css`, `layout.tsx`, `components/brand/idxboost-logo.svg` | Copiados |
