// Tests del workflow de entrega KELO Library (motor nuevo, sin repo existente).
// Ejecutar: node --test tests/library-delivery.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {mountLibrary, buildEmail, createResendSender, createAppsScriptSender,
        createEmailSender, DEFAULT_APPS_SCRIPT_URL, DEFAULT_WHATSAPP_URL,
        resolveWhatsappUrl, signDeliveryToken,
        verifyDeliveryToken, maskEmail, summarizeEmailError, BOOKS} from '../src/library/delivery.mjs';

const SECRET = 'secreto-de-prueba-0123456789';

/** App Express falsa mínima: captura rutas y permite invocarlas como HTTP. */
function fakeApp() {
  const routes = new Map();
  const app = {
    post: (p, h) => routes.set('POST ' + p, h),
    get: (p, h) => routes.set('GET ' + p, h),
  };
  async function call(method, path, {body = {}, ip = '1.2.3.4', params = {}, headers = {}} = {}) {
    let key = `${method} ${path}`, handler = routes.get(key);
    if (!handler) { // ruta con :token
      for (const [k, h] of routes) {
        const pat = k.replace(/:[^/]+/g, '([^/]+)');
        const m = key.match(new RegExp('^' + pat + '$'));
        if (m) { handler = h; params = {token: decodeURIComponent(m[1])}; break; }
      }
    }
    assert.ok(handler, 'ruta no montada: ' + key);
    const res = {statusCode: 200, headers: {}, body: null,
      set(k, v) { this.headers[k] = v; return this; },
      status(c) { this.statusCode = c; return this; },
      json(b) { this.body = b; return this; }};
    const req = {body, ip, params, get: h => h === 'x-forwarded-for' ? ip : headers[h.toLowerCase()]};
    await handler(req, res);
    return res;
  }
  return {app, call};
}
function setup(opts = {}) {
  const {app, call} = fakeApp();
  const saved = [], sent = [];
  let t = 1_700_000_000_000;
  const lib = mountLibrary(app, {
    secret: SECRET, now: () => t,
    saveLead: opts.saveLead ?? (async lead => { saved.push(lead); }),
    sendEmail: 'sendEmail' in opts ? opts.sendEmail
      : async mail => { sent.push(mail); },
    whatsappUrl: 'whatsappUrl' in opts ? opts.whatsappUrl : '',
    trackDownloadUrl: opts.trackDownloadUrl ?? null,
    countLeads: opts.countLeads ?? null,
    authorizeCount: opts.authorizeCount ?? null,
  });
  return {call, saved, sent, lib, advance: ms => { t += ms; }, now: () => t};
}
const lead = (over = {}) => ({name:'Ana Pérez', email:'ana@gmail.com',
  book:'el-codigo-del-ingles', consent:true, website:'', ...over});

test('lead válido: entrega inmediata con token, descarga y correo enviado', async () => {
  const {call, saved, sent} = setup({whatsappUrl:'https://chat.whatsapp.com/ejemplo'});
  const r = await call('POST', '/library-api/lead', {body: lead()});
  assert.equal(r.statusCode, 200);
  assert.equal(r.body.ok, true);
  assert.equal(r.body.book.title, 'El Código del Inglés');
  assert.match(r.body.downloadUrl, /libro-01-el-codigo-del-ingles-telefono\.pdf$/);
  assert.match(r.body.deliveryUrl, /\?entrega=/);
  assert.equal(r.body.emailStatus, 'sent');
  assert.equal(r.body.saved, 'supabase');
  assert.equal(saved.length, 1);
  assert.equal(saved[0].email, 'ana@gmail.com');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'ana@gmail.com');
  assert.equal(sent[0].name, 'Ana Pérez');
  assert.equal(sent[0].bookSlug, 'el-codigo-del-ingles');
  assert.match(sent[0].html, /Descargar mi libro gratis \(PDF\)/); // link directo del libro en el correo, sí o sí
  assert.match(sent[0].html, /libro-01-el-codigo-del-ingles-telefono\.pdf/);
  assert.match(sent[0].html, /go\.keloacademy\.com\/go\/correo-whatsapp/); // grupo traqueado, solo invitación opcional
  assert.doesNotMatch(sent[0].html, /chat\.whatsapp\.com/); // nunca el directo en el correo
  assert.match(sent[0].html, /opcional/);
  assert.doesNotMatch(sent[0].html + sent[0].text, /desbloquear/i);
  assert.ok(sent[0].html.indexOf('Descargar mi libro gratis (PDF)') < sent[0].html.indexOf('go.keloacademy.com/go/correo-whatsapp'),
    'descarga primero, grupo después');
});

