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
Run `node --test tests/academy-cinematic.test.mjs tests/academy.test.mjs` (52 passing locally). `python tests/academy-cinematic-browser.py` exercises the full journey at 390px; local Chromium executable is missing, so browser verification and deployment remain pending. The existing reader renders Markdown tables through safe text nodes.
## Commercial hypothesis
Learners and prospective teachers: faster active learning, better differentiation and Academy retention. Free local pilot, no APIs, no subscription or new service. Constitution 80/20 unchanged. KPI: interaction interval, first-scene completion, correct answers, transfer/retention, load time, dropped frames; no measured commercial results. Risks: device performance, content quality, user fatigue, external asset licensing. No production activation or billing approved here.

- 2026-12-06 UTC: corrected Chromium mobile journey (390px) and existing Academy browser suite PASS in [Modular checks 47598484442](https://github.com/kelffren/KeloSoftware/actions/runs/47598484442). Agent Ledger and 52 unit tests PASS. Physical iPhone and release still pending; PR #108.
