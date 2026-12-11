/**
 * Pruebas del motor Instagram «Comenta 100» con follow gate.
 * Todo con fetch mockeado: ninguna llamada real a Meta, ningún DM real.
 * Correr: node --test tests/instagram-100-gate.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import {
  configFromEnv, matchesKeyword, createGateEngine, createMemoryGateStore, createSupabaseGateStore,
  mountInstagramGate, FOLLOW_CHECK_PAYLOAD, DEFAULT_BOOK_LINK,
} from '../src/instagram/gate.mjs';

const ENV = {
  INSTAGRAM_APP_SECRET: 'test-secret',
  INSTAGRAM_VERIFY_TOKEN: 'test-verify',
  INSTAGRAM_ACCESS_TOKEN: 'test-token',
  INSTAGRAM_USER_ID: '17841480829670489',
};

/** Fetch falso que registra llamadas y responde según una tabla de rutas. */
function fakeFetch(routes) {
  const calls = [];
  const fetchImpl = async (url, opts = {}) => {
    const body = opts.body ? JSON.parse(opts.body) : null;
    calls.push({ url: String(url), method: opts.method || 'GET', body, headers: opts.headers });
    for (const [match, respond] of routes) {
      if (String(url).includes(match)) {
        const { status = 200, json = { success: true } } =
          typeof respond === 'function' ? respond(calls.length) : respond;
        return { ok: status < 400, status, json: async () => json };
      }
    }
    return { ok: true, status: 200, json: async () => ({ success: true }) };
  };
  return { fetchImpl, calls };
}

function engineWith(routes, store = createMemoryGateStore()) {
  const { fetchImpl, calls } = fakeFetch(routes);
  const config = configFromEnv(ENV);
  const engine = createGateEngine({ config, fetchImpl, store, log: { warn() {} }, retryDelayMs: 0, sendRetryDelaysMs: [0, 0, 0] });
  return { engine, calls, config };
}

const commentPayload = (text = '100', commentId = 'c1', fromId = '999') => ({
  object: 'instagram',
  entry: [{
    id: ENV.INSTAGRAM_USER_ID,
    changes: [{ field: 'comments', value: { id: commentId, text, from: { id: fromId, username: 'fan' }, media: { id: 'm1' } } }],
  }],
});

const postbackPayload = (senderId = '999', timestamp = 123) => ({
  object: 'instagram',
  entry: [{
    id: ENV.INSTAGRAM_USER_ID,
    messaging: [{ sender: { id: senderId }, timestamp, postback: { payload: FOLLOW_CHECK_PAYLOAD, title: 'Ya te sigo 👍' } }],
  }],
});

test('config: inerte sin env vars, habilitado con las 4 requeridas', () => {
  const empty = configFromEnv({});
  assert.equal(empty.enabled, false);
  assert.deepEqual(empty.missing, [
    'INSTAGRAM_APP_SECRET', 'INSTAGRAM_VERIFY_TOKEN', 'INSTAGRAM_ACCESS_TOKEN', 'INSTAGRAM_USER_ID',
  ]);
  const full = configFromEnv(ENV);
  assert.equal(full.enabled, true);
  assert.deepEqual(full.keywords, ['100', 'cien']);
  assert.equal(full.bookLink, DEFAULT_BOOK_LINK);
});

test('keyword: token completo, acentos y mayúsculas; sin falsos positivos', () => {
  const kw = ['100', 'cien'];
  for (const yes of ['100', '¡100!', '#100', 'quiero el 100 porfa', 'Cien', 'CIÉN 🙏']) {
    assert.equal(matchesKeyword(yes, kw), true, yes);
  }
  for (const no of ['1000', '2100', 'ciencias', 'quiero100', 'cienaga', 'gracias']) {
    assert.equal(matchesKeyword(no, kw), false, no);
  }
});

