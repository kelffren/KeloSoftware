# KELO Call — laboratorio gratuito

Esta beta de prueba no certifica compatibilidad física ni evaluación fonética. No requiere clave API
ni suscripción. Incluye el paquete de voz local cuando se descarga como artefacto
del workflow KELO Call local voice pilot.

## Desde KELO Academy y KeloLingo (beta HTTPS)
Entra en KeloLingo → Practicar conversación → Iniciar con voz. Autoriza el
micrófono únicamente cuando pulses Hablar. Se usa reconocimiento local si está
disponible; si no, se prepara Vosk (~47 MB). El botón Iniciar llamada permite
practicar sin instalar reconocimiento. El enlace de regreso mantiene el flujo
interno. En iPhone/Android comprobar permisos, la descarga, modo avión y varias
respuestas humanas; esta prueba física aún no está certificada.

## En Windows / computadora (artefacto ZIP)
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
repite; no se envía audio a servicios remotos. La voz del personaje se generó una vez con Kokoro; el MP3 se reproduce localmente. Si escuchas la voz antigua, vuelve a abrir la práctica estando conectado para actualizar la caché. La calidad de voz sigue pendiente de aceptación humana.
No se certifica pronunciación ni se conecta con un taller real.

## Motor de intenciones v4
En la llamada al mecánico prueba «I got a flat tire» o «my car not working»
(en llamadas independientes). Cualquiera debe avanzar a 1/5 y responder a su
problema. Puedes preguntar «How much to fix it?» antes de explicar la avería,
o solicitar viernes antes de llegar a la cita: la sesión conserva lo entendido.
Si aparece el comportamiento antiguo, vuelve a abrir estando conectado y recarga
para activar v4. No se envía audio/texto a ningún proveedor de IA.
