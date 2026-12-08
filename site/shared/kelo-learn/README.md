# @kelo/learn · KELO Interactive Learning Engine

Motor reutilizable de lecciones interactivas para KELO Academy: **registro de tipos de ejercicio**, **esquema JSON de lección**, **runner** (corrección inmediata, vidas, XP y dominio) y **reproductor móvil** (390×844, respeta «reducir movimiento»). Sin dependencias, sin servidor, $0.

- Código: `packages/kelo-learn/src/` (fuente de verdad) → copiado a `site/shared/kelo-learn/` con `node scripts/sync-kelo-shared.mjs`.
- Página: `site/academy/learn/` (lista de lecciones + reproductor). Lecciones: `site/academy/learn/lessons/*.json`.
- Pruebas: `node --test tests/kelo-learn.test.mjs` y `python3 tests/learn-browser.py` (con `python3 -m http.server 8872 -d site`).

## Probarlo en 30 segundos

```bash
node scripts/sync-kelo-shared.mjs
python3 -m http.server 8872 -d site
# abre http://localhost:8872/academy/learn/#taller-mecanico
```

En Node (sin navegador):

```js
import { createRunner } from './packages/kelo-learn/src/index.js';
import lesson from './site/academy/learn/lessons/taller-mecanico.json' with { type: 'json' };
const run = createRunner(lesson);
console.log(run.submit(1));   // { correct: true, xpGained: 10, hearts: 5, explain: '«Won’t start» = …' }
run.next();
console.log(run.state());     // { step: 2, total: 10, hearts: 5, xp: 10, … }
```

## Catálogo de ejercicios (29 motores: 10 esenciales + 4 simuladores + 9 de la fase 5 + 6 de habla y retención)

| # orden | `type` | Nombre | Familia | Campos obligatorios | Respuesta |
|---|---|---|---|---|---|
| 1 | `choice` | Selección múltiple | comprensión | `prompt`, `options[2–5]`, `answer` (índice) · opc. `say`, `speak` | índice |
| 2 | `true-false` | Verdadero o falso con justificación | comprensión | `statement`, `answer` (bool), `reasons[]`, `reason` | `{value, reason}` |
| 3 | `fill-blanks` | Completar espacios | comprensión | `text` con `___`, `blanks[[válidas…]]` · opc. `bank` (si falta, se escribe) | `string[]` |
| 4 | `reconstruct` | Reconstruir la oración | comprensión | `prompt`, `answer` · opc. `extra`, `alternatives`, `speak` | `string[]` palabras |
| 5 | `order` | Ordenar pasos | comprensión | `prompt`, `items[3–8]` **en el orden correcto** | índices originales |
| 6 | `match` | Emparejar | comprensión | `prompt`, `pairs[[izq, der]]` (3–6) | `answer[i] = j` |
| 7 | `flashcard` | Tarjeta de memoria | comprensión | `front`, `back` · opc. `say` | `'good'` / `'again'` (no resta vidas) |
| 31 | `listen-select` | Escuchar y seleccionar | auditivo | `say`, `options`, `answer` | índice |
| 32 | `dictation` | Dictado | auditivo | `say` · opc. `answer` | texto (tolera tildes y 1 error / 12 letras) |
| 26 | `decision` | Decisión con consecuencias | simulación | `situation`, `choices[{text, quality: best\|ok\|bad, consequence}]` (una `best`) | índice |
| 21 | `chat-sim` | Chat de WhatsApp | simulación | `contact`, `turns[{them, replies[{text, quality, reply, effects?}]}]` · opc. `context`, `meters` | índice por turno |
| 22 | `call-sim` | Llamada telefónica | simulación | `contact`, `turns[{say, task, model, accept[[palabras]]}]` | texto por turno (voz con Web Speech o escrito) |
| 24 | `service-sim` | Atención al cliente | simulación | como `chat-sim` + `meters` (p. ej. satisfacción, meta ≥ 70) · opc. `outcome{win,lose}` | índice por turno |
| 23 | `negotiation-sim` | Negociación | simulación | como `service-sim`, normalmente 2 indicadores (precio `better: down` + relación `up`) | índice por turno |