test('comentario 100: respuesta pública + private reply con botones exactos, sin link', async () => {
  const { engine, calls } = engineWith([]);
  const [result] = await engine.handlePayload(commentPayload());
  assert.equal(result.publicReply, 'sent');
  assert.equal(result.privateReply, 'sent');
  assert.equal(calls.length, 2);

  const [dm, pub] = calls; // DM primero, respuesta pública después (H5)
  assert.match(pub.url, /\/c1\/replies$/);
  assert.equal(pub.method, 'POST');
  assert.ok(pub.body.message.includes('DM'));

  assert.match(dm.url, new RegExp(`/${ENV.INSTAGRAM_USER_ID}/messages$`));
  assert.deepEqual(dm.body.recipient, { comment_id: 'c1' });
  const payload = dm.body.message.attachment.payload;
  assert.equal(payload.template_type, 'button');
  assert.ok(!payload.text.includes('http'), 'el gate nunca lleva el link');
  assert.deepEqual(payload.buttons, [
    { type: 'web_url', url: 'https://www.instagram.com/keloacademy/', title: 'Ver perfil' },
    { type: 'postback', title: 'Ya te sigo 👍', payload: FOLLOW_CHECK_PAYLOAD },
  ]);
  assert.equal(dm.headers.Authorization, 'Bearer test-token');
});

test('dedupe: el mismo comentario reintentado por Meta no duplica envíos', async () => {
  const { engine, calls } = engineWith([]);
  await engine.handlePayload(commentPayload());
  const [again] = await engine.handlePayload(commentPayload());
  assert.equal(again.publicReply, 'duplicate');
  assert.equal(again.privateReply, 'duplicate');
  assert.equal(calls.length, 2, 'solo los 2 envíos originales');
});

test('comentario sin keyword y comentario propio se ignoran', async () => {
  const { engine, calls } = engineWith([]);
  const [a] = await engine.handlePayload(commentPayload('qué buen video'));
  const [b] = await engine.handlePayload(commentPayload('100', 'c2', ENV.INSTAGRAM_USER_ID));
  assert.equal(a.skipped, 'no_keyword');
  assert.equal(b.skipped, 'own_comment');
  assert.equal(calls.length, 0);
});

test('gate true: seguidor confirmado recibe el link por DM', async () => {
  const { engine, calls } = engineWith([
    ['fields=name', { json: { username: 'fan', is_user_follow_business: true } }],
  ]);
  const [result] = await engine.handlePayload(postbackPayload());
  assert.equal(result.action, 'book_sent');
  const dm = calls.find((c) => c.url.endsWith('/messages'));
  assert.deepEqual(dm.body.recipient, { id: '999' });
  assert.ok(dm.body.message.text.includes(DEFAULT_BOOK_LINK));
});

test('gate false: no seguidor recibe el gate otra vez, jamás el link', async () => {
  const { engine, calls } = engineWith([
    ['fields=name', { json: { username: 'fan', is_user_follow_business: false } }],
  ]);
  const [result] = await engine.handlePayload(postbackPayload());
  assert.equal(result.action, 'gate_repeated');
  const dm = calls.find((c) => c.url.endsWith('/messages'));
  const payload = dm.body.message.attachment.payload;
  assert.equal(payload.template_type, 'button');
  assert.ok(!JSON.stringify(dm.body).includes(DEFAULT_BOOK_LINK));
});

test('fail-closed: si Meta no devuelve el campo, reintenta y no manda link', async () => {
  const { engine, calls } = engineWith([
    ['fields=name', { json: { username: 'fan' } }], // sin is_user_follow_business
  ]);
  const [result] = await engine.handlePayload(postbackPayload());
  assert.equal(result.action, 'verify_retry');
  const profileCalls = calls.filter((c) => c.url.includes('fields=name'));
  assert.equal(profileCalls.length, 2, 'un reintento del chequeo');
  const dm = calls.find((c) => c.url.endsWith('/messages'));
  assert.ok(!JSON.stringify(dm.body).includes(DEFAULT_BOOK_LINK));
  assert.ok(dm.body.message.attachment.payload.text.includes('Ya te sigo'));
});

