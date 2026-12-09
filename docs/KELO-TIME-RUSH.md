# KELO Time Rush · motor de juego de KELO Academy

En vivo: https://kelffren.github.io/KeloSoftware/academy/time-rush/ · código: `site/academy/time-rush/` · tarea del ledger: `20261208-grok-academy-time-rush-t76u`.

**Métrica principal:** conocimiento retenido por minuto. El juego solo recompensa lo que demuestra memoria: aciertos, errores recuperados, repasos recordados y palabras dominadas. Sin anuncios, sin compras, sin apuestas, sin servicios de pago.

## Fuentes (preservadas, sin modificar)
- `conceptos/KELO-TIME-RUSH/paquete-original/`: copia exacta del ZIP del fundador, más el ZIP original y `SHA256SUMS.txt`.
  - SUPERNOVA.html: referencia visual principal.
  - KELO-TIME-RUSH-V5.1-VOICE.html: referencia de aprendizaje adaptativo, memoria y audio.
  - V4, V5, FIRE COMBO, BLACK-LAB, BLUEPRINT-MAESTRO, SENSORY-REWARD-BLUEPRINT: diseño e investigación.
- No se borró ni se sobrescribió ninguna versión anterior.

## Qué se reutilizó y qué es nuevo
| Reutilizado | Para qué |
|---|---|
| `site/shared/kelo-visual/src/speech.js` (`getSpeechClip`/`getSpeechUrl`, clips gTTS en-US) | voz humana pregrabada cuando existe clip |
| `site/academy/sfx.mjs` (sonidos Lingo de Academy) | sonido de error y de final, idénticos al resto de Academy |
| Lecciones de KELO Learn (`site/academy/learn/lessons`) y demo de la landing (`products/english/product.json`) | corpus con traducciones ya revisadas |
| Lógica de V5.1 y SUPERNOVA (combo, multiplicadores, Memory Loop, reels, energía, jefe) | portada a módulos puros y testeables |

| Nuevo | Archivo |
|---|---|
| Adaptive Memory Engine | `memory.mjs` |
| Motor de sesión (45 s, puntuación, eventos) | `session.mjs` |
| Sound Engine (voz alta, música dinámica, SFX) | `audio.mjs` |
| Impact Engine (partículas, ondas, shake) | `fx.mjs` |
| UI | `index.html`, `time-rush.css`, `game.mjs` |
| Constructor de corpus | `scripts/build-time-rush-corpus.mjs` → `corpus.json` |

## Motores y funciones
### memory.mjs (puro, sin DOM)
- `IN_SESSION [3,7,15,30]`: huecos en preguntas dentro de la sesión.
- `ACROSS [10 min, 1 d, 3 d, 7 d]`: repaso entre días.
- `MASTERY_STAGE 3`: una palabra queda dominada con 3 o más aciertos espaciados, al menos uno tras 10 min o más.
- `createMemory(saved)`, `stateOf`, `isMastered`.
- `record(m,id,ok,now)` devuelve `{recovered, review, mastered}`.
- `createSession`, `next(ss,now)`, `answered`, `weakness`, `distractors`.
- Orden de `next()`:
  1. pendientes de la sesión, primero las falladas, que vuelven tras exactamente una pregunta;
  2. vencidas más débiles;
  3. nuevas por nivel, con el contenido real antes que el demo.
  - Nunca repite la pregunta anterior.

### session.mjs (puro)
- Constantes: `DURATION 45000`, `FEEDBACK_MS 1500` (la corrección se ve 1,5 s y el reloj **no** se detiene), `NEXT_MS 220`, `PERFECT_MS 1400`.
- `MULT [1,1.5,2,3,4,5]`, `NEED [3,3,4,5,5]`. Cada error baja un nivel de multiplicador.
- `MODES`:
  - ES: ver inglés y elegir español.
  - EN: ver español y elegir inglés.
  - OÍDO: escuchar y elegir.
  - En recuperación se usa la dirección más fácil.
- Funciones: `createGame(items,memory,{now,audio,rnd})`, `left`, `ask`, `answer(g,i,now)` → `{ok,points,events,delay}`, `finish`, `summary`.
- Eventos (cada uno ligado a un logro real):

