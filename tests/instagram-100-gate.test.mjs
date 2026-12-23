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
          typeof respond === 'function' ? respond(calls.length, body, String(url)) : respond;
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
  const sends = calls.filter((c) => c.method === 'POST');
  assert.equal(sends.length, 2);
  const [dm, pub] = sends; // DM primero, respuesta pública después (H5)
  assert.match(pub.url, /\/c1\/replies$/);
  assert.equal(pub.method, 'POST');
  assert.ok(pub.body.message.length > 10);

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
  assert.equal(calls.filter((c) => c.method === 'POST').length, 2, 'solo los 2 envíos originales');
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
  assert.ok(dm.body.message.attachment.payload.text.toLowerCase().includes('ya te sigo'));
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
    for (let i = 0; i < 50 && calls.filter((c) => c.method === 'POST').length < 2; i++) {
      await new Promise((r) => setTimeout(r, 10));
    }
    assert.equal(calls.filter((c) => c.method === 'POST').length, 2);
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

// ── Mensajes variados personalizados + backfill (2026-12-10) ─────────────
import {
  GATE_TEMPLATES, NOT_FOLLOWING_TEMPLATES, BOOK_TEMPLATES, PUBLIC_REPLY_TEMPLATES,
  personalizedText, connectionLine, sanitizeOpener, secretMatchesHash, gateMessage,
} from '../src/instagram/gate.mjs';
import { createHash } from 'node:crypto';

test('plantillas: variedad determinista, nombre, respaldo username, sin link en gate, máx 2 emojis', () => {
  const texts = new Set();
  let conNombre = 0;
  for (let i = 0; i < 40; i++) {
    const t = personalizedText(GATE_TEMPLATES, { seed: 'autor-' + i, name: 'María López', username: 'maria' });
    texts.add(t);
    // Tono humano: el nombre va en la mayoría, no como molde obligatorio.
    if (t.includes('María')) conNombre++;
    assert.ok(!t.includes('http'), 'gate sin link: ' + t);
    assert.ok((t.match(/\p{Extended_Pictographic}/gu) || []).length <= 2, t);
  }
  assert.ok(conNombre >= 20, 'nombre en la mayoría: ' + conNombre + '/40');
  assert.ok(texts.size >= 4, 'variedad real: ' + texts.size);
  // Determinista: mismo seed, mismo texto (reintentos no cambian).
  const a = personalizedText(GATE_TEMPLATES, { seed: 'c123', name: 'Juan' });
  const b = personalizedText(GATE_TEMPLATES, { seed: 'c123', name: 'Juan' });
  assert.equal(a, b);
  // Respaldo sin nombre: username; sin ninguno: saludo genérico.
  const conUsername = Array.from({ length: 40 }, (_, i) =>
    personalizedText(GATE_TEMPLATES, { seed: 'u' + i, username: 'fan.01' }));
  assert.ok(conUsername.some((t) => t.includes('@fan.01')), 'respaldo username aparece');
  const sinNombre = personalizedText(GATE_TEMPLATES, { seed: 'x' });
  assert.ok(!sinNombre.includes('{'), sinNombre);
  for (const tpl of [...NOT_FOLLOWING_TEMPLATES, ...PUBLIC_REPLY_TEMPLATES]) {
    const t = personalizedText([tpl], { seed: 's', name: 'Ana' });
    assert.ok(!t.includes('http'), t);
  }
  for (const tpl of BOOK_TEMPLATES) {
    const t = personalizedText([tpl], { seed: 's', name: 'Ana', link: DEFAULT_BOOK_LINK });
    assert.ok(t.includes(DEFAULT_BOOK_LINK), t);
  }
});

test('señales legítimas: oficio, bandera/país explícito, tema del reel, tono, genérica', () => {
  assert.match(connectionLine({ username: 'richardmrdrummer' }), /musica/);
  assert.match(connectionLine({ name: 'Carlos Barber' }), /oficio|clientes/);
  assert.match(connectionLine({ name: 'Ana 🇩🇴' }), /República Dominicana/);
  assert.match(connectionLine({ username: 'mexicano.en.ny' }), /México/);
  assert.match(connectionLine({ caption: 'Preguntas para tu trabajo en inglés' }), /trabajo/);
  assert.match(connectionLine({ caption: 'El pasado en inglés, fácil' }), /pasado/);
  assert.match(connectionLine({ commentText: '100 gracias' }), /energia/);
  assert.match(connectionLine({ commentText: '100 please' }), /claro que si/);
  const generic = connectionLine({ name: 'Luis', seed: 'luis' });
  assert.ok(generic.length > 10 && !/perfil|analiz/i.test(generic));
});

test('opener externo: válido se aplica; con URL o largo se descarta', () => {
  const config = configFromEnv(ENV);
  const ok = gateMessage(config, { seed: 'a1', name: 'Pedro', opener: 'Vi que llevas años en la construcción aquí y eso se respeta.' });
  assert.ok(ok.attachment.payload.text.includes('construcción'));
  assert.ok(!ok.attachment.payload.text.includes('http'));
  assert.equal(sanitizeOpener('Mira esto https://ejemplo.com ahora mismo por favor'), '');
  assert.equal(sanitizeOpener('Entra a www.ejemplo.com y descarga tu libro gratis'), '');
  assert.equal(sanitizeOpener('corto'), '');
  const discarded = gateMessage(config, { seed: 'a1', name: 'Pedro', opener: 'Descarga en ejemplo.com tu libro gratis hoy' });
  assert.ok(!discarded.attachment.payload.text.includes('ejemplo.com'));
});

const BACKFILL_NOW = Date.parse('2026-12-10T22:48:00Z');
const iso = (hoursAgo) => new Date(BACKFILL_NOW - hoursAgo * 3600 * 1000).toISOString();
function backfillRoutes() {
  return [
    ['/media?', { json: { data: [
      { id: 'm1', timestamp: iso(72), comments_count: 6, caption: 'Preguntas para tu trabajo' },
      { id: 'm2', timestamp: iso(30), comments_count: 2, caption: 'El pasado en inglés' },
    ] } }],
    ['/m1/comments', { json: { data: [
      { id: 'cA1', text: '100', timestamp: iso(50), from: { id: 'A', username: 'ana', name: 'Ana Ruiz' } },
      { id: 'cA2', text: '100', timestamp: iso(10), from: { id: 'A', username: 'ana', name: 'Ana Ruiz' } },
      { id: 'cB', text: 'cien gracias', timestamp: iso(20), from: { id: 'B', username: 'beto' } },
      { id: 'cC', text: '100', timestamp: iso(24 * 8), from: { id: 'C', username: 'viejo' } },
      { id: 'cD', text: '1000', timestamp: iso(5), from: { id: 'D', username: 'mil' } },
      { id: 'cOwn', text: '100', timestamp: iso(4), from: { id: ENV.INSTAGRAM_USER_ID, username: 'keloacademy' } },
    ] } }],
    ['/m2/comments', { json: { data: [
      { id: 'cE', text: '100', timestamp: iso(8), from: { id: 'E', username: 'ya.contestado' } },
      { id: 'cF', text: '100 please', timestamp: iso(6), from: { id: 'F', username: 'fran' } },
      { id: 'cG', text: '100', timestamp: iso(3), from: { id: 'G', username: 'gabi', name: 'Gabi' } },
    ] } }],
    // Chequeo anti-duplicado: sin respuestas previas (y POST pública OK).
    ['/replies', { json: { data: [] } }],
  ];
}

test('backfill: filtro 7 días/keyword/propio, dedupe autor y comment_id, DM antes que público, resumen', async () => {
  const store = createMemoryGateStore();
  await store.claim('comment:cE:dm');
  await store.claim('comment:cE:public');
  const { engine, calls } = engineWith(backfillRoutes(), store);
  const summary = await engine.backfill({
    now: BACKFILL_NOW, paceMs: 0,
    openers: {
      G: 'Vi que estás empezando de cero aquí y eso tiene mucho mérito.',
      F: 'Descarga tu libro en ejemplo.com ahora mismo gratis',
    },
  });
  assert.equal(summary.candidates, 6); // A×2, B, E, F, G (fuera: viejo, 1000, propio)
  assert.equal(summary.uniqueAuthors, 5);
  assert.equal(summary.authorDuplicates, 1);
  assert.equal(summary.sent, 4);
  assert.equal(summary.duplicates, 1);
  assert.equal(summary.publicReplies, 4);
  assert.equal(summary.failed, 0);
  const dms = calls.filter((c) => c.url.endsWith('/messages'));
  assert.deepEqual(dms.map((c) => c.body.recipient.comment_id), ['cB', 'cA2', 'cF', 'cG'],
    'más viejo primero y solo el comentario reciente de Ana');
  const dmA = dms.find((c) => c.body.recipient.comment_id === 'cA2');
  assert.ok(dmA.body.message.attachment.payload.text.includes('Ana'), dmA.body.message.attachment.payload.text);
  assert.ok(!JSON.stringify(dmA.body).includes(DEFAULT_BOOK_LINK));
  const dmG = dms.find((c) => c.body.recipient.comment_id === 'cG');
  assert.ok(dmG.body.message.attachment.payload.text.includes('empezando de cero'),
    'opener aplicado a su autor');
  const dmF = dms.find((c) => c.body.recipient.comment_id === 'cF');
  assert.ok(!dmF.body.message.attachment.payload.text.includes('ejemplo.com'),
    'opener con URL descartado, plantilla en su lugar');
  // DM antes que su respuesta pública.
  const idxDm = calls.findIndex((c) => c.body?.recipient?.comment_id === 'cB');
  const idxPub = calls.findIndex((c) => c.method === 'POST' && c.url.endsWith('/cB/replies'));
  assert.ok(idxDm >= 0 && idxPub > idxDm);
});

test('backfill tope de seguridad: capReached y remaining', async () => {
  const { engine } = engineWith(backfillRoutes());
  const summary = await engine.backfill({ now: BACKFILL_NOW, paceMs: 0, maxSends: 2 });
  assert.equal(summary.sent, 2);
  assert.equal(summary.capReached, true);
  assert.equal(summary.remaining, 3);
});

/** Servidor con hash de token de prueba inyectado. */
async function withBackfillServer(routes, fn, { fetchWrapper = null } = {}) {
  const express = (await import('express')).default;
  const app = express();
  const fake = fakeFetch(routes);
  const calls = fake.calls;
  const fetchImpl = fetchWrapper ? fetchWrapper(fake.fetchImpl) : fake.fetchImpl;
  const testToken = 'token-de-prueba-un-solo-uso';
  mountInstagramGate(app, {
    env: ENV, fetchImpl, store: createMemoryGateStore(),
    log: { warn() {}, log() {} }, backfillPaceMs: 0,
    backfillTokenHash: createHash('sha256').update(testToken).digest('hex'),
  });
  const server = app.listen(0);
  try {
    await fn(`http://127.0.0.1:${server.address().port}`, calls, testToken);
  } finally {
    server.close();
  }
}