test('sin proveedor de correo: entrega igual y dice pending_provider (no finge)', async () => {
  const {call} = setup({sendEmail: null});
  const r = await call('POST', '/library-api/lead', {body: lead({book:'el-mapa-completo'})});
  assert.equal(r.body.ok, true);
  assert.equal(r.body.emailStatus, 'pending_provider');
  assert.match(r.body.downloadUrl, /libro-10-.*-telefono\.pdf$/);
});

test('validaciones: nombre, correo, libro inválido y honeypot', async () => {
  const {call} = setup();
  assert.equal((await call('POST', '/library-api/lead', {body: lead({name:'A'})})).statusCode, 400);
  assert.equal((await call('POST', '/library-api/lead', {body: lead({email:'no-es-correo'})})).statusCode, 400);
  assert.equal((await call('POST', '/library-api/lead', {body: lead({book:'libro-inventado'})})).statusCode, 400);
  assert.equal((await call('POST', '/library-api/lead', {body: lead({website:'spam'})})).statusCode, 400);
});

test('token de entrega: válido abre, manipulado y caducado se rechazan con 410', async () => {
  const {call, advance, now} = setup();
  const r = await call('POST', '/library-api/lead', {body: lead({book:'el-secreto-del-ingles-rapido'})});
  const token = r.body.deliveryUrl.split('entrega=')[1];
  const ok = await call('GET', '/library-api/delivery/' + token);
  assert.equal(ok.statusCode, 200);
  assert.equal(ok.body.book.slug, 'el-secreto-del-ingles-rapido');
  const tampered = token.slice(0, -2) + (token.endsWith('aa') ? 'bb' : 'aa');
  assert.equal((await call('GET', '/library-api/delivery/' + tampered)).statusCode, 410);
  assert.equal(verifyDeliveryToken('basura', SECRET, now()), null);
  advance(31 * 24 * 3600 * 1000); // 31 días > TTL de 30
  const expired = await call('GET', '/library-api/delivery/' + token);
  assert.equal(expired.statusCode, 410);
  assert.match(expired.body.error, /ya no es válido o caducó/);
  // Firma directa con reloj viejo también caduca:
  const old = signDeliveryToken({book:'el-codigo-del-ingles', email:'a@b.com'}, SECRET, now() - 40 * 864e5);
  assert.equal(verifyDeliveryToken(old, SECRET, now()), null);
});

test('saveLead que falla NO bloquea la entrega (saved=memory)', async () => {
  const {call, lib} = setup({saveLead: async () => { throw new Error('supabase caído'); }});
  const r = await call('POST', '/library-api/lead', {body: lead()});
  assert.equal(r.body.ok, true);
  assert.equal(r.body.saved, 'memory');
  assert.match(r.body.downloadUrl, /\.pdf$/);
  assert.equal(lib.memory.length, 1);
});

test('correo que falla: emailStatus=failed y el libro llega igual', async () => {
  const {call} = setup({sendEmail: async () => { throw new Error('Resend 500'); }});
  const r = await call('POST', '/library-api/lead', {body: lead()});
  assert.equal(r.body.ok, true);
  assert.equal(r.body.emailStatus, 'failed');
});

test('rate limits: IP 10/10min, correo 5/día', async () => {
  const {call} = setup();
  for (let i = 0; i < 10; i++)
    assert.equal((await call('POST', '/library-api/lead',
      {body: lead({email:`u${i}@x.com`}), ip:'9.9.9.9'})).statusCode, 200);
  assert.equal((await call('POST', '/library-api/lead',
    {body: lead({email:'otro@x.com'}), ip:'9.9.9.9'})).statusCode, 429);
  for (let i = 0; i < 5; i++)
    assert.equal((await call('POST', '/library-api/lead',
      {body: lead(), ip:'8.8.8.' + i})).statusCode, 200);
  assert.equal((await call('POST', '/library-api/lead',
    {body: lead(), ip:'8.8.8.99'})).statusCode, 429);
});

