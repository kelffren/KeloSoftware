# Auditoría remota para KULE — 2026-12-08

No se clonó ningún repositorio. El mandato de «clona» en KELO exige GitHub Actions hacia `Tecnologías para Despiezar/` y una licencia que permita redistribuir. Varios árboles pesan cientos de megabytes o usan copyleft. Se anotó URL, SHA y licencia vía API de GitHub. No se ejecutó su código.

| Repositorio | SHA visto | Licencia según GitHub | Decisión |
|---|---|---|---|
| [rali-udem/jsRealB](https://github.com/rali-udem/jsRealB) | `25228316c2a0d20f682b6cdbb8515f3e4e166f51` | Apache-2.0 | No se copia. El fragmento de concordancia se reescribió en `packages/kelo-language`. Unos 87 MB. |
| [spencermountain/compromise](https://github.com/spencermountain/compromise) | `681d2f6a1cf1bfd45b6c7c53ce2febc576b3fe4c` | MIT | No se copia. No hace falta para las 20 clases. Unos 70 MB. |
| [globalwordnet/english-wordnet](https://github.com/globalwordnet/english-wordnet) | `6b1a341abd1d37759242c9e10b9b068400f9f371` | Other (no SPDX) | No se copia. Unos 546 MB. Los marcos semánticos de beber/querer son propios. |
| [cmusphinx/cmudict](https://github.com/cmusphinx/cmudict) | `74790861f652b15e4ac49015a90074ad62a27690` | Other | No se copia hasta leer la licencia del diccionario en el propio repo y extraer solo lo necesario. Por eso no hay IPA. |
| [GrammaticalFramework/gf](https://github.com/GrammaticalFramework/gf) | `30ae1b5a5f73513ac5825ca6712186ef8afe9fd4` | Other | No se copia. Árbol enorme y licencia no clara en la API. |
| [simplenlg/simplenlg](https://github.com/simplenlg/simplenlg) | `5a98e9389e9c5728421086bc35f4412618c3ac04` | Other | No se copia. Es Java. jsRealB cubre el mismo hueco y tampoco se vendió. |
| [languagetool-org/languagetool](https://github.com/languagetool-org/languagetool) | `712cbe09543fba6762c4bbd32f43866caa66c82f` | LGPL-2.1 | No se copia. Copyleft y unos 6 GB. La validación de esta fase es propia. |
| [delph-in/erg](https://github.com/delph-in/erg) | `13b615ab607374ed7cafe753830e23043a22b71d` | MIT | No se copia. Unos 528 MB. No se extrajo ninguna gramática. |

NGSL-Spoken sí se incorporó, porque es un CSV de datos con CC BY-SA 4.0, separado del código. Ver [procedencia](../packages/kelo-language/data/ngsl/PROVENANCE.md).
