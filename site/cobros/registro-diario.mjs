/**
 * Cobros · Registro Diario Rápido — sustituye la hoja de Excel del fundador.
 * Guía 60 s: README.md de esta carpeta.
 * Entrada: botón [data-act="cobrar"] del dashboard (site/index.html) →
 * openRegistroDiario(). Sin desplegables: tarjetas con icono (selección
 * múltiple), chips de importes y controles +/−. Solo se ven los campos de
 * las categorías tocadas. Acción principal fija abajo.
 * Persistencia: localStorage siempre (funciona sin red) + intento de
 * sincronizar a Supabase vía RPC kelo_registro_diario_* (docs/sql/
 * kelo_registro_diario.sql, pendiente de aplicar a mano); si la RPC no
 * existe, queda local y la UI lo dice. Reutiliza base/pub y el token de
 * sesión que ya usa dashboard.js; no crea motor ni auth nuevos.
 * Contabilidad (sin doble conteo): la compra de cajas es inventario y solo
 * mueve flujo de efectivo; el costo del reloj entra UNA vez, al venderse,
 * en la ganancia bruta. Pago de préstamo = deuda, no gasto operativo.
 */
import { base, pub } from '../core/seller-config.js';

/* ---------- Cálculo puro (tests/registro-diario.test.mjs) ---------- */
const n = v => { const x = Number(v); return Number.isFinite(x) && x > 0 ? x : 0; };

/** Totales de UN registro. Entrada: campos del formulario. Salida: las
 *  cuatro cifras que el fundador separa: bruta, operativa, deuda, flujo. */
export function entryTotals(e = {}) {
  const ventas = n(e.sale) * n(e.watches);
  const costoVendido = n(e.cost) * n(e.watches);
  const bruta = ventas - costoVendido;
  const gastos = n(e.ads) + n(e.gas) + n(e.food) + n(e.tolls);
  const operativa = bruta - gastos;
  const deuda = n(e.loan);
  const inventario = n(e.boxPrice) * n(e.boxes); // compra de cajas: no es gasto
  const flujo = ventas - gastos - deuda - inventario;
  return { ventas, costoVendido, bruta, gastos, operativa, deuda, inventario, flujo, relojes: n(e.watches), cajas: n(e.boxes) };
}

/** Consolida N registros (mismo día o periodo) sumando; nunca sobrescribe. */
export function consolidate(entries = []) {
  const t = { ventas:0, costoVendido:0, bruta:0, gastos:0, operativa:0, deuda:0, inventario:0, flujo:0, relojes:0, cajas:0, registros:0 };
  for (const e of entries) { const x = entryTotals(e); for (const k in t) if (k !== 'registros') t[k] += x[k]; t.registros++; }
  return t;
}

