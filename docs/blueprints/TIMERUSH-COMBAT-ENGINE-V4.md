# TIMERUSH — COMBAT ENGINE V4.1

> Decisión del fundador (2026-12-10/11): las tres mecánicas oficiales base
> del combate de TimeRush son **Infinite Pairs**, **Combo Constructor** y
> **Translation Strike**. Implementación directa ordenada el 2026-12-11
> 00:11 ET (en vez de entregar el prompt a Grok). Ledger:
> `20261211-muse-timerush-combat-v41-01`. Sustituye la rotación de la fase 2
> documentada en `TIMERUSH-COMBAT-INTERACTION-ENGINE.md` (ese blueprint
> sigue válido para las mecánicas de Lab y el Choque).

## La batalla (75 s, K.O. o vida)

| Fase | Mecánica | Meta | Golpe |
|---|---|---|---|
| 1 | ♾️ Infinite Pairs (`ContinuousMatchCombat`) | 6 parejas | pareja = 30 |
| 2 | 🧱 Combo Constructor (`ComboConstructorCombat`) | 2 oraciones | palabra = 17 · remate = 64 |
| ⚡ | Choque de Poderes (evento especial, una vez) | 3 parejas | pareja = 30 · bonus = 60 |
| 3 | ⚡ Translation Strike (`TranslationStrikeCombat`) | 8 traducciones | traducción = 24 |
| ↻ | Repite el ciclo (sin Choque) hasta K.O. o 75 s | | |

Empate al sonar el tiempo: gana quien dejó menos vida al rival; vida igual
= empate (decide `src/pvp/engine.mjs`, sin cambios).

## Arquitectura (sin duplicar motores)

- **Un solo motor puro** `combat-engine.mjs`, copias idénticas byte a byte
  en `src/pvp/` (servidor Render, autoridad) y `site/academy/time-rush/`
  (Combat Lab en Pages). Test de paridad lo exige.
- **Semilla única por batalla**: RNG mulberry32 compartido, IDs derivados
  de contador; ambos jugadores reciben el mismo contenido. Nada de
  `Math.random`/UUID para contenido PvP. El cliente nunca envía daño:
  solo la acción; el servidor valida contra el tablero real, calcula
  daño/combo/vida/K.O. y deduplica por `actionId` (un toque = un impacto).
- **Director sin amnesia**: ciclo fijo de fases; el tablero de cada
  mecánica oficial se guarda al salir y se retoma al volver (misiones a
  medias, tablero de parejas, pregunta viva). Vida y combo jamás se
  reinician al cambiar de fase. El Choque arrastra a ambos al frente y
  conserva el estado guardado del rival.
- **Disposición fase 2**: Objetivos, Clasifica, ¿Coinciden?, Intruso,
  Dominó, Corrige, Construye (una oración) y Escucha salen de la rotación
  principal y viven en el Combat Lab (`?combat-lab=1`, selector completo).
  No se borró código.

## Mecánicas

### Infinite Pairs
12 tarjetas, parejas libres sin orden; acierto = golpe inmediato, las 2
tarjetas se renuevan **en su sitio** y las otras 10 no se mueven.
Variaciones por ciclo: palabra EN↔ES (721), oración EN↔ES, presente↔pasado,
sinónimo, antónimo, expresión. Equivalencia semántica: grafo de
sinónimos/antónimos curados impide una segunda pareja válida cruzada.
El error rompe combo, marca las tarjetas y enseña (««en» va con «es»»)
sin reiniciar el tablero.

### Combo Constructor
Dos oraciones simultáneas (curadas del curso, 3–6 palabras, variantes
validadas) con banco compartido de 12 fichas. Tocar una misión la elige al
instante (local, sin red); tocar la palabra que sigue en la **otra**
oración cambia de objetivo y golpea — nunca castiga. Cada palabra
colocada golpea (17); completar remata (64) y entra otra oración en su
lugar conservando el progreso de la otra. Reconciliación por cantidad:
las fichas requeridas siempre están (dos «I» = dos fichas), las vivas no
cambian de posición, los distractores salen de otras oraciones curadas y
jamás encajan como siguiente palabra.

