# KELO Visual Extraction Engine

Motor para inspeccionar un árbol ya clonado, clasificar cada recurso y publicar solo lo autorizado en `@kelo/visual`.

## Entrada

`node scripts/visual-extract.mjs --source <dir> --out packages/kelo-visual`

El importador `scripts/academy-source-import.py` consulta la misma política (`node scripts/visual/decide.mjs --rules`). Si la carpeta del snapshot ya existe, añade los archivos que ahora están permitidos y faltan. No reescribe un archivo cuyo contenido local difiere. Una carpeta presente ya no cuenta como «importación completa».

## Decisión por archivo

| Estado | Qué hace el motor |
|---|---|
| `commercial` | Copia. CC0 Kenney en el snapshot Lingo. |
| `attribution` | Copia y exige el aviso (Flagpack MIT, game-icons CC-BY). |
| `original` | Dibujo o síntesis de KELO cuando el original no se puede reutilizar. |
| `unknown` | No se publica. El audio de Lingo está aquí. |
| `denied` | No se publica. `github.svg` y SVG con `<script>`. |

## Salida

Identificadores estables (`lingo.mascot`, `vocab.apple`). Cada ficha guarda repo, commit, ruta original, ruta KELO, licencia, atribución, hash, módulos y estado. Los grupos SVG se importan con `preloadGroup` / `preloadPractice`.

## Quién lo usa

- KeloLingo (`site/lingo/art.mjs`): personajes, banderas, corazón, puntos y la lección «Elige la imagen».
- Academy (`site/academy/visual-practice.mjs`): la misma ronda de imágenes en «Mi aprendizaje», vía `getVisualComponent('picture-choice')`.
- Capacidades `visual.asset.get` y `visual.license.get`.

## Prueba

`node --test tests/visual-extract.test.mjs`

No ejecuta código upstream. No activa servicios de pago.