const dayKey = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`; };
export const todayKey = (now = new Date()) => dayKey(now);

/** Filtra por periodo: dia|semana (lun-dom)|mes|ano, relativo a `now`. */
export function inPeriod(dateStr, period, now = new Date()) {
  const d = new Date(dateStr + 'T12:00:00'); if (!Number.isFinite(d.getTime())) return false;
  if (period === 'dia') return dayKey(d) === dayKey(now);
  if (period === 'mes') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  if (period === 'ano') return d.getFullYear() === now.getFullYear();
  const monday = new Date(now); monday.setHours(0,0,0,0);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const sunday = new Date(monday); sunday.setDate(monday.getDate() + 7);
  return d >= monday && d < sunday;
}
export const periodTotals = (entries, period, now) => consolidate((entries||[]).filter(e => inPeriod(e.date, period, now)));

/** Chips de importe: frecuentes recordados primero, luego preestablecidos. */
export function chipAmounts(frequent = [], presets = [5,10,20,30,50,100]) {
  return [...new Set([...frequent.map(n).filter(Boolean), ...presets])].slice(0, 7);
}

/* ---------- Almacén local + sincronización Supabase (best-effort) ---------- */
const KEY = 'kelo.cobros.registro.v1';
export function loadStore(storage = globalThis.localStorage) {
  try { const s = JSON.parse(storage?.getItem(KEY) || 'null'); if (s && Array.isArray(s.entries)) return { products:{}, freq:{}, ...s }; } catch {}
  return { entries: [], products: {}, freq: {} };
}
export function saveStore(store, storage = globalThis.localStorage) {
  try { storage?.setItem(KEY, JSON.stringify(store)); return true; } catch { return false; }
}
/** Recuerda últimos precios por producto e importes frecuentes de gasto. */
export function remember(store, e) {
  if (e.product && (n(e.sale) || n(e.cost))) store.products[e.product] = { sale: n(e.sale), cost: n(e.cost) };
  for (const c of ['ads','gas','food','tolls','loan','boxPrice']) if (n(e[c])) {
    store.freq[c] = [n(e[c]), ...(store.freq[c]||[]).filter(v => v !== n(e[c]))].slice(0, 4);
  }
  return store;
}
const token = () => { try { return sessionStorage.getItem('kelo.office.access') || ''; } catch { return ''; } };
async function rpc(name, body) {
  const r = await fetch(`${base}/rest/v1/rpc/${name}`, { method:'POST',
    headers:{ apikey:pub, Authorization:'Bearer '+token(), 'Content-Type':'application/json' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw Error(name + ' ' + r.status);
  return r.json().catch(() => null);
}

/* ---------- UI móvil: tarjetas, chips, +/−, guardar fijo abajo ---------- */
const CATS = [
  ['venta','Venta','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3.5 2'],
  ['cajas','Cajas','M4 8l8-4 8 4v8l-8 4-8-4V8Zm0 0l8 4 8-4M12 12v8'],
  ['ads','Publicidad','M4 10v4h3l7 5V5l-7 5H4Zm13-2a4 4 0 0 1 0 8'],
  ['gas','Gasolina','M6 21V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v15M4 21h14M16 10l3 3v5a2 2 0 0 0 4 0v-7l-3-3M8 8h6v4H8z'],
  ['food','Comida','M6 3v8M3.5 3v4a2.5 2.5 0 0 0 5 0V3M6 11v10M17 3c-2 2-2.5 6 0 8v10'],
  ['tolls','Peajes','M4 21V8l8-5 8 5v13M9 21v-6h6v6M4 12h16'],
  ['loan','Préstamo','M4 10l8-6 8 6M5 10v9M10 10v9M14 10v9M19 10v9M3 21h18'],
];
const EXP = { ads:'Gasto publicitario', gas:'Gasolina', food:'Comida', tolls:'Peajes', loan:'Pago de préstamo' };
const $m = v => (v < 0 ? '−$' : '$') + Math.abs(Math.round(v)).toLocaleString('en-US');
let root = null, store = null, draft = null, editingId = null, period = 'dia', synced = false;

function freshDraft() {
  return { cats:new Set(['venta']), product:'', sale:0, cost:0, watches:1, boxPrice:0, boxes:1, ads:0, gas:0, food:0, tolls:0, loan:0 };
}
function el(tag, cls, text) { const x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; }
function icon(path) { const s = document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox','0 0 24 24'); s.innerHTML = `<path d="${path}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`; return s; }

