# TIMERUSH COMBAT INTERACTION ENGINE — adaptado a PvP (fase 1)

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
