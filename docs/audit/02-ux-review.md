# 02 · Revisión UX/UI

Perspectivas: **Head of UX/UI** y **agente inmobiliario no técnico**. La evidencia está en `docs/audit/evidence/` y los defectos se citan con su ID de `04-functional-qa.md`. Todo lo que no se observó en la ejecución está marcado como **hipótesis**.

## 1. Recorrido etapa por etapa

| # | Etapa | Qué entiende el agente | Qué espera | Qué pasa realmente | Fricción y estado |
|---|---|---|---|---|---|
| 1 | Entrada | "Welcome, Jane. Let's create your website" | Empezar | Dos tarjetas claras; la AI está destacada | Ninguna relevante. El "Start with a template" **no funciona** (solo muestra un toast) y conviene decirlo en la tarjeta. Contraste bajo en los textos secundarios (QA-08) |
| 2 | Método | IA o plantilla | Que la IA sea más rápida | Promete "6 quick answers + about a minute" | La promesa del minuto es **simulada** (el Preparing dura ~6 s) |
| 3 | Onboarding | Una pregunta por pantalla, chips con las respuestas | Avanzar sin pensar mucho | Avanza en 2–17 ms, sin Continue | Bien resuelto. Las preguntas ocupan el centro de una pantalla mayormente vacía (desktop): queda muy aireado, pero es correcto |
| 4a | Mercado | Ciudad de cPanel sugerida | Que use mis datos | La ciudad viene marcada "From cPanel" | Bien. **Hipótesis:** muchos agentes trabajan varias zonas y la pregunta solo admite una |
| 4b | Especialidad | Cinco tarjetas con ícono | Que cambie el sitio | Solo cambia el copy y el orden de estilos sugeridos | **Pregunta de bajo efecto visible.** El agente no ve qué cambió por elegirla |
| 4c | Audiencia | Cuatro tarjetas | Ídem | Influye en la sugerencia de objetivo (`defaultGoal`) | Correcto |
| 4d | Objetivo | Tres tarjetas con foto y beneficio | Saber qué obtiene | Beneficio + secciones clave ("Search · Featured listings") | Bien comunicado. Las tres fotos son **la misma ilustración en otro color**: diferencia poco a simple vista. El chip dice "Get buyer leads" y la tarjeta "Attract more buyers" (QA-13) |
| 4e | Tono | Cuatro píldoras | — | Sin explicación ni ejemplo | Es la pregunta visualmente más pobre, y está pegada a "¿Cómo debe sentirse tu marca?". **Dos preguntas seguidas sobre "sensación"**: candidata a fusionarse con la de estilo (hipótesis) |
| 4f | Estilo | Cuatro mini vistas previas reales | Ver cómo se verá | Fuentes, botones y paleta reales; recomendación personalizada | Muy buena pregunta. La etiqueta tapa el titular en Bahía (QA-12) |
| 5 | Preparación | Fases con checks | Esperar con confianza | 5 fases reales de producción, rotuladas como tiempo simulado | Correcto y honesto. La etiqueta "Simulated timing" es interna: en producción no tendría sentido |
| 6 | Entrada al editor | Sitio completo + panel Ask AI | Que sea **mío** | Sitio con propiedades de muestra rotuladas "Sample" | Funciona, pero el momento "es mío" se debilita: las fotos son ilustraciones y los testimonios, muestras. **El agente no ve sus propiedades** (dependencia: proxy IDX) |
| 7 | Primera interacción con la IA | Tres sugerencias + composer | Pedir algo | Las sugerencias ejecutan operaciones reales | Bien. En mobile, el panel tapa el sitio (QA-01) |
| 8 | Navegación de páginas | Botón "Home ▾" flotante | Cambiar de página | El navegador lista páginas y secciones | Útil y compacto. La papelera para "ocultar" confunde (QA-06). Siguen los íconos de IA por bloque (QA-02) |
| 9 | Selección y edición | Clic en una sección → etiqueta + barra | Editar ahí mismo | Barra contextual y panel temporal | El panel de edición **tapa la sección que se edita** (`evidence/flow/1440x900-10-review-edit-hero.png`: el titular queda cortado detrás del panel). No se ve el resultado mientras se escribe |
| 10 | Lenguaje natural | Composer + contexto "Editing …" | Que entienda pedidos de negocio | Entiende ~25 instrucciones fijas; no razona sobre objetivos | Ver `01-product-review.md` §AI-first. **Funcional en lo que cubre**, limitado en el alcance |
| 11 | Edición manual | Campos en el panel | Precisión | Los cambios se aplican al salir del campo | Correcto. No hay vista de "Content / Styles" como en el CMS real (decisión documentada en `docs/07`) |
| 12 | Undo/Redo | Íconos arriba + "Undo" en el mensaje | Volver atrás | Funciona, también tras recargar | Bien |
| 13 | Preview responsive | Tres íconos | Ver en mobile | Container queries reales | Bien en desktop. En 768 la vista previa queda en 436 px (QA-05) |
| 14 | Confirmación y setup | "Save draft" → diálogo | Guardar | Diálogo "Create your site as a draft?" (simulado) | Terminología mezclada (QA-13). Setup no está disponible en mobile (QA-07) |
| 15 | Volver más tarde | "Continue where you left off" | Seguir donde estaba | Se restauran el sitio y el Undo, **no la conversación** | QA-04. Para un producto que se apoya en la IA, perder el hilo al volver debilita la continuidad |

