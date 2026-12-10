> Documento canónico KELO. Publicado en el repo el 2026-12-09 por orden del fundador para que el método nunca se pierda. Ver también el [índice de contenido promocional](README.md).

# Playbook KELO — Formato reel 3D tipo Idiomanki (probado 2026-12-09)

Video de prueba aprobado por el fundador («wooooww bro»): 
`kelo-i-am-dominican-formato-idiomanki-v5.mp4` (video de prueba aprobado; el MP4 no vive en este repo)
52.000 s exactos, 1080×1920, 30 FPS, H.264+AAC, 22 MB.
Lección: error «I am Dominican Republic» → «I'm from the Dominican Republic» / «I'm Dominican».
Build reutilizable de ejemplo: [`build-ejemplo-i-am-dominican.py`](build-ejemplo-i-am-dominican.py) en esta misma carpeta (Python+PIL+ffmpeg).

## Principio central
NO es un solo prompt ni un solo clip. Son 4–5 clips cortos de animación 3D IA
(imagen-a-video) + una capa de edición encima que lleva TODO el texto.
El texto nunca se le pide a la IA de video: va en edición, por eso se lee perfecto.

## Paso a paso

### 1. Guion propio primero (~50 s hablados)
- Una sola lección, un solo error del hispanohablante, dos caminos correctos.
- Estructura fija: gancho con el error (0–11 s) → vía 1 con metáfora (11–20 s)
  → vía 2 con metáfora (20–32 s) → error a evitar (32–36 s)
  → conclusión con las dos etiquetas (36–43 s) → pase de abordar (43–52 s).
- Cierre: guardar + practicar en voz alta + próxima lección. Sin promesas garantizadas.

### 2. Personaje de referencia (imagen, antes que cualquier clip)
- Generar UNA imagen: joven 3D estilo Pixar, coleta larga oscura, sudadera naranja,
  pantalón negro, tenis blancos, fondo azul marino.
- Esa imagen es la referencia que se pasa a cada clip. Sin ella la personaje
  cambia en cada escena (ese era el fallo del fundador al intentarlo).
- Guardarla junto al proyecto del video como `personaje-referencia.webp` y reutilizarla en cada clip.

### 3. Clips IA: uno por metáfora, máximo 5 por video
- Clip 1: mapa 3D oscuro (océano azul marino con retícula, continentes turquesa
  planos, país protagonista extruido en naranja), personaje diminuta sobre el país,
  push-in/zoom continuo.
- Clip 2: ruta punteada que la personaje camina (metáfora de FROM / camino).
- Clip 3: perchero de camisetas gigantes de nacionalidades, paneo lateral.
- Clip 4: error (piezas de rompecabezas que no encajan).
- Conclusión: si un clip falla 2 veces por servidor, NO gastar otro clip:
  motion graphics animando la imagen de referencia (zoom + bob + confeti + etiquetas).
- En TODOS los prompts, repetir literal: misma paleta cerrada azul marino/turquesa/
  naranja, luz suave de estudio, sombras blandas, UN solo movimiento de cámara
  suave, sin texto en el clip. La paleta repetida es lo que hace que clips
  separados parezcan una sola pieza.

### 4. Voz KELO
- Voz 1 `avocado_v2:vdc_12430_es_mx`, velocidad normal (en esta prueba 100;
  [REGLAS-VOZ-KELO.md](REGLAS-VOZ-KELO.md) dice 88 — confirmar con el fundador cuál queda fija).
- Sin pitch artificial, sin whoosh/golpes/pitidos, sin silencios largos.
- Cama musical suave reutilizada de la pipeline anterior, bajo la voz.
- Los tiempos de escena se anclan proporcionalmente a la duración REAL de la voz
  grabada (aquí 49.3 s de habla → escenas escaladas a 52 s), no al revés.

### 5. Capa de edición (build.py: Python + PIL dibuja cada fotograma, ffmpeg codifica)
- Logo KELO Academy arriba durante TODO el video.
- Subtítulos karaoke palabra por palabra en el tercio superior: sans gruesa
  redondeada blanca, palabra actual dentro de cajita azul de selección con
  tiradores (como marco de editor), palabras clave en naranja/turquesa.
  Esto crea el ritmo: algo cambia cada 0.3–0.5 s aunque el plano dure 10 s.
- Etiquetas/chips flotantes con pop-in (ease-out cúbico): frase correcta,
  error con X roja y tachado, «¡Siempre con MAYÚSCULA!».
- Barra de progreso + partículas en movimiento continuo: estímulo visual
  constante, cero imagen muerta (regla KELO: algo cada ≤2 s).
- Tarjeta final 2D tipo pase de abordar KELO Academy: ruta (país → New York),
  sello «COMPLETADA», «PRÓXIMA LECCIÓN», guardar/practicar.
- Cortes duros entre escenas, sin transiciones decorativas.
- OJO glifos: ✓/✕/emojis salen como cuadritos con la fuente por defecto;
  dibujar X/check con formas o usar fuente que los tenga (corregido en v2).

### 6. Verificación antes de entregar (obligatoria)
- ffprobe: duración exacta, 1080×1920, 30 FPS.
- Hoja de ~12 fotogramas (1–50 s) revisada visualmente: logo arriba siempre,
  personaje consistente, subtítulos/etiquetas legibles, cero texto deformado.
- Audio: integrado ≈ −17.5 LUFS, true peak ≈ −1.15 dB;
  silencedetect (−40 dB, ≥1 s) sin silencios largos, incluida la cola final.
- Nombre de archivo NUEVO en cada revisión (caché del teléfono: v1→v5).

## Adaptación KELO vs original
Misma estructura/formato, guion propio, ejemplo de su audiencia
(Dominican Republic en vez de Perú), logo KELO arriba, Voz 1 masculina
(el original usa voz femenina), pase de abordar KELO.