| Evento | Qué lo provoca |
|---|---|
| `answer.correct` / `answer.perfect` | acierto; perfect si es en menos de 1,4 s |
| `memory.recovered` | +50 y escudo; recuperaste algo que habías fallado |
| `memory.review` | +30; recordaste algo de otra sesión |
| `mastery.earned` | +200 |
| `combo.up` / `combo.down` | sube o baja el combo |
| `reward.triple` | +300; acertaste en ES, EN y OÍDO |
| `reward.supernova` | +500; energía 10 |
| `reward.lucky` | ×2, con probabilidad 12 %, **solo tras un acierto** |
| `reward.golden` | ×2 |
| `boss.appeared` / `boss.hit` / `boss.defeated` | el jefe aparece a las 12 respuestas; derrotarlo da +500 |
| `shield.used` | el escudo absorbe una caída de multiplicador |
| `answer.incorrect`, `level.up` | error; subida de nivel |

- Nivel adaptativo, sobre las últimas 6 respuestas:
  - sube con precisión de 83 % o más y menos de 3,5 s de media;
  - baja con precisión menor de 60 %.
- `summary.retainedPerMin = (recuperadas + repasos + dominadas) / 0,75 min`. Es un proxy, no una medición clínica.

### audio.mjs
- Grafo: voz → normalización de pico por clip (0,89/pico, máx. ×4) → ganancia 2,0 (+6 dB) → compresor (−20 dB, 4:1) → limitador (−1,5 dB, 20:1) → master.
- `musicBus 0.5`: se atenúa a 0 mientras habla la voz (ducking). `sfxBus 0.6`.
- Exports:
  - `setPrefs({voice,music,sound})`, `isSpeaking`;
  - `unlock()`: se llama en el primer toque y reproduce un buffer silencioso para iOS;
  - `preload(texts)`;
  - `say(text)`: usa el clip si existe; si no, speechSynthesis con volumen 1 y voz en-US natural;
  - `play(event)`, `music(running, fire)` (el tempo y las capas siguen el combo), `haptic`.
- Para iOS fija `navigator.audioSession.type = 'playback'` cuando existe.

### fx.mjs
- Canvas con un pool fijo de 160 partículas. El rAF solo corre mientras hay partículas vivas. DPR limitado a 2.
- Se apaga con `prefers-reduced-motion` o con el interruptor «Efectos».
- Exports: `mountFx`, `setFx`, `burst(from,to)` (las partículas vuelan al marcador), `shockwave`, `rain`, `shake` (≤ 6 px, 220 ms), `floatText`.

### game.mjs (UI)
- Carga `corpus.json`.
- Guarda en `localStorage['kelo.timerush.v1']` la memoria, el récord y las preferencias.
- Los botones responden a `pointerdown`, al instante en iPhone.
- El reloj usa `requestAnimationFrame` sobre `performance.now()`.
- «Terminar», o salir de la pestaña, cierra la sesión sin castigo.

## Volumen bajo de la pronunciación: causa y arreglo
**Causa** (medida y reproducida):
1. Los prototipos usaban solo `speechSynthesis`.
   - No admite ganancia por encima de 1.
   - En iOS suena más bajo mientras hay un AudioContext activo, porque iOS lo trata como audio «ambient».
2. Los osciladores de música sonaban a la vez que la voz y la tapaban.
3. Con el interruptor de silencio del iPhone, Web Audio en modo ambient queda mudo.
4. Los clips gTTS existentes son flojos: media de −19 a −23 dB, picos de −4 a −9 dB, medidos con ffmpeg volumedetect.

**Arreglo** en `audio.mjs`:
- La voz se decodifica a un buffer y se normaliza por pico.
- +6 dB de ganancia de compensación, con compresor y limitador para que no sature.
- La música se atenúa (ducking) mientras habla la voz.
- `audioSession.type='playback'` y desbloqueo en el primer toque.
- Fallback de speechSynthesis a volumen 1 y `rate .9`.
- Botón «Probar voz» en la intro.
- Pendiente: verificarlo en un iPhone real; en el box no hay altavoz.

## Corpus
`scripts/build-time-rush-corpus.mjs` → `corpus.json` (esquema `kelo-time-rush/corpus@1`). Estado actual:

| Fuente | Palabras | Frases |
|---|---|---|
| Lecciones de KELO Learn y demo de la landing | 39 | 45 |
| Nivel semilla: palabras demo de V5.1 y SUPERNOVA | 38 | 17 |
| **Total** (139 de 1.731 objetivo) | **77** | **62** |

- **Faltan las listas de 731 palabras y 1.000 oraciones:** no están en el repo ni en el ZIP. No se inventó ninguna traducción.
- Al añadirlas en `content/kelo-english/time-rush-*.json` con `{en, es, level}` revisados, el constructor las coloca por delante del nivel demo, que se retira progresivamente.
- El constructor filtra los pares con español del lado inglés.

