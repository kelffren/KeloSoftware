# KELO Time Rush · MODO BERSERKER — el gran juego único

> Orden del fundador (2026-12-11): «quiero hacer un gran juego, no mil cosas
> sueltas» → «constrúyelo así: un solo juego por asaltos».
> Estado: jugable contra IA (práctica). La rotación PvP oficial NO cambia
> hasta la confirmación de su hermana (protocolo de emoción,
> `docs/KELO-RETENCION-PRIMERO.md`) y el servidor autoritativo.
> Entrada: tarjeta «🩸 MODO BERSERKER» en el selector PvP o `?berserker=1`.

## La pelea (90 s, asaltos que rotan solos; tabla vigente al final)

| Asalto | Mecánica | Tiempo | Qué entrena |
|---|---|---|---|
| 1 ♾️ | Parejas Infinitas con habilidades | 25 s | vocabulario |
| 2 ❓ | Preguntando (ES→EN) | 20 s | recall |
| 3 👂 | Escuchando (frase EN) | 15 s | oído |
| 4 🧱 | Combo Constructor | 20 s | construir frases |
| Final 🩸 | Ambos ×2, parejas rápidas | 10 s | nervios y cierre |

Vida, habilidades y cooldowns **se arrastran de asalto en asalto**: no son
minijuegos, es la misma pelea cambiando de arma. Banner de asalto
espectacular de 1 s sin botón de continuar ni pantalla muerta. K.O. en
cualquier asalto termina; empate exacto al final = muerte súbita
(primera respuesta correcta gana; si no respondes en 6 s, gana el rival).

## El sistema único (anti «mil cosas sueltas»)

- **4 habilidades, nada más**: 🛡 Escudo (invulnerable al siguiente ataque
  completo), ❤️ Curar +60, 💥 Crítico, 🩸 Berserker (−80 de tu vida por el
  golpe más fuerte, atraviesa guardia). Fuera Jefe Final, Comodín, Doble o
  Nada y marcadores duplicados en este modo. Sin energía oculta.
- **La primera palabra elige, la segunda activa** (idea del fundador):
  símbolo solo en el inglés/frase/palabra; la traducción va neutra, sin
  pista de pareja. En Combo, empezar la frase con símbolo abre la ventana;
  en Translation, cada 4ª palabra lleva símbolo y la ventana corre desde
  que aparece.
- **Ventana de activación de 3 s exactos**: no completar = miss + cooldown
  y el rival aprovecha. Las básicas no tienen temporizador.
- **Cooldowns en combinaciones** (fundador): 🩸3 · 💥3 · 🛡3 · ❤️2. Al
  empezar están las 4; golpe básico siempre disponible. Filas de
  cooldowns de ambos, encendido/apagado con puntitos, sin leer números.
- **El rival se lee**: medidor de carga amarillo→rojo con tono ascendente,
  estados ¡CARGANDO!/CUBIERTO/EXPUESTO, su fila de cooldowns. La IA usa
  las 4: se cubre, se cura, carga 💥 y cierra con 🩸 si vas tocado.
- Pantalla limpia: dos luchadores, una vida por jugador, carga rival,
  cooldowns, reloj del asalto y tablero. Todo toque suena en inglés
  (clip kelo-audio o TTS en el mismo gesto). Error enseña sin bloquear.
  Sin scroll en 390×844.
- Duelo Relámpago/Carrera quedan como entrenamiento; Combat Lab como
  gimnasio. Nada se borró.

## Balance (simulación con el motor real, IA incluida)

Jugador simulado por asalto (ritmo/acierto típicos, habilidades con la
frecuencia que el tablero permite), 400 peleas por perfil:

| Perfil | Gana | Llega al asalto final | K.O. |
|---|---|---|---|
| Típico (skill 0,8) | 44 % | 96,5 % | 26,8 % |
| Bueno (skill 1,0) | 83 % | 97,5 % | 61,8 % |
| Experto (skill 1,2) | 95,5 % | 95 % | 93,8 % |

Daño medio por asalto (típico): tú 257/130/74/255 · rival 186/263/192/136
— comparable por asalto, con el final ×2 como pico de cierre. Solo básicos
gana mucho menos que usar habilidades; spamear Berserker no domina
(sacrificio real). Escala de daño del modo: jugador ×0,5 (×1,0 en el
final), rival ×1,9 (×3,8 en el final), sobre el motor de Batalla Natural.

