import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { timingSafeEqual } from 'node:crypto';
import test from 'node:test';
import express from 'express';
import { classifyCoexistence } from '../../src/whatsapp/coexistence.mjs';
import { sealSecret, openSecret } from '../../src/whatsapp/credentials.mjs';
import { guardedGraph } from '../../src/whatsapp/graph-guard.mjs';
import { handleWebhook, mountWhatsappSignup } from '../../src/whatsapp/http.mjs';
import { nextStatus, parseWebhook, toSeconds } from '../../src/whatsapp/parser.mjs';
import { authorizeSignup } from '../../src/whatsapp/permissions.mjs';
import { createSessionStore } from '../../src/whatsapp/sessions.mjs';
import { signMetaBody, verifyMetaSignature } from '../../src/whatsapp/signature.mjs';
import { exchangeSignupCode, noteSignupEvent, selectSignupPhone } from '../../src/whatsapp/signup-flow.mjs';
import { beginAuthorization, createSignupSession } from '../../src/whatsapp/signup-machine.mjs';
import { ingestWebhook } from '../../src/whatsapp/webhook.mjs';
import { createEmbeddedController, stateText } from '../../public/signup-client.js';
import { INBOX_ORIGIN_MISSING, prepareConnect, readInboxOrigin } from '../../site/core/whatsapp-connect.js';

const ADMIN = 'admin-key-admin-key-admin-key';
function equal(a, b) { const x = Buffer.from(a || ''), y = Buffer.from(b || ''); return x.length === y.length && timingSafeEqual(x, y); }
const seal = value => sealSecret(value, { adminKey: ADMIN });
const unseal = value => openSecret(value, { adminKey: ADMIN });

function phone(id, extra = {}) { return { id, display_phone_number: '+' + id, verified_name: 'Casa ' + id, status: 'CONNECTED', ...extra }; }

function graphFor(options = {}) {
  const calls = [];
  const graph = async (path, _token, body) => {
    calls.push(String(path));
    if (String(path).includes('smb_app_data')) return { success: true, body };
    if (String(path).includes('subscribed_apps')) {
      if (options.subscribeFails) throw Error('subscribe failed');
      return { success: true };
    }
    if (String(path).includes('phone_numbers')) {
      if (options.listFails) throw Error('list failed');
      if (options.pages) return String(path).includes('after=') ? options.pages[1] : options.pages[0];
      return { data: options.numbers || [phone('111')] };
    }
    if (String(path).includes('is_on_biz_app')) {
      if (options.coexistenceFails) throw Error('field failed');
      return options.detail || { ...phone(options.only || '111'), is_on_biz_app: true, platform_type: 'CLOUD_API', quality_rating: 'GREEN' };
    }
    throw Error('unexpected graph ' + path);
  };
  return { graph, calls };
}

function deps(graph, extra = {}) {
  const saved = [];
  return {
    saved,
    now: extra.now || (() => 1_700_000_000_000),
    graph,
    seal,
    unseal,
    exchange: extra.exchange || (async () => 'meta-access-token'),
    saveAccount: async row => { if (extra.saveFails) throw Error('db'); saved.push(row); }
  };
}

test('coexistence is confirmed only by Graph fields', () => {
  assert.equal(classifyCoexistence({ is_on_biz_app: true, platform_type: 'CLOUD_API' }).state, 'confirmed');
  assert.equal(classifyCoexistence({ is_on_biz_app: true, platform_type: 'NOT_APPLICABLE' }).state, 'pending');
  assert.equal(classifyCoexistence({ is_on_biz_app: false, platform_type: 'CLOUD_API' }).state, 'cloud_api');
  assert.equal(classifyCoexistence({ is_on_biz_app: false }).state, 'unavailable');
  assert.equal(classifyCoexistence({ status: 'RESTRICTED', is_on_biz_app: true, platform_type: 'CLOUD_API' }).state, 'restricted');
  assert.equal(classifyCoexistence({ status: 'DISCONNECTED' }).state, 'disconnected');
  assert.equal(classifyCoexistence({}).state, 'unknown');
  assert.equal(classifyCoexistence(null).state, 'unknown');
});

