/**
 * KELO Dashboard real (Inicio tras login) — diseño aprobado 8,8/10 conectado
 * a datos reales. Guía de 60 segundos: README.md de esta carpeta.
 *
 * Entrada: módulo cargado desde site/index.html; monta sobre el markup
 * .kdash dentro de #homeView. No toca login ni RLS: usa base/pub de
 * core/seller-config.js y el access token que app.js espeja en
 * sessionStorage['kelo.office.access'].
 * Datos: RPC kelo_dashboard() si está aplicada en Supabase; si no existe,
 * cae a RPCs existentes kelo_home + kelo_crm_agenda + kelo_crm_queue +
 * kelo_connect('home') + oficina Render con Bearer. Sin fuente = «—»/0
 * honesto, nunca valores de maqueta (salvo ?demo=1, marcado DEMO).
 * Acciones: reutiliza botones reales ([data-view], #homeReserve,
 * #homeAlerts, #openKeloAI, #workspaceMenu, #homeAvatar) y KeloPhone.
 */
import { base, pub } from '../core/seller-config.js';

/* ---------- Funciones puras (probadas en tests/dashboard-real.test.mjs) ---------- */
export const initials = name => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return parts.map(p => p[0]).join('').toUpperCase() || 'K';
};
export const firstName = name => String(name || '').trim().split(/\s+/).filter(Boolean)[0] || '';
export const fmtMoney = n => (n === null || n === undefined || !Number.isFinite(+n))
  ? '—' : '$' + Math.round(+n).toLocaleString('en-US');

/** Cifra de «Reservado hoy»: $0 cuando ya sabemos que no hay reservas,
 *  «—» solo si la fuente no existe. Nunca una raya suelta al lado de un 0. */
export function hoyMoney(reservado, reservas) {
  if (reservado !== null && reservado !== undefined && Number.isFinite(+reservado)) return fmtMoney(+reservado);
  if (reservas === 0) return fmtMoney(0);
  return '—';
}

/** Subtítulo de Reservas. La raya vacía se lee como dato roto. */
export function reservasLabel(nextSub, reservas) {
  if (nextSub && nextSub !== '—') return nextSub;
  return reservas === 0 ? 'Ninguna hoy' : 'Sin próximas';
}

function paintHello(name) {
  const h = $('homeHello'); if (!h) return;
  h.replaceChildren();
  const hi = document.createElement('span'); hi.className = 'hola-hi'; hi.textContent = 'Hola';
  const comma = document.createElement('span'); comma.className = 'hola-comma'; comma.textContent = ', ';
  const nm = document.createElement('span'); nm.className = 'hola-name'; nm.textContent = name;
  h.append(hi, comma, nm);
}

/** Resumen de correos de libros: total real + desglose corto; sin dato = —. */
export function correosResumen(c, seq = null) {
  if (!c || c.total === null || c.total === undefined || !Number.isFinite(+c.total))
    return { num: '—', sub: 'sin conexión' };
  const nombres = { 'el-codigo-del-ingles': 'Código', 'el-mapa-completo': 'Mapa', 'el-secreto-del-ingles-rapido': 'Escucha' };
  const partes = Object.entries(c.porLibro || {})
    .filter(([, n]) => +n > 0)
    .map(([slug, n]) => `${nombres[slug] || slug} ${+n}`);
  // Rastreadores: descargas reales y % de clic a videos (sin datos = honesto).
  if (seq?.descargas) partes.push(`Descargas ${+seq.descargas.unicas || 0} · ${+seq.descargas.total || 0} totales`);
  // Aperturas aproximadas (~): Apple Mail precarga imágenes e infla el %.
  if (seq?.aperturas)
    partes.push(seq.aperturas.porcentaje === null || seq.aperturas.porcentaje === undefined
      ? 'Abiertos —%' : `Abiertos ~${seq.aperturas.porcentaje}%`);
  if (seq?.videoClics)
    partes.push(seq.videoClics.porcentaje === null || seq.videoClics.porcentaje === undefined
      ? 'Videos —% clic' : `Videos ${seq.videoClics.porcentaje}% clic`);
  return { num: String(+c.total), sub: partes.length ? partes.join(' · ') : 'guardados' };
}