/** Consulta el status del job (header, nunca token en URL) hasta done/error. */
async function waitBackfillJob(base, jobId, token) {
  for (let i = 0; i < 200; i++) {
    const res = await fetch(`${base}/instagram/backfill/status?jobId=${jobId}`, {
      headers: { 'x-kelo-backfill-token': token },
    });
    assert.equal(res.status, 200);
    const json = await res.json();
    if (json.status !== 'running') return json;
    await new Promise((r) => setTimeout(r, 5));
  }
  throw new Error('job no terminó');
}

/** POST JSON del backfill (202) + espera el job y devuelve su status final. */
async function postBackfillAndWait(base, token, body) {
  const res = await fetch(`${base}/instagram/backfill`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, openers: {}, ...body }),
  });
  assert.equal(res.status, 202, 'POST asíncrono responde 202 sin esperar la corrida');
  const accepted = await res.json();
  assert.equal(accepted.ok, true);
  assert.ok(accepted.jobId);
  return waitBackfillJob(base, accepted.jobId, token);
}

test('backfill HTTP: formulario, frase incorrecta no ejecuta, correcta resume en español', async () => {
  await withBackfillServer(backfillRoutes(), async (base, calls) => {
    const form = await fetch(`${base}/instagram/backfill`);
    assert.equal(form.status, 200);
    assert.equal(form.headers.get('cache-control'), 'no-store');
    assert.ok((await form.text()).includes('frase de verificación'));
    const bad = await fetch(`${base}/instagram/backfill`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'verify_token=incorrecta',
    });
    assert.equal(bad.status, 403);
    assert.equal(calls.length, 0, 'frase incorrecta: ninguna llamada a Meta');
    const ok = await fetch(`${base}/instagram/backfill`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'verify_token=test-verify',
    });
    assert.equal(ok.status, 202, 'formulario también asíncrono: no espera minutos');
    const html = await ok.text();
    assert.ok(html.includes('Backfill en curso'));
    assert.ok(!html.includes('test-verify'), 'la frase no se refleja');
    const jobId = html.match(/name="jobId" value="([^"]+)"/)?.[1];
    assert.ok(jobId, 'la página de estado trae el jobId');
    // Estado con frase incorrecta: 403 y sin resumen.
    const badStatus = await fetch(`${base}/instagram/backfill/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `verify_token=incorrecta&jobId=${jobId}`,
    });
    assert.equal(badStatus.status, 403);
    // Espera a que termine y consulta el resumen con la frase.
    let statusHtml = '';
    for (let i = 0; i < 200; i++) {
      const st = await fetch(`${base}/instagram/backfill/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `verify_token=test-verify&jobId=${jobId}`,
      });
      assert.equal(st.status, 200);
      statusHtml = await st.text();
      if (statusHtml.includes('Backfill terminado')) break;
      await new Promise((r) => setTimeout(r, 5));
    }
    assert.ok(statusHtml.includes('Backfill terminado'));
    assert.ok(statusHtml.includes('personas'));
    assert.ok(!statusHtml.includes('test-verify'), 'la frase no se refleja');
  });
});

test('backfill JSON: token de un solo uso con openers; incorrecto y reutilizado rechazados', async () => {
  assert.equal(secretMatchesHash('x', createHash('sha256').update('x').digest('hex')), true);
  assert.equal(secretMatchesHash('y', createHash('sha256').update('x').digest('hex')), false);
  await withBackfillServer(backfillRoutes(), async (base, calls, testToken) => {
    const post = (body) => fetch(`${base}/instagram/backfill`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const bad = await post({ token: 'malo', openers: {} });
    assert.equal(bad.status, 403);
    assert.equal(calls.length, 0);
    const json = await postBackfillAndWait(base, testToken, {
      openers: { G: 'Vi que estás empezando de cero aquí y eso tiene mucho mérito.' },
    });
    assert.equal(json.ok, true);
    assert.equal(json.status, 'done');
    assert.equal(json.summary.sent, 5);
    assert.ok(!JSON.stringify(json).includes('empezando de cero'), 'resumen sin textos personales');
    const dmG = calls.find((c) => c.body?.recipient?.comment_id === 'cG');
    assert.ok(dmG.body.message.attachment.payload.text.includes('empezando de cero'));
    const again = await post({ token: testToken, openers: {} });
    assert.equal(again.status, 403, 'token consumido no se reutiliza');
  });
});


// ── Segunda tanda backfill (2026-12-11): token nuevo, ritmo 3 s,
//    failureCodes, freno por fallos consecutivos y maxSends ─────────────
import {
  BACKFILL_ONE_TIME_TOKEN_SHA256, BACKFILL_DEFAULT_PACE_MS,
  BACKFILL_MAX_SENDS_CAP, BACKFILL_CONSECUTIVE_FAILURE_LIMIT,
  normalizeBackfillMaxSends,
} from '../src/instagram/gate.mjs';

/** Rutas con N autores «100» recientes; failFor(commentId) → error Meta o null. */
function manyAuthorsRoutes(count, failFor = () => null) {
  const comments = Array.from({ length: count }, (_, i) => ({
    id: 'c' + i, text: '100', timestamp: iso(count - i),
    from: { id: 'U' + i, username: 'user' + i },
  }));
  return [
    ['/media?', { json: { data: [
      { id: 'm1', timestamp: iso(72), comments_count: count, caption: 'Trabajo' },
    ] } }],
    ['/m1/comments', { json: { data: comments } }],
    ['/messages', (_n, body) => {
      const err = failFor(body?.recipient?.comment_id);
      return err
        ? { status: err.status, json: { error: { message: 'meta error', code: err.code } } }
        : { json: { success: true } };
    }],
    ['/replies', { json: { data: [] } }],
  ];
}

test('segunda tanda: hash del token anterior reemplazado; ritmo por defecto 3 s', () => {
  // El token nuevo vive fuera del repo: aquí se verifica que el hash en
  // código ya NO es el de la primera corrida (token anterior rechazado)
  // y tiene formato SHA-256. La correspondencia token↔hash se verificó
  // localmente fuera del repo antes del PR.
  assert.match(BACKFILL_ONE_TIME_TOKEN_SHA256, /^[0-9a-f]{64}$/);
  assert.notEqual(
    BACKFILL_ONE_TIME_TOKEN_SHA256,
    '4785532d50d1fe9f4b156c0c082471acc5b69871f76d7cee7e7508b94a33b8a0',
  );
  assert.equal(BACKFILL_DEFAULT_PACE_MS, 3000);
  const { engine } = engineWith([]);
  assert.equal(engine.backfillPaceMs, 3000, 'engine usa 3 s por defecto');
});

test('maxSends: normalización (defecto/tope 100, entero, tandas pequeñas)', () => {
  assert.equal(normalizeBackfillMaxSends(undefined), 100);
  assert.equal(normalizeBackfillMaxSends(null), 100);
  assert.equal(normalizeBackfillMaxSends('2'), 100, 'no entero → defecto');
  assert.equal(normalizeBackfillMaxSends(2.5), 100);
  assert.equal(normalizeBackfillMaxSends(999), BACKFILL_MAX_SENDS_CAP);
  assert.equal(normalizeBackfillMaxSends(2), 2);
  assert.equal(normalizeBackfillMaxSends(0), 0);
  assert.equal(normalizeBackfillMaxSends(-5), 0);
});

test('backfill JSON: maxSends en el POST limita la tanda', async () => {
  await withBackfillServer(backfillRoutes(), async (base, calls, testToken) => {
    const json = await postBackfillAndWait(base, testToken, { maxSends: 2 });
    assert.equal(json.summary.sent, 2);
    assert.equal(json.summary.remaining, 3);
    assert.equal(json.summary.capReached, true);
    assert.equal(json.summary.stoppedEarly, false);
    assert.deepEqual(json.summary.failureCodes, {});
  });
});

test('handleComment propaga el código de Meta del private reply fallido', async () => {
  const { engine } = engineWith([
    ['/messages', { status: 400, json: { error: { message: 'bad token', code: 190 } } }],
  ]);
  const result = await engine.handleComment(
    { id: 'cx', text: '100', from: { id: 'U', username: 'u' } },
    ENV.INSTAGRAM_USER_ID, { caption: '' },
  );
  assert.equal(result.privateReply, 'failed');
  assert.equal(result.privateReplyErrorCode, '190');
});

test('freno: 5 fallos seguidos detienen la corrida, failureCodes y remaining', async () => {
  const store = createMemoryGateStore();
  const { engine, calls } = engineWith(
    manyAuthorsRoutes(8, () => ({ status: 400, code: 190 })), store,
  );
  const summary = await engine.backfill({ now: BACKFILL_NOW, paceMs: 0 });
  assert.equal(summary.sent, 0);
  assert.equal(summary.failed, BACKFILL_CONSECUTIVE_FAILURE_LIMIT);
  assert.deepEqual(summary.failureCodes, { 190: 5 });
  assert.equal(summary.stoppedEarly, true);
  assert.equal(summary.remaining, 3, 'no intentados quedan en remaining');
  assert.equal(calls.filter((c) => c.url.endsWith('/messages')).length, 5,
    'no se insiste tras el freno');
  assert.ok(!JSON.stringify(summary).includes('user0'), 'sin datos personales');
  // Los que fallaron no quedan marcados: otra tanda los reintenta todos.
  const retry = engineWith(manyAuthorsRoutes(8), store);
  const second = await retry.engine.backfill({ now: BACKFILL_NOW, paceMs: 0 });
  assert.equal(second.sent, 8);
  assert.equal(second.duplicates, 0);
});

test('freno: un éxito reinicia el conteo de fallos consecutivos; códigos mezclados', async () => {
  // Orden viejo→nuevo c0..c8: 4 fallos (190), éxito, 4 fallos (100).
  // (613/429 ya no sirven aquí: desde v4 son rate limit y paran al instante.)
  const failFor = (id) => {
    const i = Number(String(id).slice(1));
    if (i < 4) return { status: 400, code: 190 };
    if (i === 4) return null;
    return { status: 400, code: 100 };
  };
  const { engine } = engineWith(manyAuthorsRoutes(9, failFor));
  const summary = await engine.backfill({ now: BACKFILL_NOW, paceMs: 0 });
  assert.equal(summary.stoppedEarly, false, 'nunca 5 seguidos: no frena');
  assert.equal(summary.sent, 1);
  assert.equal(summary.failed, 8);
  assert.deepEqual(summary.failureCodes, { 190: 4, 100: 4 });
  assert.equal(summary.remaining, 0);
});

test('token no se consume si no salió ningún DM (todos fallaron)', async () => {
  await withBackfillServer(
    manyAuthorsRoutes(8, () => ({ status: 400, code: 190 })),
    async (base, _calls, testToken) => {
      const post = () => fetch(`${base}/instagram/backfill`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: testToken, openers: {} }),
      });
      const first = await post();
      assert.equal(first.status, 202);
      const accepted = await first.json();
      const json = await waitBackfillJob(base, accepted.jobId, testToken);
      assert.equal(json.status, 'done');
      assert.equal(json.summary.sent, 0);
      assert.equal(json.summary.stoppedEarly, true);
      const second = await post();
      assert.equal(second.status, 202, 'token liberado: se puede reintentar');
      const accepted2 = await second.json();
      await waitBackfillJob(base, accepted2.jobId, testToken);
    },
  );
});

