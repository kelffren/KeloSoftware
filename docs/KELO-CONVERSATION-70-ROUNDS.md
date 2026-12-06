# KELO Call v5 — 70 rondas reproducibles

PR #107 · 2026-12-06 UTC. Cada ronda es un caso de aceptación individual ejecutado contra v4 sin cambiar sus reglas, después contra v5. Se agruparon las correcciones de código por responsabilidad; no son 70 commits ni 70 modelos. Los casos ya satisfactorios son controles. Corpus diseñado, no muestra aleatoria de alumnos ni estimación de precisión real.

Antes: 11/70; después: 70/70. 59 fallos corregidos en este corpus y 11 controles conservados.

| Ronda | Caso | v4 | v5 |
|---:|---|---|---|
| 1 | My tire has gone flat | FAIL | PASS |
| 2 | I have a slow puncture in my tyre | PASS | PASS |
| 3 | My tire is losing air | FAIL | PASS |
| 4 | I have a busted tire | FAIL | PASS |
| 5 | I have a tire that needs replacing | FAIL | PASS |
| 6 | The car will not crank over | PASS | PASS |
| 7 | The car refuses to start | FAIL | PASS |
| 8 | My engine fails to start | FAIL | PASS |
| 9 | Nothing happens when I turn the key | FAIL | PASS |
| 10 | The motor turns but never starts | FAIL | PASS |
| 11 | The battery keeps dying | PASS | PASS |
| 12 | I need a new alternator | PASS | PASS |
| 13 | The battery is completely flat | PASS | PASS |
| 14 | The car is running hot | FAIL | PASS |
| 15 | Steam is coming from under the hood | FAIL | PASS |
| 16 | The car is burning oil | FAIL | PASS |
| 17 | I need the oil replaced | FAIL | PASS |
| 18 | The brake pedal goes to the floor | PASS | PASS |
| 19 | The car makes a screeching sound | FAIL | PASS |
| 20 | There is a clunking sound | FAIL | PASS |
| 21 | My car smells like gasoline | FAIL | PASS |
| 22 | The car keeps stalling | FAIL | PASS |
| 23 | My car has lost power | FAIL | PASS |
| 24 | My car is misfiring | FAIL | PASS |
| 25 | The car judders when I drive | FAIL | PASS |
| 26 | It is totally deflated | FAIL | PASS |
| 27 | It went flat on the highway | PASS | PASS |
| 28 | The air comes out quickly | FAIL | PASS |
| 29 | It is the front left one | FAIL | PASS |
| 30 | Only halfway | FAIL | PASS |
| 31 | A couple of hours back | FAIL | PASS |
| 32 | Since this weekend | FAIL | PASS |
| 33 | I think so | FAIL | PASS |
| 34 | I guess so | FAIL | PASS |
| 35 | Probably not | FAIL | PASS |
| 36 | I cannot tell | FAIL | PASS |
| 37 | Every now and then | FAIL | PASS |
| 38 | Not all the time | FAIL | PASS |
| 39 | It is intermittent | FAIL | PASS |
| 40 | It is completely flat | FAIL | PASS |
| 41 | What would the bill be? | FAIL | PASS |
| 42 | How much am I looking at? | PASS | PASS |
| 43 | Is there a diagnostic charge? | FAIL | PASS |
| 44 | Do you offer a free estimate? | FAIL | PASS |
| 45 | What do you charge for labor? | PASS | PASS |
| 46 | Can you give me a ballpark figure? | FAIL | PASS |
| 47 | Mon please | FAIL | PASS |
| 48 | Tues works | FAIL | PASS |
| 49 | Wed please | FAIL | PASS |
| 50 | Thurs please | FAIL | PASS |
| 51 | generic restatement retains known tire | FAIL | PASS |
| 52 | vague restatement retains detail question | FAIL | PASS |
| 53 | repeat symptom question after thanks | FAIL | PASS |
| 54 | repeat symptom question after greeting | FAIL | PASS |
| 55 | repeat request in beginner English | FAIL | PASS |
| 56 | repeat request with pardon | FAIL | PASS |
| 57 | slow down request | FAIL | PASS |
| 58 | booking date cannot count as symptom | PASS | PASS |
| 59 | price question cannot count as symptom | FAIL | PASS |
| 60 | correction of known tire | FAIL | PASS |
| 61 | polite menu question not an order | FAIL | PASS |
| 62 | meal correction | FAIL | PASS |
| 63 | drink before food | FAIL | PASS |
| 64 | no thanks after drink prompt | PASS | PASS |
| 65 | takeaway shorthand | FAIL | PASS |
| 66 | interview occupation paraphrase | FAIL | PASS |
| 67 | never held a job | FAIL | PASS |
| 68 | availability in a fortnight | FAIL | PASS |
| 69 | salary question phrased naturally | FAIL | PASS |
| 70 | decline questions honestly | FAIL | PASS |

Reproducir: `node --test tests/conversation-engine.test.mjs`. Para la línea base, ejecutar las nuevas pruebas (sin las guardas adicionales) sobre los módulos de bdef9d6. La suite completa incluye 32 pruebas originales, 70 rondas y una prueba agrupada de guardas (103 total). El navegador utiliza audio pregrabado local; no se amplía el inventario acústico ni se adquiere otro modelo.