/** Panel KELO en vivo: cada número con su etiqueta clara; sin dato = —. */
export function panelKelo(c, seq = null, kick = null, youtube = null) {
  const pct = v => v === null || v === undefined || !Number.isFinite(+v) ? '—%' : `${+v}%`;
  const enviados = seq?.enviadosPorPaso
    ? Object.values(seq.enviadosPorPaso).reduce((n, x) => n + (+x || 0), 0) : null;
  return {
    correos: c && Number.isFinite(+c.total) ? String(+c.total) : '—',
    enviados: enviados === null ? '—' : String(enviados),
    abiertos: seq?.aperturas ? `${seq.aperturas.unicos ?? 0} · ~${pct(seq.aperturas.porcentaje)}` : '—',
    clics: seq?.videoClics ? `${seq.videoClics.unicos ?? 0} · ${pct(seq.videoClics.porcentaje)}` : '—',
    descargas: seq?.descargas ? `${+seq.descargas.unicas || 0} · ${+seq.descargas.total || 0} descargas totales` : '—',
    bajas: seq && Number.isFinite(+seq.bajas) ? String(+seq.bajas) : '—',
    youtube: !youtube ? 'sin dato ahora'
      : youtube.enVivo ? `${youtube.espectadores ?? '—'} viendo ahora${+youtube.directos > 1 ? ` · ${+youtube.directos} directos` : ''}`
      : 'Sin directo ahora',
    kick: !kick ? 'sin dato ahora'
      : kick.enVivo ? `${kick.espectadores ?? '—'} viendo ahora`
      : `Sin directo ahora${Number.isFinite(+kick.seguidores) ? ` · ${+kick.seguidores} seguidores` : ''}`,
  };
}

const KIND = { delivery: 'entrega', call: 'llamada', follow_up: 'seguimiento' };
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** Próxima cita de agenda (solo futuras) → texto honesto según kind. */
export function nextAgenda(agenda, now = new Date()) {
  const rows = (Array.isArray(agenda) ? agenda : [])
    .map(r => ({ ...r, at: new Date(r.due_at) }))
    .filter(r => Number.isFinite(r.at.getTime()) && r.at > now)
    .sort((a, b) => a.at - b.at);
  if (!rows.length) return { text: 'Sin reservas próximas', sub: '—', row: null };
  const row = rows[0], mins = Math.round((row.at - now) / 60000), kind = KIND[row.kind] || 'cita';
  const hora = row.at.toLocaleTimeString('es-US', { hour: 'numeric', minute: '2-digit' });
  const cuando = mins < 60 ? `en ${Math.max(1, mins)} min`
    : sameDay(row.at, now) ? `hoy a las ${hora}`
    : sameDay(row.at, new Date(now.getTime() + 864e5)) ? `mañana a las ${hora}`
    : `el ${row.at.toLocaleDateString('es-US', { weekday: 'short', day: 'numeric', month: 'short' })} a las ${hora}`;
  return { text: `Tu próxima ${kind} es ${cuando}`, sub: cuando[0].toUpperCase() + cuando.slice(1), row };
}

/** Reservas de hoy = entregas (delivery) de agenda con due_at hoy: la
 *  reserva crea su tarea delivery en sale_at. Sin RPC de lectura de
 *  kelo_reservations, es el proxy real; kelo_dashboard() lo sustituye. */
export function reservasHoy(agenda, now = new Date()) {
  return (Array.isArray(agenda) ? agenda : [])
    .filter(r => r.kind === 'delivery' && sameDay(new Date(r.due_at), now)).length;
}

/** Mensajes sin responder (no hay flag leído): attention != answered. */
export function sinResponder(queue) {
  if (!Array.isArray(queue)) return null;
  return queue.filter(r => r.attention && r.attention !== 'answered').length;
}

/** Persona destacada de equipo: en línea > ausente > primera; sin foto
 *  real se pintan iniciales, nunca stock. */
export function pickTeam(people, teamNames, meName) {
  const rank = p => p.presence === 'online' ? 0 : p.presence === 'away' ? 1 : 2;
  const list = (Array.isArray(people) ? people : []).filter(p => p && p.name && p.name !== meName);
  if (list.length) {
    const p = [...list].sort((a, b) => rank(a) - rank(b))[0];
    return { name: p.name, estado: p.presence === 'online' ? 'En línea' : p.presence === 'away' ? 'Ausente' : 'Desconectado', online: p.presence === 'online', avatarPath: p.avatar_path || null };
  }
  const names = (Array.isArray(teamNames) ? teamNames : []).filter(n => n && n !== meName);
  if (names.length) return { name: names[0], estado: 'Equipo KELO', online: false, avatarPath: null };
  return { name: 'Tu equipo', estado: 'Sé el primero', online: false, avatarPath: null };
}

