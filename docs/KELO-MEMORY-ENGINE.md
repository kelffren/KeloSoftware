# KELO Memory Engine — fase 1
## Guía de 60 segundos
Fuente: packages/kelo-learn/src/memory.js; copia pública site/shared/kelo-learn/memory.js. Funciones puras, sin almacenamiento ni red. Complementa adaptive.js (SM-2 por ejercicio); no sustituye XP ni progreso.
- recordKnowledge(previous, attempt, now): registra recuperación independiente y agenda 1, 2, 4…60 días; fallo, reconocimiento o pista: 10 minutos. Heurística experimental.
- rankKnowledge(memory, now): IDs vencidos.
- selectSentence(sentences, memory, now): elige frases revisadas con más unidades vencidas y máximo dos nuevas. Cada frase contiene knowledge (IDs semánticos estables), en, es.
- ambientScript(sentences): segmentos ES, pausa de 4 segundos, EN; no reproduce audio ni promete ejecución en segundo plano.
- retainedPerMinute(records, minutes): unidades únicas nuevas en diagnóstico y recuperadas sin pistas tras siete días / minutos activos. No mide fluidez.
## Ejemplo
```js
import {recordKnowledge} from '../packages/kelo-learn/src/memory.js';
const door = recordKnowledge(null,{correct:true,mode:'recall'},Date.now());
```
## Pruebas
node --test tests/kelo-memory.test.mjs
node scripts/sync-kelo-shared.mjs
Pruebas escritas; ejecución CI/local pendiente. No afirmar integración verificada.
## Integración pendiente
Conectar runner y progress.mjs al almacén existente por alumno; registrar intentos y tiempo activo, etiquetar unidades semánticas en KULE coordinando PR #142, validar frases y transferencia, conectar audio opt-in con controles y fallback iOS, diseñar eliminación adaptativa de ayudas, piloto aleatorizado y evaluación diferida. No duplicar XP. No usar reproducción durante conducción. No enviar datos a terceros.
## Producto
Beneficiario: alumno principiante; valor: recuperación y transferencia por minuto, retención voluntaria. Núcleo gratuito, sin nuevos servicios ni gastos, 80/20 intacto. KPI KPM7, transferencia, errores, retorno. Riesgos: heurística sin calibrar, sesgo de evaluación, persistencia pendiente. Hipótesis comercial indirecta: mejor retención, sin ingresos demostrados.
## Evidencia científica
Dunlosky et al. (2013), Improving Students’ Learning With Effective Learning Techniques, doi:10.1177/1529100612453266. Roediger y Karpicke (2006), Test-enhanced learning, doi:10.1111/j.1467-9280.2006.01693.x. Las técnicas respaldan el diseño, no validan estos intervalos ni resultados de KELO.
## Registro
2026-12-08 UTC, ChatGPT, tarea 20261208-chatgpt-memory-engine-01. Núcleo aislado publicado en rama; integración, pruebas ejecutadas y actualización de documentos canónicos pendientes. Reversión: revertir commits de esta rama, conservar Ledger.
