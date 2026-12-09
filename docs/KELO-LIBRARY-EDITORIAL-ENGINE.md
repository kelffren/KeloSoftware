# KELO Library & Editorial Engine — Blueprint (Fase 1)

Fecha: 2026-12-09 · Agente: Muse · Estado: Fase 1 desplegada, captación en espera de credenciales

## Objetivo
Editorial digital + biblioteca gratuita/premium + captación de clientes dentro de
KeloSoftware, reutilizando GitHub Pages (frontend), Supabase (datos/auth existentes)
y la Biblioteca de la Academia. Comprador: latinos desde cero en USA. Valor: convertir
vistas de videos en contactos y lectores; KPI: registros por 1.000 visitas, apertura de
correo, clic a WhatsApp, conversión a prueba $1. Sin cobros activados ni ingresos inventados.

## Arquitectura Fase 1
- `site/kelobiblioteca/index.html`: landing El Código del Inglés (libro 3D CSS con giro
  al scroll, flotación, reduced-motion), navegación hamburguesa con destinos reales,
  formulario de captación, confirmación honesta, catálogo dinámico con filtros/buscador,
  secciones Mis libros/Mis cursos/Ayuda y oferta de suscripción.
- `site/kelobiblioteca/catalog.json`: fuente de datos del catálogo (estructura lista para
  migrar a tabla Supabase `library_products` en Fase 2; publicar un libro = añadir un objeto).
- Landings por libro existentes (`el-codigo-del-ingles/`, `el-mapa-completo/`,
  `el-secreto-del-ingles-rapido/`) con metadatos Open Graph/SEO añadidos.
- `supabase/migrations/20261209120000_library_leads.sql`: tabla de contactos con RLS
  (inserción pública con clave publishable, sin lectura desde el navegador, único email+libro).
- Configuración pública reutilizada de `site/core/seller-config.js` (URL + clave publishable
  ya existentes en el repo; ninguna clave privada en el frontend).

## Flujo de captación (estado real)
Video → landing → nombre/correo → intento de inserción en Supabase `library_leads`.
Si la migración aún no está aplicada o falla la red: cola local en el dispositivo
(`kelo-library-queue`) y confirmación que lo declara, sin fingir correo enviado.
Captura: id, nombre, correo, libro, plataforma/origen, campaña, video, UTM,
consentimiento con fecha y versión, estado de correo. Anti-spam: honeypot + límite cliente.
Duplicados: restricción única (email, libro) → la landing lo reconoce sin error feo.

## Correo automático (plantilla lista, proveedor pendiente)
Asunto: 🎁 Tu libro gratis de inglés está listo

¡Hola, [Nombre]! Gracias por dar el primer paso para mejorar tu inglés.
Tu libro El Código del Inglés ya está listo. Para conseguirlo:
1. Pulsa el botón de abajo. 2. Únete a nuestra comunidad gratuita de WhatsApp.
3. Abre el enlace de descarga que encontrarás dentro.
[UNIRME Y DESCARGAR MI LIBRO] + alternativa privada de acceso.
Además compartiremos ejercicios, vídeos y consejos prácticos. ¡Nos vemos dentro! KELO Academy.

Proveedores transaccionales con plan gratuito para empezar (investigar vigencia al contratar;
no contratar sin autorización): Resend (gratis ~3.000/mes), Brevo (gratis ~300/día),
MailerSend (gratis ~3.000/mes), Amazon SES (muy barato, sin capa gratuita permanente amplia).
Al conectar: SPF/DKIM/DMARC en el dominio, remitente verificado, webhook de entrega
para actualizar `email_status`, y enlace WhatsApp configurable (no en código).

## Configuración que necesita intervención del fundador
1. Aplicar la migración `20261209120000_library_leads.sql` en Supabase (SQL editor).
2. Elegir proveedor de correo y dar su clave como secreto de backend/Edge Function
   (nunca en GitHub Pages).
