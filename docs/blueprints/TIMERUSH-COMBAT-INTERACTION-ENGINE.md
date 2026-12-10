# TIMERUSH COMBAT INTERACTION ENGINE — adaptado a PvP (fase 1 + fase 2 completa)

> Orden del fundador (2026-12-10): aplicar el prompt maestro de combate al
> PvP existente conservando lo que ya tenemos. Prioridad: múltiples
> objetivos simultáneos y cada acierto convertido inmediatamente en golpe.
> Estrella: el tablero continuo de parejas.

## Qué se implementó (fase 1)

Nueva modalidad de sala **`combat`** («🥊 Combate Time Rush», 75 s) junto a
`battle` (Duelo Relámpago) y `race` (Carrera), que quedan intactas, igual
que la invitación WhatsApp `?duel=TOKEN`, el invitado sin registro, los
personajes/vídeos alfa, el escenario, la práctica contra IA
(Tito/Vecina/KELO-BOT) y el modo individual. Sin tiendas, inventarios,
personajes nuevos, economía, botones de ataque/confirmar/continuar ni IA
de pago. Corpus real existente (`site/academy/time-rush/corpus.json`,
139 ítems: 77 palabras + 62 oraciones). El corpus de 721 palabras aún no
está en el repo y el actual no trae pasado/sinónimos/antónimos: esas
variaciones **no se inventan**; llegan cuando el corpus las sostenga.

### Motor unificado de impactos — `src/pvp/combat-engine.mjs`

Motor puro (sin DOM, sin red, sin Express). Lógica de combate separada de
la representación visual: recibe acciones y emite eventos; los personajes
existentes reaccionan a los eventos vía el director de `pvp-kelffren.mjs`
(`myCorrect`/`rivalCorrect`/`myWrong`/`rivalWrong`), sin acoplarse a cada
ejercicio.

Eventos: `COMBAT_HIT`, `COMBAT_MISS`, `COMBAT_CRITICAL` (cada 5 aciertos
seguidos, ×1.5), `COMBAT_COMBO` (combo ≥3), `COMBAT_FINISHER` (cerrar un
bloque, +40), `COMBAT_BLOCK` (el rival bloquea tu fallo),
`COMBAT_COUNTER` (cada fallo deja la guardia abierta: −15, anti-spam),
`COMBAT_KO`. Cada evento lleva
`{seq, type, mechanic, role, correct, damage, combo, impactType,
vocabularyId, responseTimeMs, at}`.

Combos (tabla del prompt): 1–2 ×1 · 3–4 ×1.15 · 5–7 ×1.30 · 8–10 ×1.50 ·
11+ ×1.75. Daño base experimental **60** sobre **1000 HP** (≈17 golpes
limpios para el KO en 75 s; ajustable en el Combat Lab). Las mecánicas
binarias (clasificar/¿coinciden?) pegan ×0.6 y el servidor limita el
ritmo a 1 acción/400 ms por jugador: adivinar o probar combinaciones
no es gratis ni instantáneo.

Copia idéntica en `site/academy/time-rush/combat-engine.mjs` para el
Combat Lab local (Pages solo sirve `site/`, Render solo ejecuta `src/`);
`tests/pvp-combat.test.mjs` exige paridad byte a byte.

### Mecánicas

1. **ContinuousMatchCombat** (estrella): tablero de 12 tarjetas (6 parejas
   vivas). Selección en cualquier orden; acierto = golpe inmediato y las
   dos tarjetas se renuevan **en su posición**; el resto no se mueve.
   Variaciones con datos reales: palabra EN↔ES y oración EN↔ES
   (alternan por bloque). Garantías: textos únicos en el tablero
   (inequívoco), cada pareja completa (siempre resoluble), renovación sin
   colisión con textos vivos, ítems ambiguos del corpus excluidos.
   Error: feedback breve, combo roto, tablero intacto.
2. **TargetEliminationCombat**: 12 tarjetas, destruir todos los de una
   categoría real del corpus (inglés / español / oraciones / palabras
   sueltas). Cada objetivo golpea; limpiar el tablero = remate.
