// Scheduled delivery uses standard Web Push; authorization is independent of browser JWT.
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';
const env = (name: string) => Deno.env.get(name) || '';
const origin = 'https://kelffren.github.io';
const cors = { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Content-Type': 'application/json' };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
/** Restrict outgoing requests to official push services, never caller-supplied hosts. */
function isPushEndpoint(endpoint: string) {
  try {
    const u = new URL(endpoint);
    return u.protocol === 'https:' && !u.port && !u.username && !u.password &&
      (u.hostname.endsWith('.push.apple.com') || u.hostname === 'push.apple.com' ||
        u.hostname === 'fcm.googleapis.com' || u.hostname === 'updates.push.services.mozilla.com');
  } catch { return false; }
}
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'method' }, 405);
  const publicKey = env('KELO_VAPID_PUBLIC');
  const privateKey = env('KELO_VAPID_PRIVATE');
  const subject = env('KELO_VAPID_SUBJECT');
  if (!publicKey || !privateKey || !subject) return reply({ error: 'push_not_configured' }, 503);
  const body = await req.json().catch(() => ({}));
  if (body.action === 'key') return reply({ publicKey });
  const secret = env('KELO_REMINDER_CRON_SECRET');
  if (body.action !== 'dispatch' || !secret || req.headers.get('x-kelo-cron') !== secret) return reply({ error: 'unauthorized' }, 401);
  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
  const { data, error } = await db.rpc('kelo_reminder_claim');
  if (error) return reply({ error: 'claim_failed' }, 503);
  let sent = 0, failed = 0;
  await Promise.all((data || []).map(async (item: any) => {
    try {
      if (!isPushEndpoint(item.subscription.endpoint)) throw Error('invalid endpoint');
      // Never expose product, customer, amount or phone on a lock-screen notification.
      await webpush.sendNotification(item.subscription, JSON.stringify({
        kind: item.kind, tag: item.task_id
      }), { vapidDetails: { subject, publicKey, privateKey }, TTL: 3600, timeout: 10000 });
      const update = await db.from('kelo_push_deliveries').update({ sent_at: new Date().toISOString() })
        .eq('task_id', item.task_id).eq('device_id', item.device_id);
      if (update.error) throw update.error;
      sent++;
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) {
        await db.from('kelo_push_devices').delete().eq('id', item.device_id);
      }
      failed++;
    }
  }));
  return reply({ sent, failed });
});
