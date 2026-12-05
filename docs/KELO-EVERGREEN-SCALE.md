# KELO Evergreen: escalabilidad medida
Medido el 2026-12-05 en la caja de trabajo (Node v24.22.1, 8 CPU, 16 GB RAM, `--max-old-space-size=6144`), un proceso aislado por cada tamaño. Reproducir: `cd packages/kelo-core && npm run bench` (JSON bruto en `docs/KELO-EVERGREEN-SCALE-RESULTS.json`). Son catálogos **sintéticos** (`bench/synthetic.mjs`), no herramientas reales; la implementación de cada capacidad es un módulo mínimo asíncrono.

## Qué se mide
- **registradas**: capacidades en el índice. **cargadas**: implementaciones importadas y vivas en la caché LRU (máx. 256 aquí). **ejecutando**: en ejecución en ese instante (límite de concurrencia 64).
- Modo `memory`: manifiesto completo en memoria. Modo `index`: solo registro compacto; el manifiesto se obtiene bajo demanda (en producción, de shards JSON, ver `src/catalog/shards.js`). En el benchmark los esquemas son objetos compartidos, por eso las cifras de memoria de ambos modos son casi idénticas; el ahorro real del modo índice depende de leer shards de disco/red (probado funcionalmente en `test/shards.test.mjs`, no medido a escala).
- Búsqueda: 200 consultas aleatorias de 2 palabras, 20 resultados por página. Ejecución: 20.000 llamadas lanzadas a la vez; el p95 de latencia total (≈0,2–0,45 s) es sobre todo tiempo en cola por el límite de 64, no coste del motor.

## Resultados
| modo | N | arranque ms | heap MB tras registrar | bytes/capacidad | búsqueda p50/p95 ms | resolución p50/p95 µs | discover top-5 p50 ms | ejecuciones/s (cíclico / 80-20) | imports de implementación (cíclico / 80-20) | pico ejecutando | registradas / cargadas / ejecutando | RSS final MB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| memory | 100 | 4.7 | 5.4 | 11534 | 0.003 / 0.01 | 1.338 / 3.044 | 0.009 | 61905 / 72994 | 100 / 0 | 64 | 100 / 100 / 0 | 309.6 |
| memory | 1,000 | 30.6 | 7.5 | 3355 | 0.007 / 0.05 | 1.362 / 2.991 | 0.036 | 46990 / 72074 | 20000 / 3094 | 64 | 1000 / 256 / 0 | 333.9 |
| memory | 10,000 | 197.5 | 21.3 | 1783 | 0.047 / 0.25 | 1.83 / 6.674 | 0.314 | 43242 / 53894 | 20000 / 3627 | 64 | 10000 / 256 / 0 | 350.6 |
| memory | 100,000 | 1732.4 | 157.9 | 1611 | 1.533 / 3.022 | 2.6 / 4.24 | 1.706 | 48814 / 61138 | 20000 / 3627 | 64 | 100000 / 256 / 0 | 487.6 |
| memory | 1,000,000 | 19239.3 | 1534.7 | 1605 | 25.514 / 37.774 | 4.487 / 6.542 | 27.975 | 44231 / 57022 | 20000 / 3627 | 64 | 1000000 / 256 / 0 | 1928 |
| index | 100 | 3.3 | 5.4 | 11534 | 0.003 / 0.007 | 1.133 / 2.491 | 0.015 | 49390 / 86615 | 100 / 0 | 64 | 100 / 100 / 0 | 323 |
| index | 1,000 | 18.8 | 7.5 | 3355 | 0.006 / 0.052 | 1.217 / 2.496 | 0.058 | 39964 / 52500 | 18518 / 2115 | 64 | 1000 / 256 / 0 | 370.6 |
| index | 10,000 | 145.5 | 21.3 | 1783 | 0.039 / 0.242 | 1.614 / 3.196 | 0.358 | 33534 / 49399 | 19802 / 3132 | 64 | 10000 / 256 / 0 | 384.4 |
| index | 100,000 | 1454.5 | 158.2 | 1614 | 1.418 / 2.992 | 2.453 / 3.695 | 1.677 | 39450 / 42926 | 19982 / 3133 | 64 | 100000 / 256 / 0 | 533.7 |
| index | 1,000,000 | 18165.9 | 1539.3 | 1610 | 32.848 / 58.276 | 4.484 / 9.09 | 36.902 | 31957 / 40105 | 20000 / 3133 | 64 | 1000000 / 256 / 0 | 1989.1 |

"cíclico" = 20.000 llamadas repartidas por igual entre hasta 2.000 capacidades (peor caso para la caché: casi cada llamada reimporta). "80-20" = 80 % de las llamadas sobre 100 capacidades calientes.

## Lectura honesta
- Hasta 100.000 capacidades: arranque ≤ 1,8 s, búsqueda p95 ≈ 3 ms, 158 MB de heap. A 1.000.000: registro 17–19 s, búsqueda p95 38–58 ms, 1,53 GB de heap y 1,9–2,0 GB de RSS (cabe en 8 GB), resolución p50 ≈ 4,5 µs. Con 1M no hay fallo ni agotamiento de memoria.
- El arranque de 1M (≈19 s) es el punto débil: requiere un snapshot serializado del índice (fase siguiente). La búsqueda con 1M puede mejorar con selección top-k y postings en arrays tipados.
- En todos los tamaños: 0 ejecuciones fallidas, pico de ejecución = 64 (el límite), nunca más de 256 implementaciones cargadas, 0 ejecutando al terminar.
- No se midió: shards reales en disco a 1M, red, capacidades pesadas reales, ni otro hardware (p. ej. Render free). "Escalabilidad demostrada" aplica solo a estos números sintéticos.
- Compuerta de CI: `scripts/evergreen/check-scale-quick.mjs` (10.000 capacidades) con umbrales amplios para detectar regresiones de orden de magnitud.