3. **SwipeClassificationCombat**: tarjeta central, deslizar o tocar
   categoría (ESPAÑOL/ENGLISH o PALABRA/ORACIÓN). Siguiente inmediata.
4. **PairValidationCombat**: ¿coinciden? Sí/No (botones grandes o
   deslizamiento), ~50% válidas sin rachas de más de 3 iguales.

### Director mínimo determinista

`buildBlockSequence(seed)`: primer bloque siempre parejas; después rota
objetivos/clasificación/¿coinciden? barajados por semilla, sin repetir
mecánica dos veces seguidas, volviendo a parejas cada ciclo. Cambia al
cerrar un bloque (6 parejas / tablero limpio / 6 tarjetas / 6 decisiones)
sin pantallas intermedias y conservando vida, combo y estado. El director
adaptativo completo es fase 3.

### Adaptación PvP (justicia y autoridad)

- **Misma secuencia sembrada**: la batalla nace de una semilla de sala;
  cada jugador tiene su estado generado desde ella (mismos bloques, mismo
  tablero inicial, misma cola). Solo difieren velocidad y errores.
- **Servidor autoritativo** (`src/pvp/engine.mjs` + `http.mjs`, polling
  existente, sin dependencias nuevas ni Supabase Realtime): valida cada
  acción contra el tablero real de ese jugador y calcula daño/combo/
  vida/KO. El cliente nunca envía daño; `http.mjs` descarta cualquier
  campo extra. La vista pública jamás filtra respuestas
  (`pairId`/`isTarget`/`answer`/`valid`).
- **Idempotencia**: cada acción lleva `actionId` único; un reintento de
  red devuelve el resultado guardado sin doble impacto. Pulsaciones
  rápidas se encolan en orden en el cliente sin bloquear la siguiente
  selección ni esperar animaciones.
- **Golpe visible en el rival**: el estado incluye eventos con `seq`; el
  polling existente los entrega y el rival ve vida bajar, reacción del
  personaje y combo rival. Fin por **KO** o por tiempo (decide la vida
  restante; empate si igual). Revancha conserva la modalidad con semilla
  nueva.
- **Práctica contra IA**: el bot juega el combate por la misma vía
  autoritativa (`engine.combatBotAction`), con su precisión de perfil y
  mitad de tiempo de pensamiento (declarado en `bot.mjs`).
- **Lectura activa** conservada: al acertar se lee la pareja/frase
  correcta en voz alta.
- **Dominio por competencia**: `mastery[vocabId][mechanic] = {hits,
  misses}` viaja en el resumen de resultados; reconocer la traducción no
  marca la palabra como aprendida del todo.

### Despliegue Pages ↔ Render (crítico)

El cliente vive en GitHub Pages y el backend en Render (Manual Deploy del
fundador). Para no romper el PvP vivo si Pages publica antes:

- `GET /pvp-api/capabilities` anuncia `{modes, combat: 1, practice}`.
- El formulario pregunta capacidades al abrir: si el servidor es viejo
  (404 o sin `combat`), la tarjeta Combate se desactiva con aviso y se
  juega el Duelo Relámpago clásico. Nada se rompe.
- **El fundador debe hacer Manual Deploy en Render**
  (`kelo-software-inbox`) para activar el combate en producción.

### Combat Lab

`?combat-lab=1` en la página de Time Rush (no enlazado en la UI del
alumno): probar cada mecánica o la batalla completa con el motor local
idéntico, reinicio instantáneo, ajuste de daño base/tarjetas/vida,
sonido on/off, rival que ataca on/off, registro de eventos a la vista y
funcionamiento sin vídeos de personajes.

## Archivos

