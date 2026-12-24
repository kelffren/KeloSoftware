// Tests de la secuencia automática de correos KELO Library.
// Ejecutar: node --test tests/library-sequence.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {createSequence, mountSequence, buildSequenceEmail,
        createSequenceAppsScriptSender, signUnsubscribeToken,
        verifyUnsubscribeToken, firstWindowStart, stepDueMs, isSendWindow,
        SEQUENCE_STEPS, signTrackToken, verifyTrackToken, parseKickChannel, createKickStatus,
        LIVE_REMINDER_VARIANTS, LIVE_REMINDER_LINK, buildLiveReminderEmail,
        liveReminderCycle, isLiveReminderWindow, createYoutubeLiveCheck,
        COUPON_CAMPAIGN, buildCouponEmail,
        GUIDE_CAMPAIGN, buildGuideEmail} from '../src/library/sequence.mjs';

const SECRET = 'secreto-de-prueba-0123456789';
const ET10 = Date.UTC(2026, 11, 13, 15, 30); // 2026-12-13 10:30 ET (EST)
const ET03 = Date.UTC(2026, 11, 13, 8, 0);   // 2026-12-13 03:00 ET

function fakeStore(leads = []) {
  const enrollments = new Map(), sends = new Map(), optouts = new Map(), clicks = new Map(), opens = new Map(), liveReminders = new Map();
  return {
    enrollments, sends, optouts, clicks, opens, liveReminders, downloaded: [],
    listOpens: async () => [...opens.values()],
    recordOpen: async row => {
      const k = `${row.email}|${row.step}`, prev = opens.get(k);
      opens.set(k, {...row, opens:(prev?.opens || 0) + 1,
        first_opened_at: prev?.first_opened_at || row.first_opened_at});
    },
    listClicks: async () => [...clicks.values()],
    recordClick: async row => {
      const k = `${row.email}|${row.kind}|${row.step}|${row.book}`, prev = clicks.get(k);
      clicks.set(k, {...row, clicks:(prev?.clicks || 0) + 1,
        first_clicked_at: prev?.first_clicked_at || row.first_clicked_at});
    },
    markDownloaded: async (email, book, at) => { fakeStore._dl?.push([email, book, at]); },
    listConsentedLeads: async () => leads.filter(l => l.marketing_consent),
    listEnrollments: async () => [...enrollments.values()],
    enroll: async row => {
      if (enrollments.has(row.email)) return false;
      enrollments.set(row.email, row); return true;
    },
    listOptouts: async () => [...optouts.values()],
    addOptout: async (email, source) => { optouts.set(email, {email, source}); },
    listSends: async () => [...sends.values()],
    claimSend: async (row, {reclaim} = {}) => {
      const k = `${row.email}|${row.step}`, prev = sends.get(k);
      if (prev && !(reclaim && prev.status === 'failed')) return false;
      sends.set(k, {...row, status:'sending', attempts:(prev?.attempts || 0) + 1,
        sent_at:null, error:null});
      return true;
    },
    finishSend: async (email, step, patch) => {
      const k = `${email}|${step}`;
      sends.set(k, {...sends.get(k), ...patch});
    },
    listLiveReminders: async () => [...liveReminders.values()],
    claimLiveReminder: async (row, {reclaim} = {}) => {
      const k = `${row.email}|${row.cycle_date}`, prev = liveReminders.get(k);
      if (prev && !(reclaim && prev.status === 'failed')) return false;
      liveReminders.set(k, {...row, status:'sending', sent_at:null, error:null});
      return true;
    },
    finishLiveReminder: async (email, cycleDate, patch) => {
      const k = `${email}|${cycleDate}`;
      liveReminders.set(k, {...liveReminders.get(k), ...patch});
    },
  };
}
const lead = (email, over = {}) => ({name:'Ana Pérez', email,
  marketing_consent:true, created_at:'2026-12-10T00:00:00Z', ...over});
function setup({leads = [], t = ET10, sendEmail, liveCheck = async () => true,
    couponAutoFire = false, guideAutoFire = false} = {}) {
  const store = fakeStore(leads), sent = [];
  let clock = t;
  const seq = createSequence({store, secret:SECRET, now:() => clock, liveCheck,
    couponAutoFire, guideAutoFire,
    sendEmail: sendEmail === undefined
      ? async mail => { sent.push(mail); } : sendEmail});
  return {seq, store, sent, setTime: ms => { clock = ms; }};
}

test('elegibilidad: solo consentimiento, dedupe por correo, bajas fuera', async () => {
  const {seq, store} = setup({leads:[
    lead('ana@gmail.com'), lead('ANA@gmail.com'),               // duplicado
    lead('luis@gmail.com', {marketing_consent:false}),          // sin consentimiento
    lead('maria@gmail.com')]});
  await store.addOptout('maria@gmail.com', 'enlace_correo');    // dada de baja
  const r = await seq.tick();
  assert.equal(r.elegibles, 1);
  assert.equal(store.enrollments.size, 1);
  assert.ok(store.enrollments.has('ana@gmail.com'));
});

