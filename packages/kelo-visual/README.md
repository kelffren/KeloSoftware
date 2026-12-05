# @kelo/visual

Biblioteca visual de KELO. Pides un recurso por **identificador**, no por la ruta del repositorio original. El markup entra por grupos (`characters`, `chrome`, `vocab`) solo cuando haces preload: abrir Academy no descarga los SVG.

## Ejemplo

```js
import { preloadPractice, getIllustration, getAssetLicense, getSoundEffect } from '@kelo/visual';
await preloadPractice();
getIllustration('lingo.character.man');          // SVG autorizado (Kenney, CC0)
getAssetLicense('vocab.apple');                  // CC-BY, game-icons
getSoundEffect('lingo.sfx.correct');             // síntesis propia; el wav upstream no se publica
```

En el navegador de Pages la copia vive en `site/shared/kelo-visual/` (`node scripts/sync-kelo-shared.mjs`).

## Qué hace cada función

| Función | Devuelve |
|---|---|
| `preloadPractice()` / `preloadGroup(nombre)` | Promesa. Carga solo ese grupo. |
| `getVisualAsset(id)` | Metadatos + markup ya cargado. |
| `getIllustration(id)` | String SVG. |
| `illustrationElement(id, etiqueta, document)` | Nodo listo para insertar. |
| `getAnimation(id)` | Descripción de la transición (`button-press`, `answer-correct`, `celebrate`). |
| `getSoundEffect(id)` | Notas del sustituto sintetizado. No hay wav/mp3 copiados. |
| `getVisualComponent('picture-choice')` | `{ mount(parent, {prompt, options, onPick}) }`. |
| `getTheme('lingo')` / `getDesignTokens('lingo')` | Tokens del botón 3D y de acierto/error. |
| `getAssetLicense(id)` | Licencia, atribución, repo, commit, hash. |

## Regenerar

```bash
node scripts/visual-extract.mjs --source <escenario> --out packages/kelo-visual
node scripts/sync-kelo-shared.mjs
node --test tests/visual-extract.test.mjs
```

El escenario tiene `sanidhyy-duolingo-clone/` y `game-icons/`. El extractor no descarga de la red. La política está en `scripts/visual/policy.mjs`: una MIT de código no autoriza ilustraciones, marcas ni audio.

## Errores frecuentes

- `no está en memoria`: falta `await preloadPractice()`.
- Un SVG nuevo no aparece: no está en la lista de `policy.mjs` o su id no está mapeado en `extract.mjs`. No lo copies a mano al catálogo.
- No sustituir un recurso `unknown` por un emoji. O se autoriza con evidencia o se dibuja uno original y se marca `authorization: "original"`.