test('texto «ya te sigo» por DM también dispara el chequeo (consentimiento seguro)', async () => {
  const { engine, calls } = engineWith([
    ['fields=name', { json: { is_user_follow_business: true } }],
  ]);
  const payload = {
    object: 'instagram',
    entry: [{
      id: ENV.INSTAGRAM_USER_ID,
      messaging: [{ sender: { id: '999' }, message: { mid: 'mid1', text: 'Ya te sigo 👍' } }],
    }],
  };
  const [result] = await engine.handlePayload(payload);
  assert.equal(result.action, 'book_sent');
  // Reintento del mismo mid: duplicado, sin segundo DM.
  const [again] = await engine.handlePayload(payload);
  assert.equal(again.skipped, 'duplicate');
  assert.equal(calls.filter((c) => c.url.endsWith('/messages')).length, 1);
});

test('keyword por DM manda el gate (respaldo si el comentario no llegó)', async () => {
  const { engine, calls } = engineWith([]);
  const payload = {
    object: 'instagram',
    entry: [{
      id: ENV.INSTAGRAM_USER_ID,
      messaging: [{ sender: { id: '999' }, message: { mid: 'mid2', text: '100' } }],
    }],
  };
  const [result] = await engine.handlePayload(payload);
  assert.equal(result.action, 'gate_sent');
  assert.equal(calls.length, 1);
  assert.ok(!JSON.stringify(calls[0].body).includes(DEFAULT_BOOK_LINK));
});

/** Levanta la app Express montada en un puerto efímero para probar HTTP real. */
async function withServer(env, fn) {
  const express = (await import('express')).default;
  const app = express();
  const { fetchImpl, calls } = fakeFetch([]);
  mountInstagramGate(app, { env, fetchImpl, store: createMemoryGateStore(), log: { warn() {} } });
  const server = app.listen(0);
  try {
    await fn(`http://127.0.0.1:${server.address().port}`, calls);
  } finally {
    server.close();
  }
}

test('webhook GET: devuelve hub.challenge solo con verify token correcto', async () => {
  await withServer(ENV, async (base) => {
    const ok = await fetch(`${base}/instagram/webhook?hub.mode=subscribe&hub.verify_token=test-verify&hub.challenge=abc123`);
    assert.equal(ok.status, 200);
    assert.equal(await ok.text(), 'abc123');
    const bad = await fetch(`${base}/instagram/webhook?hub.mode=subscribe&hub.verify_token=malo&hub.challenge=abc123`);
    assert.equal(bad.status, 403);
  });
});

test('webhook POST: firma inválida rechazada; firma válida procesa', async () => {
  await withServer(ENV, async (base, calls) => {
    const raw = JSON.stringify(commentPayload('100', 'c-firma'));
    const bad = await fetch(`${base}/instagram/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-hub-signature-256': 'sha256=deadbeef' },
      body: raw,
    });
    assert.equal(bad.status, 403);
    assert.equal(calls.length, 0);

    const signature = 'sha256=' + createHmac('sha256', 'test-secret').update(raw).digest('hex');
    const ok = await fetch(`${base}/instagram/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-hub-signature-256': signature },
      body: raw,
    });
    assert.equal(ok.status, 200);
    // El proceso es en segundo plano: esperar a que salgan los 2 envíos.
    for (let i = 0; i < 50 && calls.length < 2; i++) {
      await new Promise((r) => setTimeout(r, 10));
    }
    assert.equal(calls.length, 2);
  });
});

test('sin env vars: health reporta missing y webhook responde 503 seguro', async () => {
  await withServer({}, async (base) => {
    const health = await (await fetch(`${base}/instagram/health`)).json();
    assert.equal(health.enabled, false);
    assert.ok(health.missing.includes('INSTAGRAM_ACCESS_TOKEN'));
    const post = await fetch(`${base}/instagram/webhook`, { method: 'POST', body: '{}' });
    assert.equal(post.status, 503);
  });
});

