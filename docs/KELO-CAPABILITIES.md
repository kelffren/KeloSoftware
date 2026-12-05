# KELO Capabilities (catálogo)
Catálogo verificado por el Guardian (`scripts/evergreen/validate-manifests.mjs`): toda capacidad registrada debe aparecer aquí con su id entre acentos graves. Guía para añadir una: [guía](KELO-EVERGREEN-GUIA-CAPACIDADES.md).

| id | versión | estado | qué hace | permisos | efectos | implementación |
|---|---|---|---|---|---|---|
| `ai.generate` | 1.0.0 | beta | Genera texto con el proveedor disponible (adaptadores `local-template`, `openai-compatible`) con fallback | `ai:generate` | none | `packages/kelo-core/src/capabilities/ai-generate.impl.js` |
| `office.radio.search` | 1.0.0 | stable | Busca emisoras en Radio Browser (HTTPS, caché, espejos) | `net:radio-browser` | none | `modules/virtual-office/src/capabilities/impl/radioSearch.ts` |
| `office.web.normalize-url` | 1.0.0 | stable | Convierte la barra de direcciones en URL http(s) segura o búsqueda | — | none | `modules/virtual-office/src/capabilities/impl/normalizeUrl.ts` |
| `office.tv.channels` | 1.0.0 | stable | Lista/filtra los canales IPTV de la tele de la oficina | — | none | `modules/virtual-office/src/capabilities/impl/tvChannels.ts` |
| `office.tool.open` | 1.0.0 | beta | Abre una ventana flotante de la oficina (radio, web, navegador KELO, tele) | `office:ui` | local | `modules/virtual-office/src/capabilities/impl/openTool.ts` |

| `academy.catalog.search` | 1.0.0 | beta | Búsqueda/paginación del catálogo | — | none | `site/academy/capability-impl.mjs` |
| `academy.assess.answer` | 1.0.0 | beta | Evaluación objetiva local | — | none | `site/academy/capability-impl.mjs` |
| `academy.review.record` | 1.0.0 | beta | Progreso y repaso espaciado | — | none | `site/academy/capability-impl.mjs` |