// ── Corrección segunda tanda (2026-12-11): disparo real sent 0,
//    duplicates 0, failed 5 código -1; dedupe por respuesta pública ──
import { isOwnPublicReply, backfillSummaryText } from '../src/instagram/gate.mjs';

/**
 * Rutas backfill con control por comentario: failFor(id) → error de DM,
 * replyFor(id, url) → respuesta del GET /{id}/replies (o null = vacío).
 * El POST de respuesta pública siempre sale OK.
 */
function customBackfillRoutes(count, { failFor = () => null, replyFor = () => null } = {}) {
  const comments = Array.from({ length: count }, (_, i) => ({
    id: 'c' + i, text: '100', timestamp: iso(count - i),
    from: { id: 'U' + i, username: 'user' + i },
  }));
  return [
    ['/media?', { json: { data: [
      { id: 'm1', timestamp: iso(72), comments_count: count, caption: 'Trabajo' },
    ] } }],
    ['/m1/comments', { json: { data: comments } }],
    ['/messages', (_n, body) => {
      const err = failFor(body?.recipient?.comment_id);
      return err
        ? { status: err.status, json: { error: { message: 'meta error', code: err.code } } }
        : { json: { success: true } };
    }],
    ['/replies', (_n, body, url) => {
      if (body?.message) return { json: { id: 'pub' } }; // POST pública
      const id = url.match(/\/(c\d+)\/replies/)?.[1];
      return replyFor(id, url) || { json: { data: [] } };
    }],
  ];
}
const ownById = { json: { data: [{ id: 'r1', from: { id: ENV.INSTAGRAM_USER_ID, username: 'keloacademy' } }] } };
const ownByUsername = { json: { data: [{ id: 'r2', username: 'KeloAcademy' }] } };

test('isOwnPublicReply: id, username (sin caso/@), ajena y vacía', () => {
  const own = { igUserId: ENV.INSTAGRAM_USER_ID, expectedUsername: 'keloacademy' };
  assert.equal(isOwnPublicReply({ from: { id: ENV.INSTAGRAM_USER_ID } }, own), true);
  assert.equal(isOwnPublicReply({ username: '@KeloAcademy' }, own), true);
  assert.equal(isOwnPublicReply({ from: { id: 'otro', username: 'keloacademy' } }, own), true);
  assert.equal(isOwnPublicReply({ username: 'fan', from: { id: '999' } }, own), false);
  assert.equal(isOwnPublicReply({}, own), false);
  assert.equal(isOwnPublicReply(null, own), false);
});

test('dedupe por respuesta pública: ya contestado se salta sin enviar; ajena no bloquea', async () => {
  const store = createMemoryGateStore();
  const { engine, calls } = engineWith(customBackfillRoutes(3, {
    replyFor: (id) => (id === 'c0' ? ownById
      : id === 'c1' ? ownByUsername
        : { json: { data: [{ id: 'r3', username: 'otro.fan', from: { id: '555' } }] } }),
  }), store);
  const summary = await engine.backfill({ now: BACKFILL_NOW, paceMs: 0 });
  assert.equal(summary.duplicates, 2, 'c0 (id) y c1 (username) ya contestados');
  assert.equal(summary.sent, 1, 'solo c2, con respuesta ajena, recibe DM');
  assert.equal(summary.publicReplies, 1);
  assert.equal(summary.failed, 0);
  assert.equal(summary.replyCheckErrors, 0);
  const dms = calls.filter((c) => c.url.endsWith('/messages'));
  assert.deepEqual(dms.map((c) => c.body.recipient.comment_id), ['c2'],
    'ningún DM a los ya contestados');
  // El chequeo lee replies con los campos acordados antes de enviar.
  const check = calls.find((c) => c.method === 'GET' && c.url.includes('/c0/replies'));
  assert.ok(check.url.includes('fields=id%2Cusername%2Cfrom'), check.url);
  // Claims sembrados: el dedupe perdido queda reparado en el store.
  assert.equal(await store.claim('comment:c0:dm'), false);
  assert.equal(await store.claim('comment:c0:public'), false);
});

test('dedupe por respuesta pública: la propia en la segunda página también salta', async () => {
  const { engine, calls } = engineWith(customBackfillRoutes(1, {
    replyFor: (_id, url) => (url.includes('after=cur1')
      ? ownById
      : { json: { data: [{ id: 'r9', username: 'fan' }], paging: { cursors: { after: 'cur1' } } } }),
  }));
  const summary = await engine.backfill({ now: BACKFILL_NOW, paceMs: 0 });
  assert.equal(summary.duplicates, 1);
  assert.equal(summary.sent, 0);
  assert.equal(calls.filter((c) => c.url.endsWith('/messages')).length, 0);
});

test('fallo al leer replies: no se envía a ciegas, replyCheckErrors con código, resto sigue', async () => {
  const { engine, calls } = engineWith(customBackfillRoutes(2, {
    replyFor: (id) => (id === 'c0'
      ? { status: 400, json: { error: { message: 'bad field', code: 100 } } }
      : null),
  }));
  const summary = await engine.backfill({ now: BACKFILL_NOW, paceMs: 0 });
  assert.equal(summary.replyCheckErrors, 1);
  assert.deepEqual(summary.replyCheckErrorCodes, { 100: 1 });
  assert.equal(summary.failed, 0, 'no es fallo de DM: es fallo de lectura');
  assert.equal(summary.sent, 1, 'c1 sí sale');
  assert.equal(summary.stoppedEarly, false);
  const dms = calls.filter((c) => c.url.endsWith('/messages'));
  assert.deepEqual(dms.map((c) => c.body.recipient.comment_id), ['c1'],
    'a c0 no se le manda nada sin poder verificar');
  assert.match(backfillSummaryText(summary), /sin enviar por no poder verificar/);
});

test('mezcla duplicados+fallos: el duplicado reinicia el freno, no se detiene indebido', async () => {
  // c0-c3 fallan (-1, segundo private reply), c4 ya contestado,
  // c5-c8 fallan, c9 ya contestado, c10 sale: nunca 5 seguidos.
  const { engine } = engineWith(customBackfillRoutes(11, {
    failFor: (id) => (id === 'c10' ? null : { status: 400, code: -1 }),
    replyFor: (id) => (id === 'c4' || id === 'c9' ? ownById : null),
  }));
  const summary = await engine.backfill({ now: BACKFILL_NOW, paceMs: 0 });
  assert.equal(summary.stoppedEarly, false);
  assert.equal(summary.duplicates, 2);
  assert.equal(summary.failed, 8);
  assert.deepEqual(summary.failureCodes, { '-1': 8 });
  assert.equal(summary.sent, 1);
  assert.equal(summary.remaining, 0);
});

test('freno también por lectura: 5 replyCheckErrors seguidos detienen sin enviar', async () => {
  const { engine, calls } = engineWith(customBackfillRoutes(8, {
    replyFor: () => ({ status: 400, json: { error: { message: 'bad', code: 100 } } }),
  }));
  const summary = await engine.backfill({ now: BACKFILL_NOW, paceMs: 0 });
  assert.equal(summary.replyCheckErrors, BACKFILL_CONSECUTIVE_FAILURE_LIMIT);
  assert.deepEqual(summary.replyCheckErrorCodes, { 100: 5 });
  assert.equal(summary.sent, 0);
  assert.equal(summary.stoppedEarly, true);
  assert.equal(summary.remaining, 3);
  assert.equal(calls.filter((c) => c.url.endsWith('/messages')).length, 0,
    'ningún envío a ciegas');
});

test('token-4 (verificación fresca): hash nuevo, token-3 rechazado', () => {
  assert.match(BACKFILL_ONE_TIME_TOKEN_SHA256, /^[0-9a-f]{64}$/);
  assert.notEqual(
    BACKFILL_ONE_TIME_TOKEN_SHA256,
    '622cb2b0de6349efd34935bf2c6b4d613b2ce8550485e32dbdb1d4b34f2e7ecf',
    'el hash del token-3 (consumido el 2026-12-11 09:05 ET) ya no está',
  );
  assert.notEqual(
    BACKFILL_ONE_TIME_TOKEN_SHA256,
    '6f018f3aad5355f444ce5c94070f79c96e9fcbd913aa28f3005d894f8b35a001',
    'el hash del token-2 tampoco está',
  );
});

// ── Registro local autoridad de verdad (orden fundador 2026-12-11):
//    skipAuthorIds inyectado + results por autor para actualizarlo ────
import { normalizeSkipAuthorIds, BACKFILL_SKIP_AUTHOR_IDS_CAP } from '../src/instagram/gate.mjs';

test('normalizeSkipAuthorIds: valida, recorta, deduplica, tope 500, inválido no rompe', () => {
  assert.deepEqual(normalizeSkipAuthorIds(undefined), []);
  assert.deepEqual(normalizeSkipAuthorIds('U1'), []);
  assert.deepEqual(normalizeSkipAuthorIds([null, {}, '', '  ', ' U1 ', 'U1', 42, 'user:ana']),
    ['U1', '42', 'user:ana']);
  const many = Array.from({ length: 600 }, (_, i) => 'U' + i);
  assert.equal(normalizeSkipAuthorIds(many).length, BACKFILL_SKIP_AUTHOR_IDS_CAP);
});