test('resend: genérico siempre, rate limit estricto, reenvía si hay proveedor', async () => {
  const {call, sent} = setup();
  const body = {email:'ana@gmail.com', book:'el-codigo-del-ingles'};
  const r1 = await call('POST', '/library-api/resend', {body});
  assert.equal(r1.body.ok, true);
  assert.match(r1.body.message, /Si ese correo pidió este libro/);
  assert.equal(sent.length, 1);
  // Correo inexistente / libro inválido: misma respuesta, sin revelar nada.
  const r2 = await call('POST', '/library-api/resend', {body:{email:'nadie@x.com', book:'nope'}});
  assert.deepEqual(r2.body, r1.body);
  assert.equal(sent.length, 1);
  await call('POST', '/library-api/resend', {body});
  await call('POST', '/library-api/resend', {body});
  const before = sent.length;
  await call('POST', '/library-api/resend', {body}); // 4º en la hora: bloqueado en silencio
  assert.equal(sent.length, before);
});

test('buildEmail: link directo del libro primero, grupo opcional, sin desbloquear', () => {
  const book = {...BOOKS[0], downloadUrl:'x'};
  const dl = 'https://kelffren.github.io/KeloSoftware/kelobiblioteca/descargar.html?t=TOK';
  const withWa = buildEmail({name:'Ana Pérez', book, deliveryUrl:'https://ejemplo/entrega',
    whatsappUrl:'https://chat.whatsapp.com/ejemplo', downloadUrl:dl});
  assert.equal(withWa.subject, 'Tu libro gratuito de inglés está listo');
  assert.doesNotMatch(withWa.subject + withWa.html + withWa.text, /🎁|\?\?\?\?/);
  assert.match(withWa.html, /Descárgalo en un toque y guárdalo en tu teléfono\./); // preheader
  assert.match(withWa.html, /display:block;text-align:center/); // CTA a todo ancho
  assert.match(withWa.html, /Descargar mi libro gratis \(PDF\)/);
  assert.ok(withWa.html.includes(`href="${dl}"`), 'CTA al link rastreado del libro');
  assert.match(withWa.html, /opcional, tu libro ya es tuyo/);
  assert.doesNotMatch(withWa.html + withWa.text, /desbloquear|te espera dentro/i);
  assert.ok(withWa.html.indexOf('Descargar mi libro gratis (PDF)') < withWa.html.indexOf('go.keloacademy.com/go/correo-whatsapp'),
    'la descarga va antes que el grupo');
  assert.ok(withWa.text.indexOf(dl) > -1
    && withWa.text.indexOf(dl) < withWa.text.indexOf('go.keloacademy.com/go/correo-whatsapp'),
    'texto: primero el libro, luego el grupo opcional');
  // Sin downloadUrl rastreado, el CTA cae al enlace de entrega:
  const plain = buildEmail({name:'Ana', book, deliveryUrl:'https://ejemplo/entrega', whatsappUrl:''});
  assert.ok(plain.html.includes('href="https://ejemplo/entrega"'));
  const noWa = buildEmail({name:'Ana', book, deliveryUrl:'https://ejemplo/e', whatsappUrl:''});
  assert.doesNotMatch(noWa.html, /whatsapp/i);
  for (const mail of [withWa, noWa]) {
    assert.doesNotMatch(mail.html + mail.text, /fluido en|garantiz|en 30 días hablarás/i);
  }
  // Nombre con HTML se escapa:
  const xss = buildEmail({name:'<script>alert(1)</script>', book, deliveryUrl:'u', whatsappUrl:''});
  assert.doesNotMatch(xss.html, /<script>/);
});

test('createResendSender: sin env = null; con env llama a Resend', async () => {
  assert.equal(createResendSender({}), null);
  assert.equal(createResendSender({RESEND_API_KEY:'k'}), null);
  let seen = null;
  const fakeFetch = async (url, opts) => { seen = {url, opts};
    return {ok:true, json:async () => ({id:'123'})}; };
  const send = createResendSender(
    {RESEND_API_KEY:'re_test', LIBRARY_FROM:'KELO Library <libros@kelo.example>'}, fakeFetch);
  await send({to:'ana@gmail.com', subject:'s', html:'<p>h</p>', text:'t'});
  assert.equal(seen.url, 'https://api.resend.com/emails');
  assert.equal(seen.opts.headers.Authorization, 'Bearer re_test');
  const payload = JSON.parse(seen.opts.body);
  assert.deepEqual(payload.to, ['ana@gmail.com']);
  assert.match(payload.from, /KELO Library/);
  const failing = createResendSender({RESEND_API_KEY:'k', LIBRARY_FROM:'f@x.com'},
    async () => ({ok:false, status:422}));
  await assert.rejects(() => failing({to:'a@b.com', subject:'s', html:'h', text:'t'}), /Resend 422/);
});