## Arquitectura

- `site/academy/time-rush/berserker-engine.mjs` — motor puro y
  determinista (semilla): asaltos por reloj, cooldowns, muerte súbita,
  simulación de balance. Reutiliza `strategy-engine.mjs` (habilidades,
  carga rival, ventana 3 s) con `damageMult`/`rivalDamageMult`.
- `site/academy/time-rush/berserker.mjs` + `berserker.css` — UI.
  `?berserker=1&speed=N` acelera el reloj de asaltos (solo pruebas).
- Entrada en `pvp.mjs` (tarjeta en el selector + enlace directo).
- Tests: `tests/pvp-berserker.test.mjs` (rotación 90 s, arrastre de
  vida/cooldowns, muerte súbita, K.O., balance).

## Plan PvP autoritativo (lo que falta para PvP real)

1. Servidor (Render, `src/pvp/`): sala `berserker`, misma semilla y mismo
   reloj de asaltos para ambos; eventos `ROUND_START {round, startedAt,
   endsAt}`, `ABILITY_WINDOW {ability, startedAt, endsAt: +3000}`,
   `RIVAL_CHARGING {chargeKind, startedAt, endsAt}`, cooldowns validados
   en combinaciones. El cliente solo pinta y envía toques con timestamp.
2. Orden de eventos en servidor: escudo activo antes del impacto =
   bloqueado; segundo toque contra `endsAt` de la ventana; muerte súbita
   por primer acierto con timestamp de servidor.
3. Invitación WhatsApp sin registro (mismo flujo que Duelo) y práctica
   contra IA ya jugable como hoy.
4. Solo tras confirmación de emoción (fundador → hermana) y PvP verificado
   con dos teléfonos se plantea sustituir la rotación oficial.

## Botón MODO BERSERKER + fusión con el duelo (2026-12-11 08:56/09:02 ET)

Corrección del fundador: «donde decía Doble o Nada tiene que decir Modo
Berserker… atacas el doble de fuerte pero recibes el doble de daño
también, seis segundos» y «yo lo que quiero es mezclar este modo con el
modo berserker» (pantalla del duelo contra La Vecina).

- **Fusión, un solo juego**: la práctica del Duelo contra la IA abre esta
  fusión dentro de la pantalla del duelo (ring con personajes que
  reaccionan, nombres, vida compartida, reloj, reacciones 😤🔥👏😅,
  medidor de carga rival junto a su vida). Los asaltos rotan donde iban
  las opciones; el ring se compacta en el asalto de parejas, no se
  elimina. `?berserker=1` abre la misma fusión. Carrera/Combate y el PvP
  oficial quedan intactos.
- **Botón 🩸 MODO BERSERKER** donde iba Doble o Nada: estado de **6 s
  exactos**, daño propio ×2 y daño recibido ×2 (ambos activos = ×4 antes
  del techo). **Cooldown 20 s** tras expirar (ciclo 26 s), visible con
  relleno y cuenta atrás en el botón; no reactivable mientras activo.
  Pantalla ardiendo + anuncio «🩸 ¡MODO BERSERKER! Pegas ×2, recibes ×2
  — 6…»; al apagar, anuncio breve con el cooldown.
- **La IA también lo activa** (chequeo cada 4 s si va ganando claro o
  perdiendo por >120), anunciado y audible, misma regla ×2/×2 y 6 s.
- **Interacciones**: 🛡 escudo invulnerable bloquea entero también dentro
  del estado. La habilidad 🩸 de pareja (−80 vida) sigue existiendo y
  **sí se multiplica** dentro del estado, con **techo absoluto de 260**
  por golpe para evitar números absurdos. El asalto final se renombra
  **ASALTO FINAL · AMBOS ×2** (×2 forzado para los dos) y el botón se
  desactiva ahí: no se apila ×4 sobre el ×2 forzado.