| 9 | `error-spot` | Encuentra el error | comprensión | `text`, `errors[1–2]` (índices de palabra, 0 = primera), `fix` | índices tocados |
| 10 | `explain` | Explica con tus palabras | comprensión | `prompt`, `concepts[[palabras]]` (cada grupo = una idea), `min`, `model` | texto (aprueba con `min` ideas y ≥ 4 palabras; rúbrica, no IA) |
| 11 | `drag-drop` | Arrastrar y soltar | visual | `prompt`, `targets[{label, answer}]` (2–6), `chips[]` (incluye las respuestas; sobrantes = distractores) | pieza por hueco (arrastre o toque) |
| 12 | `classify` | Clasificar | visual | `prompt`, `categories[2–4]`, `items[{text, category}]` (3–10) | categoría por elemento |
| 13 | `hotspot` | Zonas de una imagen | visual | `prompt`, `image` (ruta desde `learn/`, p. ej. `media/car-parts.webp`), `alt`, `zones[{id,label,x,y,w,h}]` en %, `answer` (id) | id de zona |
| 34 | `shadowing` | Repite después de mí | auditivo | `say` · opc. `tip` | voz (Web Speech, ≥ 70 % de parecido) o autoevaluación; no resta vidas |
| 35 | `minimal-pairs` | Pares mínimos | auditivo | `rounds[{a, b, play: "a"\|"b"}]` (2–8) · opc. `tip` | `a`/`b` por ronda |
| 38 | `speed-listening` | Escucha rápida | auditivo | `say`, `rate` (1–1,6), `options`, `answer` | índice |
| 30 | `mission` | Misión con objetivos | simulación | `briefing`, `contact`, `turns[{objective, them, replies[…]}]` · opc. `outcome` | índice por turno (gana si todos los objetivos) |

| 39 | `timed-answer` | Contrarreloj | dominio | `prompt`, `seconds` (3–10), `options[2–4]`, `answer` · opc. `say` | índice (`-1` = tiempo agotado, cuenta como fallo) |
| 14 | `translate` | Traduce la frase | comprensión | `source` (español), `answer` (inglés, 2–10 palabras) · opc. `alternatives`, `extra` | fichas en orden |
| 27 | `build-dialogue` | Construye el diálogo | simulación | `prompt`, `lines[{who, text}]` (3–6, en orden) | orden de líneas; cada una suena al colocarla |
| 33 | `listen-answer` | Escucha y responde | auditivo | `say`, `options[2–4]`, `answer` · opc. `speak` | índice (qué contestarías, no qué significa) |
| 15 | `picture-word` | Imagen y palabra | visual | `word`, `pictures[{label, emoji \| image}]` (2–4), `answer` | índice |
| 16 | `sentence-transform` | Transforma la frase | dominio | `base`, `instruction`, `answer` · opc. `alternatives`, `extra` | fichas en orden |

Lote visual y de recuerdo (`ENGINES_4`; el número es el de la orden de 50 tipos):

| 8 | `recall` | Recuerda sin pistas | comprensión | `prompt`, `answers[]` · opc. `say` | texto (tolera tildes, puntuación y 1 error / 8 letras) |
| 14 | `spot-difference` | Encuentra las diferencias | visual | `prompt`, `left[]`, `right[]` (4–12, mismo largo, 1–3 diferencias) | índices tocados (toque único) |
| 15 | `label-diagram` | Etiqueta el diagrama | visual | `prompt`, `image`, `alt`, `zones[{id,label,x,y,w,h}]` (2–5) · opc. `extra` | `{zona: etiqueta}` |
| 16 | `slider` | Ajusta el valor | visual | `prompt`, `min`, `max`, `step`, `answer` · opc. `tolerance`, `unit`, `start`, `decimals`, `say` | número |
| 18 | `concept-map` | Completa el mapa | visual | `prompt`, `center`, `branches[{label, answer}]` (2–5), `chips[]` | pieza por rama |
| 19 | `chart-read` | Lee el gráfico | visual | `prompt`, `data[{label, value}]` (2–6), `options[2–4]`, `answer` · opc. `unit`, `decimals` | índice (toque único) |
| 20 | `word-puzzle` | Rompecabezas de letras | comprensión | `clue` (español), `answer` (3–10 letras) | letras en orden (se envía sola al poner la última; tocar una letra puesta la quita) |

Lote de práctica y voz (`ENGINES_5`). Los de etapas (`problem-solve`, `process-cards`, `intonation`) usan `_stages.js`: una decisión por toque y en ritmo rápido se envían solos al terminar.