test('skipAuthorIds: ya-contestados del registro local saltan sin replies ni envío', async () => {
  const { engine, calls } = engineWith(customBackfillRoutes(3));
  const summary = await engine.backfill({
    now: BACKFILL_NOW, paceMs: 0, skipAuthorIds: ['U0', 'U2'],
  });
  assert.equal(summary.duplicates, 2);
  assert.equal(summary.sent, 1);
  const dms = calls.filter((c) => c.url.endsWith('/messages'));
  assert.deepEqual(dms.map((c) => c.body.recipient.comment_id), ['c1']);
  const replyChecks = calls.filter((c) => c.method === 'GET' && c.url.includes('/replies'));
  assert.deepEqual(replyChecks.map((c) => c.url.match(/\/(c\d+)\//)[1]), ['c1'],
    'a los saltados ni se les consulta replies: manda el registro local');
  assert.deepEqual(summary.results, [
    { authorId: 'U0', commentId: 'c0', status: 'duplicate' },
    { authorId: 'U1', commentId: 'c1', status: 'sent' },
    { authorId: 'U2', commentId: 'c2', status: 'duplicate' },
  ]);
});

test('results: sent/duplicate/failed/skipped_reply_check_failed con códigos, solo IDs', async () => {
  const { engine } = engineWith(customBackfillRoutes(4, {
    replyFor: (id) => (id === 'c0' ? ownById
      : id === 'c2' ? { status: 400, json: { error: { message: 'bad', code: 100 } } }
        : null),
    failFor: (id) => (id === 'c1' ? { status: 400, code: -1 } : null),
  }));
  const summary = await engine.backfill({ now: BACKFILL_NOW, paceMs: 0 });
  assert.deepEqual(summary.results, [
    { authorId: 'U0', commentId: 'c0', status: 'duplicate' },
    { authorId: 'U1', commentId: 'c1', status: 'failed', failureCode: '-1' },
    { authorId: 'U2', commentId: 'c2', status: 'skipped_reply_check_failed', failureCode: '100' },
    { authorId: 'U3', commentId: 'c3', status: 'sent' },
  ]);
  assert.ok(!JSON.stringify(summary.results).includes('user'),
    'results sin usernames/nombres/textos');
});

test('backfill JSON: skipAuthorIds + results en la respuesta; inválido no rompe', async () => {
  await withBackfillServer(backfillRoutes(), async (base, calls, testToken) => {
    const post = (body) => fetch(`${base}/instagram/backfill`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    // backfillRoutes: autores A (cA2), B (cB), E (cE), F (cF), G (cG).
    const json = await postBackfillAndWait(base, testToken, { skipAuthorIds: ['B', null, {}, ''] });
    assert.equal(json.summary.duplicates, 1, 'B saltado por registro local');
    assert.equal(json.summary.sent, 4);
    assert.equal(json.summary.results.length, 5);
    assert.deepEqual(
      json.summary.results.find((r) => r.authorId === 'B'),
      { authorId: 'B', commentId: 'cB', status: 'duplicate' },
    );
    assert.ok(json.summary.results.every((r) => r.status === 'sent' || r.status === 'duplicate'));
  });
  await withBackfillServer(backfillRoutes(), async (base, _calls, testToken) => {
    const json = await postBackfillAndWait(base, testToken, { skipAuthorIds: 'no-es-array' });
    assert.equal(json.summary.sent, 5);
    assert.equal(json.summary.duplicates, 0);
  });
});

// ── v4 asíncrono (2026-12-11): corrida real 07:38–07:43 ET completó
//    en Render (sent 37, duplicates 44, failed 3 códigos 4×2/-1,
//    remaining 0) pero el POST síncrono se cortó a los 270 s y los
//    results por persona se perdieron. POST 202 + status por header,
//    freno inmediato ante rate limit 4/613/429, token-3 nuevo. ──────
import { isBackfillRateLimitCode, BACKFILL_RATE_LIMIT_CODES } from '../src/instagram/gate.mjs';

test('rate limit: códigos 4/613/429 detienen la corrida de inmediato', async () => {
  assert.deepEqual(BACKFILL_RATE_LIMIT_CODES, ['4', '613', '429']);
  assert.equal(isBackfillRateLimitCode('4'), true);
  assert.equal(isBackfillRateLimitCode(613), true);
  assert.equal(isBackfillRateLimitCode('429'), true);
  assert.equal(isBackfillRateLimitCode('-1'), false);
  assert.equal(isBackfillRateLimitCode('190'), false);
  for (const [status, code] of [[400, 4], [400, 613], [429, null]]) {
    // c0 y c1 salen; c2 choca con el límite; c3..c5 no se intentan.
    const { engine, calls } = engineWith(customBackfillRoutes(6, {
      failFor: (id) => (id === 'c2' ? { status, code } : null),
    }));
    const summary = await engine.backfill({ now: BACKFILL_NOW, paceMs: 0 });
    const label = code ?? status;
    assert.equal(summary.sent, 2, `código ${label}: los previos sí salieron`);
    assert.equal(summary.failed, 1, `código ${label}: un solo fallo, no se insiste`);
    assert.deepEqual(summary.failureCodes, { [label]: 1 });
    assert.equal(summary.stoppedEarly, true);
    assert.equal(summary.stoppedReason, 'rate_limit');
    assert.equal(summary.remaining, 3, 'no intentados quedan pendientes');
    assert.equal(summary.results.length, 3, 'results solo de procesados');
    assert.deepEqual(summary.results[2],
      { authorId: 'U2', commentId: 'c2', status: 'failed', failureCode: String(label) });
    assert.equal(calls.filter((c) => c.url.endsWith('/messages')).length, 3,
      'ningún DM tras el rate limit');
    assert.match(backfillSummaryText(summary), /límite de la aplicación/);
  }
});

test('rate limit al leer replies también para de inmediato sin enviar', async () => {
  const { engine, calls } = engineWith(customBackfillRoutes(4, {
    replyFor: (id) => (id === 'c1'
      ? { status: 400, json: { error: { message: 'app limit', code: 4 } } }
      : null),
  }));
  const summary = await engine.backfill({ now: BACKFILL_NOW, paceMs: 0 });
  assert.equal(summary.sent, 1);
  assert.equal(summary.replyCheckErrors, 1);
  assert.deepEqual(summary.replyCheckErrorCodes, { 4: 1 });
  assert.equal(summary.stoppedEarly, true);
  assert.equal(summary.stoppedReason, 'rate_limit');
  assert.equal(summary.remaining, 2);
  assert.equal(calls.filter((c) => c.url.endsWith('/messages')).length, 1);
});

test('backfill asíncrono: POST 202 sin esperar, status running→done con results', async () => {
  let releaseMedia;
  const gate = new Promise((resolve) => { releaseMedia = resolve; });
  await withBackfillServer(backfillRoutes(), async (base, calls, testToken) => {
    const res = await fetch(`${base}/instagram/backfill`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: testToken, openers: {}, skipAuthorIds: ['B'] }),
    });
    assert.equal(res.status, 202, 'responde sin esperar a que la corrida avance');
    const accepted = await res.json();
    assert.equal(accepted.ok, true);
    assert.equal(accepted.status, 'running');
    assert.ok(accepted.jobId);
    assert.equal(accepted.statusUrl, `/instagram/backfill/status?jobId=${accepted.jobId}`);
    assert.ok(!JSON.stringify(accepted).includes(testToken), 'el token no se refleja');

    // Status mientras corre (la lectura de media está bloqueada).
    const running = await fetch(`${base}/instagram/backfill/status?jobId=${accepted.jobId}`, {
      headers: { 'x-kelo-backfill-token': testToken },
    });
    assert.equal(running.status, 200);
    assert.equal(running.headers.get('cache-control'), 'no-store');
    const runningJson = await running.json();
    assert.equal(runningJson.status, 'running');
    assert.equal(runningJson.finishedAt, null);

    // Segunda corrida concurrente: 409 y sin quemar nada.
    const concurrent = await fetch(`${base}/instagram/backfill`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: testToken, openers: {} }),
    });
    assert.equal(concurrent.status, 409);

    // Status con token malo / sin token / jobId ajeno.
    const badToken = await fetch(`${base}/instagram/backfill/status?jobId=${accepted.jobId}`, {
      headers: { 'x-kelo-backfill-token': 'malo' },
    });
    assert.equal(badToken.status, 403);
    const noToken = await fetch(`${base}/instagram/backfill/status?jobId=${accepted.jobId}`);
    assert.equal(noToken.status, 403);
    const wrongJob = await fetch(`${base}/instagram/backfill/status?jobId=no-existe`, {
      headers: { 'x-kelo-backfill-token': testToken },
    });
    assert.equal(wrongJob.status, 404);

    // Sin jobId: devuelve el último job (folio recuperable si la
    // respuesta 202 del POST llegó cortada), con la misma auth.
    const lastJob = await fetch(`${base}/instagram/backfill/status`, {
      headers: { 'x-kelo-backfill-token': testToken },
    });
    assert.equal(lastJob.status, 200, 'status sin jobId devuelve el último job');
    const lastJobJson = await lastJob.json();
    assert.equal(lastJobJson.jobId, accepted.jobId);
    assert.equal(lastJobJson.status, 'running');
    const lastJobBadAuth = await fetch(`${base}/instagram/backfill/status`, {
      headers: { 'x-kelo-backfill-token': 'malo' },
    });
    assert.equal(lastJobBadAuth.status, 403, 'sin jobId la auth sigue siendo obligatoria');

    releaseMedia();
    const done = await waitBackfillJob(base, accepted.jobId, testToken);
    assert.equal(done.status, 'done');
    assert.ok(done.finishedAt);
    assert.equal(done.summary.sent, 4);
    assert.equal(done.summary.duplicates, 1, 'B saltado por registro local');
    assert.equal(done.summary.results.length, 5, 'results recuperables tras el 202');
    assert.deepEqual(
      done.summary.results.find((r) => r.authorId === 'B'),
      { authorId: 'B', commentId: 'cB', status: 'duplicate' },
    );

    // Token consumido (sent>0): no dispara otra corrida, pero el
    // status sigue consultable con él para recuperar los results.
    const again = await fetch(`${base}/instagram/backfill`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: testToken, openers: {} }),
    });
    assert.equal(again.status, 403, 'token consumido no se reutiliza para disparar');
    const stillReadable = await fetch(
      `${base}/instagram/backfill/status?jobId=${accepted.jobId}`,
      { headers: { 'x-kelo-backfill-token': testToken } },
    );
    assert.equal(stillReadable.status, 200, 'status legible con el token ya consumido');
    // Y también con la frase del fundador por header.
    const byPhrase = await fetch(
      `${base}/instagram/backfill/status?jobId=${accepted.jobId}`,
      { headers: { 'x-kelo-verify-token': 'test-verify' } },
    );
    assert.equal(byPhrase.status, 200);
  }, {
    fetchWrapper: (inner) => async (url, opts) => {
      if (String(url).includes('/media?')) await gate;
      return inner(url, opts);
    },
  });
});

