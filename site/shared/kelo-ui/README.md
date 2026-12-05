# @kelo/ui
Framework-free UI components for KELO surfaces (vanilla DOM + CSS, zero dependencies), harvested from the reference lab `Tecnologías para Despiezar/` and re-themed to KELO tokens. Public interface: `src/index.js` (+ `src/tokens.css`, `src/ui.css`).

| Component | Harvested from | License |
|---|---|---|
| `avatar`, `initials`, `avatarColor` (FNV-1a stable colour) | Euron Open LMS `packages/ui/src/lib/avatar.ts` | MIT |
| `skeleton`, `skeletonText`, `spinner`, `emptyState`, `badge`, `countBadge` | Euron Open LMS `packages/ui/src/components/*` | MIT |
| `courseCover`, `courseCard`, `continueHero`, `progressBar`, `progressRing` (conic), `statChip`, `statusPill`, `footerNav`, tone covers | Headless LMS `apps/student/src/components/{primitives,dashboard,player}`, `lib/covers.ts` | MIT |
| `segmentedProgress` (one segment per lesson), status → badge mapping, `loaderWithTextSequence` | Mentingo `CourseProgress.tsx`, `Badges/ProgressBadge.tsx`, `LoaderWithTextSequence.tsx` | MIT |
| `segmentedControl` (scrollable pill tabs, thumb-sized targets, accent indicator) | Headless LMS `segmented-control.tsx` + Paper LMS `MobileBottomNav.jsx` | MIT |

Nothing is copied verbatim: the originals are React/Tailwind; these are re-implemented as DOM builders with `ku-` classes. Upstream URL/SHA and licenses: `NOTICE.md`, `licenses/`. Icons and illustrations live in `@kelo/assets`; animations in `@kelo/motion`.

```js
import '…/kelo-motion/src/motion.css'; import '…/kelo-ui/src/tokens.css'; import '…/kelo-ui/src/ui.css';
import { courseCard, segmentedControl, progressRing, emptyState } from '…/kelo-ui/src/index.js';
```
Used by: KELO Academy window (`site/academy`, via the synced copy in `site/shared/`). Tests: `npm test` (pure logic + DOM builders on a minimal fake DOM); browser smoke in `tests/academy-browser.py`.
