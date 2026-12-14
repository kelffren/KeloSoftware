# KELO Time Rush · pruebas y CI

## Cómo correr las pruebas (local, sin instalar nada)
```
npm run test:time-rush
```
Ejecuta `tests/rpg*.test.mjs` (fases 1-5B), `tests/pvp-*.test.mjs` (motor, combate, Pelea viva, etc.) y `tests/time-rush*.test.mjs` (motor, lectura, lista blanca de API). Node >= 22. No usa `node --test` sin carpeta: eso recorre `Tecnologías para Despiezar/` y da miles de falsos fallos.

## Workflow de GitHub Actions: pendiente de añadir a mano
El token de `gh` de los agentes **no tiene el scope `workflow`**, así que no se puede empujar nada a `.github/workflows/`. La plantilla lista está en `docs/ci/time-rush-checks.yml`. Para activarla:
1. Copiar `docs/ci/time-rush-checks.yml` a `.github/workflows/time-rush-checks.yml` (desde la web de GitHub o con un token con scope `workflow`).
2. Opcional: exigir el check «Time Rush checks» en la protección de `main`.
Hasta entonces, `inbox-ci.yml` solo corre los tests `rpg*` y ningún workflow corre los de PvP/Time Rush.

## Los 4 fallos de `tests/pvp-kelffren.test.mjs` (resueltos)
Eran **desajuste del test, no regresión del juego**: el diseño evolucionó desde la «sombra» (filtro CSS sobre Kelffren) a un **Retador** propio (PRs de Muse del 10-12 dic) y el test conservaba los nombres viejos. Se actualizaron las aserciones, manteniendo la regla ética (el rival nunca se ríe cuando tú fallas):
- Pools `sombraContenida/sombraFallo` → `retadorContenida/retadorFallo` (los usa `pvp-kelffren.mjs:75-76`).
- `EXP_BUILD` ya no empieza por `'pelea-'` → se exige cualquier versión visible.
- CSS: escenario único `.pvp-arena` (`.mirrored`, `.close`, `.race .pvp-fighter`); sin `.kf-shadow`/`.pvp-shadowtag`; el bloque `prefers-reduced-motion` que reduce `.pvp-fighter` ya no es el último.
- Cámara lenta del golpe final: ahora es un pulso de escala (`slowmo`, 900 ms), no `playbackRate = 0.5`; pausa con pestaña oculta vía `document.hidden`.
