# KELO Capabilities (catálogo)
Catálogo verificado por el Guardian (`scripts/evergreen/validate-manifests.mjs`): toda capacidad registrada debe aparecer aquí con su id entre acentos graves. Guía para añadir una: [guía](KELO-EVERGREEN-GUIA-CAPACIDADES.md).

| id | versión | estado | qué hace | permisos | efectos | implementación |
|---|---|---|---|---|---|---|
| `ai.generate` | 1.0.0 | beta | Genera texto con el proveedor disponible (adaptadores `local-template`, `openai-compatible`) con fallback | `ai:generate` | none | `packages/kelo-core/src/capabilities/ai-generate.impl.js` |
| `office.radio.search` | 1.0.0 | stable | Busca emisoras en Radio Browser (HTTPS, caché, espejos) | `net:radio-browser` | none | `modules/virtual-office/src/capabilities/impl/radioSearch.ts` |
| `office.web.normalize-url` | 1.0.0 | stable | Convierte la barra de direcciones en URL http(s) segura o búsqueda | — | none | `modules/virtual-office/src/capabilities/impl/normalizeUrl.ts` |
| `office.tv.channels` | 1.0.0 | stable | Lista/filtra los canales IPTV de la tele de la oficina | — | none | `modules/virtual-office/src/capabilities/impl/tvChannels.ts` |
| `office.tool.open` | 1.0.0 | beta | Abre una ventana flotante de la oficina (radio, web, navegador KELO, tele) | `office:ui` | local | `modules/virtual-office/src/capabilities/impl/openTool.ts` |
| `office.voice.speak` | 1.0.0 | beta | Lee en voz alta un mensaje/texto con `@kelo/voice` (voz del navegador; KELO TS como proveedor enchufable) | `office:audio` | local | `modules/virtual-office/src/capabilities/impl/voiceSpeak.ts` |
| `office.voice.stop` | 1.0.0 | beta | Detiene la lectura en voz alta | `office:audio` | local | `modules/virtual-office/src/capabilities/impl/voiceStop.ts` |

| `academy.catalog.search` | 1.0.0 | beta | Búsqueda/paginación del catálogo | — | none | `site/academy/capability-impl.mjs` |
| `academy.assess.answer` | 1.0.0 | beta | Evaluación objetiva local | — | none | `site/academy/capability-impl.mjs` |
| `academy.review.record` | 1.0.0 | beta | Progreso y repaso espaciado | — | none | `site/academy/capability-impl.mjs` |
| `academy.practice.build` | 1.0.0 | beta | Mezcla determinista de examen y opciones | — | none | `site/academy/capability-impl.mjs` |
| `academy.practice.grade` | 1.0.0 | beta | Calificación de instantánea local | — | none | `site/academy/capability-impl.mjs` |
| `academy.learning.achievements` | 1.0.0 | beta | Rachas, medallas y rutas terminadas | — | none | `site/academy/capability-impl.mjs` |
| `academy.rubric.score` | 1.0.0 | beta | Puntuación de criterios | — | none | `site/academy/capability-impl.mjs` |
| `academy.author.validate` | 1.0.0 | beta | Validación de borrador local | — | none | `site/academy/capability-impl.mjs` |
| `academy.media.track` | 1.0.0 | beta | Intervalos únicos de reproducción | — | none | `site/academy/capability-impl.mjs` |
| `academy.tutor.context` | 1.0.0 | beta | Borrador de consulta contextual, sin envío | — | none | `site/academy/capability-impl.mjs` |
| `academy.tutor.guide` | 1.0.0 | beta | Guía de recuperación activa local | — | none | `site/academy/capability-impl.mjs` |
| `visual.asset.get` | 1.0.0 | beta | Lista o resuelve un recurso visual autorizado | — | none | `packages/kelo-visual/src/capability-impl.mjs` |
| `visual.license.get` | 1.0.0 | beta | Licencia, atribución y hash de un recurso visual | — | none | `packages/kelo-visual/src/capability-impl.mjs` |

| `academy.conversation.start` | Crear sesión del laboratorio local KELO Call | Beta |
| `academy.conversation.turn` | Resolver turno determinista con memoria contextual | Beta |
| `academy.conversation.report` | Informe de objetivos explícitos, sin certificación | Beta |