test('signup order does not need phone_number_id and does not deregister', async () => {
  const one = graphFor();
  const first = deps(one.graph);
  const early = createSignupSession({ id: 's1', owner: 'admin-key', now: first.now() });
  beginAuthorization(early, first.now());
  const waiting = await noteSignupEvent(early, { event: 'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING', wabaId: '555' }, first);
  assert.equal(waiting.state, 'AUTHORIZATION_PENDING');
  assert.equal(one.calls.length, 0);
  const connected = await exchangeSignupCode(early, 'oauth-code', first);
  assert.equal(connected.state, 'CONNECTED');
  assert.equal(connected.coexistence.state, 'confirmed');
  assert.equal(connected.phoneId, '111');
  assert.equal(first.saved[0].id, '111');
  assert.equal(first.saved[0].token.includes('meta-access-token'), false);
  assert.equal(one.calls.some(path => /\/(de)?register(\?|$)/.test(path)), false);

  const two = graphFor();
  const second = deps(two.graph);
  const late = createSignupSession({ id: 's2', owner: 'admin-key', now: second.now() });
  beginAuthorization(late, second.now());
  const exchanged = await exchangeSignupCode(late, 'oauth-code', second);
  assert.equal(exchanged.state, 'TOKEN_EXCHANGED');
  assert.equal(two.calls.length, 0);
  const after = await noteSignupEvent(late, { event: 'FINISH', wabaId: '555', phoneId: null }, second);
  assert.equal(after.state, 'CONNECTED');
  assert.equal(after.phoneId, '111');
});

test('code reuse, expiry, cancel and rejected code', async () => {
  let t = 5_000;
  const bag = graphFor();
  const base = deps(bag.graph, { now: () => t, exchange: async () => 'token-1' });
  const session = createSignupSession({ id: 's', owner: 'admin-key', now: t });
  await exchangeSignupCode(session, 'once', base);
  const again = await exchangeSignupCode(session, 'once', base);
  assert.equal(again.error, 'El código ya fue utilizado');

  t = 9_000;
  const expired = createSignupSession({ id: 'old', owner: 'admin-key', now: t });
  t += 11 * 60 * 1000;
  const dead = await exchangeSignupCode(expired, 'late', deps(bag.graph, { now: () => t, exchange: async () => { throw Error('should not exchange'); } }));
  assert.equal(dead.state, 'EXPIRED');

  const cancel = createSignupSession({ id: 'c', owner: 'admin-key', now: t });
  const cancelled = await noteSignupEvent(cancel, { event: 'CANCEL' }, deps(bag.graph, { now: () => t }));
  assert.equal(cancelled.state, 'CANCELLED');

  const bad = createSignupSession({ id: 'b', owner: 'admin-key', now: t });
  const failed = await exchangeSignupCode(bad, 'nope', deps(bag.graph, { now: () => t, exchange: async () => { throw Error('invalid'); } }));
  assert.equal(failed.state, 'FAILED');
  assert.match(failed.error, /rechazó/);
});

test('zero, one and many numbers, hinted mismatch, and no first-number guess', async () => {
  const none = graphFor({ numbers: [{ id: '9', status: 'BANNED' }] });
  const empty = deps(none.graph);
  const session = createSignupSession({ id: 'n', owner: 'owner', now: empty.now() });
  await exchangeSignupCode(session, 'code', empty);
  const failed = await noteSignupEvent(session, { event: 'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING', wabaId: '42' }, empty);
  assert.equal(failed.state, 'FAILED');
  assert.match(failed.error, /no se modificó/i);
  assert.equal(empty.saved.length, 0);
  assert.equal(none.calls.some(path => path.includes('subscribed_apps')), false);

  const many = graphFor({ pages: [{ data: [phone('1')], paging: { cursors: { after: 'next' } } }, { data: [phone('2')] }] });
  const choice = deps(many.graph);
  const multi = createSignupSession({ id: 'm', owner: 'owner', now: choice.now() });
  await exchangeSignupCode(multi, 'code', choice);
  const pending = await noteSignupEvent(multi, { event: 'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING', wabaId: '42' }, choice);
  assert.equal(pending.state, 'PHONE_SELECTION_REQUIRED');
  assert.equal(pending.phoneId, null);
  assert.deepEqual(pending.phones.map(item => item.id), ['1', '2']);
  assert.equal(many.calls.some(path => path.includes('subscribed_apps')), false);
  const picked = await selectSignupPhone(multi, '2', choice);
  assert.equal(picked.state, 'CONNECTED');
  assert.equal(picked.phoneId, '2');
  assert.equal(choice.saved[0].id, '2');

  const hinted = graphFor({ numbers: [phone('7')] });
  const wrong = deps(hinted.graph);
  const miss = createSignupSession({ id: 'h', owner: 'owner', now: wrong.now() });
  await exchangeSignupCode(miss, 'code', wrong);
  const rejected = await noteSignupEvent(miss, { event: 'FINISH', wabaId: '42', phoneId: '8' }, wrong);
  assert.equal(rejected.state, 'FAILED');
  assert.match(rejected.error, /no pertenece/);
});