test('health: proveedor, WhatsApp y catálogo', async () => {
  const {call} = setup({whatsappUrl:'https://chat.whatsapp.com/x'});
  const r = await call('GET', '/library-api/health');
  assert.deepEqual(r.body.books, BOOKS.map(b => b.slug));
  assert.equal(r.body.emailProvider, true);
  assert.equal(r.body.whatsapp, true);
  const {call: call2} = setup({sendEmail:null});
  const r2 = await call2('GET', '/library-api/health');
  assert.equal(r2.body.emailProvider, false);
  assert.equal(r2.body.whatsapp, false);
});

test('createAppsScriptSender: con html manda correo compuesto tipo secuencia; sin html, payload viejo', async () => {
  assert.equal(createAppsScriptSender({}), null);
  assert.equal(createAppsScriptSender({APPS_SCRIPT_URL:'https://ejemplo/exec'}), null);
  let seen = null;
  const fakeFetch = async (url, opts) => { seen = {url, opts};
    return {ok:true, status:200, text:async () => '{"ok":true,"libro":"El código del inglés"}'}; };
  const send = createAppsScriptSender({APPS_SCRIPT_TOKEN:'tok-secreto'}, fakeFetch);
  assert.equal(send.provider, 'apps-script');
  const r = await send({to:'ana@gmail.com', name:'Ana Pérez', bookSlug:'el-codigo-del-ingles',
                        subject:'s', html:'<p>h</p>', text:'t'});
  assert.equal(r.ok, true);
  assert.equal(seen.url, DEFAULT_APPS_SCRIPT_URL); // URL pública por defecto
  assert.equal(seen.opts.method, 'POST');
  assert.equal(seen.opts.redirect, 'follow'); // sigue el 302 de Apps Script
  assert.deepEqual(JSON.parse(seen.opts.body),
    {tipo:'secuencia', correo:'ana@gmail.com', nombre:'Ana Pérez', asunto:'s',
     cuerpoHtml:'<p>h</p>', cuerpoTexto:'t', token:'tok-secreto'});
  // URL personalizada si se reimplementa el script:
  const send2 = createAppsScriptSender(
    {APPS_SCRIPT_TOKEN:'t', APPS_SCRIPT_URL:'https://script.google.com/macros/s/NUEVA/exec'}, fakeFetch);
  await send2({to:'a@b.com', name:'', bookSlug:'el-mapa-completo'});
  assert.equal(seen.url, 'https://script.google.com/macros/s/NUEVA/exec');
  assert.deepEqual(JSON.parse(seen.opts.body), // respaldo sin html: payload viejo
    {nombre:'', correo:'a@b.com', libro:'el-mapa-completo', token:'t'});
});

test('createAppsScriptSender: token rechazado, HTTP y red lanzan (no se finge envío)', async () => {
  const rechazado = createAppsScriptSender({APPS_SCRIPT_TOKEN:'malo'},
    async () => ({ok:true, status:200, text:async () => '{"ok":false,"error":"token_invalido"}'}));
  await assert.rejects(
    () => rechazado({to:'a@b.com', name:'A', bookSlug:'el-codigo-del-ingles'}), /token_invalido/);
  const http500 = createAppsScriptSender({APPS_SCRIPT_TOKEN:'t'},
    async () => ({ok:false, status:500, text:async () => 'error'}));
  await assert.rejects(
    () => http500({to:'a@b.com', name:'A', bookSlug:'el-codigo-del-ingles'}), /Apps Script HTTP 500/);
  const sinRed = createAppsScriptSender({APPS_SCRIPT_TOKEN:'t'},
    async () => { throw new Error('fetch failed'); });
  await assert.rejects(
    () => sinRed({to:'a@b.com', name:'A', bookSlug:'el-codigo-del-ingles'}), /fetch failed/);
  const noJson = createAppsScriptSender({APPS_SCRIPT_TOKEN:'t'},
    async () => ({ok:true, status:200, text:async () => '<html>login</html>'}));
  await assert.rejects(
    () => noJson({to:'a@b.com', name:'A', bookSlug:'el-codigo-del-ingles'}), /respuesta_invalida/);
});

