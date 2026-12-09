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