test('H3: postback sin timestamp no bloquea taps futuros', async () => {
  const { engine } = engineWith([
    ['fields=name', { json: { is_user_follow_business: false } }],
  ]);
  const noTs = {
    object: 'instagram',
    entry: [{ id: ENV.INSTAGRAM_USER_ID, messaging: [{ sender: { id: '999' }, postback: { payload: FOLLOW_CHECK_PAYLOAD } }] }],
  };
  const [a] = await engine.handlePayload(noTs);
  const [b] = await engine.handlePayload(noTs);
  assert.equal(a.action, 'gate_repeated');
  assert.equal(b.action, 'gate_repeated');
});

test('H1: Graph 500 transitorio se reintenta y el DM sale', async () => {
  let dmAttempts = 0;
  const { engine, calls } = engineWith([
    ['/messages', () => (++dmAttempts < 3
      ? { status: 500, json: { error: { message: 'boom' } } }
      : { status: 200, json: { message_id: 'ok' } })],
  ]);
  const [result] = await engine.handlePayload(commentPayload());
  assert.equal(result.privateReply, 'sent');
  assert.equal(dmAttempts, 3);
  assert.equal(result.publicReply, 'sent');
});

test('H2: dedupe Supabase consistente aunque parpadee', async () => {
  let supabaseUp = true;
  const inserted = new Set();
  const fetchImpl = async (url, opts = {}) => {
    if (!supabaseUp) throw new Error('down');
    if (opts.method === 'DELETE') return { ok: true, status: 204, json: async () => [] };
    const key = JSON.parse(opts.body).event_key;
    if (inserted.has(key)) return { ok: true, status: 200, json: async () => [] };
    inserted.add(key);
    return { ok: true, status: 201, json: async () => [{ event_key: key }] };
  };
  const store = createSupabaseGateStore({ url: 'https://x.supabase.co', key: 'k', fetchImpl, log: { warn() {} } });
  assert.equal(await store.claim('comment:c1:dm'), true);
  supabaseUp = false; // parpadea: la memoria sigue bloqueando
  assert.equal(await store.claim('comment:c1:dm'), false);
  supabaseUp = true;
  assert.equal(await store.claim('comment:c1:dm'), false);
  assert.equal(await store.claim('comment:c2:dm'), true);
});

test('H8: host fuera de allowlist deja el motor inerte', () => {
  const bad = configFromEnv({ ...ENV, INSTAGRAM_API_HOST: 'evil.example.com' });
  assert.equal(bad.enabled, false);
  assert.ok(bad.missing.some((m) => m.startsWith('INSTAGRAM_API_HOST')));
});

/** Levanta servidor con rutas fetch y tokenStore controlables (callback). */
async function withCallbackServer(env, routes, tokenStore, fn) {
  const express = (await import('express')).default;
  const app = express();
  const { fetchImpl, calls } = fakeFetch(routes);
  mountInstagramGate(app, {
    env, fetchImpl, store: createMemoryGateStore(), tokenStore, log: { warn() {}, log() {} },
  });
  const server = app.listen(0);
  try {
    await fn(`http://127.0.0.1:${server.address().port}`, calls);
  } finally {
    server.close();
  }
}

const OAUTH_ENV = {
  INSTAGRAM_APP_ID: 'app-123',
  INSTAGRAM_APP_SECRET: 'app-secret',
  INSTAGRAM_VERIFY_TOKEN: 'test-verify',
};
const OAUTH_ROUTES = [
  ['/oauth/access_token', { json: { access_token: 'suat-token-secreto', token_type: 'bearer' } }],
  ['assigned_instagram_accounts', {
    json: { data: [{ id: '17841480829670489', username: 'keloacademy' }] },
  }],
  ['subscribed_apps', { json: { success: true } }],
];

