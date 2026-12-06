# KELO Cinematic Engine
Reusable scene playback for Academy. Import `mountCinema(parent, {scenes,onComplete,onExit,muted})` from src/player.mjs and supply reviewed scene objects as in src/engine.mjs. No dependency on the temporary reference directory, no paid API, no tracking. Each action gates progression, with retry, accessible buttons/range and motion/audio controls.
- `src/neural-animation.mjs`: adapted Concept Canvas MIT animation.
- `src/assets`: extracted Motion Canvas icons; permanent and synced to Pages.
- Reuses existing permanent `@kelo/assets` (trophy) and `@kelo/visual` (Kenney CC0 audio), without copying duplicates.
- Run `node scripts/sync-kelo-shared.mjs` then `node --test tests/academy-cinematic.test.mjs`. Serve `site` over HTTP, open Academy → Fundamentos de inteligencia artificial → Introducción a IA.
- If audio is blocked by autoplay, interact first or remain muted; reduced motion pauses animation. Physical mobile performance and pedagogy are not yet validated.
