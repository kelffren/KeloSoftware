# @kelo/ui
Framework-free UI components for KELO surfaces (vanilla DOM + CSS, zero dependencies), harvested from the reference lab `Tecnologías para Despiezar/` and re-themed to KELO tokens. Public interface: `src/index.js` (+ `src/tokens.css`, `src/scope.css`, `src/ui.css`).

| Component | Harvested from | License |
|---|---|---|
| `avatar`, `initials`, `avatarColor` (FNV-1a stable colour) | Euron Open LMS `packages/ui/src/lib/avatar.ts` | MIT |
| `skeleton`, `skeletonText`, `spinner`, `emptyState`, `badge`, `countBadge` | Euron Open LMS `packages/ui/src/components/*` | MIT |
| `courseCover`, `courseCard`, `continueHero`, `progressBar`, `progressRing` (conic), `statChip`, `statusPill`, `footerNav`, tone covers | Headless LMS `apps/student/src/components/{primitives,dashboard,player}`, `lib/covers.ts` | MIT |
| `segmentedProgress` (one segment per lesson), status → badge mapping, `loaderWithTextSequence` | Mentingo `CourseProgress.tsx`, `Badges/ProgressBadge.tsx`, `LoaderWithTextSequence.tsx` | MIT |
| `segmentedControl` (scrollable pill tabs, thumb-sized targets, accent indicator) | Headless LMS `segmented-control.tsx` + Paper LMS `MobileBottomNav.jsx` | MIT |

| `greeting`, `avatarStack`, `countUp`, `liveCounter`, `presencePill`, `activityFeed`, `backdrop`, `brandPanel`, `toolCard` (community / "alive" components; empty input → `null` so callers show honest empty states, never invented data; count-up is instant under reduced motion) | Euron Open LMS avatar group; Euron Multi-Tenant `BespokeAccountingHero`, console activity feed, `AuthBrandPanel`, onboarding `onb-*` scene | MIT |

| `lessonNode`, `pathOffset`, `optionCard`, `heartsMeter`, `xpChip`, `questCard`, `leaderboardRow`, `celebrate` (game / KeloLingo components; locked nodes disabled; confetti skipped under reduced motion) | sanidhyy/duolingo-clone `lesson-button.tsx`, `card.tsx`, `user-progress.tsx`, `quests.tsx`, leaderboard page, finish-screen confetti | MIT |

Nothing is copied verbatim: the originals are React/Tailwind; these are re-implemented as DOM builders with `ku-` classes. Upstream URL/SHA and licenses: `NOTICE.md`, `licenses/`. Icons and illustrations live in `@kelo/assets`; animations in `@kelo/motion`.

```js
import '…/kelo-motion/src/motion.css'; import '…/kelo-ui/src/tokens.css'; import '…/kelo-ui/src/ui.css';
import { courseCard, segmentedControl, progressRing, emptyState } from '…/kelo-ui/src/index.js';
```
Used by: KELO Academy (`site/academy`), KeloLingo (`site/lingo`) and the main shell (login and Inicio) — via the synced copy in `site/shared/`. `scope.css` scopes the tokens to `.ku-scope` (add `.ku-light` to pin the light theme) for pages that already have their own styles. Tests: `npm test` (pure logic + DOM builders on a minimal fake DOM); browser smoke in `tests/academy-browser.py`.