test('backfill status sin jobId y sin job previo: 404; auth mala: 403', async () => {
  await withBackfillServer(backfillRoutes(), async (base, _calls, testToken) => {
    const none = await fetch(`${base}/instagram/backfill/status`, {
      headers: { 'x-kelo-backfill-token': testToken },
    });
    assert.equal(none.status, 404, 'sin ningún job en memoria no hay último job');
    const badAuth = await fetch(`${base}/instagram/backfill/status`, {
      headers: { 'x-kelo-backfill-token': 'malo' },
    });
    assert.equal(badAuth.status, 403);
    const byPhrase = await fetch(`${base}/instagram/backfill/status`, {
      headers: { 'x-kelo-verify-token': 'test-verify' },
    });
    assert.equal(byPhrase.status, 404, 'con frase válida pero sin job: 404');
  });
});

// ── Humanización KELO (orden del fundador 2026-12-11) ────────────────────
import {
  RESPUESTAS_PUBLICAS, MENSAJES_BIENVENIDA_DM, MENSAJES_DESBLOQUEO_DM,
  MENSAJES_NO_SIGUE, MENSAJES_REINTENTO, PREGUNTAS, PREGUNTAS_POR_CATEGORIA,
  TOTAL_CONTINUACIONES, contieneFraseProhibida, contieneFraseFolleto,
  contieneFraseProfesional, REACCIONES_PAIS, MOTIVOS, OFICIOS, DIFICULTADES,
  NIVELES, CIERRES_CONVERSACION, RESPUESTAS_ROBOT, RESPUESTAS_GENERALES,
  PLANTILLAS_PUBLICAS, PREGUNTAS_CIERRE, crearRotador, continuidad, PREGUNTAS_DEBILES,
  esPreguntaDebil, PESO_POR_CATEGORIA, PREGUNTAS_PONDERADAS,
  estadoInicial, rellenar, simular, MAX_TURNOS_CONTINUIDAD,
} from '../src/instagram/mensajes.mjs';

test('humanizar: biblioteca con conteos mínimos y categorías de preguntas', () => {
  assert.ok(RESPUESTAS_PUBLICAS.length >= 100, 'públicas ' + RESPUESTAS_PUBLICAS.length);
  assert.ok(MENSAJES_BIENVENIDA_DM.length >= 50, 'bienvenida ' + MENSAJES_BIENVENIDA_DM.length);
  assert.ok(PREGUNTAS.length >= 50, 'preguntas ' + PREGUNTAS.length);
  assert.ok(TOTAL_CONTINUACIONES >= 50, 'continuaciones ' + TOTAL_CONTINUACIONES);
  for (const categoria of ['nivel', 'pais', 'donde_vives', 'motivo', 'entender_hablar', 'verguenza', 'tiempo', 'con_quien']) {
    assert.ok(PREGUNTAS_POR_CATEGORIA[categoria].length >= 5, categoria);
  }
});

test('humanizar: ninguna frase robótica prohibida en texto saliente', () => {
  const todo = [...RESPUESTAS_PUBLICAS, ...MENSAJES_BIENVENIDA_DM,
    ...MENSAJES_DESBLOQUEO_DM, ...MENSAJES_NO_SIGUE, ...MENSAJES_REINTENTO];
  for (const plantilla of todo) {
    const texto = rellenar(plantilla, { nombre: 'Brenda', conexion: 'oye eso de querer aprender esta bien', link: DEFAULT_BOOK_LINK });
    assert.ok(!contieneFraseProhibida(texto), texto);
    assert.ok((texto.match(/\p{Extended_Pictographic}/gu) || []).length <= 2, texto);
  }
  assert.ok(contieneFraseProhibida('¡Gracias por comentar! Revisa tu DM'));
  // Orden 2026-12-17: decir DM / mensajes directos ya no es prohibido,
  // es obligatorio y literal en la respuesta pública.
  assert.ok(!contieneFraseProhibida('te dejé tu libro en los mensajes privados de Instagram, en el DM, donde se envían los mensajes directos'));
});

test('humanizar: pública con nombre, libro y una sola pregunta; gate sin link, desbloqueo con link', () => {
  const rotador = crearRotador();
  const publica = rotador.respuestaPublica({ nombre: 'Brenda', mediaId: 'm1', personaId: 'p1', seed: 'c1' });
  // El nombre va en la mayoría de moldes, no en todos: variedad humana.
  const conNombre = Array.from({ length: 30 }, (_, i) =>
    rotador.respuestaPublica({ nombre: 'Brenda', mediaId: 'mx', personaId: 'px' + i, seed: 'cx' + i }).texto)
    .filter((t) => t.includes('Brenda')).length;
  assert.ok(conNombre >= 15, 'nombre en la mayoría: ' + conNombre + '/30');
  assert.match(publica.texto, /libro|mandé|pasé|envié/);
  assert.equal((publica.texto.match(/\?/g) || []).length, 1, publica.texto);
  const sinNombre = rotador.respuestaPublica({ mediaId: 'm1', personaId: 'p2', seed: 'c2' });
  assert.ok(!sinNombre.texto.includes('{nombre}'), sinNombre.texto);
  for (const plantilla of MENSAJES_BIENVENIDA_DM) {
    assert.ok(!rellenar(plantilla, { nombre: 'Ana' }).includes('http'), plantilla);
  }
  for (const plantilla of MENSAJES_DESBLOQUEO_DM) {
    const texto = rellenar(plantilla, { nombre: 'Ana', link: DEFAULT_BOOK_LINK });
    assert.ok(texto.includes(DEFAULT_BOOK_LINK), texto);
    assert.equal((texto.replace(DEFAULT_BOOK_LINK, '').match(/\?/g) || []).length, 1, texto);
  }
});

test('libro gratis: pública sin «con cariño», dice literal el DM y cómo encontrarlo (órdenes 2026-12-17 y 2026-12-22)', () => {
  for (const plantilla of PLANTILLAS_PUBLICAS) {
    const texto = rellenar(plantilla, { nombre: 'Brenda', pregunta: 'oye de donde eres tú?' });
    assert.ok(texto.includes('mensajes privados de Instagram'), texto);
    assert.ok(texto.includes('en el DM, donde se envían los mensajes directos'), texto);
    assert.ok(!/cariño|corazón/i.test(texto), texto);
    assert.match(texto, /avioncito/, texto);
    assert.match(texto, /arriba a la derecha/, texto);
    assert.match(texto, /@keloacademy/, texto);
    assert.match(texto, /Solicitudes/, texto);
    assert.equal((texto.match(/\?/g) || []).length, 1, texto);
  }
  for (const plantilla of MENSAJES_BIENVENIDA_DM) {
    const texto = rellenar(plantilla, { nombre: 'Brenda' });
    assert.ok(texto.includes('aquí mismo en este DM, donde se envían los mensajes directos, te dejo tu libro'), texto);
    assert.ok(!texto.includes('http'), texto);
  }
  for (const plantilla of MENSAJES_DESBLOQUEO_DM) {
    const texto = rellenar(plantilla, { nombre: 'Brenda', link: DEFAULT_BOOK_LINK });
    assert.ok(!/cariño|corazón/i.test(texto), texto);
    assert.match(texto, /en este DM|en el DM|mensajes privados de Instagram/, texto);
  }
  // Rotación de cierre en orden (orden del fundador, 2026-12-22):
  // tres respuestas públicas seguidas de un mismo rotador cierran
  // 1 → 2 → 3 y la cuarta repite la primera.
  const rotadorCierre = crearRotador();
  const cierres = [0, 1, 2, 3].map((i) =>
    rotadorCierre.respuestaPublica({ nombre: 'Brenda', mediaId: 'cierre-' + i, personaId: 'pc' + i, seed: 'sc' + i }));
  assert.deepEqual(cierres.map((r) => r.pregunta), [...PREGUNTAS_CIERRE, PREGUNTAS_CIERRE[0]]);
  for (const [i, r] of cierres.entries()) {
    assert.ok(r.texto.endsWith(PREGUNTAS_CIERRE[i % PREGUNTAS_CIERRE.length]), r.texto);
    assert.ok(!/cariño|corazón/i.test(r.texto), r.texto);
  }
});

test('humanizar: rotador no repite respuesta en la misma publicación ni pregunta a la persona', () => {
  const rotador = crearRotador();
  const textos = new Set();
  for (let i = 0; i < 30; i++) {
    textos.add(rotador.respuestaPublica({ nombre: 'Ana', mediaId: 'reel-x', personaId: 'persona-' + i, seed: 'mismo-seed' }).texto);
  }
  assert.equal(textos.size, 30, 'sin repeticiones en la publicación');
  const preguntas = new Set();
  for (let i = 0; i < 20; i++) preguntas.add(rotador.elegirPregunta('misma-persona', 'seed-fijo').texto);
  assert.equal(preguntas.size, 20, 'sin repetir pregunta a la misma persona');
});

test('humanizar: continuidad Colombia → trabajo → restaurante con frase útil', () => {
  let estado = estadoInicial('Brenda');
  let paso = continuidad('Soy de Colombia', estado); estado = paso.estado;
  assert.match(paso.respuesta, /Colombia/);
  assert.match(paso.respuesta, /🇨🇴/);
  assert.match(paso.respuesta, /vives aqui o en tu pais\?/);
  paso = continuidad('Por trabajo', estado); estado = paso.estado;
  assert.match(paso.respuesta, /en que trabajas\?/i);
  paso = continuidad('Trabajo en un restaurante', estado); estado = paso.estado;
  assert.match(paso.respuesta, /how can i help you/i);
  assert.match(paso.respuesta, /como puedo ayudarte/i);
  for (const r of [paso.respuesta]) assert.ok(!contieneFraseProhibida(r), r);
});

test('humanizar: continuidad cierra tras el máximo de turnos y no insiste', () => {
  let estado = estadoInicial();
  let ultimo;
  for (let i = 0; i < MAX_TURNOS_CONTINUIDAD; i++) {
    ultimo = continuidad('Soy de México', estado);
    estado = ultimo.estado;
  }
  assert.equal(estado.cerrada, true);
  assert.match(ultimo.respuesta, /videos|grupo|libro|practicar|poquito/i);
  assert.equal(continuidad('hola otra vez', estado), null, 'cerrada: no insistir');
});

test('humanizar: honestidad si preguntan si es un robot', () => {
  const paso = continuidad('¿Eres un robot?', estadoInicial());
  assert.match(paso.respuesta, /asistente de KELO/);
  assert.match(paso.respuesta, /Kelffren/);
});