| 17 | `process-cards` | Organiza el proceso | visual | `prompt`, `steps[3–6]` en orden · opc. `extra[0–2]` | tarjeta elegida por paso (índice entre las que quedan) |
| 25 | `problem-solve` | Resuelve el problema | simulación | `situation`, `stages[{prompt, options[2–4], answer}]` (2–4) | índice por etapa |
| 27 | `interview-sim` | Entrevista de trabajo | simulación | `role` + como `service-sim` (`meters` obligatorio) | índice por turno |
| 28 | `budget-sim` | Administra tu dinero | simulación | `prompt`, `budget`, `items[{label, price, need?}]` (3–8) · opc. `unit` | índices comprados (aprueba si cubre los `need` sin pasarse) |
| 29 | `lab-sim` | Laboratorio de frases | simulación | `goal`, `slots[{label, options[2–4]}]` (2–4), `answer[]` | índice por pieza; la frase se ve al momento |
| 33 | `pronounce` | Pronúnciala | auditivo | `say`, `options[2–3]` (cómo suena), `answer` · opc. `tip` | micrófono (≥ 75 % de parecido) o índice |
| 37 | `voice-answer` | Responde con tu voz | auditivo | `say`, `task`, `accept[[palabras]]`, `model` | texto hablado o escrito (palabras clave o ≥ 75 % al modelo) |
| 39 | `intonation` | Entonación | auditivo | `items[{text, tone: up\|down}]` (2–5) · opc. `tip` | `0` sube / `1` baja por frase |
| 40 | `free-chat` | Conversación libre | auditivo | `contact`, `turns[{them, accept, model}]` (2–4), `min` | texto por turno (rúbrica de palabras clave, sin IA) |

Lote de dominio avanzado (`ENGINES_6`). Con él están en vivo los 50 tipos de la orden (54 registrados: los 4 extra son `translate`, `listen-answer`, `picture-word` y `sentence-transform`).

| 41 | `fact-check` | Detecta lo falso | avanzado | `source` (ticket, horario…), `claims[{text, ok}]` (2–5, al menos una falsa) | `0` correcto / `1` falso por afirmación |
| 42 | `incomplete-case` | Caso incompleto | avanzado | `case`, `ask{prompt, options, answer}`, `info`, `decide{prompt, options, answer}` | `[pregunta, decisión]` |
| 43 | `defend` | Defiende tu decisión | avanzado | `situation`, `choices[2–3]`, `answer`, `reasons[2–4]`, `reason` | `[decisión, argumento]` |
| 44 | `teach-bot` | Enséñale a Robo | avanzado | `topic`, `lines[{says, ok, fix?{options, answer}}]` (2–4) · opc. `bot` | juicio por línea + corrección si está mal |
| 46 | `transfer` | Úsalo en otro sitio | avanzado | `learned{text, es?}`, `situation`, `answer` (nueva) · opc. `extra`, `alternatives` | fichas en orden |
| 47 | `cumulative` | Desafío acumulativo | avanzado | `items[{from?, prompt, options, answer, say?}]` (3–6) · opc. `pass` (0,8) | índice por pregunta |
| 48 | `adaptive-exam` | Examen adaptativo | avanzado | `pool[{level 1–3, prompt, options, answer}]` (≥ 4, todos los niveles), `length` (3–6) · opc. `start` (2), `target` (3), `pass` (0,6) | índice por pregunta; acertar sube de nivel, fallar baja |
| 49 | `mastery-mission` | Misión de dominio | avanzado | como `mission` + `skills[≥2]` + `meters` (≥ 4 turnos) | índice por turno |
| 50 | `pro-sim` | Simulación profesional | avanzado | `role` + como `service-sim` con ≥ 2 `meters` y `phase` en cada turno | índice por turno |

Puente con Cinematic English (`ENGINES_7`, tipo 51: no está en la lista de 50 de la orden):

| 51 | `cinematic-scene` | Escena de la serie | simulación | `prompt`, `options[2–4]`, `answer` · opc. `place`, `narration` (o `dialogue{who, en, es}`), `seconds` (3–10, cuenta atrás), `meanings[]` y `consequences[]` (una por opción), `phrase{en, es}`, `speak` | índice (`-1` = tiempo agotado); el error enseña la consecuencia de la historia |

`python3 scripts/build-kelo-cinematic-lessons.py` convierte cada `site/academy/cinematic-english/episodio-NN.json` en la lección `en-cine-epNN` (una escena = un paso; no se inventa texto). `--check` falla si no coinciden. Después `node scripts/visual/collect-speech.mjs` y `python3 scripts/visual/generate-speech.py`.

**XP único**: `learningStats()` de `site/academy/engine.mjs` suma Academy (10 por lección + episodios) y Entrenamiento (`learnXp`: mejor resultado de cada lección + repasos). El estado guardado no cambia de forma: solo se suma al mostrarlo, así que nada se pierde ni se duplica. El Entrenamiento y «Mi aprendizaje» muestran el mismo número.

