# KELO Time Rush · MODO BERSERKER — el gran juego único

> Orden del fundador (2026-12-11): «quiero hacer un gran juego, no mil cosas
> sueltas» → «constrúyelo así: un solo juego por asaltos».
> Estado: jugable contra IA (práctica). La rotación PvP oficial NO cambia
> hasta la confirmación de su hermana (protocolo de emoción,
> `docs/KELO-RETENCION-PRIMERO.md`) y el servidor autoritativo.
> Entrada: tarjeta «🩸 MODO BERSERKER» en el selector PvP o `?berserker=1`.

## La pelea (90 s, 4 asaltos que rotan solos)

| Asalto | Mecánica | Tiempo | Qué entrena |
|---|---|---|---|
| 1 ♾️ | Parejas Infinitas (tablero Batalla Natural) | 30 s | vocabulario |
| 2 🧱 | Combo Constructor (2 frases, cambio libre) | 25 s | construir frases |
| 3 ⚡ | Translation Strike (ráfaga EN→ES) | 20 s | traducción rápida |
| Final 🩸 | Modo Berserker: parejas rápidas, daño ×2 ambos, pantalla ardiendo | 15 s | nervios y cierre |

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
