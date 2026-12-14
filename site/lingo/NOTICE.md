# NOTICE — KeloLingo
KeloLingo re-implements the features, screens and animations of **Lingo** — [sanidhyy/duolingo-clone](https://github.com/sanidhyy/duolingo-clone) @ `d55da9588f92f08b3c704bd7efbf0bf131c0e5ca`, MIT License © 2024 Sanidhya Kumar Verma (full text: `LICENSE-DUOLINGO-CLONE-MIT.txt`). Reference snapshot: `Tecnologías para Despiezar/lingo/`.

| Upstream | KeloLingo |
|---|---|
| `constants.ts` (MAX_HEARTS 5, POINTS_TO_REFILL 10, QUESTS) | `engine.mjs` |
| `actions/challenge-progress.ts`, `actions/user-progress.ts` (upsert progress, reduce/refill hearts, practice rules) | `engine.mjs` (`answerCorrect`, `answerWrong`, `refillHearts`) |
| `db/queries.ts` (course progress, active lesson, lesson percentage) | `engine.mjs` (`coursePath`, `lessonPercent`) |
| `app/(main)/learn/*` (unit banner, zig-zag lesson buttons, Start bubble, progress ring) | `ui.mjs` + `@kelo/ui` `lessonNode` |
| `app/lesson/*` (quiz flow, header, footer, option card with shortcuts, question bubble, result cards, confetti) | `ui.mjs` + `@kelo/ui` `optionCard`, `heartsMeter`, `celebrate` |
| `app/(main)/{courses,quests,leaderboard,shop}`, `components/{quests,promo,user-progress}` | `ui.mjs` + `@kelo/ui` `questCard`, `leaderboardRow`, `xpChip` |
| `components/modals/{exit,hearts,practice}-modal.tsx` | `ui.mjs` (`makeModals`) |
| `app/admin/*` (react-admin CRUD) | `ui.mjs` (`drawAuthor`, local and exportable) |

Code was rewritten (React/Next/Tailwind → plain ESM DOM + KELO tokens); nothing is copied verbatim.

**Recursos visuales:** el importador ya no descarta todos los SVG. `@kelo/visual` publica los SVG que la política marca como Kenney CC0 (personajes, mascota, corazón, puntos y el resto de la interfaz) y las banderas Flagpack MIT. `github.svg` no se publica (marca). `us.svg` no existe en el SHA fijado: la bandera de Estados Unidos es un dibujo KELO. Los wav/mp3 siguen fuera: el README upstream acredita Freesound y ElevenLabs, y esa licencia no es la MIT del código. Los efectos son síntesis original descrita por `getSoundEffect`. Vocabulario de objetos, comida, animales, herramientas y lugares: ilustraciones CC-BY de game-icons.net (`vocab.*`), no emojis. Atribución completa: `packages/kelo-visual/NOTICE.md`.

## v6 · Recursos visuales y de sonido propios (2026-12-14)

Todo lo añadido en la v6 es **original de KELO**, sin muestras ni arte de terceros:

| Recurso | Archivo | Origen / licencia |
|---|---|---|
| Efectos de sonido (21: 14 de la v4 reescritos + press, release, unlock, star, xpTick, pop, locked) | `sounds.mjs` | Síntesis WebAudio en tiempo real (marimba y campana de cristal con parciales aditivos, ruido filtrado para clic y barrido). 0 bytes de audio descargado. Código KELO. |
| Elenco de personajes SVG: Kelito (diamante guía), Chispa (llama de la racha), Cofre | `cast.mjs`, `juice.css` | Dibujados a mano en SVG para KELO; animación CSS (idle, talk, cheer, sad, think; cofre locked/ready/open). Código KELO. |
| Mapa del camino (nodos 3D, curva, banner de unidad), botones con rebote, confeti, +XP flotante, cofre que se abre | `render.mjs`, `fx.mjs`, `juice.css` | CSS/SVG/Web Animations propios. Paleta KELO (#263D30, #B59A69, #FAF6ED, #B45A32, #2F6F6A). |

No se copió, calcó ni descargó ningún recurso de Duolingo ni de otras marcas: los personajes, nombres, formas y sonidos son distintos. La estructura (camino serpenteante, botones con sombra inferior, celebraciones) es una convención de UX común a las apps de idiomas y no está protegida.
