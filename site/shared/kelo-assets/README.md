# @kelo/assets
Visual assets as inline SVG, zero dependencies, `currentColor` so they follow KELO tokens and dark mode.
- **75 icons** — `svgIcon(name, { size })` (DOM) / `iconMarkup(name)` (string). Aliases for Academy: `explore`, `learning`, `review`, `achievements`, `author`, `media`, `tutor`, `done`, `locked`, `next`, `previous`…  `iconOrigin(name)` says where an icon came from (`lucide`, `tabler/embedpdf`, `kelo`).
- **Illustrations** — `illustrationElement('empty-library' | 'trophy' | 'lesson-done' | 'tutor' | 'mascot' | 'mascot-sad' | 'mascot-cheer')`, own-drawn, KELO-teal.
Sources, SHAs and licences: `NOTICE.md`, `licenses/`. Used by `@kelo/ui` and the Academy window. Tests: `npm test`.
