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

### Modo Dark v3 (t82u): las 49 funciones
Motivo: «ponles todas, queremos experimentar qué tan adictivo podemos hacerlo». A pedido del dueño se implementan las 39 restantes de `docs/KELO-TIME-RUSH-DARK-49.md`, incluidas las de riesgo alto (ruleta diaria, doble o nada, multilínea, vidas, aviso de racha, «a un paso del puesto» fabricado). **Siempre fichas ficticias:** sin dinero real, compras, enlaces de pago ni canje; avisos solo dentro de la página (sin push ni e-mail). El modo Ético y el núcleo de aprendizaje (45 s, corrección sin parar el reloj, recuperación, memoria) no cambian.

- **Archivos:** `modes/dark-extra.mjs` (nuevo, lógica pura de las funciones 11-49), `modes/dark.mjs` (UI), `index.html`, `time-rush.css`, `modes/metrics.mjs` y `audio.mjs` (`setTempo`). `game.mjs` solo conecta: comprueba las vidas antes de empezar (`canStart`), registra visitas y pasa a Dark la memoria **para leerla** (Dark nunca la escribe; hay prueba).
- **Reparto por momentos:** antes de jugar, pestañas Jugar / Cofres / Progreso / Tienda en el inicio; durante la partida, una sola línea que rota cada 2,2 s (ranking, fantasma, rival, liga, zona 85 %, desafío) más la barra del cofre con ranuras y las metas con estrellas; después, pantalla final con el «UNA MÁS» arriba de las estadísticas.
- **Economía v3:**
  - El cofre ya no se llena con fichas, sino con **puntos de cofre** por nivel de premio (10/20/40/80) más las metas (80 cada una, 150 por las tres). Se completa con **1.000 puntos** y el cofre va a una de 4 ranuras (se desbloquea con 3/6/10/15 aciertos). Con 600 fichas un bot rápido abría más de 10 cofres por ronda; ahora la simulación da ~0,6 cofres por ronda para un jugador medio y ~1,4 para un bot rápido.
  - Tope de multiplicador ×10 → ×6; sorpresa ×2/3/5; palabra dorada ×5 → ×3; jackpot base 3 % → 2 % con garantía en la 25.ª tirada.
  - Fichas iniciales 1.000; cofre pagado 500; salvar racha 1.000; cadena de «una más» +200…+1.000; skins 3.000; avatar 800; boosters 150/200/250; recargar vidas 400; ruleta 100…5.000.
  - **Pendiente de afinar:** un bot rápido todavía gana ~6.000 fichas por ronda, así que quizá haya que subir los precios de la tienda.
- **Versiones más cercanas** (lo imposible sin tocar el núcleo o porque la web es estática): n.º 15 (la palabra a dominar se muestra junto a «UNA MÁS», la ronda no empieza con ella), n.º 17 (los segundos guardados vuelven como ventana ×2 en una ronda nueva de 45 s), n.º 20 (lo común a todos es el objetivo del día, no la lista de palabras), n.º 27 («+5 s» → «+5 s de ×3»), n.º 35 (banner en la página, no Web Push), n.º 40 (la dificultad la sigue adaptando el motor; Dark muestra la zona y paga bonus).
- **Métricas Ético vs Dark:** nuevas filas Visitas, Rondas por visita y Duración media de visita (una visita = una carga de página, medida desde el primer inicio de ronda hasta el último final). «Una más» aceptadas y Memoria demostrada / min ya estaban.

| n.º | Función | Versión | Código | Nota |
|---|---|---|---|---|
| 1 | Premio de bienvenida en 3 s | t81u | `welcomeSpin()` | |
| 2 | Barra «Cofre en vivo» dentro de la partida | t81u | `addProgress() + barra #dkChestBar` | |
| 3 | Escala de celebración de 4 niveles | t81u | `tierOf() + celebrate()` | |
| 4 | Ritmo de máquina: tirada de 350 ms, suspenso solo en premios grandes | t81u | `paradas 110/220/350 ms en answer()` | |
| 5 | «Te faltan N fichas» para el cofre al terminar | t81u | `endGoal()` | |
| 6 | Cadena de rondas escalonada | t81u | `chainBonus()` | |
| 7 | Ronda final dorada (cierre en pico) | t81u | `FINAL_MS en tick()` | |
| 8 | Meta de sesión: 3 objetivos visibles | t81u | `pickGoals() / checkGoals()` | |
| 9 | Palabra dorada ×5 | t81u | `GOLDEN_WORD` | |
| 10 | Distancia al ranking en vivo | t81u | `rankInfo() + ticker()` | |
| 11 | Jackpot progresivo con garantía (pity) | t82u | `jackpotChance() / PITY` | |
| 12 | Racha de sesiones del día (Hat-trick) | t81u | `hatTrick()` | |
| 13 | Estrellas ★ por sesión | t82u | `starsOf() / nextStar()` | |
| 14 | Congelador de racha ganado jugando | t82u | `earnFreeze() / applyFreezes()` | |
| 15 | Cliffhanger de fin de ronda | t82u | `cliffhanger()` | versión cercana |
| 16 | Palabras «a punto de olvidarse» | t82u | `dangerWords() + bonus al repasarlas` | |
| 17 | Ronda interrumpida que se puede retomar | t82u | `savePending() / pendingOffer()` | versión cercana |
| 18 | Ligas semanales con zona de descenso | t82u | `leagueState() / leagueBoard()` | |
| 19 | Mapa de progreso «Camino KELO» | t82u | `pathAdvance()` | |
| 20 | Desafío del día con la misma ronda para todos | t82u | `dailyChallenge() / challengeDone()` | versión cercana |
| 21 | Cuadrícula para compartir tipo Wordle | t82u | `shareGrid()` | |
| 22 | Fantasma de tu mejor partida | t82u | `ghostAt() + ghostRun` | |
| 23 | Racha con hitos 3/7/14/30 | t82u | `streakMilestone()` | |
| 24 | Rodillos calientes por racha real | t82u | `heat() + spin({ hot })` | |
| 25 | Rodillos con las palabras de la sesión | t82u | `wordFits() + WORD_REEL_P` | |
| 26 | Cadena en cascada (estilo Candy Crush) | t82u | `cascadeNext() + applySpin({ free })` | |
| 27 | Boosters previos a la ronda | t82u | `BOOSTERS / buyBoosters()` | versión cercana |
| 28 | Ranuras de cofre con ronda (no con tiempo) | t82u | `earnChest() / slotTick() / readyCount()` | |
| 29 | Pase de temporada gratuito de 30 niveles | t82u | `passAdd() / passReward()` | |
| 30 | Revelado lento del cofre | t82u | `chest(): brillo de rareza 1,2 s` | |
| 31 | Ruleta diaria | t82u | `spinWheel() + #dkWheelBox` | |
| 32 | Doble o nada final | t82u | `doubleOrNothing() + #dkDouble` | |
| 33 | Multilínea con pequeños premios constantes | t82u | `paylines() + spin({ lines })` | |
| 34 | Vidas con recarga | t82u | `livesNow() / useLife() / refillLives() + canStart()` | |
| 35 | Recordatorio de racha limitado a 1 al día | t82u | `streakReminder() + #dkRemind` | versión cercana |
| 36 | Hora feliz personalizada | t82u | `noteHour() / happyHour()` | |
| 37 | Bono de regreso tras ausencia | t82u | `returnBonus()` | |
| 38 | Jardín de palabras dominadas | t82u | `garden()` | |
| 39 | Prestigio tras 50 palabras dominadas | t82u | `canPrestige() / prestige()` | |
| 40 | Dificultad en la zona del 85 % | t82u | `zoneOf()` | versión cercana |
| 41 | Frenesí de los últimos 10 s | t82u | `FRENZY_MS + setFrenzy() + audio.setTempo()` | |
| 42 | Voz de locutor con inglés | t82u | `ANNOUNCER + celebrate()` | |
| 43 | Tabla «a un paso del puesto» | t82u | `tightBoard()` | |
| 44 | Rival fantasma con nombre | t82u | `rivalPlan() / rivalScore()` | |
| 45 | Álbum de símbolos y colecciones | t82u | `albumAdd() / SERIES` | |
| 46 | Duplicados a polvo | t82u | `addBadge() / craft()` | |
| 47 | Cofre con probabilidades visibles y garantía | t82u | `RARITY visible + rollRarity() (legendaria cada 20)` | |
| 48 | Avatar y skins de rodillos | t82u | `SKINS / buySkin() / buyAvatar()` | |
| 49 | Pausa inteligente con premio de despedida | t82u | `pauseOffer() + #dkPause` | |


## Interfaz estilo Apple (t83u)

Capa visual `site/academy/time-rush/ui-apple.css`, cargada después de `time-rush.css`, más un poco de JS de presentación (`ui.mjs`). No cambia ninguna regla del juego: las 49 funciones Dark, el núcleo de aprendizaje (45 s, corrección sin parar el reloj, recuperación, memoria) y las fichas ficticias siguen igual.