### Translation Strike
Palabra EN grande + fonética española + audio real de `kelo-audio`
(token opaco, la ruta no viaja) y 6 traducciones ES, distractores de la
misma zona cuando se puede. Sin polisémicas como prompt (right/can/watch…
fuera sin contexto) y sin distractores sinónimos de la respuesta.
Acierto = golpe y siguiente palabra inmediata; el error revela la
correcta, la lee en voz alta y avanza igual: ráfaga sin espera. Una
pregunta vieja (toque rezagado) es inválida y jamás daña.

## Audio táctil: todo toque suena en inglés (2026-12-11)

Orden del fundador tras probar en iPhone («a veces hay voces que no
suenan»): **cada toque sobre tarjeta/palabra/opción/misión reproduce al
instante su sonido EN INGLÉS**, acierte, falle, deseleccione o cambie de
misión, en las 3 mecánicas, Choque y Combat Lab.

- Causa raíz: el tablero solo sonaba en la tarjeta de escucha y el botón
  🔊; tocar tarjetas/fichas/opciones no tenía handler de audio y lo único
  que sonaba era la lectura de la respuesta correcta tras la red, que
  además cancelaba lo anterior. Sin precarga ni fallback: fallo = silencio.
- Motor táctil único en `combat.mjs` (cliente, sin tocar servidor):
  sonido en `pointerdown`, desbloqueo iOS con cualquier gesto de la
  página, precarga de clips del tablero visible, último toque manda
  (interrumpe limpio, sin AbortError mudo), clip real de `kelo-audio` si
  existe y **fallback TTS en-US en el mismo gesto** si el clip falla o no
  hay clip (pasados/sinónimos/frases). Si el equipo no da voz, aviso
  visible: jamás silencio sin explicación.
- El equivalente inglés de tarjetas ES/opciones/misiones se resuelve con
  un índice local ES→EN+clip construido del contenido público ya servido
  (`combat-content.json`): la vista del servidor sigue sin llevar
  respuestas. Cobertura: 100% de elementos (5.343 en 60 semillas × todas
  las mecánicas), ~67% clip real / 33% TTS.
- Prompt de Translation Strike tocable y suena al aparecer si ya hubo
  gesto; tarjetas muertas (`aria-disabled`) suenan aunque no accionen.
- Pruebas: DOM real Chromium 390×844 con toques táctiles contando
  reproducciones **45/45** (12 tarjetas Pairs EN/ES, deseleccionar,
  2 misiones + 12 fichas Combo, prompt/🔊/6 opciones Translation, Choque,
  ráfaga 12=12, clip caído→TTS, sin voz→aviso, Lab, sin scroll/errores);
  `tests/pvp-combat-audio` cobertura + suite relacionada 58/58.
  Cache-bust `combat5`. Solo cliente: Pages basta, sin deploy Render.

## Daño y balance (simulado, no a ojo)

Proporciones V4 (pareja 80 · traducción 65 · palabra 45 · remate 170 ·
error 60) escaladas ×0,375 sobre **1000 HP simétricos**; multiplicador de
combo +0,15 cada 3 aciertos, techo ×1.8; crítico cada 5 (×1.5) heredado
de la fase 2. Ciclo perfecto V4 = 2.243 → escalado ≈ 841 + críticos/Choque
≈ K.O. justo al cerrar el ciclo.

Error en PvP: rompe combo y abre **ventana de contraataque** (2,5 s; el
próximo golpe rival pega +15). Sin autodaño inmediato: un error no
castiga dos veces. En solitario/IA (`counterMode: 'self-damage'`) el
error cuesta 23 de vida.

Simulación `scripts/simulate-combat-balance.mjs` (motor y contenido
reales, 2.000 batallas/perfil, perfiles = hipótesis hasta tener
telemetría):

```
novato   acc=0.55 · K.O. 0.1%   · daño medio/jugador 499.6 · Choque 48.4%  · fases 2.6
medio    acc=0.75 · K.O. 62.1%  · K.O. mediano 68.0s · daño 875.6 · Choque 100% · fases 4.0
experto  acc=0.90 · K.O. 100%   · K.O. mediano 39.5s · daño 905.7 · Choque 100% · fases 3.9
```

El Choque va tras la fase 2 (no tras el ciclo): en el bloque 3 el experto
a veces ganaba por K.O. antes de verlo (60% de alcance); en el bloque 2
lo ven el 100% medio/experto y ~48% novato.

