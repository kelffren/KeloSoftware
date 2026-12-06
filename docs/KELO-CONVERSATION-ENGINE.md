# KELO Universal Conversation Engine — KELO Call laboratory
2026-12-06 UTC · Task 20261206-chatgpt-conversation-pilot-01 · PR #101.
**Scope:** isolated, free educational pilot; not production, not the complete 135-function specification.

## Quick start (60 seconds)
Serve `site/` with `python -m http.server 8873 --directory site`, then open
`http://localhost:8873/academy/conversation/`. In Academy, the draft branch provides
an internal link in the profile/tools menu. Start a simulated call, write a free-form
reply or dictate it if local speech is available, correct the transcript if necessary,
and press Responder. The character selects a finite rule, plays an original local clip,
and tracks the explicit task goals. No real mechanic is called.
Three scenarios: mechanic (five tasks), cafeteria (three), interview (three).
Mode: training includes hints; realistic/evaluation omit hints (these two currently share
rules, transcript remains visible; no certified independent assessment). Personalities:
friendly/professional select introductory variation where present.

## Implemented components
- `scenarios.mjs`: bounded data-driven scenarios, known phrases, synonyms, prompts,
  responses, goals and context. Only locally reviewed content, no arbitrary regex imports.
- `engine.mjs`: language normalization, contextual intent matching, stage/slot memory,
  ambiguity clarification, repeat, decline/reschedule, finite session (60 turns), bounded
  transcript, hints and reporting. No generative model, no external request.
- `speech.mjs`: browser recognition requires explicitly supported `processLocally=true`
  and installed en-US pack. Vosk adapter takes a provisioned same-origin worker/model;
  mic per turn, explicit stop, timeout, cancellation, no uploaded or stored recordings.
  No cloud fallback. PCM uses ScriptProcessor in the pilot; AudioWorklet/mobile validation pending.
- `voice.mjs` and `audio/`: 53 original lines, 137.52 s MP3 sprite, 412,784 bytes;
  timestamps, playback, speed and stop. Synthetic local Flite kal16 (FFmpeg), not human voice;
  provenance notice preserved. Regenerate with `python scripts/conversation-audio.py`.
- `app.mjs`: mobile-first internal call UI, text fallback, local aggregate progress (last
  30 sessions), no saved transcript; local storage is not shared across devices.
- `sw.js`: isolated Service Worker scope + cache of core/audio; explicit download;
  no interference with KELO's other caches. Browser eviction/permissions remain limitations.
- `modules/academy/conversation-capabilities.mjs`: start/turn/report public Evergreen
  capability contracts, loaded lazily and shared with browser logic; free, no external effects.

