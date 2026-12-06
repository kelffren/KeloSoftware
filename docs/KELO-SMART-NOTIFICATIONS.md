# KELO Smart Notifications — reservas y recordatorios

**En 60 segundos:** CRM → ficha editable del comprador → **+ Registrar reserva** → producto, importe y fecha/hora → Guardar. El nombre ya existe en la ficha y el producto se precarga. El RPC registra una venta programada y dos tareas de la agenda comercial en una sola transacción. Confirmación: día local anterior a las 10:00; si ya pasó, inmediatamente. Venta: hora seleccionada. No se registra una venta cobrada ni se envían mensajes al comprador. Completar las tareas existentes evita sus avisos. La primera versión guarda reservas nuevas; no incluye edición/cancelación en bloque.

**Avisos**: pulsar "Activar avisos en este celular" una vez. iOS 16.4+ requiere instalar la PWA en la pantalla de inicio y conceder permiso desde esa app. El worker muestra un texto genérico sin datos personales, y al pulsar abre la agenda autenticada. Revocar permiso en Ajustes o cerrar sesión para dejar de recibir avisos de este navegador. No hay un canal SMS ni WhatsApp automático. Fuente: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ (consultada 2026-12-06 UTC).

## Entradas y reutilización
- `site/commercial.js`: formulario en CRM existente, sin base de datos paralela. `site/core/reservation-reminders.js`: reglas locales de fecha y alta Web Push; independiente del CRM.
- `site/app.js`: reutiliza autenticación, RPC y navegación; `site/sw.js`: Push API y acción al pulsar.
- `supabase/migrations/20261206015000_smart_notifications.sql`: reserva atómica e idempotente, dos tareas existentes, RLS, teléfono opt-in y cola por dispositivo. Backend valida rol, asignación y zona horaria. Una reserva por id de solicitud. Notifica al creador todavía autorizado, no a todos los vendedores.
- `supabase/functions/kelo-reminders/index.ts`: worker Deno protegido por secreto, paquetes versionados, endpoints push oficiales, lote de 30, timeout, tres intentos, reserva de cinco minutos; no reenvía avisos marcados enviados; entrega al menos una vez y posibles duplicados si falla la actualización después del envío. El tag reduce duplicados visibles. No registrar subscriptions ni secretos en logs.
- Prueba: `node --test tests/reservation-reminders.test.mjs`. Probar cambios de zona, permisos de vendedor ajeno, reintentos, completado, sesión cerrada y iOS físico.

## Activación pendiente (no ejecutar sin autorización de producción)
1. Aplicar migración en entorno de prueba y comprobar RPC con usuarios admin, asignado y no asignado; probar rollback e idempotencia.
2. Generar par VAPID con herramienta oficial web-push (por ejemplo `npx web-push@3.6.7 generate-vapid-keys` en estación confiable). Guardar pública, privada, asunto de contacto y secreto aleatorio en Edge Function Secrets con nombres KELO_VAPID_PUBLIC, KELO_VAPID_PRIVATE, KELO_VAPID_SUBJECT, KELO_REMINDER_CRON_SECRET. No compartir ni versionar la privada o el secreto. Publicar `kelo-reminders` con JWT de gateway desactivado porque la función protege dispatch con secreto propio y solo expone la clave pública.
3. Activar pg_cron y pg_net si disponibles (inspección 2026-12-06 UTC: no estaban instaladas); no contratar plan nuevo. En Vault guardar el mismo secreto de cron bajo nombre kelo_reminder_cron_secret. Configurar mediante SQL:
```sql
select cron.schedule('kelo-reminders-minute','* * * * *', $job$
 select net.http_post(
  url := 'https://ypsxzgblhgoadofzqdzc.supabase.co/functions/v1/kelo-reminders',
  headers := jsonb_build_object('Content-Type','application/json','x-kelo-cron',
    (select decrypted_secret from vault.decrypted_secrets where name='kelo_reminder_cron_secret')),
  body := '{"action":"dispatch"}'::jsonb
 ) where exists(select from public.kelo_reservations r
   join public.kelo_crm_tasks t on t.id in(r.confirmation_task,r.sale_task)
   where t.completed_at is null and t.due_at<=now() and t.due_at>now()-interval '24 hours');
$job$);
```
Fuente: https://supabase.com/docs/guides/functions/schedule-functions (consultada 2026-12-06 UTC). Para desactivar: `select cron.unschedule('kelo-reminders-minute');`. Comprobar historial de cron y respuestas del worker sin revelar secretos. Validar límites del plan existente.
4. Fusionar y publicar Pages solo tras prueba de integración. Desde un iPhone: activar, reservar una venta a unos minutos en una ficha de prueba y cerrar PWA; comprobar pantalla bloqueada y enlace a agenda; completar tareas y verificar ausencia de segundo envío. Notificaciones no son garantía de entrega puntual: dependen de conectividad, permisos, cron y sistema operativo.

## Estado y negocio
Implementado en rama, pruebas unitarias y sintaxis locales satisfactorias; migración/Edge/cron no desplegados; no se verificó entrega a teléfono físico. Beneficiario: fundador y vendedores. Valor indirecto: menos olvidos, menos clics, mejor tasa de entregas, mayor retención CRM. KPI: registro en menos de 20 segundos, confirmaciones a tiempo, entregas realizadas, avisos aceptados por push y recibidos en piloto; sin cifras medidas. Edición funcional gratuita preservada, sin servicio de pago nuevo. Riesgo: cuotas/pausa del proyecto gratis, permisos del usuario, retrasos y expiración push; nunca se promete entrega garantizada. Sin cobros ni gasto autorizado.