- **Práctica servidor** (salas `practice` de Carrera/Combate): el botón
  Doble o Nada pasa a 🩸 MODO BERSERKER con la misma regla en puntos
  (acierto ×2, rival ×2 contra ti, 6 s, cooldown 20 s, bot también lo
  activa si pierde por >150). El PvP oficial conserva Doble o Nada.
  Requiere Manual Deploy en Render para estar vivo en servidor.
- **PvP autoritativo**: evento `BERSERKER_STATE {who, startedAt, endsAt:
  startedAt+6000}` y `BERSERKER_STATE_END`; el servidor valida activo/
  cooldown con su reloj y aplica ×2/×2 con techo 260 al calcular daño.

## Viewport pantalla completa + rotación de ejercicios (2026-12-11 09:44 ET)

Orden del fundador: «reacomódalo para que se acomode al viewport… pantalla
completa, sin scroll para jugar, sin verse pegado» + «los ejercicios que
habían anteriores también: un rato pelea con habilidades, luego cambia a
preguntando, luego escuchando, etcétera». QA visual con agente que simula
teléfono (Chromium headless), saca captura de cada asalto y las mira.

### Nueva rotación (90 s, 5 asaltos)

| Asalto | Mecánica | Tiempo | Habilidad |
|---|---|---|---|
| 1 ♾️ | Parejas Infinitas con habilidades | 25 s | símbolo en el inglés |
| 2 ❓ | Preguntando (español → inglés, clásico del duelo) | 20 s | cada 4ª, símbolo en la pregunta |
| 3 👂 | Escuchando (frase en inglés, eliges lo que oíste, botón repetir) | 15 s | cada 3ª, símbolo en el botón de escucha |
| 4 🧱 | Combo Constructor | 20 s | símbolo en la frase |
| Final 🩸 | Ambos ×2, parejas rápidas | 10 s | botón desactivado |

Vida/habilidades/cooldowns/botón 🩸/carga rival se arrastran y están
presentes en los 5. Ventana de activación de 3 s en todos: en
Preguntando corre desde que aparece la pregunta con símbolo; en
Escuchando abre cuando el audio termina de sonar (estimado por palabras,
máx. 1,5 s) para que escuchar no sea perder la habilidad; repetir la
frase no extiende la ventana. Balance recalibrado con la nueva rotación
(`rivalDamageMult` 1,9 → 1,45): típico gana 36 % y llega al final 95 %;
bueno 80 %/91 %; experto 97 % (400 peleas/perfil, motor real).

### Layout pantalla completa

- La pantalla berserker entra en el marco `.in-battle` (columna flex de
  100dvh con safe-area; topbar/ayuda/pie ocultos): antes no entraba y la
  topbar comía ~120 px con scroll en los tres tamaños.
- Ojo, causa raíz encontrada por capturas: en la batalla clásica la arena
  es elástica (`flex:1`, «VIEWPORT LIMPIO» en pvp.css) y los luchadores
  crecían a ~340 px comiéndose el tablero. En la fusión el elástico es el
  **tablero** (grid con filas `minmax(0,1fr)`: las tarjetas crecen con el
  alto disponible) y el ring tiene presupuesto fijo
  (`clamp(82px,13.5dvh,122px)` de luchador, franja para burbujas).
- Todo visible y tocable: insignia, ring, nombres+reloj, vida, carga
  rival, cooldowns de ambos, banner/ventana, tablero, botón 🩸,
  explicación, reacciones (44 px) y Salir. En pantallas bajas
  (≤760 px de alto) ceden insignia, ring y textos; el tablero y los
  objetivos no.
- Verificado con DOM real + capturas revisadas visualmente en
  **390×844** (5 asaltos + resultado + revancha), **375×667** y
  **360×740** (parejas y combo, los más cargados): `scrollHeight` del
  overlay = alto del viewport, ningún elemento fuera, sin errores JS.

## ✍️ Escríbelo + ⚔️ Elige tu golpe (2026-12-11 10:58 y 11:06 ET)

Veredicto del fundador sobre el layout/rotación: «perfecto, así va
perfecto». Dos mecánicas nuevas suyas, integradas en la misma pelea.
**Rotación vigente (90 s, 6 asaltos)**: ♾️ Parejas 20 s → ❓ Preguntando
15 s → 👂 Escuchando 15 s → ✍️ Escríbelo 15 s → ⚔️ Elige tu golpe 15 s →
🩸 Final ambos ×2 10 s. Entrada directa a un asalto para practicar:
`?berserker=1&round=writing|strike`.

