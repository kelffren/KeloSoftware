# KELO Cinematic Interactive Engine — beta
## Start in 60 seconds
Open Academy → Fundamentos de inteligencia artificial → Introducción a IA. The pilot launches instead of plain Markdown; “Salir / lectura” preserves the original lesson, license, notes and quiz. Seven reviewed micro-scenes require actions (sensor, classification, decisions, live neuronal input, final assessment). Each correct response produces visual/audio feedback. The learner controls pace and can mute or pause motion; 3–8 seconds per action is a design target, not a forced timer or measured retention metric.

## Permanent vs temporary
- `packages/kelo-cinematic/src/`: renderer, scene state, adapted animation, two preserved SVGs. `site/shared/kelo-cinematic/`: synchronized static distribution, including notices.
- Existing `packages/kelo-visual/src/audio/` and `packages/kelo-assets/src/`: CC0 feedback sounds and KELO trophy reused directly, no redundant copies.
- `docs/KELO-CINEMATIC-ASSET-INVENTORY.json`: exact commits, original paths, SHA256 for every approved/adapted/reused asset. Pending candidates stay unshipped (including Howler demo tracks); Three.js lensflare noncommercial resources explicitly excluded.
- `node scripts/cinematic-assets.mjs <cloned-source-root>`: inventories four pinned clones, extracts only explicitly reviewed SVGs. No upstream code runs. No source deletion. Clone snapshots were inspected locally; not imported into production or committed as full repositories.
- No runtime import from the source snapshots. Deletion of “Tecnologías para Despiezar” is a future explicit maintenance action; never delete it before auditing other modules.

## Evidence
Run `node --test tests/academy-cinematic.test.mjs tests/academy.test.mjs` (54 passing locally after the Cinematic English integration; see below). `python tests/academy-cinematic-browser.py` exercises the full AI journey at 390px; local Python/Playwright is missing, so CI remains the browser authority. The existing reader renders Markdown tables through safe text nodes.

## Cinematic English in Academy (2026-12-06 UTC)
- Entry: Academy → Explorar → Serie interactiva → El cliente que entra. The episode page `site/academy/cinematic-english/index.html` loads `site/academy/engine.mjs` and shares the same guest state (`kelo-academy-guest-v1`) instead of keeping a parallel progress store.
- Pure state: `recordEpisode`, `reviewPhrase`, `duePhrases`, `phraseId` and `EPISODE_XP` in `site/academy/engine.mjs`. A passed episode grants +10 Academy XP once; retries keep the best grade/meter and never duplicate XP or phrases. Earned phrases enter the existing 1/2/4/8…30-day review.
- UI: `site/academy/app.mjs` lists played episodes in Mi aprendizaje, mixes due phrases into Repasar with an active-recall card, and counts phrase reviews in the bell. `site/academy/explore.mjs` shows episode status, best grade and phrase count. The player's result panel says whether XP was awarded or already counted, and links back to Academy.
- Evidence 2026-12-06 UTC: `node --test tests/academy.test.mjs` 54/54 PASS; `node --test tests/academy-explore.test.mjs` 6/6 PASS; ad-hoc headless Chrome CDP journey PASS (15 scenes, 12 phrases, +10 XP once across two runs, phrase card reviewed and rescheduled to the next day). CI/Pages and physical iPhone remain pending.
- Current limit: the player still keeps its inline script. `episodio-01.json` is the reviewed pilot data (14 scenes) while the inline player has 15 steps, so do not claim new episodes are data-only yet. Unifying the renderer to read the JSON is the next step, followed by season 1 production.
- Free, no new service or API; 80/20 unchanged. Local state remains manipulable and is not a verified certificate.

## Cinematic English en KELO Learn (2026-12-08)
- Las 14 escenas de `episodio-01.json` se juegan también como lección del Entrenamiento: `python3 scripts/build-kelo-cinematic-lessons.py` genera `site/academy/learn/lessons/en-cine-ep01.json` con el tipo `cinematic-scene` (cuenta atrás de `segundos`, consecuencia de la historia al fallar, frase ganada al acertar, audio del diálogo y de las opciones). Los textos salen del JSON del episodio; el reproductor inline de `cinematic-english/index.html` no cambia.
- XP único: `learningStats` suma Academy + series (`EPISODE_XP`) + Entrenamiento (`learnXp`). Nada se migra ni se borra del estado guardado (`kelo-academy-guest-v1`); un estado previo sin `learn` sigue dando el mismo XP.
- Prueba: `tests/kelo-learn-cinematic.test.mjs` y `tests/learn-cinematic-browser.py`.

## Commercial hypothesis
Learners and prospective teachers: faster active learning, better differentiation and Academy retention. Free local pilot, no APIs, no subscription or new service. Constitution 80/20 unchanged. KPI: interaction interval, first-scene completion, correct answers, transfer/retention, load time, dropped frames; no measured commercial results. Risks: device performance, content quality, user fatigue, external asset licensing. No production activation or billing approved here.

- 2026-12-06 UTC: corrected Chromium mobile journey (390px) and existing Academy browser suite PASS in [Modular checks 47598484442](https://github.com/kelffren/KeloSoftware/actions/runs/47598484442). Agent Ledger and 52 unit tests PASS. Physical iPhone and release still pending; PR #108.
