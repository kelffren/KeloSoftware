# KELO English · mapa del curso 1–100 (`curriculum.json`)

Mapa completo del curso de inglés para adultos hispanohablantes en EE. UU. que empiezan desde cero: **10 unidades × 10 capítulos, 480 lecciones**. Es **solo datos**: dice qué enseñar, en qué orden, con qué tipos de ejercicio de `@kelo/learn` y con qué ganchos de retención. Las lecciones jugables (`site/academy/learn/lessons/*.json`, esquema `kelo-learn/lesson@1`) se escriben a partir de cada entrada.

- **Fuente editable:** `chapters.txt` (una línea por capítulo, campos separados por `|`).
- **Generador:** `python3 scripts/build-kelo-english-curriculum.py content/kelo-english/chapters.txt content/kelo-english/curriculum.json` (deriva lecciones, cadencia, minutos y horas).
- **Prueba:** `node --test tests/kelo-english-curriculum.test.mjs` (esquema, 100 capítulos, tipos reales de kelo-learn, rutas de contenido existente, JSON sincronizado con la fuente).

## Esquema `kelo-english/curriculum@1` en 60 segundos

| Campo | Qué es |
|---|---|
| `decisionCadenceSec` / `cadenceRules` | Regla del fundador: **una decisión cada 3 s**. Audio ≤ 3 s antes de actuar, feedback ≤ 0,5 s, avance automático, y las excepciones honestas (turno de habla, audio de jefe algo más largo, 911, accesibilidad). |
| `userEvidence` | Lo que dicen los comentarios de usuarios reales (Reddit, YouTube, X) que funcionó y no funcionó, y cómo se aplica en el curso. |
| `levels[]` | Las 10 unidades: título, objetivo MCER según horas, tema e historia. |
| `characters[]` | Personajes; `status: existe` (Mrs. Johnson, Mr. Carter de Cinematic English) o `propuesto`. |
| `retentionSystem.hooks[]` | Ganchos de retención con `status` real en la app (existe / parcial / falta). |
| `exerciseCatalog[]` | Tipos: los 10 `disponible` de kelo-learn, los 4 simuladores de fase 4 (`chat-sim`, `call-sim`, `service-sim`, `negotiation-sim`) también `disponible`, `cinematic-scene` `planificado` (PR #125) y `shadowing` pendiente. |
| `chapters[]` | `n`, `kind` (`contenido`, `repaso` cada 5, `jefe` cada 10), situación, `canDo`, `corePhrases` (inglés real), `vocabulary`, gramática, pronunciación para hispanohablantes, escucha, tarea de habla, `simulation`, `lessons[]`, `cliffhanger`, `inputClip` (clip corto subtitulado: español → inglés → sin subtítulos, con acción tras cada toma), `mission`, `existingContent` (rutas reales del repo), `milestone`, minutos y `cumulativeHours`. |
| `lessons[]` | `role` (escucha, palabras, frase, oido, simulacion, repaso, historia, jefe, cierre, primera-victoria), `minutes`, `exerciseTypes`, `fallbackTypes` (solo tipos ya disponibles, para construir la lección hoy) `cadencia` (`targetSecPerDecision: 3`, `estimatedDecisions`, `exceptionSec`, `pattern`) y `talkAloud` (pasos de hablar en voz alta con autoevaluación de un toque). |

Ejemplo:

```js
import fs from 'node:fs';
const c = JSON.parse(fs.readFileSync('content/kelo-english/curriculum.json', 'utf8'));
const ch = c.chapters.find(x => x.n === 51);           // En el taller mecánico
console.log(ch.canDo, ch.existingContent, ch.lessons.map(l => [l.title, l.cadencia.estimatedDecisions]));
```

## Honestidad de las cifras

- Minutos, decisiones y horas son **estimaciones de diseño**, no mediciones. `estimatedDecisions = (minutos × 60 − segundos de excepción) / 3`.
- Referencia de horas: Cambridge English, *Guided learning hours* (A1 90–100 h, A2 180–200 h, B1 350–400 h). El curso suma unas 83 h estimadas: queda cerca de A1 por horas, con funciones de A2 practicadas en situaciones concretas. Para A2/B1 hacen falta práctica extra o una temporada 2.
- Contenido existente que el mapa reutiliza (no duplica): «Saludar y preguntar» (`site/academy/original.mjs`), Episodio 1 y 2 de Cinematic English, `taller-mecanico.json`, `ventas-objecion-precio.json` y la temporada 1 de `mapa-curso.json`.

## Valor y monetización (AGENTS.md)

Comprador: alumnos de KELO Academy y negocios que forman a su personal. Valor: ruta clara de 0 a conversaciones de trabajo; gratuita en su núcleo (≥ 80 % gratis por la Constitución). Coste $0 (datos). KPI: retención D1/D7/D30, capítulos dominados, jefes superados. Riesgo: prometer de más; por eso las horas citan su fuente. Estado: propuesta de diseño, sin verificar con alumnos reales.

## Errores frecuentes

- La prueba dice «no está sincronizado»: editaste `curriculum.json` a mano. Edita `chapters.txt` y regenera.
- «tipo desconocido»: añade el tipo a `EXERCISES` en el generador con su estado real.
- «no existe …» en `existingContent`: la ruta citada se movió; corrígela en `EXISTING`.