## 2. Qué decisiones se podrían eliminar

- **Tono como pregunta aparte (hipótesis):** el estilo ya transmite la personalidad. El tono se puede inferir del estilo y del foco (`defaultTone` ya existe) y ajustarse después desde Ask AI ("make it warmer"). Pasaría de 6 a 5 decisiones.
- **Confirmación de "Hide":** si hay Undo, la confirmación sobra. Es una de las dos cosas: o se confirma, o se puede deshacer.

## 3. Fidelidad al ecosistema IDXBoost

| Elemento | Original (fuente) | Estado en el prototipo | Verificable |
|---|---|---|---|
| Logo | `apps/dashboard/components/brand/idxboost-logo.svg` | Idéntico byte a byte (`assets/logo.svg`) | **Sí** |
| Ícono de IA | Isotipo del logo original (3 paths) | Paths idénticos a los del logo | **Sí** |
| Tipografías | Montserrat y Open Sans (`layout.tsx`) | Las mismas, locales | **Sí** |
| Colores | `globals.css`: #157edc, #2b3547, gradiente #ef3d4e→#ae2865 | Usados. El botón primario de la barra es azul (no ink, que es el primario del dashboard) | Parcial |
| Tarjetas del navegador (customize-header, imgContainer, moveSection) | Markup tomado de un `Homepage.html` guardado | Markup adaptado; **dimensiones y estados aproximados** (lo reconoce `docs/09`: el CSS de styled-components no estaba en las capturas) | **No** |
| Barra contextual y paneles | Captura de producción | Adaptación (header oscuro, campos claros) | **No** (sin CSSOM real) |
| Tabs Content/Styles | Existen en el editor real | **No implementados** | — |
| Íconos Material | Contornos extraídos de la fuente capturada | `native-icons.js` | Parcial |

**Conclusión:** no se puede afirmar paridad visual con el CMS. Logo, tipografía, paleta e ícono de IA están verificados. Navegador, barra y paneles son aproximaciones razonables pero no comprobadas. Para cerrar la brecha hacen falta las reglas CSSOM de styled-components y snapshots del DOM de cada panel y de sus estados.

## 4. Desktop contra mobile

- **Desktop (1366–1920):** sólido. El panel ocupa entre 22 % y 27 %, la vista previa tiene scroll propio y no hay overflow.
- **Tablet (768):** se usa el layout de desktop sin ajustar. El panel ocupa 39 % y la vista previa, 436 px. Hay que decidir si tablet se comporta como desktop compacto o como mobile.
- **Mobile (390):** el editor no es usable tal como está (QA-01, QA-07). **Hipótesis de producto:** en mobile, el agente quiere sobre todo revisar y pedir cambios cortos, no editar con precisión. El layout debería priorizar la vista previa y abrir Ask AI como hoja inferior a demanda.

## 5. Identidad visual de la IA

- **Lo que funciona:** la IA se percibe por su comportamiento (Thinking, Lightning en el composer, sección marcada mientras se refina, Undo en el mensaje) y no por una mascota. El isotipo original como marca del panel es coherente con la marca.
- **Lo que sobra:** la marca de IA repetida en cada tarjeta y en la barra (QA-02). Diluye el ícono y vuelve a mezclar dos vías de interacción con la IA, algo que ya se había decidido evitar.

## 6. Confianza y control

- **Generan confianza:**
  - "Sample" en cada propiedad, la nota "not MLS data" y "Simulated timing".
  - Respuestas honestas cuando algo no está disponible.
  - Undo en cada cambio.
- **Restan confianza:**
  - Testimonios de muestra con aspecto real.
  - Fotos ilustradas.
  - La conversación que desaparece al volver.
  - El diálogo nativo del navegador.
