// Web Push worker. Vault retains a stable VAPID pair and cron secret, never public private material.
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';
import { timingSafeEqual } from 'node:crypto';
const env = (name: string) => Deno.env.get(name) || '';
const origin = 'https://kelffren.github.io';
const cors = { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Content-Type': 'application/json' };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
function isPushEndpoint(endpoint: string) {
  try {
    const u = new URL(endpoint);
    return u.protocol === 'https:' && !u.port && !u.username && !u.password &&
      (u.hostname.endsWith('.push.apple.com') || u.hostname === 'push.apple.com' ||
        u.hostname === 'fcm.googleapis.com' || u.hostname === 'updates.push.services.mozilla.com');
  } catch { return false; }
}
/** Fetch stable keys; candidate keys are generated once per cold start, never logged. */
let configPromise: Promise<any> | undefined;
function config() {
  if (!configPromise) configPromise = (async () => {
    const candidate = webpush.generateVAPIDKeys();
    const { data, error } = await db.rpc('kelo_reminder_config', { p_public: candidate.publicKey, p_private: candidate.privateKey });
    if (error || !data?.publicKey || !data?.privateKey || !data?.cronSecret) throw Error('config_failed');
    return data;
  })().catch(error => { configPromise = undefined; throw error; });
  return configPromise;
}
function authorizedCron(received: string | null, expected: string) {
  const a = new TextEncoder().encode(received || ''), b = new TextEncoder().encode(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
/** Push protocol, not a local notification; service acceptance does not guarantee display. */
async function deliver(subscription: any, payload: object, keys: any) {
  if (!isPushEndpoint(subscription.endpoint)) throw Error('invalid endpoint');
  await webpush.sendNotification(subscription, JSON.stringify(payload), {
    vapidDetails: { subject: 'https://kelffren.github.io/KeloSoftware/', publicKey: keys.publicKey, privateKey: keys.privateKey },
    TTL: 3600, timeout: 10000
  });
}
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'method' }, 405);
  const body = await req.json().catch(() => ({}));
  try {
    if (body.action === 'key' || body.action === 'test') {
      const bearer = req.headers.get('authorization');
      if (!bearer?.startsWith('Bearer ')) return reply({ error: 'unauthorized' }, 401);
      const { data: userData, error: userError } = await db.auth.getUser(bearer.slice(7));
      if (userError || !userData.user) return reply({ error: 'unauthorized' }, 401);
      const keys = await config();
      if (body.action === 'key') return reply({ publicKey: keys.publicKey });
      if (typeof body.endpoint !== 'string' || !isPushEndpoint(body.endpoint)) return reply({ error: 'invalid_device' }, 400);
      const { data: subscription, error } = await db.rpc('kelo_reminder_test_claim', { p_owner: userData.user.id, p_endpoint: body.endpoint });
      if (error || !subscription) return reply({ error: 'device_not_enrolled_or_recent_test' }, 429);
      await deliver(subscription, { kind: 'test', tag: 'kelo-test' }, keys);
      return reply({ accepted: true });
    }
    if (body.action !== 'dispatch' && body.action !== 'health') return reply({ error: 'unauthorized' }, 401);
    const keys = await config();
    if (!authorizedCron(req.headers.get('x-kelo-cron'), keys.cronSecret)) return reply({ error: 'unauthorized' }, 401);
    if (body.action === 'health') return reply({ ready: true });
    const { data, error } = await db.rpc('kelo_reminder_claim');
    if (error) return reply({ error: 'claim_failed' }, 503);
    let sent = 0, failed = 0;
    await Promise.all((data || []).map(async (item: any) => {
      try {
        await deliver(item.subscription, { kind: item.kind, tag: item.task_id }, keys);
        const update = await db.from('kelo_push_deliveries').update({ sent_at: new Date().toISOString() })
          .eq('task_id', item.task_id).eq('device_id', item.device_id);
        if (update.error) throw update.error;
        sent++;
      } catch (e: any) {
        if (e?.statusCode === 404 || e?.statusCode === 410) await db.from('kelo_push_devices').delete().eq('id', item.device_id);
        failed++;
      }
    }));
    return reply({ sent, failed });
  } catch { return reply({ error: 'push_unavailable' }, 503); }
});