test('createEmailSender: prioridad Apps Script > Resend > ninguno', async () => {
  assert.equal(createEmailSender({}), null);
  const soloResend = createEmailSender(
    {RESEND_API_KEY:'k', LIBRARY_FROM:'f@x.com'}, async () => ({ok:true, json:async () => ({})}));
  assert.equal(soloResend.provider, 'resend');
  let url = null;
  const fakeFetch = async u => { url = u;
    return {ok:true, status:200, text:async () => '{"ok":true}'}; };
  const ambos = createEmailSender(
    {APPS_SCRIPT_TOKEN:'t', RESEND_API_KEY:'k', LIBRARY_FROM:'f@x.com'}, fakeFetch);
  assert.equal(ambos.provider, 'apps-script');
  await ambos({to:'a@b.com', name:'A', bookSlug:'el-mapa-completo', subject:'s', html:'h', text:'t'});
  assert.equal(url, DEFAULT_APPS_SCRIPT_URL); // gana Apps Script, no llama a Resend
});

test('lead con Apps Script: emailStatus=sent; si el script rechaza, failed y libro igual', async () => {
  const okFetch = async () => ({ok:true, status:200, text:async () => '{"ok":true,"libro":"El Código"}'});
  const {call} = setup({sendEmail:createAppsScriptSender({APPS_SCRIPT_TOKEN:'t'}, okFetch)});
  const r = await call('POST', '/library-api/lead', {body: lead()});
  assert.equal(r.body.emailStatus, 'sent');
  const badFetch = async () => ({ok:true, status:200, text:async () => '{"ok":false,"error":"token_invalido"}'});
  const {call: call2} = setup({sendEmail:createAppsScriptSender({APPS_SCRIPT_TOKEN:'malo'}, badFetch)});
  const r2 = await call2('POST', '/library-api/lead', {body: lead()});
  assert.equal(r2.body.ok, true);
  assert.equal(r2.body.emailStatus, 'failed');
  assert.match(r2.body.downloadUrl, /\.pdf$/);
});


test('health lastEmail: null al inicio; fallo registra motivo con correo enmascarado', async () => {
  const badFetch = async () => ({ok:true, status:200, text:async () => '{"ok":false,"error":"token_invalido"}'});
  const {call} = setup({sendEmail:createAppsScriptSender({APPS_SCRIPT_TOKEN:'malo'}, badFetch)});
  const h0 = await call('GET', '/library-api/health');
  assert.equal(h0.body.lastEmail, null);
  assert.equal(h0.body.emailProviderName, 'apps-script');
  const r = await call('POST', '/library-api/lead', {body: lead()});
  assert.equal(r.body.emailStatus, 'failed');
  const h = await call('GET', '/library-api/health');
  assert.equal(h.body.lastEmail.ok, false);
  assert.equal(h.body.lastEmail.provider, 'apps-script');
  assert.equal(h.body.lastEmail.book, 'el-codigo-del-ingles');
  assert.equal(h.body.lastEmail.to, 'a***@gmail.com'); // nunca el correo completo
  assert.match(h.body.lastEmail.error, /token_invalido/);
  assert.ok(h.body.lastEmail.at);
  assert.doesNotMatch(JSON.stringify(h.body.lastEmail), /ana@gmail\.com|malo/);
});

test('health lastEmail: éxito y resend actualizan el diagnóstico', async () => {
  const {call} = setup();
  await call('POST', '/library-api/lead', {body: lead()});
  let h = await call('GET', '/library-api/health');
  assert.equal(h.body.lastEmail.ok, true);
  assert.equal(h.body.lastEmail.error, null);
  assert.equal(h.body.lastEmail.to, 'a***@gmail.com');
  const {call: call2} = setup({sendEmail: async () => { throw new Error('Apps Script Exception: Authorization is required'); }});
  await call2('POST', '/library-api/resend', {body:{email:'ana@gmail.com', book:'el-mapa-completo'}});
  h = await call2('GET', '/library-api/health');
  assert.equal(h.body.lastEmail.ok, false);
  assert.equal(h.body.lastEmail.book, 'el-mapa-completo');
  assert.match(h.body.lastEmail.error, /Authorization is required/);
});

