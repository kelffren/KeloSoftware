# KELO: cambios sobre remote-browser (Apache-2.0)

Este directorio es una copia ("vendoring") de <https://github.com/mystxcal/remote-browser>, licencia Apache-2.0.

- **Commit upstream fijado:** `2c9fb2a8ba89def4f655bccc7739bb598e95a740` (ver `UPSTREAM_COMMIT`).
- `LICENSE` y `NOTICE` son idénticos a los de upstream. No se editan.
- Los archivos de upstream modificados llevan al inicio un aviso `KELO NOTICE` (Apache-2.0 §4(b)).
- No se copió `.github/` de upstream. El `.gitignore` añade `dist-embed/`.

## Archivos nuevos (KELO)
- `packages/gateway/src/kelo/`: `config.ts`, `url-policy.ts`, `egress-guard.ts`, `limits.ts`, `idle.ts`, `reset.ts`, `broker.ts`, `url-policy.test.ts`, `kelo.test.ts`.
- `packages/{gateway,agent,protocol}/vitest.config.ts`.
- `packages/viewer/src/kelo/`: `asset-rewrite.ts`, `embed-options.ts`, `init.ts`, `boot.tsx`, `kelo.test.ts`; `packages/viewer/{embed.html,vite.embed.config.ts}`.
- `scripts/build-office-viewer.sh`, `compose.kelo.yml`, `kelo.env.example`, `e2e/` (`embed-e2e.mjs`, `stack.mjs`, `fixture-page.html`), `README.es.md`, este archivo.
- Fuera de este directorio: `modules/virtual-office/server/remote-browser.mjs`, `src/remoteBrowser/`, `public/remote-browser/viewer/` (build commiteado), `tests/remote-browser*.test.mjs`.

## Archivos de upstream modificados (con aviso KELO NOTICE)
- `packages/gateway/src/main.ts`: modo embed (broker, guardia de salida, límite de pestañas, idle reaper, reset, `authorizeUpgrade` y `handleProtocols`).
- `packages/gateway/src/ws/server.ts`: opción `handleProtocols`.
- `packages/gateway/src/browser/launch.ts`: expone el evento `Fetch.requestPaused`.
- `packages/viewer/src/app.tsx`: prop opcional `embed`, fábrica de socket, reescritura de URLs de assets.
- `packages/viewer/package.json`: script `build:embed`.

## Archivos del office modificados
`server/index.mjs` (mensaje `browser:open`, proxy `/rb`), `src/useOffice.ts`, `src/VivoScene.tsx`, `src/App.tsx`.
