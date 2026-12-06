# KELO Call — laboratorio gratuito

Este paquete de pruebas NO es un despliegue de producción. No requiere clave API
ni suscripción. Incluye el paquete de voz local cuando se descarga como artefacto
del workflow KELO Call local voice pilot.

## En Windows / computadora
1. Extrae el ZIP en una carpeta. Instala Python 3 si no está disponible.
2. Abre una terminal en la carpeta que contiene index.html.
3. Ejecuta `python -m http.server 8873 --bind 127.0.0.1`.
4. Abre http://localhost:8873/ en Chrome o Edge.
5. Pulsa Preparar práctica sin internet y luego Preparar reconocimiento local (Vosk).
6. Inicia llamada, permite micrófono, habla, revisa la transcripción y responde.
7. Desactiva la conexión de red tras preparar los recursos; recarga la página.
   El servidor local debe seguir en funcionamiento. El navegador conserva su caché.

No abras index.html directamente desde el disco: el micrófono, worker y almacenamiento
offline necesitan contexto seguro. Para teléfono físico hace falta servir el piloto
por HTTPS en una prueba autorizada; un servidor HTTP en el portátil no basta.

El diálogo es determinista. Si no reconoce lo que dijiste, corrige el texto o
repite; no se envía audio a servicios remotos. La voz sintética tiene limitaciones.
No se certifica pronunciación ni se conecta con un taller real.