test('maskEmail/summarizeEmailError y token con espacios se recorta', async () => {
  assert.equal(maskEmail('KelffrenCC@Gmail.com'), 'k***@gmail.com');
  assert.equal(maskEmail('basura'), '***');
  assert.doesNotMatch(summarizeEmailError(new Error('fallo a ana@gmail.com en https://x.y/z')), /ana@gmail|https/);
  let seen = null;
  const fakeFetch = async (url, opts) => { seen = {url, opts};
    return {ok:true, status:200, text:async () => '{"ok":true}'}; };
  const send = createAppsScriptSender({APPS_SCRIPT_TOKEN:'  tok-con-espacios\n'}, fakeFetch);
  await send({to:'a@b.com', name:'A', bookSlug:'el-codigo-del-ingles'});
  assert.equal(JSON.parse(seen.opts.body).token, 'tok-con-espacios');
});

test('WhatsApp por defecto: enlace del fundador sin variable en Render', async () => {
  assert.match(DEFAULT_WHATSAPP_URL, /^https:\/\/chat\.whatsapp\.com\//);
  assert.equal(resolveWhatsappUrl({}), DEFAULT_WHATSAPP_URL);
  assert.equal(resolveWhatsappUrl({WHATSAPP_COMMUNITY_URL:'  https://chat.whatsapp.com/otro  '}),
    'https://chat.whatsapp.com/otro'); // override con trim
  // mountLibrary sin whatsappUrl: health true y la respuesta del lead trae la URL
  const {app, call} = fakeApp();
  mountLibrary(app, {secret: SECRET, saveLead: async () => {}, sendEmail: async () => {}});
  const h = await call('GET', '/library-api/health');
  assert.equal(h.body.whatsapp, true);
  const r = await call('POST', '/library-api/lead', {body: lead()});
  assert.equal(r.body.whatsappUrl, DEFAULT_WHATSAPP_URL);
});


test('conteo correos: sin auth 401, con auth solo agregados, sin montar 503', async () => {
  const countLeads = async () => ({total: 26, porLibro: {'el-codigo-del-ingles': 25, 'el-mapa-completo': 1, 'otro': 99}, ultimo: '2026-12-13T04:12:26Z', email: 'no@debe-salir.com'});
  const authorizeCount = q => q.get('authorization') === 'Bearer bueno';
  const {call} = setup({countLeads, authorizeCount});
  const sin = await call('GET', '/library-api/leads/count');
  assert.equal(sin.statusCode, 401);
  const mal = await call('GET', '/library-api/leads/count', {headers: {authorization: 'Bearer malo'}});
  assert.equal(mal.statusCode, 401);
  const ok = await call('GET', '/library-api/leads/count', {headers: {authorization: 'Bearer bueno'}});
  assert.equal(ok.statusCode, 200);
  assert.deepEqual(ok.body, {ok: true, total: 26,
    porLibro: {'el-codigo-del-ingles': 25, 'el-mapa-completo': 1, 'el-secreto-del-ingles-rapido': 0},
    ultimo: '2026-12-13T04:12:26Z'});
  assert.ok(!JSON.stringify(ok.body).includes('@'));
  const sinMontar = setup();
  const r = await sinMontar.call('GET', '/library-api/leads/count', {headers: {authorization: 'Bearer bueno'}});
  assert.equal(r.statusCode, 503);
});

test('deliver/resend: el correo lleva el link rastreado descargar.html', async () => {
  const track = ({email, book}) =>
    `https://kelffren.github.io/KeloSoftware/kelobiblioteca/descargar.html?t=${book}-${email}`;
  const {call, sent} = setup({trackDownloadUrl:track,
    whatsappUrl:'https://chat.whatsapp.com/ejemplo'});
  const r = await call('POST', '/library-api/lead', {body: lead()});
  assert.ok(sent[0].html.includes('descargar.html?t=el-codigo-del-ingles-ana@gmail.com'));
  assert.equal(r.body.downloadUrl,
    'https://kelffren.github.io/KeloSoftware/kelobiblioteca/descargar.html?t=el-codigo-del-ingles-ana@gmail.com');
  await call('POST', '/library-api/resend',
    {body:{email:'ana@gmail.com', book:'el-mapa-completo'}});
  assert.ok(sent[1].html.includes('descargar.html?t=el-mapa-completo-ana@gmail.com'));
  assert.doesNotMatch(sent[1].html + sent[1].text, /desbloquear/i);
});