Todos aceptan `id`, `type`, `explain` (obligatoria: se muestra al corregir), y opcionales `scene` (etiqueta, p. ej. `"SIMULACIÓN"`), `title`, `headline`, `hint` (pista que el runner registra), `lang`.

## Reglas del runner (lo que ve el estudiante)

- **Corrección inmediata** con explicación, respuesta esperada y, en `decision`, la consecuencia de lo que eligió.
- **Vidas**: cada error en un ejercicio calificado resta 1 (5 por defecto, `hearts`). Con 0 vidas la lección termina y se informa sin maquillar.
- **Repaso dentro de la lección**: el ejercicio fallado vuelve **una vez** al final.
- **XP real**: 10 al primer intento, 5 al reintento. El total guardado es el **mejor** intento de cada lección (repetir no infla puntos).
- **Dominio** = aciertos al primer intento / ejercicios calificados. «Dominada» si ≥ `passMastery` (0,8) y quedan vidas.
- **Progreso**: `site/academy/learn/progress.mjs` lo guarda en el mismo almacén invitado de Academy (`kelo-academy-guest-v1`, campo `learn`) con repaso espaciado 1-2-4-8…30 días.

## Ritmo rápido (`"pace": "rapid"`, regla t64u: una decisión cada ~3 s)

- Cada paso es un micro-paso que termina en **una** acción. Los motores de un toque (`instant: true`: choice, true-false, listen-select, decision, error-spot, hotspot, minimal-pairs, speed-listening) se corrigen al tocar, sin botón Comprobar.
- Acierto → aviso compacto «¡Correcto! +10 XP» y paso siguiente a los **450 ms** (`RAPID_MS` en `ui.js`; tocar el aviso lo salta).
- Fallo → hoja completa con la explicación y «Continuar» (ahí es donde se aprende).
- Prueba: `tests/learn-engines-browser.py` mide aviso → paso siguiente (< 0,75 s con margen del navegador).

## KELO English: capítulos jugables

`python3 scripts/build-kelo-english-lessons.py` convierte capítulos de `content/kelo-english/curriculum.json` en lecciones `en-cap-NN.json` (una por capítulo, `pace: "rapid"`, 13–16 micro-pasos): primera victoria → escucha → palabras → gramática → arma la frase → oído → decide rápido → velocidad real → repite → simulación del capítulo → tu turno en voz alta. Las traducciones y distractores se escriben a mano en `CHAPTERS` dentro del script; el campo `chapter.next` (cliffhanger) se muestra al terminar. Hoy: capítulos 1–10 = unidad 1 completa (el 6 usa los 6 motores de habla y retención; el 10 es el jefe: clave `"boss": True` en `CHAPTERS` → 3 vidas y `certificate`). Certificado: `ui.js` lo muestra (`.kl-cert`) solo si apruebas de verdad (≥ `passMastery`, sin perder las vidas) y `site/academy/learn/progress.mjs` lo guarda una vez en `learn.certificates[id]`. Para añadir el 11: añade su entrada en `CHAPTERS`, ejecuta el script, `node scripts/visual/collect-speech.mjs`, `python3 scripts/visual/generate-speech.py`, `node scripts/sync-kelo-shared.mjs`. `--check` falla si los JSON no coinciden con el generador.

## Simuladores (fase 4, `src/exercises/_sim.js`, `call-sim.js`)

- Conversación turno a turno: la otra persona escribe («escribiendo…»), eliges respuesta y ves su reacción real (`reply`). Cada respuesta puede mover indicadores (`effects`). Se aprueba si todos los indicadores llegan a su meta; sin indicadores, si todas las respuestas fueron `best`.
- Llamada: la otra persona habla (clip gTTS pregenerado o voz del navegador). El estudiante responde con el micrófono (Web Speech API, si existe: Chrome, Safari) o escribiendo (siempre). Se acepta si contiene todas las palabras de una lista de `accept` (sin tildes ni mayúsculas) o se parece ≥ 75 % a `model`. El validador comprueba que el `model` cumpla sus propias palabras clave.
- Lecciones: `hotel-llamada-whatsapp` (inglés) y `ventas-cierre-whatsapp` (ventas) usan los 4 simuladores.

## Aprendizaje adaptativo y repaso (fase 3, `src/adaptive.js`)