test('cadencia ET: paso 1 en ventana 10-11, luego cada 2 días', async () => {
  assert.equal(isSendWindow(ET10), true);
  assert.equal(isSendWindow(ET03), false);
  // Enrolado 03:00 ET → primera ventana ese día 10:00 ET = 15:00 UTC.
  assert.equal(firstWindowStart(ET03), Date.UTC(2026, 11, 13, 15, 0));
  // Enrolado 12:00 ET → primera ventana al día siguiente 10:00 ET.
  assert.equal(firstWindowStart(Date.UTC(2026, 11, 13, 17, 0)), Date.UTC(2026, 11, 14, 15, 0));
  // Cadencia final: 7 correos cada 3-4 días alternando (0,3,7,10,14,17,21).
  assert.deepEqual(SEQUENCE_STEPS.map(x => x.offsetDays), [0, 3, 7, 10, 14, 17, 21]);
  assert.equal(stepDueMs(ET03, 2) - stepDueMs(ET03, 1), 3 * 24 * 3600 * 1000);
  assert.equal(stepDueMs(ET03, 7) - stepDueMs(ET03, 1), 21 * 24 * 3600 * 1000);

  const {seq, sent, setTime} = setup({leads:[lead('ana@gmail.com')], t:ET03});
  let r = await seq.tick();                       // 03:00 ET: enrola, no envía
  assert.equal(r.enviados, 0); assert.equal(r.reason, 'fuera_de_ventana');
  setTime(ET10); r = await seq.tick();            // 10:30 ET: paso 1
  assert.equal(r.enviados, 1);
  assert.match(sent[0].subject, /te grabé la escena del restaurante/);
  setTime(ET10 + 2 * 24 * 3600 * 1000); r = await seq.tick();  // +2 días: aún no
  assert.equal(r.enviados, 0);
  setTime(ET10 + 3 * 24 * 3600 * 1000); r = await seq.tick(); // +3 días: paso 2
  assert.equal(r.enviados, 1);
  assert.match(sent[1].subject, /el jefe te habla rápido/);
});

test('idempotencia: reintentar el tick nunca duplica el envío', async () => {
  const {seq, sent, store} = setup({leads:[lead('ana@gmail.com')]});
  await seq.tick(); await seq.tick(); await seq.tick();
  assert.equal(sent.length, 1);
  assert.equal(store.sends.size, 1);
  assert.equal([...store.sends.values()][0].status, 'sent');
});

test('fallo de envío: queda registrado y reintenta sin duplicar al lograrlo', async () => {
  let tries = 0; const sent = [];
  const {seq, store} = setup({leads:[lead('ana@gmail.com')],
    sendEmail: async mail => { if (++tries === 1) throw new Error('Apps Script HTTP 500'); sent.push(mail); }});
  let r = await seq.tick();
  assert.equal(r.fallidos, 1);
  assert.equal([...store.sends.values()][0].status, 'failed');
  r = await seq.tick();
  assert.equal(r.enviados, 1); assert.equal(sent.length, 1);
  assert.equal([...store.sends.values()][0].attempts, 2);
});

test('sin tablas (migración sin aplicar): degrada honesto, no envía a ciegas', async () => {
  const store = fakeStore([lead('ana@gmail.com')]);
  store.listEnrollments = async () => { throw new Error('library_sequence_enrollments 404'); };
  const sent = [];
  const seq = createSequence({store, secret:SECRET, now:() => ET10,
    sendEmail: async m => sent.push(m)});
  const r = await seq.tick();
  assert.equal(r.ok, false); assert.equal(r.error, 'secuencia_no_disponible');
  assert.equal(sent.length, 0);
});

test('baja firmada: token válido da de baja y deja de enviar; falso no', async () => {
  const {seq, store, sent} = setup({leads:[lead('ana@gmail.com')]});
  const token = signUnsubscribeToken('ana@gmail.com', SECRET);
  assert.equal(verifyUnsubscribeToken(token, SECRET), 'ana@gmail.com');
  assert.equal(verifyUnsubscribeToken(token + 'x', SECRET), null);
  assert.equal((await seq.unsubscribe('basura')).ok, false);
  assert.equal((await seq.unsubscribe(token)).ok, true);
  const r = await seq.tick();
  assert.equal(r.enviados, 0); assert.equal(sent.length, 0);
  assert.equal(store.optouts.size, 1);
});

test('lead nuevo: entra solo con consentimiento; sin él, no', async () => {
  const {seq, store} = setup({leads:[]});
  assert.equal((await seq.enrollLead({email:'a@b.com', name:'A', marketing_consent:true})).enrolled, true);
  assert.equal((await seq.enrollLead({email:'c@d.com', name:'C', marketing_consent:false})).enrolled, false);
  assert.equal((await seq.enrollLead({email:'a@b.com', name:'A', marketing_consent:true})).reason, 'ya_estaba');
  assert.equal(store.enrollments.size, 1);
});

