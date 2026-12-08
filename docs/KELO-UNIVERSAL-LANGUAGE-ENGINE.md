# KELO Universal Language Engine (KULE) — fase 1

2026-12-08 UTC. Motor propio. No sustituye a `kelo-learn`: le entrega lecciones. Guía de uso: [packages/kelo-language/README.md](../packages/kelo-language/README.md).

## Qué hace ya

Una estructura (sujeto, verbo, complemento, tiempo, polaridad) se convierte en una oración. El mismo dato produce siempre la misma frase. Cada palabra sale con su sentido en esa frase: `want` es «quiero» con I y «quiere» con she.

Casos que pasan la prueba:

- She wants to work.
- She doesn't want to work.
- Does she want to work?
- She wanted to work.
- Did she want to work?
- She has wanted to work.
- She is going to work.

Se rechazan: She want to work. Does she wants to work? She didn't wanted to work. I want to drink a table.

## NGSL-Spoken 1.2

Copia sin modificar de `NGSL-Spoken_12_stats.csv`. SHA-256 `07708940c50a07cac4f507fd1e87bdd50081d7b87713a66a99beb3c8c4d11ac8`. Licencia de los datos: CC BY-SA 4.0, Browne y Culligan. El código no hereda esa licencia.

721 filas de datos. 720 tienen Rank, SFI y U originales. Una fila llegó como `TRUE,#N/A,#N/A,#N/A`. No se inventaron sus números. Falta el rango 337. `english` no está en esta lista: la clase 13 lo marca como vocabulario externo.

## 20 clases

Están en `/academy/learn/` (`kule-01` … `kule-20`) y en el módulo 8 de Inglés para Ganar Más. La oración inglesa la escribe el motor. El español lo revisó el autor del código, no un lingüista externo: estado `reviewed-author`, no `Approved`. No hay fonética: CMUdict no está incorporado y no se inventa la pronunciación.

## Lote de 10.092 candidatos

Medido con `generationReport()`: 1.836 aceptados por gramática y semántica del fragmento, 8.256 rechazados (3.744 no soportados, 2.400 marco verbal, 2.016 choque semántico, 96 sin objeto). Publicado de ese lote: 0. Aceptado no significa natural ni listo para el alumno.

## Qué no está hecho

No hay 1.000 oraciones maestras, ni 100 conversaciones, ni 1.600 microtips, ni 25 motores nuevos (se reutilizan los de kelo-learn). No hay audio, IPA ni fonética puente. No hay WordNet, jsRealB, Compromise, GF, SimpleNLG, LanguageTool ni ERG dentro del repo: ver [auditoría](KELO-LANGUAGE-TECH-AUDIT.md). No hay desbloqueo nuevo ni persistencia nueva: el progreso sigue en el almacén que Academy ya usa. No hay llamada a un modelo de pago.

## Producto

Comprador: el estudiante. Valor: fabricar clases sin pagar por cada frase. Coste: $0. Estas 20 clases son del tramo gratuito. No se activa cobro. KPI posible: clases del motor terminadas. Todavía no hay esa medición en producción.

## Prueba

`node --test tests/kule.test.mjs tests/ganar-mas.test.mjs tests/kelo-learn.test.mjs` — PASS en esta máquina el 2026-12-08. No sustituye una prueba en el teléfono.