## Eventos y aprendizaje

`COMBAT_HIT/CRITICAL/FINISHER/COMBO/MISS/BLOCK/COUNTER/KO` con
`vocabularyId`, `mechanic`, `competence` (asociar/construir/traducir/…:
reconocer ≠ construir), `responseTimeMs`, daño y multiplicador. Dominio
por palabra y mecánica en el resumen (`mastery`). La vista pública jamás
filtra respuestas (sin `pairId/isCorrect/item/audio` real).

## Archivos

- `src/pvp/combat-engine.mjs` + `site/academy/time-rush/combat-engine.mjs`
  (idénticos): motor V4.1 (`version: 3` en capabilities).
- `site/academy/time-rush/combat.mjs` / `combat.css`: tableros dual y
  traducción, etiquetas oficiales, Lab completo. Sin scroll iPhone.
- `site/academy/time-rush/pvp.mjs` / `index.html`: cache-bust `combat4`,
  aviso si Render sigue en v1/v2 (jugable, rotación anterior), FX de
  ventana de contraataque.
- `scripts/build-combat-content.mjs` + `combat-content.json` (src/site,
  versión 3): + fonética de las 721 para Translation Strike.
- `scripts/simulate-combat-balance.mjs`: balance reproducible.
- `tests/pvp-combat.test.mjs`: 37 pruebas.

## Pruebas ejecutadas

- `tests/pvp-combat.test.mjs` **37/37**, incluida propiedad con **1.000
  semillas** (ciclo oficial completo perfecto: tableros solubles e
  inequívocos, banco sin requeridas ausentes, una sola respuesta válida,
  sin sinónimos cruzados), 300 renovaciones de parejas en sitio, cambio
  de objetivo sin castigo, pregunta vieja sin daño, director sin amnesia,
  ventana de contraataque y autodaño solitario.
- Suite PvP relacionada (engine/bot/choque/carrera/guerra/diversión/exp/
  viewport) verde: duelo y carrera intactos.
- DOM real Chromium 390×844 con toques: **5/5** (3 oficiales + Choque +
  batalla completa atravesando fases en orden, combo 21), scrollExtra=0,
  capturas revisadas.
- Simulación de balance arriba (2.000 batallas/perfil).

## Pendientes

- **Manual Deploy en Render** (`kelo-software-inbox`): hasta entonces
  capabilities anuncia `combat: 2` y se juega la rotación fase 2 con el
  cliente nuevo (aviso en la tarjeta). Tras desplegar debe anunciar
  `combat: 3`.
- Prueba física iPhone con dos teléfonos (sensación, ráfagas, audio
  táctil: que cada toque suene en inglés en el equipo real).
- Calibrar perfiles de balance con telemetría real cuando exista.
- Fase 3 adaptativa (director según dominio) sigue pendiente de diseño.

## Valor / constitución

Gratuito, sin APIs de pago, Academy ≥80% gratuito. Comprador: jugador PvP
y su invitado WhatsApp; valor: batalla que enseña asociar/construir/
traducir sin sentirse cuestionario; KPI: % batallas que llegan a
Translation Strike, K.O. vs decisión por vida, errores por competencia.
Coste $0 (polling Render existente).

## Combat Lab completo (2026-12-11, orden del fundador 06:02 ET)