| Archivo | Responsabilidad |
|---|---|
| `src/pvp/combat-engine.mjs` | Motor puro de combate (servidor) |
| `site/academy/time-rush/combat-engine.mjs` | Copia idéntica para el Lab (paridad testeada) |
| `site/academy/time-rush/combat.mjs` | Tablero táctil + Combat Lab |
| `site/academy/time-rush/combat.css` | Estilos del tablero/Lab, sin scroll, reduced-motion |
| `src/pvp/engine.mjs` | Sala `combat`, acción autoritativa, KO/tiempo, revancha, capacidades |
| `src/pvp/http.mjs` | `GET /pvp-api/capabilities`, `POST /pvp-api/rooms/:id/combat-action` |
| `src/pvp/bot.mjs` | El rival programado juega el combate |
| `site/academy/time-rush/pvp.mjs` | Modalidad en formulario, tablero en batalla, HP real, eventos→personajes, Lab |
| `site/academy/time-rush/index.html` | `combat.css` + cache-bust `combat1` |
| `tests/pvp-combat.test.mjs` | Propiedad de solubilidad, autoridad, idempotencia, KO/tiempo/revancha, paridad |

## Pruebas

- Motor puro: solubilidad/inequívoco/renovación en posición como
  propiedad con 200 semillas; combos; error sin reinicio; acción inválida
  sin daño; doble envío sin duplicar; misma semilla = misma secuencia;
  las 4 mecánicas golpean y rotan; KO; corpus ambiguo excluido.
- Servidor: sala combat autoritativa (daño inventado por el cliente se
  ignora), rival ve eventos, idempotencia por red, tiempo decide por
  vida, revancha conserva combate, battle/race intactos, capacidades.
- DOM real con toques (Chromium, 390×844): pareja real golpea y renueva
  solo 2 posiciones, error sin reinicio, objetivo retirado,
  clasificación por toque, ¿coinciden?, sin desborde horizontal, Lab
  monta y cambia de mecánica. Capturas en el PR/informe.

## Qué NO se hizo (fase 2/3, documentado)

Intruso (`OddOneOutCombat`), dominó lingüístico, corrección quirúrgica,
construcción de oraciones, parejas auditivas, director adaptativo por
rendimiento, variaciones presente↔pasado/sinónimo/antónimo/foto (esperan
al corpus 721 con esos campos), equilibrio fino de daño tras prueba en
iPhone con dos teléfonos, y animaciones nuevas (se reutilizan las
existentes por eventos, como pidió el prompt).

## Valor / constitución / KPI

Gratuito, dentro de Academy (≥80% gratuito): es la modalidad de captación
orgánica del PvP (invitar por WhatsApp) con más objetivos simultáneos y
golpe por acierto, para subir retención y revanchas. Coste $0 (mismo
Render free + polling). KPI: revanchas por partida, partidas completadas
por KO vs tiempo, y veredicto del fundador en iPhone con dos teléfonos.
Sin cobros ni gasto activados.

---

## Fase 2 completa (2026-12-10, orden del fundador)

### Capa de contenido

Fuente única, sin duplicar a mano: `scripts/build-combat-content.mjs`
genera `combat-content.json` idéntico en `src/pvp/` (Render) y
`site/academy/time-rush/` (Combat Lab) desde:

- `site/kelo-audio/words-data.js` — **721 palabras** NGSL-Spoken con audio
  real 721/721 (`site/kelo-audio/`, 2.884 mp3). Significado corto = primer
  sentido; ~589 parejas limpias tras excluir ambiguos.
- `site/academy/time-rush/corpus.json` — 62 oraciones + 77 palabras de lección.
- `src/pvp/combat-curated.json` — capa curada **editable**: 131 verbos con
  pasado, 37 sinónimos, 48 antónimos, 10 categorías semánticas (103
  palabras, sin solapes), 24 expresiones, 30 cadenas, 36 correcciones,
  34 construcciones, 30 ortografías. Calidad sobre cantidad: todo
  inequívoco en tablero, validado por tests.

Para corregir un dato: edita la fuente y ejecuta
`node scripts/build-combat-content.mjs` (`--check` verifica paridad).

### Mecánicas nuevas (sobre el mismo motor de eventos)

5. **OddOneOutCombat** — 6 tarjetas, un intruso (categoría / tiempo verbal
   / ortografía), golpe crítico ×1.5 y explicación al resolverlo.