## Local recognition pack: reproducible preparation
Use reviewed snapshots of [vosk-browser](https://github.com/ccoreilly/vosk-browser)
at `4b8eb257503108d96819854d3984372903c2259e` (Apache-2.0 + NOTICE) and its
gh-pages model snapshot `a4b0d0fe60359e5ea9800f810f6b6f6c1d2b03c6`.
The US English model `vosk-model-small-en-us-0.15` is Apache-2.0 per
[upstream model catalog](https://alphacephei.com/vosk/models), copyright Alpha Cephei Inc.
Download source/model into separate checkouts, not the production tree. Run:
```sh
python scripts/prepare-conversation-voice.py --engine /path/to/vosk-browser --models /path/to/vosk-browser-gh-pages
```
Script verifies SHA-256 of both upstream assets, copies Apache notices, patches the
three embedded Emscripten dynamic-code generators to ordinary closures (no
unsafe-eval CSP relaxation), records original and output hashes. This is an adaptation,
not a claim that the upstream binary was built from audited source. No external code
is executed during preparation. Pack is ~47 MB compressed; exact bytes in generated
manifest. Model distribution and final security review remain pending. Git ignores pack
to prevent accidental publishing; host static pack under the lab path only after acceptance.
Vosklet MIT 1.2.1 (c64ae47ac7b9df3261c0c8c2d9c9ed112e4b044e) inspected:
requires cross-origin isolation and starts around 315 MB linear memory, problematic
for existing Pages/embedded Academy. Chose Vosk-browser as initial alternative
because it uses a worker without that stated requirement. InkJS MIT and Compromise MIT
reviewed by upstream license; not copied: finite stages and small reviewed patterns
suffice for pilot. No third-party dialogue/graphics copied.

## Cost / constitutional alignment
Buyer/beneficiary: Spanish-speaking English learner, teacher, future KELO sales team.
Free, no account or subscription required; no new paid service or inference API.
Learning value: practice before making a real call, fewer barriers; optional human
tutoring can be monetized later under Academy 80/20, no price approved. KPI: goal
completion on unseen phrases, false positives/unknown rate, ASR WER by accent,
time to first reply, return rate, actual download bytes, mobile memory/battery.
No outcomes or revenue measured. Local inference $0 API fee; hosting/model distribution,
maintenance and hardware electricity are not guaranteed $0. ~47 GB of first-download
traffic per 1,000 voice installations, cache eviction can increase it. Text/audio core <1 MB.

## Acceptance and limitations
- Unit + existing Academy/Lingo/Ledger regressions: 51 PASS; Evergreen 23 manifests
  and contracts pass; Core 26 PASS. Audio file parsed by ffprobe.
- Real native Vosk test using locally generated synthetic WAV: model loaded 0.41 s,
  processing 0.95 s in this environment, output "mine are will not start" for "my car will
  not start". Imperfect recognition: editable transcript and no pronunciation scoring.
- Chromium 131 (390×844), local loopback + browser offline mode: PASS after adapting the three
  Embind wrappers. Loaded the pack, reloaded offline, played original response, processed the
  synthetic microphone fixture locally (output "my power will not start", corrected in the
  editable transcript), completed all five goals with the remaining turns typed, played
  the concluding response, and detected zero external requests. Earlier browser launch,
  worker activation, CSP and test harness failures were resolved for this desktop trial.
- GitHub Actions workflow `.github/workflows/kelo-call-pilot.yml` builds the same pinned
  pack, runs the offline browser test and uploads an isolated lab artifact if successful.
  No deployment, no production changes, no new service.
- Physical Safari/iPhone, Android, low-memory and ten-minute conversation: NOT RUN.
- Not an open-domain bot. Cannot interpret all phrasings, grammar, context changes,
  free questions or multi-goal turns. Goal completion not language mastery; phonetic
  evaluator, visual articulation, grammar diagnostics, robust context/replanning,
  visual editor/import schema, adaptive learning, multiple natural voices, sound effects,
  account sync, device benchmarks and full library remain unimplemented.
- Do not enable production until physical mobile, multi-turn voice and sustained-session acceptance pass.

### CI and finite proof
First CI run 47588873413 passed deterministic tests and pack preparation but failed
installing Playwright on ubuntu-latest (Ubuntu 26.04 unsupported by pinned version).
Pinned ubuntu-24.04; retried. A successful CI artifact is a downloadable testing
package, not a production deployment. `site/academy/conversation/PROBAR.md` explains
how to serve it locally; real phones need an authorized HTTPS test origin.
Repeated Chromium offline E2E after pre-caching the Vosk pack before loading:
PASS with one model GET in the HTTP log instead of two. No user audio was used.

## Integración beta autorizada por el fundador · 2026-12-06 UTC
Continuación de PR #101 (Actions 47589113945: voz offline y artefacto PASS). La
petición «impleméntala y funciona la» se aplica a una beta de práctica opt-in
dentro de la plataforma. No se declara aceptación productiva física ni se
habilita un servicio de pago. PR #102. Desde Academy → KeloLingo → Practicar
conversación, o directamente desde un curso en inglés, entra en la misma ventana
al simulador; el enlace de vuelta restaura KeloLingo. El alumno pulsa «Iniciar con
voz», que prefiere reconocimiento nativo expresamente local y, si no disponible,
descarga el paquete Vosk local; «Iniciar llamada» permite texto y audio sin modelo.
El permiso del micrófono se pide solo cuando el alumno pulsa Hablar. Si la voz
falla, texto permanece disponible. Paquete opcional generado por
`scripts/kelo-call-prepare.sh` en Pages después del manifiesto global y Guardian
(para no descargar 47 MB a cada usuario de KELO); verificación SHA-256 del pack
independiente por el preparador. Scope de caché separado, v2; solo elimina v1 propio.
El permiso de micrófono es por turno; al ocultar la página se cancela y no se
envía/transfiere audio. Dependencias, limitaciones del motor y derechos anteriores
se mantienen. KPI: toques hasta empezar, descarga real, fallos por dispositivo,
tareas alcanzadas, tasa de correcciones. No resultados educativos ni financieros
comprobados.

## Corrección de voz metálica · 2026-12-06 UTC · PR #103
El fundador reportó voz metálica. Se reemplazan las 53 respuestas del personaje por
un sprite generado localmente con [Kokoro v1.0](https://huggingface.co/hexgrad/Kokoro-82M)
(Apache-2.0) y [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) (MIT),
voz estadounidense `am_michael`, ritmo 0.97. MP3 mono 24 kHz/64 kbps,
1,103,852 bytes, 137.952 s. No se generan respuestas nuevas con IA durante la llamada:
Kokoro solo produce los archivos iniciales; motor pedagógico, micrófono local y
datos permanecen iguales. Coste API por llamada: cero; ancho de banda adicional
~691 KB por primera carga del audio; ningún modelo TTS llega al alumno.
La primera generación fue interrumpida por intento de telemetría del runtime;
la regeneración final desactiva telemetría ONNX y bloquea sockets por kernel Linux
(libseccomp), con prueba de socket denegado. Solo textos ficticios fueron procesados.

Reproducir en un entorno de compilación (no en el dispositivo del estudiante):
1. Python 3.12, Node 22, FFmpeg/libmp3lame, Linux con libseccomp2.
2. Crear venv; `pip install kokoro-onnx==0.4.9 onnxruntime==1.32.0 numpy==2.5.5 espeakng-loader==0.2.4`.
3. Obtener `kokoro-v1.0.onnx` y `voices-v1.0.bin` del
   [release v1.0](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0)
   en un directorio externo al repositorio. El script verifica ambos hashes antes de abrirlos.
4. `python scripts/conversation-audio.py --model-dir /ruta/modelos`.
   Versionar conjuntamente el MP3, su índice, el hash de prueba y la atribución en
   `site/academy/conversation/audio/KOKORO-NOTICE.txt`. No publicar los pesos.
5. `node --test tests/conversation-engine.test.mjs`; comprobar FFmpeg/ffprobe y
   escuchar en dispositivos reales. Error de hash: no proceder con otros pesos;
   error de libseccomp: instalarlo o usar entorno de generación aislado aprobado.
   Audio antiguo: volver a abrir online y refrescar para activar caché v3.
   El SW conserva Vosk v2 al migrar; rutas de app, voz e índice versionadas y
   nombre nuevo del sprite evitan mezclar tiempos con audio viejo. Se conserva el
   MP3 de Flite solo para pestañas antiguas, no se precarga en v3.

Evidencia local: 53/53 clips decodificados, no silenciosos ni saturados;
pico 29243 de 32767, RMS mínimo 1941; 56/56 regresiones Node.
La calidad perceptiva/fonética requiere que el fundador escuche la nueva voz;
no se afirma voz humana ni aceptación física. CI y publicación se verifican aparte.

## Motor de intenciones determinista v4 · 2026-12-06 UTC · PR #105
La evidencia del fundador mostró que «I got a flat tire» y «my car not working»
recibían una disculpa y 0 objetivos. El defecto fue cobertura lingüística rígida,
no el reconocedor acústico. Objetivo de esta revisión: entender significado
comunicativo dentro de escenarios delimitados, sin IA generativa ni API de voz.

### Comprender en 60 segundos
- `language.mjs`: normalización, contracciones, inglés US/UK, correcciones explícitas
  y una edición única en vocabulario del dominio (no números/días/yes/no), reglas
  con evidencia, prioridad y exclusiones. Un empate ambiguo aclara; no inventa.
- `scenarios.mjs`: 14 conceptos de problema mecánico, reglas de síntomas, precio,
  citas de lunes a domingo/fecha relativa, confirmación, y gramática de cafetería
  y entrevista. Texto propio y precios/citas ficticios. Añadir un concepto =
  incluir patrones, exclusiones y respuesta revisada; no importar regex ajenas.
- `engine.mjs`: estado del diálogo y hechos por objetivo, primera tarea faltante,
  pregunta temprana de precio, cita pendiente hasta obtener información,
  refinamiento de avería genérica, reprogramación, pedido combinado y
  preguntas múltiples de entrevista. Mantiene contrato Evergreen v1.
- `app.mjs`: en entrenamiento, sugerencia gramatical estrecha separada de la
  intención (p. ej. «My car isn't working»); si no reconoce, muestra ayuda
  sin inventar que la gramática está mal. En evaluación no dan pistas.
- `voice.mjs`/ `audio/intent-index.mjs`: 76 clips originales con la misma
  voz Kokoro pregrabada, 24 kHz/64 kbps; MP3 1,579,244 bytes, 197.376 s.
  `sw.js` v4 migra Vosk v3/v2 y precarga módulos versionados, no vuelve a
  descargarlo si existe. La llamada no usa modelo generativo ni APIs.
- Comando de reproducción pura:
  `node --input-type=module -e "import {startSession,advance} from './site/academy/conversation/engine.mjs'; console.log(advance(startSession('mechanic'),'I got a flat tire'))"`
- `node --test tests/conversation-engine.test.mjs` prueba la lógica,
  `tests/conversation-browser.py` prueba ambas frases reportadas, audio,
  retorno a Academy, caché y Vosk offline. Para añadir audios, seguir guía
  anterior usando el generador actualizado (salidas `intent-index.mjs` y
  `dialogue-intent.mp3`), actualizar hash del test y aviso de procedencia.

Evidencia local: 58 variantes de 14 conceptos, pruebas de negación, ambigüedad,
preguntas adelantadas, reformulaciones, fechas y objetivos combinados;
98/98 regresiones Node, 26/26 Core, 23 contratos Evergreen.
76/76 clips decodificados no silenciosos ni saturados; pico 29693/32767,
RMS mínimo 1929. Los dos textos exactos alcanzan 1/5 con preguntas pertinentes.
CI navegador y publicación se verifican aparte. No confundir con una IA
de conversación abierta: faltan vocabulario fuera de las reglas, autoría
validada de escenarios, aprendizaje adaptativo, pruebas de alumnos y
una evaluación articulatoria real. Se recomienda ampliar mediante corpus de
paráfrasis revisadas, preguntas de aclaración y casos negativos por escenario,
nunca aceptar todo como correcto ni guardar audio/texto privado automáticamente.

CI inicial v4 (47596511369): ambas respuestas del fundador con audio contextual,
migración v3→v4 y Vosk offline («my car will not start») PASS. La última espera
automatizada falló porque la pantalla de llamada se oculta al concluir ya
reproducido el audio; se corrige el test para esperar el informe visible y
comprobar el estado final de escucha oculto. No es un fallo de reconocimiento.

## v5 · 70 rondas reproducibles · PR #107
- Punto de entrada `advance(state,text)` en engine.mjs; mismo contrato v1. Los patrones revisados de scenarios.mjs amplían paráfrasis, síntomas, incertidumbre, fechas abreviadas, precio, experiencia y salario. No requiere red ni nueva dependencia.
- El planificador conserva la pregunta concreta; una repetición genérica no borra el problema ni confunde una petición de precio/cita con un síntoma. Correcciones explícitas actualizan hechos; pedidos de bebida adelantados y correcciones de comida conservan objetivos. Preguntas de disponibilidad del menú no cuentan como pedido. Pedir hablar lentamente reduce la velocidad de audio al 80%. Declinar preguntas de entrevista es un cierre válido.
- Cache v5: conserva exactamente el sprite Kokoro y sus offsets, migra Vosk desde v4/v3/v2. Para actualizar un teléfono que tenga caché anterior: abrir conectado, recargar tras activación del worker; preparar offline si aún no estaba instalado. No borra progreso.
- Ejemplo: `node --input-type=module -e "import {startSession,advance} from './site/academy/conversation/engine.mjs'; let s=advance(startSession('mechanic'),'I got a flat tire'); console.log(advance(s,'my car not working').last)"`.
- [Matriz de 70 casos antes/después](KELO-CONVERSATION-70-ROUNDS.md): 11/70 → 70/70, 59 fallos corregidos y 11 controles conservados. Suite diálogo 103/103; Academy/Lingo/Ledger/Core 138/138. El binario Chromium local no está instalado; CI navegador con micrófono sintético y prueba física pendientes al escribir. No interprete el corpus diseñado como precisión sobre conversaciones abiertas, ni como certificación de pronunciación.
- Próximo: corpus independiente de alumnos con consentimiento, más situaciones y voz/clarificaciones nuevas solo si tienen audio auditado. No se recopilan transcripciones ni se activa IA generativa.