- Cada respuesta real da una calidad 1–5 (5 = primer intento sin pista, 4 = con pista, 3 = acierto al reintento, 1 = fallo) y actualiza la memoria SM-2 del ejercicio: próximo repaso a 1 día, 3 días y luego intervalo × facilidad (máx. 60).
- `planLesson(lesson, memory)`: la primera vez, lección completa; después salta lo perfecto y no vencido (mínimo 5) y abre la pista (`hint`) de lo débil.
- `reviewLesson(lessons, memory)`: «Repaso inteligente» con hasta 8 ejercicios vencidos de todas las lecciones.
- `weakSpots(memory)`: tipos con más errores. `skillOf`: nivel nuevo / aprendiendo / seguro.
- Campos opcionales por ejercicio: `difficulty` (1–3, por defecto 2) y `hint`. Tras 2 fallos seguidos la siguiente pista se abre sola.

## Editor visual (fase 2, solo administradores)

`/academy/learn/editor/` · solo cuentas KELO con `app_metadata.kelo_admin` (misma regla que la oficina; el resto ve «Solo administradores»). Crear y editar lecciones con cualquiera de los tipos registrados desde una plantilla válida (`src/templates.js`), formularios generados para cada campo, subir/bajar/duplicar/eliminar, validación en vivo, **Probar** en el reproductor real, **Guardar** en este dispositivo (`localStorage` «kelo-learn-drafts-v1», donde Academy ya guarda sus borradores) y **Exportar/Importar JSON**. Las lecciones válidas guardadas aparecen en la lista como «Borrador · este dispositivo». Para publicarlas para todos: commit del JSON exportado en `site/academy/learn/lessons/` y su id en `index.json`. No hay backend de lecciones: es una barrera de interfaz, no una protección de servidor.

## Escribir una lección (sin programar)

1. Copia `site/academy/learn/lessons/taller-mecanico.json` con otro nombre, p. ej. `economia-presupuesto.json`.
2. Cambia `id` (igual que el nombre del archivo), `course`, `section`, `title`, `goal`, `lang` (`en-US` o `es-ES`) y `minutes`.
3. Escribe los ejercicios usando la tabla de arriba. Alterna tipos: no más de dos seguidos del mismo.
4. Añade el `id` a `site/academy/learn/lessons/index.json`.
5. Audio: cada `say` (y las opciones con `"speak": true`) necesita su MP3. Ejecuta `python3 scripts/visual/generate-speech.py` y luego `node scripts/sync-kelo-shared.mjs`. Si falta un clip, el navegador usa su voz como respaldo.
6. Comprueba: `node --test tests/kelo-learn.test.mjs` (valida todas las lecciones) y abre `/academy/learn/#<id>`.

Errores típicos que el validador te dirá en español: `answer` fuera de rango, `___` y `blanks` que no cuadran, `decision` sin exactamente una `best`, `explain` vacío, `id` repetido.

## Crear un tipo de ejercicio nuevo

```js
import { registerExercise } from '../shared/kelo-learn/src/index.js';
registerExercise({
  type: 'cinematic-scene', title: 'Escena cinematográfica', category: 'simulacion',
  description: 'Reproduce una escena de KELO Cinematic English y pide una decisión.',
  validate: ex => (ex.episode && ex.scene ? [] : ['faltan episode/scene']),
  check: (ex, answer) => ({ correct: answer === ex.answer, expected: ex.options[ex.answer] }),
  render(ex, ctx) {           // ctx: el, button, speakButton, sound, change, submit, trySubmit, autoplay, reduced
    const node = ctx.el('div'); /* … dibuja, llama ctx.change() cuando haya respuesta … */
    return { node, ready: () => true, answer: () => 0, reveal: result => {} };
  },
});
```

Reglas: `validate` y `check` son **puras** (se prueban en Node); `render` solo dibuja; nada de `innerHTML` con datos de la lección (usa `ctx.el`, que escribe `textContent`). Añade su fila al catálogo y un caso a `tests/kelo-learn.test.mjs`.

**Cinematic English (PR #125)** puede entrar así como un tipo más (`cinematic-scene`), reutilizando `packages/kelo-cinematic/src/player.mjs` dentro de `render`; no hace falta tocar el runner ni el esquema.

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/registry.js` | registro de motores (`registerExercise`, `listExercises`) |
| `src/schema.js` | esquema `kelo-learn/lesson@1` y `validateLesson` |
| `src/runner.js` | máquina de estado pura: vidas, XP, dominio, cola de repaso |
| `src/text.js` | normalización, distancia de edición, barajado determinista |
| `src/exercises/*.js` | los 10 motores; `_shared.js` = lista de opciones y constructor de piezas |
| `src/ui.js` | reproductor DOM (`mountLesson`) |
| `src/learn.css` | estilos `kl-*` (oscuro premium, 44 px mínimo por objetivo táctil, `prefers-reduced-motion`) |