test('humanizar: DM de continuidad en el motor tras desbloqueo, sin duplicar', async () => {
  const { engine, calls } = engineWith([
    ['is_user_follow_business', { json: { name: 'Brenda', username: 'brenda', is_user_follow_business: true } }],
  ]);
  const desbloqueo = await engine.handlePayload(postbackPayload('777', 1000));
  assert.equal(desbloqueo[0].action, 'book_sent');
  const dmLibro = calls.filter((c) => c.body?.recipient?.id === '777').at(-1);
  assert.ok(dmLibro.body.message.text.includes(DEFAULT_BOOK_LINK));
  assert.equal((dmLibro.body.message.text.replace(DEFAULT_BOOK_LINK, '').match(/\?/g) || []).length, 1, dmLibro.body.message.text);
  const respuesta = (texto, mid) => ({ object: 'instagram', entry: [{ id: ENV.INSTAGRAM_USER_ID,
    messaging: [{ sender: { id: '777' }, timestamp: 2000, message: { mid, text: texto } }] }] });
  const paso1 = await engine.handlePayload(respuesta('Soy de Colombia', 'mid-1'));
  assert.equal(paso1[0].action, 'continuidad');
  const dm1 = calls.filter((c) => c.body?.recipient?.id === '777').at(-1);
  assert.match(dm1.body.message.text, /Colombia/);
  const duplicado = await engine.handlePayload(respuesta('Soy de Colombia', 'mid-1'));
  assert.equal(duplicado[0].skipped, 'duplicate');
  // Sin conversación previa no se interviene en DM ajenos al flujo.
  const ajeno = await engine.handlePayload({ object: 'instagram', entry: [{ id: ENV.INSTAGRAM_USER_ID,
    messaging: [{ sender: { id: '888' }, timestamp: 3000, message: { mid: 'mid-x', text: 'hola, ¿cuánto cuesta?' } }] }] });
  assert.equal(ajeno[0].skipped, 'unrelated_message');
});

test('humanizar: modo prueba simula sin enviar y muestra la biblioteca', () => {
  const salida = simular();
  assert.match(salida, /Respuesta pública/);
  assert.match(salida, /Colombia/);
  assert.match(salida, /how can i help you/i);
  assert.match(salida, /144 respuestas públicas/);
  assert.ok(!contieneFraseProhibida(salida), salida);
});

test('humanizar: endpoint de simulación protegido con la frase, sin enviar nada', async () => {
  await withServer(ENV, async (base, calls) => {
    const form = await fetch(`${base}/instagram/simulacion`);
    assert.equal(form.status, 200);
    assert.match(await form.text(), /Modo prueba/);
    const bad = await fetch(`${base}/instagram/simulacion`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'verify_token=incorrecta',
    });
    assert.equal(bad.status, 403);
    const ok = await fetch(`${base}/instagram/simulacion`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'verify_token=test-verify',
    });
    assert.equal(ok.status, 200);
    const html = await ok.text();
    assert.match(html, /Colombia/);
    assert.match(html, /how can i help you/i);
    assert.equal(calls.length, 0, 'la simulación no llama a Meta ni envía nada');
  });
});


test('tono humano: sin frases de folleto en todo el texto saliente', () => {
  const todo = [...RESPUESTAS_PUBLICAS, ...MENSAJES_BIENVENIDA_DM,
    ...MENSAJES_DESBLOQUEO_DM, ...MENSAJES_NO_SIGUE, ...MENSAJES_REINTENTO,
    ...PREGUNTAS.map((p) => p.texto)];
  for (const plantilla of todo) {
    const texto = rellenar(plantilla, { nombre: 'Brenda', conexion: 'oye eso de querer aprender esta bien', link: DEFAULT_BOOK_LINK });
    assert.ok(!contieneFraseFolleto(texto), texto);
  }
  assert.ok(contieneFraseFolleto('Aprender inglés aquí cambia el juego, paso a paso.'));
  assert.ok(contieneFraseFolleto('¡Ya eres parte de la familia KELO!'));
});

test('tono hablado: sin lenguaje profesional en todo el texto saliente', () => {
  const todo = [...RESPUESTAS_PUBLICAS, ...MENSAJES_BIENVENIDA_DM,
    ...MENSAJES_DESBLOQUEO_DM, ...MENSAJES_NO_SIGUE, ...MENSAJES_REINTENTO,
    ...PREGUNTAS.map((p) => p.texto), ...REACCIONES_PAIS,
    ...MOTIVOS.map((x) => x.respuesta), ...OFICIOS.map((x) => x.respuesta),
    ...DIFICULTADES.map((x) => x.respuesta), ...NIVELES.map((x) => x.respuesta),
    ...CIERRES_CONVERSACION, ...RESPUESTAS_ROBOT, ...RESPUESTAS_GENERALES];
  for (const plantilla of todo) {
    const texto = rellenar(plantilla, { nombre: 'Brenda', conexion: 'oye eso de querer aprender esta bien', link: DEFAULT_BOOK_LINK });
    assert.ok(!contieneFraseProfesional(texto), texto);
  }
  // El ejemplo patrón del fundador sí pasa; el lenguaje profesional no.
  assert.ok(!contieneFraseProfesional('Brenda ya te lo mandé oye de donde eres tú?'));
  assert.ok(contieneFraseProfesional('¡Brenda! ya te mandé tu regalito, cuéntame de dónde eres'));
  assert.ok(contieneFraseProfesional('me alegra verte, te aparté tu libro'));
  assert.ok(contieneFraseProfesional('qué bueno verte por aquí, nos enfocamos en tu meta'));
});

test('tono hablado: emoji casi nunca, claras y sin signos de apertura', () => {
  const emoji = /\p{Extended_Pictographic}/u;
  const publicas = RESPUESTAS_PUBLICAS.map((t) => rellenar(t, { nombre: 'Brenda' }));
  const conEmoji = publicas.filter((t) => emoji.test(t)).length / publicas.length;
  assert.ok(conEmoji <= 0.15,
    'públicas con emoji máx ~15%: ' + Math.round(conEmoji * 100) + '%');
  const promedio = publicas.reduce((a, t) => a + t.length, 0) / publicas.length;
  assert.ok(promedio <= 340, 'pública media ≤340 caracteres (explica cómo encontrar el DM): ' + Math.round(promedio));
  // Excepción 2026-12-22: la pública cierra siempre con una de las 3
  // preguntas oficiales, que sí llevan «¿»; la regla de no-apertura se
  // mide en el resto del texto, fuera de la pregunta de cierre.
  const conApertura = publicas.filter((t) => /[¡¿]/.test(t.replace(/¿[^¿]*$/, ''))).length / publicas.length;
  assert.ok(conApertura <= 0.1,
    'mayoría sin signos de apertura fuera del cierre: ' + Math.round(conApertura * 100) + '%');
  for (const t of publicas) {
    assert.ok(PREGUNTAS_CIERRE.some((p) => t.endsWith(p)), t);
  }
  const dms = MENSAJES_BIENVENIDA_DM.map((t) =>
    rellenar(t, { nombre: 'Brenda', conexion: 'oye eso de querer aprender esta bien' }));
  const sinEmojiDm = dms.filter((t) => !emoji.test(t)).length / dms.length;
  assert.ok(sinEmojiDm >= 0.8, 'DM sin emoji casi siempre: ' + Math.round(sinEmojiDm * 100) + '%');
});

test('tono humano: ninguna apertura domina; moldes variados', () => {
  const aperturas = new Map();
  for (const molde of PLANTILLAS_PUBLICAS) {
    const texto = rellenar(molde, { nombre: 'Brenda', pregunta: 'oye de donde eres tú?' });
    const apertura = texto.replace(/¡?Brenda!?,?/, '{nombre}').split(/\s+/)[0].toLowerCase();
    aperturas.set(apertura, (aperturas.get(apertura) || 0) + 1);
  }
  const mayor = Math.max(...aperturas.values()) / PLANTILLAS_PUBLICAS.length;
  assert.ok(mayor <= 0.55, 'apertura mayoritaria (nombre primero es el patrón del fundador) ' + Math.round(mayor * 100) + '%');
  assert.ok(aperturas.size >= 8, 'aperturas distintas: ' + aperturas.size);
  // Tres seguidas del mismo post no comparten molde.
  const rotador = crearRotador();
  const moldes = new Set([1, 2, 3].map((i) =>
    rotador.respuestaPublica({ nombre: 'Ana', mediaId: 'reel-z', personaId: 'pz' + i, seed: 'cz' + i }).molde));
  assert.equal(moldes.size, 3);
});

test('preguntas obvias: ninguna débil y la de nivel es la que más sale', () => {
  for (const pregunta of PREGUNTAS) {
    assert.ok(!esPreguntaDebil(pregunta.texto), pregunta.texto);
    assert.ok(pregunta.texto.length <= 65, pregunta.texto);
  }
  assert.ok(esPreguntaDebil('me estas viendo del trabajo o de la casa?'));
  assert.ok(esPreguntaDebil('que es lo que mas extrañas de tu tierra?'));
  assert.ok(PREGUNTAS.some((p) => p.texto.includes('empezando a hablar ingles o ya tienes experiencia')));
  assert.ok(PESO_POR_CATEGORIA.nivel > 1);
  const deNivel = PREGUNTAS_PONDERADAS.filter((i) => PREGUNTAS[i].categoria === 'nivel').length;
  assert.ok(deNivel / PREGUNTAS_PONDERADAS.length >= 0.4,
    'nivel en rotación: ' + Math.round(100 * deNivel / PREGUNTAS_PONDERADAS.length) + '%');
  // Orden 2026-12-22: en públicas ya no manda la ponderada de nivel;
  // el cierre rota en orden entre las 3 preguntas oficiales (la
  // ponderada de nivel queda para desbloqueo y continuidad).
  const rotador = crearRotador();
  const preguntasCierre = [];
  for (let i = 0; i < 60; i++) {
    const r = rotador.respuestaPublica({ nombre: 'Ana', mediaId: 'post-' + i, personaId: 'pp' + i, seed: 'semilla-' + i });
    preguntasCierre.push(r.pregunta);
  }
  assert.deepEqual(preguntasCierre.slice(0, 6), [...PREGUNTAS_CIERRE, ...PREGUNTAS_CIERRE]);
});