function chips(field, presets, onPick) {
  const wrap = el('div','rd-chips');
  const render = () => {
    wrap.replaceChildren();
    for (const v of chipAmounts(store.freq[field] || (field==='sale'||field==='cost' ? [draft[field]] : []), presets)) {
      const b = el('button','rd-chip' + (draft[field] === v ? ' on' : ''), $m(v)); b.type = 'button';
      b.onclick = () => { draft[field] = draft[field] === v ? 0 : v; onPick?.(); render(); paintTotals(); };
      wrap.append(b);
    }
    const inp = el('input','rd-custom'); inp.type = 'number'; inp.inputMode = 'decimal'; inp.min = '0';
    inp.placeholder = 'Otro $'; inp.value = draft[field] && !chipAmounts(store.freq[field]||[], presets).includes(draft[field]) ? draft[field] : '';
    inp.oninput = () => { draft[field] = n(inp.value); onPick?.(); paintTotals(); };
    wrap.append(inp);
  };
  render(); return wrap;
}
function stepper(field, label) {
  const row = el('div','rd-step');
  row.append(el('span','rd-step-lbl', label));
  const minus = el('button','rd-step-btn','−'), val = el('b','rd-step-val', String(draft[field])), plus = el('button','rd-step-btn','+');
  minus.type = plus.type = 'button';
  minus.onclick = () => { draft[field] = Math.max(0, draft[field]-1); val.textContent = draft[field]; paintTotals(); };
  plus.onclick = () => { draft[field]++; val.textContent = draft[field]; paintTotals(); };
  row.append(minus, val, plus); return row;
}
function section(title) { const s = el('section','rd-sec'); s.append(el('h3','',title)); return s; }

function renderForm() {
  const body = root.querySelector('.rd-body'); body.replaceChildren();
  const cats = el('div','rd-cats');
  for (const [id,label,path] of CATS) {
    const b = el('button','rd-cat' + (draft.cats.has(id) ? ' on' : '')); b.type = 'button';
    b.setAttribute('aria-pressed', String(draft.cats.has(id)));
    b.append(icon(path), el('span','',label));
    b.onclick = () => { draft.cats.has(id) ? draft.cats.delete(id) : draft.cats.add(id); renderForm(); };
    cats.append(b);
  }
  body.append(el('p','rd-hint','Toca lo que pasó hoy. Solo aparece lo que toques.'), cats);
  if (draft.cats.has('venta')) {
    const s = section('⌚ Venta');
    const prods = el('div','rd-chips');
    for (const name of Object.keys(store.products)) {
      const b = el('button','rd-chip rd-prod' + (draft.product === name ? ' on' : ''), name); b.type = 'button';
      b.onclick = () => { draft.product = name; draft.sale = store.products[name].sale || 0; draft.cost = store.products[name].cost || 0; renderForm(); };
      prods.append(b);
    }
    const newInp = el('input','rd-custom rd-newprod'); newInp.placeholder = '＋ Producto nuevo'; newInp.value = draft.product && !store.products[draft.product] ? draft.product : '';
    newInp.oninput = () => { draft.product = newInp.value.trim(); };
    prods.append(newInp); s.append(el('label','rd-lbl','Producto'), prods);
    s.append(el('label','rd-lbl','Precio de venta'), chips('sale',[25,35,50,75,100,150]));
    s.append(el('label','rd-lbl','Precio de compra (costo)'), chips('cost',[10,15,20,25,30,50]));
    s.append(stepper('watches','Cantidad de relojes'));
    const g = el('p','rd-gain'); g.id = 'rdGain'; s.append(g); body.append(s);
  }
  if (draft.cats.has('cajas')) {
    const s = section('📦 Compra de cajas (inventario)');
    s.append(el('label','rd-lbl','Precio por caja'), chips('boxPrice',[100,200,300,500,750,1000]));
    s.append(stepper('boxes','Cantidad de cajas')); body.append(s);
  }
  for (const c of Object.keys(EXP)) if (draft.cats.has(c)) {
    const s = section(EXP[c]); s.append(chips(c)); body.append(s);
  }
  renderHistory(body); paintTotals();
}