## Tests
- `node --test tests/time-rush.test.mjs` (13 tests) cubre también el Modo Dark: near-miss, pérdidas disfrazadas, jackpot tras error, economía de fichas, cofres, racha con pérdida y salvado, bonus relámpago, ranking simulado, métricas por modo y distractores. Además cubre:
  - integridad del corpus;
  - 45 s y reloj sin pausa;
  - Memory Loop: la fallada vuelve tras exactamente una pregunta;
  - espaciado y dominio;
  - jefe;
  - que no hay recompensa tras un error.
- `python tests/time-rush-browser.py` (variable `KELO_BASE`, por defecto `http://localhost:8872`), en viewport iPhone 13:
  - inicio con un toque;
  - el reloj baja;
  - acierto, error con corrección visible sin pausa y recuperación;
  - aparición del jefe;
  - «Terminar»;
  - persistencia tras recargar;
  - fin automático a los 45 s;
  - sin errores de consola y sin scroll horizontal.
  - Modo Dark:
    - botón de cambio recordado y `?modo=`;
    - cofre;
    - el mismo núcleo de aprendizaje: corrección y Memory Loop;
    - near-miss en las tiradas;
    - ranking simulado y tabla Ético vs Dark;
    - «una más» tocada, automática y cancelada;
    - métricas guardadas.

## Dependencias
- Ninguna nueva.
- Usa: Web Audio API, Canvas 2D, `speechSynthesis` (fallback), `localStorage`, `navigator.vibrate` (si existe) y los módulos compartidos citados.

## Modos: Ético y Dark (t78u)
- **Cambio de modo:** un solo botón en la cabecera, `#modeBtn` / `data-testid=mode-toggle`, visible en el inicio, en el juego y en el final.
  - Se recuerda en `localStorage['kelo.timerush.mode']`.
  - Para A/B: `?modo=dark` o `?modo=etico` (alias `?modo=clasico`).
  - `?semilla=N` hace el azar reproducible, solo para pruebas.
  - Cambiar de modo durante una partida la cierra; se registra en el modo que se jugaba.
- **Arquitectura:**
  - El motor de aprendizaje es el mismo en los dos modos: `session.mjs` + `memory.mjs`, con 45 s, corrección inmediata sin parar el reloj, Memory Loop, espaciado, multiplicadores y jefe.
  - `game.mjs` llama a una capa de modo con la misma interfaz: `enter/leave/intro/start/tick/answer/end/stop`.
  - `modes/etico.mjs`: el juego original; no añade nada.
  - `modes/dark.mjs`: **experimental, solo para comparar diversión**. Funciones puras para tests y una capa UI.
  - El Modo Dark usa **solo fichas ficticias**: sin dinero real, sin compras, sin enlaces ni servicios de pago, nada canjeable. Estado en `localStorage['kelo.timerush.dark.v1']`.
- **Mecánicas de riesgo del Modo Dark:**

| Mecánica de riesgo | Implementación |
|---|---|
| Recompensa variable / multiplicador sorpresa no ligado solo al acierto | `spin()`: una tirada por respuesta. Jackpot 3 % (+777) **también tras un error**. Multiplicador sorpresa ×2/×3/×5/×10 con prob. 15 % |
| Near-miss | `spin().near` (35 %): dos 7️⃣ y el tercer rodillo se para un símbolo antes, más lento, en rosa, con «¡CASI JACKPOT!» |
| Pérdidas disfrazadas de ganancias | cada tirada cuesta 10 fichas; tras un error paga 4 fichas (prob. 70 %) y se celebra con luces, cascada de monedas y «¡GANASTE +4!» (`disguised`) |
| Fichas y cofres / loot boxes | `openChest()`: 200 fichas ganadas jugando, más uno gratis al día. Rarezas común 60 %, rara 28 %, épica 10 % («¡CASI LEGENDARIO!»), legendaria 2 %; insignias cosméticas. No se pueden comprar |
| FOMO | `planFlash()`: bonus relámpago ×3 de 8 s en un momento aleatorio de la partida. Fichas ×2 durante 15 min tras jugar, con cuenta atrás. Cuenta atrás hasta el cofre gratis de mañana |
| Racha diaria con pérdida | `streakStatus/playDay`: si faltas un día pierdes la racha. `saveStreak()` la salva por 300 fichas |
| Juego continuo | al terminar, «UNA MÁS · +100 🪙» con cuenta atrás de 5 s que **arranca sola**. «No, gracias» la cancela |
| Ranking ficticio | `fakeBoard()`: 7 jugadores inventados alrededor de tu puntuación, etiquetado «SIMULADO · jugadores ficticios» |
| Sonidos de casino y flash | `audio.play('dk.spin'), 'dk.coins', 'dk.near', 'dk.jackpot', 'dk.flash', 'dk.chest'` y `#dkScreen` (flash de pantalla) |