test('preguntas obvias: continuidad por respuesta típica, avanzado incluido', () => {
  const avanzado = continuidad('ya tengo experiencia', estadoInicial());
  assert.match(avanzado.respuesta, /avanzados te lo apartamos/);
  assert.match(avanzado.respuesta, /quieres mejorar\?/);
  assert.ok(!/https?:/.test(avanzado.respuesta), 'sin link inventado');
  const cero = continuidad('estoy empezando de cero', estadoInicial());
  assert.match(cero.respuesta, /i need/);
  const enSuPais = continuidad('todavia en mi pais', estadoInicial());
  assert.match(enSuPais.respuesta, /trabajo o para viajar\?/);
  const viaje = continuidad('para viajar', estadoInicial());
  assert.match(viaje.respuesta, /a donde quieres viajar\?/);
  const verguenza = continuidad('me da verguenza hablar', estadoInicial());
  assert.match(verguenza.respuesta, /no pasa nada/);
  for (const paso of [avanzado, cero, enSuPais, viaje, verguenza]) {
    assert.ok(!contieneFraseProfesional(paso.respuesta), paso.respuesta);
    assert.ok(!esPreguntaDebil(paso.respuesta), paso.respuesta);
  }
});

// ---------------------------------------------------------------------------
// Sistema de códigos por video (orden del fundador 2026-12-19): cada reel
// tiene su palabra código; comentarla manda por DM la lección DE ESE video
// tras el mismo follow gate. El flujo «100» → libro queda intacto.
// ---------------------------------------------------------------------------
import {
  CODIGOS_POR_VIDEO, buscarCodigo, textoGateCodigo, textoLeccion,
  textoPublicoCodigo,
} from '../src/instagram/codigos.mjs';

const LECCION_INON = 'https://keloacademy.com/aprende/in-vs-on-en-ingles/';

function engineWithLog(routes) {
  const { fetchImpl, calls } = fakeFetch(routes);
  const config = configFromEnv(ENV);
  const logs = [];
  const log = { warn() {}, log: (...a) => logs.push(a.join(' ')) };
  const engine = createGateEngine({ config, fetchImpl, store: createMemoryGateStore(), log, retryDelayMs: 0, sendRetryDelaysMs: [0, 0, 0] });
  return { engine, calls, config, logs };
}

const dmTextPayload = (text, senderId = '999', mid = 'm-codigo-1') => ({
  object: 'instagram',
  entry: [{
    id: ENV.INSTAGRAM_USER_ID,
    messaging: [{ sender: { id: senderId }, timestamp: 456, message: { mid, text } }],
  }],
});

test('códigos: tabla con la primera fila viva INON → lección IN vs ON', () => {
  assert.equal(CODIGOS_POR_VIDEO.length >= 1, true);
  const fila = CODIGOS_POR_VIDEO[0];
  assert.equal(fila.codigo, 'INON');
  assert.equal(fila.tema, 'IN vs ON');
  assert.equal(fila.url, LECCION_INON);
});

test('códigos: buscarCodigo por token completo, sin caso ni falsos positivos', () => {
  for (const yes of ['INON', 'inon', '¡INON!', '#inon', 'quiero el INON porfa', 'INON 🙏']) {
    assert.equal(buscarCodigo(yes)?.codigo, 'INON', yes);
  }
  for (const no of ['inonx', 'quieroinon', 'IN', 'ON', '100', 'cien', 'gracias', '']) {
    assert.equal(buscarCodigo(no), null, no);
  }
});

test('códigos: textos sin link en gate/pública; lección con tema, link y UNA pregunta', () => {
  const fila = CODIGOS_POR_VIDEO[0];
  const gate = textoGateCodigo(fila, { nombre: 'Ana' });
  assert.match(gate, /IN vs ON/);
  assert.match(gate, /Ana/);
  assert.ok(!gate.includes('http'), 'el gate del código nunca lleva el link');
  const publica = textoPublicoCodigo(fila, { seed: 'c1' });
  assert.ok(!publica.includes('http'), 'la respuesta pública nunca lleva el link');
  assert.ok(publica.length < 200, 'pública corta');
  const leccion = textoLeccion(fila, { nombre: 'Ana' });
  assert.match(leccion, /IN vs ON/);
  assert.ok(leccion.includes(LECCION_INON));
  assert.equal((leccion.match(/\?/g) || []).length, 1, 'exactamente una pregunta fácil');
  assert.ok(!leccion.includes(DEFAULT_BOOK_LINK), 'la lección no es el libro');
});

test('código INON en comentario: gate de la lección por DM + pública, sin link, con registro', async () => {
  const { engine, calls, logs } = engineWithLog([]);
  const [result] = await engine.handlePayload(commentPayload('INON', 'c-inon', '999'));
  assert.equal(result.flujo, 'codigo');
  assert.equal(result.codigo, 'INON');
  assert.equal(result.privateReply, 'sent');
  assert.equal(result.publicReply, 'sent');
  const sends = calls.filter((c) => c.method === 'POST');
  assert.equal(sends.length, 2);
  const [dm, pub] = sends;
  const payload = dm.body.message.attachment.payload;
  assert.equal(payload.template_type, 'button');
  assert.match(payload.text, /IN vs ON/);
  assert.ok(!payload.text.includes('http'), 'sin link antes del follow');
  assert.deepEqual(payload.buttons[1], { type: 'postback', title: 'Ya te sigo 👍', payload: FOLLOW_CHECK_PAYLOAD });
  assert.ok(!pub.body.message.includes('http'));
  const registro = logs.find((l) => l.includes('[instagram-codigos]'));
  assert.ok(registro, 'disparo registrado');
  const datos = JSON.parse(registro.replace('[instagram-codigos] ', ''));
  assert.equal(datos.evento, 'disparo');
  assert.equal(datos.codigo, 'INON');
  assert.equal(datos.usuario, 'fan');
  assert.ok(datos.fecha);
});

test('código INON completo: seguidor confirmado recibe LA lección (no el libro), con registro', async () => {
  const { engine, calls, logs } = engineWithLog([
    ['fields=name', { json: { name: 'Ana', username: 'ana', is_user_follow_business: true } }],
  ]);
  await engine.handlePayload(commentPayload('INON', 'c-inon2', '999'));
  const [result] = await engine.handlePayload(postbackPayload('999', 789));
  assert.equal(result.action, 'leccion_sent');
  assert.equal(result.codigo, 'INON');
  const dms = calls.filter((c) => c.method === 'POST' && String(c.url).includes('/messages'));
  const entrega = dms[dms.length - 1];
  assert.ok(entrega.body.message.text.includes(LECCION_INON), 'link de la lección');
  assert.match(entrega.body.message.text, /IN vs ON/);
  assert.ok(!entrega.body.message.text.includes(DEFAULT_BOOK_LINK), 'no manda el libro');
  const registro = logs.find((l) => l.includes('leccion_entregada'));
  assert.ok(registro, 'entrega registrada');
  const datos = JSON.parse(registro.replace('[instagram-codigos] ', ''));
  assert.equal(datos.codigo, 'INON');
  assert.equal(datos.usuario, 'ana');
});

test('código INON sin follow: se repite el gate de la lección, jamás el link', async () => {
  const { engine, calls } = engineWithLog([
    ['fields=name', { json: { username: 'fan', is_user_follow_business: false } }],
  ]);
  await engine.handlePayload(commentPayload('INON', 'c-inon3', '999'));
  const [result] = await engine.handlePayload(postbackPayload('999', 790));
  assert.equal(result.action, 'codigo_gate_repeated');
  const dms = calls.filter((c) => c.method === 'POST' && String(c.url).includes('/messages'));
  const ultimo = dms[dms.length - 1];
  const texto = ultimo.body.message.attachment.payload.text;
  assert.match(texto, /IN vs ON/);
  assert.ok(!texto.includes('http'), 'sin link sin follow');
});

test('código INON fail-closed: Meta sin dato → reintento del gate, sin link', async () => {
  const { engine, calls } = engineWithLog([
    ['fields=name', { json: { username: 'fan' } }],
  ]);
  await engine.handlePayload(commentPayload('INON', 'c-inon4', '999'));
  const [result] = await engine.handlePayload(postbackPayload('999', 791));
  assert.equal(result.action, 'codigo_verify_retry');
  const dms = calls.filter((c) => c.method === 'POST' && String(c.url).includes('/messages'));
  const texto = dms[dms.length - 1].body.message.attachment.payload.text;
  assert.ok(!texto.includes('http'));
});

test('código por DM directo: manda el gate de la lección y queda pendiente', async () => {
  const { engine, calls } = engineWithLog([
    ['fields=name', { json: { username: 'fan', is_user_follow_business: true } }],
  ]);
  const [r1] = await engine.handlePayload(dmTextPayload('INON'));
  assert.equal(r1.action, 'codigo_gate_sent');
  const [r2] = await engine.handlePayload(postbackPayload('999', 792));
  assert.equal(r2.action, 'leccion_sent');
  const dms = calls.filter((c) => c.method === 'POST' && String(c.url).includes('/messages'));
  assert.ok(dms[dms.length - 1].body.message.text.includes(LECCION_INON));
});

test('convivencia: tras un flujo de código, el «100» sigue entregando el libro', async () => {
  const { engine, calls } = engineWithLog([
    ['fields=name', { json: { username: 'fan', is_user_follow_business: true } }],
  ]);
  // Persona A usa el código; persona B usa el 100: flujos independientes.
  await engine.handlePayload(commentPayload('INON', 'c-mix-a', '111'));
  const [ra] = await engine.handlePayload(postbackPayload('111', 800));
  assert.equal(ra.action, 'leccion_sent');
  await engine.handlePayload(commentPayload('100', 'c-mix-b', '222'));
  const [rb] = await engine.handlePayload(postbackPayload('222', 801));
  assert.equal(rb.action, 'book_sent');
  const dms = calls.filter((c) => c.method === 'POST' && String(c.url).includes('/messages'));
  assert.ok(dms[dms.length - 1].body.message.text.includes(DEFAULT_BOOK_LINK));
});

test('código + keyword en el mismo comentario: manda el código', async () => {
  const { engine } = engineWithLog([]);
  const [result] = await engine.handlePayload(commentPayload('INON 100', 'c-ambos', '999'));
  assert.equal(result.flujo, 'codigo');
  assert.equal(result.codigo, 'INON');
});

const VIDEO_AINA = 'https://youtu.be/CuQpuufHJYA';

test('códigos: fila AINA → video completo de Ainara en YouTube', () => {
  const fila = CODIGOS_POR_VIDEO.find((f) => f.codigo === 'AINA');
  assert.ok(fila, 'la fila AINA existe en la tabla');
  assert.equal(fila.tema, 'Ainara');
  assert.equal(fila.url, VIDEO_AINA);
  assert.match(fila.entrega, /video completo de Ainara en YouTube/);
});

