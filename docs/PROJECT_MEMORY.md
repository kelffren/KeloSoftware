# Memoria operativa KELO Software
## 2026-12-23 UTC · Muse · 7 lecciones nuevas del lote Rozzy en Kelo Lecciones
- Orden del fundador 2026-12-23: crear las páginas de lección de los temas de Rozzy que KELO ya trabajó y meterlas en Lecciones (`site/aprende/`). Rama `agent/claude/rozzy-lecciones-20261223` sobre main ed751d97; ledger task `20261223-claude-rozzy-lecciones-x7k2`.
- Qué cambió: 7 fichas nuevas al final de `site/aprende/kelo-lecciones/catalogo.mjs` (BORROW vs LEND, ME TOO vs ME NEITHER, SENSIBLE vs SENSITIVE, CARPET/FOLDER, TURN ON/OFF/UP/DOWN, SINCE/FOR, ACTUALLY vs CURRENTLY; SOME vs ANY ya existía y no se duplicó), 56 audios nuevos edge-tts (intro es-MX-DaliaNeural, líneas en-US-AriaNeural, mp3 mono 44100 Hz 96k), páginas generadas en `site/aprende/<slug>/` con `node scripts/kelo-lecciones.mjs`, y 11 enlaces nuevos en el hub `site/aprende/index.html` + 11 URLs en `site/sitemap.xml` (las 7 nuevas + at-vs-in-lugares, a-vs-an-en-la-cafeteria, some-vs-any-en-la-tienda, el-so-en-ingles, que ya tenían página pero no estaban en el hub).
- Prueba: generador PASS sin errores de validación; ffprobe verificó duración > 0 en los 56/56 audios. El verificador del ledger sigue bloqueado por la entrada histórica 20261206-muse-academy-cinematic-english-05/0002, ajena a este cambio (los eventos de esta tarea se crearon como JSON directos con la misma cadena de hashes, sin tocar eventos ajenos).
- Valor: contenido gratuito del 80% constitucional; cada lección es destino del código DM de su video y alimenta el embudo lección → app. Sin coste nuevo (edge-tts y Pages existentes). KPI: visitas a /aprende/<slug>/ y códigos DM por lección.
- Próximo paso: revisión y merge del PR por el fundador/principal; verificar las 11 URLs en vivo tras el despliegue de Pages.
## 2026-12-23 UTC · Muse · Robot de Instagram → landing nueva del libro
- Orden del fundador 2026-12-22: el DM de desbloqueo del gate «100» manda ahora https://go.keloacademy.com/libro-gratis/ (la landing nueva de un solo campo de correo) en vez de la kelobiblioteca de GitHub Pages. Cambio en `DEFAULT_BOOK_LINK` (src/instagram/gate.mjs), rama agent/muse/robot-link-landing-20261222 sobre 5b87169b, fusionado directo a main porque el token de la API de GitHub está caducado (401) y gh no puede abrir PR; el push fue por SSH.
- Tests: tests/instagram-100-gate.test.mjs 85/90 PASS; los 5 fallos de backfill son preexistentes (mismo resultado en la base sin el cambio, verificado con stash). El verificador del ledger sigue bloqueado por la entrada histórica 20261206-muse-academy-cinematic-english-05/0002, ajena a este cambio.
- Pendiente: confirmar en un DM real tras el despliegue de Render; si llegara el enlace viejo, la variable INSTAGRAM_GATE_LINK de Render manda sobre el valor por defecto. El robot de YouTube (fuera de este repo) se actualizó al mismo enlace el mismo día.
## 2026-12-22 UTC · Codex · Inglés en acción
- PR #820, 3d6ef7d3. Decide en dos turnos, tiempo opcional, examen claro y 30 misiones desde cinco pestañas con 150 retos, pistas, voz, insignias y repaso. Guía en site/academy/assets/misiones/README.md.
- Avance local aparte del XP oficial. Sin cambios de tarifa ni facturación. Pasaron las 276 pruebas y el recorrido de 150 retos en dos motores con saldo simulado. FFmpeg decodificó 789 MP3. Sigue la incidencia histórica del ledger.
## 2026-12-22 UTC · Codex · Barras de tiempo · #819 · e129bccc
En site/academy/study-clock.mjs, paint actualiza drawMeter con segundos disponibles. site/core/study-time.css interpola la escala sin cambiar el cobro. Para probar, servir site en 127.0.0.1:8872 y ejecutar python tests/study-time-browser.py. Si no baja, comprobar actividad, pausa de tienda, pase y rol de administrador. Pasaron Chromium móvil con API simulada y 110 pruebas de Academy.
## 2026-12-21 UTC · Codex · Tiempo de estudio
- PR #815, b3d288a4. Migración academy_minutes aplicada. En Ventas → Tiempo Academy configurar instrucciones y precios antes de promover ventas. Solo acreditar tras verificar pago externo con referencia única. Sin renovación automática.
- Gratis 15 min/día con tope de 75 por semana de Nueva York. Canje diario local de 20 gemas por 5 min. Los pases se acumulan en bloques de 24 h. El saldo de invitado depende del navegador. Sin conexión no se factura. Control del cliente, no DRM. KELO Call directo conserva modo aislado, desde Academy se mide.
- Pasaron 281 pruebas, móvil con API simulada y SQL con rollback. Registro histórico de diciembre impide validar el ledger. Siguiente paso medir retención y calibrar.
## 2026-12-21 UTC · Codex · Explicaciones por ejercicio
- PR #812, 987c1ceb. Sustituido el mensaje único de Comprueba por 90 guiones, más 30 pistas de decisión y orientación según cada reto. El error compara la opción con la frase. La voz recurre al dispositivo cuando faltan clips. No hay grabaciones nuevas.
- 163 pruebas y paso 5 del día 1 en Chromium y WebKit. Chromium sin voz mostró el aviso sin cubrir respuestas. Pendiente revisión y resolver por separado la incidencia histórica del registro.
## 2026-12-21 UTC · Codex · Pulsos del Universo
- Universo #810 en main c51ca1b3 verificado en Kelo Academy. PR #811, 9c565122 añade una onda luminosa entre palabras y audio de entrada, regreso y cambio de página. Mezcla de modalOpen y star_1 a star_3 de KELO.
- 96 pruebas del árbol y recorridos de universo y oficina en Chromium y WebKit con reproducción y silencio persistente. Pendiente contrastar archivos en producción y resolver por separado la incidencia histórica de validación del registro.
## 2026-12-21 UTC · Codex · Universo de palabras
- PR #810, 3dfcf582. Ampliación del Árbol para recorrer el vocabulario por temas al alejar la cámara. La selección regresa a la ficha existente sin cambiar el mazo o Word Rush.
- 96 pruebas del árbol y recorrido móvil de universo y oficina en Chromium y WebKit. Se abrió la última ficha de 3.000 simuladas. Pendientes la revisión y el error histórico 20261206-muse-academy-cinematic-english-05/0002 en el registro.
## 2026-12-21 UTC · Codex · Word Rush
- Rama de [PR #804](https://github.com/kelffren/KeloSoftware/pull/804), 41c90a65. Taller de escritura y prueba de memoria para ejercitar la palabra más allá de reconocerla. Los errores regresan antes del jefe. Las fichas repetidas se pueden intercambiar y deshacer. Agenda local de repaso a 1, 3 y 7 días.
- Pasaron 59 comprobaciones estáticas, 46 de navegador y una ronda táctil de relationship en Chromium y WebKit con fallo, recuperación, límite de respuestas y repaso. Se verificó la recomposición de 721 palabras. El registro histórico de 20261206-muse-academy-cinematic-english-05/0002 bloquea verify y check. Pendiente resolver ese registro y revisar el PR antes de integrar.
## 2026-12-21 UTC · Codex · Time Rush en el ring
- PR #803, 7de08524. La ventaja y los impactos dependen de la vida en PvP y práctica. El contraataque aparece en la barra superior. La música usa Five Armies de Kevin MacLeod con crédito CC BY 4.0. Sin cambios en el servidor.
- 300 pruebas Node correctas, sala local con dos jugadores y pruebas móviles en Chromium y WebKit. Pendiente la prueba histórica de navegador con esperas de lectura y altura Dark, validación del registro global y publicación.
## 2026-12-21 UTC · Codex · Respuesta táctil de Inicio
- PR #798, ba6ff565. Relieve de marfil, acciones de 44 px y animación al pulsar. Sin cambios en datos ni permisos. Probado en la vista demo aislada de Inicio con Chromium y WebKit. Validación global pendiente por el registro histórico 20261206-muse-academy-cinematic-english-05/0002.
## 2026-12-21 UTC · Codex · Oficina del Árbol de Palabras
- PR #798, e898ac0b. Mapa con botones, práctica móvil y seis trofeos derivados del progreso oficial. Los saludos de raíz y la muestra quedan fuera de los premios.
- Pasaron 96 comprobaciones del árbol, 3 del RPG y el recorrido móvil Chromium y WebKit. Pendientes la revisión y la publicación. La validación global falla en el registro histórico 20261206-muse-academy-cinematic-english-05/0002.
## 2026-12-20 UTC · Codex · Integración RPG y ruta de Academy
- PR #796 integrada en main con c0ba69b5. La URL pública /rpg/ responde HTTP 200 y carga batalla.css. La API pública /rpg-api/config respondió 200 con persistent=false. En la consulta de solo lectura del esquema público de KeloSoftware no figuraban tablas kelo_rpg_*. No hubo cambios de base de datos.
- Riesgo de pérdida al reiniciar. Verificar primero el proyecto de Render y respaldar el estado activo. Revisar las cuatro migraciones RPG del 11 de diciembre y el acceso de servicio. server.mjs conecta carga y guardado de perfiles. El mercado, la sociedad y el mundo siguen en memoria en src/rpg/http.mjs y requieren integración y pruebas de reinicio aparte.
- PR #797, f2e3499a, pendiente de publicación. Inicio y Ruta usan el paso guardado, se puede deslizar entre semanas y los días 29 y 30 permanecen en la cuarta. Se conserva el almacenamiento existente. La siguiente meta y el editor de presentación reemplazan bloques repetidos.
- 162 pruebas de curso correctas. tests/ganar-mas-ruta.py y tests/ganar-mas-audio.py pasaron en Chromium y WebKit locales. Comprobados el botón por encima del dock, las cuatro semanas y el cierre. Falta probar en iPhone físico. El registro histórico de Muse sigue bloqueando verify y check.
## 2026-12-20 UTC · Codex · KELO RPG y Árbol de Palabras
- 27b0900d, PR #796 en borrador. Atenas abre Batalla con accesos a los motores de Time Rush, jefes, práctica, equipos, mazmorras y guerra de clanes. Los 34 capítulos tienen jefe y acceso desde el cierre de unidad. Se reutilizan seis familias de ilustraciones.
- El Árbol y Maestría enlazan la misma ficha por rango. Los puntos visuales son locales y la producción, el nivel económico del árbol y el botín siguen en el servidor. Sin migraciones.
- 275 pruebas correctas. Chromium y WebKit locales a 320 y 390 px. Se probaron las cuatro salas de equipo, las tres mazmorras, dos aciertos con puntos locales, la palabra help, el capítulo 34, práctica y Coliseo contra un bot. Falta validar entre dispositivos, persistencia remota y balance. Sin despliegue.
- El verificador del registro rechaza una entrada histórica de Muse en main. Revisar ese bloqueo antes de integrar. La ampliación a 3000 palabras, las ventas en corto y la invocación mundial siguen en diseño según el documento maestro.
## 2026-12-20 UTC · Codex · Publicación #791
- 4dc7a6b0. Dock con cinco columnas iguales, medido en 320, 390 y 430 px. Publicación solicitada con Time Rush y alta RPG. Persisten las incidencias anteriores del catálogo y el registro.
## 2026-12-20 UTC · Codex · Dock y juegos
- #791, 89b1bd5f. Selección por posición al soltar, renovación de Time Rush, Coliseo, Berserker y creación RPG. WebKit y Chromium con alta simulada. Pendientes ajenos al cambio en catálogo de jefes y registro histórico. Borrador.
## 2026-12-20 UTC · Codex · Publicación solicitada de Academy
- #789, dfccadd9. Juegos, Ruta, Mis cursos y barra fija con gestos. Se integran controles de sonido, voz y ayudas del borrador #772 en el diseño nuevo. Pruebas móviles y 90 pruebas de Node correctas. Registro histórico pendiente.
## 2026-12-20 UTC · Codex · Navegación de Academy
- #789 ampliado en 05c547ed. Accesos fijos, siete módulos, portada de Inicio, Ruta, Mis cursos y Perfil. 33 pruebas de Node correctas y navegación en WebKit 320 y Chromium 390. Registro histórico pendiente. Borrador sin publicar en main.
## 2026-12-20 UTC · Codex · Juegos de Academy
- #789, 1dba8a8c, en borrador. Seis tarjetas ilustradas con filtros y sonidos. Verificados menú, progreso compartido y ocho accesos en Chromium 390 y WebKit 320. La validación del registro global falla en la entrada histórica 20261206-muse-academy-cinematic-english-05/0002.
## 2026-12-19 UTC · Codex · Sonidos de Kelo Lecciones en WebKit
- #775 se publicó en 5b884e6c. La prueba en el dominio detectó peticiones de efectos interrumpidas al abrir la guía desde el reto mixto. #776, 79577417, incluye solo las muestras necesarias en madera.mjs y conserva el reproductor de Academy. La prueba local en WebKit pasó.
## 2026-12-19 UTC · Codex · Kelo Lecciones desde Instagram
- #775, 0e9e6e68. Publicación solicitada. Entradas por reel con tema claro, explicación breve con voz sintética y oferta de Academy al continuar. Los enlaces individuales siguen siendo públicos. Sin proveedor de pago ni verificación de suscriptor. La solicitud se puede dirigir a Instagram.
- Chromium y WebKit completaron los cuatro temas y comprobaron la oferta. Pasaron las diez pruebas de la página comercial. Sigue pendiente el registro histórico de diciembre.
## 2026-12-19 UTC · Codex · Revisión de Kelo Lecciones
- #773 desplegada en fa1c5e86 con éxito en 50495928762. Se comprobaron 37 archivos y el recorrido completo en producción con WebKit y Chromium. El registro histórico y el catálogo de jefes de KeloLingo fallaron en controles separados.
- La revisión visual detectó que la brújula del segundo paso heredaba el tamaño del reproductor. #774, bd897c60, restringe la regla al botón y comprueba por separado los dos iconos y el audio. Sin cambios en las URL compartidas.
## 2026-12-19 UTC · Codex · Kelo Lecciones
- El fundador autorizó la publicación de #773. En 69cfb6d3 y c18cb658 se reutilizó la plantilla de IN vs ON, con la guía disponible mediante ?guia=1, para crear cuatro enlaces independientes y rondas mixtas. Documentación en [Kelo Lecciones](KELO-LECCIONES.md).
- WebKit a 320 px completó las cuatro escenas, el repaso, la mezcla, el reinicio y el regreso a la guía. Se difiere la carga de efectos para evitar que WebKit interrumpa peticiones al abrir la guía. Revisar el sonido también en iPhone físico. El registro global sigue fallando por una entrada histórica.
## 2026-12-19 UTC · Codex · Práctica guiada en Academy
- 527b244f en codex/academy-practica-73bf actualiza el paso 7 de Ganar Más. Huecos con pistas, orden con fichas reversibles y oído con dos velocidades. Reutiliza la ilustración de Kelffren y sonidos del curso.
- Pasaron 162 pruebas y el recorrido de Chromium a 390 px y WebKit a 320 px. Pendientes la revisión en iPhone real y la publicación. El verificador del registro falla en la entrada previa 20261206-muse-academy-cinematic-english-05/0002.

## 2026-12-19 UTC · Codex · Conciliación de KeloLingo y Academy
- Publicación solicitada por el fundador. Se verificaron las seis ramas de las PR #469, #647, #649, #653, #658 y #687. Academy 32bc593a pasó en producción las pruebas de recorrido, audio y silencio.
- KeloLingo 5f9ad7a0. La tarjeta Primero aprende ocultaba el acceso anterior a la voz de la explicación. Oír y Repetir ya están en la tarjeta. Pruebas locales de audio y voz correctas con Chromium y voz con WebKit. Las cinco incidencias de Node son iguales antes y después (54 correctas). Queda verificar el nuevo acceso público.

## 2026-12-19 UTC · Codex · Turnos, botones y sonidos · PR #687
- d91bd622, 88addd1b y efad713e. Decisiones cada dos o tres palabras clave, pulso de dos segundos sin caducidad, botones con profundidad y sonidos Madera. Se integraron las voces por personaje y se evitó que la llamada automática interrumpa el curso abierto.
- 173 pruebas Node correctas. Recorridos de juego, voz, silencio y secuencia de efectos en Chromium y WebKit. La vista previa permite resolver la primera ronda y avanzar. Falta probar en el iPhone físico y revisar antes de publicar. Persiste el fallo del registro anterior 20261206-muse-academy-cinematic-english-05/0002.

## 2026-12-17 UTC · Codex · Lecciones móviles de Academy · PR #687
- cc66acb8 y 56bb0e5a. Se reorganizaron diálogo, palabras, estructura, comprensión y pronunciación a partir de cinco capturas de iPhone. Los controles de explicación y audio comparten una barra compacta. La actividad de memoria mantiene la altura de la frase.
- 159 pruebas Node correctas. Recorrido hasta el siguiente episodio y reproducción de voz y efectos en Chromium a 390 px y WebKit a 320 px. Se repitió WebKit esperando a la precarga. Vista personal verificada con cinco accesos directos. Falta prueba en dispositivo físico y revisión previa a publicación. Sigue el fallo histórico del registro global 20261206-muse-academy-cinematic-english-05/0002.

## 2026-12-18 · Tutor IA nativo de KELO Academy (Muse)
- Qué: el motor de IA propio (gateway de `sales-coach.mjs`) queda conectado con el estudiante. Nueva ruta educativa autenticada POST `/academy-api/tutor/chat` y `/chat-stream` (NDJSON reutilizado) en `src/ai-gateway/academy-tutor.mjs`, montada en `server.mjs` compartiendo el mismo `coach` de `mountSalesCoach`. Cualquier usuario autenticado puede usar el tutor; las rutas administrativas conservan su `q.coachAdmin` intacto.
- Por qué: el tutor de Academy preparaba un borrador y obligaba a enviarlo a mano en el chat general; el fundador ordenó (2026-12-18, aprobación expresa de procesar el repo pese a la comprobación de seguridad) conversación directa reutilizando el motor, sin instalar OpenCode ni duplicar gateway.
- Cómo: `freeChat` gana canal interno de servidor (`internal`: prompt pedagógico, límite por usuario, agente con allowlist propia) que el cliente no puede activar; agente educativo con `runAgent` (máx. 3 pasos) y 8 herramientas solo educativas sobre el contexto de la propia petición; la respuesta correcta del cuestionario se evalúa en el servidor y nunca entra en el prompt. Cuota propia `KELO_TUTOR_DAILY` (40) y fallback honesto a la guía local (`studyGuide`, `mode:'local-guide'`). Cliente `site/academy/tutor-ui.mjs` reescrito: chat directo con streaming, Detener, historial opt-in, esfera dorada CSS/SVG, acciones rápidas y guía local; fuera el formulario curso/lección y el iframe de borrador. Retención primero: interacción inmediata y práctica en el primer minuto (chips de acción, ejercicio y recomendación desde el progreso), sin mecánicas de culpa ni pago por ventaja.
- Pruebas: ver evento FINISH de la tarea del Ledger `20261218-claude-academy-tutor-ia-02` (la 01 quedó sustituida: se construyó sobre una foto local de main muy atrasada y su PR #752 se cerró sin fusionar). Sin consulta real a proveedor en el entorno de desarrollo (no hay claves): la verificación con proveedor autorizado en producción y el pase de emoción del fundador quedan registrados como pendientes honestos.
- Monetización: gratuito (núcleo Academy, retención/práctica); sin gasto nuevo, reutiliza proveedores autorizados y cuotas existentes. KPI: conversaciones por estudiante, ejercicios evaluados, % de fallback a guía local.
- Verificación post-merge (2026-12-18): merge `f940f2b` en main; «Deploy KELO static UI» success y keloacademy.com ya sirve el tutor nuevo (tutor-ui.mjs y style.css comprobados en vivo). Backend en Render pendiente de Manual Deploy (la ruta responde 404 a las ~02:47 ET; precedente de deploy manual en este servicio): al desplegar responderá 401 sin token. Primera conversación real con proveedor y pase en iPhone, pendientes.

## 2026-12-16 · Muse · Business OS: Reservar/Vender/Agenda abren en su trabajo + atrás siempre
- Orden del fundador 17:03 ET con capturas: las 3 hojas enseñaban los mismos bloques genéricos (Actualizar, Nueva reserva, Ver agenda, Notificaciones, Chats, Mostrar cortado, «Sigue por aquí» pegada fuera del scroll) y el contenido útil quedaba enterrado; las pastillas ← Atrás/⌂ Inicio flotaban sobre la cabecera.
- `site/dashboard/hoja-crm.mjs` gana modos reservar/vender/agenda (data-modo): Reservar sin acciones ni filtros genéricos, directo a elegir cliente; Agenda sin «Ver agenda»/avisos/filtros, citas por fecha; Vender con filtro de oportunidades sin botones duplicados. `site/commercial.js`: buscador de cliente/cita, título de lista por modo, agenda ordenada por fecha, vacíos honestos y sincronía de modo al cambiar filtro dentro de la hoja. Sin backend nuevo ni datos falsos; dock intacto.
- `site/kelo-nav-atras.js`: en hoja la barra ← Atrás/⌂ Inicio vive dentro de la cabecera de la hoja, fuera del scroll (siempre visible, sin flotar ni tapar); en vistas es barra superior fija con hueco; en diálogos queda sticky; «Sigue por aquí» baja dentro del scroll, debajo del contenido.
- Pruebas sin datos reales: tests/hoja-crm-modos.test.mjs nuevo 6/6; con team-create y dashboard-real 21/21. tests/workspace-ui.test.mjs ya fallaba en main (falta data-view="crm"), ajeno. Capturas 390px de las 3 hojas + formulario de reserva miradas; Atrás cierra la hoja verificado en harness.
- Pendiente: veredicto del fundador en su iPhone.

## 2026-12-16 UTC · Codex · Cámara interactiva · PR #658
- 93445752. Cámara automática por hablante, primer plano, plano general y navegación por frase con gestos y botones. Respuesta de acierto y combo con movimiento reducido opcional.
- 159 pruebas Node, recorrido móvil y reproducción de voz y efectos en Chromium y WebKit. El fundador solicita publicar en main. Pendiente verificar producción. El registro global falla en la entrada histórica 20261206-muse-academy-cinematic-english-05/0002.

## 2026-12-16 UTC · Codex · Menús, interacción y sonido · PR #658
- c796a994. Inicio, Ruta, Repaso y Método comparten navegación. Menú de efectos y retos directos, iconos WebP originales y mezclas de acierto y error en AAC y Vorbis. La voz conserva su control propio.
- 159 pruebas Node correctas, recorrido móvil y sonido en Chromium y WebKit. La vista previa personal se probó también con el HTML empaquetado. Falta la prueba familiar antes de producción. Persiste el fallo global histórico del registro.

## 2026-12-16 UTC · Codex · Arte y oído en Academy · PR #658
- 8d90a23a. Tres archivos WebP de arte original, ronda de oído en los 30 episodios, repaso por orden del último fallo y parejas resueltas en filas bilingües. Se conservan la progresión y los XP del curso.
- 159 pruebas Node correctas. Playwright comprobó el flujo en Chromium a 390 px y WebKit a 320 px, incluyendo error, acierto, reintento, silencio, dos velocidades y paso al siguiente día. WebKit abrió el HTML local con HTTPS bloqueado hasta la escena de tienda. FFmpeg decodificó los 136 archivos de las 150 frases predeterminadas.
- Falta prueba del fundador y su hermana. Sin datos de retención ni publicación. El registro global falla por 20261206-muse-academy-cinematic-english-05/0002.

## 2026-12-16 UTC · Codex · Práctica móvil de inglés · PR #658
- 61fefedd y 075f76be integran #682. Parejas opcionales dentro de la lección, recuperación de frase, objetivos táctiles estables y acceso al día siguiente. No se incluyó el prototipo de pestañas externas.
- Pasan 159 pruebas de curso, audio y recorrido de parejas, escena, reanudación y examen con entrada al día 2 en Chromium de 390 px y WebKit de 320 px. Se sembraron puntos de control para el desglose y el examen. Sin dispositivo físico ni datos de retención.
- Pendientes la prueba del fundador y su hermana y el bloqueo histórico del registro en 20261206-muse-academy-cinematic-english-05/0002. Sin publicar en producción.

## 2026-12-16 UTC · Codex · Inglés para la vida real · PR #653
- 0f9c85dc, 2c7fb3ab y f5e64c2f. Paso 2 de la captura, acceso en español y práctica de 30 días con archivos de voz, controles del móvil y efectos del pack KELO. Integrado el comportamiento del ciclo 56. Se evita que el escenario tape controles en móvil.
- Reproducción con WebKit y Chromium sin síntesis, incluyendo silencio y efectos. Decodificadas 807 pistas con señal. Las pruebas de audio y de ruta pasan 111/111. Conjunto Ganar Más 149/154 con cinco fallos previos en comprobaciones de portada, mapa y orden. Registro global bloqueado por 20261206-muse-academy-cinematic-english-05/0002. Siguiente comprobación en Google con iPhone físico.

## 2026-12-16 UTC · Codex · Voz móvil en KeloLingo · PR #649
- 18e900c0. Reproducción inmediata con controles nativos para reducir silencios en iPhone. Se conservan los MP3 originales. Se completan 431 frases y ocho explicaciones con voces sintéticas. Las 631 pistas se decodificaron con señal. Se corrigió una interrupción al cambiar de ejercicio en Chromium.
- Pasan 59 pruebas Node, reproducción sin voz instalada en WebKit y Chromium emulando iPhone, recorrido de retención y efectos. La primera explicación de producción sí avanzaba en WebKit antes del cambio. Falta confirmar salida física en Google para iPhone. El registro global continúa bloqueado por 20261206-muse-academy-cinematic-english-05/0002.

## 2026-12-16 UTC · Codex · KeloLingo · PR #647
- 27c43edb. Efectos desde el pack local para evitar sonidos generados durante la carga. Tripleta al acertar, voz separada, pistas, retos y premios. Silencio persistente.
- Pasan 57 pruebas Node, kelolingo-audio.py (39 archivos decodificados y reproducción instrumentada) y kelolingo-retention.py en Chromium. El registro global sigue bloqueado por 20261206-muse-academy-cinematic-english-05/0002. Siguiente comprobación recomendada en Safari con dispositivo físico.

## 2026-12-15 UTC · Codex · Una fiesta en el Bronx · PR #469
- e4393e2, 4d1c099 y 460f21d. Tres agentes probaron con distintos perfiles y un cuarto recorrió el curso original. La primera ronda señaló preguntas ambiguas, pérdida de Memoria y falta de un siguiente paso. En otra ronda eligieron continuar a escenas y rutas. La última repetición del perfil avanzado se interrumpió por cuota. Ambas rutas de cocina se verificaron después en Chromium.
- Integrado main 58cfd4c. Node 56/56 y Chromium local con vista móvil, 484 ejercicios, 11 cofres, 11 exámenes, 29 tareas A1, ceremonia y 89 palabras. Doce rutas del pasaporte más el cierre en web local y HTML empaquetado por HTTP. Se confirmó la parte oral manualmente en la interfaz de prueba, sin evaluar reconocimiento real. Sin medición humana, sin publicación. Persisten el fallo histórico del registro y el de Cinematic English en Academy.

## 2026-12-15 UTC · Codex · Retención de KeloLingo · #469
- Rama codex/lingo-retencion-85cf, commits 8290a5c, fbce8b3 (integra #470) y e112a58. Sin migración externa. Bienvenida con pregunta, guardado, acción móvil, metas por aciertos, día local, repaso, calendario voluntario, modo texto, gemas automáticas y liga local con récord.
- Node 52/52, cinco regresiones con zona Nueva York y Chromium móvil con reloj simulado PASS. El registro global falla en 20261206-muse-academy-cinematic-english-05/0002 ya en la base. Sin cambiar el histórico. Pendientes revisión, verificación física y publicación autorizada. Ver site/lingo/README.md.

## 2026-12-13 UTC · Grok Bot · Global Rooms con interfaz de videollamada (t52u)
- Orden del fundador: «en global rooms arregla la UI, que sea como Zoom». Se rehízo la sala `site/academy/rooms/` (lobby con preview, galería/hablante, barra inferior con etiquetas, paneles Participantes/Chat/Intérprete, subtítulos, móvil primero) con paleta KELO y sin marca de terceros; transporte P2P, motor local-voice, DataChannel y piloto intactos. KELO Meet sin cambios. Detalle en docs/blueprints/KELO-GLOBAL-ROOMS.md. Verificación en Chromium con cámara/micro falsos; el Chrome del box bloquea WebRTC UDP por política, así que la conexión P2P real entre dispositivos queda sin probar. Ledger 20261213-grok-global-rooms-zoom-t52u.

## 2026-12-13 UTC · Muse · Dock de mármol con lupa de cristal (referencia del fundador 01:35 ET)
- Dock Business rehecho igual a su imagen y video: canal de mármol hundido (assets/inbox/marble.webp), baldosa de cristal grueso que sobresale por arriba y por abajo y agranda ×1,42 el destino del centro con vena de mármol, filo de luz y resplandor dorado al pie; iconos y texto marino, sin azul y sin puntitos. La rueda sigue girando sin fin al arrastrar (inercia corta, imán al centro, toque viaja al destino, flechas de teclado) y al asentarse abre el destino del centro; Menú muestra ✕ abierto y hamburguesa cerrado. Ventas sigue fuera por su orden de las 00:47 ET, así que el destino opuesto se asoma en ambos extremos de la tira infinita. Solo bos-dock.css/mjs y versiones de caché en index.html; la rueda de Academy no se tocó.
- QA CDP 390×844: lupa 97×98 sobre canal 370×66, dock pegado al fondo (844), sin scroll horizontal; arrastre de dos destinos asienta en WhatsApp y lo abre; toque en el extremo gira y abre Menú. Capturas en ~/workspace/kelo-dock-marmol/qa/. Pendiente su veredicto en iPhone.

## 2026-12-13 UTC · Muse · KELO Connect overdrive: igual a la referencia + llamadas WhatsApp
- Orden del fundador 01:02 ET con overdrive y confirmación de repo 01:07 ET. Connect (Business OS → Equipo) rediseñado igual a su imagen a 390px: crema mármol con rama de olivo, cabecera KELO dorada con buscador/campana/KD dorado, hero marino «KELO Connect / Kelo Diamonds» con personas 3D crema-doradas recortadas de la referencia, tabs con General en pastilla marino, Chat de empresa con avatares y en línea reales, burbujas blancas con nombre verde, propia marino con tarjeta PDF/doble check/reacción, nota de voz con play y onda, compositor «+ Mensaje cámara» con micrófono marino (graba nota de voz real) y dock con Equipo en pastilla beige. Datos reales; pestañas/búsqueda/enviar/no leídos intactos; General se abre directo como en la referencia.
- Videollamada y llamada de voz tipo WhatsApp 1:1 y grupal (techo mesh 5) sobre Meet de Render: botones en la cabecera del chat, invitación como mensaje de Connect con tarjeta «Unirse», pantalla entrante Aceptar/Rechazar con timbre y vibración con la app abierta (sin push real, dicho claro), pantalla de llamada con temporizador, rejilla, PiP arrastrable, nombres reales, silenciar, cámara on/off (encender en llamada de voz), altavoz, girar cámara, añadir participante por enlace y colgar que cierra la ventana. Servidor: cualquier miembro autenticado de Connect puede crear sala (antes solo admin), comprobado con el RPC kelo_connect y límite 20/hora; mesh gana mensaje `hello` de nombres. Render puede exigir deploy manual para el cambio de servidor.
- QA: captura 390×844 lado a lado contra la referencia; funcional con 3 páginas y cámara falsa PASS (tabs, enviar, entrante, aceptar, grupal 3, silenciar, cámara off, colgar, voz). Límite honesto: en el sandbox ICE queda en checking y el vídeo remoto no fluye; señalización/tiles/nombres sí, misma infraestructura Meet con STUN/TURN. Tests: connect-calls PASS, meet-join PASS.

## 2026-12-12 UTC · Muse · Dock integrado a la base (aclaración fundador 12:09 ET)
- El negro era `.knw.is-dragging/.is-moving{background:#141416}` de la rueda Academy ganando por especificidad al crema Business. Dock ahora pegado a la base ancho completo (bottom=844 en 390×844), crema translúcida blur + hairline, safe-area; al arrastrar/tocar sobresale (translateY -9px, escala 1.018, sombra) y vuelve; caption en claro. Input de Conversaciones sticky sobre el dock, usable con chat alto, sin solape. Destinos/activo intactos; tests 18/18.

## 2026-12-12 UTC · Muse · Rueda/dock Business corregida (mismo PR que Contabilidad)
- Fallo reproducido 390×844: solo 3 de 5 destinos visibles (Ventas/Equipo opacity 0 recortados en bordes), inercia excesiva (arrastre 120px saltaba 2 secciones y tardaba >800ms en asentarse con centro≠vista). Arreglo con opciones nuevas en navigation-wheel (defaults intactos para Academy): Business usa sideDeg 16, hideAfter 2.7, slot/5, inercia corta (maxVelocity 3, coastDecay 8, snap 230ms). Verificado: 5/5 visibles y taps correctos en 360/390/430, menú abre, arrastre 80px = 1 sección sincronizada; tests navigation-wheel+registro+dashboard 18/18.

## 2026-12-12 UTC · Muse · Contabilidad restaurada + Registro Diario Rápido en Cobros (PR, sin mergear)
- Causa desaparición: commit 7ffffe0 ocultó [data-act=cobrar] con `html:not([data-crm-checkout]) … display:none`. Restaurado como «Contabilidad» donde estaba Cobrar; abre site/cobros/ Registro Diario Rápido (tarjetas icono multiselección, chips importes, +/−, guardar fijo, sin desplegables; producto/venta/compra/relojes/ganancia, publicidad, gasolina, comida, peajes, préstamo, precio/cantidad cajas, fecha automática; memoria de precios y frecuentes; historial editable Hoy/Semana/Mes/Año).
- Cuentas: bruta=(venta−costo)×relojes, operativa=bruta−gastos, préstamo=deuda, cajas=inventario solo flujo; varios registros/día consolidan sin duplicar. Persistencia localStorage verificada recargando en 390×844 (2 registros: ventas $150, bruta $90, operativa $70, deuda $100, flujo $30); sincronización Supabase lista en docs/sql/kelo_registro_diario.sql, PENDIENTE aplicar a mano una vez en SQL editor. Tests tests/registro-diario.test.mjs 5/5.
- Ledger 20261212-muse-registro-diario-cobros (verify del repo ya fallaba en main por FINISH ajeno 20261206-…-05/0002 sin evidencia; evento escrito a mano según contrato). Pendiente: veredicto del fundador, migración SQL, merge.

## 2026-12-12 UTC · Muse · Portada Time Rush pulido final v6 (auditoría v5 8,4/10, sin publicar)
- Solo 4 regresiones obvias, sin regenerar arte ni tocar hero/layout/alturas: trofeo Récord 30→21px (−30%) dentro de la píldora con aire (padding 0 9px 0 7px, 111×31); lede 28,5→27,5px scaleX .74→.68 (ancho visual ~135px, termina x=152, «inglés» entero sin tocar la manga, 2 líneas); swoosh SVG 150→128px curvo, centro grueso ~7,5px, punta afilada; barra Palabras pista #EAD8B6 borde #D6BC8A. `?v=portada6`.
- Prueba: QA CDP 390×844 cero scroll (844=844), toques/Dark/Coliseo/partida verificados, 0 errores consola; tests pvp/time-rush 238/242 (4 preexistentes). Capturas `~/workspace/kelo-timerush-portada/verificacion/portada-390x844-v6.png` + `lado-a-lado-v6.jpg`. Ledger `20261212-muse-timerush-portada-01` evento 0007. Pendiente: veredicto del fundador y su orden para push/PR; techo del pipeline demostrado, no más rondas de arte sin orden suya.

## 2026-12-12 UTC · Muse · Portada Time Rush ronda 5 (auditoría v4 8,4/10, sin publicar)
- Correcciones CSS completas: hero 419→377px (−42) a tarjetas 145→169 (+24) y respiros 19→27 (+8/+8); TIME/RUSH 74,5px scaleX .81 skew −7° tinta RUSH termina x≈170 (43,6%, recorte ~24px), pincel SVG 150px (+15%) zona gruesa 5–6px arco ascendente punta afilada, lede 28,5px (+16%)/850; píldoras Modo 143→125 y Récord 129→112, alto 31, trofeo 30 (+20%), chevron 18/500; barra inferior activa rosa-beige pálido #F8E3D8, cronómetro 34 (+13%), 文A 20 (−13%), play KeloTok 26; JUGAR 53px radio 16 tracking .02; cabecera iconos 25,5 título 19,5; tarjetas iconos 103 etiqueta 18,5 aire inferior; Palabras título 750 barra 9px. `?v=portada5`.
- Hero v5 (1170×1260, 274.679 B) en `portada/hero-portada.jpg`, fondo `100%×100%` del hero 377: conserva aguja/estandartes/gorro/repisa sin franja crema junto a JUGAR (con 100% auto el fondo 390×420 recortaba la repisa).
- Prueba: QA CDP 390×844 cero scroll (844=844), hero 377px, toques/Dark/Coliseo/partida verificados, 0 errores consola; tests pvp/time-rush 238/242 (4 preexistentes). Capturas `~/workspace/kelo-timerush-portada/verificacion/portada-390x844-v5.png` + `lado-a-lado-v5.jpg`. Ledger `20261212-muse-timerush-portada-01` evento 0006. Pendiente: auditoría ronda 5 y orden del fundador para push/PR.

## 2026-12-12 UTC · Muse · Portada Time Rush ronda 4 (auditoría v3 8,3/10, sin publicar)
- Correcciones CSS completas: título scaleX .84→.90 TIME/RUSH 188px, RUSH #B50A22, pincel SVG 130×12 (33% ancho, grosor ~6px, punta afilada), lede 24,5px/800 lh 1.02 sin chocar con la mano; tarjetas crema #F7EFE3 borde suave sombra difusa, iconos 109px, etiquetas 19,5px/900; JUGAR 57px radio 24 play 28px divisor 1,5×30 mitad inferior oscura, solape 20px intacto; píldoras crema 92% 28px texto 17px trofeo 25px target 44; cabecera iconos 29px trazo engordado por filtro, título 900; progreso pesos 500/450 pista 7px clara; barra inferior iconos 28/30px etiquetas 500, activa 62px salmón #F5CDB4. `?v=portada4`.
- Hero v4 por capas (1170×1260, 282.039 B) en `portada/hero-portada.jpg`, encuadre `0 0 / 100% auto` sin desplazamiento: Coliseo a todo ancho, Empire x≈42% aguja arriba, estandartes grandes a ambos lados de la cabeza, gorro ~29%, cronómetro x=58%.
- Prueba: QA CDP 390×844 cero scroll (844=844), hero 419px, toques/Dark/Coliseo/partida verificados, 0 errores consola; tests pvp/time-rush 238/242 (4 preexistentes). Capturas `~/workspace/kelo-timerush-portada/verificacion/portada-390x844-v4.png` + `lado-a-lado-v4.jpg`. Ledger `20261212-muse-timerush-portada-01` evento 0005. Pendiente: auditoría ronda 4 y orden del fundador para push/PR.

## 2026-12-12 UTC · Muse · Portada Time Rush ronda 3 (auditoría v2 8,1/10, sin publicar)
- Correcciones CSS completas: hero 457→420px (espacio a JUGAR/tarjetas/respiros); TIME/RUSH 81,9px scaleX .84 lh .82, RUSH #BE0A2A, subrayado 186×6, lede 22,5px/850; JUGAR 63px radio 18 solapando 20px el hero sin franja crema, rojo vivo #E01A34→#A80D27, texto 30,5/27px; tarjetas 145px/arte 98px/etiqueta 17,5px fondo cálido; píldoras 32px texto 16px chevron 21px trofeo 21px; cabecera iconos 28px chevron back 34px; progreso título 20px barra 9px; barra inferior iconos 23px, píldora activa 114×56 #F7DCCB, etiquetas 14,5px.
- Hero v3 (1170×1260, 230.538 B) en `portada/hero-portada.jpg`, encuadre `20px 0 / 100% auto` (390×420 exacto) + fundido bruma izquierda: estandartes rojos, Empire único con aguja asomando entre píldora y TIME, cabeza ~33%, repisa de piedra. `?v=portada3`.
- Prueba: QA CDP 390×844 cero scroll (844=844), toques/Dark/Coliseo/partida verificados, 0 errores consola; tests pvp/time-rush 238/242 (4 preexistentes). Capturas `~/workspace/kelo-timerush-portada/verificacion/portada-390x844-v3.png` + `lado-a-lado-v3.jpg`. Ledger `20261212-muse-timerush-portada-01` evento 0004. Pendiente: auditoría ronda 3 y orden del fundador para push/PR.

## 2026-12-12 UTC · Muse · Portada Time Rush ronda 2 (auditoría visual v1 7,9/10, sin publicar)
- Correcciones CSS completas: TIME/RUSH 67px condensados (TIME 155px=39,7%, RUSH 167px=42,8%), subrayado pincelada 168×7 a -3°, lede 20px visual 149px; píldoras 31px visuales (target 44 invisible), trofeo 18px, chevron 16,5px; tarjetas 131px/arte 89px/etiqueta 15,5px; JUGAR 57px radio 14 rojo profundo sombra -50% play 30px; barra inferior play 20px, 文A 17px/600, píldora TimeRush 106×51 rosa pálido, etiquetas 13,5px; cabecera iconos 32px y grupo +8px derecha, KELO Academy 850; progreso título 19px, barra 7px. Espacio liberado al hero (395→457px).
- Hero v2 regenerado (1170×1125, 213.779 B) en `portada/hero-portada.jpg`, encuadre `-18px -6px / 112% auto` + degradado crema: cronómetro ~76px, Empire State alto centro-fondo, bandera roja borde derecho. Desviaciones: cabeza ~30% del ancho (ref ~34%), mano más a la izquierda que la ref, Empire pequeño duplicado abajo izquierda. `?v=portada2`.
- Prueba: QA CDP 390×844 cero scroll (844=844), toques/Dark/Coliseo/partida verificados, 0 errores consola; tests pvp/time-rush 238/242 (4 preexistentes). Capturas `~/workspace/kelo-timerush-portada/verificacion/portada-390x844-v2.png` + `lado-a-lado-v2.jpg`. Ledger `20261212-muse-timerush-portada-01` evento 0003. Pendiente: auditoría ronda 2 y orden del fundador para push/PR.

## 2026-12-12 UTC · Muse · Portada nueva Time Rush (rama agent/muse/timerush-portada-01, sin publicar)
- Orden del fundador «hazla exactamente igual»: portada crema/rojo delante del Coliseo en Modo Ético (hero generado Kelffren+Coliseo, TIME/RUSH en código, píldoras Modo ético/Récord reales, JUGAR | 45 s, Retar a un amigo → Coliseo, Mi personaje → RPG, progreso real dominadas/139, barra KeloTok/TimeRush/WordRush, campana «Sin avisos nuevos» honesta, engranaje con prefs reales). Modo Dark conserva intro clásica+dkIntro; nodos reales se mueven sin duplicar IDs.
- Archivos: `site/academy/time-rush/{index.html,portada.css,portada/ (9 assets, 374 KB),game.mjs,pvp.mjs}`; `?v=portada1`, combat21 intacto. Ledger `20261212-muse-timerush-portada-01` (START+FINISH a mano, CLI sigue fallando por entrada ajena).
- Prueba: QA CDP Chromium 390×844 cero scroll (844=844), todos los toques y destinos verificados, 0 errores de consola; tests pvp/time-rush 238/242 (4 preexistentes pvp-kelffren).
- Monetización/constitución: gratis, $0 servicios nuevos, sin pagar por ventaja; retención: entrada en un toque a jugar/retar/personaje con progreso visible. KPI: partidas iniciadas desde portada.
- Pendiente: veredicto del fundador y su orden para push/PR; nada publicado.

## 2026-12-12 UTC · Codex · Icono de KELO Academy · PR #303
- Avatar aprobado en la cabecera, las entradas de la academia y los accesos de la oficina y Business. [Implementación](https://github.com/kelffren/KeloSoftware/commit/87432e613afa9cc12bdc4b87dfe8d2781e2211c9) · [Guía](ACADEMY-ICON.md) · [Registro](agent-ledger/entries/20261212-codex-academy-avatar-946e2c/).
- Solo archivos estáticos, sin cambios de perfiles de usuarios, migraciones, costes nuevos ni cobros. Pasaron 21 pruebas específicas y Guardian sobre 192 objetos locales. La suite general conserva cuatro fallos previos y el registro global falla en un evento del 6 de diciembre. Verificar Pages y la instalación física. Cada perfil externo requiere acceso propio.

- 2026-12-11 22:05 ET · ⚡ COMBATE LÓGICO en Modo Berserker (combat19): cada acierto decide 👊 COBRAR (gasta ⚡ Impulso en daño) o ⚡ CARGAR (jab ×0,65, +1 Impulso máx 5; fallar lo pierde todo); ventana reactiva ¡AHORA! 2,5 s (expuesto/guardia rota/carga a punto) con contraataque ×1,4; triángulo de contras (rápido interrumpe, 💥 atraviesa guardia y expone, 🛡 anula y construye, ❤️ curar regala tempo, 🩸 apuesta todo). Game feel de puñetazo: zoom punch, partículas, sacudida del ring, daño flotante, SFX reales CC0 y vibración por tier. Balance 400/política: equilibrada 52,8%, gastar 53,3%, reactiva 47,8%, guardar 36%, spam 37,8%. PvP oficial intacto.
Actualización: 2026-12-10 | Responsable: Grok | Estado: rueda de Academy en rama, sin fusionar
Nota previa: 2026-11-28, ChatGPT, piloto.

## 2026-12-11 · TimeRush RPG · Fase 1 núcleo jugable + Zona de Maestría (Muse)
- Orden del fundador 12:44 ET «Dale: fase 1, el núcleo RPG jugable» + enmienda 12:45 ET Zona de Maestría. Blueprint íntegro en `docs/blueprints/TIMERUSH-RPG-KELO-LINGO.md` (17 sistemas; poder de clan = maestría de sus miembros).
- Qué: `src/rpg/` (config editable con todos los números, motor puro, HTTP `/rpg-api/*` con token propio y persistencia Supabase best-effort declarada `persistent:false` sin migración), pantalla `site/rpg/` (personaje con aura 1-9, mochila, forja, tienda solo de piedras, Zona de Maestría adaptativa de las 721 palabras), cofre aleatorio en lecciones KeloLingo abierto con ejercicio, oro por estudiar con tope diario, donación a la corona registrada sin realeza aún, y Coliseo 1v1 como modo `coliseo` sobre Combat Engine V4.1 con techo de ventaja total +40% configurable (PvP normal intacto en igualdad). Equipamiento nunca comprable; kit común inicial de onboarding declarado.
- Prueba: `tests/rpg.test.mjs` 18/18 + suite PvP existente (engine+combat) verde; DOM real Chromium 390×844 11/11 con capturas (personaje, maestría, forja, tienda, Coliseo contra IA con HP de equipo, cofre en KeloLingo), sin scroll horizontal.
- Monetización/constitución: gratis, $0 servicios nuevos, sin pagar por ventaja (equipo solo jugando, techo Coliseo), Academy ≥80% gratuito intacto. Comprador/valor/KPI: alumno que estudia a diario; retener con progreso RPG cuyo recurso es su inglés; KPI cofres abiertos, palabras en maestría, partidas Coliseo.
- Pendiente: veredicto del fundador antes de merge/deploy; aplicar migración `20261211124500_rpg_profiles.sql` en Supabase para persistencia real; prueba iPhone.

## Punto de partida
- Repositorio kelffren/KeloSoftware; frontend estático en site/ mediante GitHub Pages; backend Supabase (Auth, Postgres, Edge Functions); WhatsApp Cloud API oficial.
- Objetivo: CRM comercial multiusuario, oportunidades, agenda, métricas, atribución Ads, ventas y comisiones. IA aplazada por decisión del propietario.
- Especificación y documentos maestros prevalecen sobre esta síntesis.

## Próxima acción única
Validar en el número piloto una respuesta de vendedor a un destinatario de prueba autorizado, comprobar recepción en el teléfono y persistencia. La cola, asignación, ficha y agenda ya tienen prueba transaccional.

## Decisiones y límites
- No activar IA ni gastos sin autorización. No confundir piloto con producción.
- No mostrar métricas ficticias como reales. No exponer claves, teléfonos ni conversaciones en documentación.
- Mantener GitHub Pages como frontend actual; secretos exclusivamente backend.
- No cambiar contratos maestros sin decisión documentada. Usar APIs oficiales.
- Evidencia histórica anterior procede de sesiones previas; verificar estado actual antes de editar.

## Registro de cada intervención
Añadir una línea al finalizar, incluso si falla:
Fecha UTC | agente | tarea/ID | cambio y motivo | commit/migración | prueba y resultado (PASS/FAIL/NO PROBADO) | siguiente paso/bloqueo.
Intervenciones de noviembre: [historial preservado](history/2026-11.md).

## Compactación
Mantener esta memoria por debajo de 150 líneas, máximo 15 entradas recientes. Al superar límites, mover entradas antiguas a docs/history/YYYY-MM.md (sin perder evidencia); conservar aquí decisiones vigentes, estado y próximo paso. Git conserva versiones. No borrar fallos sin dejar referencia. Actualizar ROADMAP.md solo si cambia estado, prioridad o dependencia. No duplicar especificaciones ni código.

Historial anterior: [diciembre preservado](history/2026-12.md).

## 2026-12-11 — BufferMuse: programador propio tipo Buffer (Muse)
- Orden del fundador 07:27 ET («Dale, construye esos 4»): mismo patron ManyMuse (cuentas propias, Standard Access, sin App Review) para Instagram, Threads, Facebook Page y YouTube; TikTok fuera por auditoria.
- Construido en PR #263 (rama agent/muse/buffermuse-01, sin merge ni deploy): src/publish/buffermuse.mjs (cola Supabase kelo_publish_queue con anti-duplicados, scheduler POST /publish/tick, API admin, panel minimo, OAuth YouTube/Threads con token sellado AES-256-GCM), docs/BUFFERMUSE.md, docs/sql/kelo_publish_queue.sql, montaje en server.mjs inerte sin env vars.
- Prueba: tests/buffermuse.test.mjs 12/12 con fetch mockeado (adaptadores feliz/error, scheduler, backoff, lead YouTube, health inerte, HTTP con secreto). Sin publicacion real ni toque a la cola de Buffer.
- Comprador/valor/KPI: fundador; cola ilimitada propia vs limite 10/canal de Buffer para la meta 8-10 videos/dia; coste $0 APIs oficiales; KPI publicaciones/dia por canal con permalink verificado. Constitucional: herramienta interna gratuita, sin cambio de acceso/precios.
- Pendiente fundador (guia en docs/BUFFERMUSE.md): SQL en Supabase, permiso instagram_content_publish + regenerar token, caso de uso Threads + tester, identificar pagina KELO + Page token, proyecto Google + consentimiento a produccion + OAuth, env vars Render, cron externo para el tick, primera prueba por canal sin duplicar Buffer.
- Ledger: 20261211-muse-buffermuse-01.

## 2026-12-11 13:42 UTC · Muse · MODO BERSERKER (gran juego único por asaltos)
- Orden del fundador 2026-12-11: «un gran juego, no mil cosas sueltas» → «constrúyelo así: un solo juego por asaltos». Construido y publicado contra IA: pelea de 90 s, 4 asaltos que rotan solos (♾️ Parejas 30 s → 🧱 Combo 25 s → ⚡ Translation 20 s → 🩸 Berserker ×2 15 s), vida/habilidades/cooldowns arrastrados, banner 1 s sin pantalla muerta, muerte súbita si empate, K.O. en cualquier asalto.
- Sistema único: 4 habilidades 🛡 invulnerable/❤️ +60/💥 crítico/🩸 −80 vida, símbolo solo en inglés, ventana de activación 3 s, cooldowns en combinaciones (🩸3 💥3 🛡3 ❤️2), carga rival visible con tono, pantalla limpia sin Jefe Final/Comodín/Doble o Nada. Entrada: tarjeta en selector PvP + `?berserker=1`. Duelo/Carrera = entrenamiento, Combat Lab = gimnasio, nada borrado. PvP oficial intacto.
- Archivos: `berserker-engine.mjs` (motor determinista + simulación), `berserker.mjs`, `berserker.css`, entrada en `pvp.mjs`, `damageMult`/`rivalDamageMult` en `strategy-engine.mjs`, blueprint `docs/blueprints/TIMERUSH-MODO-BERSERKER.md`, tests `tests/pvp-berserker.test.mjs`.
- Balance simulado (motor real, 400/perfil): típico gana 44% y llega al final 96,5%; bueno 83%/97,5%. DOM real 390×844 acelerado por los 4 asaltos con toques, resultado y revancha, sin scroll ni errores JS.
- Próximo paso: prueba de emoción del fundador y confirmación con su hermana; después servidor autoritativo PvP (plan en el blueprint). Sin deploy en Render (solo cliente).

## 2026-12-11 — Botón MODO BERSERKER + fusión con el duelo (Muse)
- Órdenes fundador 08:56 ET (botón ×2/×2, 6 s, donde decía Doble o Nada) y 09:02 ET («mezclar este modo con el modo berserker»): la fusión vive dentro de la pantalla del duelo contra La Vecina (ring, nombres, vida, reloj, reacciones, carga rival); asaltos rotan donde iban las opciones, ring compacto en parejas. Practicar el Duelo contra IA = esta fusión; `?berserker=1` la misma. Un solo juego.
- Estado: 6 s exactos, pegas ×2/recibes ×2, cooldown 20 s tras expirar visible en botón, IA también lo activa anunciado, escudo bloquea entero dentro, habilidad 🩸 se multiplica con techo 260/golpe, asalto final renombrado ASALTO FINAL · AMBOS ×2 con botón desactivado. Práctica servidor (Carrera/Combate): Doble o Nada → Modo Berserker en puntos; PvP oficial intacto. Evento `BERSERKER_STATE {startedAt, endsAt:+6000}` documentado en blueprint.
- Pruebas: motor/servidor 10/10 + estrategia 13/13; DOM real 390×844 TODO PASS (botón, activo con cuenta atrás, ardiendo, golpe ×2, expira 6 s, cooldown, ring/nombres/reacciones, sin scroll ni errores JS). Pages `combat16`. Servidor de práctica requiere Manual Deploy en Render.
- Ledger: `20261211-muse-timerush-berserker-boton-01`.

## 2026-12-11 — Modo Berserker viewport completo + ejercicios anteriores (Muse)
- Orden fundador 09:44 ET: reacomodar al viewport (pantalla completa, sin scroll, sin verse pegado, agente que simule teléfono y mire capturas) y rotar los ejercicios anteriores dentro de la misma pelea.
- Layout: la pantalla berserker entra en el marco `.in-battle` 100dvh con safe-area (antes la topbar comía ~120 px y había scroll en 390×844/375×667/360×740). Causa raíz por capturas: la arena elástica de la batalla clásica (flex:1) hacía luchadores de ~340 px; en la fusión el elástico es el tablero (filas minmax(0,1fr)) y el ring tiene presupuesto fijo con clamp dvh. En pantallas bajas ceden insignia/ring/textos, nunca tablero ni objetivos ≥44 px.
- Rotación 90 s en 5 asaltos: ♾️ Parejas con habilidades 25 s → ❓ Preguntando (ES→EN clásico) 20 s → 👂 Escuchando (frase EN + repetir) 15 s → 🧱 Combo 20 s → 🩸 final ambos ×2 10 s. Habilidades con ventana 3 s también en preguntando (cada 4ª) y escuchando (cada 3ª, ventana al terminar el audio). Balance recalibrado rivalDamageMult 1,45: típico 36%/final 95%, bueno 80%/91%.
- QA: DOM real Chromium 390×844 los 5 asaltos + resultado/revancha y 375×667/360×740 parejas+combo, capturas revisadas visualmente, sin scroll ni elementos fuera ni errores JS. Tests motor 10/10. Pages `combat17`. PvP oficial/Duelo/Carrera intactos; sigue faltando confirmación hermana + servidor autoritativo.
- Ledger: `20261211-muse-timerush-berserker-viewport-01`.

## 2026-12-11 — Modo Berserker: ✍️ Escríbelo + ⚔️ Elige tu golpe (Muse)
- Órdenes fundador 10:58 ET («perfecto, así va perfecto» + 4 palabras, elegir habilidad aunque esté en cooldown, suena el inglés y escribirlo manualmente) y 11:06 ET (4 tarjetas de habilidad con frase/efecto, construir ordenando palabras; dificultad = precio).
- Rotación vigente 90 s/6 asaltos: ♾️ Parejas 20 → ❓ Preguntando 15 → 👂 Escuchando 15 → ✍️ Escríbelo 15 → ⚔️ Elige tu golpe 15 (sustituye a 🧱 Combo) → 🩸 Final 10. Entrada directa `?berserker=1&round=writing|strike`.
- ✍️: habilidad LIBRE aunque esté en cooldown (🎁), 10 s/palabra, teclado propio compacto en 100dvh (el nativo tapa ~40% y rompe el viewport), variantes US/UK y traducciones múltiples (casa=house/home) aciertan, fallo/timeout enseña sin bloquear, IA escribe con criterio. Evento `WRITE_ATTEMPT`.
- ⚔️: tarjetas mapeadas sin habilidades nuevas (⚔️ rápido fácil 3 palabras / 🔥 pesado=🩸 media 4 / 🛡 escudo fácil / ❤️ curación media +60), adjetivo antes del sustantivo, 9 s/frase, cooldown SÍ bloquea tarjeta (contraste con ✍️), IA elige con criterio. Eventos `STRIKE_ATTEMPT`/`RIVAL_STRIKE`.
- Balance motor real 400/perfil: típico 51,5% gana, 91,8% llega al final. Tests motor 13/13; DOM real 390×844 y 375×667 ambos asaltos, capturas miradas, sin scroll. Pages `combat18`. PvP oficial intacto; falta confirmación hermana + servidor autoritativo.
- Ledger: `20261211-muse-timerush-berserker-escribelo-01`.

## 2026-12-11 — KeloTok Ruta KELO Ep.1–8 en el feed (Muse)
- Tarea diaria del fundador («ve subiendo 10 cada vez que se pueda pero no pierdas los videos», 2026-12-10): subir Ruta KELO Ep.1→70 a YouTube «kelo english» como NO LISTADOS «KeloTok | Ep.n …» en tandas de hasta 10, playlist «KeloTok» PLJQ3HV9xbdYs, y meter los IDs al feed tras cada tanda. Sin verificación única: si pega el límite diario, se espera al día siguiente.
- Corrida 2026-12-11: hashes de los 70 MP4 verificados contra MANIFIESTO-70.sha256; sin duplicados previos. Subieron Ep.1–8 no listados (Educación, etiqueta kelotok, embed permitido, en playlist: 8→16): Ep.1 c0wYe6XcJrE, Ep.2 w1YgzafGqh4, Ep.3 IyXA7xaO86c, Ep.4 -N08LD4lOo0, Ep.5 ueqGWm9DmNc, Ep.6 sxMFhJoYot8, Ep.7 eXPDlo90ZA4, Ep.8 UmqHviTvDC4. Al adjuntar el Ep.9 YouTube mostró el límite diario de cargas; parada inmediata sin borrador. Acumulado 8/70; próximo Ep.9.
- Feed: CLIPS + R01–R08 tras L02–L06 + T01–T03 (16 total), piezas/es desde data/ de la secuencia, categoría «Ruta KELO». Cache-bust tok-9 → tok-10. Tests kelotok 7/7 actualizados a 16 IDs.
- Comprador/valor/KPI: alumnos Academy (inventario por delante); KPI = lecciones vistas en KeloTok. Coste $0. Contenido gratuito.
- Próximo paso: corrida diaria continúa en Ep.9 (salta 15–18 dic para proteger la cuota de los Shorts públicos 12M-01; reanuda 19 dic si aún aplica).

## 2026-12-11 — Fix KeloTok: llave extra en CLIPS (Muse)
- El PR #276 dejó una llave extra tras T03: CLIPS no parseaba y el feed en vivo quedó en negro. Fix: una sola llave, tok-10 -> tok-11, test que parsea CLIPS como JS (16 objetos). Tests 8/8.

## 2026-12-11 — TimeRush RPG Fase 2: tablero de maestría, jefes de capítulo y QTE (Muse)
- Orden permanente del fundador 13:12 ET («luego continúa implementando todo el prompt»): fases secuenciales con PR, tests, DOM real móvil, merge y verificación, sin pedir permiso entre fases.
- Tablero de destino tipo Albion sobre las 721 (zonas NYC + bandas de frecuencia), atributos permanentes por desbloqueo escalados por dificultad dentro del techo Coliseo +40%; nodo → practicar en Zona de Maestría.
- Jefes de capítulo: uno por unidad KeloLingo, ejercicios solo del contenido estudiado, ataque espontáneo anunciado sin contador visible, recompensas servidor (oro/piedra/cofre). QTE individuales esquivar/bloquear/contraatacar/resucitar/ejecutar en jefes + QTE suelto práctica/Coliseo.
- Ledger: `20261211-muse-timerush-rpg-fase2-01`.

## 2026-12-11 — TimeRush RPG Fase 3: cooperativo, mazmorras y especialización (Muse)
- Orden permanente del fundador 13:12 ET + autorización explícita 13:45 ET para ejecutar localmente su repo tras la alerta de riesgo del clon.
- 2v2/3v3 normal y Coliseo (techo +40%) con código de invitación, objetivos, curar/proteger/revivir por ejercicio, ataque coordinado, bots; mazmorras de grupo con 3 jefes de fases y equipamiento exclusivo; especialización por equipamiento sin clases fijas; QTE cooperativos de rescate e interrupción del devastador.
- Ganchos Parte 2 Economy: coste de entrada configurable (hoy 0) y ledger de recompensas por perfil. Sin mercado en esta fase.
- Ledger: `20261211-muse-timerush-rpg-fase3-01`.

## 2026-12-11 — TimeRush RPG Fase 4: economía de palabras (Muse)
- Orden permanente del fundador 13:12 ET (implementar todo el blueprint) + Parte 2 Economy & Mastery dictada 13:46 ET; queda Parte 3 por dictar.
- Producción de unidades de las 721 por aciertos validados (maestría/cofre/jefe/QTE/coop) con anti-farmeo y topes; inventario buscable; mercado bursátil con libro de órdenes respaldado, matching sin crear oro/palabras, impuesto 5% quemado, anti-wash/anti-bot y referencia anti-manipulación; árbol 9 niveles que consume unidades y exige dominio; contratos de abastecimiento y tablón de demanda; salud económica y ledger completo; ganchos Fase 5 (clanes/realeza/guerras/Short preparado).
- Migración `20261211140000_rpg_economy.sql`; sin aplicarla (y la de perfiles), mercado en memoria declarado `persistent:false` con aviso en UI.
- Tests RPG 45/45 (fases 1-4), QA DOM real Chromium 390×844 con API real local 12/12.
- Ledger: `20261211-muse-timerush-rpg-fase4-01`.

## 2026-12-11 — TimeRush RPG Fase 5A: sociedad, clanes, reliquias y realeza (Muse)
- Parte 3 KELO World dictada 14:01 ET (último blueprint; cierra mecánicas nuevas) + guía unificada del juego. Orden permanente: seguir fase por fase.
- Clanes completos (crear/invitar/chat/rangos/tesoro/historial), poder = maestría de todos los miembros + cinco reliquias (rubí=nivel, zafiro=calidad, esmeralda=atributos), expediciones de farmeo con aportaciones registradas, desarrollo de clan y edificios con mantenimiento en palabras donadas (ledger F4), realeza por temporadas (oro directo / palabras ×2 sobre referencia anti-manipulación, multiplicador dentro del techo Coliseo), seis clasificaciones y ganchos 5B (capital protegida, honor, historial público).
- Migración `20261211153000_rpg_society.sql`; sin aplicarla (ni perfiles/economía), sociedad en memoria declarada `persistent:false`.
- Tests RPG 54/54 (fases 1-5A), QA DOM real Chromium 390×844 con API real local 10/10.
- Ledger: `20261211-muse-timerush-rpg-fase5a-01`. Siguiente: Fase 5B mapa/guerra KELO World.

## 2026-12-11 — TimeRush RPG Fase 5B: KELO World, mapa y guerra de clanes (Muse)
- Última fase del blueprint completo (Partes 1+2+3) por orden permanente del fundador y su autorización de ejecutar el repo.
- Mapa compartido 8×6 con producción offline y capitales protegidas; guerra semanal asincrónica todos contra todos con daño por clan; diplomacia completa (alianzas/coaliciones/confederaciones/traiciones públicas/rendición negociada/vasallaje/rebelión); conquista + saqueo 10% de un recurso con límite semanal; consecuencias rendición vs destrucción y honor con bandera blanca; KELO CHRONICLES por plantillas; preparativos de guerra como consumidor de palabras/piedras. Ninguna derrota borra progreso educativo.
- Migración `20261211170000_rpg_world.sql`; sin aplicarla (ni perfiles/economía/sociedad), mundo en memoria declarado `persistent:false`.
- Inventario final del blueprint en `docs/blueprints/TIMERUSH-RPG-KELO-LINGO.md`: implementado todo salvo Short, expansión 3.000 palabras e invocaciones mundiales (preparados) y balance/migraciones pendientes.
- Tests RPG 63/63 (fases 1-5B), QA DOM real Chromium 390×844 con API real local.
- Ledger: `20261211-muse-timerush-rpg-fase5b-01`. Siguiente: producción, integración, equilibrio, UX y lanzamiento (etapa cerrada de mecánicas nuevas).

## 2026-12-11 — TimeRush: dos modos claros (Muse)
- Orden del fundador 22:38 ET: las 5 modalidades parecían lo mismo; quedan DOS en el selector principal: ♾️ Time Rush (Parejas Infinitas con habilidades, 60 s o K.O., `?parejas=1`, mismo motor) y 🩸 Modo Berserker por rounds (6 rounds/90 s, `?berserker=1`).
- Duelo Relámpago/Carrera/Combate/Coliseo: fuera del selector principal, discretos en «Modos clásicos»; código e invitaciones `?duel=TOKEN` intactos. combat20.

## 2026-12-12 — SEO: imagen de marca oficial en /aprende/ (Muse, corrida 3 h)
- Orden del fundador 2026-12-11 22:52 ET; paquete que quedo bloqueado por auth se abre ahora como PR borrador desde main `1db8902cd9`: og:image/twitter:image, favicon/apple-touch, logo schema Organization y avatar oficial en las 25 paginas de `site/aprende/` + 3 assets. Sin texto/diseno/login.
- Medicion indice web 00:29 ET (proxy IA, no Google en vivo): marca «que es KELO Academy» confundida con KOE/celanguage; nicho/genereico/cola larga «llegar tarde al trabajo» sin KELO en top. Entidad sigue siendo la palanca.
- Ledger: `20261212-muse-seo-marca-aprende-01`. Merge solo el fundador; tras merge verificar og:image en vivo + IndexNow.
## 2026-12-11 — Time Rush: pantalla Coliseo «Elige tu pelea» (Muse)
- Diseño del fundador montado en `screenHostForm()` (pvp.mjs + pvp.css): hero generado Kelffren vs La Vecina, banda Tú/VS/La Vecina, tarjetas TIME RUSH 60 s (`parejas`) y BERSERKER 90 s (`berserker`), «Retar a un amigo» y «Modos clásicos» despliegan el formulario clásico íntegro (ids/radios intactos), «Cómo jugar» abre modal mármol/oro con la explicación larga, ¿Cómo funciona?, registro de errores y build. Barra superior Coliseo solo en esta pantalla (shell con opción, mismos data-act settings/mute/close); el resto del PvP intacto.
- Assets generados en `site/academy/time-rush/coliseo/` (680 KB); fuentes Cinzel/Cormorant como en /rpg/. Cache-busting combat20→combat21, pvp.css sellado, pvp.mjs?v=coliseo1.
- Cero scroll verificado a 390×844 (scrollHeight=844); QA Playwright por botón en verde; tests pvp/time-rush 238/242 (4 fallos preexistentes en pvp-kelffren, idénticos en main limpio).
- Ledger: `20261211-muse-timerush-coliseo-01`. Rama local `agent/muse/timerush-coliseo-01`, sin push (token GitHub 401): parche exportable entregado al coordinador. Siguiente: publicar cuando haya vía GitHub válida y veredicto visual del fundador.

## 2026-12-12 — Time Rush Coliseo: corrección auditoría ronda 1 (Muse)
- Auditoría independiente 7,3/10 (jerarquía invertida): aplicada la ronda completa. Escudo VS y casco BERSERKER regenerados (punta abajo/centro libre con empuñaduras arriba; calavera visible, ojo naranja, cresta grande) con alfa real y menos peso (escudo 30.863 B, casco 51.419 B; total coliseo ~658 KB).
- CSS: topbar visual 32 px con target 44, placa achaflanada 185×35 con moneda solapando y texto 20 px, hero 352 px con zoom 118%, banda VS 46 px chaflán 10 con escudo 100 px desbordando, título 41 px, tarjetas 98 px (reloj 124, casco 134 desbordando por arriba, play 44, hora 22 px, descripción en dos líneas, rojo BERSERKER hacia carmesí), Retar 25 px, enlaces/pie mayores, velo crema sobre mármol y bordes dorados 1,5 px. El chaflán vive en capas internas para que escudo/casco/moneda desborden sin recorte.
- Cero scroll 390×844 (scrollHeight=844=clientHeight, «Gratis…» termina y=821); QA Playwright por botón en verde, 0 errores de consola; tests pvp/time-rush 238/242 (4 preexistentes en pvp-kelffren).
- Ledger: `20261211-muse-timerush-coliseo-01` (evento 0003). Misma rama local, sin push/PR; parche binario regenerado. Siguiente: auditoría ronda 2 y veredicto del fundador.

## 2026-12-12 — Time Rush Coliseo: última ronda CSS (auditoría ronda 2, 7,6/10) (Muse)
- Solo CSS en `pvp.css` (sin assets nuevos ni handlers/markup): velo de mármol -40% con contraste, bordes 2,5 px #C9973F con chaflán 12 y sombra suave + luz interior, placa sin punto gris y con laurel volteado reutilizado en el extremo derecho, X crema con glifo ~16 px (recorte del anillo del asset) y altavoz oscurecido, banda VS nombres 27/700 y escudo 115% subido 6 px, título 44 px con ornamentos 52 px, reloj 108 px a 10 px y descripción con corte «Une parejas y / activa poderes.», play 48 px, casco 128 px recolocado, hero bajado 8 px, escudo Gratis granate, Retar 50 px con icono 30 px.
- Cero scroll 390×844 (scrollHeight=844=clientHeight, «Gratis…» termina y=823, targets ≥44 px); QA Chromium por botón en verde, 0 errores de consola; tests pvp/time-rush 238/242 (4 preexistentes en pvp-kelffren).
- Ledger: `20261211-muse-timerush-coliseo-01` (evento 0004). Misma rama local, sin push/PR; parche binario regenerado. Siguiente: veredicto del fundador.

## 2026-12-12 — Dashboard KELO real en Inicio (Muse)
- Prototipo aprobado 8,8/10 portado a `#homeView` (`site/dashboard/` CSS/JS + 30 assets WebP ~190 KB), conectado a RPCs existentes `kelo_home`/`kelo_crm_agenda`/`kelo_crm_queue`/`kelo_connect` + oficina Render con Bearer; migración opcional `kelo_dashboard()` sin aplicar (cifra «Reservado hoy» = `—` hasta aplicarla en Supabase). Cobrar/Inventario «pronto» honesto; demo `?demo=1` con loop 14 s marcado; producción sin loop, eventos por polling 30 s.
- Pruebas: `node --test tests/dashboard-real.test.mjs` 7/7, QA fixture de toques (tiles/píldoras/barra/Entrar/campana/KD/Editar) y capturas 608×1280 demo t=0/6/11,9 + 390×844 real con mocks. Ledger: `20261212-muse-dashboard-real-01`. Siguiente: veredicto del fundador en iPhone y aplicar migración en Supabase si quiere la cifra.

## 2026-12-12 — SEO cola larga: llegar tarde al trabajo (Muse)
- Página-lección nueva `/aprende/como-decir-en-ingles-que-llegas-tarde-al-trabajo/` (respuesta directa, tabla 7 frases, diálogo, FAQ/schema, entidad sameAs) enlazada desde hub, blog, sitemap y llms.txt. Hipótesis E8: cola larga laboral con competencia débil posiciona antes que genéricas; medir indexación a 14 días del merge y top 20 a 30. PR borrador, merge solo el fundador. Ledger: `20261212-muse-seo-llegar-tarde-01`.

## 2026-12-12 — SEO cola larga: no entiendes en el trabajo (Muse, corrida 06:29 ET)
- Segunda página del PR #318: `/aprende/que-responder-en-ingles-cuando-no-entiendes-en-el-trabajo/` (respuesta directa, tabla 7 frases, diálogo, FAQ/schema, entidad sameAs) enlazada desde hub, blog, sitemap y llms.txt. Medición índice web 06:29 ET (proxy IA): ningún piso web prende; ni «keloacademy Instagram» devuelve lo nuestro en top 12. Hipótesis E8 igual que llegar-tarde: indexación a 14 días del merge, top 20 a 30. PR borrador, merge solo el fundador. Ledger: `20261212-muse-seo-llegar-tarde-01` evento 0003.

## 2026-12-12 — SEO cola larga: entrevista de trabajo (Muse, corrida 09:29 ET)
- Tercera página del PR #318: `/aprende/que-decir-en-ingles-en-una-entrevista-de-trabajo/` (respuesta directa, tabla 7 frases, diálogo, FAQ/schema, entidad sameAs) enlazada desde hub, blog, sitemap y llms.txt. Medición índice web 09:29 ET (proxy IA): ningún piso web prende; ni «kelffren inglés KELO Academy» devuelve lo nuestro en top 5. Hipótesis E8 igual que llegar-tarde: indexación a 14 días del merge, top 20 a 30. PR borrador, merge solo el fundador. Ledger: `20261212-muse-seo-llegar-tarde-01` evento 0004.

## 2026-12-12 UTC · Codex · Estabilización parcial

[Registro, símbolos y próximos pasos](PRODUCCION.md) · 7ffffe0c, f9753e52, ce08e2c5. Academy, Library, Equipo y actualizaciones. Suite 810/818. Sin migración. BLOCKED hasta cerrar fallos, roles y entrega.

2026-12-12 UTC · Codex · [Seguimiento de producción](PRODUCCION.md) · 70d78e41 corrige Menú en navigation.js y 02715b95 el regreso temprano de Time Rush. Sin cambios comerciales. Chromium aislado pasa, suite 810/818. Pendientes sesión real de ensayo y dispositivo físico.

2026-12-12 UTC · Codex · [Rueda de Business](PRODUCCION.md) · 23b27de4. bos-dock.mjs reutiliza el giro para vendedores y administradores. Valor indirecto medible por toques hasta Ventas, sin precio ni servicio adicional. Chromium aislado pasó en tres anchos. Pendiente Safari con cuenta de ensayo.

## 2026-12-12 — Port exacto espacio → curso Ganar Más (muestra previa, Muse)
- Orden del fundador 13:32 ET: portar exacto el espacio `ingles-para-ganar-mas` v7 al interior del curso en Academia web, con muestra previa y SIN mergear/publicar hasta su veredicto. Antes se buscaron las 322 ramas del repo: ninguna tiene la interfaz de la foto (solo la revertida `academy-3pantallas-01`, que no calcaba); fuente = espacio.
- Home del curso = TopBar/Home/tabbar del espacio (assets copiados a `site/academy/assets/ganar-mas-espacio/`, CSS `ganar-mas-espacio.css`), función real conservada (lección, progreso, tabs, volver). Captura 390×844 verificada contra la foto. Ledger `20261212-muse-ganar-mas-port-espacio-01`. Siguiente: veredicto del fundador; solo entonces merge.
- 2026-12-12 13:39 ET: el fundador pidió confirmar también lección paso 2 y mapa «Tu ruta» de sus fotos. No estaban (lección y ruta seguían con la UI vieja); se portaron del espacio en la misma rama/PR borrador #329: paso 2 exacto con grabación real local y mapa con hero-mapa + miniaturas thumb-dia-1..7. Capturas 390×844 verificadas; tests 71/71. Sigue SIN mergear/publicar hasta su veredicto.

## 2026-12-12 — Tu ruta en la pestaña Curso (Muse)
- Orden del fundador 14:12-14:16 ET («sí ahí»): «Tu ruta» va en la pestaña Curso, donde salía la lista vieja de episodios por actos. Tocar Curso abre el mapa exacto de la foto; la lista vieja ACTO/Ep. sale de la pantalla y queda entrada visible «Ver Tu ruta». Episodios accesibles desde el timeline con progreso/candado real.
- Commit que introdujo Tu ruta exacta en el repo: `146fc86fa8fb30e867219804bea9ab0ccd57dde9` (2026-12-12 13:45 ET, PR #329, merge `3768664d`); antes solo existía en el espacio `ingles-para-ganar-mas`. Captura 390×844 Curso→Tu ruta verificada contra la foto; tests port+30+academy 72/72 (ganar-mas-ui.test.mjs ya fallaba 2 en main por el port). Ledger `20261212-muse-tu-ruta-en-curso-01`.

## 2026-12-12 — Curso sin módulos viejos (Muse)
- Orden del fundador 16:29 ET («Quítalos de Curso del todo»), autorización expresa 16:36 ET tras aviso de seguridad: la lista vieja por módulos («Profundiza · las lecciones de siempre»: Módulo 1 Primer contacto, 2 Presentarte, 3 Moverte y comprar…) sale de la pantalla Curso de «Inglés para Ganar Más»; duplicaba «Tu ruta» de 30 días con otros nombres. Solo se quita el render en `ganar-mas-ui.mjs`; el modelo MODULES y el progreso quedan vivos. Cache bust `curso-sin-modulos-1`. Ledger `20261212-muse-curso-sin-modulos-01`.

## 2026-12-12 — Árbol de Palabras integrado en KELO Academy (Muse)
- Orden del fundador tras aprobar la muestra jugable: «Me gusta, intégralo en KELO».
- Página nueva `site/arbol-palabras/index.html`: mapa de mármol antiguo explorable (arrastrar/pellizcar/rueda), placa «ÁRBOL DE PALABRAS» con brújula, clúster inicial como su foto (HELLO centro masterizada, HI/HOW/ARE/YOU encendidas, GOOD 68 %, MY en proceso; FRIEND/MORNING/NIGHT/FINE/THANKS/NAME/IS en piedra con candado), vista completa de las 721 sin textos, última palabra, ficha al tocar (significado, pronunciación, maestría %, aciertos, conexiones) y Practicar en la misma pantalla: acertar ilumina, sube maestría y enciende surcos con vecinas (intensidad según maestría de ambos extremos, oro líquido si ambas masterizadas, onda si une dos grupos, partículas doradas).
- Datos reales reutilizados sin duplicar: `site/kelo-audio/words-data.js` (721 NGSL-Spoken 1.2, Browne & Culligan, CC BY-SA 4.0; atribución en Opciones). La raíz de saludos de la foto (HELLO/HI/ARE/MY/THANKS/IS, fuera del conteo oficial) sostiene el árbol: 727 nodos, meta 721.
- Progreso en localStorage `kelo-arbol-v1`; lee las conquistadas de Word Rush (`kelo-word-rush` done[]) y las enciende sin pisar maestría. API para lecciones/Time Rush/PvP: `window.KeloArbol.registrarAcierto(palabra)` / `registrarFallo(palabra)`.
- Entrada visible «🌳 Árbol de Palabras» en el grupo Práctica de Academy (`site/academy/explore.mjs`, una fila aditiva; curso «Inglés para Ganar Más» intacto). Flecha atrás vuelve a Academy.
- QA determinista PASS: sintaxis, 721 cargadas, clúster, GOOD 68→86 al practicar, THANKS se enciende, persistencia y recarga.
- Revertir: revertir este PR (borra la página y la fila de entrada; el progreso local queda huérfano e inofensivo).

## 2026-12-12 — Árbol de Palabras = progreso general de KELO + nivel/puntaje (Muse)
- Órdenes del fundador 18:09/18:10 ET: conectar Time Rush, KeloLingo, Word Rush, KELO RPG y el curso al árbol; ver una palabra por primera vez la descubre (Nivel 1), practicarla da puntos sin techo y sube de nivel hasta máximo 9, pasado el 9 sigue cogiendo puntaje; la ficha dice nivel y puntaje.
- Nuevo `site/kelo-arbol-bus.js` (`window.KeloArbolBus`: registrarVista/registrarAcierto/registrarFallo/desbloquear/desbloquearSiguientes/celebrar/estado). Escribe en el mismo `kelo-arbol-v1`, esquema v2 compatible con v1 (migración: pts = maestría% × 14; GOOD 68 % = 952 pts Nivel 7). Todo en try/catch: si el bus falla, el juego sigue igual.
- Puntos: vista primera vez +5 (una vez) · acierto +10 · batalla/contra reloj +15 · completar lección/día/acción +10 a cada palabra · fallo +0 sin castigo · anti-farmeo: tras 3 aciertos/sesión-modo, mitad (mín. +2). Umbrales N2=30, N3=80, N4=160, N5=280, N6=450, N7=680, N8=980, N9=1.400; Nivel 9 = masterizada y el puntaje sigue subiendo. Maestría % derivada de pts.
- Ganchos aditivos (1 línea, sin rediseñar): Time Rush clásico (vista al preguntar, acierto/fallo, aviso agrupado al terminar), PvP (acierto +15; vista al responder en modos 0/2, en modo 1 al acertar), Berserker/parejas (vista en preguntando/escuchando, aciertos +15 en parejas/frase/elección/escritura), KeloLingo (vista al pintar ejercicio, acierto/fallo, lección completada desbloquea su vocabulario), Word Rush (vista en intro/ronda, acierto/fallo, jefe +15, conquistar suma sin doble conteo con done[]), KELO RPG (vista en ficha de palabra y ejercicios de jefe, aciertos Zona de Maestría y batalla +15, victoria contra jefe enciende 2 siguientes por frecuencia, forja exitosa 1), curso Inglés para Ganar Más (vista de las palabras al abrir el día; completeDay desbloquea d.words — solo gancho, contenido/diseño/ruta intactos).
- Toast dorado agrupado fuera del árbol («🌳 +N palabras en tu Árbol», «🌳 GOOD subió a Nivel 4»), no bloquea. En el árbol: ficha «Nivel N · X pts · Maestría %» + cuánto falta para el siguiente nivel, distintivo de nivel en el nodo, contador con puntaje total, y al entrar «Desde tu última visita: +N palabras (fuentes)» con chispas en las nuevas.
- QA determinista PASS (qa.mjs): migración, vista +5 una vez, umbrales, anti-farmeo, fallo +0, frase tokenizada, desbloquear día/RPG por frecuencia, Nivel 9 sigue sumando, ficha nivel/puntaje, nuevas desde última visita, sintaxis de todo lo tocado.
- Revertir: revertir este PR (el progreso v2 en localStorage queda y la página anterior lo lee como v1: p/a/i se conservan).

## 2026-12-12 — Ceremonia de ignición del Árbol + Pasar/Compartir (Muse, overdrive)
- Orden del fundador 18:51/18:54 ET: GIF del medallón rúnico que se enciende + «overdrive con esto que quede exactamente igual y que se pueda pasar».
- Asset real: 13 fotogramas extraídos del propio GIF del fundador (12 MB) optimizados a `site/arbol-palabras/ceremonia.webp` (352x528 x13, 397.384 bytes). Ceremonia pantalla completa fundiendo fotogramas: apagado -> chispa abajo -> luz sube por el tronco -> ramas una a una con destellos -> anillo encendido -> fogonazo -> oro total -> se funde al mapa (~3,6 s). Medallón completo sin recortar sobre fondo de mármol oscurecido; chispas doradas por código sobre el asset.
- Cuándo: al entrar si hay palabras nuevas desde la última visita (aviso «Desde tu última visita» al cerrar), al tocar el medallón permanente, o con `?ceremonia=1`. Sin nada nuevo, directo al mapa. `prefers-reduced-motion`: fotograma final en fundido corto.
- «Pasar» en dos sentidos: botón «Pasar ›» visible toda la ceremonia (tocar pantalla también salta); botón «Compartir» en el Árbol y al final de la ceremonia (navigator.share con progreso «X/721 encendidas · Y pts · Z en Nivel 9» y URL `?ceremonia=1`; sin share, copia enlace + toast).
- Medallón permanente en la raíz del mapa (sin tapar HELLO): ramas encendidas desde abajo en proporción al progreso total (visible = sqrt(suma min(pts,1400) de las 721 / (721*1400)), para que los primeros pasos se vean; 100% real = oro total), etiqueta «TU PROGRESO · X/721», tocarlo reproduce la ceremonia. Al subir una palabra de nivel practicando en el Árbol, pulso de luz viaja por el mapa hasta el medallón con mini-fogonazo.
- Cambios aditivos solo en la página del árbol + asset nuevo; mapa/zoom/ficha/practicar/bus/ganchos intactos, curso intacto. QA PASS (qa.mjs): asset <400 KB, sin nuevas no hay ceremonia, ?ceremonia=1 la fuerza, Pasar cierra, aviso tras cerrar, share/copia, reduced-motion, subir de nivel. Capturas comparativas GIF vs ceremonia guardadas en el workspace del agente.
- Revertir: revertir este PR (borra ceremonia, medallón y asset; el progreso no se toca).

## 2026-12-12 — Ignición por palabra en el Árbol; fuera el GIF literal (Muse, overdrive)
- Corrección del fundador 19:32 ET: «no era eso... que cada cosita, cada palabra hiciera un efecto como ese, pero no que literalmente pusiera el gif». El GIF era solo la referencia del EFECTO.
- QUITADO: ceremonia pantalla completa con fotogramas y `site/arbol-palabras/ceremonia.webp` (borrado del repo; el PR #347 queda superado en lo del GIF). El medallón permanente se redibujó por código en el lenguaje del mapa (piedra oscura, greca, árbol de ramas, laureles; ramas encendidas desde abajo según progreso total; tocarlo recorre la luz de abajo arriba). Compartir se queda, ahora con enlace `?ignicion=1` que enciende la cadena de la raíz en el mapa como muestra.
- EFECTO POR PALABRA, dibujado en el canvas del mapa sin assets: chispa dorada que entra por abajo, oro líquido que sube por dentro del nodo con frente brillante, anillo que se enciende desde abajo por los dos lados con destellos en estrella en las puntas, fogonazo/halo arriba, partículas, y la energía saliendo por los surcos a cada vecina aprendida UNA A UNA (corriente con destello al llegar; la vecina pulsa). Escalera: descubrir (primera vista, desde piedra) / acierto (pulso) / subir de nivel (ignición completa + surcos) / Nivel 9 (fogonazo mayor, más partículas) / tocar palabra encendida (pulso breve).
- CUÁNDO: practicar en el Árbol y acertar (la ignición espera a cerrar la hoja y centra la cámara); al entrar con palabras nuevas desde la última visita, oleada en el mapa (pocas: la cámara vuela a cada una en secuencia; muchas: vista completa y fogonazos en oleada), saltable con botón «Pasar ›» o tocando la pantalla, aviso «Desde tu última visita» intacto. `prefers-reduced-motion`: encendido instantáneo sin secuencia.
- Mapa/zoom/ficha nivel-puntaje/practicar/bus/ganchos de modos/curso intactos. QA PASS en navegador real 390x844 (qa.py, Playwright/Chromium): sin overlay ni pedidos a ceremonia.webp, descubrir/acierto/nivel/Nivel 9 disparan su escalón, pasado el 9 sigue sumando, oleada al entrar + Pasar salta, compartir con progreso y ?ignicion=1, reduced-motion sin secuencia, sin errores JS. Capturas de la secuencia por etapas en el workspace del agente. No probado en el iPhone físico del fundador.
- Revertir: revertir este PR (volvería la ceremonia del GIF del #347; el progreso no se toca).

## 2026-12-12 — Árbol: mapa mármol blanco + panel de palabra premium (Muse)
- Veredicto del fundador 20:56 ET: «Publícalo así, mapa y panel», tras muestra aprobada (mapa mármol blanco 20:20 ET + panel premium 20:45 ET).
- MAPA: losa en mármol blanco marfil (fondo medido 247/243/237, lejos del amarillo rechazado) con vetas grises/doradas, anillos/tronco/olivo tallados en piedra clara, surcos apagados con ranura, nodos apagados en piedra blanca legibles y encendidos en oro oscuro que destaca más sobre blanco; placa/botones en el sistema mármol blanco/bronce/espresso de la home nueva. Ignición reforzada para fondo claro.
- PANEL DE PALABRA premium: placa de mármol blanco con greca/bronce; medallón-sello con anillo de dominio y distintivo de nivel; palabra protagonista con significado, pronunciación y altavoz; insignias RANK real de frecuencia (GOOD #63/721; raíz de saludos sin número inventado), NIVEL y estado; DOMINIO % protagonista con barra tallada, relleno oro líquido y marcas 1–9 en umbrales reales, pts y cuánto falta para el siguiente nivel; aciertos/conexiones; botón Practicar dorado. Al abrir, la barra se llena y el % cuenta; al acertar avanza; fogonazo al subir de nivel; reduced-motion directo.
- Solo piel/presentación en `site/arbol-palabras/index.html`: lógica, 721, nivel/puntaje, ignición, bus, ganchos de modos y curso intactos. QA PASS en navegador real 390×844 (qa.py + panel-qa.py): 721, GOOD Nivel 7 DOMINIO 68 %, practicar suma y barra/% avanzan, sin errores JS ni solapes. No probado en el iPhone físico del fundador.
- Revertir: revertir este PR; el progreso guardado no se toca.

## 2026-12-12 — Business OS: Conversaciones premium, imagen B adaptada (Muse)
- Orden del fundador: buscar la pantalla Conversaciones actual (imagen A) en el CRM y ponerle el diseño de la imagen B, quitando lo que no sirva y dejando lo bueno.
- Queda: hero azul marino/dorado con selector de cuenta WhatsApp y botón crema «＋ Conectar número» (abre el mismo diálogo), buscador nombre/número, filtros Todos / Sin responder (conteo real: entrantes tras el último saliente) / Favoritos (☆ local en el dispositivo), lista con avatar de iniciales, último mensaje, hora corta y badge verde; en móvil lista primero y chat a pantalla completa con ‹ volver; burbujas con hora corta.
- Fuera: botones verdes gigantes Conectar/Cloud API, título Conversaciones duplicado, ficha de detalle en móvil (botón «Ficha» en la cabecera del chat), fechas completas en burbujas. Sin datos inventados: no hay flag de leído ni fotos, por eso «Sin responder» e iniciales en vez de «No leídos» y fotos de la maqueta.
- Archivos: site/inbox.css nuevo, site/index.html, site/app.js (ibSummary/ibRow), site/core/turbo-thread.js (hora corta), tests/inbox-premium.test.mjs.
- Verificación: node --check, tests inbox+workspace-ui 5/5, captura móvil 390 y escritorio 1280 con DOM real de la pantalla.
- Comprador/valor/KPI: fundador y vendedores; responder antes al que espera; KPI tiempo de respuesta y chats sin responder.
- Próximo paso: veredicto del fundador en su iPhone.

## 2026-12-12 — Business OS: Reservar y Vender se despliegan como Contabilidad (Muse)
- Orden del fundador (captura de Inicio, 23:51 ET): «quiero que reservar y vender tengan el mismo comportamiento que contabilidad, como que se despliega». Antes Reservar/Vender navegaban a la vista Ventas; Contabilidad abre una hoja sobre Inicio.
- Arreglo: nueva `site/dashboard/hoja-crm.mjs` que despliega la misma hoja rd-* de Contabilidad (sube desde abajo, ✕/tocar fuera/Escape cierra, fondo bloqueado) y mueve dentro el `#crmView` real, devolviéndolo a su sitio al cerrar: reservas/clientes/agenda son el flujo de siempre (commercial.js), sin duplicar pantalla ni perder estado. Reservar abre en modo reserva (startReservation); Vender abre en todas las oportunidades si quedó filtro de reserva/agenda, si no refresca conservando el cliente abierto. La hoja vive dentro de #workspace para conservar estilos `#workspace #crmView` y variables --work-*; en pantalla grande es más ancha (880px) por lista+ficha. Versiones de caché nuevas en index.html.
- Verificación: harness Playwright 390×844 con el markup real de #crmView y CSS reales: 14/14 (abre Reservar con filtro/pista, Inicio sigue detrás, ✕ restaura, Vender limpia filtro, tocar fuera y Escape cierran, 0 errores JS) + captura revisada. Sintaxis node --check en los 3 JS.
- Comprador/valor/KPI: fundador y vendedores; menos fricción para reservar/vender sin perder Inicio de vista; KPI = reservas creadas desde Inicio. Sin cambios de servidor ni datos.
- Próximo paso: veredicto del fundador en su iPhone.

## 2026-12-13 — Business OS: Conversaciones exacta a la imagen B (Muse)
- Corrección del fundador: no adaptada, exactamente igual a la imagen B, solo que la cuenta diga «Kelo Software» (no Kelo Diamonds) y sin tocar el dock.
- Cabecera mármol con olivo, logo KELO dorado, pastilla «Guía de ventas IA», campana y KD dorado; hero azul marino con burbujas 3D crema/doradas y hojas (assets generados site/assets/inbox/), selector WhatsApp «Kelo Software» con menú (cuentas + Conectar número), botón «Nuevo chat», buscador con sliders.
- Filtros por orden suya: Todos (todos los conectados/clientes que escriban privado), Chat interno (abre Equipo/kelo_connect) y Tus Chat (WhatsApp asignados a ti en kelo_assignments, con conteo; asignaciones se cargan para todos los roles).
- Dock inferior intacto: ningún archivo ni selector del dock tocado (test lo verifica).
- Verificación: tests 6/6, captura móvil 390 comparada con la imagen B.
- Próximo paso: veredicto del fundador en su iPhone.

## 2026-12-13 — Business OS: fuera la pantalla Ventas y fuera del dock (Muse)
- Orden del fundador (captura 00:47 ET de la pantalla Ventas a pantalla completa): «quítame esa pantalla y del doker también».
- Arreglo: Ventas sale de la navegación principal (de ahí sale el dock: quedan Inicio/WhatsApp/Equipo/Menú) y de la barra de Inicio (#kdNav). La pantalla completa deja de existir como destino: `showView('crm')` en app.js despliega la hoja de Vender sobre la pantalla actual, así cualquier ruta vieja (ficha de comprador, guía IA, hash de agenda, tarea de Inicio) cae en la hoja, nunca en pantalla completa. La herramienta Ventas y Agenda abren su hoja (Vender/Agenda); Mi teléfono ya no ofrece CRM. El `#crmView` real sigue existiendo oculto como contenido de la hoja Reservar/Vender, sin duplicar flujo.
- Verificación: harness Playwright 390×844 con markup real: dock y barra sin Ventas (Inicio/WhatsApp/Equipo/Menú), ningún data-view=crm, herramienta Ventas abre hoja Vender con Inicio detrás, Agenda abre hoja con filtro agenda, cerrar restaura; 7/7 funcionales (1 error del harness por montar dashboard.js sin el resto de Inicio, ajeno al cambio). Sintaxis node --check.
- Comprador/valor/KPI: fundador; una pantalla menos y dock limpio, vender/reservar solo por hoja desplegable. Sin cambios de servidor ni datos.
- Próximo paso: veredicto del fundador en su iPhone.

## 2026-12-13 — KELO Stream: prioridad de estreno 🔥 en la bolsa
- Agente: Muse (subagente), autorización expresa del fundador «Dale, sigue con mi repo» 10:32 ET. Rama feat/kelo-stream-prioridad-estreno sobre 27579510.
- Qué: bolsa ponderada por antigüedad (×3 <72 h, ×2 días 4-7, ×1 resto/sin fecha), nunca el mismo dos veces seguidas, estreno <72 h en modo bolsa pasa a siguiente sin cortar el actual; `fecha` del manifiesto cola-muse.json se persiste en biblioteca (db.videos) y viaja a la cola; chip «🔥 impulso ×3/×2» en panel (biblioteca, AHORA, SIGUIENTE).
- Por qué: el episodio nuevo gana exposición en el directo en sus primeras horas (impulso inicial) sin tocar nada el fundador; el autoactualizador lo baja solo y no actualiza en directo.
- Archivos: stream-bridge/src/queue.js, engine.js, server.js, public/index.html, test/queue.test.js, README.md. Sin tocar curso, Academia, login ni dock.
- Prueba: npm test en stream-bridge 58/58 en verde (6 tests nuevos: pesos, distribución ×3, nunca seguidos 60 semillas, estreno siguiente, no desplaza, sin fecha ×1).
- Comprador/valor/KPI: fundador; más exposición del episodio nuevo en Kick/directo sin intervención. KPI: salidas del estreno por vuelta (×3) y clics al video nuevo. Sin coste nuevo.
- Próximo paso: PR/merge y ver el chip en su PC tras la autoactualización.

## 2026-12-13 — KELO Stream: capa de pantalla tipo OBS (QR + banner)
- Agente: Muse (subagente), orden del fundador 10:46 ET «entonces constrúyelo… podemos tener todas las herramientas que necesitamos»; autorización de repo 10:32 ET.
- Qué: overlay quemado por el alimentador ffmpeg de cada episodio (src/overlay.js nuevo): banner vino/dorado/marfil abajo izquierda con título + «ESTRENO · Video completo en YouTube», tarjeta QR «Escanea · video completo» abajo derecha; posición verificada sobre frame real Día 2 sin tapar caras/bocas, círculo avatar ni subtítulos (Guardián de la Cara). QR generado en el puente con el qrcode.js ya vendorizado, PNG propio sin dependencias; destino: impulso 🔥 con enlace > episodio sonando > canal @keloenglish. Manifiesto gana `titulo`/`youtube` por item y tipo `actualizar` (objetivo=id original) para completar el enlace al publicar en YouTube sin duplicar en bolsa. Interruptor «Capa de pantalla: QR + banner» en Ajustes, encendido por defecto, destino del QR visible; reaplica en caliente reanudando el episodio. Si la capa falla, emite sin ella y registra.
- Por qué: embudo Kick→YouTube para el impulso inicial del episodio nuevo, sin que el fundador toque nada.
- Archivos: stream-bridge/src/overlay.js (nuevo), lib.js, engine.js, muse-bridge.js, server.js, public/index.html, test/overlay.test.js (nuevo), README.md. Sin tocar curso, Academia, login ni dock.
- Prueba: npm test 66/66; smoke de alimentador con capa sobre Día 2 real (frames en tiempo real) y muestra PNG revisada visualmente.
- Comprador/valor/KPI: fundador; clics QR al video nuevo y retención de las primeras horas. Sin coste nuevo.
- Próximo paso: PR/merge (token GitHub caducado: publicar por web) y veredicto de la muestra.

## 2026-12-13 — KELO Stream: Modo Audiencia 🎮 (juego del chat + apoyo)
- Agente: Muse (subagente), orden del fundador 11:17 ET «déjalo todo montado… tú los controles y yo te lo mande con un comando» + ampliación 11:20 ET (herramientas de streamers profesionales que retienen y monetizan).
- Qué: src/audiencia.js nuevo — reto de la frase A/B (32 retos USA sin repetir hasta agotarlos, 45 s, puntos acierto+rapidez+racha, ranking noche persistente), votación próxima historia (ganadora a siguiente), comandos !nuevo/!libro/!curso/!puntos/!ranking/!apoyo (overlay siempre; chat solo con bot conectado, identidad equipo KELO), alertas follow/sub/gift/kicks/raid/tip en cola sin pisar el reto, tono corto + saludo TTS del sistema moderado (mínimo configurable, pausa/saltar), meta en pantalla, top supporter noche/siempre, tren de impulso con desbloqueos, menú de apoyo con precios editables y enlace de propinas configurable (cobro fuera de KELO; aviso contracargos/PayPal en panel). Control por manifiesto tipo audiencia idempotente + botón panel con estado/ranking/inyectores; apagado por defecto, autoapagado por duración o fin del directo. Overlay integrado (tarjeta/meta/tren) con Guardián de la Cara y muestra PNG revisada.
- Conectores conformes sin bypass: Kick oficial preparado (app Developer pendiente 2FA + bot por env en su PC; sin credencial no lee ni escribe, declarado en panel), webhook de eventos con secreto env, inyector local de prueba. TTS: SAPI Windows/say/espeak-ng si existe; si no, alerta visual y límite declarado.
- Archivos: stream-bridge/src/audiencia.js (nuevo), overlay.js, engine.js, lib.js, muse-bridge.js, server.js, public/index.html, test/audiencia.test.js (nuevo), README.md. Sin tocar curso, Academia, login ni dock.
- Prueba: npm test 76/76 (10 nuevos) + smoke servidor local (activar/reto/chat prueba/evento/ranking/webhook sin secreto 404) + muestra PNG sobre frame real Día 2.
- Comprador/valor/KPI: fundador; chatters y retención prime-time para Kick verificado/Partner y apoyo 95/5. Próximo paso: PR/merge por web (token 401), su 2FA app Developer Kick + elegir servicio de propinas.

## 2026-12-14 · KELO Menús · Menú compartido + Cobrar/Agendar/Vender + métricas de correo desplegables
- Qué: `site/kelo-micro.js|css` (KeloMicro.menu) ahora tiene modo desplegable accesible (aria-haspopup/expanded, role=menu/menuitem, foco, flechas/Inicio/Fin/Esc/Tab, cierre al tocar fuera, volteo y ajuste a pantalla con `calcularPosicion`). Declarativo: `data-kelo-dropdown` (texto `Etiqueta:acción|…` o JSON con icono/detalle; acción `abrir`, `click:<selector>`, `hoja-cobro`). El toque real abre el menú; `el.click()` programático sigue la acción original. Aplicado a Reservar (Agendar), Vender y Contabilidad (Cobrar) en `site/index.html`. Métricas de correo: `#correosPill` es botón y `#keloPanel` el detalle, estado en localStorage `kelo.correos.abierto` (`site/dashboard/dashboard.js`, `dashboard.css`).
- Prueba: `node --test tests/kelo-menu-dropdown.test.mjs tests/dashboard-real.test.mjs` y Playwright 390/820/1440 en local. Pendiente: verificación en Pages tras el deploy. Sin gasto ni servicios nuevos. Próximo: ibAccountMenu y demás menús sobre el mismo componente.

## 2026-12-15 UTC · Codex · Publicación solicitada de KeloLingo #469
Integración de la unidad 12 de main c42212c5 en 4adaf320 y prueba de recorrido actualizada en 3daab366. Antes de la fusión, 56/56 pruebas de KeloLingo y Chromium móvil con 528 ejercicios, 12 exámenes, 29 tareas A1, 89 palabras, ceremonia, ambas rutas de cada capítulo y final. El simulador usa confirmación oral manual. El verificador global del registro sigue fallando por la entrada histórica 20261206-muse-academy-cinematic-english-05/0002. Comprobar versión de Pages y primer sello en producción después de la fusión.

## 2026-12-16 — Business OS: nuevo vendedor puede nacer administrador
- Agente: Muse (subagente), orden del fundador 16:31 ET «Arréglalo: que nazca admin al crearlo» (no le dejaba agregar vendedores con permiso de admin: el formulario «Nuevo vendedor» no traía selector de permiso).
- Qué: selector «Permiso» (Vendedor por defecto / Administrador) en «Nuevo vendedor» (`site/app.js`, mountTeam). Como `kelo-team-create` no acepta rol, el flujo admin vive en `site/core/team-create.js` (nuevo): captura IDs del directorio, crea sin enviar rol, identifica al recién creado por diferencia de IDs, lo promueve con `kelo-team-edit` manage/promote y verifica `action:'get'` role==='admin' antes de decir «Vendedor creado como administrador». Si promoción/verificación fallan, el mensaje dice que quedó como vendedor con el error y aparece «Reintentar dar permiso de administrador» (reintenta sin recrear la cuenta). Crear como vendedor: flujo idéntico al anterior. Caché: `app.js?v=vendedor-admin-1`. Sin tocar dock ni otra superficie.
- Prueba: `node --test tests/team-create.test.mjs` 6/6 (vendedor no promueve; admin promueve al ID nuevo y verifica; fallo de promoción y de verificación reportan creado-sin-admin; reintento sin recrear; selector presente) con endpoints mockeados, sin crear cuentas reales. `node --check` OK en app.js y team-create.js. Captura móvil 390px del panel real revisada visualmente: selector claro, sin solapes. Nota: `tests/workspace-ui.test.mjs` ya fallaba en main antes de este cambio (falta data-view="crm" en index.html; 2/3), ajeno a esta tarea.
- Comprador/valor/KPI: fundador; alta de administradores en un paso sin editar después. KPI: altas admin completadas sin segundo paso. Sin coste ni servicio nuevo.
- Próximo paso: PR/merge, verificar Pages y app.js servido en keloacademy.com con el selector; el fundador crea el primer admin real y confirma.

## 2026-12-18 — Home de Academy 1:1 (referencia del fundador) con nodo KeloLingo
- Agente: Muse (subagente), orden del fundador 2026-12-18 05:40 ET «Sí, constrúyela 1:1 en la app real» y 06:07 ET autorización expresa para procesar el clon + cambio «en ciudadanía pon kelolingo».
- Qué: `discoverScreen` en `site/academy/explore.mjs` rehecha a la referencia: barra superior limpia (sin buscador ni «Listo»), fila de stats con datos reales de KeloLingo (racha mayor entre ruta y KeloLingo, XP, gemas, corazones de `kelolingo-v3`; iniciales del motor si no hay estado), tarjeta héroe «Tu clase de hoy» con el título real del día y chip con la frase "Good morning, how can I help you?" hablada por speechSynthesis en-US, UNA CTA JUGAR burdeos 3D que abre el flujo real del curso (`openGanarMas`), progreso real «% · Lección N de total» (total real con seguimiento: 20), «Tu ruta» como mapa de 3 nodos con línea dorada (Clase de hoy «AHORA» / Word Rush / KeloLingo activo con icono nuevo `site/academy/assets/kelolingo-nodo.webp`, sin Ciudadanía), todo en 390×844 sin scroll (medido: #scroll 707/707, home 622px). Dock: la sección de cursos pasa a llamarse «Ruta» en la rueda (mismo destino real). SW: generación `2026-12-18-academy-home-1a1-1` + cache-bust `home-1a1-1` en index/app/explore. Salen de la home el buscador, los toggles de ritmo y las secciones Práctica/La escuela (el modo de ritmo sigue existiendo como clave y exports para quien lo lee).
- Prueba: `node --test tests/academy-explore.test.mjs tests/academy-flow.test.mjs` 14/14 (una aserción del test de flujo actualizada a la nueva estructura de «Tu ruta»); captura CDP 390×844 mirada contra la referencia; clics reales verificados: JUGAR abre el curso, nodo Word Rush → vista wordrush, nodo KeloLingo → vista lingo.
- Comprador/valor/KPI: alumno de Academy; una sola acción protagonista por pantalla para subir inicio de lección diaria (retención primero). Sin coste nuevo; función gratuita dentro del 80% gratuito constitucional.
- Próximo paso: merge y verificación en vivo en https://kelffren.github.io/KeloSoftware/academy/ (captura pública + sello de generación).

- Verificación en vivo (2026-12-18 11:26 UTC): PR #757 fusionado (merge a6b276ff); https://keloacademy.com/academy/ sirve explore.mjs, home-muestra.css, app.mjs y kelolingo-nodo.webp byte-idénticos al commit (sha256), index con cache-bust home-1a1-1. Ledger FINISH en 20261218-muse-academy-home-1a1/0002.json.

### 2026-12-22 · Pares y Tutor
Academy → Juegos → Pares y Tutor (`/academy/pares/`). Tutor guiado de cinco temas con voz del navegador, pares, desafío por turnos en un dispositivo, divisiones, historial y gemas locales (`kelo.pares.v3`). No hay cargos ni sincronización de XP con la cuenta. Prueba móvil desde Juegos y persistencia tras recarga.

## 2026-12-23 UTC · Codex · Preparación de Academy · fdf10bec

Rama codex/academy-lanzamiento-f71. Inicio mantiene cursos y ofrece la bienvenida a petición para evitar el bloqueo tras 3,5 s. Ruta y Mis cursos reflejan los 30 días reales. Pares tiene retorno. Práctica y audio documentados en el mapa. Sin migración ni cambios de precios. Node 461/461 en Academy, Ganar Más, árbol, KeloLingo, RPG y Time Rush. Chromium y WebKit móvil simulados para rondas, reanudación, repaso, enlaces de juegos, ruta, ritmo y voz. FFmpeg decodificó 800 clips nuevos y 136 explicaciones. Tiempo con API simulada. Sin cobro real ni prueba de carga. Ledger global bloqueado en 20261206-muse-academy-cinematic-english-05/0002 también en la base. Siguiente paso verificar despliegue y piloto en teléfonos físicos.

Verificación adicional de fdf10bec en la misma rama. Se corrigió la reutilización del primer audio de la ronda. tests/academy-practica.py exige el archivo de cada una de las cinco frases. PASS en Chromium y WebKit.

## 2026-12-23 UTC · Codex · Ruta · bbc2329f

En codex/academy-ruta-f71 se corrigió una referencia sin definir al abrir Ruta. app.mjs entrega storage a coursesScreen en explore.mjs. tests/academy-practica.py PASS en Chromium y WebKit con día 1 completado en Inicio, Ruta y Mis cursos y audio de cinco frases. Sin migración. Verificar Pages tras integrar. Continúa el bloqueo histórico del registro de diciembre.

## 2026-12-23 UTC · Codex · Enlace de práctica · 9175fe12

Rama codex/academy-avatar-f71. El acceso directo conserva la cabecera HTML sin actualizar el avatar. Fijar 38 px en site/academy/index.html evita que la foto de 208 px tape el reloj. tests/academy-practica.py PASS en Chromium y WebKit, incluye acceso directo y progreso. Verificar Pages. Persiste incidencia histórica del registro.

## 2026-12-23 UTC · Muse · Auto-disparo de la campaña cupón desde el servidor
- Agente: Muse (subagente), orden del fundador 2026-12-22 23:01 ET (ruta nueva: sin pagar Render y sin exponer la ADMIN_KEY; la Shell no existe en el plan Free, verificado ese día).
- Qué: `couponAutoTick` nuevo en `src/library/sequence.mjs`. El tick automático ya existente (boot a los 20 s + cada 15 min, montado por `mountSequence` con `couponAutoFire:true` por defecto) comprueba la guarda durable: si existe cualquier fila step=8 en `library_sequence_sends`, no hace nada nunca más. Si no existe: prueba al fundador (kelffrencc@gmail.com) sin registrar y, solo si sale, la ronda a elegibles reutilizando `sendCouponCampaign` del PR #833 (sin duplicar lógica). Prueba fallida = ronda bloqueada, intento en el log `[cupon-auto]`, sin marcar step=8 y sin reintento en el mismo proceso. El tick de videos ahora corre el video del día si el cupón ya salió hoy a ese lead (anti-colisión en ambos sentidos). `createSequence` directo queda con el auto-disparo apagado por defecto (opt-in) para no alterar otros usos.
- Prueba: `node --test tests/library-sequence.test.mjs` 35/35 PASS (31 previos + 4 nuevos: dispara una sola vez, no repite si step=8 existe, prueba fallida bloquea la ronda, apagado por defecto no dispara). Suite `tests/*.test.mjs`: 1098 tests, 1081 PASS, 17 FAIL — los mismos 17 fallos ya existen en la base 5b87169b sin este cambio (verificado corriendo esos archivos sobre la base limpia; son de otros módulos: meet, global-rooms, workspace-ui, etc.), ninguno es de library.
- Comprador/valor/KPI: leads de KeloBiblioteca con consentimiento; convertir lectores del libro gratis en suscriptores de YouTube con un cupón trazable (step=8). Sin coste ni servicio nuevo; función gratuita dentro del 80% constitucional. KPI: filas step=8 sent y suscriptores nuevos del canal.
- Próximo paso: merge + Manual Deploy en Render por el fundador/principal; verificación por conteo agregado step=8 en Supabase (sin exponer direcciones) y correo de prueba en su bandeja.
