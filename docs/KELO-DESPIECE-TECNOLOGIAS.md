# Despiece de «Tecnologías para Despiezar» (2026-12-05 UTC)
Inventario completo del laboratorio y qué se integró. Las copias del laboratorio se conservan (ver condiciones en [KELO-ACADEMY-SOURCES.md](KELO-ACADEMY-SOURCES.md)); el runtime no importa nada de esa carpeta.

| Tecnología | Licencia | Lenguaje | Estado | Pieza KELO / motivo |
|---|---|---|---|---|
| MeloTTS | MIT | Python | Integrado | Troceado de frases portado a `packages/kelo-voice` (salida idéntica al Python, prueba dorada). Motor completo vía `modules/kelo-ts`, enchufable con `createSynthesisProvider`. |
| OpenVoice | MIT | Python | Parcial | Ya en `modules/kelo-ts/engine.py` con consentimiento. Imágenes = diagramas, sin valor visual. |
| Euron Open LMS | MIT | TS/React | Integrado (visual) | Animaciones y curvas → `packages/kelo-motion`. Paleta no copiada (identidad KELO). Lógica ya en Academy. |
| Euron Multi-Tenant, Headless LMS, Mentingo, Paper LMS | MIT | TS/Go | Ya integrados | Lógica en Academy (fases 1–2). Sus animaciones son equivalentes (acordeón) o demo; sin recursos visuales con derechos verificados. |
| EmbedPDF | Apache-2.0 (paquetes) + otras | TS | Aplazado | Requiere dependencias npm y motor PDFium WASM grande; rompería el presupuesto de bundle si no se aísla. Próximo paso: visor PDF como capacidad perezosa propia. |
| pdfcraft-rust | MIT/Apache-2.0 | Rust/egui | Omitido | App de escritorio Rust sin encaje en la pila web. Sus 96 iconos son Lucide, ya disponibles vía `lucide-react`. |

## Integración en la oficina virtual
- `@kelo/motion`: `main.tsx` (CSS), `FloatingWindow.tsx` (pop-in), `tools/ToolSlot.tsx` (shimmer), `chat/ChatView.tsx` (slide-up).
- `@kelo/voice`: capacidades `office.voice.speak` y `office.voice.stop` (perezosas, permiso `office:audio`), botón «Escuchar» en cada mensaje del chat.

## Valor y límites
Sin gasto, proveedor ni servicio nuevo; voz del navegador gratuita. Beneficio: accesibilidad (lectura de mensajes), coherencia visual y piezas reutilizables por otros módulos. KPI: reutilización de paquetes, mensajes escuchados. Riesgo: disponibilidad de voces en español por dispositivo. Compatibilidad constitucional: función gratuita, código accesible, licencias MIT conservadas.

## Fase 2 · cosecha visual real (2026-12-05)
Rediseño de KELO Academy con piezas cosechadas de la carpeta. Nada AGPL ni de licencia dudosa se copió; todo está reescrito en código propio (DOM + CSS) con atribución y licencias en cada paquete.

| Paquete | Qué trae | De dónde | Dónde se usa |
|---|---|---|---|
| `@kelo/motion` (+12 animaciones, 20 en total) | `spin`; `pulse-dot`; `shimmer-sweep`, `progress-sweep`, `text-shimmer`; `orbit`, `breathe`, `halo-pulse`, `float`, `wave`, `equalizer`, `question-fade` | Euron Open LMS (spinner), Headless LMS (`pulseDot`), Mentingo (`shimmer-sweep-45deg`, `evaluation-progress`, `loading-text-shimmer`), Euron Multi-Tenant (`onb-*`, `notfound-*`, `muEq`, `questionFade`) | spin en cargadores; pulse-dot en el estado del tutor; shimmer-sweep en el banner de Explorar y el «Continuar»; progress-sweep al identificar un archivo en Multimedia; text-shimmer en el texto de carga inicial; orbit en el banner; breathe en el logo; halo-pulse y wave en el tutor; float en las ilustraciones; equalizer en el reproductor; question-fade en la pregunta del quiz; fade-in/fade-out en la guía del tutor y la carga; slide-in-left/right al pasar de lección |
| `@kelo/assets` | 75 iconos (40 Lucide ISC de pdfcraft, 29 Tabler-style de EmbedPDF, 17 propios) y 7 ilustraciones propias | pdfcraft-rust, EmbedPDF (solo geometría de iconos; nada de su visor ni servidor) | pestañas, tarjetas, medallas, estados vacíos, tutor |
| `@kelo/ui` | avatar con color estable, skeleton, spinner, estado vacío, badge, chips de estadística, barra y anillo de progreso, progreso por lección, pestañas deslizables, portada y tarjeta de curso, héroe «Retoma donde lo dejaste», medalla, navegación de pie, loader con texto en secuencia | Euron Open LMS, Headless LMS, Mentingo, Paper LMS (solo idea de diseño) | toda la Academia |

`site/shared/` es la copia publicable de los tres paquetes (GitHub Pages solo publica `site/`); `node scripts/sync-kelo-shared.mjs` la regenera y un test avisa si se desvía. Otro test exige que cada animación del catálogo se use en alguna pantalla.

