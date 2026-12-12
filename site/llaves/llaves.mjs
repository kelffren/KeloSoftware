import { CONFIG, TIERS, tierById, goldPriceFor, earnedCostFor, accessLabel } from './config.mjs';
import * as E from './engine.mjs';

const LS = 'kelo-llaves-v1';
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
let state = E.deserialize(localStorage.getItem(LS) || '', Date.now());

// Sin semilla de demostración: el estado nace del motor (oro inicial de
// config) y crece con actividad real reportada por el juego. La
// persistencia es localStorage, sin autoridad de servidor (ver
// docs/KELO-FACTURACION-NO-FORZOSO.md).
const save = () => localStorage.setItem(LS, E.serialize(state));
const fmtGold = (n) => n.toLocaleString('es');
const fmtClock = (ms) => {
  const s = Math.ceil(ms / 1000);
  if (s >= 86400) return `${Math.floor(s / 86400)}d ${Math.floor(s % 86400 / 3600)}h`;
  if (s >= 3600) return `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; setTimeout(() => t.hidden = true, 3400); }

function accessText(now) {
  const lvl = E.accessLevel(state, now);
  if (state.subscriptionUntil > now) return '👑 Suscripción activa: sin reloj, sin ración.';
  if (state.activeKey) return `🔑 ${tierById(state.activeKey.tier).name} activa: app completa abierta.`;
  if (!state.trial.cutDone) return `🎁 Prueba inicial: llevas ${Math.floor(state.trial.activeMin)} min. Aprovecha.`;
  if (lvl === 'trabajo') return `🛠️ Modo trabajo: te quedan ${Math.max(0, CONFIG.workEntryMinPerDay - state.workMinUsed)} min gratis hoy.`;
  return '🔒 App completa cerrada. Gana una llave, cómprala con oro o desde $1.';
}

function render() {
  const now = Date.now();
  E.tick(state, now); save();
  $('goldN').textContent = fmtGold(state.gold);
  $('accessState').textContent = accessText(now);
  const p = E.progressInfo(state);
  $('progressLabel').textContent = `🔑 ${p.progressMin}/${p.costMin} min para tu próxima llave ganada`;
  $('progressFill').style.width = `${Math.min(100, p.progressMin / p.costMin * 100)}%`;
  $('progressHint').textContent = p.remainingMin > 0
    ? `Te faltan ${p.remainingMin} min de pelea de verdad. La llave abre la app completa 5 min.`
    : '¡Barra llena! Tu llave llega en cuanto haya hueco.';
  const rem = E.activeKeyRemainingMs(state, now);
  $('countdown').hidden = !state.activeKey;
  if (state.activeKey) $('countdownN').textContent = fmtClock(rem);
  renderInventory(now); renderShop();
}

function sourceLabel(k) {
  return { ganada: 'Ganada jugando · no se puede regalar', oro: 'Comprada con oro · se puede regalar', dolares: 'Comprada con dólares · solo tuya', paquete: 'Paquete · solo tuya' }[k.source];
}
function renderInventory(now) {
  const el = $('tab-inventario');
  if (!state.keys.length) {
    el.innerHTML = `<div class="empty">🔑<br>Todavía no tienes llaves.<br>Pelea para ganar la primera o pasa por la tienda.</div>`;
    return;
  }
  el.innerHTML = state.keys.map((k) => {
    const t = tierById(k.tier);
    const exp = k.expiresAt ? ` · caduca en ${fmtClock(k.expiresAt - now)}` : '';
    return `<div class="keyRow"><span class="ic">${t.icon}</span>
      <div class="grow"><b>${t.name}</b> · ${accessLabel(t.minutes)}<small>${sourceLabel(k)}${exp}</small></div>
      <button data-activate="${k.id}" ${state.activeKey ? 'disabled' : ''}>Activar</button></div>`;
  }).join('');
  el.querySelectorAll('[data-activate]').forEach((b) => b.onclick = () => confirmActivate(b.dataset.activate));
}

function renderShop() {
  const el = $('tab-tienda');
  const factorNote = state.usedCount > 0
    ? `<p class="muted">Tu nivel de uso encarece el oro (la próxima llave ganada cuesta ${earnedCostFor(state.usedCount)} min). Los dólares no suben.</p>` : '';
  el.innerHTML = factorNote + TIERS.map((t) => `
    <div class="keyRow"><span class="ic">${t.icon}</span>
      <div class="grow"><b>${t.name}</b> · ${accessLabel(t.minutes)}
      <small class="price">🪙 ${fmtGold(goldPriceFor(t.id, state.usedCount))} de oro · o $${t.usd.toFixed(2)}</small></div>
      <button data-buy-gold="${t.id}">Oro</button>
      <button data-buy-usd="${t.id}">$${t.usd.toFixed(2)}</button></div>`).join('') + `
    <div class="keyRow"><span class="ic">🎒</span>
      <div class="grow"><b>Paquete 5× Bronce</b><small class="price">5 llaves de 5 min · caducan a 30 días</small></div>
      <button data-buy-pack="1">$${CONFIG.pack.usd.toFixed(2)}</button></div>
    <p class="muted">Sistema de Facturación No Forzoso: nadie te obliga. Gánala jugando, págala con oro o desde $1.</p>`;
  el.querySelectorAll('[data-buy-gold]').forEach((b) => b.onclick = () => {
    try { const r = E.buyWithGold(state, Date.now(), b.dataset.buyGold); toast(`🔑 ${tierById(r.key.tier).name} acuñada. Oro quemado: ${fmtGold(r.price)}`); }
    catch (e) { toast(e.message); }
    render();
  });
  el.querySelectorAll('[data-buy-usd]').forEach((b) => b.onclick = () => dollarFlow(b.dataset.buyUsd));
  el.querySelector('[data-buy-pack]').onclick = () => dollarFlow('paquete');
}

function dollarFlow(what) {
  const link = CONFIG.checkout.stripeLinks[what];
  if (!link) {
    showModal(`<h2>Compra desde $1</h2><p class="sub">Esta vía se activa en cuanto esté el enlace de pago seguro. Todavía no se puede pagar y no te vamos a simular un cobro.</p>
      <p>Mientras tanto puedes <b>ganar tu llave jugando</b> o comprarla con oro. Nadie te obliga a nada.</p>
      <div class="row"><button class="primary" onclick="document.getElementById('modal').hidden=true">Entendido</button></div>`);
    return;
  }
  location.href = link; // retorno verificado acuña la llave (ver README)
}

function confirmActivate(keyId) {
  const k = state.keys.find((x) => x.id === keyId);
  const t = tierById(k.tier);
  const nextCost = earnedCostFor(state.usedCount + 1);
  showModal(`<h2>${t.icon} Activar ${t.name}</h2>
    <p class="sub">Tus ${accessLabel(t.minutes)} empiezan <b>ahora</b> y el reloj no se pausa.<br>
    O juegas o la pierdes. Es el mecanismo de presión interna.</p>
    <p>Al usarla, tu próxima llave ganada costará <b>${nextCost} min</b> de pelea.</p>
    <div class="row"><button id="cancelBtn">Ahora no</button>
    <button class="primary" id="goBtn">Estoy listo · 3, 2, 1…</button></div>`);
  $('cancelBtn').onclick = hideModal;
  $('goBtn').onclick = () => {
    try { E.activateKey(state, Date.now(), keyId, { confirmed: true }); toast('🔥 ¡Reloj corriendo! A jugar.'); }
    catch (e) { toast(e.message); }
    hideModal(); render();
  };
}

function showPaywall() {
  showModal(`<h2>¿Seguimos jugando?</h2>
    <p class="sub">Tú eliges cómo. Nadie te obliga a pagar: también puedes ganarla peleando.</p>
    <button class="offer best" id="offerTrial"><span class="grow"><span class="tag">LO MÁS INTELIGENTE</span><br>
      <b>7 días completos</b><small>App completa sin reloj. Después $30/mes, cancelas en un clic.</small></span>
      <span class="amt">$1</span></button>
    <button class="offer" id="offerKey"><span class="grow"><b>🔑 Llave de Bronce · 5 min</b>
      <small>Sin suscripción. Pagas tu rato y ya. El reloj corre al activarla.</small></span>
      <span class="amt">$1</span></button>
    <button class="offer" id="offerMonth"><span class="grow"><b>👑 Mes sin ración</b>
      <small>Sin reloj, sin barra, app completa siempre.</small></span>
      <span class="amt">$30</span></button>
    <button class="offer" id="offerEarn"><span class="grow"><b>⚔️ Ganarla jugando</b>
      <small>${E.progressInfo(state).remainingMin} min de pelea y la llave es tuya. Gratis.</small></span>
      <span class="amt">$0</span></button>`);
  $('offerTrial').onclick = () => dollarFlow('prueba');
  $('offerKey').onclick = () => dollarFlow('bronce');
  $('offerMonth').onclick = () => dollarFlow('suscripcion');
  $('offerEarn').onclick = hideModal;
}
function showModal(html) { $('modalCard').innerHTML = html; $('modal').hidden = false; }
function hideModal() { $('modal').hidden = true; }
$('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') hideModal(); });
$('paywallBtn').onclick = showPaywall;

document.querySelectorAll('#tabs button').forEach((b) => b.onclick = () => {
  document.querySelectorAll('#tabs button').forEach((x) => x.classList.toggle('on', x === b));
  ['inventario', 'tienda', 'ayuda'].forEach((t) => $('tab-' + t).hidden = t !== b.dataset.tab);
});

// Gancho de integración: el juego llama a esto con minutos reales de pelea
// (site/llaves/hook-time-rush.mjs lo hace desde Time Rush). Nada de simular
// minutos con un botón: la llave se gana peleando de verdad.
function reportQualityMinutes(minutes, correct) {
  const r = E.addQualityMinutes(state, Date.now(), minutes, { correct });
  if (r.granted) toast('🔑 ¡Llave de Bronce ganada! Caduca en 24 h.');
  if (E.trialCutDue(state, 'victoria-siguiente')) {
    E.applyTrialCut(state, Date.now());
    render(); showPaywall();
    return r;
  }
  render();
  return r;
}
// El botón de pelear lleva a Time Rush real; allí el gancho cuenta los
// minutos de calidad con aciertos de verdad.

let wasActive = !!state.activeKey;
setInterval(() => {
  const events = E.tick(state, Date.now());
  if (wasActive && !state.activeKey) { toast('⏰ Tu llave se quemó. ¿Otra?'); render(); showPaywall(); }
  wasActive = !!state.activeKey;
  if (state.activeKey) $('countdownN').textContent = fmtClock(E.activeKeyRemainingMs(state, Date.now()));
  if (events.length) render();
}, 500);

window.KeloLlaves = { get state() { return state; }, reportQualityMinutes, showPaywall, engine: E, config: CONFIG };
render();
if (params.get('vista') === 'paywall') showPaywall();
if (params.get('vista') === 'tienda') document.querySelector('[data-tab="tienda"]').click();
if (params.get('vista') === 'activar' && state.keys[0]) confirmActivate(state.keys[0].id);