3. Enlace oficial del grupo/comunidad de WhatsApp y enlace privado de descarga del PDF.
4. Dominio editorial propio (opcional) para SPF/DKIM/DMARC y remitente de marca.
5. Aprobación de precios antes de activar cobros (Library Plus $9.99, Academy $30,
   prueba $1/7 días son orientativos; checkout sigue sin conectar).

## Coste operativo estimado
$0/mes en Fase 1 (GitHub Pages + Supabase plan actual + correo en capa gratuita).
Escalar cuando: >3.000 correos/mes, límites de Supabase gratuitos o necesidad de
almacenamiento de PDF con permisos (Fase 3/4).

## Riesgos y límites
- Sin migración aplicada, los registros quedan solo en el dispositivo del visitante:
  la landing lo dice; no hay captación central hasta el paso 1.
- La cola local no se sincroniza sola al aplicar la migración (Fase 2: reintento al volver).
- Precios mostrados sin checkout: la página declara que el pago se está conectando.
- Constitución: libros gratuitos y Academy con mínimo 80% gratuito; la suscripción
  premium no puede cerrar el contenido gratuito existente.

## Fases siguientes
2 Biblioteca: catálogo en Supabase, auth reutilizada, biblioteca personal, progreso.
3 Comercio: compra individual, suscripciones, permisos backend, webhooks.
4 Editorial: panel de publicación, marketing integrado en PDF, enlaces /go permanentes,
identificación editorial y estadísticas.

## Revertir
Revertir el PR de esta tarea restaura el panel anterior de KeloBiblioteca; la migración
es aditiva (tabla nueva) y puede dejarse o borrarse con `drop table public.library_leads;`.

## KELO Library · Workflow completo de entrega (link → libro en la mano)

**Principio:** el libro llega SIEMPRE en la misma pantalla tras el formulario,
aunque Render esté dormido o sin desplegar y aunque no haya proveedor de
correo. Nada de fingir envíos: cada estado se dice tal cual.

### El recorrido, paso a paso

1. **Video / comentario.** El espectador comenta `100`, `MAPA` o `ESCUCHA`, o
   toca el enlace de la bio/descripción:
   `https://kelffren.github.io/KeloSoftware/kelobiblioteca/?libro=el-codigo-del-ingles&utm_source=tiktok&utm_campaign=100&utm_content=video-01`
   (cambiar `libro` por `el-mapa-completo` o `el-secreto-del-ingles-rapido`).
2. **Landing.** `site/kelobiblioteca/entrega.mjs` lee `?libro=` y adapta el
   formulario (título, portada, páginas, tamaño) y baja directo al formulario.
3. **Formulario.** Nombre + correo + consentimiento opcional + honeypot.
   Validación en cliente y otra vez en servidor.
4. **Entrega inmediata.** POST a Render `/library-api/lead`:
   guarda el contacto en Supabase `library_leads` (best-effort, nunca bloquea),
   firma un enlace personal de entrega (HMAC, 30 días), envía el correo si hay
   proveedor, y responde con la descarga. La pantalla muestra
   «🎁 Tu libro está listo, {nombre}» + **DESCARGAR MI LIBRO** (PDF ligero de
   teléfono), abrir en el teléfono, copiar enlace, estado honesto del correo,
   botón Gmail si aplica, corregir correo, reenviar, y los otros 2 libros
   gratis a un toque reutilizando nombre/correo.
   - Si Render no responde (dormido/sin desplegar): cola local + intento
     Supabase directo como antes, y **aun así el libro se entrega en pantalla**
     con la descarga directa. El aviso «Despertando el servidor…» aparece si
     tarda más de 3 s (timeout 12 s).
5. **Correo (cuando Resend esté conectado).** Asunto
   «🎁 Tu libro gratis de inglés está listo», botón de descarga que apunta a
   `kelobiblioteca/?entrega=TOKEN`, invitación a la comunidad de WhatsApp solo
   si `WHATSAPP_COMMUNITY_URL` existe (con la alternativa privada explícita:
   el enlace funciona sin entrar en ningún grupo) y oferta suave de Academy.
   Sin proveedor: `emailStatus: "pending_provider"` y la pantalla lo dice.
