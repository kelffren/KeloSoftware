import { verifyMetaSignature } from './signature.mjs';
import { ingestWebhook } from './webhook.mjs';
import { beginAuthorization, publicSession } from './signup-machine.mjs';
import { advanceSignup, exchangeSignupCode, noteSignupEvent, selectSignupPhone } from './signup-flow.mjs';
import { guardedGraph } from './graph-guard.mjs';
import { classifyCoexistence } from './coexistence.mjs';
import { startSmbSync } from './sync.mjs';

export function signupConfigured(env) {
  return Boolean(env.META_APP_ID && env.META_SIGNUP_CONFIG_ID && env.APP_SECRET && env.VERIFY_TOKEN);
}

export async function handleWebhook({ raw, signature, secret, ingest }) {
  if (!secret) return { status: 503 };
  if (!verifyMetaSignature(raw, signature, secret)) return { status: 403 };
  let payload;
  try { payload = JSON.parse(Buffer.isBuffer(raw) ? raw.toString('utf8') : raw); }
  catch { return { status: 400 }; }
  try { return { status: 200, result: await ingest(payload) }; }
  catch { return { status: 500 }; }
}

function clean(value, max) {
  return typeof value === 'string' && value.length <= max ? value : '';
}

export function mountWhatsappSignup(app, deps) {
  const graph = guardedGraph(deps.graph);
  const flow = () => ({ graph, seal: deps.seal, unseal: deps.unseal, saveAccount: deps.saveAccount, now: deps.now });

  async function actor(q, s) {
    const auth = await deps.authorize(q.get('authorization') || '');
    if (!auth.ok) { s.sendStatus(auth.status); return null; }
    q.keloOwner = auth.owner;
    return auth;
  }

  function limited(who, s) {
    if (deps.limit && !deps.limit(who.owner)) { s.status(429).json({ error: 'Demasiados intentos' }); return true; }
    return false;
  }

  async function mutate(session) {
    const view = arguments.length > 1 ? arguments[1] : publicSession(session);
    await deps.sessions.put(session);
    return view;
  }

  app.get('/api/whatsapp/signup/config', async (q, s) => {
    const who = await actor(q, s); if (!who) return;
    const env = deps.env;
    s.json({ configured: signupConfigured(env), appId: env.META_APP_ID || null, configId: env.META_SIGNUP_CONFIG_ID || null, version: env.META_VERSION || 'v23.0', coexistence: 'whatsapp_business_app_onboarding' });
  });

  app.post('/api/whatsapp/signup/start', async (q, s) => {
    const who = await actor(q, s); if (!who || limited(who, s)) return;
    if (!signupConfigured(deps.env)) return s.status(503).json({ error: 'Embedded Signup no configurado' });
    const session = await deps.sessions.create(who.owner);
    beginAuthorization(session, deps.now());
    s.json(await mutate(session));
  });

  app.post('/api/whatsapp/signup/exchange', async (q, s) => {
    const who = await actor(q, s); if (!who || limited(who, s)) return;
    const code = clean(q.body?.code, 4096);
    const session = await deps.sessions.get(clean(q.body?.sessionId, 80), who.owner);
    if (!code || !session) return s.status(400).json({ error: 'Sesión o código inválido' });
    const view = await exchangeSignupCode(session, code, { ...flow(), exchange: deps.exchange });
    s.json(await mutate(session, view));
  });

  app.post('/api/whatsapp/signup/event', async (q, s) => {
    const who = await actor(q, s); if (!who) return;
    const session = await deps.sessions.get(clean(q.body?.sessionId, 80), who.owner);
    if (!session) return s.status(404).json({ error: 'Sesión no encontrada' });
    const phoneId = q.body?.phoneId ? clean(String(q.body.phoneId), 32) : null;
    const wabaId = q.body?.wabaId ? clean(String(q.body.wabaId), 32) : null;
    const view = await noteSignupEvent(session, { event: clean(q.body?.event, 80), phoneId: phoneId || null, wabaId: wabaId || null }, flow());
    s.json(await mutate(session, view));
  });

  app.get('/api/whatsapp/signup/:sessionId', async (q, s) => {
    const who = await actor(q, s); if (!who) return;
    const session = await deps.sessions.get(q.params.sessionId, who.owner);
    if (!session) return s.status(404).json({ error: 'Sesión no encontrada' });
    if (deps.now() > session.expiresAt && !['CONNECTED', 'FAILED', 'CANCELLED', 'EXPIRED'].includes(session.state)) {
      session.state = 'EXPIRED';
      session.error = 'Sesión expirada';
      await deps.sessions.put(session);
    }
    s.json(publicSession(session));
  });

  app.post('/api/whatsapp/signup/:sessionId/select-phone', async (q, s) => {
    const who = await actor(q, s); if (!who) return;
    const session = await deps.sessions.get(q.params.sessionId, who.owner);
    if (!session) return s.status(404).json({ error: 'Sesión no encontrada' });
    const view = await selectSignupPhone(session, clean(q.body?.phoneId, 32), flow());
    s.json(await mutate(session, view));
  });

  app.get('/api/whatsapp/health', async (q, s) => {
    const who = await actor(q, s); if (!who) return;
    s.json({
      status: signupConfigured(deps.env) ? 'unknown' : 'configuration_pending',
      signupConfigured: signupConfigured(deps.env),
      webhookReady: Boolean(deps.env.APP_SECRET && deps.env.VERIFY_TOKEN),
      coexistenceVerified: false,
      operational: false,
      note: 'Coexistencia no verificada con un teléfono real en este proceso'
    });
  });

  app.get('/api/whatsapp/accounts/:id/health', (q, s) => accountHealth(q, s, false));
  app.post('/api/whatsapp/accounts/:id/recheck', (q, s) => accountHealth(q, s, true));

  async function accountHealth(q, s, recheck) {
    const who = await actor(q, s); if (!who) return;
    const row = await deps.accountById(q.params.id);
    if (!row) return s.status(404).json({ error: 'Cuenta no encontrada' });
    const base = { id: row.id, label: row.label || row.id, operational: false, coexistenceVerified: false, recheck };
    let token;
    try { token = deps.unseal(row.token); }
    catch { return s.json({ ...base, state: 'action_required', error: 'No se pudo leer la credencial' }); }
    try {
      const phone = await graph(row.id + '?fields=is_on_biz_app,platform_type,status,display_phone_number,verified_name,quality_rating', token);
      const coexistence = classifyCoexistence(phone);
      s.json({ ...base, state: coexistence.state, coexistence, name: phone.verified_name || null, phone: phone.display_phone_number || null, quality: phone.quality_rating || null, reason: 'Falta la prueba real de mensajería' });
    } catch {
      s.json({ ...base, state: 'unknown', error: 'No se pudo consultar Meta' });
    }
  }

  async function sync(q, s, type) {
    const who = await actor(q, s); if (!who) return;
    const row = await deps.accountById(q.params.id);
    if (!row) return s.status(404).json({ error: 'Cuenta no encontrada' });
    let token;
    try { token = deps.unseal(row.token); }
    catch { return s.status(409).json({ error: 'No se pudo leer la credencial' }); }
    let phone;
    try { phone = await graph(row.id + '?fields=is_on_biz_app,platform_type,status', token); }
    catch { return s.status(502).json({ error: 'No se pudo comprobar coexistencia. No se solicitó sincronización.' }); }
    const coexistence = classifyCoexistence(phone);
    if (coexistence.state !== 'confirmed') return s.status(409).json({ error: 'Coexistencia no confirmada por Meta. No se solicitó sincronización.', coexistence });
    try {
      const result = await startSmbSync({ graph, token, phoneId: row.id, type, already: () => deps.syncAlready(row.id, type) });
      if (!result.ok) return s.status(result.status).json({ error: result.error });
      await deps.syncMark(row.id, type);
      s.json({ state: 'requested', type });
    } catch {
      s.status(502).json({ error: 'Meta no aceptó la sincronización. El número no fue dado de baja.' });
    }
  }

  app.post('/api/whatsapp/accounts/:id/sync/contacts', (q, s) => sync(q, s, 'smb_app_state_sync'));
  app.post('/api/whatsapp/accounts/:id/sync/history', (q, s) => sync(q, s, 'history'));
  app.get('/api/whatsapp/accounts/:id/sync/status', async (q, s) => {
    const who = await actor(q, s); if (!who) return;
    s.json({
      contacts: await deps.syncAlready(q.params.id, 'smb_app_state_sync') ? 'requested' : 'not_requested',
      history: await deps.syncAlready(q.params.id, 'history') ? 'requested' : 'not_requested'
    });
  });
}

export function webhookIngest(payload, hooks) {
  return ingestWebhook(payload, hooks);
}