«Faltan más mecánicas para el combatlab, te di 3»: las 3 oficiales son la
base PvP, pero el Lab expone **todas** una a una. Selector descubrible en
iPhone (scroll en el selector, no en la mecánica) con grupos: 🥊 Combate
completo · ⭐ Base oficial (Infinite Pairs, Combo Constructor, Translation
Strike) · ⚡ Choque de Poderes (evento especial) · 🧪 Laboratorio (🎯
Objetivos, 👆 Clasifica, ❓ ¿Coinciden?, 🕵️ Intruso, 🁢 Dominó, 🩹 Corrige,
🧱 Construye 1 frase —variante del Combo—, 🎧 Escucha). Cada tarjeta dice qué
entrena y entra sin recargar; dentro: ← Mecánicas, ↻ Reiniciar, vida/combo/
daño visibles, controles (daño/tarjetas/vida/sonido/rival) y eventos.
Enlace directo por mecánica: `?combat-lab=1&mechanic=AudioMatchCombat`
(o `mechanic=full`). Todo toque suena en inglés (regla PR #249), también las
tarjetas del selector. Arreglo: 🎯 Objetivos forzado solo se agotaba tras el
primer bloque; ahora renueva tablero. Catálogo en `LAB_CATALOG`
(combat.mjs), pruebas `tests/pvp-combat-lab.test.mjs` + DOM real 390×844
80/80 entrando a las 13 entradas. Cache-bust `combat6`. Sin tocar rotación
PvP ni balance; el motor se actualizó en paridad site/src (Render no
necesita despliegue para el Lab, que corre local en Pages).

## Prototipo Estrategia e Impacto en el Lab (2026-12-11, órdenes 06:04 + 06:12 ET)

«El PvP se tiene que sentir como que estás peleando en vivo; cada decisión
trascendental» + «cálculos complejos… no solo ser rápido, también
estrategia; se descubre poco a poco y se hace adictivo». Prototipo jugable
SOLO en Combat Lab (`?combat-lab=1&mechanic=strategy`), sin tocar rotación
PvP ni balance de producción. Motor puro determinista
`strategy-engine.mjs` (listo para servidor autoritativo: misma semilla,
decisiones divergen) + UI `strategy.mjs`.

Cálculo por debajo, simple por encima:
`Daño = Base(30/24/17/64) × Tipo × Velocidad relativa (0,85–1,30) ×
Combo/ritmo (techo ×1,8, se enfría) × Táctico × Sinergia × Energía`,
con rendimientos decrecientes por repetir tipo y techo por golpe
(115 / remate 170). En pantalla: iconos, barras, **daño potencial en cada
objetivo** (≈64, 🛡 rompe · 21) y desglose legible tras golpear.

Capas descubribles: 1) responder rápido pega; 2) tipos ⚡💥🛡❤️🔥 y guardia
rival que parte el daño (×0,5), se rompe y abre ventana ×1,4; 3) energía
guardable para remate en la ventana (×1,6) vs gastarla ya; 4) sinergia por
zona de las 721 (Calle/Trabajo/Dinero/Casa/Escuela/Salud): encadenar zona
sube ×1,05→×1,20, cambiar/fallar la corta; 5) rival IA que telegrafía
(cargando/en guardia/expuesto) y **se adapta a tu hábito** (si siempre vas
rápido se guarda; si guardas energía carga antes), obligando a variar.
Remontada real: perdiendo por 250+, contra ×1,65, remate ×1,85 y energía
extra — se gana decidiendo mejor, no por lástima. Al terminar: 2–3
**momentos decisivos** registrados para querer revancha con otra estrategia.
Sensación: hitstop 30–90 ms, sacudida y reacción por tiers, barra fantasma,
número por tier, tono de impacto que sube con el combo; toque <50 ms,
todo suena en inglés.

Balance simulado (`scripts/simulate-strategy-balance.mjs`, 1.000
batallas/política/perfil): ninguna política pura pasa del 55% contra el
equilibrado en ningún perfil (máx. sinergia experto 54,4%; rápido 50,5%;
rompe-y-remata 45,9% novato; contra-cazador 46,1% medio; pesado-siempre es
trampa fuera de ventana, 0,2–4,1%). Remontadas: 1–9% de las victorias según
política/perfil (equilibrado 2,3–4,5%). Pruebas: motor 9/9 + DOM real
390×844 13/13 (potencial visible, guardia rota, ventana, sonido, sin
scroll). Cache-bust `combat7`.

## Laboratorio de mecánicas adictivas · TOP-10 (2026-12-11, combat8)
- Doctrina RETENCIÓN PRIMERO (`docs/KELO-RETENCION-PRIMERO.md`): 50 mecánicas generadas y evaluadas, top-10 con cobertura de familias implementado como experimentos jugables en el Lab, sección «🧪 Experimentos — pruébalos y dime cuáles te emocionan»: 1 Frase Remate, 2 Carga o Descarga, 3 Remontada Cargada, 4 Rompeguardia, 5 Lee al Rival, 6 La Voz del Rival, 7 El Cliente Difícil, 8 Pregunta y Respuesta, 9 Swipe & Strike (scroll infinito), 10 Time Crush Parejas (match-3 EN/ES con cascadas).
- Motor `site/academy/time-rush/experiments.mjs`: cada experimento jugable en <10 s sin tutorial, sonido inglés por toque, rival IA que ataca/reacciona, reinicio y volver sin recargar. Enlace directo por experimento: `?combat-lab=1&mechanic=exp-crush` (etc.).
- Nada entra a la rotación PvP oficial: protocolo de emoción fundador → hermana → producción directa o descarte documentado.

