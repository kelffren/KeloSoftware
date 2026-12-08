# KELO Interactive Learning Engine (kelo-learn)

Orden t60u (2026-12-08): convertir cada lección de KELO Academy en entrenamiento interactivo. Guía técnica y catálogo: [packages/kelo-learn/README.md](../packages/kelo-learn/README.md).

## Estado por fase

| Fase | Contenido | Estado |
|---|---|---|
| 1 | Motor universal (registro, esquema JSON, runner con vidas/XP/dominio), 10 ejercicios esenciales, lecciones «En el taller mecánico» (KELO English) y «Está muy caro» (Ventas) | **Hecho** (este PR) |
| 3 | Dificultad adaptativa y repetición espaciada por ejercicio (local): `adaptive.js` SM-2, sesión adaptada, pista guiada, Repaso inteligente, puntos débiles | **Hecho** |
| 4 | Simuladores `chat-sim` (WhatsApp), `call-sim` (TTS + Web Speech con respaldo escrito), `service-sim`, `negotiation-sim`; lecciones «Hotel: WhatsApp, llamada y queja» (inglés) y «Del WhatsApp al cierre» (ventas) | **Hecho** |
| 2 | Editor visual `/academy/learn/editor/` solo `kelo_admin`: plantillas válidas de los 14 tipos, formularios generados, validación en vivo, vista previa real, borradores locales, exportar/importar JSON | **Hecho** |
| 5 (motores) | 9 motores nuevos: `error-spot`, `explain`, `drag-drop`, `classify`, `hotspot`, `shadowing`, `minimal-pairs`, `speed-listening`, `mission`; ritmo rápido `pace: "rapid"` (avance automático en 450 ms); lecciones «Sonidos y errores que delatan al hispanohablante» (inglés) y «Misión: primera visita a un cliente» (ventas). 23 tipos en total | **Hecho** |
| — | KELO English capítulos 1–5 jugables (`en-cap-01…05`, ritmo rápido, 68 micro-pasos, 3+ turnos en voz alta por capítulo, simulación y cliffhanger) generados desde el mapa 1–100 | **Hecho** |
| 6 (lote 1) | 6 motores de habla y retención: `timed-answer`, `translate`, `build-dialogue`, `listen-answer`, `picture-word`, `sentence-transform`; capítulo 6 «En la bodega» jugable (20 micro-pasos, `service-sim`). 29 tipos en total | **Hecho** |
| 6 (lote 2) | Capítulos 7–10 en ritmo rápido: 7 «¿Cuánto cuesta?», 8 «¿Dónde está…?», 9 «¿Qué hora es?», 10 jefe de la unidad 1 (misión de 6 turnos con la Sra. Johnson, 3 vidas, certificado `kelo-english-unidad-1` guardado en `learn.certificates`) | **Hecho** |
| 6 (lote 3) | 7 motores visuales y de recuerdo (orden 8, 14, 15, 16, 18, 19, 20): `recall`, `spot-difference`, `label-diagram`, `slider`, `concept-map`, `chart-read`, `word-puzzle`; usados en la lección real `en-repaso-u1-visual` «Ver y recordar» (repaso de la unidad 1, mapa `media/street-map.svg`). 36 tipos en total | **Hecho** |
| 6 (lote 4) | 9 motores de práctica y voz (orden 17, 25, 27, 28, 29, 33, 37, 39, 40): `process-cards`, `problem-solve`, `interview-sim`, `budget-sim`, `lab-sim`, `pronounce`, `voice-answer`, `intonation`, `free-chat`; lección real `en-repaso-u1-habla` «Habla y resuelve». 45 tipos en total | **Hecho** |
| 6 (lote 5) | 9 motores de dominio avanzado (orden 41–44, 46–50): `fact-check`, `incomplete-case`, `defend`, `teach-bot`, `transfer`, `cumulative`, `adaptive-exam`, `mastery-mission`, `pro-sim`; examen real `en-examen-u1` «Demuestra tu dominio». **Los 50 tipos de la orden en vivo** (54 registrados) | **Hecho** |
| 5 (puente) | Tipo `cinematic-scene` con las escenas del episodio 1 de Cinematic English (lección `en-cine-ep01`, 14 escenas con cuenta atrás y consecuencias) y **XP único** Academy + Entrenamiento (`learnXp`, `academyXp`, `learningStats`). 55 tipos registrados | **Hecho** |
| 5–6 | Experiencia cinematográfica (`cinematic-scene`, tras PR #125) y los 21 motores restantes hasta 50 | Pendiente |

## Ficha de producto (AGENTS.md)

- **Comprador**: estudiante de KELO Academy (gratis) y, más adelante, empresas que forman equipos de ventas/atención.
- **Valor**: práctica activa con corrección inmediata en situaciones reales (taller, objeción de precio) en vez de leer y responder un test.
- **Hipótesis de ingresos**: Academy sigue ≥80 % gratis; el motor permite producir cursos premium y paquetes B2B de entrenamiento sin coste por lección (una tecnología, cientos de cursos). Valor indirecto: retención y activación de usuarios de KELO.
- **Costes**: $0. Estático en GitHub Pages; audio pregenerado con gTTS (MP3 ~10–30 KB por frase); sin backend ni IA de pago.
- **Riesgos**: calidad de voz gTTS (sustituible por una voz local MIT/Apache cuando esté instalada); progreso solo local para invitados; contenido aún escaso (2 lecciones).
- **KPI**: lecciones terminadas / iniciadas, % dominio al primer intento, repasos completados a tiempo, retorno a 7 días.
- **Evidencia**: `tests/kelo-learn.test.mjs` (12 pruebas), `tests/learn-browser.py` (recorrido real a 390×844 con error, reintento, audio y progreso). Capturas: `learn-*.png` del PR.
- **Estado**: beta pública en `/academy/learn/`, enlazada desde Explorar.

## Integración y conflictos

- Progreso en el almacén invitado existente (`kelo-academy-guest-v1`, campo nuevo `learn`), sin cambiar `engine.mjs`. XP de Academy (`learningStats`) aún no suma el XP de kelo-learn: se unificará cuando se fusione PR #125 (que también toca `engine.mjs`).
- `site/academy/explore.mjs`: solo una importación y una línea nueva; `git merge-tree` contra PR #125 sin conflictos.
- Cinematic English puede registrarse como tipo `cinematic-scene` (ejemplo en el README).
- CI: `tests/learn-browser.py` no está aún en `.github/workflows/modular-checks.yml` (el token no tiene permiso `workflow`). Cambio propuesto: añadir `python tests/learn-browser.py` después de `python tests/academy-browser.py`.

## Dentro del curso «Inglés para Ganar Más» (t66u)

Las lecciones `KELO English` forman parte del curso único de inglés de Academy. Al crear una nueva, añádela a `MODULES` en `site/academy/ganar-mas-model.mjs` (ver docs/KELO-INGLES-GANAR-MAS.md); la prueba `tests/ganar-mas.test.mjs` lo exige.