function entryLine(e) {
  const t = entryTotals(e), bits = [];
  if (t.relojes) bits.push(`${e.product || 'Reloj'} ×${t.relojes} · ${$m(t.ventas)}`);
  if (t.cajas) bits.push(`${t.cajas} caja(s) · ${$m(t.inventario)}`);
  for (const c of Object.keys(EXP)) if (n(e[c])) bits.push(`${EXP[c]} ${$m(e[c])}`);
  return { bits: bits.join(' · ') || 'Sin importes', t };
}
function renderHistory(body) {
  const s = section('Historial');
  const tabs = el('div','rd-chips');
  for (const [id,label] of [['dia','Hoy'],['semana','Semana'],['mes','Mes'],['ano','Año']]) {
    const b = el('button','rd-chip' + (period === id ? ' on' : ''), label); b.type = 'button';
    b.onclick = () => { period = id; renderForm(); }; tabs.append(b);
  }
  const t = periodTotals(store.entries, period);
  const sum = el('div','rd-sum');
  sum.innerHTML = [['Ventas',t.ventas],['Ganancia bruta',t.bruta],['Ganancia operativa',t.operativa],['Pagos de deuda',t.deuda],['Flujo de efectivo',t.flujo]]
    .map(([k,v]) => `<div><span>${k}</span><b class="${v<0?'neg':''}">${$m(v)}</b></div>`).join('');
  s.append(tabs, sum);
  const list = store.entries.filter(e => inPeriod(e.date, period)).slice().reverse();
  if (!list.length) s.append(el('p','rd-hint','Nada registrado en este periodo todavía.'));
  for (const e of list) {
    const { bits, t: et } = entryLine(e);
    const row = el('button','rd-entry'); row.type = 'button';
    row.innerHTML = `<span><b>${e.date}</b> · ${bits}</span><b class="${et.flujo<0?'neg':''}">${$m(et.flujo)}</b>`;
    row.title = 'Tocar para editar';
    row.onclick = () => { editingId = e.id; draft = { ...freshDraft(), ...e, cats:new Set(e.cats || ['venta']) }; renderForm(); root.querySelector('.rd-scroll').scrollTo({top:0,behavior:'smooth'}); paintSave(); };
    s.append(row);
  }
  body.append(s);
}
function paintTotals() {
  const t = entryTotals(draft);
  const g = root?.querySelector('#rdGain');
  if (g) g.textContent = draft.watches ? `Ganancia: ${$m(t.bruta)} (${$m(draft.sale - draft.cost)} por reloj)` : '';
  const bar = root?.querySelector('.rd-bar-totals');
  if (bar) bar.innerHTML = `<span>Bruta <b>${$m(t.bruta)}</b></span><span>Operativa <b>${$m(t.operativa)}</b></span><span>Flujo <b class="${t.flujo<0?'neg':''}">${$m(t.flujo)}</b></span>`;
}
function paintSave() {
  const b = root?.querySelector('.rd-save'); if (!b) return;
  b.textContent = editingId ? 'Guardar cambios' : 'Guardar registro';
  root.querySelector('.rd-del').hidden = !editingId;
}
async function persist(entry) {
  saveStore(store);
  try { await rpc('kelo_registro_diario_upsert', { p_entry: entry }); synced = true; }
  catch { synced = false; }
  paintSync();
  document.dispatchEvent(new CustomEvent('kelo:cobros-registro', { detail: { entry, totals: periodTotals(store.entries,'dia') } }));
}
function paintSync() {
  const s = root?.querySelector('.rd-sync'); if (!s) return;
  s.textContent = synced ? '☁️ Sincronizado' : '📱 Guardado en este teléfono';
}
async function save() {
  const e = { id: editingId || ('rd-' + Date.now().toString(36)), date: editingId ? (store.entries.find(x=>x.id===editingId)?.date || todayKey()) : todayKey(),
    cats:[...draft.cats], product:draft.product, sale:draft.cats.has('venta')?draft.sale:0, cost:draft.cats.has('venta')?draft.cost:0,
    watches:draft.cats.has('venta')?draft.watches:0, boxPrice:draft.cats.has('cajas')?draft.boxPrice:0, boxes:draft.cats.has('cajas')?draft.boxes:0,
    ads:draft.cats.has('ads')?draft.ads:0, gas:draft.cats.has('gas')?draft.gas:0, food:draft.cats.has('food')?draft.food:0,
    tolls:draft.cats.has('tolls')?draft.tolls:0, loan:draft.cats.has('loan')?draft.loan:0, updatedAt:new Date().toISOString() };
  const t = entryTotals(e);
  if (!t.ventas && !t.inventario && !t.gastos && !t.deuda) { root.querySelector('.rd-hint').textContent = 'Toca una categoría y un importe primero.'; return; }
  if (editingId) store.entries = store.entries.map(x => x.id === editingId ? e : x); else store.entries.push(e);
  remember(store, e); editingId = null; draft = freshDraft(); draft.cats = new Set(); // nada preseleccionado: imposible duplicar la venta sin tocarla
  if (e.product) { draft.product = e.product; draft.sale = e.sale; draft.cost = e.cost; }
  renderForm(); paintSave(); await persist(e);
  const b = root.querySelector('.rd-save'); b.textContent = '✓ Guardado'; setTimeout(paintSave, 1400);
}