## Dock giratorio del Laboratorio (2026-12-11, combat9)
- Selector del Lab = dock giratorio reutilizando la rueda de la academia (`site/academy/navigation-wheel.mjs/.css`: centro recto grande, laterales girados rotateY, inercia e imán, cristal oscuro). Pestañas mínimas por grupo (🥊 Completo · ⭐ Base oficial · 🧪 Experimentos · 🧱 Clásicas); al centrar suena el nombre en inglés; tarjeta de detalle con qué entrena + botón «▶ Jugar esta mecánica»; tocar una lateral la centra; salir vuelve al dock en la misma posición.


## Rediseño claridad del Laboratorio (2026-12-11, veredicto del fundador)

El fundador jugó los 10 experimentos y dictaminó: «estas no las entiendo,
¿qué sentido real tienen?» y «que sea una batalla natural, porque ¿cómo va
a leer que hace 20 de fuego y eso, si simplemente quieres responder
rápido?». Regla nueva: **velocidad primero, batalla natural** — sin números
en tarjetas, sin iconos que exijan leyenda; el daño se siente al golpear.

- **Fusionadas en 🥊 Batalla Natural** (una sola pelea): Rompeguardia +
  Lee al Rival + Remontada Cargada + Estrategia e impacto. El rival se
  cubre con escudo visible que se agrieta, carga un golpe grande que se ve
  venir y se interrumpe acertando, queda expuesto tras fallar, y si vas
  perdiendo ardes. Solo las parejas con marco de escudo rompen el escudo.
- **Carga o Descarga** → dentro de 🎯 Frase Remate como batería visible.
- **Pregunta y Respuesta** → fusionada en 🗣 La Voz del Rival.
- Quedan 6 experimentos, cada uno con un verbo distinto: pelear, construir,
  escuchar, vender (🛍 El Cliente Difícil), deslizar (📱 Swipe & Strike),
  aplastar (🍬 Time Crush Parejas). Primera jugada guiada 👉 en todos.
- Defectos corregidos: parejas ambiguas tipo base/base, texto cortado,
  iconos tapando letras, números ≈ sin explicación, scroll en 390×844.
- Enlaces viejos de ids fusionados redirigen a su fusión. PvP oficial y
  base oficial intactos; solo cliente, sin deploy en Render.

## Habilidad por primera palabra (2026-12-11, idea del fundador, combat11)

Veredicto sobre la guía 👉: «si me pones eso y me lo subrayas ya sé la
respuesta correcta». **Fuera toda guía que revele la respuesta** en los 6
experimentos (Frase Remate, Voz del Rival, Cliente, Swipe, Crush y Batalla
Natural): se aprende por la frase-objetivo y el efecto visible al jugar.

Su propuesta, implementada en 🥊 Batalla Natural: «según la palabra que
elijas primero hace algo: escudo, regenerar vida, golpe crítico. Eligiendo
la primera palabra selecciona habilidad y la secundaria activa su efecto».

- Cada pareja lleva UNA habilidad visible de un vistazo por el marco de
  color de sus dos tarjetas + icono en esquina, sin números ni leyenda:
  🛡 **Escudo** azul (te cubres: +45 de escudo propio que absorbe el próximo
  golpe punto por punto, máx. 60, y el escudazo agrieta el escudo rival) ·
  ❤️ **Curar** verde (+60 de vida) · 💥 **Crítico** rojo (golpe grande,
  factor ×2,6) · 🔥 **Quema** naranja (arde 4 s, ~36 de daño en el tiempo,
  le enfría la carga). Todas golpean además con su daño de pareja.
- Tablero de 6 parejas con las 4 habilidades siempre vivas (2 ofensivas +
  2 defensivas extra rotando); la pareja renovada trae la habilidad que
  falta, así la elección real nunca desaparece.