test('callback éxito: intercambia código, descubre cuenta, sella token y no lo filtra', async () => {
  const saved = [];
  const tokenStore = { save: async (row) => saved.push(row), load: async () => null };
  await withCallbackServer(OAUTH_ENV, OAUTH_ROUTES, tokenStore, async (base, calls) => {
    const r = await fetch(`${base}/instagram/callback?code=codigo-abc`);
    const html = await r.text();
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('cache-control'), 'no-store');
    assert.ok(html.includes('@keloacademy conectado'));
    assert.ok(!html.includes('suat-token-secreto'), 'el token jamás va en la página');
    assert.ok(!html.includes('app-secret'));
    // Intercambio exacto: client_id/secret, redirect_uri registrado y code.
    const exchange = new URL(calls[0].url);
    assert.equal(exchange.origin + exchange.pathname,
      'https://graph.facebook.com/v27.0/oauth/access_token');
    assert.equal(exchange.searchParams.get('client_id'), 'app-123');
    assert.equal(exchange.searchParams.get('client_secret'), 'app-secret');
    assert.equal(exchange.searchParams.get('redirect_uri'),
      'https://kelo-software-inbox.onrender.com/instagram/callback');
    assert.equal(exchange.searchParams.get('code'), 'codigo-abc');
    // Descubrimiento con Bearer y suscripción de webhooks.
    assert.ok(calls[1].url.includes('/me/assigned_instagram_accounts'));
    assert.equal(calls[1].headers.Authorization, 'Bearer suat-token-secreto');
    assert.ok(calls.some((c) => c.url.includes('subscribed_apps')));
    assert.deepEqual(saved, [{
      igUserId: '17841480829670489', username: 'keloacademy', token: 'suat-token-secreto',
    }]);
    // Motor usable en caliente: health pasa a enabled sin pegar token en env.
    const health = await (await fetch(`${base}/instagram/health`)).json();
    assert.equal(health.enabled, true);
    assert.equal(health.callbackReady, true);
  });
});

test('callback cuenta ajena: rechaza y no guarda nada', async () => {
  const saved = [];
  const routes = [
    ['/oauth/access_token', { json: { access_token: 'token-ajeno' } }],
    ['assigned_instagram_accounts', { json: { data: [{ id: '111', username: 'otra.cuenta' }] } }],
  ];
  await withCallbackServer(OAUTH_ENV, routes,
    { save: async (row) => saved.push(row), load: async () => null },
    async (base) => {
      const r = await fetch(`${base}/instagram/callback?code=x`);
      assert.equal(r.status, 403);
      assert.ok(!(await r.text()).includes('token-ajeno'));
      assert.equal(saved.length, 0);
      const health = await (await fetch(`${base}/instagram/health`)).json();
      assert.equal(health.enabled, false);
    });
});

test('callback error de Meta, sin code, denegación y sin env', async () => {
  await withCallbackServer(OAUTH_ENV,
    [['/oauth/access_token', { status: 400, json: { error: { message: 'bad code' } } }]],
    null,
    async (base) => {
      const bad = await fetch(`${base}/instagram/callback?code=malo`);
      assert.equal(bad.status, 502);
      assert.ok((await bad.text()).includes('URL de redirección'));
      const noCode = await fetch(`${base}/instagram/callback`);
      assert.equal(noCode.status, 400);
      const denied = await fetch(`${base}/instagram/callback?error=access_denied&error_description=%3Cscript%3E`);
      assert.equal(denied.status, 400);
      assert.ok(!(await denied.text()).includes('<script>'), 'no refleja input');
    });
  await withCallbackServer({}, [], null, async (base, calls) => {
    const r = await fetch(`${base}/instagram/callback?code=x`);
    assert.equal(r.status, 503);
    assert.ok((await r.text()).includes('INSTAGRAM_APP_ID'));
    assert.equal(calls.length, 0, 'sin env no llama a Meta');
  });
});

test('arranque con token sellado: carga y habilita sin env de token', async () => {
  const tokenStore = {
    load: async () => ({ token: 'token-sellado', igUserId: '17841480829670489', username: 'keloacademy' }),
    save: async () => {},
  };
  await withCallbackServer(
    { INSTAGRAM_APP_SECRET: 's', INSTAGRAM_VERIFY_TOKEN: 'v' }, [], tokenStore,
    async (base) => {
      for (let i = 0; i < 50; i++) {
        const health = await (await fetch(`${base}/instagram/health`)).json();
        if (health.enabled) return;
        await new Promise((r) => setTimeout(r, 10));
      }
      assert.fail('el token sellado no habilitó el motor');
    });
});