### ✍️ Escríbelo (habilidad LIBRE)
- 4 palabras en español en tarjetas grandes. Al presionar una suena su
  inglés (clip kelo-audio o TTS en el mismo gesto) y pasas a escribir.
- Eliges **cualquiera de las 4 habilidades 🛡❤️💥🩸 aunque esté en
  cooldown** o ya la hayas usado: esa libertad es la recompensa del
  asalto (marcada 🎁 si estaba en cooldown). Al acertar se activa con
  su efecto normal (🩸 paga su sacrificio) y entra en su cooldown
  normal para el resto de la pelea.
- Escribes el inglés manualmente con **teclado propio compacto** dentro
  del layout 100dvh. Decisión documentada: el teclado nativo de iOS
  tapa ~40 % de la pantalla y empuja la pelea (scroll/viewport roto);
  el propio vive en el tablero elástico, todo visible sin scroll en
  390×844 y 375×667 (mientras escribes el ring se compacta y ceden
  banner/cooldown rival vía `:has()`; teclas 44 px, 37 px en pantallas
  bajas). **10 s por palabra** con barra visible; 🔊 repetir el sonido
  no penaliza, el reloj sigue.
- Escritura justa: mayúsculas/minúsculas y espacios sobrantes valen;
  variantes US/UK (colour, centre…) aciertan; si el español tiene
  varias traducciones válidas (casa = house/home) **todas** aciertan.
  Pool: palabras de una sola grafía alfabética de 3–9 letras del corpus.
- Fallo o timeout: miss, el rival aprovecha y se enseña la escritura
  correcta sin bloquear (1,7 s y salen 4 palabras nuevas).
- La IA también escribe: elige habilidad con criterio (se cura tocada,
  se cubre si vas invulnerable, cierra con 🩸, si no 💥), acierta ~72 %,
  visible y anunciado. Evento PvP: `WRITE_ATTEMPT {word, ability, text,
  correct}` — en PvP real el servidor valida escritura y tiempo.

### ⚔️ Elige tu golpe (sustituye a 🧱 Combo Constructor)
Mismo verbo construir frase, con elección estratégica: no hay dos
asaltos de construir. 4 tarjetas con frase en español, efecto y
dificultad; **la dificultad de la frase es el precio de la habilidad**.
Mapeo a nuestro sistema, sin habilidades nuevas (escala 1000 HP; las
cifras 15/30/+20 de la captura eran sobre 100, ilustrativas):

| Tarjeta | Habilidad | Frase | Efecto |
|---|---|---|---|
| ⚔️ Ataque rápido | golpe rápido (`fast`) | fácil, 3 palabras | golpe base 72 |
| 🔥 Ataque pesado | 🩸 Berserker | media, 4 palabras | golpe brutal base 56, pagas −80 vida |
| 🛡 Escudo | 🛡 invulnerable | fácil, 3 palabras | bloquea el próximo golpe entero |
| ❤️ Curación | ❤️ Curar | media, 4 palabras | +60 HP |

- Patrón que se aprende jugando, sin gramática aburrida: el adjetivo va
  ANTES del sustantivo («the red car», no «the car red»); media añade
  doble adjetivo («the big red house»). Banco de palabras con 2
  distractores; cada palabra tocada suena en inglés y la frase completa
  suena entera al completarla. **9 s por frase** con barra.
- **Cooldown manda aquí** (contraste deliberado con ✍️): tarjeta en
  cooldown apagada con puntitos y no elegible. Tras activar, cooldown
  normal y 4 tarjetas nuevas. Ataque rápido siempre disponible.
- Error de orden: sacudida + enseñanza del patrón sin bloquear ni
  botón Continuar; el reloj sigue. Timeout: miss + frase correcta.
- La IA elige tarjeta con criterio (curación tocada, escudo si estás
  en Modo Berserker, pesado para cerrar, si no rápido), respeta su
  cooldown y construye visible (~75 % acierto). Evento PvP:
  `STRIKE_ATTEMPT {ability, phrase, correct}` + `RIVAL_STRIKE`.