6. **Enlace del correo.** `?entrega=TOKEN` verifica firma y caducidad en el
   servidor y muestra la tarjeta de descarga. Token manipulado o caducado →
   410 con mensaje en español y camino para pedirlo otra vez. Si el backend
   no responde, mensaje honesto (el token es opaco: sin servidor no se sabe
   qué libro es) + formulario.
7. **Oferta.** Solo tras entregar: tarjeta KELO Academy en pantalla y al final
   del correo. El libro nunca queda secuestrado por la oferta.

### Contratos API (Render, `src/library/delivery.mjs`)

| Ruta | Entrada | Salida |
|---|---|---|
| `POST /library-api/lead` | `{name,email,book,consent,utm,platform,campaign,video_id,website}` | `{ok,book,downloadUrl,deliveryUrl,emailStatus,saved,whatsappUrl}` · 400 validación/honeypot · 429 rate limit |
| `GET /library-api/delivery/:token` | token firmado | `{ok,book,downloadUrl,whatsappUrl}` · 410 inválido/caducado |
| `POST /library-api/resend` | `{email,book}` | genérico siempre (no revela si el correo existe), reenvía si hay proveedor |
| `GET /library-api/health` | — | `{ok,emailProvider,whatsapp,books,memoryLeads}` |

- `emailStatus`: `sent` | `pending_provider` (sin Resend) | `failed`.
- `saved`: `supabase` | `memory` (Supabase falló; el lead queda en memoria del
  servidor y la entrega no se bloqueó).
- Rate limits: 10 envíos/10 min por IP, 5 libros/día por correo,
  3 reenvíos/hora por IP+correo.
- Descarga: PDF ligero en
  `raw.githubusercontent.com/kelffren/KeloSoftware/main/libros/*-telefono.pdf`
  (8.4 / 8.7 / 3.2 MB). El enlace de entrega caduca a los 30 días; el PDF
  directo no (repo público, asumido y documentado).

### Acciones del fundador (en orden)

1. **Render → `kelo-software-inbox` → Manual Deploy → Deploy latest commit**
   (el mismo despliegue pendiente del PvP: un solo deploy activa ambos).
   Verificar después: `GET /library-api/health` → `ok:true`.
2. **Correo real (gratis):** crear cuenta en Resend, verificar dominio o usar
   remitente de prueba, y en Render → Environment añadir `RESEND_API_KEY` y
   `LIBRARY_FROM` (ej. `KELO Library <libros@tudominio.com>`). Sin esto el
   workflow funciona igual, solo sin correo.
3. **Supabase:** si la migración `20261209120000_library_leads.sql` no está
   aplicada, aplicarla en el SQL editor (sin ella los leads quedan en
   memoria/cola local y se pierden al reiniciar Render).
4. **WhatsApp (opcional):** `WHATSAPP_COMMUNITY_URL` en Render con el enlace
   oficial de la comunidad; sin ella, ni la pantalla ni el correo lo mencionan.
5. Opcional: `LIBRARY_SECRET` propio en Render (si no, se usa `ADMIN_KEY`).

### Métricas a medir

Visitas a landing por `utm_source/campaign/video` → formularios enviados →
descargas (clic en DESCARGAR) → correos entregados/abiertos (Resend) →
clics WhatsApp → clics Academy → registros Academy. Conversión clave:
comentario con keyword → libro descargado; y libro → Academy.
`library_leads` ya guarda platform/campaign/video_id/utm/consent para esto;
faltan eventos de descarga/clic (siguiente iteración, no bloquea la entrega).

### Límites honestos

- El PDF vive en el repo público: quien tenga el enlace directo lo descarga
  sin formulario. El token protege el enlace personal, no el archivo. Si eso
  molesta, siguiente paso: hosting privado con URLs firmadas (Supabase Storage).
- Leads en memoria/cola local se pierden si Render reinicia antes de aplicar
  la migración de Supabase.
- Sin Resend no hay correo: se dice en pantalla, no se finge.
- Render free duerme: el primer envío puede tardar; el cliente avisa a los
  3 s y, si a los 12 s no hay respuesta, entrega igual por fallback.