## Fase 3 · interfaz principal y login «vivos» (2026-12-05)
Mismo enfoque aplicado al shell de KeloSoftware (Inicio, navegación, tarjetas de Herramientas, cabecera) y al login. Las ventanas siguen flotantes y redimensionables; no se tocó su comportamiento. El flujo de Supabase (llamadas, redirecciones, sesión) no cambió: `site/live.js` solo decora el login y observa el botón y el texto de estado.

| Pieza | De dónde | Dónde se usa |
|---|---|---|
| `@kelo/ui` comunidad: `greeting`, `avatarStack`, `countUp`/`liveCounter`, `presencePill`, `activityFeed`, `backdrop`, `brandPanel`, `toolCard` | Euron Open LMS (grupo de avatares), Euron Multi-Tenant (`BespokeAccountingHero` contador, feed de actividad de la consola, `AuthBrandPanel`, escena `onb-*`), todo MIT y reescrito | Inicio (`site/core/community-home.js`), login (`site/live.js`) |
| `@kelo/ui/src/scope.css` | tokens propios bajo `.ku-scope` (`.ku-light` fija el tema claro) | `site/index.html` |
| `@kelo/assets` icono `users` (propio) | dibujo KELO | contadores y panel de comunidad |
| `@kelo/motion` `breathe`, `float`, `halo-pulse`, `orbit`, `shimmer-sweep`, `pulse-dot` | ya cosechadas en fase 2 | fondo animado del login e Inicio, punto de salud, skeleton |

Datos de comunidad, solo reales: equipo, actividad y solicitudes vienen del RPC `kelo_home` que ya usaba la app; «lecciones dominadas» viene del progreso local de la Academia en este navegador (y se rotula así); el panel del login muestra el tamaño real del catálogo de la Academia. Sin datos → «Sé el primero» o estado vacío. No se inventan usuarios ni cifras; no hay datos nuevos recogidos. Movimiento reducido respetado (contador instantáneo, sin animación). Prueba: `tests/shell-layout.py` (390×844 y 1280×800, sin recorte, error visible, `aria-busy`, Inicio desde `kelo_home` simulado).

## Motor visual (2026-12-05)

`scripts/visual/policy.mjs` clasifica cada archivo. El importador ya no trata «la carpeta existe» como importación completa y ya no descarta todos los SVG: copia solo Kenney CC0 y Flagpack MIT desde el snapshot Lingo. El audio sigue fuera (Freesound / ElevenLabs, licencia por archivo desconocida). `github.svg` no se publica. La biblioteca `@kelo/visual` alimenta KeloLingo y la práctica visual de Academy. Ver [KELO-VISUAL-ENGINE.md](KELO-VISUAL-ENGINE.md).

## Fase 4 · KeloLingo (2026-12-05)
Puerto de Lingo (sanidhyy/duolingo-clone @ d55da958, MIT) a un módulo estático evergreen en `site/lingo/`, con ventana flotante como la Academia y pestaña en Academy. React/Next/Clerk/Stripe/Drizzle se reescribieron en ESM + DOM + tokens KELO. El progreso vive en este navegador (modo invitado, aviso en pantalla); no hay pagos.

| Pieza | De dónde | Dónde se usa |
|---|---|---|
| Motor: vidas (máx. 5), recarga 10 XP, +10 XP por acierto, misiones, práctica | `constants.ts`, `actions/challenge-progress.ts`, `actions/user-progress.ts`, `db/queries.ts` | `site/lingo/engine.mjs` |
| `@kelo/ui` juego: `lessonNode`, `optionCard`, `heartsMeter`, `xpChip`, `questCard`, `leaderboardRow`, `celebrate` | `lesson-button.tsx`, `card.tsx`, `quests.tsx`, leaderboard, confetti de la pantalla final | Inicio de ruta, lección, misiones, ranking |
| Mascota (3 gestos), 6 personajes, 2 banderas | dibujo KELO (los SVG y audios de `public/` no se importaron: derechos no revisados) | `site/lingo/art.mjs`, `@kelo/assets` |
| Sonidos de acierto/error/cierre y pronunciación | Web Audio y síntesis del navegador (no se copiaron wav/mp3) | `site/lingo/sounds.mjs` |

Cursos semilla propios: Inglés desde cero (6 lecciones), Fonética del inglés americano (las 4 lecciones del primer KeloLingo, con migración de `kelo-lingo-v1`) y Atención al cliente KELO (3 lecciones). La clasificación solo muestra al aprendiz local. Pro es un interruptor gratuito, sin pagos. Autoría local con export/import JSON. Atribución: `site/lingo/NOTICE.md`.

## Arte 3D de la Academia (t55u)
Siete ilustraciones raster propias (auriculares, megáfono, robot, marketing, hucha, portátil, datos) generadas para KELO, con fondo transparente y ≤ 24 KB cada una, en `packages/kelo-assets/src/art/`. No proceden de ninguna carpeta de despiece ni se recortaron de la maqueta.
