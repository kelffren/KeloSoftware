# Kelffren en transparente — pack de personaje con canal alfa

Pack del personaje 3D oficial de Kelffren **sin fondo** (canal alfa), generado el
2026-12-10 a petición del fundador: que el personaje se sienta «suelto, no
encerrado en el fondo», como una capa que se pone sobre cualquier pantalla
(login, juegos, KeloLingo o lo que venga), en vez de venir pegado dentro del
rectángulo de un video con la calle de NYC detrás.

El fondo de cada pantalla lo pone la propia pantalla; Kelffren flota encima.
Los chips y textos pueden pasar por detrás o por delante de él, y una sombra
suave bajo los pies lo «apoya» en la interfaz.

## Inventario

- `base/` — el personaje base fijo, recortado del avatar 3D oficial:
  `kelffren-base.png` (maestro) y `kelffren-base.webp`.
- `videos/` — 8 clips animados recortados fotograma a fotograma, cada uno en
  tres archivos:
  - `kelffren-idle-loop-alfa.*` — pose en reposo en **loop nativo** (un ciclo
    completo de respiración que vuelve a la pose inicial; pensado para
    reproducirse en bucle sin que se note el corte).
  - `celebra`, `piensa`, `apura`, `anima`, `triste`, `campeon`, `baile` —
    reacciones.
- `expresiones/` — 24 expresiones fijas en transparente (saludo, guiño, risa,
  fuego, escucha, sorprendido, pulgar, corazón…), en WebP con alfa.
- `manifest.json` — tamaños en bytes de cada clip y lista de expresiones.

## Cómo se usa cada formato

- **WebM con alfa (`.webm`)** — para `<video>` en Chrome/Android y navegadores
  que aceptan VP9 con transparencia:

  ```html
  <video autoplay muted loop playsinline>
    <source src="assets/kelffren-alfa/videos/kelffren-idle-loop-alfa.webm" type="video/webm">
  </video>
  ```

- **WebP animado con alfa (`-alfa.webp`)** — fallback para Safari/iOS, que no
  reproduce WebM con alfa: se usa como `<img>` (o como fuente alternativa) y
  conserva la transparencia y la animación.
- **Póster (`-poster.png`)** — primer fotograma en transparente: imagen fija
  mientras carga el video, o sustituto si el video no puede reproducirse.
- **Base y expresiones (`.webp` / `.png`)** — imagen fija con alfa, lista para
  `<img>` sobre cualquier fondo.

## Variantes ligeras y estado

- `videos-lite/` — WebP animado con alfa de 320px a 12fps (idle-loop a
  8fps: respira despacio) + póster lite de 320px. Es lo que se sirve en
  Safari/iOS; los WebP máster de `videos/` (1,5–3,7 MB) no se sirven en
  pantallas.
- `expresiones-lite/` — expresiones de 360px para el compañero de los juegos.

**Conectado el 2026-12-10** a login, KeloLingo, Word Rush y Time Rush:
WebM con alfa en Chrome/Android, WebP lite como `<img>` en Safari/iOS
(Safari no renderiza el alfa en `<video>`), póster lite de respaldo y de
reduced-motion, precarga solo del idle y reacciones bajo demanda. Los mp4
con fondo de `site/assets/` quedan en el repo sin referenciar.
