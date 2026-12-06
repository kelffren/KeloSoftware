// KELO Dark Connect login — glue between the page and the reusable engines. Read this first if you touch the login.
//  • Art + fog + light + entrance: mountDarkConnect() from shared/kelo-cinema (tokens in its tokens.js).
//  • Art files: shared/kelo-assets/src/cinema.js (KeloVisualAssets).
//  • Supabase pill and social buttons: real data from core/login-connection.js.
//  • Version footer: the real #keloRelease badge from pwa-update.js is MOVED into the login footer while the login is
//    visible and moved back afterwards — same element, same deploy data.
//  • Exit: when app.js hides #welcome after a successful sign-in, a short non-blocking veil plays (playExit).
// This file never submits, validates or stores credentials; app.js owns auth.
import { mountDarkConnect, playExit } from './shared/kelo-cinema/src/index.js';
import { BACKDROPS, CINEMA_BASE, backdropSources } from './shared/kelo-assets/src/cinema.js';
import { readAuthSettings, socialToShow, oauthUrl, CONNECTION_TEXT } from './core/login-connection.js';

const $ = id => document.getElementById(id);
const welcome = $('welcome');
let engines = null;

function mount() {
  if (engines || !welcome || welcome.hidden) return;
  engines = mountDarkConnect(welcome, { assetBase: CINEMA_BASE, backdrops: BACKDROPS, sources: backdropSources });
}
function unmount() { engines?.stop(); engines = null; }

// Supabase pill: checking → online / offline. Re-checked on network changes and every 60 s while the login is visible.
async function connection() {
  const pill = $('dcConn'), text = $('dcConnText');
  if (!pill || welcome.hidden) return;
  if (!navigator.onLine) { pill.dataset.state = 'offline'; text.textContent = CONNECTION_TEXT.offline; return; }
  const { state, external } = await readAuthSettings();
  pill.dataset.state = state; text.textContent = CONNECTION_TEXT[state];
  pill.setAttribute('aria-label', 'Supabase: ' + CONNECTION_TEXT[state]);
  const show = socialToShow(external);
  for (const b of document.querySelectorAll('#dcSocial [data-provider]')) {
    b.hidden = !show.includes(b.dataset.provider);
    b.onclick = () => location.assign(oauthUrl(b.dataset.provider, location.origin + location.pathname));
  }
  $('dcSocial').hidden = show.length === 0;
}

// Password visibility toggle (the eye in the "Clave de acceso" field).
function eye() {
  const btn = $('dcEye'), key = $('key');
  if (!btn || !key) return;
  btn.addEventListener('click', () => {
    const show = key.type === 'password';
    key.type = show ? 'text' : 'password';
    btn.setAttribute('aria-pressed', String(show));
    btn.setAttribute('aria-label', show ? 'Ocultar clave' : 'Mostrar clave');
    key.focus({ preventScroll: true });
  });
  // Never leave the clave visible after a submit.
  $('login')?.addEventListener('submit', () => { key.type = 'password'; btn.setAttribute('aria-pressed', 'false'); btn.setAttribute('aria-label', 'Mostrar clave'); }, true);
}

// Version footer: adopt pwa-update.js's #keloRelease while the login shows.
function footer() {
  const slot = $('dcFooter'), badge = $('keloRelease');
  if (!slot || !badge) return false;
  if (!welcome.hidden && badge.parentElement !== slot) slot.append(badge);
  if (welcome.hidden && badge.parentElement === slot) document.body.append(badge);
  return true;
}

if (welcome) {
  mount(); eye(); connection();
  if (!footer()) { const mo = new MutationObserver(() => { if (footer()) mo.disconnect(); }); mo.observe(document.body, { childList: true }); }
  addEventListener('online', connection); addEventListener('offline', connection);
  setInterval(() => { if (!document.hidden && !welcome.hidden) connection(); }, 60000);
  let wasHidden = welcome.hidden;
  new MutationObserver(() => {
    const hidden = welcome.hidden;
    if (hidden === wasHidden) return;
    wasHidden = hidden;
    footer();
    if (hidden) { const tier = engines?.perf.tier() || 'still'; unmount(); playExit({ tier, assetBase: CINEMA_BASE }); }
    else { mount(); connection(); }
  }).observe(welcome, { attributes: true, attributeFilter: ['hidden'] });
}