- Primer toque = eliges: la tarjeta se marca, suena en inglés y anuncia en
  grande «🛡 ¡Escudo elegido! Completa la pareja» (la pareja NO se resalta).
  Segundo toque correcto = efecto activado con anuncio y animación. Fallo =
  «Se te escapó el ❤️ Curar… ¡y el rival aprovecha!» (ataca antes, ventana
  de contraataque), sin castigo humillante.
- La decisión es natural: vida baja → ❤️; rival cargando → 🛡 o 💥 para
  interrumpir; rival cubierto → 💥 lo castiga o 🛡 te protege y se lo
  agrieta; rival expuesto → 💥. Momentos fusionados intactos (escudo que se
  agrieta, golpe grande que se ve venir, expuesto, ardes perdiendo).
- Motor determinista por semilla (`strategy-engine.mjs`), listo para PvP
  autoritativo futuro. Solo Lab: PvP oficial y base oficial intactos, sin
  deploy en Render. Pendiente veredicto de emoción del fundador (+ hermana).

## Símbolo solo en inglés + Berserker + cooldowns (2026-12-11, combat12)

Ajustes del fundador 07:45 y 07:47 ET sobre la habilidad por primera
palabra:

- **Sin pista de pareja**: el símbolo/marco de habilidad va SOLO en la
  tarjeta en inglés; la traducción va neutra. La pareja se encuentra
  sabiendo inglés, no por el símbolo. Empezar por el inglés elige la
  habilidad y completar con la traducción la activa; empezar por la
  traducción completa con **golpe básico** sin habilidad (la pantalla lo
  dice sin castigar). Empuja a mirar primero el inglés.
- **Solo 4 habilidades**: 🛡 Escudo (**invulnerable** al siguiente ataque
  rival completo — básico, crítico, berserker o el golpe grande cargado:
  daño 0, «🛡 ¡BLOQUEADO!», burbuja visible hasta que bloquea; no se
  acumula y caduca tras 5 golpes tuyos si no te atacan; agrieta además la
  guardia rival. Orden del fundador 07:53: «ahí sí hay PvP ya») ·
  ❤️ Curar (+60) · 💥 Crítico (×2,6, sin coste) · 🩸 **Berserker** (nueva;
  sale 🔥 Quema). Berserker: sacrificas **8% de tu vida máxima (80/1000)**
  por el ataque más fuerte del juego (factor ×3,8, techo propio 175,
  atraviesa la guardia sin partirse a la mitad). Con poca vida el coste se
  ajusta a la mitad de la que te queda; nunca te mata (mínimo 1 HP). Se ve
  el sacrificio: tu barra parpadea en rojo y anuncia «🩸 ¡BERSERKER! −80 de
  tu vida, golpe brutal −141» (ejemplo contra guardia; el crítico en la
  misma situación pega 48, y en ventana abierta 115 contra 175).
- **Cooldown por habilidad** (diseño final del fundador 07:51): al empezar
  están las 4 en el tablero y el resto son parejas BÁSICAS (golpe básico
  siempre disponible). Al usar una habilidad desaparece y vuelve tras N
  combinaciones completadas: 🩸 Berserker 3 · 💥 Crítico 3 · 🛡 Escudo 3
  (por su fuerza) · ❤️ Curar 2. Cada combinación descuenta 1 a
  todos los cooldowns; al llegar a 0 reaparece sobre una pareja básica con
  anuncio («🩸 ¡Berserker listo!»). Fallarla o empezarla por la traducción
  cuenta como usada. Fila pequeña de símbolos encendidos (lista) o
  apagados con puntitos de combinaciones que faltan.
- **Balance** (simulación espejo 1.000 batallas/política, skills
  0,85/1/1,12): la política «siempre Berserker» gana 0,6–3,0% contra
  equilibrado — tentador para cerrar o atravesar guardia, suicida como
  motor. Ninguna política pura pasa del 55% contra equilibrado. Con la
  cooldowns, Berserker/Crítico/Escudo son como máximo 1 de cada 4 golpes
  y Curar 1 de cada 3. En PvP real el servidor autoritativo decidirá el
  orden de eventos: escudo activo antes del impacto = bloqueado.
- Solo Lab, cliente, sin deploy en Render; PvP oficial y base oficial
  intactos. Pendiente veredicto de emoción del fundador (+ hermana).

