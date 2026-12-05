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

**Not imported:** `public/*.svg` (mascot, characters, flags, icons) and `public/*.wav|mp3` (sounds and voices) were excluded by the importer as unreviewed visual/audio rights, so they were not copied. KeloLingo uses its own drawings (`art.mjs`, `@kelo/assets` mascot illustrations), synthesised Web Audio cues and the browser's speech synthesis (`sounds.mjs`). Clerk, Drizzle/Neon and Stripe are replaced by local per-browser progress and a free, non-payment «Pro de prueba» switch.