- **Jerarquía.** Una sola acción principal, **JUGAR**, en una cápsula grande con un brillo que respira. Lo demás va en tarjetas de vidrio (`backdrop-filter`, translucidez, borde de 0,5 px, sombra suave). En la intro Dark se ven 4 bloques: título + JUGAR, tarjeta de estado (fichas y vidas), control segmentado y carrusel.
- **Dark, pestaña Jugar.** Carrusel horizontal con *scroll-snap*: racha, ruleta, cofre diario, reto, peligro, potenciadores… Cada uno es una tarjeta. El desplazamiento es interno, así que la página no tiene scroll horizontal.
- **Cofres, Progreso y Tienda.** Hojas inferiores al estilo iOS, con asa, título, botón «Listo» (`data-testid=sheet-close-<pane>`), fondo velado (`#dkScrim`, cierra al tocarlo) y Escape. Tienen su propio scroll (`overscroll-behavior: contain`), así que se acabó el scroll raro de la página. Las hojas se mueven a `<body>` para que ningún ancestro con `transform` o `backdrop-filter` las recorte.
- **DOBLE O NADA.** Ahora vive en la fila de fichas (`.dk-bar`) y sustituye a la barra del cofre durante el frenesí (`:has`). Ya no pisa ES/EN/OÍDO; el test de navegador lo comprueba con las cajas de los dos elementos.
- **Tipografía.** `system-ui` (SF Pro en iPhone), pesos 500/600/700/800, números tabulares, radios de 14, 20 y 28 px.
- **Movimiento.** Muelle (`linear()` con *fallback* `cubic-bezier`) en los botones que se encogen al pulsar, en el pop del multiplicador y en el final. Hay transición de pantalla (opacidad + escala), entradas escalonadas, contadores que ruedan (`roll()`: fichas y puntuación final), hojas que suben con la curva de iOS, ruleta con curva de desaceleración larga, cofre que «carga» con un pulso de escala y partículas más finas. Solo se animan `transform` y `opacity` (lo comprueba un test de node), así que el iPhone mantiene 60 fps.
- **Temas.** Ético es claro (fondo #F2F2F7, tinta #1D1D1F, colores de sistema de iOS en las respuestas, multiplicador oscuro que se colorea según el nivel de fuego). Dark es negro con aurora neón y oro tipo Apple Arcade, sin parpadeos de feria: el frenesí es un borde que respira en el escenario.
- **Accesibilidad y rendimiento.** Con `prefers-reduced-motion` todo queda prácticamente instantáneo y la aurora se detiene. Se respetan las safe areas (las hojas usan `safe-area-inset-bottom`). En iPhone 13 (390×664) el juego Dark cabe sin scroll; lo comprueba `time-rush-browser.py`, también durante el frenesí. El sonido de efectos baja a 0,42. No se depende de la vibración.

## Próximas iteraciones
- Clips gTTS para todo el corpus, para no depender del sintetizador del sistema.
- Enlace desde la portada de Academy.
- Importar las listas de 731 y 1.000 cuando lleguen.
- Pantalla de progreso entre días.
- Prueba en un iPhone real.

<!-- Sección para insertar en docs/KELO-TIME-RUSH.md (sugerido: antes de «Próximas iteraciones») -->

## Modo ético: las diez mejoras (blueprint) y PvP Engine (implementado)

Dirección del modo ético: un videojuego genuinamente entretenido que enseña
inglés mientras se juega. Las diez mejoras quedan documentadas aquí; **solo la
n.º 9 (PvP) está implementada en esta fase**. No se implementan las diez a la
vez: cada una entra cuando la anterior demuestra retención real.

1. **Combos de conocimiento.** Racha visible que premia acertar seguido
   (ya existe la semilla en session.mjs: tiers CALENTANDO→SUPERNOVA y, en PvP,
   +50 cada 5 aciertos). Evolución: combos por familia de palabras y «combo
   de recuperación» al acertar lo que antes se falló.
2. **Competición contra récords personales.** El rival por defecto eres tú
   ayer: fantasma de tu mejor partida, récord por modo y «supera tu marca»
   sin presión social ni rankings públicos tóxicos.
3. **Jefes finales educativos.** Cada cierto número de aciertos, un jefe con
   barra de vida que solo baja con respuestas correctas de repaso (ya hay
   semilla: boss en session.mjs). El jefe es un examen disfrazado de clímax.
4. **Poderes desbloqueables mediante aprendizaje.** Escudo, tiempo extra o
   pista se ganan demostrando conocimiento (recuperar un error, dominar un
   ítem), nunca comprando ni por azar. Ya hay semilla: shield/supernova.
5. **Mundos temáticos.** Aeropuerto, trabajo, restaurante, calle de Nueva
   York… cada mundo filtra el corpus por contexto y da identidad visual a la
   sesión. Requiere etiquetar el corpus por tema al crecer hacia 731/1.000.
6. **Dificultad y ritmo adaptativos.** Nivel que sube/baja según precisión y
   velocidad recientes (ya hay semilla en session.mjs), con objetivo de
   flujo: ni aburrimiento ni frustración.
7. **Personalización de personajes.** Avatar, colores y accesorios ganados
   jugando (en PvP ya hay avatar emoji determinista por apodo). Sin tienda
   con dinero: todo se desbloquea aprendiendo.
8. **Satisfacción audiovisual.** Sonido, vibración y animación inmediata por
   cada acierto, con controles de volumen/intensidad y respeto a
   reduced-motion. Cada estímulo tiene función pedagógica o narrativa.
9. **PvP y cooperación entre amigos.** ✅ **Implementado en esta fase** (ver
   abajo). Después: modo cooperativo (sumar puntos contra el reloj entre
   dos) reutilizando el mismo motor de salas.
10. **Progreso intelectual visible y verificable.** Palabras dominadas,
    precisión por tema y «conocimiento retenido por minuto» con datos que el
    alumno puede enseñar: lo aprendido, no solo lo jugado.

### KELO PvP Engine — duelo 1 contra 1 sin registro

La idea comercial y pedagógica es la misma: cada alumno puede atraer a otro
usuario invitándolo a jugar. Sin registro, sin descargar aplicaciones y sin
formularios antes de la batalla.

**Embudo:** alumno de Time Rush → envía el desafío por WhatsApp → el amigo
entra sin registrarse → batalla de 60 segundos → revancha → descubre KELO
Academy (solo tras los resultados se ofrece crear cuenta gratis; nunca se
bloquea el juego ni los resultados).

#### Arquitectura (verificada contra la infraestructura existente)

- **Backend existente** Express en Render (`kelo-software-inbox`), mismo
  patrón `mountX(app)` que `meet.mjs`. El CORS global ya permite
  `https://kelffren.github.io`. Sin servicios de pago ni dependencias nuevas:
  coste $0.
- **Polling** cada 600 ms + respuesta inmediata al contestar (trae la
  siguiente pregunta). Sin Supabase Realtime: para dos jugadores y salas de
  15 minutos, polling es suficiente, más simple y no expone claves.
- **Servidor autoritativo:** el cliente solo envía `{qIndex, optionIndex}`.
  Validación, reloj y puntuación viven en el motor. Manipular el navegador
  no cambia ni un punto (probado en tests).
- **Salas en memoria, efímeras por diseño** (la invitación caduca a los
  15 min). Métricas/resultados se persisten best-effort a Supabase si existe
  la tabla `kelo_pvp_matches`; sin ella, el juego funciona igual.
- **Módulos** (mapeo a los motores pedidos): Room + Invitation + Guest
  Session + Battle Synchronization + Score Validation + Match Results +
  Analytics viven como funciones puras en `src/pvp/engine.mjs`; la traducción
  HTTP está en `src/pvp/http.mjs`; el cliente autocontenido en
  `site/academy/time-rush/pvp.mjs` + `pvp.css` (no importa módulos del juego
  individual: ético y Dark no se tocan). Matchmaking aleatorio no existe aún:
  hoy es invitación privada, que es el canal de captación buscado.

#### Flujo

1. En la intro, botón **⚔️ Retar a un amigo** → crea sala privada, token de
   invitación de 32 bytes aleatorios (base64url, impredecible), enlace
   `…/academy/time-rush/?duel=TOKEN`, sala de espera con compartir por
   WhatsApp / menú nativo / copiar, cuenta atrás de caducidad y cancelar.
2. El invitado abre el enlace y ve directamente «¡Te han retado a una
   batalla de inglés!» con apodo opcional y **Aceptar desafío**. Recibe una
   identidad temporal segura (token de jugador; en el servidor solo se
   guarda su hash). Cero registro, cero correo, cero contraseña.
3. Lobby con avatares, nombres, conexión y preparación. Ambos listos →
   cuenta atrás sincronizada **3… 2… 1… ¡TIME RUSH!** con sonido y vibración
   (la hora de inicio la fija el servidor: `startsAt = ahora + 3,5 s`).
4. **Batalla de 60 s:** mismo mazo de 40 preguntas del corpus, mismo orden,
   mismas opciones y misma dificultad para ambos (modos rotando: EN→ES,
   ES→EN, escucha con voz en-US). HUD en tiempo real: puntuación propia y
   del rival con barras, tiempo sincronizado por offset con el servidor,
   combo, aciertos y conexión del rival. Funciona entre dos teléfonos en
   redes distintas; nada se simula con bots ni almacenamiento local.
5. **Resultados cinematográficos:** ganador/empate, puntuaciones, precisión,
   aciertos, tiempo medio, palabras/oraciones practicadas y errores para
   repasar. Botones: Revancha (voto de ambos, mazo nuevo, misma sala cerrada
   a terceros), Repasar mis errores, Volver a Time Rush, Invitar a otro
   amigo. Solo entonces, al invitado: «¿Te ha gustado aprender inglés
   jugando? Descubre todo lo que puedes aprender en KELO Academy.» con
   Crear mi cuenta gratis / Seguir jugando / Ahora no.

#### Puntuación justa (configurable en `PVP_DEFAULTS.scoring`)

- Acierto: **100** + rapidez hasta **+25** (decae linealmente en 8 s).
- Combo: **+50** cada 5 aciertos seguidos.
- Fallo: **0** y reinicia el combo. Nunca resta puntos, monedas ni progreso.
- Sin apuestas, sin recompensas aleatorias, sin presión comercial y salir
  siempre es un toque.

#### Seguridad e invitaciones

- Caducidad de **15 min** sin usar, validada en el servidor. Al aceptarse,
  la invitación queda vinculada a los dos participantes: un tercero recibe
  409 y, tras la batalla, el enlace queda invalidado (410 con «Este desafío
  ha terminado. Pide a tu amigo que te envíe uno nuevo.»). Revancha = nueva
  partida en la misma sala; invitar a otra persona = sala nueva.
- Tokens comparados con `timingSafeEqual` sobre su hash SHA-256; el servidor
  nunca guarda tokens en claro. Sin claves privadas en el frontend.
- El invitado solo puede tocar su sala: ningún acceso a KELO Business OS ni
  a módulos privados. Rate limit por IP al crear/unirse (10/10 min), tope
  de salas vivas, `Cache-Control: no-store`.
- Crear/unirse son idempotentes por `clientKey`: si Render (free tier) tarda
  en despertar y el teléfono reintenta, recibe la misma sala, no un duplicado.
  El cliente muestra «Despertando el servidor… puede tardar unos segundos».

#### Máquina de estados

`waiting → ready → countdown → playing → finished` (revancha: `finished →
ready`), con salidas a `expired` (15 min sin invitado), `cancelled` (salir en
el lobby) y `abandoned` (salir en batalla o 45 s sin señal en plena partida:
el rival gana y conserva su puntuación). Transiciones validadas en el motor;
desconexión, recarga (la sesión vive en el token, no en la página), enlaces
duplicados y abandono están contemplados. El tiempo de partida se sincroniza
con `startsAt`/`endsAt` del servidor.

#### Contratos API

| Ruta | Auth | Devuelve |
| --- | --- | --- |
| `POST /pvp-api/rooms` `{name, clientKey?}` | — | `{roomId, playerToken, inviteToken, expiresAt, role}` |
| `GET /pvp-api/invite/:token` | — | `{hostName, hostAvatar, state, expiresAt, serverNow}` |
| `POST /pvp-api/invite/:token/join` `{name, clientKey?}` | — | `{roomId, playerToken, role, hostName}` |
| `GET /pvp-api/rooms/:id/state` | Bearer | estado completo para ese jugador (pregunta actual **sin** respuesta correcta, resultados si terminó) |
| `POST /pvp-api/rooms/:id/ready` | Bearer | estado completo |
| `POST /pvp-api/rooms/:id/answer` `{qIndex, optionIndex}` | Bearer | `{ok, correctIndex, points, score, combo, nextQuestion}` |
| `POST /pvp-api/rooms/:id/rematch` | Bearer | estado completo |
| `POST /pvp-api/rooms/:id/leave` | Bearer | `{ok, state}` |

Errores JSON en español con `code` estable: 410 desafío terminado, 409 sala
llena / pregunta inválida, 401 sesión no válida, 404 sala inexistente,
429 demasiados intentos.

#### Métricas

Contadores en memoria en el motor (`engine.metrics()`): invitaciones
generadas/aceptadas/caducadas, batallas iniciadas/completadas, revanchas,
respuestas y aciertos totales (precisión educativa). Cada batalla terminada
se persiste best-effort en `kelo_pvp_matches` (migración
`supabase/migrations/20261209210000_pvp_matches.sql`, RLS sin políticas
públicas: solo service role). Tiempo de juego ≠ aprendizaje: se mide
precisión y errores repasables, no solo minutos.

#### Pruebas ejecutadas

`node --test tests/pvp-engine.test.mjs` — **15/15** con reloj falso inyectado:
flujo completo de dos jugadores, mismas preguntas/orden/opciones, puntuación
exacta (rapidez, combo de 5, fallo), manipulación rechazada (saltar/repetir
pregunta, opción inválida, fuera de tiempo, token ajeno), tercero rechazado,
caducidad a los 15 min, invitación invalidada tras la batalla, revancha con
voto de ambos, abandono a los 45 s, cancelación, empate y resultados con
errores, apodo autogenerado/saneado, idempotencia, métricas y capa HTTP con
dos sesiones independientes + rate limit. Además, simulación contra el
corpus real (139 ítems): batalla completa, revancha y fila persistida.
El modo individual no se modifica (cliente PvP autocontenido).

#### Qué debe hacer el fundador

1. **Render → `kelo-software-inbox` → Manual Deploy → Deploy latest commit**
   tras publicar el PR (el backend no se actualiza solo). Sin este paso, el
   botón PvP no podrá crear salas.
2. Opcional: aplicar la migración de Supabase para guardar historial y
   métricas. Sin ella todo funciona; simplemente no se guarda nada.
3. Probar con dos teléfonos en redes distintas (p. ej. uno con Wi-Fi y otro
   con datos móviles) antes de anunciar el PvP.

#### Límites honestos

- Las salas viven en memoria: si Render reinicia a mitad de batalla, esa
  partida se pierde y hay que crear otro desafío (el cliente lo dice así,
  sin fingir). Es el precio de coste $0 y cero infraestructura nueva.
- El free tier de Render duerme: la primera sala del día puede tardar unos
  segundos en despertar (el cliente lo avisa y reintenta sin duplicar).
- En modo escucha, el texto en inglés viaja al navegador para poder
  pronunciarlo con speechSynthesis (va oculto en pantalla). Un jugador muy
  técnico podría verlo en las herramientas del navegador; ambos reciben lo
  mismo y no hay dinero en juego, pero no es un examen vigilado.
- Sin cuentas no hay historial personal del invitado: su identidad es
  temporal por diseño. La conversión a cuenta se ofrece tras jugar.

## Carrera Time Rush: la segunda modalidad PvP (2026-12-10)

Nombres oficiales de las modalidades competitivas (decisión del fundador):

| Nombre visible | `mode` interno | Duración | Qué es |
|---|---|---|---|
| **Time Rush** | — (individual) | 45 s | La partida de siempre, en solitario. |
| **Duelo Relámpago** | `battle` | 60 s | Duelo directo: mismas preguntas a la vez, puntuación PvP (100 + rapidez ≤25 + combo 50/5). |
| **Carrera Time Rush** | `race` | 45 s | Dos Time Rush completos en paralelo: cada uno juega SU partida a SU ritmo. |

La Carrera **no sustituye** al Duelo Relámpago: al crear el desafío, el
anfitrión elige modalidad con dos tarjetas («⚔️ Duelo Relámpago · 60s ·
duelo directo» / «🏁 Carrera Time Rush · 45s · cada uno a su ritmo, mismo
examen»). El invitado ve la modalidad y su duración en la pantalla de
aceptación y en el lobby antes de jugar.

### Reparto sincronizado, ritmos libres

- **Mismo examen:** la sala genera UNA sola vez su mazo con `buildDeck`
  (mismas preguntas, mismo orden, mismas opciones para los dos) y un único
  arranque: cuando ambos pulsan «¡Estoy listo!», el servidor fija
  `startsAt` (+3,5 s de cuenta atrás) y `endsAt = startsAt + 45.000 ms`.
- **Ritmos libres:** cada jugador tiene su propio `qIndex`. Ana puede ir
  por la pregunta 11 mientras Luis va por la 3: están en el mismo examen,
  cada uno a su velocidad, como dos Time Rush normales en paralelo.
- **El servidor sigue siendo el árbitro:** el cliente solo envía
  «pregunta N, opción X»; la puntuación de carrera se calcula y valida en
  `src/pvp/engine.mjs` (`scoreRaceAnswer`). Manipular puntos desde el
  navegador es tan imposible como en el Duelo Relámpago.

### Puntuación de carrera: espejo de session.mjs

Determinista, sin azar, idéntica para ambos:

| Evento | Regla (igual que `session.mjs`) |
|---|---|
| Acierto | `round(100 × MULT[fire])`, MULT = [1, 1.5, 2, 3, 4, 5] |
| Subir de fuego | Racha de `NEED[fire]` aciertos, NEED = [3, 3, 4, 5, 5, ∞]; al subir, la racha vuelve a 0 |
| Perfecto | +25 si responde en < 1.400 ms y el modo no es escucha (≠2) |
| Energía / SUPERNOVA | Cada acierto +1 de energía; al llegar a 10 → **+500** y energía = 0 |
| Jefe | Aparece con 100 HP tras la respuesta nº 12 de cada jugador; cada acierto −20 HP; al caer → **+500** |
| Fallo | 0 puntos, racha a 0 y el fuego baja un nivel (si tenía) |

**Exclusiones justificadas** (en el Duelo Relámpago tampoco hay azar en la
base, pero la carrera es un examen comparado y debe ser exacta):

- **Lucky ×2 y reto dorado ×2**: son azar de `session.mjs`; romperían la
  igualdad del examen entre los dos jugadores.
- **Triple +300 (ES·EN·OÍDO)**: en `session.mjs` depende del orden personal
  de modos de cada sesión; en carrera el mazo es lineal y compartido.
- **Recuperación / repaso / memoria (+50/+30/+200)**: pertenecen al modo en
  solitario, que usa la memoria personal de cada jugador. En carrera ambos
  parten de cero y ven el mismo mazo lineal.
- **Escudo**: en carrera v1 no hay escudo; el fallo baja el fuego y ya.
- **Nivel/dificultad adaptativa**: NO cambia el mazo. Mismo examen para
  ambos, siempre; la única variable es cómo juega cada uno.

### HUD en vivo

Además de los puntajes, en carrera cada jugador ve del rival: **en qué
pregunta va** (`qIndex`), su puntaje y su fuego implícito en el ritmo; y de
sí mismo: «Pregunta N de 40», barras de progreso de preguntas de ambos,
fuego actual (×MULT con su color) y energía «⚡ SUPERNOVA n/10». En el
Duelo Relámpago el HUD queda como estaba.

### Lectura activa también en el PvP

Al acertar, la respuesta correcta se lee en voz alta en ese instante
(regla del fundador de aprendizaje activo), en las DOS modalidades:
`reading.mjs` (`resolveReading` + `loadManifest`) busca primero el clip de
la **KELO Audio Library** (`../../kelo-audio/manifest.json`, cargado
perezosamente una vez) y, si la palabra/frase no tiene clip, cae al TTS
del dispositivo en el idioma correcto (inglés en el modo ES→EN, español en
los demás). El ítem se reconstruye desde la pregunta pintada y la opción
que el servidor confirmó correcta. La voz de lectura es la lección: el
silencio de efectos no la apaga, y si falla nunca bloquea el juego.

### API y datos

- `POST /pvp-api/rooms` acepta `mode: 'battle' | 'race'` (default
  `'battle'`; otro valor → 400 `modo_invalido`).
- `invitePreview`, `joinRoom` y `stateFor` exponen `mode`; `stateFor`
  devuelve `battleMs` según la sala (60.000 / 45.000) y el estado público
  de cada jugador añade `fire` y `energy` (`qIndex` ya viajaba).
- La revancha conserva la modalidad de la sala.
- Métricas separadas por modo: `metrics().byMode.{battle,race}.{started,completed}`.
- La fila persistida en `kelo_pvp_matches` incluye `mode` (y `duration_s`
  pasa a ser 45 en carrera). Los resultados de carrera añaden `bestFire`
  (fuego máximo alcanzado) a cada jugador.

### Pruebas

- `tests/pvp-race.test.mjs` — **12/12**: mode en preview/join/state,
  duración 45 s exacta, puntuación paso a paso (125/125/100/175…,
  SUPERNOVA +500 en la 10ª, jefe 100 HP tras la 12ª y +500 al caer en la
  17ª, total 5.150), fallo que baja el fuego, perfecto <1.400 ms, ritmos
  distintos con `qIndex` independientes y mismo mazo, ganador por puntaje,
  empate, revancha que conserva el modo, métricas por modo y HTTP
  (mode inválido 400, persistencia con `mode: 'race'`).
- `tests/pvp-engine.test.mjs` (Duelo Relámpago, sin tocar) — **15/15**.
- Total: **27/27**.

### Despliegue y límites

- El **mismo Manual Deploy de Render pendiente** (`kelo-software-inbox` →
  Deploy latest commit) activa Duelo Relámpago + Carrera a la vez: es el
  mismo backend y el mismo cliente. GitHub Pages publica el cliente solo.
- La migración de `kelo_pvp_matches` debe aceptar la columna `mode` si se
  quiere historial separado por modalidad (la persistencia es best-effort:
  sin ella el juego funciona igual).
- Límites heredados del PvP: salas en memoria (un reinicio de Render a
  mitad de carrera la cierra, y el cliente lo dice), free tier que duerme
  (~1 min el primer toque), y en modo escucha el texto EN viaja al
  navegador para pronunciarlo.
- El jefe y la SUPERNOVA son por jugador (cada uno en su partida): es
  posible que solo uno de los dos se cruce con el jefe si el otro responde
  menos de 12 preguntas. Es justo: mismo examen, distinto ritmo.

## «Batalla a muerte» — paquete de guerra del PvP (Duelo Relámpago + Carrera Time Rush)

Orden del fundador (2026-12-10): que la batalla **se sienta a muerte** y den
ganas de ganar, metiendo 80 mejoras de presencia, daño, tensión, sonido y
micro-interacción. Todo el paquete es **escenografía audiovisual y
competitiva**: ninguna mejora cambia reglas, puntos ni progreso, y se
respetan las líneas del modo ético — sin apuestas, sin pérdidas de
progreso ni de monedas, sin humillación, sin recompensas aleatorias
nuevas y sin presión comercial. El aprendizaje sigue mandando: la
**lectura activa al acierto no se ha tocado** (sigue sonando la respuesta
correcta con la KELO Audio Library en el instante del acierto, en ambas
modalidades, y el silencio de efectos no la apaga porque es la lección).

La única pieza de servidor es la **muerte súbita** (`src/pvp/engine.mjs`);
todo lo demás vive en el cliente (`pvp.mjs` + `pvp.css`), alimentado por
lo que el estado del servidor ya exponía (puntaje, aciertos, respondidas,
pregunta actual, fuego y energía del rival). Nada de bots ni datos
inventados: cada efecto nace de un evento real del poll o de la respuesta
del servidor.

### Catálogo de las 80 mejoras

#### A. Presencia del rival (1–15)

1. **Pantalla VS pre-batalla**: avatares enfrentados en la cuenta atrás que chocan al encontrarse (animación de choque). — Implementada
2. **Avatar del rival siempre visible en el HUD**, con marco que reacciona a los eventos. — Implementada
3. **Pulso en el avatar del rival cuando acierta**, detectado por el poll (suben sus aciertos/puntos). — Implementada
4. **Destello rojo en el marco del rival cuando falla** (responde sin acertar: suben sus respondidas, no sus aciertos). — Implementada
5. **Ritmo del rival en vivo**: respuestas por minuto calculadas del poll. — Implementada
6. **Diferencia de puntos en vivo** (+120 / −80) con color: verde si mandas, rojo si manda el rival. — Implementada
7. **Flecha de quién va ganando** (▲ a tu favor / ▼ en contra) junto a la diferencia. — Implementada
8. **El rival tiene nombre en los eventos**: «¡María te superó!», «Lo dio María», «Ritmo de María…». — Implementada
9. **El avatar del líder se agranda** ligeramente y su lado del HUD se tiñe dorado. — Implementada
10. **Silueta con «?»** en el lobby mientras el invitado no entra. — Implementada
11. **Latido de conexión con milisegundos aproximados** del último poll («señal ≈123 ms») junto al punto de conexión. — Implementada
12. **Barra de preguntas del rival como «sombra»** que avanza en Carrera (además de la tuya). — Implementada
13. **Mini-mapa de carrera**: 40 casillas × 2 corredores que se pintan al avanzar (verde tú, rosa el rival, blanca parpadeante en la casilla actual). — Implementada
14. **Marcador de «asaltos» en el Duelo**: preguntas respondidas por cada uno, siempre a la vista. — Implementada
15. **Avisos de guerra de Carrera**: «¡María se enfrenta al JEFE!» cuando el rival llega a 12 respuestas y «¡María logró una SUPERNOVA!» cuando su energía se reinicia tras un acierto. — Implementada

#### B. Combate y daño (16–30)

16. **Barras de VIDA «tug-of-war»**: una sola barra dividida que se mueve con la diferencia de puntos. — Implementada
17. **Números de HP derivados y honestos**: HP = 1000 ± diferencia/2 (mínimo 0) para cada jugador. — Implementada
18. **«K.O. TÉCNICO» solo como texto** si la diferencia llega a ±1000: anuncia, pero **nunca corta la partida**; el final lo decide el reloj del servidor. — Implementada
19. **Números de daño flotantes**: tus puntos vuelan como golpe (⚔️ N) sobre el avatar del rival al acertar. — Implementada
20. **Golpe crítico visual**: respuesta perfecta = flash y banner dorados «¡CRÍTICO!» con partículas doradas. — Implementada
21. **Sacudida de pantalla pequeña al recibir «daño»** (el rival acierta), desactivada con `prefers-reduced-motion`. — Implementada
22. **Viñeta roja breve y persistente** en los bordes cuando vas perdiendo por más de 200 puntos. — Implementada
23. **Flash verde al remontar**: destello verde en los bordes en el instante del sorpasso. — Implementada
24. **Partículas al acertar**: explosión ligera de DOM sobre la opción correcta (sin canvas, rendimiento móvil primero). — Implementada
25. **Estela de fuego según combo/fuego**: el combo ≥3 arde con resplandor CSS y el multiplicador de Carrera brilla con el color de su fuego. — Implementada
26. **Contador de «golpes» de cada uno**: aciertos tuyos y del rival junto a los asaltos. — Implementada
27. **Sonido de impacto con pitch por racha**: cada acierto suena más agudo según tu combo. — Implementada
28. **Golpe final distinto**: el acierto que cierra la partida suena con tambor + campana, diferente a todos los demás. — Implementada
29. **Su acierto también se oye como amenaza**: tono grave cuando el rival suma (ver también 63). — Implementada
30. **Marco dorado del líder**: el lado del HUD de quien va ganando se ilumina; cambia de manos en vivo. — Implementada

#### C. Tensión temporal (31–42)

31. **Cuenta atrás 3-2-1 con zoom y golpe de tambor** en cada número (y tambor mayor en el «¡TIME RUSH!»). — Implementada
32. **Últimos 10 s: reloj gigante pulsante** en rojo (clase de peligro sobre el cronómetro). — Implementada
33. **Últimos 10 s: el borde de la pantalla respira en rojo** (viñeta animada). — Implementada
34. **Últimos 10 s: tick sonoro cada segundo.** — Implementada
35. **Últimos 5 s: latido + vibración corta por segundo** (si el dispositivo lo permite). — Implementada
36. **Cámara lenta falsa al acabar**: congelamiento de 650 ms con «¡TIEMPO!» antes de los resultados. — Implementada
37. **Aviso de mitad de partida**: «¡MITAD DE PARTIDA!» con tambor al cruzar el 50 % del reloj. — Implementada
38. **«¡CUERPO A CUERPO!»**: si la diferencia es <50 en los últimos 10 s, banner y borde dorado. — Implementada
39. **Racha de remontada**: pasar de perder a ganar dispara fanfarria y «¡REMONTADA!». — Implementada
40. **«¡VICTORIA APLASTANTE!»** al ganar por más de 500 (celebración, no humillación: habla de tu victoria, no del rival). — Implementada
41. **«¡POR UN PELO!»** al perder por menos de 50: la derrota se presenta como casi-victoria que pide revancha. — Implementada
42. **La muerte súbita también aprieta el reloj**: sus 15 s heredan ticks, latido y viñeta de los últimos segundos. — Implementada

#### D. Muerte súbita — servidor (43–47)

43. **Activación justa**: al expirar el tiempo reglamentario con empate exacto **y partida viva** (alguien respondió en los últimos 10 s), la sala pasa al estado `suddendeath` durante 15 s. El empate con la partida dormida se cierra como empate de siempre: no se resucitan batallas muertas. — Implementada
44. **La misma pregunta para los dos**: el desempate usa el índice mayor del mazo y quien iba detrás salta a ese índice (sus estadísticas no cambian; solo se iguala el examen final). — Implementada
45. **El primer acierto gana al instante**; fallar no avanza de pregunta pero **bloquea 3 s** al que falla (y solo a él), dejando al rival libre para ganar. — Implementada
46. **Si nadie acierta en 15 s, gana la mayor precisión**; si también empata, empate final honesto. Los resultados marcan `winnerReason: 'suddendeath'`. — Implementada
47. **Cliente de muerte súbita**: anuncio a lo grande con tambores y vibración, banner permanente con la cuenta del bloqueo propio, y reloj de 15 s en el HUD. — Implementada

#### E. Resultados y revancha (48–60)

48. **Confeti de victoria** al ganar (lluvia CSS ligera). — Implementada
49. **Confeti denso en victoria aplastante** (margen ≥500): más piezas, misma lluvia. — Implementada
50. **Trofeo animado** que flota en la pantalla de resultados. — Implementada
51. **«Momento decisivo»**: con el historial de puntajes del poll se calcula el segundo en que el ganador tomó la ventaja y no la soltó. — Implementada
52. **Momento decisivo de reserva**: sin historial suficiente, se muestra la mejor racha de cada uno (dato real del resumen del servidor). — Implementada
53. **Comparativa golpe a golpe**: precisión, aciertos/respondidas, tiempo medio, mejor combo (y fuego máximo en Carrera) frente a frente. — Implementada
54. **Revancha con presión social sana**: si tu rival vota revancha, su aviso y el botón pulsan en dorado: «¡Tu rival quiere revancha!». — Implementada
55. **Racha de victorias de la sesión en resultados**: «Contra María vas 2-1 en esta sesión» (sessionStorage, por rival). — Implementada
56. **La misma racha en el lobby**: antes de la revancha ves cómo va vuestra serie de la sesión. — Implementada
57. **Compartir resultado por WhatsApp** con texto guerrero según el resultado («Te gané 850-720 en el Duelo Relámpago de KELO… ¿te atreves?», variante de derrota con revancha y variante de empate). — Implementada
58. **Frase de cierre según el resultado**: 3 variantes rotando para victoria, derrota y empate, siempre en tono deportivo y sin humillar. — Implementada
59. **En derrota, «Repasar mis errores» va primero** y como botón principal: el aprendizaje manda incluso perdiendo. — Implementada
60. **Titular de guerra en resultados**: «¡Ganada en MUERTE SÚBITA!», «¡VICTORIA APLASTANTE!», «¡POR UN PELO!» o «Nadie cedió ni un milímetro», según lo que pasó de verdad. — Implementada

#### F. Audio y háptica (61–70)

61. **Tambores de guerra en el lobby** cuando ambos jugadores están listos (dos golpes, una vez por partida). — Implementada
62. **Golpe por acierto con pitch por racha** (ver 27): la racha se oye subir. — Implementada
63. **Sonido grave de amenaza** cuando el rival acierta. — Implementada
64. **Subida de tensión sonora** en los últimos 10 s (ticks) y 5 s (latido). — Implementada
65. **Fanfarria de victoria**: arpegio ascendente de 5 notas. — Implementada
66. **Sonido de derrota sobrio**: tres notas descendentes suaves, sin burla ni estridencia. — Implementada
67. **Click de UI** en los botones del PvP. — Implementada
68. **El toggle de silencio lo silencia TODO** lo de guerra (tambores, golpes, fanfarrias): una sola puerta, `beep()`. La única excepción es la lectura activa al acierto, que es la lección y sigue la regla del fundador. — Implementada
69. **Volumen maestro constante**: los niveles de ganancia son fijos y moderados; la intensidad la dan timbre y ritmo, nunca un volumen que tape las oraciones en inglés. — Implementada
70. **Háptica con criterio**: vibración en cuenta atrás, sorpasso, muerte súbita y últimos 5 s; nada con `prefers-reduced-motion`. — Implementada

#### G. Micro-interacciones (71–80)

71. **Botones con muelle (spring)** al pulsar: rebote físico suave en todos los botones del PvP. — Implementada
72. **Las opciones «golpean» al elegirlas**: escala + flash instantáneos al toque. — Implementada
73. **La correcta explota en partículas** (ver 24; doradas si fue perfecta). — Implementada
74. **La incorrecta «se rompe»**: vibración visual con rotación de grieta (CSS) además del temblor clásico. — Implementada
75. **Combo con llamas CSS** a partir de racha 3 (resplandor parpadeante). — Implementada
76. **El multiplicador crece físicamente** con el fuego en Carrera (escala por nivel). — Implementada
77. **Barra de tiempo con el borde «quemado»**: el extremo que avanza lleva brillo rojizo, como una mecha. — Implementada
78. **La pregunta entra con slide** y su número se presenta como **«ASALTO N»**. — Implementada
79. **Tu avatar celebra al acertar (bounce) y tiembla al fallar.** — Implementada
80. **Las casillas del mini-mapa se pintan al avanzar** ambos corredores (ver 13), con la casilla actual pulsando. — Implementada

**Conteo: 80 ítems — 80 implementadas, 0 dejadas a medias dentro del
catálogo.** Lo que sigue NO forma parte de las 80 y queda anotado como
fase 2, con su porqué:

- **Aviso «¡El rival derrotó al JEFE!»**: el estado público no expone la
  vida del jefe del rival (solo la propia, en la respuesta de cada
  respuesta); anunciarlo exigiría exponer `bossHp` del rival en
  `publicPlayer`. El aviso de *aparición* del jefe rival (ítem 15) sí es
  exacto: el jefe aparece tras su respuesta nº 12.
- **Perfectos del rival en la comparativa**: el resumen del servidor no
  trae el conteo de perfectos por jugador; la comparativa usa los campos
  reales que sí trae (ítem 53).
- **Fantasma histórico de la mejor marca del rival**: no hay datos
  históricos persistidos por rival (las salas son efímeras a propósito);
  el registro de sesión (ítems 55-56) cubre la memoria dentro de la
  sesión sin inventar marcas.
- **HP que corta la partida antes de tiempo**: descartado por diseño, no
  por fase: el reloj del servidor es el único juez del final (ítem 18).

### Reglas éticas respetadas

- Sin apuestas, sin monedas en juego, sin pérdidas de progreso ni de
  conocimientos: el HP es una visualización de la ventaja, no un recurso.
- Sin humillación: los textos celebran tu victoria o enmarcan la derrota
  como casi-victoria con aprendizaje («¡POR UN PELO!», errores primero).
- Sin recompensas aleatorias nuevas: la puntuación es exactamente la de
  antes en ambas modalidades; la muerte súbita no da puntos extra, solo
  desempata con la misma pregunta.
- Sin presión comercial: nada del paquete vende nada; compartir el
  resultado es opcional y lo escribe el propio jugador.
- Accesibilidad: `prefers-reduced-motion` apaga sacudidas, partículas,
  confeti, congelamiento y vibraciones; el volumen es constante y
  moderado y nunca tapa la lectura de las oraciones.

### Pruebas

- Suites anteriores intactas: `tests/pvp-engine.test.mjs` 15/15 y
  `tests/pvp-race.test.mjs` 12/12 (27/27 en total), incluida la prueba de
  empate clásico, que sigue cerrando como `finished` con
  `winnerReason: 'score'`: sus respuestas ocurren al principio y la
  partida llega «dormida» al final, así que la muerte súbita no se activa.
- Nueva suite `tests/pvp-war.test.mjs` (11 pruebas) para la muerte
  súbita: activación con empate vivo, misma pregunta con salto al índice
  mayor, primer acierto que gana y marca `winnerReason`, bloqueo de 3 s
  solo para quien falla (con reintento rechazado y desbloqueo a los 3 s),
  expiración por precisión, empate final si la precisión también empata,
  empate dormido sin muerte súbita, no-empate sin muerte súbita, muerte
  súbita en Carrera y abandono durante el desempate.
- Cliente verificado con `node --check` sobre `pvp.mjs`.

### Despliegue

El mismo **Manual Deploy en Render (`kelo-software-inbox`)** que está
pendiente activa a la vez el Duelo Relámpago, la Carrera y este paquete
de guerra (la parte de servidor es solo el motor actualizado; el cliente
llega solo por GitHub Pages). Sin despliegue nuevo adicional, sin
migraciones nuevas: `winnerReason` viaja en el resultado existente y la
persistencia best-effort lo ignora si su tabla no lo conoce.

# KELO Time Rush · PvP — «80 MEJORAS A LA EXPERIENCIA»

> El viaje COMPLETO fuera y alrededor de la batalla: invitar, esperar, jugar,
> fallar la conexión, volver y repetir. No repite ninguna de las 80 de
> inmersión en batalla («Batalla a muerte»): aquellas viven DENTRO del duelo;
> estas viven antes, después y cuando algo sale mal.
>
> **Conteo exacto: 80 ítems** = Invitación y llegada 12 · Lobby y espera 12 ·
> Resiliencia y errores 13 · Accesibilidad e inclusión 10 · Rendimiento
> percibido 8 · Social y viralidad 9 · Retención y progreso 10 · Confianza y
> claridad 6. **Estado: 80 implementadas, 0 en fase 2 dentro del catálogo**
> (con 3 reinterpretaciones honestas declaradas al final).
>
> Código: `site/academy/time-rush/exp.mjs` (lógica pura, nuevo),
> `site/academy/time-rush/pvp.mjs`, `site/academy/time-rush/pvp.css`.
> Pruebas: `tests/pvp-exp.test.mjs` (12 nuevas) + las 38 de siempre intactas.

## Bloque 1 · Invitación y llegada (1–12)

1. **Tarjeta de invitación personalizada** — «{nombre} te desafía» con el avatar grande del anfitrión: el invitado sabe quién le reta antes de tocar nada. *Implementada*
2. **Copiar enlace con confirmación** — el botón confirma «✅ Copiado» durante 2 s. *Implementada*
3. **Compartir nativo con respaldo** — `navigator.share` si existe; si no, copia el enlace al portapapeles. *Implementada*
4. **Caducidad visible del enlace** — el anfitrión ve la cuenta atrás 15:00 en su lobby desde el primer segundo. *Implementada*
5. **Enlace expirado amable** — pantalla propia para el 410: qué pasó, «pídele otro» y dos salidas (pedirlo o crear tú el desafío). *Implementada*
6. **Antes de entrar, todo claro** — el invitado ve modo, duración en segundos, «sin registro», que necesita sonido y en cuánto caduca el enlace. *Implementada*
7. **Apodo con memoria y sugerencias** — el último apodo se recuerda (localStorage) y hay 6 sugerencias de un toque en chips. *Implementada*
8. **Validación amable del apodo** — mientras escribes: vacío avisa «jugarás como Invitado», más de 24 letras se recorta con aviso. Nunca bloquea jugar. *Implementada*
9. **«¡Estoy listo!» protagonista** — si el rival ya votó listo, tu botón pulsa y lo dice: «¡Tu rival ya está listo!». *Implementada*
10. **Sala ya ocupada, mensaje claro** — si la invitación ya tiene rival (o la sala se cerró), el invitado lo lee sin culpas y con salida. *Implementada*
11. **«Tu rival ya entró» en segundo plano** — sonido suave al entrar el rival y, si la pestaña está detrás, el título parpadea «👋 ¡Tu rival entró!» hasta que vuelves; también se anuncia por aria-live. *Implementada*
12. **Título y favicon por estado** — ⏳ esperando · 🎯 rival en sala · ⚔️ a luchar · 💥 muerte súbita · 🏆 resultado, en título y favicon emoji. *Implementada*

## Bloque 2 · Lobby y espera (13–24)

13. **Barra de progreso de la sala** — Enlace creado → Rival en la sala → Los dos listos → ¡A luchar!, con el paso actual en ámbar. *Implementada*
14. **«Qué va a pasar» en 3 pasos** — entra sin registro · los dos tocan Listo · tantos segundos de juego, con iconos. *Implementada*
15. **Anillo de caducidad** — anillo SVG que se vacía con los 15 minutos junto a la cuenta atrás. *Implementada*
16. **Re-enviar invitación** — los botones de compartir (WhatsApp / nativo / copiar) siguen vivos durante toda la espera con el mismo enlace. *Implementada*
17. **Cancelar con confirmación** — salir del lobby pide un segundo toque que avisa de la salida. *Implementada*
18. **«Parece que tardará»** — a los 60 s sin rival aparece la sugerencia de compartir otra vez. *Implementada*
19. **Presencia del rival** — su tarjeta muestra «sin conexión desde hace Xs» cuando su señal cae. *Implementada (reinterpretada: ver notas)*
20. **Tu propia conexión a la vista** — punto en la barra superior: verde <600 ms, ámbar <2 s, rojo reconectando, con la latencia en el tooltip. *Implementada*
21. **Rival que se va del lobby** — su tarjeta dice «Se fue 👋» y un aviso recuerda que el enlace sigue vivo hasta caducar. *Implementada*
22. **Espera sin música** — nada de música ambiente: el pulso visual vive en el botón de Listo (ítem 9). *Implementada*
23. **Modalidades explicadas** — tarjetas de selección con nombre, duración y una línea por modo (ya existían y se mantienen como están). *Implementada*
24. **«Sube el volumen» con prueba** — botón «Probar sonido» en el lobby y en la tarjeta del invitado: tres tonos y confirmación escrita. *Implementada*

## Bloque 3 · Resiliencia y errores (25–37)

25. **«Despertando la arena…»** — si el servidor tarda >2,5 s (Render dormido), aviso con barra indeterminada y texto honesto, en crear, unirse y recuperar. *Implementada*
26. **Backoff automático** — polls fallidos reintentan sumando 1 s, 2 s, 4 s (tope) al ritmo normal. *Implementada*
27. **Banner de reconexión con cuenta** — «📡 Conexión perdida… reconectando (intento N). Tu partida sigue viva en el servidor.»: no bloqueante y con el intento visible. *Implementada*
28. **Recuperación tras recargar** — sala y credenciales en sessionStorage: al volver, si la partida sigue vuelves a ella; si terminó, ves los resultados; si murió, aviso claro. *Implementada*
29. **Sala inexistente con salida** — 404/401 del poll → pantalla clara con CTA «Crear un desafío nuevo» y código `sala-404`. *Implementada*
30. **Doble toque protegido** — una sola respuesta por pregunta: bloqueo por estado + botones deshabilitados, explícito en el código. *Implementada*
31. **Confirmación optimista** — tu opción se marca ✓ al instante; el servidor confirma; si rechazara, la marca se deshace y avisa «No se registró tu respuesta [código]. Toca de nuevo.». *Implementada*
32. **Anti-abandono del navegador** — `beforeunload` solo durante la partida (playing/muerte súbita); fuera de ella, cerrar es libre. *Implementada*
33. **Salir avisando al rival** — confirmación en dos toques y salida real por la ruta `/leave` del motor: el rival lo ve. *Implementada*
34. **Errores en español con código** — todo error visible lleva su código interno pequeño ([410], [sala-404], [red]…) para soporte. *Implementada*
35. **Sin conexión no rompe nada** — listeners `offline`/`online` con banner propio y reintento al volver; el overlay del PvP es autocontenido y sus fallos nunca tumban el resto de la página. *Implementada*
36. **Audio bloqueado por el navegador** — aviso único con botón «Activar sonido» cuando el AudioContext queda suspendido. *Implementada*
37. **Registro local de errores** — últimos 5 errores solo en memoria, en el desplegable «¿Problemas?» del pie, listos para contárselos al equipo KELO. *Implementada*

## Bloque 4 · Accesibilidad e inclusión (38–47)

38. **Responder con teclado** — 1–4 y A–D eligen opción; Enter confirma Listo, Revancha o Aceptar. *Implementada*
39. **Foco visible siempre** — contorno dorado `:focus-visible` en todos los controles del PvP. *Implementada*
40. **aria-live en eventos clave** — rival entró, cuenta atrás (región existente), resultado e hitos se anuncian a lectores de pantalla. *Implementada*
41. **Texto grande** — toggle en ⚙️ Ajustes: lede, opciones, prompt y botones crecen. *Implementada*
42. **Menos movimiento** — toggle propio que, sumado al `prefers-reduced-motion` del sistema, apaga animaciones, partículas, confeti y sacudidas. *Implementada*
43. **Paleta segura para daltonismo** — toggle que cambia vida/progreso/mini-mapa a azul/naranja en vez de verde/rojo. *Implementada*
44. **Contraste verificado** — textos principales #f8fafc y secundarios #cbd5e1 sobre el fondo #0b1026 del overlay: ≥7:1 y ≥4,5:1 respectivamente (verificado por inspección de la paleta). *Implementada*
45. **Feed textual de eventos** — los últimos 4 eventos de la partida por escrito («🔔 María acertó (+125)», «❌ Fallaste: la correcta era…»): los sonidos de la partida, subtitulados. *Implementada*
46. **Vibración con su interruptor** — se apaga por separado del sonido en Ajustes. *Implementada*
47. **Una mano, zona inferior** — acciones de 58–64 px (mínimo 48 px en todo control) y opciones grandes al alcance del pulgar. *Implementada*

## Bloque 5 · Rendimiento percibido (48–55)

48. **Esqueleto de pregunta** — la primera pregunta muestra un esqueleto con brillo mientras llega: cero saltos de layout. *Implementada*
49. **Manifiesto de audio precargado** — `loadManifest()` se dispara al entrar al lobby, no a mitad de batalla. *Implementada*
50. **Avatares sin CLS** — tamaño fijo (min-height) para avatar grande y de HUD: nada se mueve cuando cargan. *Implementada*
51. **Poll adaptativo** — 400 ms en cuenta atrás, 600 ms en batalla, 700 ms en listos, 1,2 s en lobby, 2,5 s en resultados (+ backoff si falla). *Implementada*
52. **Pestaña oculta = pausa** — `visibilitychange` pone las animaciones en pausa y detiene el parpadeo del título al volver. *Implementada*
53. **Indicador «en vivo»** — el punto de conexión (ítem 20) con la latencia aproximada del último poll. *Implementada*
54. **Cuenta atrás sin esperar al poll** — la respuesta del POST de Listo ya trae el estado: si los dos están listos, la cuenta atrás pinta en ese instante. *Implementada*
55. **Peso cero extra** — sin dependencias ni archivos nuevos salvo `exp.mjs`; todo lo demás vive en los archivos de siempre. *Implementada*

## Bloque 6 · Social y viralidad (56–64)

56. **Invitación con texto por modo** — Duelo y Carrera se comparten con textos distintos (`EXP.shareInviteText`). *Implementada*
57. **Resultado con serie** — compartir el resultado incluye «La serie va 2–1» contra ese rival. *Implementada*
58. **Revancha pública** — «Desafiar de vuelta» crea una sala NUEVA desde resultados y comparte su enlace por WhatsApp. *Implementada*
59. **Tarjeta de resultado copiable** — texto formateado (modo, marcador, precisión, serie) listo para pegar donde sea. *Implementada*
60. **Desafiar a otro amigo sin salir** — botón directo en resultados que abre el formulario de desafío. *Implementada*
61. **Grupo de la academia, sin duplicar CTA** — el enlace al grupo de WhatsApp vive DENTRO de la tarjeta de conversión del invitado, junto a «Crear mi cuenta gratis»: una sola tarjeta, dos puertas. *Implementada*
62. **«Tus rivales»** — lista local de rivales frecuentes con su serie, en «Mis batallas». *Implementada*
63. **Retar con contexto** — desde «Tus rivales» o desde la serie abierta, el formulario abre con el rival ya nombrado y tu última modalidad elegida. *Implementada*
64. **Previsualización de la invitación** — en el lobby, «👀 Ver cómo lo verá tu amigo» muestra la tarjeta tal como la recibe. *Implementada*

## Bloque 7 · Retención y progreso personal (65–74)

65. **Historial local** — últimas 20 partidas (modo, rival, marcador, fecha, muerte súbita) con pantalla «Mis batallas». *Implementada*
66. **Récords por modalidad** — partidas, victorias, mejor puntaje y mejor combo, global y por Duelo/Carrera. *Implementada*
67. **Serie persistente** — la serie contra cada rival ya no muere con la sesión: vive en localStorage (la de sesión de «Batalla a muerte» se lee como respaldo). *Implementada*
68. **Hitos honestos** — primera victoria, 10 partidas, 5 victorias y primera muerte súbita ganada, con celebración discreta en resultados. Sin premios falsos: son hechos de tu historial. *Implementada*
69. **«Tu semana»** — partidas y victorias de los últimos 7 días en «Mis batallas». *Implementada*
70. **Repasar errores desde el historial** — los errores de tu última batalla con fallos quedan guardados y se repasan desde «Mis batallas». *Implementada*
71. **Borrar historial con confirmación** — dos toques y se borra historial, series e hitos vistos. *Implementada*
72. **Racha de días** — días consecutivos jugando al PvP, solo informativa (si hoy no jugaste, la de ayer sigue viva). *Implementada*
73. **Serie abierta al abrir** — si un rival frecuente te va ganando, el formulario lo dice: «María te va ganando 3–2… ¿Revancha?». *Implementada*
74. **Privacidad en una línea** — «Todo esto vive solo en este teléfono», en «Mis batallas» y en el pie del PvP. *Implementada*

## Bloque 8 · Confianza y claridad (75–80)

75. **«¿Cómo funciona?»** — desplegable en el formulario: el servidor decide, mismo mazo, invitados sin registro. *Implementada*
76. **Reglas en una línea** — «🎓 Gratis · sin apuestas · sin registro para tu amigo · solo inglés», visible antes de la primera partida y en la tarjeta del invitado. *Implementada*
77. **Indicador de equidad en el lobby** — «⚖️ Mismo mazo para los dos · Reloj del servidor · Sin trampas». *Implementada*
78. **Si cierras la página…** — explicado en el desplegable: en el lobby el enlace vive 15 min; en partida, abandono a los 45 s sin señal. *Implementada*
79. **Build visible** — «KELO PvP · build exp-2026.12.10 · v1.1-exp» en el pie de todas las pantallas, para soporte sin adivinanzas. *Implementada*
80. **Política de apodos** — junto al campo, en anfitrión e invitado: «Sé amable: tu rival verá tu apodo. Nada de insultos, esto es una academia. 💛». *Implementada*

## Reinterpretaciones honestas (sin fase 2 dentro del catálogo)

- **Ítem 19 (presencia):** el motor expone `connected` (señal <10 s), no el
  `lastSeen` en crudo. El «hace Xs» se mide en el cliente desde el poll en que
  la señal cayó: exacto a ±1 poll, sin tocar el servidor.
- **Conteos por bloque:** la distribución final es 12+12+13+10+8+9+10+6
  = 80 (resiliencia absorbió el registro de errores como ítem propio y
  social se quedó en 9 fusionando previsualización y contexto en el bloque,
  sin perder ninguna de las dos).
- **Ítem 44 (contraste):** verificado por inspección de la paleta del CSS
  existente (colores ya en producción), no con herramienta automática.
- **`index.html` de Time Rush:** no está en esta carpeta de build y no hizo
  falta tocarlo: el PvP entero se inyecta desde `pvp.mjs`, como siempre.
- **Sonido con la pestaña en segundo plano (ítem 11):** algunos navegadores
  móviles silencian audio sin foco; el parpadeo del título funciona siempre.

## Reglas éticas (intactas)

Sin cuentas nuevas, sin servidor nuevo, sin apuestas ni premios falsos, sin
presión comercial nueva (la tarjeta del invitado es la de siempre, con el
grupo integrado). La lectura activa al acierto NO se toca. Todo el progreso
personal es local y borrable por el propio jugador.

## Despliegue

No requiere despliegue nuevo más allá del **mismo Manual Deploy de Render
pendiente** (`kelo-software-inbox`) que ya esperaban Duelo + Carrera +
Batalla a muerte + Library: el cliente se sirve por GitHub Pages como
siempre y no hay migraciones nuevas (todo el paquete es cliente + `exp.mjs`).

## Cómo probar cada bloque (dos teléfonos, redes distintas)

1. **Invitación:** crea una sala, abre el enlace en el otro teléfono sin
   sesión: tarjeta personalizada, info previa, chips de apodo; deja caducar
   un enlace (15 min) y ábrelo: pantalla amable del 410.
2. **Lobby:** mira los 4 pasos avanzar, el anillo vaciarse, la sugerencia a
   los 60 s; apaga el wifi del rival 15 s y vuelve: «sin conexión desde
   hace Xs»; prueba el sonido.
3. **Resiliencia:** recarga la página a mitad de partida: vuelves a la
   batalla. Modo avión 10 s en partida: banner con intentos y recuperación
   sola. Espera a que Render duerma y crea una sala: «Despertando la arena…».
4. **Accesibilidad:** juega una partida solo con teclado (1–4); activa los
   cuatro ajustes en ⚙️ y repite: texto grande, calma, azul/naranja, sin
   vibración; lee el feed de eventos con el teléfono en silencio.
5. **Rendimiento:** entra al lobby y empieza: el manifiesto ya cargó (la
   primera lectura no espera); cambia de pestaña y vuelve: nada se congela.
6. **Social:** comparte resultado (lleva la serie), copia la tarjeta, usa
   «Desafiar de vuelta» y entra con su enlace desde el otro teléfono.
7. **Retención:** juega 2 partidas contra el mismo rival y abre «Mis
   batallas»: historial, serie persistente, semana, hitos; borra el
   historial con sus dos toques.
8. **Confianza:** lee el pie (build), el desplegable «¿Cómo funciona?» y la
   línea de reglas antes de tu primera partida del día.

## Pruebas automáticas

`node --test tests/pvp-engine.test.mjs tests/pvp-race.test.mjs tests/pvp-war.test.mjs tests/pvp-exp.test.mjs`
→ **50/50** (38 previas intactas + 12 nuevas de `exp.mjs`: historial con
tope 20, series, hitos de una sola celebración, récords, semana, racha de
días, apodo amable, backoff 1/2/4 s, poll adaptativo, anillos de errores y
feed, textos de compartir y storage corrupto sin roturas).
`node --check` limpio en `pvp.mjs`, `exp.mjs`, `engine.mjs` y `http.mjs`.

## «Diversión» — tercer paquete de 80 mejoras del PvP (Duelo Relámpago + Carrera Time Rush)

Orden del fundador (2026-12-10): la batalla ya se siente a muerte (paquete
«Batalla a muerte») y el viaje ya es impecable (paquete «Experiencia»);
ahora toca que sea **divertida por dentro**: variedad, sorpresas justas,
poderes que se ganan sabiendo, humor y personalización.

Reglas duras que este paquete NO rompe:

- **Modo ético intacto**: sin apuestas con dinero, sin premios aleatorios
  comprables, sin pérdidas de progreso. El único azar es el calendario de
  eventos, y es **simétrico y anunciado**: mismo índice de mazo = mismo
  evento para los dos, y se anuncia con fanfarria al llegar.
- **Ningún poder ataca al rival.** Todos te ayudan a ti. «Congelar rival»
  se rechazó por diseño: frustrar no es divertir.
- **La lectura activa al acierto no se toca**: sigue sonando la respuesta
  correcta con la KELO Audio Library en el instante del acierto (en
  ESPEJO se lee la correcta REAL, que es la lección del giro).
- **El servidor sigue siendo el juez**: poderes, eventos, doble o nada,
  jefe y reacciones los valida `src/pvp/engine.mjs`; el cliente solo pide
  y pinta. Sin archivos de audio nuevos: todo es WebAudio/TTS existente.
- **La muerte súbita se juega a cara descubierta**: sin eventos, sin
  poderes, sin doble o nada. Solo reacciones.

Decisiones de adaptación (relojes compartidos): el «+3 segundos» clásico
no existe aquí porque el reloj es UNICO y compartido (en Duelo y en
Carrera manda el mismo `endsAt` del servidor); por eso el premio a los
perfectos es el 50/50, válido en ambos modos. El ESCUDO se **arma con
botón** en vez de ser automático: elegir cuándo jugártela es la decisión
divertida, y de paso ningún fallo «gratis» contamina las reglas de
combo/fuego de siempre.

### Catálogo de las 80 mejoras

#### A. Poderes ganados por saber — servidor (1–14)

1. **ESCUDO se gana a racha 3**: tres aciertos seguidos y el poder entra en tu banco. — Implementada
2. **ESCUDO se arma con botón grande**: tu próximo fallo no rompe tu racha ni tu fuego, no deja error para repasar y no baja tu precisión de golpe; se consume al salvarte. — Implementada
3. **×2 SIGUIENTE se gana a racha 5**: el poder de duplicar se gana con la misma racha que ya daba el bonus de combo. — Implementada
4. **×2 SIGUIENTE se arma y se gasta solo al acertar**: si fallas, sigue armado esperándote; al acertar, tus puntos de esa respuesta se duplican (tras eventos y doble o nada). — Implementada
5. **LUPA se gana a racha 4.** — Implementada
6. **LUPA revela la primera letra** de la respuesta correcta de tu pregunta actual, validada por el servidor. — Implementada
7. **50/50 se gana con 3 perfectos acumulados** (aciertos en <1,4 s fuera del modo escucha, como en session.mjs). — Implementada
8. **50/50 elimina 2 opciones falsas de TU pregunta**: el servidor marca cuáles; el rival no ve tus eliminadas, son tu poder. — Implementada
9. **SEGUNDA OPORTUNIDAD se gana a racha 7.** — Implementada
10. **SEGUNDA OPORTUNIDAD repite la pregunta que acabas de fallar**: 50 puntos planos si aciertas, sin rapidez ni combo; si vuelves a fallar, no se duplica el error. Caduca en cuanto respondes otra pregunta. — Implementada
11. **COMODÍN DE FRASE se gana acertando una pregunta de escucha.** — Implementada
12. **COMODÍN DE FRASE revela el texto de la frase** en una pregunta de escucha (usando la misma resolución de audio de `reading.mjs` para escucharla): la escucha se convierte en lectura, una vez. — Implementada
13. **Banco máximo de 2 poderes**: si está lleno, el nuevo no entra. Úsalos o piérdelos: esa tensión es parte del juego. — Implementada
14. **El rival VE cuando usas un poder**: el uso queda registrado en el servidor (`lastPower`) y su pantalla anuncia «¡María usó 🎯 50/50!». — Implementada

#### B. Eventos sorpresa simétricos — servidor (15–26)

15. **Calendario determinista por semilla de sala**: la misma semilla produce el mismo calendario en cualquier máquina (`buildEventCalendar` + mulberry32), y la revancha estrena calendario. — Implementada
16. **Espejo de índices**: el evento depende del ÍNDICE del mazo, así que el rival vive exactamente el mismo evento al llegar a esa pregunta, también en Carrera (donde cada uno va a su ritmo). En Batalla el calendario cae en las preguntas 10/20/30; en Carrera en la 20/30/40, para que su primera mitad siga siendo el espejo prístino de session.mjs. — Implementada
17. **Anuncio con fanfarria al empezar cada evento**: banner de color propio, sonido propio y línea en el feed de eventos, en la pantalla de quien llega a esa pregunta. — Implementada
18. **PREGUNTA DE ORO**: esa pregunta vale ×3. — Implementada
19. **RONDA RELÁMPAGO**: durante 3 preguntas, acertar en menos de 2 s vale ×2. — Implementada
20. **ESPEJO**: la pregunta pide la opción INCORRECTA y el motor valida al revés (acertar = evitar la correcta). — Implementada
21. **ESPEJO justo y pedagógico**: fallar el espejo no deja error para repasar (¡sabías la respuesta!) y al resolverlo la lectura activa lee la correcta REAL en voz alta. — Implementada
22. **CADENA**: durante 5 preguntas, tus aciertos seguidos suman +10, +20, +30… extra; un fallo rompe la cadena (no el evento). — Implementada
23. **PREGUNTA GIGANTE**: la pregunta de frase completa suma +100 al acierto (en Batalla equivale a una base de 200). — Implementada
24. **NIEBLA**: la pregunta se presenta solo en audio (como las de escucha) y vale ×2. — Implementada
25. **DOBLE O NADA personal y opcional**: botón explícito sobre tu pregunta actual, una vez por partida; acierto ×2, fallo −50 puntos con suelo en 0. Lo activas tú: nunca es azar impuesto y jamás es dinero. — Implementada
26. **Los eventos nunca contaminan el desempate**: en muerte súbita no hay eventos ni poderes (ver Reglas duras). — Implementada

#### C. El JEFE FINAL compartido — servidor + cliente (27–34)

27. **Entra en los últimos 15 segundos de AMBAS modalidades**, con redoble de tambores y anuncio a los dos. — Implementada
28. **HP compartido de 600**: un solo jefe para los dos, no uno por jugador (el jefe personal de Carrera sigue siendo otra cosa y no se toca). — Implementada
29. **Tu daño son tus puntos**: cada acierto le baja al jefe exactamente los puntos que acabas de ganar (con eventos y ×2 incluidos). — Implementada
30. **Barra del jefe en vivo para ambos**, con el daño de cada jugador siempre visible: sabes quién está cargando al equipo… contra el otro. — Implementada
31. **Si cae, +150 al que más daño hizo**, sumado por el servidor al cierre ANTES de decidir el ganador (puede voltear la partida, y es justo: lo ganaste pegando). — Implementada
32. **Empate de daño: +150 para los dos.** El jefe cayó entre ambos y ambos cobran. — Implementada
33. **Si escapa, no pasa nada**: ni castigo ni puntos. El jefe es una oportunidad, no una amenaza. — Implementada
34. **Resultados con el daño al jefe por jugador** y el bonus explicado en una línea («Bonus +150 para ti»). — Implementada

#### D. Personalización y humor — cliente + servidor (35–50)

35. **Grito de guerra elegible en el lobby**: 6 presets («¡Sin miedo al éxito!», «¡Modo bestia!»…). — Implementada
36. **Tu grito propio escrito** (máx. 40 letras), saneado en el servidor como el apodo. — Implementada
37. **Los dos gritos se ven en la pantalla VS**: el grito viaja con el jugador (`cry` en crear/unirse) y el rival lo lee en la cuenta atrás. — Implementada
38. **Tu grito aparece al llegar a racha de 5**, como banner en tu pantalla. — Implementada
39. **Título de combate «Francotirador»** en vivo bajo tu marcador cuando tu precisión llega al 90 % con 5+ respuestas. — Implementada
40. **Títulos «Relámpago» (velocidad media <1,2 s), «La Muralla» (usaste tu escudo), «El Regreso» (remontaste) y «Rey del Combo» (combo 8+)**, calculados de tus datos reales de la partida. — Implementada
41. **Marcos de avatar por hitos locales**: los hitos de `exp.mjs` visten tu avatar del HUD (bronce, plata, oro, diamante). Sin servidor: tu progreso vive en tu teléfono. — Implementada
42. **Celebraciones elegibles al ganar**: confeti, lluvia de palabras o tambores, desde los ajustes (se guarda en tu teléfono). — Implementada
43. **El jefe se duerme si nadie le pega en 5 s**: «💤 El jefe se durmió… ¡despiértalo a golpes!» (cliente, medido con los polls). — Implementada
44. **Frases del jefe al caer y al escapar**, en resultados y en el feed («El jefe escapó… ¡la próxima vez cae!»). — Implementada
45. **Apodos automáticos divertidos** para quien entra sin nombre: «Valiente Sin Nombre», «El Misterioso», «Agente Secreto», «Turista Perdido»… (servidor, en `sanitizeName`). — Implementada
46. **Reacciones rápidas durante la partida**: 4 botones (😤 🔥 👏 😅), sin texto libre: es imposible insultar con ellas. — Implementada
47. **El rival ve tu reacción flotando sobre tu avatar** (~2 s): la reacción viaja por el servidor y llega con el poll. — Implementada
48. **Enfriamiento de 3 s entre reacciones, validado en el servidor** (429 si te pasas): diversión sin spam. — Implementada
49. **Bocina divertida al reaccionar** (WebAudio, dos tonos de bocina de payaso serio). — Implementada
50. **Pose de derrota elegida por el propio perdedor** en resultados (🎭 dramática o 😂 divertida): el humor de la derrota lo firma quien perdió, nadie se burla de nadie. Es local: se elige tras el cierre. — Implementada

#### E. Variedad de rondas — cliente + motor (51–62)

51. **Cambio de ritmo visual: tema DÍA** en los asaltos 1–10 (el fondo de la arena amanece). — Implementada
52. **Tema ATARDECER** en los asaltos 11–20. — Implementada
53. **Tema NOCHE DE NYC** del asalto 21 en adelante: la partida «entra en la noche» mientras aprieta. — Implementada
54. **Asaltos con nombre propio**: la cabecera numera cada pregunta como asalto y la última se anuncia como ASALTO FINAL. — Implementada
55. **«LA ÚLTIMA»**: la pregunta 40 lleva chip especial de cierre. — Implementada
56. **Hitos sonoros de Carrera** a las 10, 20 y 30 respuestas (tambor + campana, y línea en el feed). — Implementada
57. **Mini-objetivo: acierta 3 seguidas** (check visual al cumplirlo). — Implementada
58. **Mini-objetivo: haz un perfecto** (<1,4 s). — Implementada
59. **Mini-objetivo: usa un poder.** — Implementada
60. **Insignia «Partida completa» en resultados** si cumples los 3 mini-objetivos. Sin puntos extra: el orgullo es el premio. — Implementada
61. **Racha de perfectos con contador propio** («Perfectos ×3» en el feedback) **y medalla de velocidad de tu último acierto** (⚡ <1 s · 🐢 >4 s, «sin prisa, pero seguro»). — Implementada
62. **El mazo «habla»**: cada 10 preguntas, un dato curioso del inglés aparece en el feed de eventos sin interrumpir el juego (lista local de 12). — Implementada

#### F. Resultados divertidos — cliente (63–72)

63. **Titulares según el guion de la partida**: remontada → «¡REMONTADA LEGENDARIA!», jefe cazado → «¡CAZASTE AL JEFE FINAL!», primera partida de tu historia → «¡DEBUT SOÑADO!». — Implementada
64. **«Premios de papel» para AMBOS jugadores**: las insignias se calculan de los datos reales del resumen; el perdedor también se lleva las suyas. — Implementada
65. **Premio «Francotirador»**: mejor precisión (con 5+ respuestas y ≥70 %). — Implementada
66. **Premio «Rey del Combo»**: mejor racha de la partida (5+). — Implementada
67. **Premio «Cazador del Jefe»**: más daño al JEFE FINAL. — Implementada
68. **Premio «Corazón de Acero»** para quien gana una muerte súbita (y «La Muralla» para quien usó su escudo, «Relámpago» para el más rápido, «El Regreso» para el que remontó desde −150). — Implementada
69. **Tu mejor momento**: tu acierto más rápido de la partida, con su tiempo («un acierto en 0,8 s»). — Implementada
70. **Comparación divertida** desde tu tiempo medio real («Respondiste en 0,8 s de media: ¿eres humano?»). — Implementada
71. **Botón «¡Otra, otra!»** como texto de la revancha cuando ganas (la lógica de revancha no cambia ni una coma). — Implementada
72. **Compartir el resultado incluye tu insignia**: el texto de WhatsApp lleva tu premio de papel (`badge` en `shareResultText`). — Implementada

#### G. Sonido divertido — cliente, WebAudio (73–80)

73. **Campana de oro** al empezar (y al ganar) el evento ORO, y al ganar el doble o nada. — Implementada
74. **Redoble de tambores** acelerado cuando entra el JEFE FINAL. — Implementada
75. **Arpegio juguetón** cuando el jefe cae (nada de risas grabadas: notas). — Implementada
76. **Bocina de reacción** (ver 49). — Implementada
77. **Glissando descendente del ESPEJO**: el sonido también va «al revés». — Implementada
78. **Pisada grave de la PREGUNTA GIGANTE** (tambor + 65 Hz). — Implementada
79. **Plinks crecientes de la CADENA**: cada eslabón suena más agudo que el anterior. — Implementada
80. **Glissando suave de la NIEBLA** y tambor con campana en los hitos de Carrera. — Implementada

### Fase 2 (fuera del conteo de 80, con el porqué)

- **Grito de guerra también en el lobby**: hoy el grito se ve en la
  pantalla VS de la cuenta atrás; pintarlo en las tarjetas del lobby es
  cosmético y queda para cuando se retoque esa pantalla.
- **Pose de derrota visible para el rival**: la pose se elige tras el
  cierre, cuando el rival ya mira su propio resultado; compartirla
  pediría un canal nuevo para un chiste de 2 s.
- **El jefe que «ataca»** (quitar tiempo o puntos): rechazado, no
  aplazado. Castigaría justo a quien está aprendiendo; el jefe solo
  recibe.
- **+3 segundos individuales**: imposible con el reloj compartido del
  servidor; su lugar lo ocupan el 50/50 y el ×2, válidos en ambos modos.
- **Congelar al rival / poderes que atacan**: prohibidos por diseño
  ético del paquete (ver Reglas duras).

### Pruebas

- Suites anteriores intactas: engine 15/15, race 12/12, war 11/11,
  exp 12/12 (**50/50**).
- Nueva `tests/pvp-fun.test.mjs`: **25/25** — calendario determinista,
  los 6 eventos (oro, espejo con su justicia, relámpago, cadena,
  gigante, niebla y oro en Carrera), ganar/usar los 6 poderes con sus
  límites (banco de 2, caducidad de la segunda oportunidad, comodín
  solo en escucha), doble o nada (ganar, perder con suelo, una sola
  vez), JEFE FINAL (aparición, daño = puntos, caída, +150 al mayor
  daño, escape sin castigo), reacciones (visibilidad, cooldown, lista
  cerrada), grito de guerra saneado, muerte súbita sin poderes y las
  rutas HTTP nuevas (`/power`, `/gamble`, `/react`).
- `node --check` limpio en engine, http, pvp.mjs y exp.mjs.

### Despliegue

El mismo **Manual Deploy de Render pendiente** (`kelo-software-inbox`)
activa este paquete junto a Duelo + Carrera + Batalla a muerte +
Experiencia: el motor nuevo entra con el backend y el cliente nuevo
con GitHub Pages. Sin migraciones nuevas: el JEFE FINAL y los poderes
viven en la sala en memoria, como todo el PvP; la persistencia
best-effort solo añade el daño al jefe dentro de `meta`.

## «Práctica contra IA» — el rival programado de KELO (PvP: Duelo Relámpago + Carrera)

Pedido expreso del fundador (2026-12-10): «agrega un modo de prueba con
IA — pero no IA de pago, una que programemos». Hasta ahora el PvP solo se
podía probar contra otra persona; con este modo, el fundador (y cualquier
jugador) puede **probar y jugar el PvP solo**, sin esperar a nadie.

### Qué es y qué NO es

- **ES** un rival virtual con comportamiento **programado por KELO**:
  perfiles de precisión y velocidad escritos a mano en
  `src/pvp/bot.mjs`, con variación aleatoria. Vive en el mismo servidor
  (Render) que el resto del PvP y juega por las mismas rutas del motor.
- **NO es** un modelo de lenguaje, ni llama a ninguna API externa, ni
  cuesta un centavo: $0 por partida, $0 por mes, sin claves de terceros.
- El bot juega **con las reglas de todos**: entra como segundo jugador de
  una sala normal (`createPracticeRoom` en `src/pvp/engine.mjs`), gana y
  usa poderes, vive los eventos sorpresa, pega al JEFE FINAL, reacciona
  (😤🔥👏😅) y puede ganar o perder una muerte súbita. Su conductor
  (`attachBotDriver`) responde llamando a la MISMA `engine.answer` que
  usa un humano desde su teléfono: no hay atajos ni trampas de motor.
- El token del bot **nunca sale del servidor**: la respuesta de
  `POST /pvp-api/practice` solo trae el token del humano y la ficha
  pública del rival.

### Los tres niveles (perfiles)

| Nivel | Personaje | Precisión base | Responde en | Usa poderes | Reacciona |
|---|---|---|---|---|---|
| `tito` | 🐢 **Tito el Tranquilo** — «Sin prisa, pero sin pausa» | ~55 % | 2,5–4,2 s | 30 % de las veces | 15 % |
| `vecina` | 😤 **La Vecina Competitiva** — «¡A mí no me gana cualquiera!» | ~70 % | 1,5–3,0 s | 70 % | 35 % |
| `leyenda` | 👑 **KELO-BOT Leyenda** — «Modo leyenda: activado» | ~85 % | 0,9–1,8 s | 90 % | 50 % |

La precisión y los tiempos son los de la ficha que el jugador ve al
elegir nivel en el selector («🤖 Practicar contra la IA», tercera tarjeta
del formulario, junto a Duelo y Carrera; el modo elegido arriba —Duelo
60 s o Carrera 45 s— también manda en la práctica).

### Ajustes «humanos», declarados (sin trampas ocultas)

La precisión base se ajusta por pregunta y por momento, y **todo está
declarado** en la ficha del selector y en `effectiveAccuracy` (bot.mjs):

- **Escucha cuesta más**: las preguntas de solo audio bajan la precisión
  ×0,9 — a todos los niveles, como a cualquier humano.
- **Frases largas**: ×0,95.
- **Fatiga**: en el último tercio de la partida, −0,03.
- **Rubber-band SUAVE**: si el bot va perdiendo por más de 300 puntos,
  aprieta +0,05; si va ganando por más de 300, afloja −0,05. Mantiene la
  partida interesante en los dos sentidos, sin convertir al bot en un
  tramposo: su precisión efectiva nunca sale del rango 0,05–0,97 y
  sigue fallando según su nivel.
- Cuando «no sabe» una respuesta, elige una incorrecta **plausible**
  (baraja las falsas y toma la primera), sin patrones fijos. En ESPEJO
  juega al revés, como manda el evento: quien sabe, evita la correcta.

### Flujo (pensado para probar solo)

1. Selector → tarjeta del nivel → «🤖 Practicar contra la IA».
2. La sala nace con el bot **ya dentro y listo** (sin invitación de
   15 min, sin enlace, sin token de invitado): el lobby dice «El rival
   ya está aquí» y basta pulsar **«¡Estoy listo!»** para la cuenta atrás.
3. Durante la partida y en resultados se ve el distintivo **🤖 PRÁCTICA**
   (y el avatar emoji grande del bot en el VS/HUD, como cualquier rival).
4. Resultados: CTA principal **«⚔️ Ahora reta a un amigo de verdad»** y
   secundario **«🤖 Otra práctica»** (la revancha la decide solo el
   humano: el bot «vota» solo y vuelve listo al instante).
5. La práctica se guarda en **Mis batallas** con su marca 🤖, pero **no**
   alimenta las series contra humanos, ni «Tus rivales», ni los récords
   personales (cuenta aparte en su propio contador de prácticas).

El bot **nunca abandona**: el motor lo exime del cierre por inactividad
(si el humano sigue, la sala sigue; si el humano se va 45 s, la partida
se cierra como siempre). Tampoco puede entrar un tercero: la sala de
práctica no registra ninguna invitación en el índice.

### Pruebas

`tests/pvp-bot.test.mjs` — **16/16**, con reloj falso y semillas fijas:

- Perfiles y números declarados; `decideAnswer` determinista, tiempos en
  rango y precisión **medida** en 500 decisiones dentro de ±0,07 por nivel.
- `effectiveAccuracy` número a número (escucha, frase, fatiga, rubber-band).
- Partidas completas con el conductor: Duelo ganado y perdido por el
  humano, Carrera en paralelo, y el bot **usando sus poderes** al ganarlos.
- Muerte súbita contra el bot (empate vivo → desempate → el bot gana) y
  revancha decidida solo por el humano.
- El bot nunca abandona (50 s sin sondeos suyos: la sala sigue viva).
- HTTP: `POST /pvp-api/practice` crea y el bot responde solo; nivel/modo
  inválidos → 400; el token del bot no aparece en la respuesta.
- `exp.mjs`: la práctica entra en el historial marcada y no toca series
  ni récords contra humanos.

Total del PvP tras este paquete: **91/91** (75 anteriores intactas + 16).

### Despliegue

**El mismo Manual Deploy de Render pendiente lo activa TODO.** No hace
falta ninguna migración nueva ni variable de entorno: la persistencia
best-effort existente guarda las prácticas marcadas con
`meta.practice`/`meta.botLevel` si la tabla está. En cuanto el fundador
haga ese único despliegue (`kelo-software-inbox` → Deploy latest
commit), podrá **probar él solo** el Duelo, la Carrera, los poderes, los
eventos, el Jefe Final y la muerte súbita contra Tito, la Vecina o la
Leyenda — sin necesitar a una segunda persona con otro teléfono.

# Pelea viva PREMIUM — luchadores recortados y ring Apple

Reconstrucción completa de la presentación de batalla del PvP de Time Rush
(Duelo Relámpago y Carrera) tras el veredicto del fundador: los luchadores
salían girados 90°, eran rectángulos de video con la calle pegada, el rival
era el mismo personaje oscurecido, no había golpe visible y la interfaz no
parecía Apple.

## Causa raíz del giro de 90° (verificada en el código)

Colisión de nombres de clase CSS entre dos paquetes que nunca debieron
compartir nombre:

- El paquete «Experiencia» creó el anillo SVG de cuenta atrás del lobby:
  `<svg class="pvp-ring">` en `pvp.mjs` (función del lobby), con su regla en
  `pvp.css`: `.pvp-ring { width: 56px; height: 56px; flex: none; transform: rotate(-90deg); }`
  (el −90° es correcto para un anillo de progreso SVG: empieza arriba).
- El paquete «Pelea viva» montó el escenario de luchadores como
  `<div class="pvp-ring kind-battle">` en `pvp-kelffren.mjs`, reutilizando
  la MISMA clase. Su regla posterior en `pvp.css`
  (`.pvp-ring { position: relative; display: flex; … }`) fijaba posición y
  flex, pero **nunca reseteaba `width`, `height` ni `transform`**.
- Por la cascada CSS (misma especificidad, propiedades no redefinidas), el
  escenario heredó **56×56 px y rotate(−90°)** del anillo SVG: todo el ring
  quedó girado de costado (cabeza a la izquierda), apretado en una esquina,
  con los nombres en vertical y tapando textos — exactamente lo capturado
  en vivo. El «segundo par derecho» que también se veía era el HUD de
  avatares de la cabecera, no otro escenario.

**Arreglo:** el escenario se llama ahora **`.pvp-arena`** (nombre único en
todo el CSS) y el anillo SVG conserva `.pvp-ring` intacto. Regla para el
futuro: ningún componente nuevo reutiliza una clase existente con otro
significado.

## Qué se eliminó

- Los `<video>` rectangulares con fondo de calle NYC como «luchadores» en
  el PvP (los clips siguen existiendo para el compañero del juego
  individual, que no se tocó).
- La «sombra rival»: el mismo clip de Kelffren con
  `filter: hue-rotate(-38deg) saturate(1.4) brightness(.68)` y la etiqueta
  «SOMBRA». Borradas la regla `.kf-shadow` y toda referencia.
- Toda rotación aplicada a la figura del luchador en la coreografía
  (knockback con `rotate(1.6deg)`, whiff con `rotate(3deg)`, el temblor del
  jefe con `rotate(-2deg)` y el `rotate(4deg)` permanente de los corredores
  en Carrera). La sacudida al recibir es ahora solo horizontal (±3 px).
- Los avatares emoji como sustitutos en la cabecera de resultados: los
  luchadores aparecen en el retrato final (win/lose).

## Los luchadores (mapa de figuras y poses)

Generados en estilo Pixar 3D sobre verde croma #00FF00 y recortados a alfa
con PIL (llave por dominancia de color + despill + erosión de 1 px del
alfa), verificados visualmente sobre fondo crema y fondo oscuro: sin halo
verde y con gorra, puños y pies completos. Guardados en
`site/assets/fighters/`, ancho 480 px, todos ≤ 120 KB:

| Figura | Peso | | Figura | Peso |
|---|---|---|---|---|
| kel-idle.webp | 75 KB | | riv-idle.webp | 76 KB |
| kel-hit.webp | 48 KB | | riv-hit.webp | 48 KB |
| kel-hurt.webp | 77 KB | | riv-hurt.webp | 55 KB |
| kel-win.webp | 77 KB | | riv-win.webp | 71 KB |
| kel-lose.webp | 93 KB | | riv-lose.webp | 87 KB |

- **Kelffren** (`kel-*`): él, desde su avatar 3D oficial (gorro mostaza,
  chaqueta negra y camel, pantalón cargo caqui). Mira a la **derecha**.
- **El Retador** (`riv-*`): personaje **distinto**, generado por separado
  (joven latino, sudadera roja, gorra negra al revés, guantes dorados).
  Mira a la **izquierda** de forma natural — no es un espejo ni un filtro
  de Kelffren. Contra humanos es «el retador» con el nombre del invitado;
  en práctica contra la IA lleva la misma figura con la insignia del nivel
  (🐢/😤/👑) en su placa, vía la nueva opción `rivalBadge` del escenario.

Poses: `idle` (guardia erguido), `hit` (puñetazo extendido), `hurt`
(retroceso, mano al pecho), `win` (puño arriba), `lose` (cabizbajo).
El director puro sigue hablando en estados del catálogo (fuego, celebra,
triste, campeon…) y el escenario los traduce con `STATE_POSE`
(guardia/gestos → idle · ataque → hit · golpe recibido → hurt ·
victoria → win); cobertura verificada por script: los 21 estados que el
director puede emitir tienen pose. Las poses hit/hurt se saborean ~1 s y
vuelven solas a guardia; en resultados manda `stage.finishPose(winner)`:
ganador en `win` con salto suave, perdedor en `lose` sentado
(translateY +10 px, opacidad .85) — jamás tumbado ni girado. Si el perdedor
eligió la pose divertida (risa), manda su elección.

## El escenario (decisiones de tema)

- **Tarjeta clara estilo Apple**: la arena es una tarjeta crema `#FAF6ED`
  (degradado #FDFBF6 → #F3ECDB), radio 26 px, borde #EFE7D2 y sombra
  suave, con mucho aire. En la primera pasada el resto del modal quedó
  oscuro por cautela; la ronda post-auditoría (abajo) lo pasó TODO a
  claro, como pidió el fundador sin matices.
- Un solo ring: suelo elíptico suave compartido, luchadores DE PIE y
  grandes (batalla 150 px · VS 190 px · lobby 165 px · resultados 180 px
  de alto), enfrentados. Placa blanca bajo cada uno con su barra HP encima
  del nombre (ámbar para ti, roja para el rival), alimentada por
  `stage.setHp()` con la misma cuenta «tug-of-war» del HUD.
- Animación del CUERPO con imágenes: respiración CSS (scale 1↔1.02 +
  translateY 2 px, 2,4 s, desfasada 1,2 s entre luchadores), golpe = pose
  hit + lanzada de 26 px en 120 ms, recepción = pose hurt + retroceso de
  12 px + sacudida horizontal. Crossfade de poses de 120 ms entre dos
  `<img>` apiladas (sin parpadeo). Con «menos movimiento» (ajuste del
  jugador o del sistema) solo quedan las poses.
- El Jefe Final sigue siendo el emoji 👹, centrado y DETRÁS (z-index menor),
  sobre el mismo suelo: no tapa a los luchadores.
- Carrera: la arena es una pista clara de dos carriles y las figuras
  recortadas avanzan por progreso real (`raceProgress`), sin inclinación.

## Archivos tocados

- `site/academy/time-rush/pvp-kelffren.mjs` — director puro INTACTO;
  escenario DOM reescrito (figuras, crossfade, coreografía sin rotación,
  `setHp`, `finishPose`, `rivalBadge`); `warmBattle()` precarga las 10
  figuras. La API que usa `pvp.mjs` no cambia de firmas.
- `site/academy/time-rush/pvp.css` — bloque «Pelea viva» sustituido por el
  de `.pvp-arena`; el anillo SVG `.pvp-ring` y el HP fantasma del HUD se
  conservan.
- `site/academy/time-rush/pvp.mjs` — solo 3 retoques: pasar `rivalBadge`
  al montar, alimentar `setHp` junto a `setArmed`, y llamar a
  `finishPose` tras el guion de fin en resultados.
- `site/assets/fighters/*.webp` — las 10 figuras nuevas.

## Pruebas

- Suites PvP por archivo (`node --test tests/pvp-*.test.mjs` en lista):
  **91/91** (engine 15 · race 12 · war 11 · exp 12 · fun 25 · bot 16).
- `node --check` limpio en `pvp.mjs`, `pvp-kelffren.mjs`, `engine.mjs`,
  `http.mjs` y `bot.mjs`.
- Verificación de cobertura director→poses por script (21/21 estados).
- Láminas de auditoría en `preview/` (390 px, figuras reales con los
  tamaños y colores del CSS): `preview-vs.png`,
  `preview-batalla.png` (hit contra hurt con el impacto cerrado, HP
  62/38, daño −150), `preview-resultados.png` (win contra lose) y
  `preview-modal-claro.png` (el modal completo en claro).

## Ronda post-auditoría — los 5 defectos del auditor, corregidos

Un auditor independiente devolvió la primera entrega con 5 defectos y el
fundador ordenó no parar hasta premium. Correcciones:

1. **`riv-lose.webp` desproporcionado** (cabeza/gorra/guantes grandes,
   cuerpo corto, infantil junto al ganador). **Regenerado** desde
   `riv-idle.webp` como referencia: mismo personaje (gorra negra al
   revés, hoodie rojo, guantes dorados) con la proporción cabeza/cuerpo
   EXACTA del idle — cuerpo adulto alto, piernas largas — en perfil
   mirando a la izquierda, cabizbajo, guantes colgando. Mismo proceso
   croma→alfa, 87 KB, verificado sobre crema junto a idle/win: misma
   escala y misma cabeza.
2. **El golpe no llegaba**: la lanzada fija de 26 px no cerraba el hueco
   real entre cuerpos (~64 px entre bordes de figura: las poses tienen
   anchos distintos y nacían ancladas a los bordes exteriores de cajas de
   126 px separadas por `space-between`). Triple arreglo:
   - En `kind-battle` (sin Carrera) los luchadores se plantan **cerca del
     centro** (`justify-content:center; gap:20px`) y cada figura se ancla
     a su **borde interior**, así el puño de la pose `hit` nace pegado a
     un hueco corto y constante (~20 px).
   - La lanzada es ahora **proporcional al hueco medido** entre las dos
     figuras (`getBoundingClientRect`, avance = hueco − 4, clamp 18–110,
     +3 por nivel): el puño toca/penetra unos px el cuerpo o guante
     rival, **simétrico** cuando golpea el Retador.
   - El impacto (pose `hurt` + estrellas) se dispara en el **pico de la
     lanzada** (42 % de su duración, ya no un temporizador fijo de
     130 ms) y el cuerpo receptor **aguanta el contacto** un instante
     (22 % de la animación) antes de retroceder.
   Verificado en la lámina de batalla nueva con la geometría real del
   CSS: puño en x=203, guante rival en x=205 — se lee IMPACTO.
3. **`kel-hurt.webp` frontal** mirando a cámara, rompía el duelo lateral.
   **Regenerado** desde `kel-idle.webp`: perfil/tres cuartos mirando a la
   DERECHA (hacia el Retador), retrocediendo, mano al pecho, boca
   abierta. Mismo proceso, 77 KB, verificado sobre crema.
4. **Alcance Apple completo**: el modal PvP entero pasa a **tema claro**
   (restyle de `pvp.css`, sin tocar estructura): fondo crema
   `#FAF6ED` con el mismo degradado de la arena, tarjetas blancas
   `#FFFFFF` con borde `#EFE7D2` y sombra cálida suave, tinta `#1C2430`,
   secundarios `#475569`/`#71809A`. Todos los estados revisados uno a
   uno: lobby, cuenta atrás (número con degradado tinta→rosa), batalla
   (HUD, HP tug-of-war, minimapa, feed de eventos), resultados, ajustes,
   banners de conexión/audio, «Mis batallas» y los temas de partida
   día/atardecer/noche (ahora tintes claros cálido/frío). Adaptaciones
   con el mismo significado: la viñeta de peligro respira en rojo más
   suave (.30–.38), los chips de evento/poderes/jefe usan su tinte claro
   con texto oscuro de la misma familia, el número de daño HUD pasa a
   ámbar oscuro con halo blanco, las partículas dejan de ser blancas
   (invisibles sobre claro) y el texto en línea «Esperando a que acabe el
   reloj…» pasa a gris legible. Los únicos textos blancos quedan sobre
   rellenos saturados (botón primario, opción correcta/incorrecta). La
   paleta daltónica del ajuste (`exp-cb`) sigue intacta — solo redefine
   degradados de barras — y las suites siguen **91/91**.
5. **Terminología interna**: «sombra» → «Retador» en los pools del
   director (`retadorAcierto`, `retadorFallo`, `retadorContenida`) y en
   todos los comentarios de `pvp-kelffren.mjs` y `pvp.mjs` (la marca del
   minimapa ahora es «la marca del rival»). Sin cambios de lógica ni de
   textos visibles. Verificado: 0 apariciones de «sombra» en ambos
   archivos.

Láminas regeneradas a 390 px con la geometría y colores nuevos:
`preview-vs.png`, `preview-batalla.png` (impacto cerrado),
`preview-resultados.png` (lose proporcionado) y la nueva
`preview-modal-claro.png` (lobby completo en claro: tarjeta blanca,
arena, pasos de sala y botones con los colores reales del CSS).

## Cómo verificar en vivo

1. Servir `site/` (o abrir la página publicada cuando se despliegue) y
   entrar a Time Rush → «Retar a un amigo».
2. Lobby: un solo escenario claro, dos luchadores de pie respirando,
   placas con HP al 50%.
3. Práctica contra la IA (cualquier nivel): el rival lleva su insignia
   🐢/😤/👑 en la placa; al acertar, tu luchador cambia a pose hit y se
   lanza; al acertar el rival, el tuyo pasa a hurt y retrocede — nadie se
   gira nunca.
4. Resultados: ganador en pose win, perdedor en pose lose sentado.
5. Con el ajuste «menos movimiento» activado: las poses cambian sin
   respiración ni lanzadas.

# Pelea viva PREMIUM — luchadores recortados y ring Apple

Reconstrucción completa de la presentación de batalla del PvP de Time Rush
(Duelo Relámpago y Carrera) tras el veredicto del fundador: los luchadores
salían girados 90°, eran rectángulos de video con la calle pegada, el rival
era el mismo personaje oscurecido, no había golpe visible y la interfaz no
parecía Apple.

## Causa raíz del giro de 90° (verificada en el código)

Colisión de nombres de clase CSS entre dos paquetes que nunca debieron
compartir nombre:

- El paquete «Experiencia» creó el anillo SVG de cuenta atrás del lobby:
  `<svg class="pvp-ring">` en `pvp.mjs` (función del lobby), con su regla en
  `pvp.css`: `.pvp-ring { width: 56px; height: 56px; flex: none; transform: rotate(-90deg); }`
  (el −90° es correcto para un anillo de progreso SVG: empieza arriba).
- El paquete «Pelea viva» montó el escenario de luchadores como
  `<div class="pvp-ring kind-battle">` en `pvp-kelffren.mjs`, reutilizando
  la MISMA clase. Su regla posterior en `pvp.css`
  (`.pvp-ring { position: relative; display: flex; … }`) fijaba posición y
  flex, pero **nunca reseteaba `width`, `height` ni `transform`**.
- Por la cascada CSS (misma especificidad, propiedades no redefinidas), el
  escenario heredó **56×56 px y rotate(−90°)** del anillo SVG: todo el ring
  quedó girado de costado (cabeza a la izquierda), apretado en una esquina,
  con los nombres en vertical y tapando textos — exactamente lo capturado
  en vivo. El «segundo par derecho» que también se veía era el HUD de
  avatares de la cabecera, no otro escenario.

**Arreglo:** el escenario se llama ahora **`.pvp-arena`** (nombre único en
todo el CSS) y el anillo SVG conserva `.pvp-ring` intacto. Regla para el
futuro: ningún componente nuevo reutiliza una clase existente con otro
significado.

## Qué se eliminó

- Los `<video>` rectangulares con fondo de calle NYC como «luchadores» en
  el PvP (los clips siguen existiendo para el compañero del juego
  individual, que no se tocó).
- La «sombra rival»: el mismo clip de Kelffren con
  `filter: hue-rotate(-38deg) saturate(1.4) brightness(.68)` y la etiqueta
  «SOMBRA». Borradas la regla `.kf-shadow` y toda referencia.
- Toda rotación aplicada a la figura del luchador en la coreografía
  (knockback con `rotate(1.6deg)`, whiff con `rotate(3deg)`, el temblor del
  jefe con `rotate(-2deg)` y el `rotate(4deg)` permanente de los corredores
  en Carrera). La sacudida al recibir es ahora solo horizontal (±3 px).
- Los avatares emoji como sustitutos en la cabecera de resultados: los
  luchadores aparecen en el retrato final (win/lose).

## Los luchadores (mapa de figuras y poses)

Generados en estilo Pixar 3D sobre verde croma #00FF00 y recortados a alfa
con PIL (llave por dominancia de color + despill + erosión de 1 px del
alfa), verificados visualmente sobre fondo crema y fondo oscuro: sin halo
verde y con gorra, puños y pies completos. Guardados en
`site/assets/fighters/`, ancho 480 px, todos ≤ 120 KB:

| Figura | Peso | | Figura | Peso |
|---|---|---|---|---|
| kel-idle.webp | 75 KB | | riv-idle.webp | 76 KB |
| kel-hit.webp | 48 KB | | riv-hit.webp | 48 KB |
| kel-hurt.webp | 77 KB | | riv-hurt.webp | 55 KB |
| kel-win.webp | 77 KB | | riv-win.webp | 71 KB |
| kel-lose.webp | 93 KB | | riv-lose.webp | 87 KB |

- **Kelffren** (`kel-*`): él, desde su avatar 3D oficial (gorro mostaza,
  chaqueta negra y camel, pantalón cargo caqui). Mira a la **derecha**.
- **El Retador** (`riv-*`): personaje **distinto**, generado por separado
  (joven latino, sudadera roja, gorra negra al revés, guantes dorados).
  Mira a la **izquierda** de forma natural — no es un espejo ni un filtro
  de Kelffren. Contra humanos es «el retador» con el nombre del invitado;
  en práctica contra la IA lleva la misma figura con la insignia del nivel
  (🐢/😤/👑) en su placa, vía la nueva opción `rivalBadge` del escenario.

Poses: `idle` (guardia erguido), `hit` (puñetazo extendido), `hurt`
(retroceso, mano al pecho), `win` (puño arriba), `lose` (cabizbajo).
El director puro sigue hablando en estados del catálogo (fuego, celebra,
triste, campeon…) y el escenario los traduce con `STATE_POSE`
(guardia/gestos → idle · ataque → hit · golpe recibido → hurt ·
victoria → win); cobertura verificada por script: los 21 estados que el
director puede emitir tienen pose. Las poses hit/hurt se saborean ~1 s y
vuelven solas a guardia; en resultados manda `stage.finishPose(winner)`:
ganador en `win` con salto suave, perdedor en `lose` sentado
(translateY +10 px, opacidad .85) — jamás tumbado ni girado. Si el perdedor
eligió la pose divertida (risa), manda su elección.

## El escenario (decisiones de tema)

- **Tarjeta clara estilo Apple**: la arena es una tarjeta crema `#FAF6ED`
  (degradado #FDFBF6 → #F3ECDB), radio 26 px, borde #EFE7D2 y sombra
  suave, con mucho aire. En la primera pasada el resto del modal quedó
  oscuro por cautela; la ronda post-auditoría (abajo) lo pasó TODO a
  claro, como pidió el fundador sin matices.
- Un solo ring: suelo elíptico suave compartido, luchadores DE PIE y
  grandes (batalla 150 px · VS 190 px · lobby 165 px · resultados 180 px
  de alto), enfrentados. Placa blanca bajo cada uno con su barra HP encima
  del nombre (ámbar para ti, roja para el rival), alimentada por
  `stage.setHp()` con la misma cuenta «tug-of-war» del HUD.
- Animación del CUERPO con imágenes: respiración CSS (scale 1↔1.02 +
  translateY 2 px, 2,4 s, desfasada 1,2 s entre luchadores), golpe = pose
  hit + lanzada de 26 px en 120 ms, recepción = pose hurt + retroceso de
  12 px + sacudida horizontal. Crossfade de poses de 120 ms entre dos
  `<img>` apiladas (sin parpadeo). Con «menos movimiento» (ajuste del
  jugador o del sistema) solo quedan las poses.
- El Jefe Final sigue siendo el emoji 👹, centrado y DETRÁS (z-index menor),
  sobre el mismo suelo: no tapa a los luchadores.
- Carrera: la arena es una pista clara de dos carriles y las figuras
  recortadas avanzan por progreso real (`raceProgress`), sin inclinación.

## Archivos tocados

- `site/academy/time-rush/pvp-kelffren.mjs` — director puro INTACTO;
  escenario DOM reescrito (figuras, crossfade, coreografía sin rotación,
  `setHp`, `finishPose`, `rivalBadge`); `warmBattle()` precarga las 10
  figuras. La API que usa `pvp.mjs` no cambia de firmas.
- `site/academy/time-rush/pvp.css` — bloque «Pelea viva» sustituido por el
  de `.pvp-arena`; el anillo SVG `.pvp-ring` y el HP fantasma del HUD se
  conservan.
- `site/academy/time-rush/pvp.mjs` — solo 3 retoques: pasar `rivalBadge`
  al montar, alimentar `setHp` junto a `setArmed`, y llamar a
  `finishPose` tras el guion de fin en resultados.
- `site/assets/fighters/*.webp` — las 10 figuras nuevas.

## Pruebas

- Suites PvP por archivo (`node --test tests/pvp-*.test.mjs` en lista):
  **91/91** (engine 15 · race 12 · war 11 · exp 12 · fun 25 · bot 16).
- `node --check` limpio en `pvp.mjs`, `pvp-kelffren.mjs`, `engine.mjs`,
  `http.mjs` y `bot.mjs`.
- Verificación de cobertura director→poses por script (21/21 estados).
- Láminas de auditoría en `preview/` (390 px, figuras reales con los
  tamaños y colores del CSS): `preview-vs.png`,
  `preview-batalla.png` (hit contra hurt con el impacto cerrado, HP
  62/38, daño −150), `preview-resultados.png` (win contra lose) y
  `preview-modal-claro.png` (el modal completo en claro).

## Ronda post-auditoría — los 5 defectos del auditor, corregidos

Un auditor independiente devolvió la primera entrega con 5 defectos y el
fundador ordenó no parar hasta premium. Correcciones:

1. **`riv-lose.webp` desproporcionado** (cabeza/gorra/guantes grandes,
   cuerpo corto, infantil junto al ganador). **Regenerado** desde
   `riv-idle.webp` como referencia: mismo personaje (gorra negra al
   revés, hoodie rojo, guantes dorados) con la proporción cabeza/cuerpo
   EXACTA del idle — cuerpo adulto alto, piernas largas — en perfil
   mirando a la izquierda, cabizbajo, guantes colgando. Mismo proceso
   croma→alfa, 87 KB, verificado sobre crema junto a idle/win: misma
   escala y misma cabeza.
2. **El golpe no llegaba**: la lanzada fija de 26 px no cerraba el hueco
   real entre cuerpos (~64 px entre bordes de figura: las poses tienen
   anchos distintos y nacían ancladas a los bordes exteriores de cajas de
   126 px separadas por `space-between`). Triple arreglo:
   - En `kind-battle` (sin Carrera) los luchadores se plantan **cerca del
     centro** (`justify-content:center; gap:20px`) y cada figura se ancla
     a su **borde interior**, así el puño de la pose `hit` nace pegado a
     un hueco corto y constante (~20 px).
   - La lanzada es ahora **proporcional al hueco medido** entre las dos
     figuras (`getBoundingClientRect`, avance = hueco − 4, clamp 18–110,
     +3 por nivel): el puño toca/penetra unos px el cuerpo o guante
     rival, **simétrico** cuando golpea el Retador.
   - El impacto (pose `hurt` + estrellas) se dispara en el **pico de la
     lanzada** (42 % de su duración, ya no un temporizador fijo de
     130 ms) y el cuerpo receptor **aguanta el contacto** un instante
     (22 % de la animación) antes de retroceder.
   Verificado en la lámina de batalla nueva con la geometría real del
   CSS: puño en x=203, guante rival en x=205 — se lee IMPACTO.
3. **`kel-hurt.webp` frontal** mirando a cámara, rompía el duelo lateral.
   **Regenerado** desde `kel-idle.webp`: perfil/tres cuartos mirando a la
   DERECHA (hacia el Retador), retrocediendo, mano al pecho, boca
   abierta. Mismo proceso, 77 KB, verificado sobre crema.
4. **Alcance Apple completo**: el modal PvP entero pasa a **tema claro**
   (restyle de `pvp.css`, sin tocar estructura): fondo crema
   `#FAF6ED` con el mismo degradado de la arena, tarjetas blancas
   `#FFFFFF` con borde `#EFE7D2` y sombra cálida suave, tinta `#1C2430`,
   secundarios `#475569`/`#71809A`. Todos los estados revisados uno a
   uno: lobby, cuenta atrás (número con degradado tinta→rosa), batalla
   (HUD, HP tug-of-war, minimapa, feed de eventos), resultados, ajustes,
   banners de conexión/audio, «Mis batallas» y los temas de partida
   día/atardecer/noche (ahora tintes claros cálido/frío). Adaptaciones
   con el mismo significado: la viñeta de peligro respira en rojo más
   suave (.30–.38), los chips de evento/poderes/jefe usan su tinte claro
   con texto oscuro de la misma familia, el número de daño HUD pasa a
   ámbar oscuro con halo blanco, las partículas dejan de ser blancas
   (invisibles sobre claro) y el texto en línea «Esperando a que acabe el
   reloj…» pasa a gris legible. Los únicos textos blancos quedan sobre
   rellenos saturados (botón primario, opción correcta/incorrecta). La
   paleta daltónica del ajuste (`exp-cb`) sigue intacta — solo redefine
   degradados de barras — y las suites siguen **91/91**.
5. **Terminología interna**: «sombra» → «Retador» en los pools del
   director (`retadorAcierto`, `retadorFallo`, `retadorContenida`) y en
   todos los comentarios de `pvp-kelffren.mjs` y `pvp.mjs` (la marca del
   minimapa ahora es «la marca del rival»). Sin cambios de lógica ni de
   textos visibles. Verificado: 0 apariciones de «sombra» en ambos
   archivos.

Láminas regeneradas a 390 px con la geometría y colores nuevos:
`preview-vs.png`, `preview-batalla.png` (impacto cerrado),
`preview-resultados.png` (lose proporcionado) y la nueva
`preview-modal-claro.png` (lobby completo en claro: tarjeta blanca,
arena, pasos de sala y botones con los colores reales del CSS).

## Cómo verificar en vivo

1. Servir `site/` (o abrir la página publicada cuando se despliegue) y
   entrar a Time Rush → «Retar a un amigo».
2. Lobby: un solo escenario claro, dos luchadores de pie respirando,
   placas con HP al 50%.
3. Práctica contra la IA (cualquier nivel): el rival lleva su insignia
   🐢/😤/👑 en la placa; al acertar, tu luchador cambia a pose hit y se
   lanza; al acertar el rival, el tuyo pasa a hurt y retrocede — nadie se
   gira nunca.
4. Resultados: ganador en pose win, perdedor en pose lose sentado.
5. Con el ajuste «menos movimiento» activado: las poses cambian sin
   respiración ni lanzadas.

---

# Ronda de armonización: batalla SIN SCROLL y UI en una sola escala

Queja del fundador probando en su iPhone: durante la batalla había que
hacer scroll para llegar a las opciones de respuesta — inaceptable en un
juego de 60 segundos — y la batalla debía verse más elegante, con la UI
armonizada. Todo el trabajo vive en un bloque nuevo al final de
`pvp.css` («ARMONIZACIÓN · BATALLA SIN SCROLL») más dos retoques mínimos
en `pvp.mjs`. Nada de lógica de juego cambia: ni la coreografía del
director, ni la lectura en voz alta al acertar, ni poderes, eventos,
jefe, muerte súbita o Carrera.

## El mecanismo

- `show()` marca el overlay con la clase `in-battle` SOLO en la
  pantalla `'battle'` (una línea en `pvp.mjs`). Lobby, VS, cuenta atrás
  y resultados conservan su scroll y su aspecto aprobados.
- Con `.in-battle`, el overlay pasa a columna flex de `100dvh` con
  `overflow: hidden` y padding de solo safe-area + 6px; la tarjeta de
  batalla (`.pvp-card.pvp-battlecard`, sin el `padding-top` inline que
  rompía la escala) es una columna flex que llena el marco, y cada
  bloque tiene presupuesto de altura.
- En batalla se retiran la barra superior (marca/ajustes/sonido), la
  ayuda «¿Problemas?» y el pie: durante 60 segundos solo existe la
  partida; salir es «Abandonar partida». Todo vuelve en las demás
  pantallas.

## Las palancas (presupuesto por bloque)

- **Arena de duelo**: luchadores con altura fluida
  `clamp(90px, 12.6dvh, 110px)` (antes 150 fijos), suelo elíptico más
  fino (34px) y placas compactas (HP de 5px, nombre 11.5px). Los de VS
  (190px) y resultados (180px) siguen grandes: solo la batalla encoge.
- **HUD compacto**: marcador 25px, reloj 23px, barras de 7/10/5px,
  filas de diferencia/meta/ritmo a 12.5px, todo con márgenes de la
  escala 4/8.
- **Feed de eventos**: UNA línea rotativa (solo se pinta el último
  `<li>`); el historial sigue llegando a lectores de pantalla por la
  región aria-live.
- **Poderes**: una sola fila de chips de 36px sin salto de línea (si un
  día hay más chips que ancho, la fila se desplaza en horizontal); la
  etiqueta «Tus poderes…» se retira en batalla.
- **Reacciones y mini-objetivos**: filas finas (32px y 23px), también
  en una línea con desplazamiento horizontal si hace falta.
- **Pregunta**: modo a 10.5px, enunciado `clamp(20px, 5.8vw, 25px)`,
  botón «Escuchar» fino (27px) en la misma respiración visual, botón de
  solo-audio a 54px (antes 92px).
- **Opciones**: rejilla **2×2** (antes 4 filas), botones de 50px
  mínimos a 16px con el texto centrado; el corpus (mediana 9 caracteres,
  p90 23) da 1–2 líneas por opción.
- **Chip de evento**: FLOTA sobre la arena (posición absoluta sobre la
  tarjeta) — anuncia sin empujar ni un píxel del layout.
- **Jefe final**: barra compacta (48px) e icono del ring a 34px detrás
  de los luchadores; mientras el jefe está en pantalla, feed y
  mini-objetivos se retiran vía `:has()`. En muerte súbita se retiran
  ritmo del rival y feed.
- **Compensaciones `:has()`** (degradan sin romper si un navegador no
  las soporta: el peor caso recorta el botón «Abandonar», nunca las
  opciones): con el botón «Escuchar» visible, los luchadores ceden
  ~12px; en práctica, la insignia 🤖 ocupa el sitio de los
  mini-objetivos; en Carrera, los mini-objetivos ceden su fila al HUD
  de carriles.
- **Carrera**: pista de `clamp(146px, 20.5dvh, 182px)` (antes 252px),
  corredores de 58–78px con carriles proporcionales (el rival cuelga
  del borde superior), y fuera las barras de progreso y el minimapa del
  HUD: la pista ES el mapa. Quedan la fila de preguntas con el fuego y
  la línea SUPERNOVA.

## Media queries

- `@media (max-height: 720px)` — iPhone SE y pantallas bajas: se
  retiran reacciones y mini-objetivos (diversión, no información),
  luchadores a `clamp(80px, 12.5dvh, 92px)`, opciones de 44px a 15px,
  marcador 22px, pista de Carrera a `clamp(120px, 20dvh, 138px)` con
  corredores de 50–58px, y en Carrera se retiran además la línea de
  energía y el feed (los eventos siguen llegando por el chip flotante
  y el aviso central).
- «Texto grande» (accesibilidad): con `.exp-bigtext` la batalla
  acepta scroll — las opciones de 21.5px mandan sobre el sin-scroll.
  La paleta daltónica (`.exp-cb`) y `prefers-reduced-motion` no se
  tocan.
- Armonía transversal: padding de tarjeta unificado (24px), márgenes
  de la barra superior y del VS en la misma escala 4/8/16; radios y
  sombras, los ya aprobados del tema claro Apple.

## Verificación (Chromium real, DOM idéntico al de producción)

Réplica exacta del DOM de `screenBattle` + `renderQuestion` +
`mountBattleStage` contra el `pvp.css` real, medida con
`getBoundingClientRect` en el peor caso común (pregunta con botón
«Escuchar», ritmo del rival y título de combate con texto, feed con
historial, un poder + Doble o Nada):

| Bloque | 390×844 | 375×667 |
|---|---|---|
| Arena (luchador) | 157px (99px) | 133px (74px) |
| HUD completo | 315px | 241px |
| — marcadores + reloj | 73px | 70px |
| — feed (1 línea) | 27px | 27px |
| — poderes | 38px | 34px |
| — reacciones / objetivos | 32 / 23px | retirados |
| Pregunta (modo+enunciado+audio) | 92px | 77px |
| Opciones 2×2 (cada una) | 121px (56px) | 112px (52px) |
| Feedback + Abandonar | 22 + 34px | 18 + 32px |
| **Desborde del overlay** | **0 (scrollH = 844)** | **0 (scrollH = 667)** |

Las 4 opciones se ven COMPLETAS dentro del marco en ambos tamaños y el
último elemento («Abandonar partida») también: en 844 sobran ~59px
bajo el botón; en 667 la vista va justa pero entera. La Carrera mide
igual de bien: sin desborde en 844 (botón a 820 de 838 de tarjeta) ni
en 667 (658.8 de 661).

Láminas nuevas en `preview/`: `preview-batalla-844.png` y
`preview-batalla-667.png` (la batalla completa, con el CSS real), más
`preview-carrera-844.png` y `preview-carrera-667.png` de la pista.
Suites PvP: **91/91** intactas; `node --check` limpio en `pvp.mjs` y
`pvp-kelffren.mjs`.

# Pelea viva PREMIUM — luchadores recortados y ring Apple

Reconstrucción completa de la presentación de batalla del PvP de Time Rush
(Duelo Relámpago y Carrera) tras el veredicto del fundador: los luchadores
salían girados 90°, eran rectángulos de video con la calle pegada, el rival
era el mismo personaje oscurecido, no había golpe visible y la interfaz no
parecía Apple.

## Causa raíz del giro de 90° (verificada en el código)

Colisión de nombres de clase CSS entre dos paquetes que nunca debieron
compartir nombre:

- El paquete «Experiencia» creó el anillo SVG de cuenta atrás del lobby:
  `<svg class="pvp-ring">` en `pvp.mjs` (función del lobby), con su regla en
  `pvp.css`: `.pvp-ring { width: 56px; height: 56px; flex: none; transform: rotate(-90deg); }`
  (el −90° es correcto para un anillo de progreso SVG: empieza arriba).
- El paquete «Pelea viva» montó el escenario de luchadores como
  `<div class="pvp-ring kind-battle">` en `pvp-kelffren.mjs`, reutilizando
  la MISMA clase. Su regla posterior en `pvp.css`
  (`.pvp-ring { position: relative; display: flex; … }`) fijaba posición y
  flex, pero **nunca reseteaba `width`, `height` ni `transform`**.
- Por la cascada CSS (misma especificidad, propiedades no redefinidas), el
  escenario heredó **56×56 px y rotate(−90°)** del anillo SVG: todo el ring
  quedó girado de costado (cabeza a la izquierda), apretado en una esquina,
  con los nombres en vertical y tapando textos — exactamente lo capturado
  en vivo. El «segundo par derecho» que también se veía era el HUD de
  avatares de la cabecera, no otro escenario.

**Arreglo:** el escenario se llama ahora **`.pvp-arena`** (nombre único en
todo el CSS) y el anillo SVG conserva `.pvp-ring` intacto. Regla para el
futuro: ningún componente nuevo reutiliza una clase existente con otro
significado.

## Qué se eliminó

- Los `<video>` rectangulares con fondo de calle NYC como «luchadores» en
  el PvP (los clips siguen existiendo para el compañero del juego
  individual, que no se tocó).
- La «sombra rival»: el mismo clip de Kelffren con
  `filter: hue-rotate(-38deg) saturate(1.4) brightness(.68)` y la etiqueta
  «SOMBRA». Borradas la regla `.kf-shadow` y toda referencia.
- Toda rotación aplicada a la figura del luchador en la coreografía
  (knockback con `rotate(1.6deg)`, whiff con `rotate(3deg)`, el temblor del
  jefe con `rotate(-2deg)` y el `rotate(4deg)` permanente de los corredores
  en Carrera). La sacudida al recibir es ahora solo horizontal (±3 px).
- Los avatares emoji como sustitutos en la cabecera de resultados: los
  luchadores aparecen en el retrato final (win/lose).

## Los luchadores (mapa de figuras y poses)

Generados en estilo Pixar 3D sobre verde croma #00FF00 y recortados a alfa
con PIL (llave por dominancia de color + despill + erosión de 1 px del
alfa), verificados visualmente sobre fondo crema y fondo oscuro: sin halo
verde y con gorra, puños y pies completos. Guardados en
`site/assets/fighters/`, ancho 480 px, todos ≤ 120 KB:

| Figura | Peso | | Figura | Peso |
|---|---|---|---|---|
| kel-idle.webp | 75 KB | | riv-idle.webp | 76 KB |
| kel-hit.webp | 48 KB | | riv-hit.webp | 48 KB |
| kel-hurt.webp | 77 KB | | riv-hurt.webp | 55 KB |
| kel-win.webp | 77 KB | | riv-win.webp | 71 KB |
| kel-lose.webp | 93 KB | | riv-lose.webp | 87 KB |

- **Kelffren** (`kel-*`): él, desde su avatar 3D oficial (gorro mostaza,
  chaqueta negra y camel, pantalón cargo caqui). Mira a la **derecha**.
- **El Retador** (`riv-*`): personaje **distinto**, generado por separado
  (joven latino, sudadera roja, gorra negra al revés, guantes dorados).
  Mira a la **izquierda** de forma natural — no es un espejo ni un filtro
  de Kelffren. Contra humanos es «el retador» con el nombre del invitado;
  en práctica contra la IA lleva la misma figura con la insignia del nivel
  (🐢/😤/👑) en su placa, vía la nueva opción `rivalBadge` del escenario.

Poses: `idle` (guardia erguido), `hit` (puñetazo extendido), `hurt`
(retroceso, mano al pecho), `win` (puño arriba), `lose` (cabizbajo).
El director puro sigue hablando en estados del catálogo (fuego, celebra,
triste, campeon…) y el escenario los traduce con `STATE_POSE`
(guardia/gestos → idle · ataque → hit · golpe recibido → hurt ·
victoria → win); cobertura verificada por script: los 21 estados que el
director puede emitir tienen pose. Las poses hit/hurt se saborean ~1 s y
vuelven solas a guardia; en resultados manda `stage.finishPose(winner)`:
ganador en `win` con salto suave, perdedor en `lose` sentado
(translateY +10 px, opacidad .85) — jamás tumbado ni girado. Si el perdedor
eligió la pose divertida (risa), manda su elección.

## El escenario (decisiones de tema)

- **Tarjeta clara estilo Apple**: la arena es una tarjeta crema `#FAF6ED`
  (degradado #FDFBF6 → #F3ECDB), radio 26 px, borde #EFE7D2 y sombra
  suave, con mucho aire. En la primera pasada el resto del modal quedó
  oscuro por cautela; la ronda post-auditoría (abajo) lo pasó TODO a
  claro, como pidió el fundador sin matices.
- Un solo ring: suelo elíptico suave compartido, luchadores DE PIE y
  grandes (batalla 150 px · VS 190 px · lobby 165 px · resultados 180 px
  de alto), enfrentados. Placa blanca bajo cada uno con su barra HP encima
  del nombre (ámbar para ti, roja para el rival), alimentada por
  `stage.setHp()` con la misma cuenta «tug-of-war» del HUD.
- Animación del CUERPO con imágenes: respiración CSS (scale 1↔1.02 +
  translateY 2 px, 2,4 s, desfasada 1,2 s entre luchadores), golpe = pose
  hit + lanzada de 26 px en 120 ms, recepción = pose hurt + retroceso de
  12 px + sacudida horizontal. Crossfade de poses de 120 ms entre dos
  `<img>` apiladas (sin parpadeo). Con «menos movimiento» (ajuste del
  jugador o del sistema) solo quedan las poses.
- El Jefe Final sigue siendo el emoji 👹, centrado y DETRÁS (z-index menor),
  sobre el mismo suelo: no tapa a los luchadores.
- Carrera: la arena es una pista clara de dos carriles y las figuras
  recortadas avanzan por progreso real (`raceProgress`), sin inclinación.

## Archivos tocados

- `site/academy/time-rush/pvp-kelffren.mjs` — director puro INTACTO;
  escenario DOM reescrito (figuras, crossfade, coreografía sin rotación,
  `setHp`, `finishPose`, `rivalBadge`); `warmBattle()` precarga las 10
  figuras. La API que usa `pvp.mjs` no cambia de firmas.
- `site/academy/time-rush/pvp.css` — bloque «Pelea viva» sustituido por el
  de `.pvp-arena`; el anillo SVG `.pvp-ring` y el HP fantasma del HUD se
  conservan.
- `site/academy/time-rush/pvp.mjs` — solo 3 retoques: pasar `rivalBadge`
  al montar, alimentar `setHp` junto a `setArmed`, y llamar a
  `finishPose` tras el guion de fin en resultados.
- `site/assets/fighters/*.webp` — las 10 figuras nuevas.

## Pruebas

- Suites PvP por archivo (`node --test tests/pvp-*.test.mjs` en lista):
  **91/91** (engine 15 · race 12 · war 11 · exp 12 · fun 25 · bot 16).
- `node --check` limpio en `pvp.mjs`, `pvp-kelffren.mjs`, `engine.mjs`,
  `http.mjs` y `bot.mjs`.
- Verificación de cobertura director→poses por script (21/21 estados).
- Láminas de auditoría en `preview/` (390 px, figuras reales con los
  tamaños y colores del CSS): `preview-vs.png`,
  `preview-batalla.png` (hit contra hurt con el impacto cerrado, HP
  62/38, daño −150), `preview-resultados.png` (win contra lose) y
  `preview-modal-claro.png` (el modal completo en claro).

## Ronda post-auditoría — los 5 defectos del auditor, corregidos

Un auditor independiente devolvió la primera entrega con 5 defectos y el
fundador ordenó no parar hasta premium. Correcciones:

1. **`riv-lose.webp` desproporcionado** (cabeza/gorra/guantes grandes,
   cuerpo corto, infantil junto al ganador). **Regenerado** desde
   `riv-idle.webp` como referencia: mismo personaje (gorra negra al
   revés, hoodie rojo, guantes dorados) con la proporción cabeza/cuerpo
   EXACTA del idle — cuerpo adulto alto, piernas largas — en perfil
   mirando a la izquierda, cabizbajo, guantes colgando. Mismo proceso
   croma→alfa, 87 KB, verificado sobre crema junto a idle/win: misma
   escala y misma cabeza.
2. **El golpe no llegaba**: la lanzada fija de 26 px no cerraba el hueco
   real entre cuerpos (~64 px entre bordes de figura: las poses tienen
   anchos distintos y nacían ancladas a los bordes exteriores de cajas de
   126 px separadas por `space-between`). Triple arreglo:
   - En `kind-battle` (sin Carrera) los luchadores se plantan **cerca del
     centro** (`justify-content:center; gap:20px`) y cada figura se ancla
     a su **borde interior**, así el puño de la pose `hit` nace pegado a
     un hueco corto y constante (~20 px).
   - La lanzada es ahora **proporcional al hueco medido** entre las dos
     figuras (`getBoundingClientRect`, avance = hueco − 4, clamp 18–110,
     +3 por nivel): el puño toca/penetra unos px el cuerpo o guante
     rival, **simétrico** cuando golpea el Retador.
   - El impacto (pose `hurt` + estrellas) se dispara en el **pico de la
     lanzada** (42 % de su duración, ya no un temporizador fijo de
     130 ms) y el cuerpo receptor **aguanta el contacto** un instante
     (22 % de la animación) antes de retroceder.
   Verificado en la lámina de batalla nueva con la geometría real del
   CSS: puño en x=203, guante rival en x=205 — se lee IMPACTO.
3. **`kel-hurt.webp` frontal** mirando a cámara, rompía el duelo lateral.
   **Regenerado** desde `kel-idle.webp`: perfil/tres cuartos mirando a la
   DERECHA (hacia el Retador), retrocediendo, mano al pecho, boca
   abierta. Mismo proceso, 77 KB, verificado sobre crema.
4. **Alcance Apple completo**: el modal PvP entero pasa a **tema claro**
   (restyle de `pvp.css`, sin tocar estructura): fondo crema
   `#FAF6ED` con el mismo degradado de la arena, tarjetas blancas
   `#FFFFFF` con borde `#EFE7D2` y sombra cálida suave, tinta `#1C2430`,
   secundarios `#475569`/`#71809A`. Todos los estados revisados uno a
   uno: lobby, cuenta atrás (número con degradado tinta→rosa), batalla
   (HUD, HP tug-of-war, minimapa, feed de eventos), resultados, ajustes,
   banners de conexión/audio, «Mis batallas» y los temas de partida
   día/atardecer/noche (ahora tintes claros cálido/frío). Adaptaciones
   con el mismo significado: la viñeta de peligro respira en rojo más
   suave (.30–.38), los chips de evento/poderes/jefe usan su tinte claro
   con texto oscuro de la misma familia, el número de daño HUD pasa a
   ámbar oscuro con halo blanco, las partículas dejan de ser blancas
   (invisibles sobre claro) y el texto en línea «Esperando a que acabe el
   reloj…» pasa a gris legible. Los únicos textos blancos quedan sobre
   rellenos saturados (botón primario, opción correcta/incorrecta). La
   paleta daltónica del ajuste (`exp-cb`) sigue intacta — solo redefine
   degradados de barras — y las suites siguen **91/91**.
5. **Terminología interna**: «sombra» → «Retador» en los pools del
   director (`retadorAcierto`, `retadorFallo`, `retadorContenida`) y en
   todos los comentarios de `pvp-kelffren.mjs` y `pvp.mjs` (la marca del
   minimapa ahora es «la marca del rival»). Sin cambios de lógica ni de
   textos visibles. Verificado: 0 apariciones de «sombra» en ambos
   archivos.

Láminas regeneradas a 390 px con la geometría y colores nuevos:
`preview-vs.png`, `preview-batalla.png` (impacto cerrado),
`preview-resultados.png` (lose proporcionado) y la nueva
`preview-modal-claro.png` (lobby completo en claro: tarjeta blanca,
arena, pasos de sala y botones con los colores reales del CSS).

## Cómo verificar en vivo

1. Servir `site/` (o abrir la página publicada cuando se despliegue) y
   entrar a Time Rush → «Retar a un amigo».
2. Lobby: un solo escenario claro, dos luchadores de pie respirando,
   placas con HP al 50%.
3. Práctica contra la IA (cualquier nivel): el rival lleva su insignia
   🐢/😤/👑 en la placa; al acertar, tu luchador cambia a pose hit y se
   lanza; al acertar el rival, el tuyo pasa a hurt y retrocede — nadie se
   gira nunca.
4. Resultados: ganador en pose win, perdedor en pose lose sentado.
5. Con el ajuste «menos movimiento» activado: las poses cambian sin
   respiración ni lanzadas.

---

# Ronda de armonización: batalla SIN SCROLL y UI en una sola escala

Queja del fundador probando en su iPhone: durante la batalla había que
hacer scroll para llegar a las opciones de respuesta — inaceptable en un
juego de 60 segundos — y la batalla debía verse más elegante, con la UI
armonizada. Todo el trabajo vive en un bloque nuevo al final de
`pvp.css` («ARMONIZACIÓN · BATALLA SIN SCROLL») más dos retoques mínimos
en `pvp.mjs`. Nada de lógica de juego cambia: ni la coreografía del
director, ni la lectura en voz alta al acertar, ni poderes, eventos,
jefe, muerte súbita o Carrera.

## El mecanismo

- `show()` marca el overlay con la clase `in-battle` SOLO en la
  pantalla `'battle'` (una línea en `pvp.mjs`). Lobby, VS, cuenta atrás
  y resultados conservan su scroll y su aspecto aprobados.
- Con `.in-battle`, el overlay pasa a columna flex de `100dvh` con
  `overflow: hidden` y padding de solo safe-area + 6px; la tarjeta de
  batalla (`.pvp-card.pvp-battlecard`, sin el `padding-top` inline que
  rompía la escala) es una columna flex que llena el marco, y cada
  bloque tiene presupuesto de altura.
- En batalla se retiran la barra superior (marca/ajustes/sonido), la
  ayuda «¿Problemas?» y el pie: durante 60 segundos solo existe la
  partida; salir es «Abandonar partida». Todo vuelve en las demás
  pantallas.

## Las palancas (presupuesto por bloque)

- **Arena de duelo**: luchadores con altura fluida
  `clamp(90px, 12.6dvh, 110px)` (antes 150 fijos), suelo elíptico más
  fino (34px) y placas compactas (HP de 5px, nombre 11.5px). Los de VS
  (190px) y resultados (180px) siguen grandes: solo la batalla encoge.
- **HUD compacto**: marcador 25px, reloj 23px, barras de 7/10/5px,
  filas de diferencia/meta/ritmo a 12.5px, todo con márgenes de la
  escala 4/8.
- **Feed de eventos**: UNA línea rotativa (solo se pinta el último
  `<li>`); el historial sigue llegando a lectores de pantalla por la
  región aria-live.
- **Poderes**: una sola fila de chips de 36px sin salto de línea (si un
  día hay más chips que ancho, la fila se desplaza en horizontal); la
  etiqueta «Tus poderes…» se retira en batalla.
- **Reacciones y mini-objetivos**: filas finas (32px y 23px), también
  en una línea con desplazamiento horizontal si hace falta.
- **Pregunta**: modo a 10.5px, enunciado `clamp(20px, 5.8vw, 25px)`,
  botón «Escuchar» fino (27px) en la misma respiración visual, botón de
  solo-audio a 54px (antes 92px).
- **Opciones**: rejilla **2×2** (antes 4 filas), botones de 50px
  mínimos a 16px con el texto centrado; el corpus (mediana 9 caracteres,
  p90 23) da 1–2 líneas por opción.
- **Chip de evento**: FLOTA sobre la arena (posición absoluta sobre la
  tarjeta) — anuncia sin empujar ni un píxel del layout.
- **Jefe final**: barra compacta (48px) e icono del ring a 34px detrás
  de los luchadores; mientras el jefe está en pantalla, feed y
  mini-objetivos se retiran vía `:has()`. En muerte súbita se retiran
  ritmo del rival y feed.
- **Compensaciones `:has()`** (degradan sin romper si un navegador no
  las soporta: el peor caso recorta el botón «Abandonar», nunca las
  opciones): con el botón «Escuchar» visible, los luchadores ceden
  ~12px; en práctica, la insignia 🤖 ocupa el sitio de los
  mini-objetivos; en Carrera, los mini-objetivos ceden su fila al HUD
  de carriles.
- **Carrera**: pista de `clamp(146px, 20.5dvh, 182px)` (antes 252px),
  corredores de 58–78px con carriles proporcionales (el rival cuelga
  del borde superior), y fuera las barras de progreso y el minimapa del
  HUD: la pista ES el mapa. Quedan la fila de preguntas con el fuego y
  la línea SUPERNOVA.

## Media queries

- `@media (max-height: 720px)` — iPhone SE y pantallas bajas: se
  retiran reacciones y mini-objetivos (diversión, no información),
  luchadores a `clamp(80px, 12.5dvh, 92px)`, opciones de 44px a 15px,
  marcador 22px, pista de Carrera a `clamp(120px, 20dvh, 138px)` con
  corredores de 50–58px, y en Carrera se retiran además la línea de
  energía y el feed (los eventos siguen llegando por el chip flotante
  y el aviso central).
- «Texto grande» (accesibilidad): con `.exp-bigtext` la batalla
  acepta scroll — las opciones de 21.5px mandan sobre el sin-scroll.
  La paleta daltónica (`.exp-cb`) y `prefers-reduced-motion` no se
  tocan.
- Armonía transversal: padding de tarjeta unificado (24px), márgenes
  de la barra superior y del VS en la misma escala 4/8/16; radios y
  sombras, los ya aprobados del tema claro Apple.

## Verificación (Chromium real, DOM idéntico al de producción)

Réplica exacta del DOM de `screenBattle` + `renderQuestion` +
`mountBattleStage` contra el `pvp.css` real, medida con
`getBoundingClientRect` en el peor caso común (pregunta con botón
«Escuchar», ritmo del rival y título de combate con texto, feed con
historial, un poder + Doble o Nada):

| Bloque | 390×844 | 375×667 |
|---|---|---|
| Arena (luchador) | 157px (99px) | 133px (74px) |
| HUD completo | 315px | 241px |
| — marcadores + reloj | 73px | 70px |
| — feed (1 línea) | 27px | 27px |
| — poderes | 38px | 34px |
| — reacciones / objetivos | 32 / 23px | retirados |
| Pregunta (modo+enunciado+audio) | 92px | 77px |
| Opciones 2×2 (cada una) | 121px (56px) | 112px (52px) |
| Feedback + Abandonar | 22 + 34px | 18 + 32px |
| **Desborde del overlay** | **0 (scrollH = 844)** | **0 (scrollH = 667)** |

Las 4 opciones se ven COMPLETAS dentro del marco en ambos tamaños y el
último elemento («Abandonar partida») también: en 844 sobran ~59px
bajo el botón; en 667 la vista va justa pero entera. La Carrera mide
igual de bien: sin desborde en 844 (botón a 820 de 838 de tarjeta) ni
en 667 (658.8 de 661).

Láminas nuevas en `preview/`: `preview-batalla-844.png` y
`preview-batalla-667.png` (la batalla completa, con el CSS real), más
`preview-carrera-844.png` y `preview-carrera-667.png` de la pista.
Suites PvP: **91/91** intactas; `node --check` limpio en `pvp.mjs` y
`pvp-kelffren.mjs`.

---

# Ronda urgente: «no me deja responder, no se oye nada y no se ve HD»

El fundador probó la batalla sin scroll en su iPhone y reportó tres
fallos a la vez: (1) las opciones no responden al toque, (2) no se
escuchan los audios de pregunta/respuesta ni los efectos, (3) la imagen
no se ve HD. Los tres se reprodujeron y se midieron en Chromium con el
DOM/CSS/JS reales contra el backend real (harness en
`~/workspace/kelo-fighters/harness/`: práctica completa, toques reales
táctiles, `elementFromPoint` y registro de cada POST /answer con la
respuesta del servidor).

## Fallo 1 — No deja responder: el panel de ajustes FANTASMA

**Causa raíz exacta:** `pvp.css` definía `.pvp-settings { display: grid; … }`
(regla del paquete Experiencia). Una regla de autor con `display` gana
en la cascada a la regla del navegador para el atributo `hidden`
(`display: none`), así que el panel de ajustes — que vive en la shell de
TODAS las pantallas, marcado `hidden` — **se pintaba siempre**. Antes de
esta ronda solo estorbaba (había scroll); con la batalla sin scroll
(tarjeta flex `flex:1; min-height:0; overflow:hidden`) el panel fantasma
robaba la parte alta de la columna y empujaba todo lo demás fuera.

**Medición antes del arreglo (390×844, DOM real):** la tarjeta de
batalla empezaba en y=365 con solo 473 px de alto; el botón «Escuchar»
quedaba en y=936 y las 4 opciones en y=971–1079, **fuera del viewport de
844**: recortadas por el `overflow:hidden` de la tarjeta — invisibles e
intocables (`elementFromPoint` en su centro devolvía `null`). El
presupuesto de la ronda anterior se había medido con una réplica a mano
del DOM que no incluía ni este panel ni la insignia de práctica: por
eso «cuadraba» sobre el papel y no en el teléfono.

**Arreglo (solo `pvp.css`):**
- Regla global nueva junto al arranque del overlay:
  `.pvp-overlay [hidden] { display: none !important; }` — el atributo
  `hidden` vuelve a mandar para siempre dentro del PvP (panel de
  ajustes, banners, barra del jefe, muerte súbita, HUD de carrera…).
- Cinturón y tirantes en la pantalla crítica:
  `.pvp-overlay.in-battle .pvp-settings { display: none !important; }`.
- Prioridad de la columna escrita en el CSS: `[data-question]`, el
  feedback y el botón de salida llevan `flex: none`; la arena y el HUD
  llevan `min-height: 0` — si algún día algo crece, ceden ellos, jamás
  la pregunta con sus opciones.
- El chip de evento flotante (`.pvp-eventchip` en batalla) lleva ahora
  `pointer-events: none`: es un aviso `<p>`, nunca debe captar un toque.
- Fallbacks `vh` declarados antes que `dvh` en todas las alturas fluidas
  de la batalla (Safari < 15.4 no conoce `dvh` y se quedaba con los
  150 px antiguos de luchador).

**Verificación (DOM real, práctica contra el bot, toques táctiles):**
en 390×844, 375×667 y 390×740 (viewport «con chrome de Safari») el panel
mide `display:none`/0 px, la tarjeta ocupa todo el marco (top 6, alto
832/655/728) y las 4 opciones quedan dentro con
`elementFromPoint(centro) === la propia opción` en las 12 mediciones.

## Fallo 2 — Sin audios ni efectos: era el fallo 1, dos veces

**Causa raíz:** el CSS no puede mutear nada; lo que pasaba es que
ningún toque llegaba a ningún botón de la batalla. El botón «Escuchar»
estaba en y=936 (fuera, intocable) → sin audio de pregunta; y sin poder
responder jamás se disparaban ni la lectura en voz alta del acierto ni
los efectos WebAudio de respuesta. El motor de sonido nunca estuvo
roto: en la propia corrida rota los osciladores de ambiente (cuenta
atrás, golpes del bot) sí se invocaban.

**Verificación tras el arreglo (misma harness, contadores
instrumentados de `OscillatorNode.start`, `speechSynthesis.speak` y
`HTMLMediaElement.play`, con la respuesta del servidor como verdad):**
- Toque en «Escuchar» → `speak()` invocado con el texto de la pregunta
  en los tres viewports.
- Fallo → feedback «Casi… la correcta está en verde» + efecto de error
  (osciladores en marcha).
- **Acierto confirmado por el servidor (`ok:true`, +100/+115) →
  feedback «¡Correcto!», efectos de golpe (Δ5 osciladores) y LECTURA EN
  VOZ ALTA de la respuesta correcta en ese instante** («repetir»,
  «Antes», «¿Puede revisar los frenos?» según la pregunta) — la regla
  del fundador intacta. En este servidor local la lectura cae al TTS en
  el idioma correcto porque la copia parcial no trae `/kelo-audio/`
  (manifiesto 404 → cadena de respaldo, como está diseñada); en
  producción usa el clip de la biblioteca cuando existe.
- Tras el acierto llega el siguiente asalto con las opciones
  habilitadas (capturado en lámina: «ASALTO 4» tras el acierto del 3).

## Fallo 3 — No se ve HD: las figuras vivían al límite de su natural

**Causa raíz medida:** los WebP eran de 480 px de ancho, y en el VS se
muestran a 158×190 CSS px → 474×570 device px en un iPhone 3x: el ancho
mostrado (474) prácticamente iguala el natural (480), y la respiración
continua (scale 1↔1.02) lo empuja a upscale permanente — de ahí el
«blando». En resultados (150×180) pasaba lo mismo en menor grado.

**Arreglo:** las 10 figuras se han **re-recortado desde los maestros**
(`~/workspace/kelo-fighters/named/` a 1280/1120 px y las dos poses
regeneradas post-auditoría desde `raw2/`) con el mismo proceso croma→
alfa (dominancia + despill + erosión de 1 px), ahora a **768 px de
ancho** y calidad WebP 88 (todas entre 84 y 160 KB, bajo el objetivo de
180 KB). Las proporciones resultantes coinciden al milímetro con las
publicadas (p. ej. kel-hurt 2,156 y riv-lose 3,206 de ratio alto/ancho,
idénticos): son las mismas poses aprobadas, con más píxeles.

**Verificación de nitidez:** contra el mayor tamaño mostrado posible
(VS, 190 px de alto a 3x con el +2 % de la respiración ≈ 581 device px),
el natural más bajo (kel-hit, 1105 px de alto) da un margen de **1,9×**;
el resto queda entre 2,1× y 4,2×. En batalla (~110 px), lobby (165) y
Carrera (~96) el margen es aún mayor: ya no hay upscale en ninguna
pantalla. Verificación visual de las figuras clave sobre crema
(kel-hurt lateral, riv-lose proporcionado, guardias): recorte limpio,
sin halo, mismas poses.

## Estado final de la ronda

- Suites PvP por archivo: **91/91**; `node --check` limpio en cliente,
  motor, HTTP y bot.
- Láminas nuevas del DOM REAL (no réplica): `preview-batalla-844.png` y
  `preview-batalla-667.png` — batalla completa dentro del marco, sin el
  panel fantasma.
- Observación menor fuera del alcance de estos tres fallos (existía de
  antes, no se ha tocado): en la captura con nombres largos el HUD
  aprieta la fila «Empate/Golpes» y los bocadillos del director pueden
  tapar un instante las cabezas al arrancar; queda anotado por si el
  fundador quiere una ronda cosmética aparte.