test('restart uses sealed token, never the plain token', async () => {
  const calls = [];
  const sessions = createSessionStore({ now: () => 10, save: session => calls.push(session) });
  const session = await sessions.create('owner');
  beginAuthorization(session, 10);
  const bag = graphFor();
  await exchangeSignupCode(session, 'code', deps(bag.graph, { now: () => 10 }));
  await sessions.put(session);
  const stored = calls.at(-1);
  assert.equal(stored.plainToken, undefined);
  assert.equal(JSON.stringify(stored).includes('meta-access-token'), false);
  const restored = structuredClone(stored);
  const done = await noteSignupEvent(restored, { event: 'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING', wabaId: '77' }, deps(bag.graph, { now: () => 10 }));
  assert.equal(done.state, 'CONNECTED');
  assert.equal(unseal(restored.sealedToken), 'meta-access-token');
});

test('webhook signature, echoes, dedupe, status order and history decline', async () => {
  const raw = Buffer.from(JSON.stringify({ entry: [] }));
  const secret = 'app-secret';
  assert.equal(verifyMetaSignature(raw, signMetaBody(raw, secret), secret), true);
  assert.equal(verifyMetaSignature(raw, 'sha256=deadbeef', secret), false);
  assert.equal(verifyMetaSignature(raw, undefined, secret), false);
  assert.equal((await handleWebhook({ raw, signature: 'sha256=nope', secret, ingest: async () => ({}) })).status, 403);
  assert.equal((await handleWebhook({ raw: Buffer.from('{'), signature: signMetaBody(Buffer.from('{'), secret), secret, ingest: async () => ({}) })).status, 400);
  assert.equal((await handleWebhook({ raw, signature: signMetaBody(raw, secret), secret, ingest: async () => { throw Error('db'); } })).status, 500);

  const payload = { entry: [{ changes: [{ field: 'messages', value: { metadata: { phone_number_id: '111' }, messages: [{ id: 'm1', from: '18095551212', timestamp: '1700000000000', type: 'text', text: { body: 'hola' } }, { id: 'bad', from: 'abc', type: 'text', text: { body: 'x' } }], statuses: [{ id: 'm1', status: 'sent', timestamp: '1700000001' }] } }, { field: 'smb_message_echoes', value: { metadata: { phone_number_id: '111' }, message_echoes: [{ id: 'e1', to: '18095551212', timestamp: '2024-01-02T00:00:00Z', type: 'image', image: { id: 'media' } }, { to: '18095551212', type: 'text', text: { body: 'sin id' } }, { id: 'e2' }] } }, { field: 'history', value: { metadata: { phone_number_id: '111' }, errors: [{ code: 2593109 }] } }] }] };
  const parsed = parseWebhook(payload);
  assert.equal(parsed.messages[0].source, 'unknown');
  assert.equal(parsed.messages[0].ts, 1700000000);
  assert.equal(parsed.messages[1].skip, 'invalid_peer');
  assert.equal(parsed.echoes[0].direction, 'out');
  assert.equal(parsed.echoes[0].source, 'mobile_app');
  assert.equal(parsed.echoes[0].peer, '18095551212');
  assert.match(parsed.echoes[0].body, /Imagen/);
  assert.equal(parsed.echoes[1].skip, 'missing_id');
  assert.equal(parsed.echoes[2].skip, 'invalid_peer');
  assert.equal(parsed.history[0].skip, 'history_declined');
  assert.deepEqual(nextStatus('read', 'sent'), 'read');
  assert.equal(nextStatus('delivered', 'failed'), 'failed');
  assert.equal(nextStatus('failed', 'read'), 'failed');
  assert.equal(toSeconds('2024-01-02T00:00:00Z') > 1_000_000_000, true);

  const seen = new Set();
  const result = await ingestWebhook(payload, {
    knownAccount: async id => id === '111',
    saveMessage: async item => seen.has(item.id) ? 'duplicate' : (seen.add(item.id), 'saved')
  });
  assert.deepEqual(result.saved.sort(), ['e1', 'm1']);
  const repeat = await ingestWebhook(payload, { knownAccount: async () => true, saveMessage: async item => seen.has(item.id) ? 'duplicate' : 'saved' });
  assert.equal(repeat.duplicates.includes('m1'), true);
  assert.equal(repeat.duplicates.includes('e1'), true);

  const ad = parseWebhook({ entry: [{ changes: [{ field: 'messages', value: { metadata: { phone_number_id: '111' }, messages: [{ id: 'ad', from: '18095551212', timestamp: '10', type: 'text', text: { body: 'anuncio' }, referral: { source_type: 'ad', source_id: '99', ctwa_clid: 'clid', ignored: 'no', headline: 12 } }] } }] }] });
  assert.equal(ad.messages[0].referral.confidence, 'confirmed');
  assert.equal(ad.messages[0].referral.source_id, '99');
  assert.equal(ad.messages[0].referral.headline, undefined);
  assert.equal(ad.messages[0].referral.ignored, undefined);
});

