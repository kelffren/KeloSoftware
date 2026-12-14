# Subir video a todos lados — guía de 60 segundos

**Qué es:** botón en Herramientas de KELO Business OS. El fundador elige
un video en su iPhone, la descripción prefabricada ya viene puesta
(rota entre 12 textos por huella del archivo, anti-spam, con pregunta,
«Comenta 100», anzuelo a YouTube @keloenglish, directo de Kick y
declaración de IA), toca «Publicar en todos lados» y el video entra a
la cola real. Orden del fundador 2026-12-14; muestra aprobada por él.

**Flujo:** `site/kelo-subir-video.js` pone la tarjeta en Herramientas
(dock intacto) → `site/subir-video/` recoge video, título, plataformas
y descripción → POST crudo a `/subir-video/queue` en Render
(`src/publish/subir-video.mjs`) con su sesión de Business OS →
Supabase Storage bucket `kelo-videos` → cola `kelo_publish_queue`:
BufferMuse publica Instagram/Threads/Facebook/YouTube por APIs
oficiales; TikTok lo sube el nodo de su PC (Chrome KELO, un intento,
parada ante captcha/código/login) y KeloTok entra a la bolsa interna.
Estado por plataforma en la misma página (GET con la huella de cola),
con enlace al publicar y error exacto si falla.

**Seguridad:** solo propietario/admin (token Supabase verificado en
servidor); sin credenciales en frontend ni repo; anti-duplicados por
huella sha256 (mismo video no sale dos veces a la misma plataforma).

**Ejemplo en seco:** `node --test tests/subir-video.test.mjs` (4/4).
**Errores frecuentes:** «Entra primero a Business OS» = sesión vencida;
canal «no configurado» = faltan claves/OAuth de ese canal en Render
(ver `GET /publish/health`); fila TikTok en cola = nodo PC apagado o
sesión caída, se resuelve en su PC, nunca reintentando a ciegas.

**Valor:** elimina el esfuerzo de subir el mismo video seis veces con
seis descripciones; cada video empuja a YouTube (Partner) y al directo
de Kick. Coste marginal ~0 (Render/Supabase/PC ya pagados). KPI:
videos publicados por toque y enlaces vivos por plataforma.