6. **LanguageChainCombat** — dominó solo con relaciones validadas
   (go→went→yesterday); distractores verbales para que ningún objeto
   alternativo encaje; cada conexión golpea, cadena completa remata.
7. **SentenceCorrectionCombat** — tocar el error = golpe 1; elegir la
   corrección = golpe 2 ×1.5; oración correcta + explicación en español.
8. **SentenceComboCombat** — cada palabra bien colocada golpea al
   instante (×0.6); completar la oración remata; acepta variantes `alt`.
9. **AudioMatchCombat** — audio real de kelo-audio (palabra o frase),
   tocar el significado entre 6 opciones; reescuchar gratis con 🔊, un
   solo audio a la vez en el cliente. La vista pública lleva un token
   opaco (la ruta del mp3 ES la palabra: en/kill.mp3 filtraría la
   respuesta); el servidor resuelve token→archivo en
   `GET /pvp-api/combat-audio/:token` solo para salas vivas.
10. **PowerClashCombat (Choque de Poderes)** — bloque especial único en el
    bloque 5: tablero de parejas con frente compartido en el servidor;
    cada acierto empuja el frente, el fallo lo retrocede, el primero en
    conectar 3 gana +120 de daño bonus (una sola vez). El Choque clásico
    del duelo (secuencia de preguntas) no se tocó.

La fase 1 se enriqueció con el contenido: parejas presente↔pasado,
sinónimo, antónimo y expresión; objetivos por categoría semántica y por
verbos en pasado; clasificación presente/pasado y verbo/sustantivo;
¿coinciden? de pasado y sinónimos. El director rota las **9 mecánicas**
por bloques cortos (parejas siempre abre, sin repetir seguidas, Choque
una vez), conservando vida/combo y registrando dominio
vocabulario×mecánica también en las nuevas. El bot de práctica las juega
todas por la misma vía autoritativa.

### Despliegue Pages ↔ Render (v2)

`GET /pvp-api/capabilities` anuncia `combat: 2`. Si Pages publica antes
que Render, el cliente detecta servidor v1 y **sigue jugando el combate
de fase 1** con aviso (sus tableros se pintan igual); sin capacidad,
cae al duelo clásico como antes. Para activar la fase 2 en producción:
Manual Deploy en Render (`kelo-software-inbox`, Deploy latest commit).

### Pruebas fase 2

- `tests/pvp-combat.test.mjs` 29/29: contenido/paridad, director 9+Choque,
  variaciones de parejas, intruso único+crítico+explicación (100
  semillas), dominó remata, corrección dos golpes, construcción golpe por
  palabra, audio con token opaco sin fuga, Choque sincronizado con bonus
  único, alcance con config real (Choque en 60/60 batallas simuladas al
  75%, ~5,9 mecánicas por batalla), misma semilla = mismos tableros,
  inválida sin daño, más toda la
  suite de fase 1 (solubilidad 200 semillas, servidor autoritativo,
  idempotencia, KO/tiempo/revancha).
- DOM real Chromium 390×844 con clics sobre el tablero real: 10/10
  mecánicas golpean, sin scroll extra; capturas por mecánica.

### Qué sigue (fase 3)

Director adaptativo por rendimiento, introducción guiada de palabras
nuevas antes de exigirlas, equilibrio fino tras partidas reales en
iPhone, y variaciones con foto cuando exista ese activo. Sin animaciones
nuevas: los personajes reaccionan por eventos, como pidió el prompt.

### Auditoría independiente y rebalanceo

El auditor dictó NO APTO con 3 bloqueantes, todos corregidos antes del
merge: (B1) con daño 60 el KO caía en el bloque 2 y el Choque/mecánicas
eran inalcanzables → daño base 30, bloques cortos, Choque en el bloque 3
y test de alcance con config real; (B2) la ruta del mp3 filtraba la
palabra → token opaco resuelto en servidor; (B3) el Choque era carrera
asíncrona → entrada sincronizada que arrastra a ambos al frente.
