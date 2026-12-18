// KELO RPG · pantalla de personaje (cliente)
// ============================================================================
// Pinta personaje/inventario/forja/tienda/Zona de Maestría contra /rpg-api.
// El servidor manda: recompensas, probabilidades y puntos se calculan allí;
// este cliente jamás decide un premio. Regla de audio táctil del fundador:
// todo toque en un ejercicio suena en inglés; si no hay voz, aviso visible.
// ============================================================================

import { screenTablero } from './board.mjs?v=visual20';
import { screenJefes } from './boss-ui.mjs?v=arbol1';
import { screenEquipo } from './coop-ui.mjs?v=visual20';
import { screenMercado } from './market.mjs?v=visual20';
import { screenClan, screenCorona, screenTops } from './society.mjs?v=visual20';
import { screenMundo } from './world.mjs?v=visual20';
import { icon, chestSVG, skylineSVG } from './icons.mjs?v=visual20';
import { resolveApiBase } from '../academy/time-rush/api-base.mjs?v=lote1';
window.__keloIcons={icon,chestSVG,skylineSVG};

// Base de la API con lista blanca (?rpgapi= solo acepta Render, keloacademy.com o localhost).
const API = resolveApiBase(location.search, 'rpgapi');
const params = new URLSearchParams(location.search);
const TOKEN_KEY = 'kelo-rpg-token';
const screen = document.getElementById('screen');
const tabsEl = document.getElementById('tabs');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

let token = localStorage.getItem(TOKEN_KEY) || '';
let profile = null;
let config = null;
let tab = params.get('tab') || 'personaje';
let forgeItemId = null;
let forgeStoneKey = '';
let masteryWord = null;   // ficha abierta en Zona de Maestría
let exercise = null;      // ejercicio en curso
let exerciseBusy = false;

/** Voz en inglés al tocar (regla del fundador: sin fallos silenciosos). */
function speakEN(text) {
  const warn = document.getElementById('voiceWarn');
  try {
    if (!window.speechSynthesis || !text) throw new Error('sin voz');
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.92;
    u.onerror = () => { warn.hidden = false; };
    speechSynthesis.speak(u);
    warn.hidden = true;
  } catch {
    warn.hidden = false;
  }
}

