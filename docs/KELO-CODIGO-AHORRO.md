# Código de Ahorro KELO (regla obligatoria del dueño, 2026-12-14)

Meta: el mayor resultado por el menor uso. Lo audita KELO Eficiencia.

1. No repitas trabajo: antes de empezar, revisa si otro bot ya lo hizo o lo está haciendo (su chat, PRs abiertos, archivos en /workspace). Una área = un dueño.
2. Cambios por lotes: un PR con varios cambios relacionados, no muchos PRs mínimos, salvo conflicto real.
3. Nada de sondeos ni esperas en bucle. Si algo tarda, termina el turno y vuelve cuando llegue el resultado.
4. Máximo 2 reintentos del mismo paso; al segundo fallo, cambia de enfoque o reporta el bloqueo.
5. No re-verifiques lo ya verificado. Una sola pasada de capturas/pruebas por bloque terminado.
6. Comparte, no dupliques: un solo clon del repo y dependencias en /workspace; no clones ni instales por bot si ya existe.
7. Scripts reutilizables: si haces lo mismo dos veces, conviértelo en script del repo y úsalo en una llamada.
8. Contexto corto: lee solo lo necesario (rangos de líneas, búsquedas puntuales), no archivos ni transcripciones completas.
9. Respuestas cortas al dueño; sin mensajes de relleno ni acuses entre bots.
10. Pocos subagentes: uno por tarea independiente, nunca varios para lo mismo.
11. Rutinas por evento cuando se pueda; si son por horario, la frecuencia mínima útil y solo en horas en que alguien actúe.
12. Medios pesados (video/audio): no re-renderizar ni re-descargar lo ya hecho; reutiliza archivos existentes.

Pausar o borrar bots o rutinas solo con el sí del dueño.