/** Abre la hoja de Cobros. Idempotente; crea el DOM la primera vez. */
export async function openRegistroDiario() {
  if (!root) {
    store = loadStore(); draft = freshDraft();
    root = el('div','rd-overlay'); root.setAttribute('role','dialog'); root.setAttribute('aria-label','Cobros, Registro Diario Rápido');
    root.innerHTML = `<div class="rd-sheet"><div class="rd-head">
      <div><h2>Cobros</h2><p>Registro Diario Rápido · <span class="rd-date"></span></p></div>
      <span class="rd-sync"></span><button type="button" class="rd-close" aria-label="Cerrar">✕</button></div>
      <div class="rd-scroll"><div class="rd-body"></div></div>
      <div class="rd-bar"><div class="rd-bar-totals"></div>
      <button type="button" class="rd-del" hidden>Borrar</button>
      <button type="button" class="rd-save">Guardar registro</button></div></div>`;
    document.body.append(root);
    root.querySelector('.rd-close').onclick = closeRegistroDiario;
    root.addEventListener('click', ev => { if (ev.target === root) closeRegistroDiario(); });
    root.querySelector('.rd-save').onclick = save;
    root.querySelector('.rd-del').onclick = async () => {
      const delId = editingId; store.entries = store.entries.filter(x => x.id !== delId); editingId = null; draft = freshDraft();
      renderForm(); paintSave(); saveStore(store);
      try { await rpc('kelo_registro_diario_delete', { p_id: delId }); } catch {}
    };
  }
  const fecha = new Date().toLocaleDateString('es-US',{weekday:'long',day:'numeric',month:'long'}); root.querySelector('.rd-date').textContent = fecha[0].toUpperCase() + fecha.slice(1);
  root.classList.add('open'); document.body.classList.add('rd-lock');
  renderForm(); paintSave(); paintSync();
  // Trae lo guardado en otros dispositivos si la migración ya está aplicada.
  try {
    const remote = await rpc('kelo_registro_diario_list', {});
    if (Array.isArray(remote)) {
      const byId = new Map(store.entries.map(e => [e.id, e]));
      for (const e of remote) if (!byId.has(e.id) || (e.updatedAt||'') > (byId.get(e.id).updatedAt||'')) byId.set(e.id, e);
      store.entries = [...byId.values()].sort((a,b) => (a.date+a.id).localeCompare(b.date+b.id));
      saveStore(store); synced = true; renderForm(); paintSync();
    }
  } catch { synced = false; paintSync(); }
}
export function closeRegistroDiario() { root?.classList.remove('open'); document.body.classList.remove('rd-lock'); }
/** Para métricas/inventario: totales del periodo sin abrir la UI. */
export const cobrosTotals = (period = 'dia') => periodTotals(loadStore().entries, period);