### Carga rival siempre visible (orden del fundador 2026-12-11 08:03)

«Me gusta. También debemos saber que el rival está cargando.» La carga es
un **estado persistente legible sin leer**:

- **Medidor de carga** junto a la vida rival, siempre en pantalla: barra
  que se llena **amarillo → naranja → rojo** con el icono de lo que carga
  (💥 golpe grande / 🩸 Berserker), pulso que acelera al llenarse y
  etiqueta de estado (¡CARGANDO! / CUBIERTO / EXPUESTO). El momento de
  activar 🛡 se calcula mirando el medidor, sin texto ni números.
- **Aviso sonoro**: tono WebAudio (sin archivos, paso-bajo, sin
  estridencia) que sube de pitch 170→730 Hz mientras carga; golpe seco
  al soltar; clang metálico si tu escudo lo bloquea. Respeta el mute.
- **Ventana real**: la carga dura **3,6 s** y al llenarse suelta **92**
  (💥) o **130** (🩸, pagando 80 de su vida, solo para cerrar cuando vas
  tocado). Interrumpir: 💥 Crítico o 🩸 Berserker la paran de una; un
  golpe básico la **frena** (el medidor retrocede 0,7 s) y dos la paran,
  dejando al rival expuesto. Fallar la acelera.
- **Estados del rival** igual de claros: cargando (medidor), cubierto
  (guardia visible que se agrieta), expuesto tras fallar/interrumpir, y
  **su fila de cooldowns** (🛡❤️💥🩸 encendidos/apagados con puntitos,
  mismos cooldowns que tú): la IA usa las 4 — se cubre, se cura tocada
  (+60), carga 💥 y cierra con 🩸 — y se lee qué puede hacer.
- **PvP autoritativo**: el motor emite `RIVAL_CHARGING`
  `{chargeKind, startedAt, endsAt, durationMs}`; en PvP real el servidor
  enviará ese evento y el cliente solo pintará el medidor con
  `chargeProgress` 0–1. Determinista por semilla; solo Lab (combat13),
  PvP oficial intacto. Pendiente confirmación con la hermana.

### Ventana de activación de 3 segundos (orden del fundador 2026-12-11 08:19)

«Conecta el time de carga: si empiezo una habilidad solo tengo 3
segundos para activarla; si no la activo es miss y se activa el
cooldown.» («Omg esta lógica de combate está buenísima.»)

- **Primer toque** en la palabra en inglés con símbolo abre una ventana
  de **exactamente 3.000 ms** para completar la pareja. Visible sin
  leer: anuncio con cuenta atrás («🩸 ¡Berserker! Completa la pareja —
  3…2…1»), barra bajo el anuncio y barra sobre la tarjeta elegida que
  se vacían **verde → rojo** y pulsan en el último segundo; ticks
  sonoros suaves cada segundo, más agudos al final (respeta mute).
- **Timeout = MISS**: «⏱ ¡Se te escapó el 🩸 Berserker! Miss y a
  cooldown… ¡y el rival aprovecha!» — la habilidad entra en su cooldown
  normal, combo a cero y misma ventana de contraataque que al fallar
  (carga rival acelerada si cargaba). La tarjeta se deselecciona y el
  tablero sigue vivo sin bloquear. Con la ventana abierta no hay
  escapatoria deseleccionando la misma tarjeta.
- **Completar dentro** activa el efecto normal; en el último instante
  (<0,5 s) se celebra («⏱ ¡Por un pelo!») sin bonus de daño.
- **Solo habilidades**: las parejas básicas no tienen temporizador
  (golpe básico siempre tranquilo) y empezar por la traducción sigue
  siendo básico sin ventana.
- **Doble tensión**: el medidor de carga rival (arriba, junto a su
  vida) y la barra de ventana (bajo el anuncio + tarjeta) se leen a la
  vez sin taparse — si carga y empiezas el 🛡, tienes 3 s para
  completarlo antes de que suelte.
- **PvP autoritativo**: el motor emite `ABILITY_WINDOW`
  `{ability, startedAt, endsAt, durationMs: 3000}` y
  `ABILITY_TIMEOUT` al expirar; en PvP real el servidor validará el
  segundo toque contra `endsAt`. Determinista; solo Lab (combat14),
  PvP oficial intacto. Pendiente confirmación con la hermana.