/** Sparkline 7 días en el viewBox 142x26 del prototipo; serie vacía/plana
 *  degenera a línea baja sin romperse. */
export function sparkPath(serie) {
  const v = (Array.isArray(serie) ? serie : []).map(Number).filter(Number.isFinite);
  if (v.length < 2) return { line: 'M2,20 L137,20', area: 'M2,20 L137,20 L137,26 L2,26 Z', dot: [137, 20] };
  const max = Math.max(...v, 1), pts = v.map((n, i) => [2 + i * (135 / (v.length - 1)), 22 - (n / max) * 19]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  return { line, area: `${line} L137,26 L2,26 Z`, dot: pts[pts.length - 1] };
}

/* ---------- Montaje en navegador ---------- */
const $ = id => document.getElementById(id);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const token = () => { try { return sessionStorage.getItem('kelo.office.access') || ''; } catch { return ''; } };
const headers = () => ({ apikey: pub, Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' });

async function rpc(name, body = {}) {
  const r = await fetch(`${base}/rest/v1/rpc/${name}`, { method: 'POST', headers: headers(), body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw Error(name + ' ' + r.status);
  return r.json();
}
const soft = p => p.then(v => ({ ok: true, v })).catch(() => ({ ok: false, v: null }));

function toast(msg) {
  const t = $('kdashToast'); if (!t) return;
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600);
}
const clickView = view => document.querySelector(`[data-view="${view}"]`)?.click();

/* ---------- Métricas de correo desplegables ---------- */
export const CORREOS_CLAVE = 'kelo.correos.abierto';
/** Lee el estado recordado (cerrado por defecto). storage inyectable para pruebas. */
export function leerEstadoCorreos(storage) {
  try { return storage.getItem(CORREOS_CLAVE) === '1'; } catch { return false; }
}
export function guardarEstadoCorreos(storage, abierto) {
  try { storage.setItem(CORREOS_CLAVE, abierto ? '1' : '0'); } catch { /* modo privado: sin recordar */ }
}
/** Convierte el resumen de correos (#correosPill) en botón desplegable del detalle (#keloPanel). */
export function montarDesplegableCorreos(root = document, storage = globalThis.localStorage) {
  const pill = root.querySelector('#correosPill'), panel = root.querySelector('#keloPanel');
  if (!pill || !panel) return;
  const aplicar = abierto => {
    panel.hidden = !abierto;
    pill.setAttribute('aria-expanded', String(abierto));
    pill.setAttribute('aria-label', abierto ? 'Métricas de correos: ocultar detalle' : 'Métricas de correos: mostrar detalle');
  };
  aplicar(leerEstadoCorreos(storage));
  pill.addEventListener('click', () => { const abrir = panel.hidden; aplicar(abrir); guardarEstadoCorreos(storage, abrir); });
}

export function wireActions(root, demo) {
  const on = (sel, fn) => root.querySelectorAll(sel).forEach(button => button.addEventListener('click', e => { if (demo) { e.preventDefault(); toast('Demo: ' + (e.currentTarget.dataset.demo || 'acción')); return; } fn(e); }));
  on('[data-act="agenda"]', () => import('./hoja-crm.mjs?v=hoja-2').then(m => {
    if (!m.openHojaCrm('Agenda', 'Tus citas y entregas', 'agenda')) return;
    const f = $('crmFilter'); if (f) { f.value = 'agenda'; f.dispatchEvent(new Event('change')); }
  }).catch(() => toast('No se pudo abrir Agenda. Recarga la página.')));
  on('[data-act="academy"]', () => window.KeloPhone?.open('academy'));
  on('[data-act="telefono"]', () => window.KeloPhone?.open('phone'));
  const openVender = () => import('./hoja-crm.mjs?v=hoja-2').then(m => {
    if (!m.openHojaCrm('Vender', 'Clientes, reservas y agenda comercial', 'vender')) return;
    // Si quedó el filtro de Reservar/Agenda, Vender abre en todas las
    // oportunidades; si no, refresca conservando el cliente abierto.
    const f = $('crmFilter');
    if (f && (f.value === 'reserve' || f.value === 'agenda')) { f.value = ''; f.dispatchEvent(new Event('change')); }
    else $('crmRefresh')?.click();
  }).catch(() => toast('No se pudo abrir Vender. Recarga la página.'));
  on('[data-act="vender"]', openVender);
  on('[data-act="ventas"]', openVender);
  on('[data-act="cobrar"]', () => import('../cobros/registro-diario.mjs').then(m => m.openRegistroDiario()).catch(() => toast('No se pudo abrir Contabilidad. Recarga la página.')));
  on('[data-act="equipo"]', () => clickView('connect'));
  on('[data-act="ver-todos"]', () => clickView('connect'));
  on('[data-act="cuenta"]', () => $('homeAvatar')?.click());
  on('[data-act="inicio"]', () => clickView('home'));
  on('[data-act="menu"]', () => $('workspaceMenu')?.click());
  on('[data-act="whatsapp"]', () => {
    const btn = document.querySelector('[data-view="inbox"]');
    if (!btn || btn.hidden) { toast('WhatsApp está disponible para administradores. Tus chats están en Ventas.'); return; }
    btn.click();
  });
  if (demo) root.querySelectorAll('[data-toast-demo]').forEach(b =>
    b.addEventListener('click', e => { e.preventDefault(); toast('Demo: ' + b.dataset.toastDemo); }));
}

/* Animaciones por evento real (mismas duraciones/easing del prototipo). */
function animate(dur, fn) {
  if (reduced()) { fn(1); return; }
  const start = performance.now();
  const step = now => { const p = Math.min(1, (now - start) / dur); fn(p); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const RUTA = [[0, 252, 292], [.16, 270, 292], [.24, 284, 292], [.40, 307, 293], [.56, 331, 293], [.72, 355, 293], [.88, 380, 293], [.93, 388, 295], [.97, 398, 300], [1, 402, 301]];
function caminar(p) {
  const comp = $('companeroMapa'); if (!comp) return;
  let cx = 402, py = 301;
  for (let i = 1; i < RUTA.length; i++) if (p <= RUTA[i][0]) {
    const k = (p - RUTA[i - 1][0]) / (RUTA[i][0] - RUTA[i - 1][0] || 1);
    cx = RUTA[i - 1][1] + (RUTA[i][1] - RUTA[i - 1][1]) * k;
    py = RUTA[i - 1][2] + (RUTA[i][2] - RUTA[i - 1][2]) * k; break;
  }
  comp.style.opacity = '1';
  comp.style.left = `calc(${cx - 17}*var(--u))`;
  comp.style.top = `calc(${py - 173.8}*var(--u))`;
}
function entraAlguien() {
  const slot = $('avEntra'), av = $('avatarEntra');
  animate(500, p => {
    const e = p * p * (3 - 2 * p);
    if (slot) slot.style.width = `calc(${e * 24.5}*var(--u))`;
    if (av) { av.style.opacity = Math.min(1, p * 2.5); av.style.transform = `translateX(calc(${-(1 - e) * 25}*var(--u)))`; }
  });
  animate(2160, caminar);
}
function badgeReserva(diff, desde, hasta) {
  const b = $('ventaBadge'); if (!b) return;
  b.querySelector('b').textContent = '+' + fmtMoney(diff);
  animate(300, p => { b.style.opacity = p; b.style.transform = `scale(${0.92 + 0.08 * p})`; });
  const num = $('ventasNum');
  animate(670, p => {
    const e = 1 - Math.pow(1 - p, 3);
    if (num) { num.textContent = fmtMoney(desde + diff * e); num.style.transform = `translateY(${-Math.sin(p * Math.PI) * 4}px)`; }
    if (p === 1 && num) num.style.transform = '';
  });
  setTimeout(() => animate(370, p => { b.style.opacity = 1 - p; }), 3400);
  void hasta;
}

let prev = null;
function render(state) {
  paintHello(firstName(state.me) || 'Kelo');
  $('kdIniciales').textContent = initials(state.me || 'Kelo');
  const bell = $('homeAlerts'); if (bell) bell.classList.toggle('con-aviso', state.requests > 0);
  $('proximaReserva').textContent = state.next.text;
  const count = $('officeOnlineCount');
  if (count) count.textContent = state.online === null ? '—' : String(state.online);
  const dot = root => root?.querySelector('.enlinea .dot');
  dot(document)?.classList.toggle('gris', !state.online);
  // Avatares de equipo (iniciales reales; no afirman estar dentro).
  const avs = $('kdAvatares');
  if (avs) {
    avs.querySelectorAll(':scope > .av-ini').forEach(el => el.remove());
    for (const name of state.teamNames.slice(0, 3)) {
      const s = document.createElement('span'); s.className = 'av-ini'; s.textContent = initials(name); s.title = name; avs.append(s);
    }
  }
  $('roseTag').textContent = firstName(state.team.name) || 'Equipo';
  $('equipoNombre').textContent = state.team.name;
  $('roseEstado').textContent = state.team.estado;
  $('roseDot').style.display = '';
  $('roseDot').classList.toggle('gris', !state.team.online);
  const foto = $('equipoFoto');
  if (foto && !state.team.avatarUrl) { foto.hidden = true; const ini = $('equipoIni'); ini.hidden = false; ini.textContent = initials(state.team.name); }
  if (foto && state.team.avatarUrl) { foto.src = state.team.avatarUrl; foto.hidden = false; $('equipoIni').hidden = true; }
  $('ventasLbl').textContent = 'Reservado hoy';
  $('ventasNum').textContent = hoyMoney(state.reservado, state.reservas);
  const spark = sparkPath(state.serie);
  $('sparkLine').setAttribute('d', spark.line);
  $('sparkArea').setAttribute('d', spark.area);
  $('sparkDot').setAttribute('cx', spark.dot[0]); $('sparkDot').setAttribute('cy', spark.dot[1]);
  $('sparkHalo').setAttribute('cx', spark.dot[0]); $('sparkHalo').setAttribute('cy', spark.dot[1]);
  $('sparkClipRect').setAttribute('width', 143);
  const sparkEl = document.querySelector('.kdash .spark');
  const hasSerie = Array.isArray(state.serie) && state.serie.length > 1;
  if (sparkEl) { sparkEl.classList.toggle('is-empty', !hasSerie); sparkEl.style.opacity = hasSerie ? '1' : ''; }
  $('reservasNum').textContent = state.reservas === null ? '—' : String(state.reservas);
  $('reservasSub').textContent = reservasLabel(state.next.sub, state.reservas);
  $('mensajesNum').textContent = state.mensajes === null ? '—' : String(state.mensajes);
  $('mensajesSub').textContent = state.mensajes === null ? 'sin responder' : state.mensajes === 0 ? 'Al día' : 'sin responder';
  const correos = correosResumen(state.correos, state.secuencia);
  if ($('correosNum')) $('correosNum').textContent = correos.num;
  if ($('correosSub')) $('correosSub').textContent = correos.sub;
  const panel = panelKelo(state.correos, state.secuencia, state.kick, state.youtube);
  for (const [id, v] of [['panelCorreos', panel.correos], ['panelEnviados', panel.enviados],
      ['panelAbiertos', panel.abiertos], ['panelClics', panel.clics],
      ['panelDescargas', panel.descargas], ['panelBajas', panel.bajas], ['panelYoutube', panel.youtube], ['panelKick', panel.kick]])
    if ($(id)) $(id).textContent = v;
  // Eventos reales entre polls (sin loop en producción).
  if (prev) {
    if (state.online !== null && prev.online !== null && state.online > prev.online) entraAlguien();
    if (state.reservado !== null && prev.reservado !== null && state.reservado > prev.reservado)
      badgeReserva(state.reservado - prev.reservado, prev.reservado, state.reservado);
  }
  prev = state;
}


/* Panel correos/secuencia: RPC Supabase (instantánea); respaldo Render 6 s
   solo si la migración aún no está aplicada. Misma forma de datos. */
async function panelSinRender() {
  try {
    const d = await rpc('kelo_library_panel');
    if (d?.ok) return d;
    throw Error('panel_rpc');
  } catch {
    const h = { Authorization: 'Bearer ' + token() };
    const [c, s] = await Promise.all([
      fetch('https://kelo-software-inbox.onrender.com/library-api/leads/count',
        { cache: 'no-store', signal: AbortSignal.timeout(6000), headers: h })
        .then(r => r.ok ? r.json() : null).catch(() => null),
      fetch('https://kelo-software-inbox.onrender.com/library-api/sequence/status',
        { cache: 'no-store', signal: AbortSignal.timeout(6000), headers: h })
        .then(r => r.ok ? r.json() : null).catch(() => null),
    ]);
    if (!c && !s) throw Error('panel_sin_dato');
    return { ok: true, correos: c, secuencia: s };
  }
}
/* Kick: Edge Function Supabase (siempre despierta); respaldo Render 6 s. */
/* YouTube: misma Edge Function, acción youtube (directo principal). */
async function youtubeSinRender() {
  const r = await fetch(`${base}/functions/v1/kelo-library?action=youtube`,
    { cache: 'no-store', signal: AbortSignal.timeout(8000), headers: headers() });
  const d = await r.json().catch(() => null);
  if (r.ok && d?.ok) return d;
  throw Error('youtube_edge');
}
async function kickSinRender() {
  try {
    const r = await fetch(`${base}/functions/v1/kelo-library?action=kick`,
      { cache: 'no-store', signal: AbortSignal.timeout(8000), headers: headers() });
    const d = await r.json().catch(() => null);
    if (r.ok && d?.ok) return d;
    throw Error('kick_edge');
  } catch {
    const r = await fetch('https://kelo-software-inbox.onrender.com/library-api/kick/status',
      { cache: 'no-store', signal: AbortSignal.timeout(6000),
        headers: { Authorization: 'Bearer ' + token() } });
    if (!r.ok) throw Error(String(r.status));
    return r.json();
  }
}

async function loadReal() {
  if (!token() || $('homeView')?.hidden) return;
  const [dash, home, agenda, queue, connect, office, me, panelLib, kick, youtube] = await Promise.all([
    soft(rpc('kelo_dashboard')),
    soft(rpc('kelo_home')),
    soft(rpc('kelo_crm_agenda')),
    soft(rpc('kelo_crm_queue')),
    soft(rpc('kelo_connect', { p_action: 'home', p_data: { q: '' } })),
    soft(fetch('https://kelo-office-shared.onrender.com/api/workspaces', {
      cache: 'no-store', signal: AbortSignal.timeout(20000),
      headers: { Authorization: 'Bearer ' + token() },
    }).then(async r => { if (!r.ok) throw Error(String(r.status)); return r.json(); })),
    soft(fetch(`${base}/auth/v1/user`, { headers: headers(), signal: AbortSignal.timeout(20000) })
      .then(async r => { if (!r.ok) throw Error(String(r.status)); return r.json(); })),
    // Panel KELO en vivo sin Render dormido (orden fundador 2026-12-13):
    // agregados por RPC Supabase y Kick por Edge Function. Render solo como
    // respaldo corto mientras se aplica la migración / se despliega la Edge.
    soft(panelSinRender()),
    soft(kickSinRender()),
    soft(youtubeSinRender()),
  ]);
  const d = dash.ok ? dash.v : null;
  const meta = me.ok ? (me.v?.user_metadata || {}) : {};
  const meName = d?.me || connect.v?.me?.name || meta.full_name || meta.name || meta.display_name || meta.username || '';
  const teamNames = (d?.team || home.v?.team || connect.v?.people?.map(p => p.name) || []).filter(Boolean);
  const team = pickTeam(connect.v?.people, teamNames, meName);
  if (team.avatarPath) {
    try {
      const r = await fetch(`${base}/storage/v1/object/authenticated/kelo-connect/` +
        team.avatarPath.split('/').map(encodeURIComponent).join('/'), { headers: headers() });
      if (r.ok) team.avatarUrl = URL.createObjectURL(await r.blob());
    } catch { /* iniciales */ }
  }
  const agendaRows = agenda.ok ? agenda.v : [];
  render({
    me: meName,
    requests: Number(d?.requests ?? home.v?.requests) || 0,
    next: nextAgenda(agendaRows),
    online: office.ok ? (office.v?.workspaces || []).reduce((n, w) => n + Math.max(0, +w?.online || 0), 0) : null,
    team, teamNames,
    reservado: d && d.reservado_hoy !== null && d.reservado_hoy !== undefined ? +d.reservado_hoy : null,
    serie: d?.serie_7d || null,
    reservas: d?.reservas_hoy !== null && d?.reservas_hoy !== undefined ? +d.reservas_hoy : (agenda.ok ? reservasHoy(agendaRows) : null),
    mensajes: queue.ok ? sinResponder(queue.v) : null,
    correos: panelLib.ok && panelLib.v?.correos?.ok ? panelLib.v.correos : null,
    secuencia: panelLib.ok && panelLib.v?.secuencia?.ok ? panelLib.v.secuencia : null,
    kick: kick.ok && kick.v?.ok ? kick.v : null,
    youtube: youtube.ok && youtube.v?.ok ? youtube.v : null,
  });
}

/* Demo ?demo=1: loop 14 s del prototipo intacto, datos de maqueta. */
function startDemo(params) {
  document.querySelector('.kdash')?.insertAdjacentHTML('afterbegin', '<div class="demo-chip">DEMO</div>');
  $('welcome').hidden = true; $('workspace').hidden = false; $('homeView').hidden = false;
  $('ventasLbl').textContent = 'Ventas';
  // Maqueta exacta del prototipo (solo demo): fotos placeholder y cifras.
  const avs = $('kdAvatares');
  $('avatarEntra').outerHTML = '<img id="avatarEntra" src="./dashboard/assets/avatar-v5-1.webp" alt="">';
  for (const n of [2, 3, 4]) { const im = document.createElement('img'); im.src = `./dashboard/assets/avatar-v5-${n}.webp`; im.alt = ''; avs.append(im); }
  paintHello('Kelo'); $('kdIniciales').textContent = 'KD';
  $('homeAlerts').classList.add('con-aviso');
  $('proximaReserva').textContent = 'Tu próxima reserva es en 15 min';
  document.querySelector('.enlinea .dot').classList.remove('gris');
  $('roseTag').textContent = 'Rose'; $('equipoNombre').textContent = 'Rose';
  $('equipoFoto').hidden = false; $('equipoIni').hidden = true;
  $('reservasNum').textContent = '4'; $('reservasSub').textContent = 'En 15 min';
  $('mensajesNum').textContent = '8'; $('mensajesSub').textContent = '2 sin leer';
  $('ventaBadge').childNodes[1].textContent = 'Venta registrada\u00a0';
  $('ventaBadge').querySelector('b').textContent = '+$150';
  $('sparkLine').setAttribute('d', 'M2,20 C14,20 22,10 36,10 C50,10 56,18 70,17 C84,16 92,9 107,8 C118,7 128,4 137,2.5');
  $('sparkArea').setAttribute('d', 'M2,20 C14,20 22,10 36,10 C50,10 56,18 70,17 C84,16 92,9 107,8 C118,7 128,4 137,2.5 L137,26 L2,26 Z');
  document.querySelector('.kdash .spark').classList.remove('is-empty');
  document.querySelector('.kdash .spark').style.opacity = '1';
  const T = { enLinea: .83, conversacion: 2.83, audioOficina: 2.87, venta: 5.70, conteoInicio: 6.03, conteo: .67, ventaFin: 9.43 };
  function setState(t) {
    const ap = Math.min(1, Math.max(0, (t - T.enLinea) / .5)), ae = ap * ap * (3 - 2 * ap);
    $('avEntra').style.width = `calc(${ae * 24.5}*var(--u))`;
    $('avatarEntra').style.opacity = Math.min(1, ap * 2.5);
    $('avatarEntra').style.transform = `translateX(calc(${-(1 - ae) * 25}*var(--u)))`;
    $('enLineaTxt').textContent = (t >= 1.03 ? '4' : '3') + ' en línea';
    const hablando = t >= T.conversacion;
    $('roseCard').classList.toggle('hablando', hablando);
    $('roseEstado').textContent = hablando ? 'En conversación' : 'Disponible';
    $('roseDot').style.display = hablando ? 'none' : '';
    $('roseTag').style.opacity = 1 - Math.min(1, Math.max(0, (t - 2.57) / .26));
    const bp = Math.min(1, Math.max(0, (t - T.audioOficina) / .23));
    $('audioTag').style.opacity = bp; $('audioTag').style.transform = `scale(${.6 + .4 * bp})`;
    const bOp = Math.min(1, Math.max(0, (t - T.venta) / .30)) * (1 - Math.min(1, Math.max(0, (t - T.ventaFin) / .37)));
    $('ventaBadge').style.opacity = bOp; $('ventaBadge').style.transform = `scale(${.92 + .08 * bOp})`;
    const sp = Math.min(1, Math.max(0, (t - 5.77) / .43)), dotX = 107 + 30 * sp;
    $('sparkDot').setAttribute('cx', dotX); $('sparkDot').setAttribute('cy', 8 - 5.5 * sp);
    $('sparkHalo').setAttribute('cx', dotX); $('sparkHalo').setAttribute('cy', 8 - 5.5 * sp);
    $('sparkClipRect').setAttribute('width', dotX + 6);
    caminar(Math.min(1, Math.max(0, (t - .67) / 2.16)));
    $('companeroMapa').style.opacity = t >= .67 ? '1' : '0';
    $('roseCard').classList.toggle('anillo', t >= 2.9 && t < 5.0);
    const num = $('ventasNum');
    if (t < T.conteoInicio) { num.textContent = fmtMoney(1100); num.style.transform = ''; }
    else if (t >= T.conteoInicio + T.conteo) { num.textContent = fmtMoney(1250); num.style.transform = ''; }
    else { const k = (t - T.conteoInicio) / T.conteo, e = 1 - Math.pow(1 - k, 3); num.textContent = fmtMoney(1100 + 150 * e); num.style.transform = `translateY(${-Math.sin(k * Math.PI) * 4}px)`; }
  }
  const FUNDIDO = ['.enlinea', '#companeroMapa', '#audioTag', '#roseTag', '#ventasNum', '.rose-estado', '.spark'];
  function estadoEn(t) {
    t = Math.round((((t % 14) + 14) % 14) * 1e6) / 1e6;
    setState(t < 13.3 ? Math.min(t, 11.99) : t < 13.65 ? 11.99 : 0);
    for (const sel of FUNDIDO) {
      const el = document.querySelector('.kdash ' + sel); if (!el) continue;
      el.dataset.baseOp = ('#companeroMapa #audioTag #roseTag'.includes(sel) && el.style.opacity !== '') ? el.style.opacity : '1';
    }
    const f = t < 13.3 ? 1 : t < 13.65 ? 1 - (t - 13.3) / .35 : (t - 13.65) / .35;
    for (const sel of FUNDIDO) { const el = document.querySelector('.kdash ' + sel); if (el) el.style.opacity = parseFloat(el.dataset.baseOp || '1') * f; }
  }
  if (params.has('t')) estadoEn(parseFloat(params.get('t')) || 0);
  else { const start = performance.now(); (function loop(now) { estadoEn((now - start) / 1000); requestAnimationFrame(loop); })(start); }
}

if (typeof document !== 'undefined') {
  const root = document.querySelector('.kdash');
  if (root) {
    const params = new URLSearchParams(location.search);
    const demo = params.get('demo') === '1';
    wireActions(root, demo);
    // Confirmar el toque sin retrasar la apertura ni interferir con el desplazamiento.
    root.addEventListener('click', event => {
      const control = event.target.closest('.tool, .entrar, .bell, .rose-card, .pill, .sec-link');
      if (!control || control.closest('.is-editing') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const icon = control.querySelector('.tile img, .chat-ic, img') || control;
      if (!icon.animate) return;
      icon.animate([
        { scale: '0.93' },
        { scale: '1.065', offset: 0.46 },
        { scale: '1' }
      ], { duration: 280, easing: 'ease-out' });
    }, true);
    montarDesplegableCorreos(root);
    if (demo) startDemo(params);
    else {
      // Reposo honesto hasta el primer dato; polling 30 s como refreshHome.
      render({ me: '', requests: 0, next: nextAgenda([]), online: null, team: pickTeam([], [], ''), teamNames: [], reservado: null, serie: null, reservas: null, mensajes: null });
      prev = null;
      const tick = () => { if (!document.hidden) loadReal().catch(() => {}); };
      new MutationObserver(tick).observe($('homeView'), { attributes: true, attributeFilter: ['hidden'] });
      window.addEventListener('kelo:home-data', e => $('homeAlerts')?.classList.toggle('con-aviso', (Number(e.detail?.requests) || 0) > 0));
      setInterval(tick, 30000);
      tick();
    }
  }
}