test('credentials keep legacy seals and isolate sellers', async () => {
  const legacy = sealSecret('viejo-token', { adminKey: ADMIN });
  assert.equal(legacy.startsWith('v2.'), false);
  assert.equal(openSecret(legacy, { adminKey: ADMIN, dataKey: 'otra-clave' }), 'viejo-token');
  const newer = sealSecret('nuevo-token', { adminKey: ADMIN, dataKey: 'otra-clave-larga' });
  assert.equal(newer.startsWith('v2.'), true);
  assert.equal(openSecret(newer, { adminKey: ADMIN, dataKey: 'otra-clave-larga' }), 'nuevo-token');
  assert.equal(JSON.stringify({ legacy, newer }).includes('viejo-token'), false);

  const seller = await authorizeSignup({ header: 'Bearer user', adminKey: ADMIN, equal, lookupUser: async () => ({ id: 'seller-1', app_metadata: { kelo_seller: true } }) });
  assert.equal(seller.status, 403);
  const admin = await authorizeSignup({ header: 'Bearer user', adminKey: ADMIN, equal, lookupUser: async () => ({ id: 'admin-1', app_metadata: { kelo_admin: true } }) });
  assert.equal(admin.owner, 'admin-1');
  const key = await authorizeSignup({ header: 'Bearer ' + ADMIN, adminKey: ADMIN, equal, lookupUser: async () => { throw Error('no'); } });
  assert.equal(key.owner, 'admin-key');
  const anon = await authorizeSignup({ header: '', adminKey: ADMIN, equal, lookupUser: async () => null });
  assert.equal(anon.status, 401);
});

test('http signup, health and sync never call register', async () => {
  const { graph, calls } = graphFor();
  const saved = [];
  const app = express();
  app.use(express.json());
  let limitCount = 0;
  mountWhatsappSignup(app, {
    env: { META_APP_ID: 'app', META_SIGNUP_CONFIG_ID: 'cfg', APP_SECRET: 'secret', VERIFY_TOKEN: 'verify', META_VERSION: 'v23.0' },
    graph, seal, unseal, now: () => 50,
    sessions: createSessionStore({ now: () => 50 }),
    saveAccount: async row => saved.push(row),
    exchange: async () => 'exchanged-token',
    authorize: header => authorizeSignup({ header, adminKey: ADMIN, equal, lookupUser: async token => token === 'seller' ? { id: 's', app_metadata: { kelo_seller: true } } : token === 'admin' ? { id: 'a1', app_metadata: { kelo_admin: true } } : null }),
    accountById: async id => id === '111' ? { id, label: 'Casa', token: seal('exchanged-token') } : null,
    limit: () => ++limitCount <= 8,
    syncAlready: async () => false,
    syncMark: async () => {}
  });
  const server = await new Promise(resolve => { const started = app.listen(0, '127.0.0.1', () => resolve(started)); });
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    assert.equal((await fetch(base + '/api/whatsapp/signup/start', { method: 'POST' })).status, 401);
    assert.equal((await fetch(base + '/api/whatsapp/signup/start', { method: 'POST', headers: { Authorization: 'Bearer seller' } })).status, 403);
    const started = await fetch(base + '/api/whatsapp/signup/start', { method: 'POST', headers: { Authorization: 'Bearer ' + ADMIN } }).then(r => r.json());
    assert.equal(started.state, 'AUTHORIZATION_PENDING');
    const other = await fetch(base + '/api/whatsapp/signup/' + started.id, { headers: { Authorization: 'Bearer admin' } });
    assert.equal(other.status, 404);
    const exchanged = await fetch(base + '/api/whatsapp/signup/exchange', { method: 'POST', headers: { Authorization: 'Bearer ' + ADMIN, 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: started.id, code: 'abc' }) }).then(r => r.json());
    assert.equal(exchanged.state, 'TOKEN_EXCHANGED');
    const finished = await fetch(base + '/api/whatsapp/signup/event', { method: 'POST', headers: { Authorization: 'Bearer ' + ADMIN, 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: started.id, event: 'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING', wabaId: '555' }) }).then(r => r.json());
    assert.equal(finished.state, 'CONNECTED');
    assert.equal(finished.coexistence.state, 'confirmed');
    assert.equal(JSON.stringify(finished).includes('exchanged-token'), false);
    const health = await fetch(base + '/api/whatsapp/health', { headers: { Authorization: 'Bearer ' + ADMIN } }).then(r => r.json());
    assert.equal(health.coexistenceVerified, false);
    assert.equal(health.operational, false);
    const account = await fetch(base + '/api/whatsapp/accounts/111/health', { headers: { Authorization: 'Bearer ' + ADMIN } }).then(r => r.json());
    assert.equal(account.operational, false);
    assert.equal(account.coexistence.state, 'confirmed');
    const blocked = await fetch(base + '/api/whatsapp/accounts/111/sync/history', { method: 'POST', headers: { Authorization: 'Bearer ' + ADMIN } });
    assert.equal(blocked.status, 200);
    assert.equal(calls.some(path => path.includes('smb_app_data')), true);
    assert.equal(calls.some(path => /\/(de)?register(\?|$)/.test(path)), false);
  } finally { server.close(); }
  assert.throws(() => guardedGraph(() => {})('111/deregister', 'token'), /prohibida/);
  assert.throws(() => guardedGraph(() => {})('111/register', 'token'), /prohibida/);
});