test('códigos: buscarCodigo encuentra AINA sin falsos positivos', () => {
  for (const yes of ['AINA', 'aina', '¡AINA!', '#aina', 'quiero el AINA', 'AINA 🙏']) {
    assert.equal(buscarCodigo(yes)?.codigo, 'AINA', yes);
  }
  for (const no of ['ainax', 'quieroaina', 'AIN', 'ana', 'nina']) {
    assert.equal(buscarCodigo(no), null, no);
  }
});

test('códigos: SO es exacto — solo dispara si el comentario ES el código', () => {
  const fila = CODIGOS_POR_VIDEO.find((f) => f.codigo === 'SO');
  assert.ok(fila, 'la fila SO existe en la tabla');
  assert.equal(fila.url, 'https://keloacademy.com/aprende/el-so-en-ingles/');
  // SÍ dispara: un solo token «so» tras quitar puntuación/emojis.
  for (const yes of ['SO', 'so', '¡SO!', '#SO', 'SO 🙏']) {
    assert.equal(buscarCodigo(yes)?.codigo, 'SO', yes);
  }
  // NO dispara: «so» como palabra corriente (regla de LECCION-Y-CODIGO-SO).
  for (const no of ['so good', 'I think so', 'so-so', 'quiero el SO por favor', 'eso', 'sol']) {
    assert.equal(buscarCodigo(no), null, no);
  }
  // Y los códigos de siempre no se rompen por la regla de exactitud.
  assert.equal(buscarCodigo('quiero el INON')?.codigo, 'INON');
  const entrega = textoLeccion(fila, { nombre: 'Ana' });
  assert.ok(entrega.includes('https://keloacademy.com/aprende/el-so-en-ingles/'));
  assert.equal((entrega.match(/\?/g) || []).length, 1, 'exactamente una pregunta fácil');
});

test('códigos: textos de AINA sin link en gate/pública; la entrega dice el video completo', () => {
  const fila = CODIGOS_POR_VIDEO.find((f) => f.codigo === 'AINA');
  const gate = textoGateCodigo(fila, { nombre: 'Ana' });
  assert.match(gate, /video completo de Ainara en YouTube/);
  assert.ok(!gate.includes('http'), 'el gate del código nunca lleva el link');
  const publica = textoPublicoCodigo(fila, { seed: 'c-aina' });
  assert.ok(!publica.includes('http'), 'la respuesta pública nunca lleva el link');
  assert.ok(publica.length < 200, 'pública corta');
  const entrega = textoLeccion(fila, { nombre: 'Ana' });
  assert.match(entrega, /video completo de Ainara en YouTube/);
  assert.ok(entrega.includes(VIDEO_AINA));
  assert.equal((entrega.match(/\?/g) || []).length, 1, 'exactamente una pregunta fácil');
  assert.ok(!entrega.includes(DEFAULT_BOOK_LINK), 'la entrega no es el libro');
});

test('código AINA en comentario: gate por DM + pública, sin link, con registro', async () => {
  const { engine, calls, logs } = engineWithLog([]);
  const [result] = await engine.handlePayload(commentPayload('AINA', 'c-aina', '999'));
  assert.equal(result.flujo, 'codigo');
  assert.equal(result.codigo, 'AINA');
  assert.equal(result.privateReply, 'sent');
  assert.equal(result.publicReply, 'sent');
  const sends = calls.filter((c) => c.method === 'POST');
  assert.equal(sends.length, 2);
  const [dm, pub] = sends;
  const payload = dm.body.message.attachment.payload;
  assert.equal(payload.template_type, 'button');
  assert.match(payload.text, /Ainara/);
  assert.ok(!payload.text.includes('http'), 'sin link antes del follow');
  assert.deepEqual(payload.buttons[1], { type: 'postback', title: 'Ya te sigo 👍', payload: FOLLOW_CHECK_PAYLOAD });
  assert.ok(!pub.body.message.includes('http'));
  const registro = logs.find((l) => l.includes('[instagram-codigos]'));
  assert.ok(registro, 'disparo registrado');
  const datos = JSON.parse(registro.replace('[instagram-codigos] ', ''));
  assert.equal(datos.evento, 'disparo');
  assert.equal(datos.codigo, 'AINA');
  assert.ok(datos.fecha);
});

test('código AINA completo: seguidor confirmado recibe el video de YouTube (no el libro), con registro', async () => {
  const { engine, calls, logs } = engineWithLog([
    ['fields=name', { json: { name: 'Ana', username: 'ana', is_user_follow_business: true } }],
  ]);
  await engine.handlePayload(commentPayload('AINA', 'c-aina2', '999'));
  const [result] = await engine.handlePayload(postbackPayload('999', 793));
  assert.equal(result.action, 'leccion_sent');
  assert.equal(result.codigo, 'AINA');
  const dms = calls.filter((c) => c.method === 'POST' && String(c.url).includes('/messages'));
  const entrega = dms[dms.length - 1];
  assert.ok(entrega.body.message.text.includes(VIDEO_AINA), 'link del video completo');
  assert.match(entrega.body.message.text, /video completo de Ainara en YouTube/);
  assert.ok(!entrega.body.message.text.includes(DEFAULT_BOOK_LINK), 'no manda el libro');
  const registro = logs.find((l) => l.includes('leccion_entregada'));
  assert.ok(registro, 'entrega registrada');
  const datos = JSON.parse(registro.replace('[instagram-codigos] ', ''));
  assert.equal(datos.codigo, 'AINA');
  assert.equal(datos.usuario, 'ana');
});

test('código AINA sin follow: se repite el gate, jamás el link del video', async () => {
  const { engine, calls } = engineWithLog([
    ['fields=name', { json: { username: 'fan', is_user_follow_business: false } }],
  ]);
  await engine.handlePayload(commentPayload('AINA', 'c-aina3', '999'));
  const [result] = await engine.handlePayload(postbackPayload('999', 794));
  assert.equal(result.action, 'codigo_gate_repeated');
  const dms = calls.filter((c) => c.method === 'POST' && String(c.url).includes('/messages'));
  const texto = dms[dms.length - 1].body.message.attachment.payload.text;
  assert.match(texto, /Ainara/);
  assert.ok(!texto.includes('http'), 'sin link sin follow');
});

test('health: la tabla de códigos activa se anuncia en /instagram/health', async () => {
  const express = (await import('express')).default;
  const app = express();
  mountInstagramGate(app, {
    env: ENV, fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({}) }),
    store: createMemoryGateStore(), log: { warn() {}, log() {} },
  });
  const server = app.listen(0);
  try {
    const r = await fetch(`http://127.0.0.1:${server.address().port}/instagram/health`);
    const json = await r.json();
    assert.deepEqual(json.codigos, ['INON', 'AINA', 'SO']);
    assert.equal(json.enabled, true);
  } finally {
    server.close();
  }
});

// --- Directos (live_comments, 2026-12-22) ---
import { subscribeGateWebhooks } from '../src/instagram/gate.mjs';

const liveCommentPayload = (text = '100', commentId = 'lc1', fromId = '999') => ({
  object: 'instagram',
  entry: [{
    id: ENV.INSTAGRAM_USER_ID,
    changes: [{ field: 'live_comments', value: { id: commentId, text, from: { id: fromId, username: 'fan' }, media: { id: 'live1', media_product_type: 'LIVE' } } }],
  }],
});

test('directo: comentario live «100» manda private reply con el gate, SIN respuesta pública', async () => {
  const { engine, calls } = engineWith([]);
  const [result] = await engine.handlePayload(liveCommentPayload());
  assert.equal(result.privateReply, 'sent');
  assert.equal(result.publicReply, 'skipped');
  assert.equal(result.live, true);
  assert.equal(result.source, 'live');
  const sends = calls.filter((c) => c.method === 'POST');
  assert.equal(sends.length, 1, 'solo el DM, nada público en el chat del directo');
  assert.match(sends[0].url, new RegExp(`/${ENV.INSTAGRAM_USER_ID}/messages$`));
  assert.deepEqual(sends[0].body.recipient, { comment_id: 'lc1' });
  const payload = sends[0].body.message.attachment.payload;
  assert.equal(payload.template_type, 'button');
  assert.ok(!payload.text.includes('http'), 'el gate nunca lleva el link');
});

test('directo: «100» repetido (mismo comment id) se deduplica, un solo DM', async () => {
  const { engine, calls } = engineWith([]);
  await engine.handlePayload(liveCommentPayload());
  const [again] = await engine.handlePayload(liveCommentPayload());
  assert.equal(again.privateReply, 'duplicate');
  assert.equal(calls.filter((c) => c.method === 'POST').length, 1);
});

test('directo: texto sin código ni keyword en vivo no dispara nada', async () => {
  const { engine, calls } = engineWith([]);
  const [result] = await engine.handlePayload(liveCommentPayload('qué buen directo'));
  assert.equal(result.skipped, 'no_keyword');
  assert.equal(calls.length, 0);
});

test('directo: código por video en vivo también va solo por DM (sin pública)', async () => {
  const { engine, calls } = engineWith([]);
  const [result] = await engine.handlePayload(liveCommentPayload('INON', 'lc-inon'));
  assert.equal(result.flujo, 'codigo');
  assert.equal(result.privateReply, 'sent');
  assert.equal(result.publicReply, 'skipped');
  assert.equal(result.live, true);
  const sends = calls.filter((c) => c.method === 'POST');
  assert.equal(sends.length, 1);
  assert.ok(!sends.some((c) => String(c.url).includes('/replies')));
});

test('suscripción de webhooks incluye live_comments', async () => {
  const urls = [];
  const fetchImpl = async (url) => { urls.push(String(url)); return { ok: true, status: 200, json: async () => ({ success: true }) }; };
  const config = configFromEnv(ENV);
  await subscribeGateWebhooks({ config, fetchImpl });
  assert.equal(urls.length, 1);
  assert.ok(urls[0].includes('subscribed_fields=comments,live_comments,messages,messaging_postbacks'), urls[0]);
});

test('montaje con resubscribeOnMount: re-suscribe (con live_comments) sin romper', async () => {
  const express = (await import('express')).default;
  const app = express();
  const { fetchImpl, calls } = fakeFetch([]);
  mountInstagramGate(app, {
    env: ENV, fetchImpl, store: createMemoryGateStore(),
    log: { warn() {}, log() {} }, resubscribeOnMount: true,
  });
  const server = app.listen(0);
  try {
    for (let i = 0; i < 50 && !calls.some((c) => String(c.url).includes('subscribed_apps')); i++) {
      await new Promise((r) => setTimeout(r, 10));
    }
    const sub = calls.find((c) => String(c.url).includes('subscribed_apps'));
    assert.ok(sub, 'se llamó a subscribed_apps al montar');
    assert.ok(String(sub.url).includes('live_comments'));
  } finally {
    server.close();
  }
});
