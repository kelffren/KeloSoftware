# Contenido promocional KELO — instrucciones canónicas

Carpeta creada el 2026-12-09 por orden del fundador: *«mételo en una carpeta en el repositorio, instrucciones para crear contenido promocional»*, para que el método de producción de videos KELO nunca se pierda ni dependa de la memoria de un solo agente.

## Para qué sirve
Todo agente o persona que cree contenido promocional de KELO Academy (reels, shorts, anuncios, lecciones en video) debe leer esta carpeta **antes** de producir y seguir estas instrucciones. Si un método nuevo funciona y el fundador lo aprueba, se documenta aquí en el mismo cambio.

## Documentos
| Archivo | Qué contiene |
|---|---|
| [PLAYBOOK-FORMATO-IDIOMANKI-KELO.md](PLAYBOOK-FORMATO-IDIOMANKI-KELO.md) | Paso a paso probado del reel 3D vertical (52 s, 1080×1920): guion, personaje de referencia, clips IA por metáfora, paleta cerrada, capa de edición karaoke, pase de abordar y verificación. |
| [REGLAS-VOZ-KELO.md](REGLAS-VOZ-KELO.md) | Voz oficial KELO (Voz 1), velocidad, prohibiciones de efectos y reglas de audio/logo. |
| [build-ejemplo-i-am-dominican.py](build-ejemplo-i-am-dominican.py) | Build real y reutilizable (Python+PIL+ffmpeg) del video aprobado «I am Dominican Republic». Lista de assets necesarios en su cabecera. |

## Reglas que aplican a todo contenido promocional KELO
1. **Logo KELO Academy arriba** durante todo el video.
2. **Voz 1 oficial** (`avocado_v2:vdc_12430_es_mx`), velocidad normal, sin pitch artificial, sin whoosh/golpes/pitidos, sin silencios largos. Detalle en [REGLAS-VOZ-KELO.md](REGLAS-VOZ-KELO.md).
3. **Cero imagen muerta:** corte, animación o estímulo visual cada ≤2 segundos.
4. **El texto va en edición, nunca pedido a la IA de video** (subtítulos, etiquetas y tarjetas se dibujan encima; así se leen perfectos).
5. **Personaje de referencia primero:** una imagen fija reutilizada en cada clip, o la personaje cambia en cada escena.
6. **Verificación fotograma a fotograma antes de entregar:** duración/resolución/FPS exactos (ffprobe), hoja de fotogramas revisada visualmente, audio sin silencios largos.
7. **Nombre de archivo nuevo en cada revisión** (el teléfono cachea nombres repetidos).
8. Guion propio siempre; se copia el **formato**, no el contenido de terceros. Sin promesas garantizadas ni escasez falsa.
9. Sin secretos, tokens ni datos de clientes en esta carpeta ni en ningún archivo del repo.

## Valor comercial (registro según AGENTS.md)
- Comprador: latino que trabaja en USA y quiere inglés útil. Valor: videos que la gente termina y que alimentan el embudo libro gratis → academia.
- Hipótesis: formato probado y repetible = producción rápida y consistente sin depender de un solo agente; KPI: finalización, guardados, comentarios con la respuesta del reto y contactos «Comenta 100».
- Coste: generación IA por video (4–5 clips máx.) + edición local; sin gasto publicitario activado por este documento.
- Estado: método probado con un video aprobado por el fundador (2026-12-09); pendiente su publicación y medición.