test('correo: tono personal, asunto en minúscula, enlace pelado y baja', () => {
  for (const s of SEQUENCE_STEPS) {
    const m = buildSequenceEmail({name:'Ana Pérez', step:s.step,
      unsubscribeUrl:'https://ejemplo/baja/TOKEN'});
    assert.ok(m.subject.length > 10);
    assert.doesNotMatch(m.subject, /[\u{1F300}-\u{1FAFF}]/u);
    assert.match(m.html, new RegExp(s.url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.doesNotMatch(m.html, /VER EL VIDEO|último día|descuento/i);
    assert.match(m.text, /P\.D\./);
    assert.equal(m.subject, m.subject.toLowerCase());
    assert.match(m.text, /date de baja|Baja:/);
    assert.match(m.text, /pediste un libro en KeloBiblioteca/);
  }
});

test('payload Apps Script tipo secuencia exacto', async () => {
  let body = null;
  const send = createSequenceAppsScriptSender({APPS_SCRIPT_TOKEN:'tok'},
    async (url, opts) => { body = JSON.parse(opts.body);
      return {ok:true, text:async () => '{"ok":true}'}; });
  await send({to:'ana@gmail.com', name:'Ana', subject:'Asunto', html:'<p>h</p>', text:'t'});
  assert.deepEqual(Object.keys(body).sort(),
    ['asunto', 'correo', 'cuerpoHtml', 'cuerpoTexto', 'nombre', 'tipo', 'token']);
  assert.equal(body.tipo, 'secuencia');
  assert.equal(createSequenceAppsScriptSender({}), null); // sin token: no finge
});

test('rutas admin: status/test exigen auth; test solo al correo indicado', async () => {
  const routes = new Map();
  const app = {get:(p, h) => routes.set('GET ' + p, h),
               post:(p, h) => routes.set('POST ' + p, h)};
  const store = fakeStore([lead('ana@gmail.com')]), sent = [];
  mountSequence(app, {store, secret:SECRET, now:() => ET10, scheduler:false,
    sendEmail: async m => sent.push(m),
    authorizeAdmin: async q => q.get('authorization') === 'Bearer admin'});
  const call = async (method, path, {body = {}, headers = {}, params = {}} = {}) => {
    const res = {statusCode:200, body:null,
      set() { return this; }, status(c) { this.statusCode = c; return this; },
      json(b) { this.body = b; return this; }, type() { return this; },
      send(b) { this.body = b; return this; }};
    await routes.get(`${method} ${path}`)(
      {body, params, get:h => headers[h.toLowerCase()]}, res);
    return res;
  };
  assert.equal((await call('GET', '/library-api/sequence/status')).statusCode, 401);
  const ok = await call('GET', '/library-api/sequence/status',
    {headers:{authorization:'Bearer admin'}});
  assert.equal(ok.body.elegibles, 1);
  assert.ok(ok.body.proximoEnvio);
  const t = await call('POST', '/library-api/sequence/test',
    {headers:{authorization:'Bearer admin'}, body:{email:'fundador@gmail.com', step:3}});
  assert.equal(t.body.ok, true);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'fundador@gmail.com');       // nunca a leads en prueba
  assert.match(sent[0].subject, /^\[Prueba\] la escena del apartamento/);
  const baja = await call('GET', '/library-api/sequence/unsubscribe/:token',
    {params:{token:signUnsubscribeToken('ana@gmail.com', SECRET)}});
  assert.equal(baja.statusCode, 200);
  assert.match(baja.body, /ya estás fuera/);
});

test('video directo a YouTube en el correo; ruta vieja sigue redirigiendo', async () => {
  const {seq, store, sent} = setup({leads:[lead('ana@gmail.com'), lead('luis@gmail.com')]});
  await seq.tick(); // paso 1 a 2 personas
  // Orden del fundador 2026-12-13: enlace directo, sin pasar por Render.
  for (const m of sent) {
    assert.match(m.html, /href="https:\/\/youtu\.be\/TQBBN3VYcZI"/);
    assert.match(m.text, /https:\/\/youtu\.be\/TQBBN3VYcZI/);
    assert.doesNotMatch(m.html, /track\/video/);
    assert.doesNotMatch(m.text, /track\/video|onrender\.com\/library-api\/track/);
  }
  const tok = signTrackToken({kind:'video', email:'ana@gmail.com', step:1}, SECRET);
  assert.equal(await seq.recordTrack(tok), 'https://youtu.be/TQBBN3VYcZI');
  await seq.recordTrack(tok); await seq.recordTrack(tok); // duplicados
  const st = await seq.snapshot();
  assert.equal(st.videoClics.unicos, 1);
  assert.equal(st.videoClics.entregados, 2);
  assert.equal(st.videoClics.porcentaje, 50);
  assert.equal(st.videoClics.porPaso[1].porcentaje, 50);
  assert.equal([...store.clicks.values()][0].clicks, 3); // total sí cuenta
});

test('rastreador descarga: redirige al PDF fijo y cuenta única por persona', async () => {
  const {seq, store} = setup({leads:[lead('ana@gmail.com')]});
  const tok = signTrackToken({kind:'descarga', email:'ana@gmail.com', book:'el-codigo-del-ingles'}, SECRET);
  const dest = await seq.recordTrack(tok);
  assert.match(dest, /raw\.githubusercontent\.com.*libro-01.*telefono\.pdf$/);
  await seq.recordTrack(tok);
  const st = await seq.snapshot();
  assert.equal(st.descargas.unicas, 1);
  assert.equal(st.descargas.total, 2);
});

test('firma inválida: no registra ni redirige (sin open-redirect)', async () => {
  const {seq, store} = setup({leads:[lead('ana@gmail.com')]});
  const bueno = signTrackToken({kind:'video', email:'ana@gmail.com', step:1}, SECRET);
  assert.equal(verifyTrackToken(bueno + 'x', SECRET), null);
  assert.equal(await seq.recordTrack(bueno + 'x'), null);
  // Token firmado pero destino inventado: paso/libro fuera de lista = inválido.
  assert.equal(verifyTrackToken(signTrackToken({kind:'video', email:'ana@gmail.com', step:99}, SECRET), SECRET), null);
  assert.equal(verifyTrackToken(signTrackToken({kind:'descarga', email:'ana@gmail.com', book:'https://evil.example/x'}, SECRET), SECRET), null);
  assert.equal(store.clicks.size, 0);
});

test('aperturas: píxel en HTML, no en texto; firma válida registra, inválida no', async () => {
  const {seq, store, sent} = setup({leads:[lead('ana@gmail.com'), lead('luis@gmail.com')]});
  await seq.tick(); // paso 1 con píxel a 2 personas
  assert.equal(sent.length, 2);
  for (const m of sent) {
    assert.match(m.html, /<img src="https:\/\/ypsxzgblhgoadofzqdzc\.supabase\.co\/functions\/v1\/kelo-library\?action=open&amp;t=[^"]+" width="1" height="1"/);
    assert.doesNotMatch(m.text, /action=open/);
    assert.doesNotMatch(m.html + m.text, /onrender\.com/);
  }
  const tok = sent[0].html.match(/action=open&amp;t=([^"]+)/)[1];
  assert.equal(await seq.recordOpen(tok), true);
  assert.equal(await seq.recordOpen(tok), true); // duplicada: total sube, único no
  assert.equal(await seq.recordOpen(tok + 'x'), false);
  assert.equal(await seq.recordOpen('basura'), false);
  const st = await seq.snapshot();
  assert.equal(st.aperturas.unicos, 1);
  assert.equal(st.aperturas.total, 2);
  assert.equal(st.aperturas.entregados, 2);
  assert.equal(st.aperturas.porcentaje, 50);
  assert.equal(st.aperturas.porPaso[1].porcentaje, 50);
  assert.equal(store.opens.size, 1);
});

test('aperturas: envíos sin píxel no cuentan en el % (paso 1 histórico)', async () => {
  const {seq, store} = setup({leads:[lead('ana@gmail.com')]});
  store.sends.set('ana@gmail.com|1', {email:'ana@gmail.com', step:1, status:'sent',
    attempts:1, sent_at:new Date(ET10).toISOString()}); // sin pixel
  const st = await seq.snapshot();
  assert.equal(st.aperturas.entregados, 0);
  assert.equal(st.aperturas.porcentaje, null);
});

test('kick: en vivo con espectadores, sin directo con seguidores, fallo honesto', async () => {
  assert.deepEqual(parseKickChannel({followers_count:12, livestream:{viewer_count:34, session_title:'Inglés en vivo'}}),
    {enVivo:true, espectadores:34, seguidores:12, titulo:'Inglés en vivo'});
  assert.deepEqual(parseKickChannel({followers_count:12, livestream:null}),
    {enVivo:false, espectadores:null, seguidores:12, titulo:null});
  assert.equal(parseKickChannel(null), null);
  let calls = 0;
  const ok = createKickStatus({now:() => ET10, fetchImpl:async () => {
    calls++; return {ok:true, json:async () => ({followers_count:5, livestream:{viewer_count:2}})}; }});
  assert.equal((await ok()).espectadores, 2);
  assert.equal((await ok()).espectadores, 2); // caché: no repite llamada
  assert.equal(calls, 1);
  const roto = createKickStatus({now:() => ET10,
    fetchImpl:async () => ({ok:false, status:403, json:async () => ({})})});
  assert.equal(await roto(), null); // bloqueado: sin dato, nunca inventado
});

test('sin Render: baja y descarga nuevas son páginas estáticas instantáneas', () => {
  const {seq} = setup({leads:[lead('ana@gmail.com')]});
  assert.match(seq.unsubscribeUrl('ana@gmail.com'),
    /^https:\/\/kelffren\.github\.io\/KeloSoftware\/kelobiblioteca\/baja\.html\?t=/);
  assert.match(seq.downloadTrackUrl({email:'ana@gmail.com', book:'el-codigo-del-ingles'}),
    /^https:\/\/kelffren\.github\.io\/KeloSoftware\/kelobiblioteca\/descargar\.html\?t=/);
  assert.match(seq.openPixelUrl('ana@gmail.com', 1),
    /^https:\/\/ypsxzgblhgoadofzqdzc\.supabase\.co\/functions\/v1\/kelo-library\?action=open&t=/);
});

test('secreto de tabla: firma nueva con tabla, token viejo de entorno sigue válido', async () => {
  const {resolveLibrarySecret, fetchTableSecret} = await import('../src/library/secret.mjs');
  const TABLA = 'secreto-tabla-simulado-0123456789';
  const r = await resolveLibrarySecret({envSecret:SECRET, fetchSecret:async () => TABLA});
  assert.equal(r.secret, TABLA); assert.equal(r.source, 'tabla');
  assert.equal(r.legacySecret, SECRET);
  const sinTabla = await resolveLibrarySecret({envSecret:SECRET, fetchSecret:async () => null});
  assert.equal(sinTabla.secret, SECRET); assert.equal(sinTabla.legacySecret, null);
  const fetchOk = async () => ({ok:true, json:async () => [{secret:TABLA}]});
  assert.equal(await fetchTableSecret({url:'https://x.supabase.co', key:'k', fetchImpl:fetchOk}), TABLA);
  assert.equal(await fetchTableSecret({url:'https://x.supabase.co', key:'k',
    fetchImpl:async () => ({ok:false, json:async () => []})}), null);
  // Motor con secreto de tabla: píxel nuevo verifica con tabla; baja vieja
  // firmada con el secreto de entorno (ADMIN_KEY) sigue aceptándose.
  const {seq, store} = setup({leads:[lead('ana@gmail.com')]});
  const seqTabla = createSequence({store, sendEmail:async () => ({}),
    secret:TABLA, legacySecret:SECRET, now:() => ET10});
  const pixel = seqTabla.openPixelUrl('ana@gmail.com', 2).split('t=')[1];
  assert.equal(verifyTrackToken(pixel, TABLA).kind, 'apertura');
  assert.equal(await seqTabla.recordOpen(pixel), true);
  const bajaVieja = signUnsubscribeToken('ana@gmail.com', SECRET);
  assert.equal((await seqTabla.unsubscribe(bajaVieja)).ok, true);
  assert.ok(seq); // setup base intacto
});

test('correo de secuencia: link de SU libro tras la P.D., video primero', () => {
  const bookUrl = 'https://kelffren.github.io/KeloSoftware/kelobiblioteca/descargar.html?t=TOK';
  for (const s of SEQUENCE_STEPS) {
    const m = buildSequenceEmail({name:'Ana Pérez', step:s.step,
      unsubscribeUrl:'https://ejemplo/baja/TOKEN', bookUrl});
    assert.ok(m.html.includes(`href="${bookUrl}"`), 'html lleva el link rastreado');
    assert.match(m.html, /Y tu libro, por si aún no lo descargaste/);
    assert.ok(m.html.indexOf(s.url) < m.html.indexOf('Y tu libro'),
      'el video sigue primero, el libro no le roba el clic');
    assert.ok(m.html.indexOf('P.D.') < m.html.indexOf('Y tu libro'), 'tras la P.D.');
    assert.ok(m.text.includes(`Y tu libro, por si aún no lo descargaste: ${bookUrl}`));
  }
  const sin = buildSequenceEmail({name:'Ana', step:1, unsubscribeUrl:'https://ejemplo/b'});
  assert.doesNotMatch(sin.html + sin.text, /Y tu libro/); // sin bookUrl no se inventa
});

test('tick y prueba admin: el link es del libro del lead (fallback el-codigo)', async () => {
  const {seq, sent} = setup({leads:[
    lead('ana@gmail.com', {book:'el-mapa-completo'}),
    lead('luis@gmail.com')]}); // sin book: fallback
  await seq.tick();
  assert.equal(sent.length, 2);
  const tokOf = m => m.html.match(/descargar\.html\?t=([A-Za-z0-9._-]+)/)[1];
  const ana = sent.find(m => m.to === 'ana@gmail.com');
  const luis = sent.find(m => m.to === 'luis@gmail.com');
  assert.equal(verifyTrackToken(tokOf(ana), SECRET).book, 'el-mapa-completo');
  assert.equal(verifyTrackToken(tokOf(luis), SECRET).book, 'el-codigo-del-ingles');
  assert.match(ana.text, /descargar\.html\?t=/);
  await seq.testSend('admin@kelo.com', 1, 'Kelffren', 'el-secreto-del-ingles-rapido');
  const prueba = sent.at(-1);
  assert.match(prueba.subject, /^\[Prueba\]/);
  assert.equal(verifyTrackToken(tokOf(prueba), SECRET).book, 'el-secreto-del-ingles-rapido');
});

/* ---- Recordatorio clase en vivo (orden fundador 2026-12-16) ---- */
const ET1930_D16 = Date.UTC(2026, 11, 17, 0, 30); // 2026-12-16 19:30 ET
const ET1930_D17 = Date.UTC(2026, 11, 18, 0, 30); // 2026-12-17 19:30 ET
const ET1930_D18 = Date.UTC(2026, 11, 19, 0, 30); // 2026-12-18 19:30 ET
const ET1930_D19 = Date.UTC(2026, 11, 20, 0, 30); // 2026-12-19 19:30 ET

test('clase en vivo: ciclo cada 3 días desde 2026-12-16 y ventana 7:30 PM ET', () => {
  assert.deepEqual(liveReminderCycle(ET1930_D16),
    {idx:0, offset:0, cycleDate:'2026-12-16', variant:1, nextCycleDate:'2026-12-19'});
  assert.equal(liveReminderCycle(ET1930_D17).offset, 1);
  assert.equal(liveReminderCycle(ET1930_D18).offset, 2);
  assert.equal(liveReminderCycle(ET1930_D19).variant, 2);
  assert.equal(liveReminderCycle(Date.UTC(2026, 11, 15, 0, 30)), null);
  assert.equal(isLiveReminderWindow(ET1930_D16), true);
  assert.equal(isLiveReminderWindow(Date.UTC(2026, 11, 17, 0, 29)), false); // 19:29 ET
  assert.equal(isLiveReminderWindow(Date.UTC(2026, 11, 17, 1, 29)), true);  // 20:29 ET
  assert.equal(isLiveReminderWindow(Date.UTC(2026, 11, 17, 1, 30)), false); // 20:30 ET
});

test('clase en vivo: envía solo con consentimiento, un solo enlace trackeado', async () => {
  const {seq, store, sent} = setup({t:ET1930_D16, leads:[
    lead('ana@gmail.com'), lead('luis@gmail.com', {marketing_consent:false}),
    lead('maria@gmail.com')]});
  await store.addOptout('maria@gmail.com', 'enlace_correo');
  const r = await seq.liveReminderTick();
  assert.equal(r.enviados, 1); assert.equal(r.ciclo, '2026-12-16'); assert.equal(r.variante, 1);
  assert.equal(sent.length, 1); assert.equal(sent[0].to, 'ana@gmail.com');
  assert.ok(sent[0].text.includes(LIVE_REMINDER_LINK));
  assert.ok(sent[0].text.includes('clase en vivo hoy'));
  assert.ok(sent[0].text.includes('8:00 PM'));
  assert.ok(!sent[0].text.includes('kick.com'));
  // Idempotencia: reintentar el tick nunca duplica.
  const r2 = await seq.liveReminderTick();
  assert.equal(r2.enviados, 0); assert.equal(sent.length, 1);
});

test('clase en vivo: anti-colisión corre al día siguiente, nunca dos el mismo día', async () => {
  const {seq, store, sent, setTime} = setup({t:ET1930_D16,
    leads:[lead('ana@gmail.com'), lead('luis@gmail.com')]});
  // Ana recibió video de la secuencia hoy 10:00 ET; Luis no.
  store.sends.set('ana@gmail.com|1', {email:'ana@gmail.com', step:1, status:'sent',
    attempts:1, sent_at:'2026-12-16T15:00:00Z'});
  let r = await seq.liveReminderTick();
  assert.equal(r.enviados, 1);
  assert.deepEqual(sent.map(m => m.to), ['luis@gmail.com']);
  setTime(ET1930_D17); // día siguiente: solo Ana (corrida), Luis no repite
  r = await seq.liveReminderTick();
  assert.equal(r.enviados, 1);
  assert.deepEqual(sent.map(m => m.to), ['luis@gmail.com', 'ana@gmail.com']);
  setTime(ET1930_D18); // descanso: nadie
  r = await seq.liveReminderTick();
  assert.equal(r.enviados, 0); assert.equal(r.reason, 'dia_de_descanso');
  setTime(ET1930_D19); // ciclo 2, variante 2: ambos otra vez
  r = await seq.liveReminderTick();
  assert.equal(r.enviados, 2); assert.equal(r.variante, 2);
  assert.ok(sent.at(-1).subject.includes('jefe'));
});

test('clase en vivo: sin directo en vivo no se envía y queda el motivo', async () => {
  const {seq, sent} = setup({t:ET1930_D16, leads:[lead('ana@gmail.com')],
    liveCheck:async () => false});
  const r = await seq.liveReminderTick();
  assert.equal(r.enviados, 0); assert.equal(r.reason, 'directo_no_en_vivo');
  assert.equal(sent.length, 0);
  const st = await seq.liveReminderStatus();
  assert.equal(st.ultimoSalto.motivo, 'directo_no_en_vivo');
  assert.equal(st.elegibles, 1);
  assert.equal(st.proximoEnvio, '2026-12-20T00:30:00.000Z'); // 19 dic 19:30 ET
});

test('clase en vivo: puerta YouTube detecta isLive y falla cerrado', async () => {
  const live = createYoutubeLiveCheck({fetchImpl:async () =>
    ({ok:true, text:async () => '{"isLive":true}'})});
  assert.equal(await live(), true);
  const off = createYoutubeLiveCheck({fetchImpl:async () =>
    ({ok:true, text:async () => '<html>canal</html>'})});
  assert.equal(await off(), false);
  const boom = createYoutubeLiveCheck({fetchImpl:async () => { throw new Error('red'); }});
  assert.equal(await boom(), false);
});

test('clase en vivo: sin tabla aplicada degrada honesto, no envía a ciegas', async () => {
  const {seq, store, sent} = setup({t:ET1930_D16, leads:[lead('ana@gmail.com')]});
  store.listLiveReminders = async () => { throw new Error('library_live_reminder_sends 404'); };
  const r = await seq.liveReminderTick();
  assert.equal(r.enviados, 0); assert.equal(r.reason, 'tabla_no_aplicada');
  assert.equal(sent.length, 0);
  const st = await seq.liveReminderStatus();
  assert.equal(st.tablaAplicada, false);
});

test('clase en vivo: 6 variantes rotando escena, tono persona-real, baja', () => {
  assert.equal(LIVE_REMINDER_VARIANTS.length, 6);
  const subjects = new Set();
  for (const v of LIVE_REMINDER_VARIANTS) {
    const mail = buildLiveReminderEmail({name:'Ana Pérez', variant:v.variant,
      unsubscribeUrl:'https://ejemplo.test/baja?t=x'});
    subjects.add(mail.subject);
    assert.equal(mail.subject, mail.subject.toLowerCase());
    assert.ok(mail.text.includes('Este es tu recordatorio para que entres a tu clase en vivo hoy.'));
    assert.ok(mail.text.includes(LIVE_REMINDER_LINK));
    assert.ok(mail.text.includes('P.D.'));
    assert.ok(mail.text.includes('date de baja') || mail.text.includes('Baja:'));
    assert.ok(!/🔥|⏰|gratis|último día/i.test(mail.subject + mail.text));
  }
  assert.equal(subjects.size, 6);
});

test('clase en vivo: prueba admin solo al correo indicado, variante 1', async () => {
  const {seq, sent} = setup({t:ET1930_D16, leads:[lead('ana@gmail.com')]});
  const r = await seq.testLiveReminderSend('fundador@gmail.com', 1);
  assert.equal(r.ok, true); assert.equal(r.variant, 1);
  assert.equal(sent.length, 1); assert.equal(sent[0].to, 'fundador@gmail.com');
  assert.ok(sent[0].subject.startsWith('[Prueba] '));
});

test('cupón: correo con cupón, enlace único de suscripción y baja', () => {
  const mail = buildCouponEmail({name:'Ana Pérez', unsubscribeUrl:'https://x/baja?t=1'});
  assert.equal(mail.subject, 'Tu cupón para mi curso de inglés GRATIS está en este correo');
  assert.equal(mail.code, 'SUSCRITOKELO');
  assert.ok(mail.text.includes(COUPON_CAMPAIGN.link));
  assert.ok(mail.text.includes('SUSCRITOKELO'));
  assert.ok(mail.text.includes('Suscribirse'));
  assert.ok(mail.text.includes('Inglés para Ganar Más'));
  assert.ok(mail.html.includes('date de baja aquí'));
});

test('cupón: envío único solo a elegibles, idempotente y anti-colisión', async () => {
  const {seq, store, sent} = setup({leads:[
    lead('ana@gmail.com'), lead('luis@gmail.com', {marketing_consent:false}),
    lead('maria@gmail.com'), lead('pedro@gmail.com')]});
  await store.addOptout('maria@gmail.com', 'enlace_correo'); // baja fuera
  // Pedro ya recibió un correo de la secuencia hoy (ET10 = 2026-12-13): corrido.
  store.sends.set('pedro@gmail.com|1', {email:'pedro@gmail.com', step:1, status:'sent',
    attempts:1, sent_at:new Date(ET10).toISOString()});
  let r = await seq.sendCouponCampaign();
  assert.equal(r.ok, true); assert.equal(r.elegibles, 2);
  assert.equal(r.enviados, 1); assert.equal(r.corridosAnticolision, 1);
  assert.deepEqual(sent.map(m => m.to), ['ana@gmail.com']);
  const st = await seq.couponStatus();
  assert.equal(st.enviados, 1); assert.equal(st.elegibles, 2);
  // Segunda vez: nunca duplica.
  r = await seq.sendCouponCampaign();
  assert.equal(r.enviados, 0); assert.equal(r.yaEnviados, 1);
  assert.equal(sent.length, 1);
});

test('cupón: prueba solo al correo indicado, sin registrar envío', async () => {
  const {seq, store, sent} = setup({leads:[lead('ana@gmail.com')]});
  const r = await seq.testCouponSend('kelffrencc@gmail.com');
  assert.equal(r.ok, true);
  assert.equal(sent.length, 1); assert.equal(sent[0].to, 'kelffrencc@gmail.com');
  assert.ok(sent[0].subject.startsWith('[Prueba] '));
  assert.equal(store.sends.size, 0);
});

test('cupón auto: dispara una sola vez — prueba al fundador y ronda — y no repite', async () => {
  const {seq, store, sent} = setup({couponAutoFire:true,
    leads:[lead('ana@gmail.com'), lead('maria@gmail.com')]});
  const r = await seq.couponAutoTick();
  assert.equal(r.disparado, true); assert.equal(r.prueba, 'ok');
  assert.equal(r.enviados, 2);
  // Orden: primero la prueba al fundador (sin registrar), luego la ronda.
  assert.equal(sent[0].to, 'kelffrencc@gmail.com');
  assert.ok(sent[0].subject.startsWith('[Prueba] '));
  assert.deepEqual(sent.slice(1).map(m => m.to).sort(),
    ['ana@gmail.com', 'maria@gmail.com']);
  assert.ok(sent[1].text.includes('SUSCRITOKELO'));
  assert.equal([...store.sends.values()].filter(x => x.step === 8 && x.status === 'sent').length, 2);
  assert.equal(store.sends.has('kelffrencc@gmail.com|8'), false); // la prueba no se registra
  // Segunda vez: la guarda durable (step=8 existe) lo apaga para siempre.
  const r2 = await seq.couponAutoTick();
  assert.equal(r2.disparado, false); assert.equal(r2.reason, 'campana_ya_enviada');
  assert.equal(sent.length, 3);
  // Y el tick lo reporta sin re-disparar; el video de hoy se corre por
  // anti-colisión inversa (cupón y video nunca el mismo día).
  const rt = await seq.tick();
  assert.equal(rt.cuponAuto.disparado, false);
  assert.equal(rt.enviados, 0);
  assert.equal(sent.length, 3);
});

test('cupón auto: si ya existe step=8 no hace nada, ni la prueba', async () => {
  const {seq, store, sent} = setup({couponAutoFire:true, leads:[lead('ana@gmail.com')]});
  store.sends.set('ana@gmail.com|8', {email:'ana@gmail.com', step:8, status:'sent',
    attempts:1, sent_at:new Date(ET10).toISOString()});
  const r = await seq.couponAutoTick();
  assert.equal(r.disparado, false); assert.equal(r.reason, 'campana_ya_enviada');
  assert.equal(sent.length, 0);
});

test('cupón auto: prueba fallida bloquea la ronda y no marca step=8', async () => {
  const pushed = [];
  const {seq, store} = setup({couponAutoFire:true, leads:[lead('ana@gmail.com')],
    sendEmail: async mail => {
      if (mail.to === 'kelffrencc@gmail.com') throw new Error('Apps Script HTTP 500');
      pushed.push(mail);
    }});
  const r = await seq.couponAutoTick();
  assert.equal(r.disparado, false); assert.equal(r.reason, 'prueba_fallida');
  assert.equal(pushed.length, 0);            // la ronda nunca salió
  assert.equal(store.sends.size, 0);         // ningún step=8 marcado
  const r2 = await seq.couponAutoTick();     // el proceso no reintenta la prueba
  assert.equal(r2.disparado, false); assert.equal(r2.reason, 'prueba_fallida_previa');
  assert.equal(pushed.length, 0);
});

test('cupón auto: apagado por defecto, el tick de videos no lo dispara', async () => {
  const {seq, store, sent} = setup({leads:[lead('ana@gmail.com')]});
  const r = await seq.tick();
  assert.equal(r.cuponAuto.disparado, false);
  assert.equal(r.cuponAuto.reason, 'desactivado');
  assert.equal(sent.length, 1); // solo el video del paso 1
  assert.equal([...store.sends.values()].some(x => x.step === 8), false);
});

test('guía: correo con enlace a la guía, al reel y baja', () => {
  const mail = buildGuideEmail({name:'Ana Pérez', unsubscribeUrl:'https://x/baja?t=1'});
  assert.equal(mail.subject, 'Ya está tu guía de phrasal verbs: no se traducen palabra por palabra');
  assert.ok(mail.text.includes(GUIDE_CAMPAIGN.link));
  assert.ok(mail.text.includes(GUIDE_CAMPAIGN.reel));
  assert.ok(mail.text.includes('give up'));
  assert.ok(mail.html.includes('date de baja aquí'));
});

test('guía: envío único a elegibles, salta los ya enviados por Gmail, idempotente', async () => {
  const {seq, store, sent} = setup({leads:[
    lead('ana@gmail.com'), lead('luis@gmail.com', {marketing_consent:false}),
    lead('adrian820315@gmail.com'), // ya la recibió por la ruta Gmail abortada
    lead('maria@gmail.com')]});
  await store.addOptout('maria@gmail.com', 'enlace_correo'); // baja fuera
  let r = await seq.sendGuideCampaign();
  assert.equal(r.ok, true); assert.equal(r.elegibles, 2);
  assert.equal(r.enviados, 1); assert.equal(r.yaPorGmail, 1);
  assert.deepEqual(sent.map(m => m.to), ['ana@gmail.com']);
  const st = await seq.guideStatus();
  assert.equal(st.enviados, 1); assert.equal(st.elegibles, 2);
  assert.equal(st.yaPorGmail, 1); assert.equal(st.pendientes, 0);
  // Segunda vez: nunca duplica.
  r = await seq.sendGuideCampaign();
  assert.equal(r.enviados, 0); assert.equal(r.yaEnviados, 1);
  assert.equal(sent.length, 1);
});

test('guía: prueba solo al correo indicado, sin registrar envío', async () => {
  const {seq, store, sent} = setup({leads:[lead('ana@gmail.com')]});
  const r = await seq.testGuideSend('kelffrencc@gmail.com');
  assert.equal(r.ok, true);
  assert.equal(sent.length, 1); assert.equal(sent[0].to, 'kelffrencc@gmail.com');
  assert.ok(sent[0].subject.startsWith('[Prueba] '));
  assert.equal(store.sends.size, 0);
});

test('guía auto: dispara una sola vez — prueba al fundador y ronda — y no repite', async () => {
  const {seq, store, sent} = setup({guideAutoFire:true,
    leads:[lead('ana@gmail.com'), lead('maria@gmail.com')]});
  const r = await seq.guideAutoTick();
  assert.equal(r.disparado, true); assert.equal(r.prueba, 'ok');
  assert.equal(r.enviados, 2);
  assert.equal(sent[0].to, 'kelffrencc@gmail.com');
  assert.ok(sent[0].subject.startsWith('[Prueba] '));
  assert.deepEqual(sent.slice(1).map(m => m.to).sort(),
    ['ana@gmail.com', 'maria@gmail.com']);
  assert.ok(sent[1].text.includes(GUIDE_CAMPAIGN.link));
  assert.equal([...store.sends.values()].filter(x => x.step === 9 && x.status === 'sent').length, 2);
  assert.equal(store.sends.has('kelffrencc@gmail.com|9'), false); // la prueba no se registra
  const r2 = await seq.guideAutoTick();
  assert.equal(r2.disparado, false); assert.equal(r2.reason, 'campana_ya_enviada');
  assert.equal(sent.length, 3);
});

test('guía auto: si ya existe step=9 no hace nada, ni la prueba', async () => {
  const {seq, store, sent} = setup({guideAutoFire:true, leads:[lead('ana@gmail.com')]});
  store.sends.set('ana@gmail.com|9', {email:'ana@gmail.com', step:9, status:'sent',
    attempts:1, sent_at:new Date(ET10).toISOString()});
  const r = await seq.guideAutoTick();
  assert.equal(r.disparado, false); assert.equal(r.reason, 'campana_ya_enviada');
  assert.equal(sent.length, 0);
});

test('guía auto: prueba fallida bloquea la ronda y no marca step=9', async () => {
  const pushed = [];
  const {seq, store} = setup({guideAutoFire:true, leads:[lead('ana@gmail.com')],
    sendEmail: async mail => {
      if (mail.to === 'kelffrencc@gmail.com') throw new Error('Apps Script HTTP 500');
      pushed.push(mail);
    }});
  const r = await seq.guideAutoTick();
  assert.equal(r.disparado, false); assert.equal(r.reason, 'prueba_fallida');
  assert.equal(pushed.length, 0);
  assert.equal(store.sends.size, 0);
  const r2 = await seq.guideAutoTick();
  assert.equal(r2.disparado, false); assert.equal(r2.reason, 'prueba_fallida_previa');
  assert.equal(pushed.length, 0);
});

test('guía auto: apagado por defecto, el tick lo reporta desactivado', async () => {
  const {seq, store} = setup({leads:[lead('ana@gmail.com')]});
  const r = await seq.tick();
  assert.equal(r.guiaAuto.disparado, false);
  assert.equal(r.guiaAuto.reason, 'desactivado');
  assert.equal([...store.sends.values()].some(x => x.step === 9), false);
});