- **Métricas por modo:** `modes/metrics.mjs`, guardadas en `localStorage['kelo.timerush.metrics.v1']`.
  - Por cada modo: sesiones, respuestas/min, % de aciertos, memoria demostrada por minuto (recuperadas + repasos + dominadas sobre el tiempo real jugado) y «una más» aceptadas (`auto` cuenta las automáticas).
  - En Ético, «Otra vez» cuenta como «una más».
  - La tabla «Ético vs Dark» aparece en la pantalla final de ambos modos.
- **Distractores casi-sinónimos (arreglado):** `memory.mjs` → `stems()` / `tooSimilar()`.
  - Compara las raíces de 5 letras de las palabras de contenido en español **y** en inglés.
  - Si la mitad del conjunto más corto coincide, ese par no se usa como distractor. Ejemplo: «¿Puedes repetirlo?» frente a «¿Me lo puede repetir, por favor?».
  - Si no quedan suficientes opciones, recurre al pool completo.
  - El test comprueba los 139 ítems del corpus.

### Modo Dark v2 (t81u)
Motivo: el dueño probó el Dark y «se aburrió enseguida». Diagnóstico y las 49 funciones en `docs/KELO-TIME-RUSH-DARK-49.md`.

- **Diagnóstico medido** con la partida en vivo (iPhone 13) y 3.000 sesiones simuladas:
  - 84 % de las tiradas pagaban 25 o menos y solo 9 % pagaban 100 o más.
  - El casi-jackpot salía en 34 % de las tiradas, casi siempre junto a un premio chico.
  - 47 % de las sesiones no veían ningún jackpot.
  - No había meta visible durante los 45 s, y el cofre solo se veía en el inicio.
- **Cambios** (solo en `modes/dark.mjs`, `index.html`, `time-rush.css` y los sonidos `dk.*` de `audio.mjs`; el núcleo de aprendizaje y el modo Ético no cambian):
  - Premio de bienvenida a la primera respuesta correcta, +150 fichas y ×3 durante 5 s.
  - Barra «Cofre» en la partida: 600 fichas ganadas dan un cofre gratis. Hay cofres «listos» para abrir en el inicio y al final.
  - 3 metas de sesión: una fácil, una media y una difícil. Cada una suma 60 de progreso y las tres, 100 más.
  - Celebración en 4 niveles: pequeña, media, grande y mega, con sonido, partículas, temblor y flash crecientes. Mensajes variados.
  - Premios de 20/40/75/150 fichas en vez de siempre 25.
  - Casi-jackpot al ~15 % y nunca junto a un premio grande.
  - Ritmo de máquina: los rodillos paran a 110/220/350 ms; solo premios grandes y casi-jackpot tienen suspenso de 900 ms con un sonido de tensión.
  - Últimos 5 s «ronda dorada» con pagos ×2.
  - «Puesto N · a X pts de [rival]» en vivo, con rivales ficticios fijos según tu récord.
  - Hat-trick: la 3.ª ronda del día da un cofre.
  - «UNA MÁS» encadenado: +100, +200… hasta +500, con «¡Te faltan N fichas para el cofre!».
  - Palabra dorada ×5.
  - Interfaz compactada para que todo el juego quepa en un iPhone sin scroll.
- **Sigue siendo experimental, con fichas ficticias y sin dinero real.** Las funciones de riesgo alto del listado (ruleta, doble o nada, multilínea, vidas, avisos de racha, «a un paso del puesto» fabricado) **no** se implementaron.
- **Tests:** 21 en `tests/time-rush.test.mjs` y la prueba de iPhone ampliada. Cubren el premio de bienvenida en el primer segundo, la barra de cofre, 3 metas, el ranking en vivo, los niveles de celebración, la ronda dorada, la cadena y que todo cabe sin scroll. El modo Ético no muestra nada de esto.

## Próximas iteraciones
- Clips gTTS para todo el corpus, para no depender del sintetizador del sistema.
- Enlace desde la portada de Academy.
- Importar las listas de 731 y 1.000 cuando lleguen.
- Pantalla de progreso entre días.
- Prueba en un iPhone real.