test('client exchanges immediately and Pages refuses a missing inbox origin', async () => {
  const calls = [];
  const storage = { value: '', get() { return this.value; }, set(v) { this.value = v; }, clear() { this.value = ''; } };
  const controller = createEmbeddedController({
    api: async (path, body) => { calls.push({ path, body }); if (path === 'whatsapp/signup/start') return { id: 'sess' }; return { state: 'TOKEN_EXCHANGED' }; },
    storage
  });
  let deliver;
  const pending = controller.begin(code => { deliver = code; });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls[0].path, 'whatsapp/signup/start');
  deliver('the-code');
  await pending;
  assert.equal(calls[1].path, 'whatsapp/signup/exchange');
  assert.equal(calls[1].body.phoneId, undefined);
  assert.equal(calls[1].body.wabaId, undefined);
  const ignored = await controller.event('https://evil.example', { type: 'WA_EMBEDDED_SIGNUP', event: 'FINISH', data: { waba_id: '1' } });
  assert.equal(ignored.ignored, true);
  await controller.event('https://www.facebook.com', { type: 'WA_EMBEDDED_SIGNUP', event: 'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING', data: { waba_id: '555' } });
  assert.equal(calls.at(-1).body.phoneId, null);
  assert.equal(calls.at(-1).body.wabaId, '555');
  assert.match(stateText({ state: 'CONNECTED', coexistence: { state: 'confirmed' } }), /Falta la prueba real/);
  assert.match(stateText({ state: 'CONNECTED', coexistence: { state: 'unknown' } }), /no se modificó/i);

  assert.equal(prepareConnect({ origin: '', isAdmin: true }).code, 'origin_missing');
  assert.equal(prepareConnect({ origin: '', isAdmin: true }).message, INBOX_ORIGIN_MISSING);
  assert.equal(prepareConnect({ origin: 'https://inbox.example', isAdmin: false }).code, 'forbidden');
  assert.equal(readInboxOrigin({ origin: '' }), '');
  assert.equal(readInboxOrigin({ origin: 'http://inbox.example' }), '');
  assert.equal(readInboxOrigin({ origin: 'https://inbox.example/path' }), 'https://inbox.example');
  const origin = JSON.parse(await readFile(new URL('../../site/inbox-origin.json', import.meta.url), 'utf8'));
  assert.equal(origin.origin, '');
  const page = await readFile(new URL('../../public/index.html', import.meta.url), 'utf8');
  const site = await readFile(new URL('../../site/index.html', import.meta.url), 'utf8');
  assert.equal(page.includes('!x.phoneId'), false);
  assert.equal(page.includes('featureType:\'whatsapp_business_app_onboarding\''), true);
  assert.match(site, /Conectar WhatsApp Business/);
  const sources = await Promise.all(['server.mjs', 'src/whatsapp/signup-flow.mjs', 'src/whatsapp/sync.mjs', 'src/whatsapp/http.mjs'].map(file => readFile(new URL('../../' + file, import.meta.url), 'utf8')));
  for (const source of sources) assert.equal(/\/(de)?register\b/.test(source), false);
});