- Balance con la rotación de 6 asaltos (motor real, 400/perfil):
  típico gana 51,5 % y llega al final 91,8 %; solo básicos 1,5 %.

## ⚡ Combate lógico (fundador 2026-12-11 22:05 ET, combat19)

«Cada respuesta correcta tenga estrategia: si haces algo dejas de hacer
lo otro. Cada acierto se sienta como un puñetazo. Aprender es aburrido;
tras 12 horas de trabajo nadie quiere estudiar: ahí entran las peleas.»

La lógica en 5 líneas para un jugador cansado:
1. En cada acierto eliges: 👊 COBRAR (golpe completo) o ⚡ CARGAR
   (jab flojo ×0,65, pero +1 Impulso, máx 5).
2. Cobrar gasta todo tu Impulso en daño (+10 base por punto; con los
   5, remate +20 extra). Guardar es arriesgar: si fallas, lo pierdes todo.
3. Cuando el rival queda expuesto, le rompes la guardia o su carga está
   a punto de salir, se abre ⚡ ¡AHORA! (2,5 s): acertar ahí es
   contraataque ×1,4 y +1 Impulso. Tardar o fallar la cierra.
4. Triángulo de contras: golpe rápido interrumpe la carga (💥/🩸 de
   una); 💥 pesado atraviesa la guardia pero te expone (el rival ataca
   antes); 🛡 anula el golpe entero, pega poco y construye Impulso;
   ❤️ curar mientras el rival carga regala tempo (su golpe viene
   antes); 🩸 berserker lo apuesta todo (Impulso a cero + tu vida).
5. La postura se cambia en flujo con dos botones siempre visibles;
   la capa vive en los 6 asaltos y el Impulso se arrastra entre ellos.

Matemática: `LOGIC` en berserker-engine.mjs (impulsoMax 5,
chargeDamageMult 0,65, cashBonusPerPip 10, fullCashExtra 20,
ahoraMs 2500, ahoraMult 1,4). Eventos para PvP autoritativo:
`AHORA_WINDOW {reason, startedAt, endsAt}`, postura e Impulso en cada
hit (`stance, ahora, impulsoSpent/Gained, counter`); el servidor
validará postura, ventana y orden contra su reloj.

Balance (motor real, 400 peleas/política, skill 1): equilibrada 52,8%
de victorias y 76% llega al asalto final; gastar siempre 53,3%;
reactiva (cobra solo en ¡AHORA!/lleno) 47,8%; guardar hasta llenar
36%; spam berserker 37,8%; solo básicos 2,5%. Ninguna política pura
domina: la decisión correcta depende de vida, cooldowns y carga rival.
Rival recalibrado rivalDamageMult 1,45 → 1,62 por la capa nueva.

Game feel: cada acierto es puñetazo — zoom punch del tablero por tier
de daño, ráfaga de partículas, sacudida del ring y daño flotante en la
fusión, sonido real CC0 (jab pop / impacto grave / látigo en el
contraataque, en `site/academy/time-rush/sfx/`), vibración por tier.

## Dos modos claros (fundador 2026-12-11 22:38 ET, combat20)

«Al parecer las 5 cosas hacen lo mismo. Deberíamos dejar Time Rush
parejas infinitas con las habilidades y el Modo Berserk es modo por
round con habilidades.» Selector principal con DOS tarjetas y nada más:

1. **♾️ Time Rush · 60 s** (`?parejas=1`) — Parejas Infinitas con
   habilidades: una sola mecánica pura, mismo motor (4 habilidades,
   ventana 3 s, cooldowns, combate lógico 👊/⚡, ventana ¡AHORA!,
   carga rival, botón 🩸 6 s ×2/×2, ring, pantalla completa).
   Termina por K.O. o a los 60 s (empate exacto = muerte súbita).
2. **🩸 Modo Berserker · 90 s** (`?berserker=1`) — por rounds con
   habilidades: ♾️20 → ❓15 → 👂15 → ✍️15 → ⚔️15 → 🩸10.

Duelo Relámpago, Carrera, Combate y Coliseo salen del selector
principal y viven discretos en «Modos clásicos» (`<details>` cerrado);
su código e invitaciones `?duel=TOKEN` siguen intactos.