async function api(path, { method = 'GET', body, timeoutMs = 12000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(API + path, {
      method,
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    if (e && e.name === 'AbortError') throw new Error('El servidor tardó demasiado en responder.');
    throw new Error('No se pudo contactar el servidor. Revisa tu conexión.');
  } finally { clearTimeout(t); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'El servidor no respondió. Inténtalo de nuevo.');
  if (data.profile) profile = data.profile;
  if (typeof data.persistent === 'boolean') {
    document.getElementById('persistWarn').hidden = data.persistent;
  }
  paintGold();
  window.dispatchEvent(new CustomEvent('kelo:api', { detail: { path, profile } }));
  return data;
}

function paintGold() {
  document.getElementById('goldChip').innerHTML = '<img class="k-ic-img" src="./assets/r7/ui/iconos/recurso-oro.webp" alt="">' + `<span>${profile ? profile.gold : '—'}</span>`;
}

function toast(msg) {
  document.querySelector('.rpg-toast')?.remove();
  const el = document.createElement('div');
  el.className = 'rpg-toast';
  el.textContent = msg;
  document.body.appendChild(el);
  window.dispatchEvent(new CustomEvent('kelo:toast', { detail: { msg } }));
  setTimeout(() => el.remove(), 4200);
}

// ---------------------------------------------------------------------------
// Pantallas
// ---------------------------------------------------------------------------

const SLOT_ICON = { casco: 'helmet', armadura: 'armor', espada: 'sword', botas: 'boots' };
// R8: ranura slim pintada por rareza (el objeto manda, velo oscuro dentro)
// + pieza pintada; el marco museo queda solo para retrato/modal.
const SLOT_ART = { casco: './assets/r8/ui/iconos/equipo-casco.webp',
  armadura: './assets/r7/objetos/armadura-pintada.webp',
  espada: './assets/r8/ui/iconos/equipo-espada.webp',
  botas: './assets/r7/ui/iconos/equipo-botas.webp' };
const slimSlot = (quality, inner, cls = '') =>
  `<span class="k-slim q-${quality} ${cls}" style="background-image:url(./assets/r8/ui/ranuras/ranura-${quality.replace('_', '-')}.webp)">${inner}</span>`;
function itemCard(item, { equipped = false, action = '' } = {}) {
  return `<button type="button" class="rpg-item q-${item.quality}${equipped ? ' rpg-equipped' : ''}"
    data-action="${action}" data-item="${item.id}" data-quality="${item.quality}" data-slot="${item.slot}">
    ${slimSlot(item.quality, `<img class="k-item-art" src="${SLOT_ART[item.slot] || SLOT_ART.espada}" alt="" loading="lazy">`)}
    <h4>${esc(item.name)} <span class="rpg-forge">+${item.forgeLevel}</span></h4>
    <p class="rpg-q q-${esc(item.quality)}">${esc(item.qualityName)} · ${esc(item.slotName)}</p>
    <p><img class="k-ic-img" src="./assets/r8/ui/iconos/piedra-vida.webp" alt=""> ${item.life} · ${icon('shield')} ${item.defense} · ${icon('star')} ${item.score}</p>
    <p>${icon('spark')} ${esc(item.specialName)} ${(item.specialValue * 100).toFixed(1)}%</p>
  </button>`;
}

function screenPersonaje() {
  const s = profile.score;
  const pct = s.nextAt ? Math.min(100, Math.round((s.score / s.nextAt) * 100)) : 100;
  const bySlot = {};
  for (const [slot, id] of Object.entries(profile.equipped)) {
    bySlot[slot] = profile.items.find((i) => i.id === id);
  }
  const equippedItems = Object.values(bySlot).filter(Boolean);
  const adv = Math.round((profile.coliseo?.advantage || 0) * 100);
  const orbit = ['casco', 'armadura', 'espada', 'botas'].map((slot, i) => {
    const it = bySlot[slot];
    if (!it) return '';
    return `<button type="button" class="k-orbit o${i + 1} q-${it.quality}" data-action="go-mochila"
      aria-label="${esc(it.name)}, ${esc(it.qualityName)}">${slimSlot(it.quality, `<img class="k-orbit-art" src="${SLOT_ART[slot]}" alt="">`, 'orbit')}
      ${it.forgeLevel ? `<span class="k-forge-badge">+${it.forgeLevel}</span>` : ''}
      <small>${esc(it.slotName)}</small></button>`;
  }).join('');
  // INTERFAZ FIEL (referencia del fundador 2026-12-11): plaza de Atenas
  // diurna a pantalla completa, Kelffren en guardia sobre el mosaico y la
  // interfaz azul/oro/greca en los bordes. Datos reales: nombre, rango,
  // vida de equipo (totals.life sobre el máximo 300 que ya usaba el HUD) y
  // Poder (score/nextAt). Misión, clan y NPC los rellena visual.mjs con
  // deriveObjective() y los agregados reales; la navegación inferior de 5
  // (Personaje/Aprender/Batalla/Clan/Mercado) vive en el dock de visual.mjs.
  const lifeNow = profile.totals?.life || 0;
  const lifePct = Math.min(100, Math.round((lifeNow / 300) * 100));
  const powerPct = s.nextAt ? Math.min(100, Math.round((s.score / s.nextAt) * 100)) : 100;
  const fiel = './assets/fiel/';
  screen.innerHTML = `
    <section class="k-world k-fiel" data-aura="${esc(s.aura)}" aria-label="Plaza de Atenas, tu mundo KELO">
      <img class="kf-bg" src="${fiel}fondo-atenas.webp" alt="" aria-hidden="true" fetchpriority="high">
      <div class="kf-hud">
        <img class="kf-hud-frame" src="${fiel}marco-hud.webp" alt="" aria-hidden="true">
        <button type="button" class="kf-portrait" data-khome-gem
          aria-label="Tu personaje ${esc(profile.name)}, nivel ${s.rank}. Abrir tu hoja">
          <img src="${fiel}kelffren-retrato.webp" alt="">
        </button>
        <span class="kf-hud-name">${esc(profile.name)}</span>
        <span class="kf-hud-lvl">Nv. ${s.rank}</span>
        <span class="kf-bar kf-bar-life" role="img"
          aria-label="Vida de tu equipo: ${lifeNow} de 300">
          <img class="kf-bar-art" src="${fiel}barra-vida.webp" alt="" style="clip-path:inset(0 ${100 - lifePct}% 0 0)">
          <img class="kf-bar-medal" src="${fiel}icono-corazon.webp" alt="" aria-hidden="true">
          <b>${lifeNow} / 300</b>
        </span>
        <span class="kf-bar kf-bar-power" role="img"
          aria-label="Poder de tu equipo: ${s.score}${s.nextAt ? ' de ' + s.nextAt + ' para la próxima aura' : ''}">
          <img class="kf-bar-art" src="${fiel}barra-energia.webp" alt="" style="clip-path:inset(0 ${100 - powerPct}% 0 0)">
          <img class="kf-bar-medal kf-bar-bolt" src="${fiel}icono-rayo.webp" alt="" aria-hidden="true">
          <b>${s.score}${s.nextAt ? ' / ' + s.nextAt : ''}</b>
        </span>
      </div>
      <button type="button" class="kf-minimap" data-kgo="mundo"
        aria-label="Minimapa de Atenas. Abrir KELO World, mapa de territorios">
        <img class="kf-minimap-art" src="${fiel}minimapa.webp" alt="">
        <span class="kf-zone">Atenas</span>
      </button>
      <section class="kf-mission" aria-label="Tu misión">
        <h2 id="kfMissionTitle">Tu siguiente paso</h2>
        <p id="kfMissionSub">Aprender → producir → vender → forjar → pelear</p>
        <button type="button" class="kf-go" id="kfMissionGo">Ir</button>
      </section>
      <nav class="kf-menu" aria-label="Menú del mundo">
        <button type="button" data-kgo="mochila" aria-label="Mochila">
          <img src="${fiel}icono-mochila.webp" alt=""><span>Mochila</span></button>
        <button type="button" data-ksheet="misiones" aria-label="Misiones">
          <img src="${fiel}icono-misiones.webp" alt=""><span>Misiones</span></button>
        <button type="button" data-kgo="forja" aria-label="Forja">
          <img src="${fiel}icono-forja.webp" alt=""><span>Forja</span></button>
      </nav>
      <img class="kf-npc-body npc-body-1" src="${fiel}npc-mariag.webp" alt="" aria-hidden="true">
      <img class="kf-npc-body npc-body-2" src="${fiel}npc-zeusbr.webp" alt="" aria-hidden="true">
      <img class="kf-npc-body npc-body-3" src="${fiel}npc-lobonorte.webp" alt="" aria-hidden="true">
      <img class="kf-merchant" src="${fiel}mercader.webp" alt="" aria-hidden="true">
      <img class="kf-cart-bubble" src="${fiel}burbuja-carrito.webp" alt="" aria-hidden="true">
      <span class="kf-plate kf-npc npc-1" data-npc="0"><b>MariaG</b><small>Nv. 12</small></span>
      <span class="kf-plate kf-npc npc-2" data-npc="1"><b>ZeusBR</b><small>Nv. 18</small></span>
      <span class="kf-plate kf-npc npc-3" data-npc="2"><b>LoboNorte</b><small>Nv. 9</small></span>
      <div class="kf-hero">
        <span class="kf-plate kf-plate-hero"><b>${esc(profile.name)}</b><small>Nv. ${s.rank}</small></span>
        <img class="k-hero-img kf-hero-img" src="${fiel}kelffren-guardia.webp"
          alt="Kelffren, tu personaje, en guardia sobre el mosaico de Atenas, aura ${esc(s.rankName)}">
      </div>
      <nav class="kf-hotbar" aria-label="Acciones rápidas">
        ${[['jefes','habilidad-espada','1','Pelear contra un jefe'],
           ['mundo','habilidad-escudo','2','Defender tu territorio en el mapa'],
           ['maestria','habilidad-rayo','3','Aprender: Zona de Maestría'],
           ['clan','habilidad-cura','4','Ayudar a tu clan']]
          .map(([tab,art,n,label]) => `<button type="button" data-kgo="${tab}"
            aria-label="${label}" title="${label}">
            <img src="${fiel}${art}.webp" alt=""><span class="kf-badge" aria-hidden="true">${n}</span>
          </button>`).join('')}
      </nav>
      <button type="button" class="kf-chat" data-kgo="clan" data-kscroll="Chat del clan"
        aria-label="Chat de tu clan">
        <img class="kf-chat-ic" src="${fiel}icono-chat.webp" alt="" aria-hidden="true">
        <span id="kfChatLabel">Clan</span>
        <img class="kf-chat-chev" src="${fiel}chevron-chat.webp" alt="" aria-hidden="true">
      </button>
    </section>
    <section class="rpg-card">
      <div class="k-score-plate in-card">
        <div class="k-score-num">${s.score}</div>
        <div class="k-score-lab">Poder de tu equipo</div>
        <div class="rpg-meter"><i style="width:${pct}%"></i></div>
        <p class="k-next">${s.nextAt ? `Próxima aura «${esc(s.nextName)}» a los ${s.nextAt}` : '¡Aura divina alcanzada!'}</p>
      </div>
      <div class="rpg-stats">
        <div class="rpg-stat"><b><img class="k-ic-img" src="./assets/r8/ui/iconos/piedra-vida.webp" alt=""> ${profile.totals.life}</b><small>vida de equipo</small></div>
        <div class="rpg-stat"><b>${icon('shield')} ${profile.totals.defense}</b><small>defensa</small></div>
        <div class="rpg-stat"><b><img class="k-ic-img" src="./assets/r8/ui/iconos/nav-aprender.webp" alt=""> ${profile.mastery.totalPoints}</b><small>maestría (${profile.mastery.wordsStarted}/721)</small></div>
      </div>
      <div class="k-board-totals">
        <span>Coliseo <b>+${adv}%</b></span>
        ${profile.society?.royalty?.title ? `<span><img class="k-ic-img" src="./assets/r8/objetos/corona-5-puntas.webp" alt=""> <b>${esc(profile.society.royalty.title)}</b> · ${profile.society.royalty.points} pts</span>` : ''}
        ${profile.specialization ? `<span>Rol: <b>${esc(profile.specialization.name)}</b></span>` : ''}
      </div>
      <details class="k-details"><summary>Detalles de tu poder</summary>
        <p class="rpg-hint">Ventaja total en el Coliseo: <b>+${adv}%</b> (techo +${Math.round((config?.maxAdvantage || 0.4) * 100)}%: tu inglés manda, el equipo acompaña).</p>
        ${profile.specialization ? `<p class="rpg-hint">Especialización: <b>${esc(profile.specialization.name)}</b> — ${esc(profile.specialization.desc)} Cambia tu equipamiento y cambias de rol, sin clases fijas.</p>` : ''}
        ${profile.mastery.attributes ? `<p class="rpg-hint">Atributos permanentes de maestría: ${Object.values(profile.mastery.attributes.byAttribute).map((a) => `${esc(a.name)} +${(a.value * 100).toFixed(1)}%`).join(' · ')} (cuentan en el Coliseo dentro del techo).</p>` : ''}
      </details>
    </section>
    <section class="rpg-card k-nextstep">
      <p class="k-eyebrow">Tu siguiente paso</p>
      <h2>Domina una palabra y sube tu aura</h2>
      <p class="rpg-hint">Cada palabra dominada suma maestría, produce unidades vendibles y acerca tu próxima aura.</p>
      <button type="button" class="rpg-btn" data-action="go-maestria">${icon('learn')} Zona de Maestría</button>
      <div class="k-shortcuts">
        <button type="button" class="rpg-btn secondary" data-action="coliseo">${icon('arena')} Coliseo 1v1</button>
        <button type="button" class="rpg-btn secondary" data-action="go-jefes">${icon('boss')} Jefes</button>
      </div>
    </section>
    <section class="rpg-card">
      <h2>${icon('swords')} Tu equipo</h2>
      <div class="rpg-slots">${equippedItems.map((i) => itemCard(i, { equipped: true })).join('')}</div>
      <p class="rpg-hint">El equipamiento solo se gana jugando (cofres en tus lecciones). Nunca se compra: ni con oro ni con dinero real.</p>
    </section>`;
}

function screenMochila() {
  const equippedIds = new Set(Object.values(profile.equipped));
  screen.innerHTML = `<section class="rpg-card"><h2>${icon('backpack')} Mochila (${profile.items.length})</h2>
    <p class="rpg-hint">Toca una pieza para compararla y equiparla.</p>
    <details class="k-how"><summary>¿Cómo funciona tu equipo?</summary><p class="rpg-hint">Cambiar de equipo cambia tu especialización: tanque, curador, atacante, protector o soporte, sin clases fijas. El marco es la rareza: común, poco común, raro, épico, legendario y mítico.</p></details>
    <div id="kCompare"></div>
    <div class="rpg-slots">${profile.items.map((i) => itemCard(i, { equipped: equippedIds.has(i.id), action: 'inspect' })).join('')}</div>
  </section>`;
}

function stoneOptions() {
  return Object.entries(profile.stones).filter(([, n]) => n > 0);
}

const STONE_BONUS = { comun: 0, poco_comun: 0.05, raro: 0.10, epico: 0.16 };
const STONE_ICON = { vida: 'stone-heart', defensa: 'stone-shield', poder: 'stone-star' };
function forgeChance(item, stoneKey) {
  const q = (stoneKey || '').split(':')[1] || 'comun';
  return Math.min(0.99, Math.max(0.15, 0.95 - 0.07 * (item?.forgeLevel || 0)) + (STONE_BONUS[q] || 0));
}
function screenForja() {
  const item = profile.items.find((i) => i.id === forgeItemId) || profile.items[0];
  forgeItemId = item?.id;
  const stones = stoneOptions();
  if (!stones.some(([k]) => k === forgeStoneKey)) forgeStoneKey = stones[0]?.[0] || '';
  const chance = Math.round(forgeChance(item, forgeStoneKey) * 100);
  const C = 2 * Math.PI * 50;
  screen.innerHTML = `<section class="rpg-card"><h2>${icon('hammer')} Forja</h2>
    <div class="k-piece-pick" role="group" aria-label="Elige la pieza a forjar">${profile.items.map((i) => `
      <button type="button" class="q-${i.quality}${i.id === forgeItemId ? ' on' : ''}" data-forge-item="${i.id}"
        aria-pressed="${i.id === forgeItemId}">${icon(SLOT_ICON[i.slot] || 'sword')}
        <span>${esc(i.slotName)} +${i.forgeLevel}</span><span>${esc(i.qualityName)}</span></button>`).join('')}
    </div>
    <div class="k-forge-stage" id="forgeStage">
      <div class="k-forge-main">
        ${item ? itemCard(item) : ''}
        <div class="k-forge-ring" role="img" aria-label="Probabilidad de éxito ${chance}%">
          <svg width="104" height="104" viewBox="0 0 118 118">
            <circle cx="59" cy="59" r="50" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="10"/>
            <circle id="forgeRingArc" cx="59" cy="59" r="50" fill="none" stroke="url(#k-gold)" stroke-width="10"
              stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - chance / 100)}"/>
          </svg>
          <div class="k-ring-num"><span><b id="forgeChance">${chance}%</b><br><small>éxito</small></span></div>
        </div>
      </div>
      <div class="k-anvil" aria-hidden="true"></div>
    </div>
    <div class="k-stone-pick" id="stonePick" role="group" aria-label="Elige la piedra">${stones.length ? stones.map(([key, n]) => {
      const [type, q] = key.split(':');
      return `<button type="button" class="q-${q}${key === forgeStoneKey ? ' on' : ''}" data-stone-pick="${key}"
        aria-pressed="${key === forgeStoneKey}">
        ${type === 'vida'
          ? slimSlot(q, '<img class="k-stone-art" src="./assets/r8/ui/iconos/piedra-vida.webp" alt="" loading="lazy">', 'mini')
          : icon(STONE_ICON[type] || 'stone-star')}<span>${esc(config?.stones?.typeNames?.[type] || type).replace('Piedra de ', '')}</span>
        <span>${esc(config?.qualityNames?.[q] || q)} · ×${n}</span></button>`;
    }).join('') : '<p class="rpg-hint">Sin piedras: gana cofres en tus lecciones o compra en la tienda.</p>'}</div>
    <button type="button" class="rpg-btn" data-action="forge" ${stones.length ? '' : 'disabled'}>${icon('hammer')} FORJAR</button>
    <p class="rpg-hint" id="forgeOut"></p>
    <details class="k-how"><summary>¿Cómo funciona la forja?</summary>
      <p class="rpg-hint">Piedra de <b>Poder</b>: sube el nivel (+1, +2…) y mejora vida, defensa y especial a la vez.
      <b>Vida</b> y <b>Defensa</b> suman solo su atributo. Si fallas, la piedra se destruye; 3 fallos seguidos
      bajan el nivel en uno. Tu equipo nunca se destruye ni cambia de calidad.</p></details>
  </section>`;
  document.querySelectorAll('[data-forge-item]').forEach((b) => b.addEventListener('click', () => {
    forgeItemId = b.dataset.forgeItem;
    screenForja();
  }));
  document.querySelectorAll('[data-stone-pick]').forEach((b) => b.addEventListener('click', () => {
    forgeStoneKey = b.dataset.stonePick;
    const pct = Math.round(forgeChance(item, forgeStoneKey) * 100);
    document.getElementById('forgeChance').textContent = pct + '%';
    document.getElementById('forgeRingArc').style.strokeDashoffset = String(C * (1 - pct / 100));
    document.querySelectorAll('[data-stone-pick]').forEach((x) => {
      x.classList.toggle('on', x.dataset.stonePick === forgeStoneKey);
      x.setAttribute('aria-pressed', String(x.dataset.stonePick === forgeStoneKey));
    });
  }));
}

function screenTienda() {
  const rows = [];
  for (const type of config.stones.types) {
    for (const quality of config.stones.qualities) {
      const key = `${type}:${quality}`;
      const price = config.stones.prices[type][quality];
      const have = profile.stones[key] || 0;
      const afford = profile.gold >= price;
      const qIdx = config.stones.qualities.indexOf(quality);
      rows.push(`<div class="rpg-shoprow q-${quality}">
        ${slimSlot(quality, type === 'vida'
          ? '<img class="k-stone-art" src="./assets/r8/ui/iconos/piedra-vida.webp" alt="" loading="lazy">'
          : icon(STONE_ICON[type] || 'stone-star'))}
        <span class="k-qpips" aria-hidden="true">${config.stones.qualities.map((_, i) =>
          `<i class="${i <= qIdx ? '' : 'off'}"></i>`).join('')}</span>
        <span style="flex:1;min-width:0"><b>${esc(config.stones.typeNames[type])}</b><br>
        <small style="color:var(--mut)">${esc(config.qualityNames[quality])} · tienes ${have}</small>
        ${afford ? `<br><span class="k-afford ok">Te alcanza</span>` : `<br><span class="k-afford no">Te faltan ${price - profile.gold}</span>`}</span>
        <button type="button" data-action="buy" data-stone="${key}" ${afford ? '' : 'disabled'}><img class="k-price-art" src="./assets/r7/ui/iconos/recurso-oro.webp" alt=""> ${price}</button>
      </div>`);
    }
  }
  screen.innerHTML = `<section class="rpg-card k-shop-card"><h2><img class="k-ic-img big" src="./assets/r8/ui/iconos/llave.webp" alt=""> Tienda de piedras</h2>
    <p class="rpg-hint">Piedras con el oro de estudiar. Tu oro: <b><img class="k-ic-img" src="./assets/r7/ui/iconos/recurso-oro.webp" alt=""> ${profile.gold}</b></p>
    <div class="k-shop-grid">${rows.join('')}</div>
    <details class="k-how"><summary>¿Qué se vende aquí?</summary><p class="rpg-hint">Solo piedras de forja. El equipamiento y el aura no tienen precio: se ganan jugando.</p></details>
  </section>
  <section class="rpg-card k-crown-mini"><h3><img class="k-ic-img big" src="./assets/r8/objetos/corona-5-puntas.webp" alt=""> Corona</h3>
    <p class="rpg-hint">Donado: <b><img class="k-ic-img" src="./assets/r7/ui/iconos/recurso-oro.webp" alt=""> ${profile.crownGold}</b> · donar oro da puntos de nobleza directos.</p>
    <button type="button" class="rpg-btn secondary" data-action="donate">Donar 50 de oro a la corona</button>
  </section>`;
}

async function screenMaestria() {
  if (masteryWord) return screenPalabra();
  screen.innerHTML = `<section class="rpg-card"><h2>${icon('book')} Zona de Maestría</h2>
    <p class="rpg-hint">Domina palabras en escenas de tu día. Empieza por la destacada.</p>
    <details class="k-how"><summary>¿Cómo funciona la maestría?</summary><p class="rpg-hint">Elige UNA de las 721 palabras. La dificultad se adapta a ti: si aciertas sube la exigencia, si fallas baja un escalón y te la re-enseñamos antes de preguntar otra vez.</p></details>
    <input class="rpg-input" id="wordSearch" type="search" placeholder="Busca: work, trabajo…" autocomplete="off">
    <div id="wordList"><p class="rpg-hint">Cargando palabras…</p></div>
  </section>`;
  const input = document.getElementById('wordSearch');
  let timer = null;
  const load = async () => {
    const data = await api(`/rpg-api/words?q=${encodeURIComponent(input.value.trim())}`);
    document.getElementById('wordList').innerHTML = data.words.map((w) => {
        const pts = w.progress?.points || 0;
        const pct = Math.min(100, pts);
        const C = 2 * Math.PI * 19;
        const st = pts >= 100 ? 4 : pts >= 60 ? 3 : pts >= 25 ? 2 : pts > 0 ? 1 : 0;
        const state = ['Sin empezar', 'Despertando', 'En camino', 'Casi tuya', 'Dominada'][st];
        const ringColor = ['#5E6B84', '#8FA8D8', '#3E8FE0', '#2EE6A8', '#FFD98A'][st];
        return `<button type="button" class="rpg-word st-${st}" data-action="word" data-rank="${w.rank}">
        <span class="k-ring-progress" aria-hidden="true"><svg width="46" height="46" viewBox="0 0 46 46">
          <circle cx="23" cy="23" r="19" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="5"/>
          <circle cx="23" cy="23" r="19" fill="none" stroke="${ringColor}" stroke-width="5"
            stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct / 100)}"/></svg>
          <span>${pts || ''}</span></span>
        <span style="flex:1;min-width:0"><b>${esc(w.word)}</b> <small>${esc(w.phonetic)} · ${esc(w.meaning)} · ${esc(w.zone)}</small></span>
        <span class="rpg-pts st-${st}">${state}</span>
      </button>`; }).join('') || '<div class="k-empty">' + icon('search') + '<p>Ninguna palabra coincide. Prueba con otra.</p></div>';
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(load, 250); });
  await load();
}

async function screenPalabra() {
  const { word, progress } = await api(`/rpg-api/mastery/${masteryWord}`);
  try{window.KeloArbolBus?.registrarVista(word.word,'KELO RPG')}catch(e){} // 🌳 verla la descubre
  screen.innerHTML = `<section class="rpg-card">
    <button type="button" class="k-back-link" data-action="back-words">‹ Las 721 palabras</button>
    <h2 class="k-word-hero" style="margin:10px 0 0">${esc(word.word)}</h2>
    <p class="rpg-hint">${esc(word.phonetic)} · <b>${esc(word.meaning)}</b> · zona ${esc(word.zone)} · #${word.rank} de 721</p>
    <p class="rpg-prompt">«${esc(word.phrase)}»<br><small class="k-warm-small">${esc(word.phraseEs)}</small></p>
    <button type="button" class="rpg-btn secondary" data-action="speak" data-text="${esc(word.phrase)}">${icon('sound')} Escuchar la escena</button>
    <div class="rpg-stats k-word-stats">
      <div class="rpg-stat"><b>${progress.points}</b><small>puntos</small></div>
      <div class="rpg-stat"><b>${progress.contextsDominated}</b><small>contextos</small></div>
      <div class="rpg-stat"><b>${esc(progress.stepName)}</b><small>escalón</small></div>
    </div>
    <div class="k-fill-ficha">${icon('word')}
      <div class="rpg-meter" role="img" aria-label="Dominio ${Math.min(100, progress.points)} de 100">
        <i style="width:${Math.min(100, progress.points)}%"></i></div>
      <b>${Math.min(100, progress.points)}/100</b></div>
    <p class="rpg-hint">Desbloquea <b>${esc(progress.attributeName)}</b> nivel ${progress.unlockLevel}/4${progress.nextUnlockAt ? ` · próximo desbloqueo a los ${progress.nextUnlockAt} puntos` : ' · ¡desbloqueo completo!'}</p>
    <div class="k-flow-row">
      <button type="button" class="rpg-btn secondary" data-action="sell-word" data-rank="${word.rank}">${icon('market')} Vender en el mercado</button>
      <button type="button" class="rpg-btn secondary" data-action="donate-word">${icon('banner')} Donar a mi clan</button>
    </div>
    <div id="exerciseZone">
      <button type="button" class="rpg-btn" data-action="exercise">${icon('target')} Practicar «${esc(word.word)}»</button>
    </div>
  </section>`;
}

async function nextExercise() {
  const zone = document.getElementById('exerciseZone');
  zone.innerHTML = '<p class="rpg-hint">Preparando tu ejercicio…</p>';
  const data = await api(`/rpg-api/mastery/${masteryWord}/exercise`, { method: 'POST', body: {} });
  exercise = data.exercise;
  const opts = exercise.options
    ? exercise.options.map((o) => `<button type="button" class="rpg-opt" data-action="answer" data-value="${esc(o)}">${esc(o)}</button>`).join('')
    : `<input class="rpg-input" id="freeAnswer" placeholder="Escribe la palabra en inglés" autocomplete="off">
       <button type="button" class="rpg-btn" data-action="answer-free">Comprobar</button>`;
  zone.innerHTML = `<p class="rpg-hint">Escalón: ${esc(exercise.kind)} · escena de ${esc(exercise.zone)}</p>
    <p class="rpg-prompt">${esc(exercise.prompt)}</p>
    <button type="button" class="rpg-btn secondary" data-action="speak" data-text="${esc(exercise.speak)}">${icon('sound')} Escuchar en inglés</button>
    ${opts}<div id="exFeedback"></div>`;
}

async function answerExercise(value, btn) {
  if (exerciseBusy || !exercise) return;
  exerciseBusy = true;
  speakEN(exercise.speak); // todo toque suena en inglés
  try {
    const data = await api(`/rpg-api/mastery/${masteryWord}/answer`, {
      method: 'POST', body: { exerciseId: exercise.id, answer: value },
    });
    const r = data.result;
    try{window.KeloArbolBus?.r.correct?window.KeloArbolBus.registrarAcierto(exercise.word,'KELO RPG'):window.KeloArbolBus.registrarFallo(exercise.word,'KELO RPG')}catch(e){} // 🌳 Zona de Maestría
    if (btn) btn.classList.add(r.correct ? 'ok' : 'bad');
    const fb = document.getElementById('exFeedback');
    fb.innerHTML = r.correct
      ? `<div class="rpg-feedback ok">¡Eso es! +${r.points} de maestría en «${esc(exercise.word)}». Llevas ${r.progress.points} puntos · escalón ${esc(r.progress.stepName)}.${r.production?.produced ? ` ¡Produjiste ${r.production.produced} unidad vendible! Véndela en el Mercado o consúmela en tu árbol.` : r.production ? ` Producción: ${r.production.progress}/${r.production.effort} hacia tu próxima unidad.` : ''}</div>`
      : `<div class="rpg-feedback bad">Casi. La respuesta era «${esc(r.answer)}».<br>
         <b>${esc(r.reteach.word)}</b> (${esc(r.reteach.phonetic)}) = ${esc(r.reteach.meaning)}.<br>
         «${esc(r.reteach.phrase)}» — ${esc(r.reteach.phraseEs)}<br>
         Bajamos un escalón para afianzarla: la próxima sale.</div>`;
    if (r.correct && r.production?.produced) {
      fb.innerHTML += `<div class="k-flow-row">
        <button type="button" class="rpg-btn" data-action="sell-word" data-rank="${masteryWord}">${icon('market')} Vender mi unidad</button>
        <button type="button" class="rpg-btn secondary" data-action="donate-word">${icon('banner')} Donarla al clan</button></div>`;
      window.dispatchEvent(new CustomEvent('kelo:produced', { detail: { rank: masteryWord, produced: r.production.produced } }));
    }
    fb.innerHTML += '<button type="button" class="rpg-btn" data-action="exercise">Siguiente ejercicio</button>';
    exercise = null;
  } catch (e) {
    toast(e.message);
  } finally {
    exerciseBusy = false;
  }
}

const ctx = {
  screen, api, esc, speakEN, toast,
  goWord: async (rank) => { tab = 'maestria'; masteryWord = Number(rank); await paint(); },
  refreshProfile: async () => { await api('/rpg-api/profile'); },
};
const SCREENS = {
  personaje: screenPersonaje, mochila: screenMochila, forja: screenForja,
  tienda: screenTienda, maestria: screenMaestria,
  tablero: () => screenTablero(ctx),
  jefes: () => screenJefes(ctx),
  equipo: () => screenEquipo(ctx),
  mercado: () => screenMercado(ctx),
  clan: () => screenClan(ctx),
  corona: () => screenCorona(ctx),
  tops: () => screenTops(ctx),
  mundo: () => screenMundo(ctx),
};

async function paint() {
  tabsEl.hidden = !profile;
  document.body.classList.toggle('k-crear', !profile);
  window.dispatchEvent(new CustomEvent('kelo:screen', { detail: { tab, profile } }));
  tabsEl.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  if (!profile) return screenCrear();
  await (SCREENS[tab] || screenPersonaje)();
}

function screenCrear() {
  // REGISTRO FIEL ronda 2 (visual22, correcciones del auditor sobre visual21): placa
  // mármol/oro KELO RPG, escena NYC en guerra al atardecer con Kelffren en
  // guardia vs esqueleto de capa roja, escudo PvP entre placas Equipo
  // (león) y Clanes (corona) y panel de mármol crema. Arte generado en
  // assets/registro; texto real HTML. Flujo intacto: nombre +
  // data-action="create" -> plaza de Atenas. Equipo/Clanes/PvP sin
  // personaje explican y llevan al nombre (sin callejón). «Inicia sesión»:
  // no existe login de cuenta RPG/academia (la identidad es el token de
  // este dispositivo; site/registro es vendedores Business OS), así que
  // explica eso con honestidad en vez de fingir un login.
  const savedName = localStorage.getItem('kelo-pvp-name') || '';
  const reg = './assets/registro/';
  document.body.classList.add('k-crear');
  screen.innerHTML = `<section class="kr" aria-label="Crea tu personaje KELO RPG">
    <div class="kr-scene">
      <img class="kr-scene-img" src="${reg}escena-nyc-guerra.webp" alt=""
        aria-hidden="true" fetchpriority="high">
      <a class="kr-back" href="../academy/time-rush/" aria-label="Volver a Time Rush">
        <img src="${reg}boton-volver.webp" alt=""></a>
      <div class="kr-placa" aria-hidden="true">
        <img src="${reg}placa-kelo-rpg.webp" alt="">
        <span class="kr-placa-k">K</span><span class="kr-placa-txt">KELO RPG</span>
      </div>
    </div>
    <div class="kr-franja">
      <img class="kr-band" src="${reg}franja-marmol.webp" alt="" aria-hidden="true">
      <button type="button" class="kr-side equipo" data-action="registro-info" data-info="equipo"
        aria-label="Equipo: se gana jugando, crea tu personaje primero">
        <img src="${reg}icono-equipo.webp" alt=""><span>Equipo</span></button>
      <button type="button" class="kr-pvp" data-action="registro-info" data-info="pvp"
        aria-label="PvP: se abre con tu personaje">
        <img src="${reg}escudo-pvp.webp" alt=""><span>P<span class="v">v</span>P</span></button>
      <button type="button" class="kr-side clanes" data-action="registro-info" data-info="clanes"
        aria-label="Clanes: te esperan en la plaza, crea tu personaje primero">
        <img src="${reg}icono-clanes.webp" alt=""><span>Clanes</span></button>
    </div>
    <div class="kr-panel">
      <h1 class="kr-title">Crea tu personaje</h1>
      <p class="kr-sub"><img src="${reg}libro-oro.webp" alt="">Aprende inglés jugando</p>
      <div class="kr-field">
        <img src="${reg}pluma-oro.webp" alt="" aria-hidden="true"><i aria-hidden="true"></i>
        <input id="heroName" maxlength="24" autocomplete="off"
          placeholder="Nombre de tu personaje" aria-label="Nombre de tu personaje"
          value="${esc(savedName)}">
      </div>
      <button type="button" class="kr-cta" data-action="create">Crear mi personaje</button>
      <p class="kr-login">¿Ya tienes cuenta?
        <button type="button" data-action="registro-info" data-info="login">Inicia sesión</button></p>
      <p class="kr-legal">Al crear tu personaje aceptas los <a href="../academy/legal/terminos.html">Términos</a> y la <a href="../academy/legal/privacidad.html">Privacidad</a> · <a href="../academy/legal/creditos.html">Créditos</a></p>
    </div>
  </section>`;
}
document.addEventListener('click', async (e) => {
  const tabBtn = e.target.closest('[data-tab]');
  if (tabBtn) { tab = tabBtn.dataset.tab; masteryWord = null; await paint(); return; }
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  try {
    if (action === 'registro-info') {
      const msgs = {
        equipo: 'Tu equipo se gana jugando: crea tu personaje y entra a la plaza.',
        clanes: 'Los clanes te esperan en la plaza: crea tu personaje primero.',
        pvp: 'El PvP se abre con tu personaje: pon tu nombre y créalo.',
        login: 'Sin contraseña: tu personaje vive en este dispositivo y entra solo. ¿Teléfono nuevo? Crea tu personaje con tu nombre.',
      };
      toast(msgs[btn.dataset.info] || msgs.pvp);
      document.getElementById('heroName')?.focus({ preventScroll: true });
    } else if (action === 'create') {
      const name = document.getElementById('heroName').value.trim() || 'Jugador KELO';
      const data = await api('/rpg-api/profile', { method: 'POST', body: { name } });
      token = data.token;
      localStorage.setItem(TOKEN_KEY, token);
      toast('¡Personaje creado! Kit común equipado y 100 de oro para empezar.');
      await paint();
    } else if (action === 'inspect') {
      const item = profile.items.find((i) => i.id === btn.dataset.item);
      const current = profile.items.find((i) => i.id === profile.equipped[item.slot]);
      const zone = document.getElementById('kCompare');
      if (zone && current && current.id !== item.id) {
        const d = (a, b) => a === b ? '<span>=</span>' : a > b
          ? `<span class="k-delta-up">▲ +${a - b}</span>` : `<span class="k-delta-down">▼ ${a - b}</span>`;
        zone.innerHTML = `<div class="k-compare">${itemCard(current, { equipped: true })}
          <span class="k-vs">VS<br>${d(item.score, current.score)}</span>${itemCard(item)}</div>
          <p class="rpg-hint">Vida ${d(item.life, current.life)} · Defensa ${d(item.defense, current.defense)} · Poder ${d(item.score, current.score)}</p>
          <button type="button" class="rpg-btn" data-action="equip" data-item="${item.id}" aria-label="Equipar ${esc(item.name)}">${icon('swords')} Equipar esta pieza</button>
          <div class="k-flow-row">
            <button type="button" class="rpg-btn secondary" data-action="go-forja">${icon('hammer')} Forjarla</button>
            <button type="button" class="rpg-btn secondary" data-action="go-jefes">${icon('boss')} Probarla</button>
          </div>`;
        zone.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } else if (zone) {
        zone.innerHTML = `<p class="rpg-hint">${icon('check')} Ya llevas puesta esta pieza.</p>`;
      }
    } else if (action === 'equip') {
      await api('/rpg-api/equip', { method: 'POST', body: { itemId: btn.dataset.item } });
      toast('Pieza equipada.');
      await paint();
    } else if (action === 'forge') {
      btn.disabled = true;
      const data = await api('/rpg-api/forge', { method: 'POST', body: { itemId: forgeItemId, stone: forgeStoneKey } });
      const f = data.forge;
      window.__keloVisual?.forgeResult(Boolean(f.success));
      if (f.success) try{window.KeloArbolBus?.desbloquearSiguientes(1,'KELO RPG','forja exitosa')}catch(e){} // 🌳 forjar enciende la siguiente palabra útil
      toast(f.success
        ? `¡Forja exitosa! ${f.item.name} ahora es +${f.item.forgeLevel}.`
        : `La piedra se rompió${f.dropped ? ' y la pieza bajó un nivel de forja' : ''}. El equipo sigue intacto.`);
      await new Promise((r) => setTimeout(r, 950));
      await paint();
    } else if (action === 'buy') {
      await api('/rpg-api/shop/buy', { method: 'POST', body: { stone: btn.dataset.stone } });
      toast('Piedra comprada con tu oro de estudio.');
      await paint();
    } else if (action === 'donate') {
      await api('/rpg-api/crown/donate', { method: 'POST', body: { amount: 50 } });
      toast('Donación registrada en la corona.');
      await paint();
    } else if (action === 'coliseo') {
      location.href = '../academy/time-rush/?coliseo=1';
    } else if (action === 'go-mochila') {
      tab = 'mochila'; await paint();
    } else if (action === 'go-maestria') {
      tab = 'maestria'; await paint();
    } else if (action === 'go-tablero') {
      tab = 'tablero'; await paint();
    } else if (action === 'go-jefes') {
      tab = 'jefes'; await paint();
    } else if (action === 'go-equipo') {
      tab = 'equipo'; await paint();
    } else if (action === 'go-mercado') {
      tab = 'mercado'; await paint();
    } else if (action === 'go-clan') {
      tab = 'clan'; await paint();
    } else if (action === 'go-corona') {
      tab = 'corona'; await paint();
    } else if (action === 'go-forja') {
      tab = 'forja'; await paint();
    } else if (action === 'go-tienda') {
      tab = 'tienda'; await paint();
    } else if (action === 'go-mochila') {
      tab = 'mochila'; await paint();
    } else if (action === 'sell-word') {
      window.__keloVisual?.sellWord?.(Number(btn.dataset.rank));
    } else if (action === 'donate-word') {
      window.__keloVisual?.goTab?.('clan', { scrollText: 'Tesoro y donaciones' });
    } else if (action === 'word') {
      masteryWord = Number(btn.dataset.rank);
      const data = await api(`/rpg-api/mastery/${masteryWord}`);
      speakEN(data.word.word);
      await screenPalabra();
    } else if (action === 'back-words') {
      masteryWord = null; await paint();
    } else if (action === 'speak') {
      speakEN(btn.dataset.text);
    } else if (action === 'exercise') {
      await nextExercise();
    } else if (action === 'answer') {
      await answerExercise(btn.dataset.value, btn);
    } else if (action === 'answer-free') {
      await answerExercise(document.getElementById('freeAnswer').value, null);
    }
  } catch (err) {
    if (/no se encontró/.test(err.message)) {
      token = ''; profile = null; localStorage.removeItem(TOKEN_KEY);
      await paint();
    }
    toast(err.message);
  }
});

// Puente para la capa visual R4 (HUD/misiones/avisos): solo lectura del
// perfil ya cargado + navegación por pestañas existentes. Sin mecánicas.
window.__keloRpg = {
  get profile() { return profile; },
  get tab() { return tab; },
  api,
  toast,
  goTab: async (next) => { tab = next; masteryWord = null; await paint(); },
  goWord: async (rank) => { tab = 'maestria'; masteryWord = Number(rank); await paint(); },
};

function pantallaDespertando(intentos) {
  document.body.classList.add('k-crear');
  screen.innerHTML = `<section class="kf-crear kf-estado" aria-label="El servidor está despertando">
    <img class="kf-bg" src="./assets/fiel/fondo-atenas.webp" alt="" aria-hidden="true">
    <div class="kf-crear-panel kf-estado-panel">
      <div class="kf-greca" aria-hidden="true"></div>
      <h1 class="kf-estado-title">El servidor está despertando</h1>
      <p class="kf-crear-pitch">Atenas tarda unos segundos en abrir sus puertas. Estamos llamando de nuevo… (intento ${intentos} de 3)</p>
    </div>
  </section>`;
}
function pantallaSinServidor(motivo) {
  document.body.classList.add('k-crear');
  screen.innerHTML = `<section class="kf-crear kf-estado" aria-label="Sin conexión con el servidor">
    <img class="kf-bg" src="./assets/fiel/fondo-atenas.webp" alt="" aria-hidden="true">
    <div class="kf-crear-panel kf-estado-panel">
      <div class="kf-greca" aria-hidden="true"></div>
      <h1 class="kf-estado-title">Atenas no respondió</h1>
      <p class="kf-crear-pitch">${motivo || 'No se pudo contactar el servidor.'} Tu progreso guardado no se ha perdido: está en el servidor y volverá en cuanto responda.</p>
      <button type="button" class="kf-crear-cta" id="kfReintentar">Reintentar</button>
    </div>
  </section>`;
  document.getElementById('kfReintentar').addEventListener('click', () => arranque());
}
async function arranque() {
  let ultimoError = null;
  for (let intento = 1; intento <= 3; intento++) {
    pantallaDespertando(intento);
    try {
      config = await api('/rpg-api/config');
      if (token) {
        try { await api('/rpg-api/profile'); }
        catch { token = ''; profile = null; localStorage.removeItem(TOKEN_KEY); }
      }
      await paint();
      return;
    } catch (e) { ultimoError = e; if (intento < 3) await new Promise(r => setTimeout(r, 2000 * intento)); }
  }
  pantallaSinServidor(ultimoError && ultimoError.message);
}
arranque();
