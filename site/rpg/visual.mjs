// KELO RPG · Capa visual Rondas 1-2: navegación de 5 destinos, iconografía
// propia (traduce los emojis-icono del servidor a SVG de la casa), luz por
// lugar, aviso técnico discreto y feedback de juego. SOLO piel: no cambia
// mecánicas, contratos API ni balance; reutiliza las pestañas originales
// como motor de navegación (los enlaces ?tab= siguen funcionando).
import { icon, chestSVG, skylineSVG, emblemSVG, EMBLEM_SYMBOL } from './icons.mjs?v=visual10';

const DESTS = [
  { id: 'heroe', label: 'Héroe', ic: 'hero', tabs: [
    ['personaje', 'Perfil', 'hero'], ['mochila', 'Mochila', 'backpack'],
    ['forja', 'Forja', 'hammer'], ['tienda', 'Tienda', 'gemshop'],
    ['corona', 'Corona', 'crown'], ['tops', 'Tops', 'trophy']] },
  { id: 'aprender', label: 'Aprender', ic: 'learn', tabs: [
    ['maestria', 'Maestría', 'book'], ['tablero', 'Tablero', 'constellation']] },
  { id: 'pelear', label: 'Pelear', ic: 'swords', tabs: [
    ['jefes', 'Jefes', 'boss'], ['equipo', 'Equipo', 'team'],
    ['coliseo', 'Coliseo', 'arena'], ['mundo', 'Mundo', 'map']] },
  { id: 'mercado', label: 'Mercado', ic: 'market', tabs: [['mercado', 'Mercado', 'market']] },
  { id: 'clan', label: 'Clan', ic: 'banner', tabs: [
    ['clan', 'Clan', 'banner'], ['reliquias', 'Reliquias', 'sword'],
    ['expediciones', 'Expediciones', 'pickaxe']] },
];
const PLACE = { personaje: 'heroe', mochila: 'heroe', forja: 'heroe', tienda: 'heroe',
  maestria: 'aprender', tablero: 'aprender', jefes: 'pelear', equipo: 'pelear',
  mercado: 'mercado', clan: 'clan', corona: 'corona', tops: 'corona', mundo: 'mundo' };
const tabDest = (tab) => DESTS.find((d) => d.tabs.some(([t]) => t === tab)) || DESTS[0];
const lastTab = { heroe: 'personaje', aprender: 'maestria', pelear: 'jefes', mercado: 'mercado', clan: 'clan' };

// Emoji-icono (servidor/cliente) -> icono propio. El emblema que elige el
// jugador se conserva dentro de su escudo (ver protectEmblems).
const EMOJI_ICON = {
  '🪙': 'coin', '👑': 'crown', '📦': 'word', '❤️': 'heart', '❤': 'heart', '🛡️': 'shield', '🛡': 'shield',
  '⭐': 'star', '★': 'star', '✨': 'spark', '⚔️': 'swords', '⚔': 'swords', '🗡️': 'sword', '🗡': 'sword',
  '🏰': 'castle', '✅': 'check', '🔴': 'ruby', '🔵': 'sapphire', '🟢': 'emerald', '🟩': 'emerald', '🟦': 'sapphire',
  '📚': 'book', '🤝': 'team', '🔊': 'sound', '📜': 'scroll', '👹': 'boss', '💪': 'muscle', '🏆': 'trophy',
  '🗺️': 'map', '🗺': 'map', '🏳️': 'flag', '🏳': 'flag', '🌌': 'constellation', '📈': 'market', '🎒': 'backpack',
  '🔥': 'flame', '💥': 'boom', '🎬': 'camera', '🌳': 'tree', '🔨': 'hammer', '🪨': 'stone-star', '🎯': 'target',
  '🌟': 'star', '⛏️': 'pickaxe', '⛏': 'pickaxe', '💎': 'diamond', '🏴': 'blackflag', '☠️': 'skull', '☠': 'skull',
  '🗽': 'statue', '💡': 'spark', '🔁': 'refresh', '🌱': 'sprout', '🧱': 'brick', '🤖': 'robot', '💀': 'skull',
  '⛓️': 'chain', '⛓': 'chain', '🏗️': 'building', '🏗': 'building', '🎖️': 'medal', '🎖': 'medal', '🏟️': 'arena',
  '🏟': 'arena', '🌿': 'leaf-plus', '🔰': 'protect', '📶': 'signal', '🔎': 'search', '🌀': 'wind', '🎁': 'box',
  '💚': 'heart', '▶️': 'play', '▶': 'play', '🧾': 'receipt', '⚡': 'bolt', '🌙': 'moon', '🌴': 'palm',
  '💤': 'moon', '👥': 'people', '💬': 'chat', '⛔': 'warn', '📰': 'news', '⚠️': 'warn', '⚠': 'warn',
  '🧙': 'hero', '🚪': 'door', '🚇': 'subway', '💼': 'briefcase', '🏠': 'house', '🌨️': 'snow', '🌨': 'snow',
  '🪖': 'helmet', '🥾': 'boots', '🏫': 'school', '🏪': 'store', '🌾': 'wheat', '⚓': 'anchor', '🏅': 'medal',
  '🎩': 'crown', '🤴': 'crown', '🥊': 'glove', '🦁': 'lion', '🐺': 'wolf',
  '🦅': 'eagle', '🐉': 'dragon', '🏴‍☠️': 'blackflag', '🧾': 'receipt', '🟩': 'emerald', '🟦': 'sapphire',
};
const EMOJI_RE = /(\p{Extended_Pictographic}️?|★|▶️?|⛏️?|⚠️?)/gu;
const EMBLEMS = new Set(['🦁', '🐺', '🔥', '🦅', '🐉', '⚡', '🌙', '⭐', '🗽', '🌴']);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

function currentTab() {
  return $('.rpg-tabs button.on')?.dataset.tab
    || new URLSearchParams(location.search).get('tab') || 'personaje';
}
function goTab(tab) {
  if (tab === 'coliseo') { location.href = '../academy/time-rush/?coliseo=1'; return; }
  if (tab === 'reliquias' || tab === 'expediciones') {
    const target = tab === 'reliquias' ? 'reliquias' : 'Expediciones';
    const scroll = () => {
      const h = $$('#screen h2').find((x) => x.textContent.toLowerCase().includes(target.toLowerCase()));
      h?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    if (currentTab() !== 'clan') { $(`.rpg-tabs [data-tab="clan"]`)?.click(); setTimeout(scroll, 650); }
    else scroll();
    return;
  }
  $(`.rpg-tabs [data-tab="${tab}"]`)?.click();
}

// ---------- Navegación ÚNICA de 5 destinos (R7, orden fundador 17:41) ----------
// Una sola barra de juego sobre placa pintada: icono pintado en redondo
// verde (oro el activo) + etiqueta >=12,5px. La doble navegación murió:
// las secciones de cada lugar viven en la hoja del lugar, que se abre
// tocando el destino ya activo (como el menú de un MMORPG), y las acciones
// rápidas (Diarias/Crónica/Mapa/Cofres) viven dentro de esa misma hoja.
const nav = document.createElement('nav');
nav.className = 'k-nav'; nav.setAttribute('aria-label', 'Destinos del juego');
// R8: iconos nav R7B (silueta maciza) sobre el dock único de quintos exactos;
// la placa pintada NO manda la geometría: solo textura de fondo (cover).
const NAV_ART = { heroe: 'r7/ui/iconos/nav-heroe', aprender: 'r8/ui/iconos/nav-aprender',
  pelear: 'r8/ui/iconos/nav-pelear', mercado: 'r8/ui/iconos/nav-mercado',
  clan: 'r8/ui/iconos/nav-clan' };
nav.innerHTML = `<div class="k-nav-in">${DESTS.map((d) =>
  `<button type="button" data-dest="${d.id}" aria-label="${d.label}">
     <span class="k-nav-plate"><img class="k-nav-art nav-${d.id}" src="./assets/${NAV_ART[d.id]}.webp" alt=""></span>
     <span class="k-nav-lab">${d.label}</span></button>`).join('')}</div>`;
const dock = document.createElement('div');
dock.className = 'k-dock';
dock.append(nav);
document.body.append(dock);

// Icono pintado de cada sección en la hoja del lugar (40-56px).
// R8: ningún icono repetido dentro de la misma hoja (Corona = corona de
// 5 puntas pintada; Tienda = llave; Cofres = cofre; Diarias = rubí engastado).
const SECTION_ART = {
  personaje: 'r7/ui/iconos/nav-heroe', mochila: 'r7/ui/iconos/mochila', forja: 'r7/ui/iconos/forja',
  tienda: 'r8/ui/iconos/llave', corona: 'r8/objetos/corona-5-puntas', tops: 'r7/ui/iconos/trofeo',
  maestria: 'r8/ui/iconos/nav-aprender', tablero: 'r7/ui/iconos/especial-rayo',
  jefes: 'r8/ui/iconos/nav-pelear', equipo: 'r7/ui/iconos/accion-proteger',
  coliseo: 'r7/ui/iconos/accion-atacar', mundo: 'r8/mapa/medallon-propio-escudo',
  mercado: 'r8/ui/iconos/nav-mercado', clan: 'r8/ui/iconos/nav-clan',
  reliquias: 'r7/objetos/reliquia-espada-monumento', expediciones: 'r8/ui/iconos/recurso-esmeralda',
};
const QUICK_ART = [
  ['misiones', 'Diarias', 'r8/ui/iconos/recurso-rubi', 'data-ksheet="misiones"'],
  ['cronicas', 'Crónica', 'r7/ui/iconos/palabra-aa', 'data-ksheet="cronicas"'],
  ['mapa', 'Mapa', 'r7/ui/iconos/mapa', 'data-ksheet="mapa"'],
  ['cofres', 'Cofres', 'r7/ui/iconos/cofre', 'data-kgo="maestria"'],
];
// R9 · Resumen del héroe en la hoja: aquí viven recursos y equipo que
// salieron de la escena de la plaza; la hoja llena la pantalla con sentido.
function heroSummaryHtml() {
  const p = prof(); if (!p) return '';
  const sc = p.score || {};
  const gems = p.society?.gems || {};
  const gemTotal = (gems.rubi || 0) + (gems.zafiro || 0) + (gems.esmeralda || 0);
  const stones = Object.values(p.stones || {}).reduce((a, n) => a + n, 0);
  const SLOT_ART = { casco: 'r8/ui/iconos/equipo-casco', armadura: 'r7/objetos/armadura-pintada',
    espada: 'r8/ui/iconos/equipo-espada', botas: 'r7/ui/iconos/equipo-botas' };
  const equip = ['casco', 'armadura', 'espada', 'botas'].map((slot) => {
    const it = (p.items || []).find((i) => i.id === p.equipped?.[slot]);
    if (!it) return '';
    return `<button type="button" class="k-sheet-equip" data-kgo="mochila"
      aria-label="${escH(it.name)}, ${escH(it.qualityName || '')}">
      <img src="./assets/${SLOT_ART[slot]}.webp" alt="">
      ${it.forgeLevel ? `<b>+${it.forgeLevel}</b>` : ''}<span>${escH(it.slotName || slot)}</span></button>`;
  }).join('');
  const chip = (art, val, lab, tab) => `<button type="button" class="k-sheet-chip" data-kgo="${tab}"
    aria-label="${lab}: ${val}"><img src="./assets/${art}.webp" alt=""><b>${val}</b><span>${lab}</span></button>`;
  return `<section class="k-sheet-hero" aria-label="Resumen de tu héroe">
    <img class="k-sheet-hero-img" src="./assets/r7/heroe/kelffren-guardia.webp" alt="">
    <div class="k-sheet-hero-tx">
      <b>${escH(p.name || 'Kelffren')} · Nv ${sc.rank || 1}</b>
      <span>${escH(sc.rankName || '')} · Poder de tu equipo ${sc.score || 0}</span>
      <div class="k-sheet-res">
        ${chip('r7/ui/iconos/recurso-oro', p.gold ?? 0, 'oro', 'tienda')}
        ${chip('r7/ui/iconos/palabra-aa', p.economy?.totalUnits || 0, 'palabras', 'mercado')}
        ${chip('r8/ui/iconos/recurso-esmeralda', gemTotal, 'gemas', 'clan')}
        ${chip('r7/ui/iconos/forja', stones, 'piedras', 'forja')}
      </div>
    </div>
    ${equip ? `<div class="k-sheet-equip-row" aria-label="Tu equipo equipado">${equip}</div>` : ''}
  </section>`;
}
function openPlaceMenu(dest) {
  const tab = currentTab();
  const sections = dest.tabs.map(([t, label]) =>
    `<button type="button" class="k-place-btn${t === tab ? ' on' : ''}" data-kgo="${t}">
       <span class="k-place-plate"><img src="./assets/${SECTION_ART[t] || 'r7/ui/iconos/cofre'}.webp" alt=""></span>
       <span>${label}</span></button>`).join('');
  const quick = QUICK_ART.map(([, label, art, attr]) =>
    `<button type="button" class="k-place-btn quick" ${attr}>
       <span class="k-place-plate arcano"><img src="./assets/${art}.webp" alt=""></span>
       <span>${label}</span></button>`).join('');
  const obj = deriveObjective();
  const back = openSheet(dest.label, dest.ic,
    `${heroSummaryHtml()}
     <div class="k-place-grid">${sections}</div>
     ${obj && obj.tab ? `<button type="button" class="k-sheet-next" data-kgo="${obj.tab}"
       ${obj.scrollText ? `data-kscroll="${escH(obj.scrollText)}"` : ''}>
       <span class="k-notice-ic">${icon(obj.icon)}</span>
       <span class="k-notice-tx"><b>Tu siguiente paso: ${escH(obj.title)}</b><span>${escH(obj.sub)}</span></span>
       <span class="k-notice-go">Ir ›</span></button>` : ''}
     <h3 class="k-sheet-sub">Acciones rápidas</h3>
     <div class="k-place-grid quick">${quick}</div>`);
  back.querySelector('.k-game-sheet')?.classList.add('k-place-sheet');
  const headIc = back.querySelector('.k-sheet-head h2 .k-ic');
  if (headIc) headIc.outerHTML = `<img class="k-sheet-head-art" src="./assets/${NAV_ART[dest.id]}.webp" alt="">`;
}
nav.addEventListener('click', (e) => {
  const b = e.target.closest('[data-dest]'); if (!b) return;
  const dest = DESTS.find((d) => d.id === b.dataset.dest);
  // Tocar el destino donde ya estás abre su hoja de secciones.
  if (dest && tabDest(currentTab()).id === dest.id && !$('#tabs')?.hidden) openPlaceMenu(dest);
  else goTab(lastTab[b.dataset.dest]);
});

function paintNav() {
  const tab = currentTab();
  const dest = tabDest(tab);
  if (DESTS.some((d) => d.tabs.some(([t]) => t === tab))) lastTab[dest.id] = tab;
  document.body.dataset.place = PLACE[tab] || 'heroe';
  const hasProfile = !$('#tabs')?.hidden;
  const home = tab === 'personaje';
  document.body.classList.toggle('k-home', home && hasProfile);
  dock.style.display = hasProfile && !home ? '' : 'none';
  document.body.classList.remove('has-sub');
  $$('.k-nav [data-dest]').forEach((b) => {
    const on = b.dataset.dest === dest.id;
    b.classList.toggle('on', on);
    b.setAttribute('aria-current', on ? 'page' : 'false');
  });
}

// ---------- Aviso técnico: punto discreto + hoja ----------
const warn = $('#persistWarn');
const dot = document.createElement('button');
dot.type = 'button'; dot.className = 'k-notice-dot'; dot.hidden = true;
dot.setAttribute('aria-label', 'Aviso del servidor');
dot.innerHTML = icon('warn');
$('.rpg-top')?.insertBefore(dot, $('#goldChip'));
function paintDot() { dot.hidden = !warn || warn.hidden;
  document.body.classList.toggle('k-warn-on', !dot.hidden); }
dot.addEventListener('click', () => {
  const back = document.createElement('div');
  back.className = 'k-sheet-back';
  back.innerHTML = `<div class="k-sheet" role="dialog" aria-label="Aviso del servidor">
    <h2>${icon('k-seal')} Aviso del servidor</h2><p>${warn.textContent.replace(/^⚠️?\s*/, '')}</p>
    <button type="button" class="rpg-btn">Entendido, a jugar</button></div>`;
  back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('.rpg-btn')) back.remove(); });
  document.body.appendChild(back);
});
if (warn) new MutationObserver(paintDot).observe(warn, { attributes: true, attributeFilter: ['hidden'] });
// Aviso de voz: toast temporal que se va solo (nunca banda permanente).
const voiceWarn = $('#voiceWarn');
if (voiceWarn) {
  let voiceTimer = null;
  new MutationObserver(() => {
    if (!voiceWarn.hidden) {
      clearTimeout(voiceTimer);
      voiceTimer = setTimeout(() => { voiceWarn.hidden = true; refresh(); }, 4200);
      refresh();
    }
  }).observe(voiceWarn, { attributes: true, attributeFilter: ['hidden'] });
}

// Marca con sello K
const brand = $('.rpg-brand');
if (brand && !brand.querySelector('.k-ic')) brand.innerHTML = icon('k-seal') + brand.innerHTML;

// ---------- Emblema elegido por el jugador: se conserva en su escudo ----------
function protectEmblems(root) {
  $$('.rpg-avatar', root).forEach((av) => {
    if (av.dataset.kDone) return;
    const txt = av.textContent.trim();
    if (EMBLEMS.has(txt)) {
      av.dataset.kDone = '1';
      let prefs = {};
      try { prefs = JSON.parse(localStorage.getItem('kelo-clan-banner') || '{}'); } catch { prefs = {}; }
      const EMBLEM_ART = { lion: 'r8/ui/iconos/nav-clan', wolf: 'r8/mapa/medallon-propio-escudo',
        flame: 'r7/ui/iconos/especial-llama', eagle: 'r8/ui/iconos/pluma-fenix-verde',
        dragon: 'r7/ui/iconos/especial-rayo', bolt: 'r7/ui/iconos/especial-rayo',
        moon: 'r7/ui/iconos/mapa', star: 'r7/ui/iconos/trofeo',
        statue: 'r8/mapa/medallon-capital-corona', palm: 'r7/ui/iconos/cofre' };
      const sym = EMBLEM_SYMBOL[txt] || 'lion';
      av.outerHTML = `<div class="k-emblem-shield" style="--bc:${prefs.color || '#263D30'}">
        <img class="k-emblem-painted" src="./assets/${EMBLEM_ART[sym] || EMBLEM_ART.lion}.webp" alt="Emblema del clan"></div>`;
    }
  });
  // En filas de clan/mundo el emblema elegido se queda como está.
  $$('.f5-row .f5-main, .f6-row > span:first-child', root).forEach((el) => {
    if (el.dataset.kEmb) return;
    const first = el.firstChild;
    if (first?.nodeType === 3) {
      const m = first.textContent.match(/^\s*(\p{Extended_Pictographic}️?)/u);
      if (m && EMBLEMS.has(m[1].replace('️', '')) && /\[[A-Z]{2,}\]/.test(el.textContent)) {
        el.dataset.kEmb = '1';
        const span = document.createElement('span');
        span.className = 'k-keep';
        span.innerHTML = icon(EMBLEM_SYMBOL[m[1].replace('️', '')] || 'shield-emblem');
        first.textContent = first.textContent.slice(m[0].length);
        el.insertBefore(span, first);
      }
    }
  });
}

// ---------- Traductor emoji -> icono propio ----------
function swapEmojis(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => {
      if (!EMOJI_RE.test(n.textContent)) return NodeFilter.FILTER_REJECT;
      EMOJI_RE.lastIndex = 0;
      const p = n.parentElement;
      if (!p || p.closest('script,style,textarea,input,select,option,.k-keep,.k-emblem-emoji,svg')) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const frag = document.createDocumentFragment();
    let last = 0;
    for (const m of node.textContent.matchAll(EMOJI_RE)) {
      frag.append(node.textContent.slice(last, m.index));
      const name = EMOJI_ICON[m[0]] || EMOJI_ICON[m[0].replace('️', '')] || 'spark';
      const PAINTED = { heart: 'r8/ui/iconos/piedra-vida', crown: 'r8/objetos/corona-5-puntas',
        ruby: 'r8/ui/iconos/recurso-rubi', sapphire: 'r8/ui/iconos/recurso-zafiro',
        emerald: 'r8/ui/iconos/recurso-esmeralda', coin: 'r7/ui/iconos/recurso-oro',
        diamond: 'r8/ui/iconos/recurso-zafiro', gemshop: 'r8/ui/iconos/llave',
        sword: 'r8/ui/iconos/equipo-espada', helmet: 'r8/ui/iconos/equipo-casco' };
      const tpl = document.createElement('template');
      tpl.innerHTML = PAINTED[name]
        ? `<img class="k-ic-img" src="./assets/${PAINTED[name]}.webp" alt="" aria-hidden="true">`
        : icon(name);
      frag.append(tpl.content.firstChild);
      last = m.index + m[0].length;
    }
    frag.append(node.textContent.slice(last));
    node.replaceWith(frag);
  }
}

// ---------- Mejoras por pantalla (solo presentación) ----------
function enhance(root) {
  // Cofre de recompensa: arte propio + ceremonia al tocar
  $$('.f2-reward, .f2-result', root).forEach((el) => {
    if (el.dataset.kChest || !/cofre/i.test(el.textContent)) return;
    const ic = el.querySelector('.f2-reward-ic, .f2-result-ic');
    if (!ic) return;
    el.dataset.kChest = '1';
    ic.innerHTML = '<img class="k-chest-art" src="./assets/cofre/cofre-listo.svg" alt="Cofre listo para abrir">';
    el.classList.add('k-chest-card');
    el.style.cursor = 'pointer';
    el.title = 'Toca para abrir el cofre';
    el.addEventListener('click', () => ceremony(el));
  });
  // Amenaza: la pinta boss-ui una sola vez (R3, sin duplicado).
  // Barras de vida: daño fantasma
  $$('.f2-hp', root).forEach((bar) => {
    if (bar.dataset.kGhost) return;
    bar.dataset.kGhost = '1';
    const fill = bar.querySelector('i');
    if (!fill) return;
    const ghost = document.createElement('span');
    ghost.className = 'k-ghost'; ghost.style.width = fill.style.width || '100%';
    bar.prepend(ghost);
    let prev = parseFloat(fill.style.width) || 100;
    new MutationObserver(() => {
      const now = parseFloat(fill.style.width) || 0;
      if (now < prev) {
        ghost.style.width = prev + '%';
        requestAnimationFrame(() => { ghost.style.width = now + '%'; });
        floatDamage(bar, prev - now);
      } else ghost.style.width = now + '%';
      prev = now;
    }).observe(fill, { attributes: true, attributeFilter: ['style'] });
  });
  // Mercado: explicación plegable, precio héroe, sparkline, profundidad
  const marketCard = $$('.rpg-card', root).find((c) => /Mercado de palabras/.test(c.querySelector('h2')?.textContent || ''));
  if (marketCard && !marketCard.dataset.kFold) {
    marketCard.dataset.kFold = '1';
    const hints = $$(':scope > .rpg-hint', marketCard);
    if (hints.length > 1) {
      const det = document.createElement('details');
      det.className = 'k-how';
      det.innerHTML = '<summary>¿Cómo funciona el mercado?</summary>';
      hints.slice(0, -1).forEach((h) => det.appendChild(h));
      marketCard.insertBefore(det, hints[hints.length - 1]);
    }
  }
  const wordCard = $('#f4Word', root);
  if (wordCard && !wordCard.dataset.kSpark) {
    wordCard.dataset.kSpark = '1';
    const prices = $$('.f4-chip', wordCard).map((c) => Number(c.textContent.replace(/[^\d.]/g, ''))).filter(Boolean);
    const quote = wordCard.querySelector('.f4-quote');
    const last = quote?.querySelector('b')?.textContent;
    if (quote && last && last !== '—') {
      const hero = document.createElement('div');
      const ref = Number(quote.children[1]?.querySelector('b')?.textContent);
      const cur = Number(last);
      const varHtml = ref && cur !== ref
        ? ` <span class="${cur > ref ? 'k-var-up' : 'k-var-down'}">${cur > ref ? '▲' : '▼'} ${Math.abs(Math.round((cur / ref - 1) * 100))}% vs referencia</span>` : '';
      hero.innerHTML = `<div class="k-price-hero"><img class="k-ic-img big" src="./assets/r7/ui/iconos/recurso-oro.webp" alt=""> ${last}</div>
        <p class="rpg-hint" style="margin:2px 0 0">último precio${varHtml}</p>`;
      wordCard.insertBefore(hero, quote);
    }
    if (quote && prices.length > 1) {
      const min = Math.min(...prices), max = Math.max(...prices), range = max - min || 1;
      const pts = prices.map((p, i) => `${(i / (prices.length - 1)) * 340},${56 - ((p - min) / range) * 46}`).join(' ');
      const up = prices[prices.length - 1] >= prices[0];
      const svg = document.createElement('div');
      svg.innerHTML = `<svg class="k-spark" viewBox="0 0 340 64" preserveAspectRatio="none" aria-hidden="true">
        <g stroke="rgba(90,58,20,.35)" stroke-width="1" stroke-dasharray="3 4"><line x1="2" y1="18" x2="338" y2="18"/><line x1="2" y1="38" x2="338" y2="38"/><line x1="2" y1="56" x2="338" y2="56"/></g>
        <polyline points="0,64 ${pts} 340,64" fill="${up ? 'rgba(122,78,12,.20)' : 'rgba(122,30,44,.18)'}" stroke="none"/>
        <polyline points="${pts}" fill="none" stroke="${up ? '#4A2E0C' : '#6E1428'}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
      wordCard.insertBefore(svg.firstChild, quote);
    }
    const qtys = $$('.f4-book-row', wordCard).map((r) => Number(r.textContent.match(/×\s*(\d+)/)?.[1] || 0));
    const maxQ = Math.max(...qtys, 1);
    $$('.f4-book-row', wordCard).forEach((row, i) => {
      const d = document.createElement('span');
      d.className = 'k-depth'; d.style.width = `${(qtys[i] / maxQ) * 62}%`;
      row.appendChild(d);
      if (/🔴|Venta/.test(row.textContent) || i >= qtys.length / 2) row.classList.add('k-ask');
    });
  }
  // Clan: estandarte con skyline; reliquias monumento con engastes
  $$('.rpg-card.rpg-hero', root).forEach((card) => {
    if (card.dataset.kBanner || !card.querySelector('.k-emblem-shield')) return;
    card.dataset.kBanner = '1';
    card.classList.add('k-banner-scene');
    card.insertAdjacentHTML('afterbegin', skylineSVG());
  });
  // Equipo/mazmorras y jefes: tarjetas-lugar; código de sala grande
  $$('.rpg-card', root).forEach((card) => {
    const h = card.querySelector('h2,h3')?.textContent || '';
    if (/mazmorra|subway|bodega|torre/i.test(h)) card.classList.add('k-place-card');
    if (/^Sala\s+[A-Z0-9]{4,}/.test(h.trim()) && !card.dataset.kCode) {
      card.dataset.kCode = '1';
      const code = h.trim().replace(/^Sala\s+/, '');
      const div = document.createElement('div');
      div.className = 'k-room-code'; div.textContent = code;
      card.querySelector('h2,h3').after(div);
    }
  });
  // Partículas del aura en la escena héroe
  const canvas = $('.k-particles', root);
  if (canvas && !canvas.dataset.kRun && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    canvas.dataset.kRun = '1';
    runParticles(canvas);
  }
  // Subida de aura: celebración si el rango subió desde la última visita
  const rankEl = $('.k-scene .rpg-rank', root);
  const rank = Number(rankEl?.textContent.match(/Rango\s*(\d)/)?.[1] || 0);
  if (rank) {
    const prev = Number(localStorage.getItem('kelo-rpg-rank') || 0);
    if (prev && rank > prev && !sessionStorage.getItem('kelo-rpg-levelup')) {
      sessionStorage.setItem('kelo-rpg-levelup', '1');
      levelUp(rank);
    }
    localStorage.setItem('kelo-rpg-rank', String(rank));
  }
}

function floatDamage(bar, pctLost) {
  const host = bar.closest('.f2-arena, .rpg-card') || bar.parentElement;
  if (!host) return;
  host.style.position = host.style.position || 'relative';
  const label = bar.previousElementSibling?.textContent || '';
  const max = Number(label.match(/\/\s*([\d.]+)/)?.[1]?.replace(/\./g, '') || 0);
  const dmg = max ? Math.round((pctLost / 100) * max) : Math.round(pctLost);
  const el = document.createElement('div');
  el.className = 'k-dmg-float' + (bar.classList.contains('f2-hp-player') ? ' hurt' : '');
  el.textContent = `-${dmg}`;
  el.style.left = `${38 + Math.random() * 24}%`;
  el.style.top = bar.classList.contains('f2-hp-player') ? '46%' : '18%';
  host.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

function parseRewards(sourceEl, given) {
  if (Array.isArray(given) && given.length) return given;
  const attr = sourceEl?.dataset?.rewards;
  if (attr) {
    try { const parsed = JSON.parse(attr); if (Array.isArray(parsed) && parsed.length) return parsed; }
    catch { /* sigue con el texto */ }
  }
  const text = (sourceEl?.textContent || '').replace(/\s+/g, ' ');
  const out = [];
  const gold = text.match(/\+?(\d[\d.]*)\s*(?:de\s*)?oro/i);
  if (gold) out.push({ icon: 'coin', amount: `+${gold[1]}`, label: 'oro' });
  for (const [re, ic, label] of [[/rub[ií]/i, 'ruby', 'rubí'], [/zafiro/i, 'sapphire', 'zafiro'],
      [/esmeralda/i, 'emerald', 'esmeralda'], [/piedra/i, 'stone-star', 'piedra de forja']]) {
    const m = text.match(new RegExp(`(\\d+)\\s*(?:x\\s*)?${re.source}`, 'i'));
    if (m) out.push({ icon: ic, amount: `×${m[1]}`, label });
    else if (re.test(text) && ic !== 'stone-star') out.push({ icon: ic, amount: '×1', label });
  }
  if (!out.length) out.push({ icon: 'coin', amount: '¡Tuyo!', label: 'recompensa de tus lecciones' });
  return out.slice(0, 4);
}

function ceremony(sourceEl, givenRewards) {
  document.querySelector('.k-ceremony')?.remove();
  const back = document.createElement('div');
  back.className = 'k-ceremony';
  const colors = ['#F5B544', '#FFD98A', '#2EE6A8', '#12805C', '#FFE3A3'];
  const confetti = Array.from({ length: 42 }, (_, i) =>
    `<i style="left:${(i * 23) % 100}%;background:${colors[i % colors.length]};animation-delay:${(i % 9) * 0.07}s"></i>`).join('');
  const rewards = parseRewards(sourceEl, givenRewards);
  const chips = rewards.map((r, i) => {
    const amt = String(r.amount || '').replace(/[<>&"]/g, '');
    const num = Number(amt.replace(/[^\d.]/g, ''));
    const prefix = amt.startsWith('+') ? '+' : amt.startsWith('×') ? '×' : '';
    return `<div class="k-reward-chip" style="animation-delay:${0.15 + i * 0.16}s">
    ${icon(r.icon || 'coin')}<b data-count="${Number.isFinite(num) ? num : ''}" data-prefix="${prefix}">${amt}</b>
    <small>${String(r.label || '').replace(/[<>&"]/g, '')}</small></div>`;
  }).join('');
  // Cofre cerrado honesto (R5): sin confeti, sin recompensas y sin
  // «equipar» hasta que el jugador lo abre.
  back.innerHTML = `<div class="k-confetti" hidden>${confetti}</div>
    <div class="k-ceremony-in"><img class="k-chest-art big" src="./assets/cofre/cofre-cerrado.svg" alt="Cofre cerrado">
      <h2>Tu cofre está cerrado</h2>
      <p class="rpg-hint k-ceremony-hint">Lo ganaste jugando. Ábrelo para ver qué trae.</p>
      <div class="k-rewards-row" hidden>${chips}</div>
      <button type="button" class="rpg-btn" data-ceremony-open>${icon('box')} Abrir el cofre</button>
      <button type="button" class="rpg-btn secondary" data-ceremony-close>${icon('check')} Ahora no</button></div>`;
  let opened = false;
  const openChest = () => {
    if (opened) return; opened = true;
    const c0 = back.querySelector('.k-chest-art');
    if (c0) { c0.src = './assets/cofre/cofre-abriendose.svg'; c0.alt = 'Cofre abriéndose'; }
    const h = back.querySelector('h2'); if (h) h.textContent = 'Abriendo…';
    back.querySelector('[data-ceremony-open]')?.remove();
    back.querySelector('.k-ceremony-hint')?.remove();
    setTimeout(() => {
      const c = back.querySelector('.k-chest-art');
      if (c) { c.src = './assets/cofre/cofre-abierto.svg'; c.alt = 'Cofre abierto'; }
      if (h) h.textContent = '¡Cofre abierto!';
      back.querySelector('.k-confetti')?.removeAttribute('hidden');
      back.querySelector('.k-rewards-row')?.removeAttribute('hidden');
      const close = back.querySelector('[data-ceremony-close]');
      if (close) {
        close.insertAdjacentHTML('beforebegin',
          `<button type="button" class="rpg-btn" data-ceremony-equip>${icon('backpack')} Equipar lo ganado</button>`);
        close.innerHTML = `${icon('check')} A seguir jugando`;
      }
      back.querySelectorAll('[data-count]').forEach((el, i) => {
        const target = Number(el.dataset.count);
        if (!target) return;
        const t0 = performance.now() + i * 160;
        const tick = (t) => {
          const k = Math.max(0, Math.min(1, (t - t0) / 650));
          el.textContent = el.dataset.prefix + Math.round(target * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      if (navigator.vibrate) navigator.vibrate(18);
    }, 620);
  };
  back.addEventListener('click', (e) => {
    if (!opened && (e.target.closest('[data-ceremony-open]') || e.target.closest('.k-chest-art'))) {
      openChest(); return;
    }
    if (e.target.closest('[data-ceremony-equip]')) {
      back.remove(); window.__keloVisual?.goTab?.('mochila'); return;
    }
    if (e.target === back || e.target.closest('[data-ceremony-close]')) back.remove();
  });
  document.body.appendChild(back);
  return back;
}

// Feedback de forja y subida (motion con función, corrección 12)
function forgeResult(success) {
  const stage = document.querySelector('#forgeStage, .k-forge-stage');
  if (!stage) return;
  stage.style.position = 'relative';
  stage.classList.remove('k-forge-flash', 'k-forge-crack');
  void stage.offsetWidth;
  stage.classList.add(success ? 'k-forge-flash' : 'k-forge-crack');
  if (!success) {
    const crack = document.createElement('div');
    crack.className = 'k-crack'; crack.setAttribute('aria-hidden', 'true');
    crack.innerHTML = `<div class="k-broken-stone">${icon('stone-star')}</div><svg viewBox="0 0 120 120"><path d="M60 6 50 34l16 12-12 20 14 16-10 32" fill="none" stroke="#0A0F24" stroke-width="5" stroke-linejoin="round"/><path d="M50 34 30 44M66 46l20-6M54 66l-22 8M68 82l20 10" fill="none" stroke="#0A0F24" stroke-width="4" stroke-linecap="round"/></svg>`;
    stage.appendChild(crack);
    setTimeout(() => crack.remove(), 1300);
  }
  if (success) {
    const sparks = document.createElement('div');
    sparks.className = 'k-sparks'; sparks.setAttribute('aria-hidden', 'true');
    sparks.innerHTML = Array.from({ length: 14 }, (_, i) =>
      `<i style="--a:${i * 26}deg;--d:${54 + (i % 4) * 16}px"></i>`).join('');
    stage.appendChild(sparks);
    setTimeout(() => sparks.remove(), 950);
    const plus = document.createElement('div');
    plus.className = 'k-forge-plus'; plus.textContent = '+1';
    stage.appendChild(plus);
    setTimeout(() => plus.remove(), 1050);
  }
  if (navigator.vibrate) navigator.vibrate(success ? 18 : 8);
}
function levelUp(rank) {
  document.querySelector('.k-levelup')?.remove();
  const el = document.createElement('div');
  el.className = 'k-levelup';
  el.innerHTML = `<div class="k-lu-ring"><img class="k-ic-img" src="./assets/r8/objetos/corona-5-puntas.webp" alt=""></div><b>¡Nueva aura! Rango ${rank}/9</b>`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2000);
  if (navigator.vibrate) navigator.vibrate(20);
}
function donateCeremony(points) {
  document.querySelector('.k-levelup')?.remove();
  const el = document.createElement('div');
  el.className = 'k-levelup';
  el.innerHTML = `<div class="k-lu-ring"><img class="k-ic-img" src="./assets/r8/objetos/corona-5-puntas.webp" alt=""></div><b>+${Number(points) || 0} puntos de nobleza</b>`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2000);
  if (navigator.vibrate) navigator.vibrate(18);
}
function stateCard(kind) {
  const conf = {
    carga: [icon('hero'), 'Preparando tu ciudad…', 'Un momento, Kelffren está llegando.'],
    vacio: [chestSVG('ready'), 'Todavía no hay nada aquí', 'Juega una lección y este espacio se llena de recompensas.'],
    error: [icon('warn'), 'Sin conexión por ahora', 'Tu progreso está a salvo. Revisa tu conexión y vuelve a intentarlo.'],
  }[kind] || [];
  return `<section class="rpg-card k-state-card">${kind === 'carga'
    ? '<div class="k-skeleton" aria-label="Cargando"><i></i><i></i><i></i></div>'
    : `<div class="k-state-art">${conf[0]}</div>`}
    <h2>${conf[1]}</h2><p class="rpg-hint">${conf[2]}</p>
    ${kind === 'error' ? `<button type="button" class="rpg-btn" onclick="location.reload()">${icon('refresh')} Reintentar</button>` : ''}
    ${kind === 'vacio' ? `<button type="button" class="rpg-btn">${icon('learn')} Ir a aprender</button>` : ''}
  </section>`;
}
function damageDemo() {
  const bar = document.querySelector('.f2-hp-boss');
  const bossIcon = document.querySelector('#f2BossIcon, .f2-boss-icon');
  if (bossIcon) { bossIcon.classList.remove('f2-shake'); void bossIcon.offsetWidth; bossIcon.classList.add('f2-shake'); }
  if (bar) floatDamage(bar, 12);
  const opt = document.querySelector('.f2-exercise .rpg-opt, .rpg-opt');
  if (opt) { opt.classList.add('ok'); setTimeout(() => opt.classList.remove('ok'), 1400); }
}

function runParticles(canvas) {
  const ctx = canvas.getContext('2d');
  const resize = () => { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; };
  resize();
  const aura = canvas.closest('.k-scene')?.dataset.aura || 'none';
  const n = ['corona', 'divino', 'aurora'].includes(aura) ? 34 : aura === 'none' ? 8 : 20;
  const parts = Array.from({ length: n }, () => ({
    x: Math.random(), y: Math.random(), r: 0.7 + Math.random() * 1.5,
    v: 0.12 + Math.random() * 0.3, drift: Math.random() * Math.PI * 2,
  }));
  let alive = true;
  new MutationObserver(() => { if (!document.contains(canvas)) alive = false; })
    .observe(document.body, { childList: true, subtree: true });
  const tick = (t) => {
    if (!alive) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of parts) {
      p.y -= p.v / canvas.height * 2.2;
      if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      const x = (p.x + Math.sin(t / 900 + p.drift) * 0.012) * canvas.width;
      const y = p.y * canvas.height;
      const g = ctx.createRadialGradient(x, y, 0, x, y, p.r * 4);
      g.addColorStop(0, 'rgba(255,217,138,.55)'); g.addColorStop(1, 'rgba(255,217,138,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, p.r * 4, 0, Math.PI * 2); ctx.fill();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Skeleton de carga inicial (nunca texto suelto en vacío)
const screen = $('#screen');
if (screen && /Cargando/.test(screen.textContent)) {
  screen.innerHTML = '<div class="k-skeleton" aria-label="Cargando"><i></i><i></i><i></i></div>';
}

let queued = false;
function refresh() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    paintNav(); paintDot();
    document.body.classList.toggle('k-toast-on',
      Boolean(document.querySelector('.rpg-toast')) || Boolean(voiceWarn && !voiceWarn.hidden));
    protectEmblems(document.body);
    swapEmojis(document.body);
    enhance(document.body);
  });
}
new MutationObserver(refresh).observe(document.body, { childList: true, subtree: true });
refresh();

// Acceso para capturas/QA de la ronda (no altera el juego)
window.__keloVisual = { icon, chestSVG, emblemSVG, ceremony, goTab, forgeResult, levelUp, damageDemo, donateCeremony, stateCard };

// ===========================================================================
// RONDA 4 · HUD permanente, hotbar, rastreador, avisos, misiones, crónicas,
// minimapa y flujos conectados. Inspiración de lenguaje MMORPG clásico
// (marcos dorados, HUD, hotbar) con identidad KELO; cero assets ajenos.
// Solo piel + agregación de LECTURA de endpoints existentes: ninguna
// mecánica, balance ni economía nueva. Las misiones diarias miden deltas
// locales sobre contadores reales del servidor (stats) y su recompensa es
// la del propio sistema (oro de la venta, piedra del jefe…), nunca un
// premio inventado por el cliente.
// ===========================================================================
const escH = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const prof = () => window.__keloRpg?.profile || null;
const PLACE_NAME = { personaje: 'Tu héroe', mochila: 'Armería', forja: 'Forja del barrio',
  tienda: 'Vitrina de piedras', maestria: 'Zona de Maestría', tablero: 'Tablero de destino',
  jefes: 'Puertas de los jefes', equipo: 'Mazmorras', mercado: 'Plaza del mercado',
  clan: 'Sala del clan', corona: 'Salón de la corona', tops: 'Salón de la fama',
  mundo: 'KELO World' };
let agg = { market: null, inventory: null, clan: null, world: null, boss: null, royalty: null };
let aggAt = 0; let aggBusy = null;
async function loadAgg(force = false) {
  if (!prof() || !window.__keloRpg?.api) return agg;
  if (!force && Date.now() - aggAt < 45000) return agg;
  if (aggBusy) return aggBusy;
  const api = window.__keloRpg.api;
  const grab = async (path) => { try { return await api(path); } catch { return null; } };
  aggBusy = (async () => {
    const [market, inventory, clan, world, boss, royalty] = await Promise.all([
      grab('/rpg-api/market'), grab('/rpg-api/market/inventory'), grab('/rpg-api/clan'),
      grab('/rpg-api/world'), grab('/rpg-api/boss'), grab('/rpg-api/royalty')]);
    agg = { market, inventory, clan, world, boss, royalty };
    aggAt = Date.now(); aggBusy = null;
    paintHud(); paintBadges(); paintWorldHome();
    return agg;
  })();
  return aggBusy;
}

// ---------- Navegación conectada (destino + scroll/click al llegar) ----------
async function goDest(tab, opts = {}) {
  closeSheets();
  travelRibbon(tab);
  if (window.__keloRpg?.goTab) await window.__keloRpg.goTab(tab);
  else goTab(tab);
  const find = () => {
    if (opts.selector) { const el = $(opts.selector); if (el) return el; }
    if (opts.scrollText) return $$('#screen h2, #screen h3')
      .find((h) => h.textContent.toLowerCase().includes(opts.scrollText.toLowerCase()));
    return null;
  };
  for (let i = 0; i < 14; i++) {
    const el = find();
    if (el) {
      if (opts.click && opts.selector) el.click();
      else el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      el.classList?.add('k-arrive');
      setTimeout(() => el.classList?.remove('k-arrive'), 1600);
      return true;
    }
    await new Promise((r) => setTimeout(r, 220));
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
  return false;
}
async function sellWord(rank) {
  closeSheets(); travelRibbon('mercado');
  try { sessionStorage.setItem('kelo-open-market-rank', String(rank)); } catch { /* sin guardado */ }
  if (window.__keloRpg?.goTab) await window.__keloRpg.goTab('mercado');
  for (let i = 0; i < 16; i++) {
    const row = $(`#screen [data-open="${rank}"]`);
    if (row) { row.click(); return true; }
    await new Promise((r) => setTimeout(r, 220));
  }
  const input = $('#f4Search');
  if (input) { input.focus(); }
  return false;
}
let travelTimer = null;
function travelRibbon(tab) {
  document.querySelector('.k-travel')?.remove();
  const el = document.createElement('div');
  el.className = 'k-travel'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<span>${icon('compass')}</span><b>${escH(PLACE_NAME[tab] || 'KELO RPG')}</b>`;
  document.body.appendChild(el);
  clearTimeout(travelTimer);
  travelTimer = setTimeout(() => el.remove(), 1150);
  const scr = $('#screen');
  if (scr) { scr.classList.remove('k-enter'); void scr.offsetWidth; scr.classList.add('k-enter'); }
}

// ---------- Derivación: avisos, objetivo, misiones (solo lectura) ----------
function attackedTerritories() {
  return (agg.world?.world?.territories || [])
    .filter((t) => t.mine && ((t.damageByClan || []).length || t.hpPct < 70));
}
function sellableDemand() {
  const inv = new Map((agg.inventory?.inventory || []).map((r) => [r.rank, r]));
  return (agg.market?.demand || []).find((d) => (inv.get(d.rank)?.units || 0) > 0) || null;
}
function clanNeed() {
  const c = agg.clan?.clan;
  if (!c) return null;
  const lp = c.levelProgress;
  if (lp?.requirement && lp.units < lp.requirement.units) {
    return { kind: 'words', left: lp.requirement.units - lp.units,
      text: `faltan ${lp.requirement.units - lp.units} unidades de palabra para el nivel ${c.level + 1}` };
  }
  for (const r of c.relics || []) {
    for (const [path, p] of Object.entries(r.paths || {})) {
      const gem = { nivel: 'rubi', calidad: 'zafiro', atributos: 'esmeralda' }[path];
      if (p.nextCost && (c.treasury?.gems?.[gem] || 0) < p.nextCost) {
        return { kind: 'gem', gem, text: `la ${r.name} pide ${p.nextCost} de ${gem} y el tesoro no llega` };
      }
    }
  }
  return null;
}
function nextBoss() { return (agg.boss?.bosses || []).find((b) => !b.won) || null; }
function deriveNotices() {
  const p = prof(); if (!p) return [];
  const out = [];
  for (const t of attackedTerritories()) {
    out.push({ id: 'war-' + t.id, icon: 'swords', tone: 'danger', dest: 'pelear',
      title: `¡Atacan ${t.name}!`, sub: `Vida del territorio ${t.hpPct}%. Defiéndelo respondiendo en inglés.`,
      tab: 'mundo', selector: `[data-territory="${t.id}"]`, click: true });
  }
  for (const l of agg.world?.world?.pendingLoot || []) {
    out.push({ id: 'loot-' + l.id, icon: 'box', tone: 'gold', dest: 'pelear',
      title: 'Botín esperando tu elección', sub: `Elige UN recurso del tesoro de ${l.fromName || 'tu rival'}.`,
      tab: 'mundo', scrollText: 'Diplomacia' });
  }
  for (const o of agg.world?.world?.offers || []) {
    if (o.incoming) out.push({ id: 'offer-' + o.id, icon: 'scroll', tone: 'gold', dest: 'pelear',
      title: 'Propuesta sobre la mesa', sub: `${o.fromName || 'Un clan'} te propone algo. Tú decides.`,
      tab: 'mundo', scrollText: 'Diplomacia' });
  }
  const demand = sellableDemand();
  if (demand) out.push({ id: 'demand-' + demand.rank, icon: 'market', tone: 'gold', dest: 'mercado',
    title: `Buscan «${demand.word}» y tú tienes unidades`,
    sub: `Quieren ${demand.wantedQty} y pagan hasta ${demand.bestPrice} de oro. Vende ahora.`,
    sellRank: demand.rank });
  for (const o of agg.market?.mine?.orders || []) {
    if (o.remaining < o.qty) out.push({ id: 'order-' + o.id, icon: 'coin', tone: 'gold', dest: 'mercado',
      title: 'Tu orden se está cumpliendo', sub: `Van ${o.qty - o.remaining} de ${o.qty} a ${o.price} de oro. El oro ya entró: ¿forja o tienda?`,
      tab: 'forja' });
  }
  const need = clanNeed();
  if (need) out.push({ id: 'clan-need', icon: 'banner', tone: 'gold', dest: 'clan',
    title: 'Tu clan te necesita', sub: `Ahora mismo ${need.text}.`,
    tab: 'clan', scrollText: need.kind === 'gem' ? 'Expediciones' : 'Tesoro y donaciones' });
  const b = nextBoss();
  if (b) out.push({ id: 'boss-' + (b.unitId || b.name), icon: 'boss', tone: 'info', dest: 'pelear',
    title: `Siguiente jefe: ${b.name}`, sub: `${b.hp} de vida. Vencerlo paga oro, piedra y cofre.`, tab: 'jefes' });
  const stones = Object.values(p.stones || {}).reduce((a, n) => a + n, 0);
  if (stones > 0) out.push({ id: 'forge-ready', icon: 'hammer', tone: 'info', dest: 'heroe',
    title: `Tienes ${stones} piedras de forja`, sub: 'Una pieza puede subir de nivel hoy mismo.', tab: 'forja' });
  const roy = agg.royalty?.royalty;
  if (roy?.nextTitle) out.push({ id: 'crown-next', icon: 'crown', tone: roy.nextTitle.pointsLeft <= 200 ? 'gold' : 'info',
    dest: 'heroe', title: `A ${roy.nextTitle.pointsLeft} puntos de ${roy.nextTitle.name}`,
    sub: 'Donar oro suma directo; donar palabras suma el doble de su cotización.', tab: 'corona' });
  for (const ev of storedEvents()) out.push(ev);
  return out;
}
function storedEvents() {
  try { return JSON.parse(localStorage.getItem('kelo-r4-events') || '[]'); } catch { return []; }
}
function pushEvent(ev) {
  const list = storedEvents().filter((e) => e.id !== ev.id);
  list.unshift({ ...ev, at: Date.now() });
  try { localStorage.setItem('kelo-r4-events', JSON.stringify(list.slice(0, 8))); } catch { /* sin guardado */ }
  paintBadges();
}
function deriveObjective() {
  const p = prof(); if (!p) return null;
  const atk = attackedTerritories()[0];
  if (atk) return { icon: 'swords', tone: 'danger', title: `Defiende ${atk.name}`,
    sub: `Territorio al ${atk.hpPct}% de vida`, tab: 'mundo',
    selector: `[data-territory="${atk.id}"]`, click: true };
  const demand = sellableDemand();
  if (demand) return { icon: 'market', tone: 'gold', title: `Vende «${demand.word}»: lo están buscando`,
    sub: `Pagan hasta ${demand.bestPrice} de oro por unidad`, sellRank: demand.rank };
  const need = clanNeed();
  if (need) return { icon: 'banner', tone: 'info', title: 'Ayuda a tu clan',
    sub: need.text, tab: 'clan', scrollText: need.kind === 'gem' ? 'Expediciones' : 'Tesoro y donaciones' };
  const units = p.economy?.totalUnits || 0;
  if (units > 0) return { icon: 'word', tone: 'info', title: `Tienes ${units} unidades de palabra`,
    sub: 'Véndelas, dónalas al clan o súbelas a tu árbol', tab: 'mercado', scrollText: 'Mis palabras' };
  const b = nextBoss();
  const stones = Object.values(p.stones || {}).reduce((a, n) => a + n, 0);
  if (stones >= 3) return { icon: 'hammer', tone: 'info', title: 'Forja una pieza y sube tu aura',
    sub: `Tienes ${stones} piedras esperando`, tab: 'forja' };
  if (b && (p.mastery?.totalPoints || 0) >= 100) return { icon: 'boss', tone: 'info',
    title: `Enfrenta a ${b.name}`, sub: 'Cada acierto en inglés le quita vida', tab: 'jefes' };
  return { icon: 'learn', tone: 'info', title: 'Domina una palabra y produce tu unidad',
    sub: 'Aprender → producir → vender → forjar → pelear', tab: 'maestria' };
}
const DAILY_POOL = [
  { id: 'pts', icon: 'learn', title: 'Suma 30 puntos de maestría', target: 30, tab: 'maestria',
    get: (p) => p.mastery?.totalPoints || 0, reward: 'produce unidades vendibles' },
  { id: 'prod', icon: 'word', title: 'Produce 2 unidades de palabra', target: 2, tab: 'maestria',
    get: (p) => p.stats?.wordsProduced || 0, reward: 'véndelas o dónalas' },
  { id: 'trade', icon: 'market', title: 'Cierra 1 operación en el mercado', target: 1, tab: 'mercado',
    get: (p) => p.stats?.trades || 0, reward: 'oro directo a tu bolsa' },
  { id: 'forge', icon: 'hammer', title: 'Forja 1 vez en la herrería', target: 1, tab: 'forja',
    get: (p) => p.stats?.forges || 0, reward: 'tu pieza puede subir de nivel' },
  { id: 'boss', icon: 'boss', title: 'Vence o reintenta 1 jefe', target: 1, tab: 'jefes',
    get: (p) => p.stats?.bossPlayed || 0, reward: 'oro, piedra y cofre al vencer' },
  { id: 'exp', icon: 'pickaxe', title: 'Completa 1 expedición del clan', target: 1, tab: 'clan',
    scrollText: 'Expediciones', get: (p) => p.stats?.expeditions || 0, reward: 'piedras para las reliquias' },
  { id: 'donate', icon: 'banner', title: 'Dona 5 palabras o piedras a tu clan', target: 5, tab: 'clan',
    scrollText: 'Tesoro y donaciones',
    get: (p) => (p.stats?.wordsDonated || 0) + (p.stats?.gemsDonated || 0), reward: 'tu clan sube de nivel' },
  { id: 'chest', icon: 'box', title: 'Abre 1 cofre jugando tus lecciones', target: 1, tab: 'maestria',
    get: (p) => p.stats?.chestsOpened || 0, reward: 'equipo y piedras de forja' },
];
function dailyQuests() {
  const p = prof(); if (!p) return [];
  const today = new Date().toISOString().slice(0, 10);
  const key = `kelo-r4-daily-${p.id || 'yo'}`;
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch { saved = {}; }
  const dayNum = Math.floor(Date.now() / 86400000);
  const picks = [DAILY_POOL[0], DAILY_POOL[1 + (dayNum % 7)], DAILY_POOL[1 + ((dayNum + 3) % 7)]]
    .filter((q, i, a) => a.indexOf(q) === i);
  if (saved.date !== today) {
    saved = { date: today, base: Object.fromEntries(picks.map((q) => [q.id, q.get(p)])) };
    try { localStorage.setItem(key, JSON.stringify(saved)); } catch { /* sin guardado */ }
  }
  return picks.map((q) => {
    const done = Math.max(0, Math.min(q.target, q.get(p) - (saved.base?.[q.id] ?? q.get(p))));
    return { ...q, done, complete: done >= q.target };
  });
}
function chainQuests() {
  const p = prof(); if (!p) return [];
  const pts = p.mastery?.totalPoints || 0;
  const units = p.economy?.totalUnits || 0;
  const trades = p.stats?.trades || 0;
  const forgeLv = (p.items || []).reduce((a, i) => a + (i.forgeLevel || 0), 0);
  const bosses = agg.boss?.bosses || [];
  const won = bosses.filter((b) => b.won).length;
  const roy = agg.royalty?.royalty;
  const mk = (iconName, title, sub, cur, target, tab, extra = {}) => ({
    icon: iconName, title, sub, cur, target, tab, ...extra,
    pct: target ? Math.min(100, Math.round((cur / target) * 100)) : 100 });
  return [
    mk('learn', 'Aprende', 'Puntos de maestría: tu inglés es el motor', pts,
      Math.max(100, Math.ceil((pts + 1) / 100) * 100), 'maestria'),
    mk('word', 'Produce', 'Unidades de palabra en tu bolsa', units, Math.max(10, units), 'mercado',
      { scrollText: 'Mis palabras' }),
    mk('market', 'Vende', 'Operaciones cerradas en la plaza', trades,
      Math.max(5, Math.ceil((trades + 1) / 5) * 5), 'mercado'),
    mk('hammer', 'Forja', 'Niveles de forja sumados en tu equipo', forgeLv,
      Math.max(10, forgeLv), 'forja'),
    mk('boss', 'Pelea', 'Jefes vencidos en la ruta', won, Math.max(1, bosses.length || 6), 'jefes'),
    mk('banner', 'Clan', 'Expediciones completadas para tu casa',
      p.stats?.expeditionsWon || 0, Math.max(5, p.stats?.expeditionsWon || 0), 'clan',
      { scrollText: 'Expediciones' }),
    mk('crown', 'Corona', roy?.nextTitle
      ? `Te faltan ${roy.nextTitle.pointsLeft} para ${roy.nextTitle.name}`
      : 'Puntos de nobleza de la temporada',
      roy?.points || p.society?.royalty?.points || 0,
      roy?.nextTitle?.minPoints || Math.max(100, roy?.points || 0), 'corona'),
  ];
}

// ---------- HUD permanente + rastreador ----------
const hud = document.createElement('div');
hud.className = 'k-hud'; hud.hidden = true;
const tracker = document.createElement('button');
tracker.type = 'button'; tracker.className = 'k-tracker'; tracker.hidden = true;
const topEl = $('.rpg-top');
if (topEl) { topEl.appendChild(hud); topEl.after(tracker); }
function paintHud() {
  const p = prof();
  hud.hidden = !p; tracker.hidden = !p || currentTab() === 'personaje';
  document.body.classList.toggle('k-hud-on', Boolean(p));
  if (!p) return;
  const s = p.score || {};
  const auraPct = s.nextAt ? Math.min(100, Math.round(((s.score || 0) / s.nextAt) * 100)) : 100;
  const lifePct = Math.min(100, Math.round(((p.totals?.life || 0) / 300) * 100));
  const gems = p.society?.gems || {};
  const gemTotal = (gems.rubi || 0) + (gems.zafiro || 0) + (gems.esmeralda || 0);
  const stones = Object.values(p.stones || {}).reduce((a, n) => a + n, 0);
  const notices = deriveNotices();
  const urgent = notices.filter((n) => n.tone !== 'info').length;
  hud.innerHTML = `
    <div class="k-hud-medallon">
      <button type="button" class="k-hud-face-btn" data-kgo="personaje"
        aria-label="Tu personaje, rango ${s.rank || 1} de 9">
        <img class="k-hud-face" src="../assets/kelffren-alfa/expresiones-lite/kelffren-campeon.webp" alt="">
      </button>
      <img class="k-hud-art" src="./assets/r8/ambiental/hud/hud-medallon-completo.webp" alt="" aria-hidden="true">
      <span class="k-hud-fill hp" style="width:${lifePct * 0.345}%"></span>
      <span class="k-hud-fill xp" style="width:${auraPct * 0.345}%"></span>
      <span class="k-hud-lab hp">Vida</span>
      <span class="k-hud-lab xp">Poder</span>
      <span class="k-hud-num hp">${p.totals?.life || 0}</span>
      <span class="k-hud-num xp">${s.score || 0}${s.nextAt ? '/' + s.nextAt : ''}</span>
      <span class="k-hud-plate-name">${escH(p.name || 'Kelffren')}</span>
      <span class="k-hud-lvl">${s.rank || 1}</span>
    </div>
    <div class="k-hud-res">
      <button type="button" class="k-hud-chip gold" data-kgo="tienda" aria-label="Tu oro, ir a la tienda"><img class="k-chip-art" src="./assets/r7/ui/iconos/recurso-oro.webp" alt=""><span class="k-chip-tx"><b>${p.gold ?? 0}</b><small>oro</small></span></button>
      <button type="button" class="k-hud-chip" data-kgo="mercado" data-kscroll="Mis palabras" aria-label="Unidades de palabra, ir al mercado"><img class="k-chip-art" src="./assets/r7/ui/iconos/palabra-aa.webp" alt=""><span class="k-chip-tx"><b>${p.economy?.totalUnits || 0}</b><small>palabras</small></span></button>
      <button type="button" class="k-hud-chip" data-kgo="clan" aria-label="Piedras de clan, ir a tu clan"><img class="k-chip-art" src="./assets/r8/ui/iconos/recurso-esmeralda.webp" alt=""><span class="k-chip-tx"><b>${gemTotal}</b><small>gemas</small></span></button>
      <button type="button" class="k-hud-chip" data-kgo="forja" aria-label="Piedras de forja, ir a la forja"><img class="k-chip-art" src="./assets/r7/ui/iconos/forja.webp" alt=""><span class="k-chip-tx"><b>${stones}</b><small>piedras</small></span></button>
    </div>
    <button type="button" class="k-hud-bell" data-ksheet="avisos" aria-label="Avisos del juego${urgent ? `, ${urgent} importantes` : ''}">
      ${icon('bell')}<span class="k-bell-lab">Avisos</span>${urgent ? `<span class="k-badge">${urgent}</span>` : ''}</button>`;
  const obj = deriveObjective();
  if (obj) {
    tracker.className = 'k-tracker tone-' + obj.tone;
    tracker.innerHTML = `<span class="k-tracker-ic">${icon(obj.icon)}</span>
      <span class="k-tracker-tx"><b>${escH(obj.title)}</b>${(obj.title + obj.sub).length <= 44
        ? `<span> · ${escH(obj.sub)}</span>` : ''}</span>
      <span class="k-tracker-go">Ir ›</span>`;
    tracker.setAttribute('aria-label', `Tu siguiente paso: ${obj.title}. ${obj.sub}`);
    tracker.onclick = () => (obj.sellRank ? sellWord(obj.sellRank)
      : goDest(obj.tab, { scrollText: obj.scrollText, selector: obj.selector, click: obj.click }));
  }
  paintBadges(notices);
}
function paintBadges(notices = deriveNotices()) {
  // Presupuesto de insignias (R5): máximo 3 rojas visibles (campana +
  // destinos con urgencia real); el resto, punto dorado discreto.
  const byDest = {};
  for (const n of notices) if (n.tone !== 'info') byDest[n.dest] = (byDest[n.dest] || 0) + 1;
  const urgent = notices.filter((n) => n.tone !== 'info').length;
  let reds = urgent ? 1 : 0; // la campana del HUD es la primera roja
  $$('.k-nav [data-dest]').forEach((b) => { b.querySelector('.k-badge')?.remove(); });
  for (const dest of ['pelear', 'mercado', 'clan', 'heroe', 'aprender']) {
    const n = byDest[dest]; if (!n) continue;
    const b = $(`.k-nav [data-dest="${dest}"]`); if (!b) continue;
    if (reds < 3) { reds += 1; b.insertAdjacentHTML('beforeend', `<span class="k-badge">${n}</span>`); }
    else b.insertAdjacentHTML('beforeend', '<span class="k-badge gold-dot" aria-hidden="true"></span>');
  }
}

// ---------- Hojas del juego: avisos, misiones, crónicas, minimapa ----------
function closeSheets() { $$('.k-game-sheet-back').forEach((el) => el.remove()); }
function openSheet(title, iconName, bodyHtml) {
  closeSheets();
  const back = document.createElement('div');
  back.className = 'k-game-sheet-back';
  back.innerHTML = `<div class="k-game-sheet" role="dialog" aria-label="${escH(title)}">
    <div class="k-sheet-head"><h2>${icon(iconName)} ${escH(title)}</h2>
    <button type="button" class="k-sheet-close" aria-label="Cerrar">✕</button></div>
    <div class="k-sheet-body">${bodyHtml}</div></div>`;
  back.addEventListener('click', (e) => {
    if (e.target === back || e.target.closest('.k-sheet-close')) back.remove();
  });
  document.body.appendChild(back);
  swapEmojis(back);
  return back;
}
const noticeRow = (n) => `<button type="button" class="k-notice tone-${n.tone}"
  ${n.sellRank ? `data-ksell="${n.sellRank}"` : `data-kgo="${n.tab || 'personaje'}"`}
  ${n.scrollText ? `data-kscroll="${escH(n.scrollText)}"` : ''}
  ${n.selector ? `data-kselector="${escH(n.selector)}" data-kclick="1"` : ''}>
  <span class="k-notice-ic">${icon(n.icon)}</span>
  <span class="k-notice-tx"><b>${escH(n.title)}</b><span>${escH(n.sub)}</span></span>
  <span class="k-notice-go">Ir ›</span></button>`;
function sheetAvisos() {
  const notices = deriveNotices();
  openSheet('Avisos del juego', 'bell', notices.length
    ? notices.map(noticeRow).join('')
    : `<div class="k-empty">${icon('check')}<p>Todo tranquilo en la ciudad. Tu siguiente paso te espera en el rastreador.</p></div>`);
}
function sheetMisiones() {
  const daily = dailyQuests();
  const chain = chainQuests();
  openSheet('Misiones', 'target', `
    <h3 class="k-sheet-sub">De hoy · se renuevan a medianoche</h3>
    ${daily.map((q) => `<button type="button" class="k-quest${q.complete ? ' done' : ''}"
      data-kgo="${q.tab}" ${q.scrollText ? `data-kscroll="${escH(q.scrollText)}"` : ''}>
      <span class="k-notice-ic">${icon(q.complete ? 'check' : q.icon)}</span>
      <span class="k-notice-tx"><b>${escH(q.title)}</b>
      <span>Recompensa del sistema: ${escH(q.reward)}</span>
      <span class="k-quest-bar"><i style="width:${Math.round((q.done / q.target) * 100)}%"></i></span></span>
      <span class="k-quest-n">${q.done}/${q.target}</span></button>`).join('')}
    <h3 class="k-sheet-sub">La ruta KELO · aprender → producir → vender → forjar → pelear → clan → corona</h3>
    ${chain.map((q) => `<button type="button" class="k-quest" data-kgo="${q.tab}"
      ${q.scrollText ? `data-kscroll="${escH(q.scrollText)}"` : ''}>
      <span class="k-notice-ic">${icon(q.icon)}</span>
      <span class="k-notice-tx"><b>${escH(q.title)}</b><span>${escH(q.sub)}</span>
      <span class="k-quest-bar"><i style="width:${q.pct}%"></i></span></span>
      <span class="k-quest-n">${q.cur}/${q.target}</span></button>`).join('')}
    <p class="rpg-hint">Sin economía nueva: cada misión se paga con lo que el propio sistema ya da (oro de tus ventas, piedras de tus jefes, poder de tu clan).</p>`);
}
function sheetCronicas() {
  const chron = agg.world?.world?.chronicle || [];
  const clan = agg.clan?.clan;
  const rows = [
    ...chron.map((n) => ({ icon: 'news', title: n.title, sub: n.text, tab: 'mundo', scrollText: 'KELO CHRONICLES' })),
    ...(clan?.history || []).slice(0, 4).map((h) => ({ icon: 'banner', title: `Tu clan · ${clan.name}`, sub: h.text, tab: 'clan', scrollText: 'Historial' })),
    ...(clan?.chat || []).slice(-3).map((m) => ({ icon: 'chat', title: m.name, sub: m.text, tab: 'clan', scrollText: 'Chat del clan' })),
  ];
  openSheet('KELO CHRONICLES', 'news', `<div class="k-paper-head"><b>KELO CHRONICLES</b>
    <span>Semana de guerra · ${new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })}</span></div>`
    + (rows.length ? rows.map((r) => noticeRow({ ...r, tone: 'info' })).join('')
    : `<div class="k-empty">${icon('news')}<p>Todavía no ha pasado nada digno de portada. Haz historia.</p></div>`));
}
function sheetMapa() {
  const w = agg.world?.world;
  if (!w?.territories?.length) {
    openSheet('Minimapa', 'map', `<div class="k-empty">${icon('map')}<p>El mapa se está dibujando…</p></div>`);
    loadAgg(true).then(() => { if ($('.k-game-sheet')) sheetMapa(); });
    return;
  }
  const cols = w.map?.cols || 8;
  const cells = w.territories.map((t) => {
    const cls = t.mine ? 'mine' : t.ally ? 'ally' : t.ownerClanId ? 'enemy' : 'free';
    const attacked = t.mine && ((t.damageByClan || []).length || t.hpPct < 70);
    return `<button type="button" class="k-mini-cell ${cls}${attacked ? ' attacked' : ''}"
      data-kgo="mundo" data-kselector="[data-territory=&quot;${t.id}&quot;]" data-kclick="1"
      aria-label="${escH(t.name)}${t.ownerName ? ', de ' + escH(t.ownerName) : ', sin dueño'}${attacked ? ', bajo ataque' : ''}">
      ${t.capital ? '<img class="k-ic-img" src="./assets/r8/objetos/corona-5-puntas.webp" alt="">' : attacked ? icon('swords') : ''}<i style="width:${t.hpPct}%"></i></button>`;
  }).join('');
  const mine = w.territories.filter((t) => t.mine).length;
  const enemy = w.territories.filter((t) => t.ownerClanId && !t.mine && !t.ally).length;
  openSheet('Minimapa · KELO World', 'map', `
    <div class="k-war-banner"><span class="mine">${icon('banner')} Tuyos <b>${mine}</b></span>
    <span class="enemy">${icon('blackflag')} Otro clan <b>${enemy}</b></span></div>
    <div class="k-minimap" style="grid-template-columns:repeat(${cols},1fr)">${cells}</div>
    <div class="k-legend"><span><i style="background:#12805C"></i> Tuyo</span>
    <span><i style="background:#2B5EA8"></i> Aliado</span>
    <span><i style="background:#8E1E3C"></i> Otro clan</span>
    <span><i style="background:#2B3A6E"></i> Libre</span>
    <span>${icon('swords')} Bajo ataque</span></div>
    <p class="rpg-hint">Toca un territorio para ir directo a defenderlo o conquistarlo.</p>
    <button type="button" class="rpg-btn" data-kgo="mundo">${icon('map')} Abrir KELO World</button>`);
}
const SHEETS = { avisos: sheetAvisos, misiones: sheetMisiones, cronicas: sheetCronicas, mapa: sheetMapa };
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-khome-gem]')) { openPlaceMenu(DESTS[0]); return; }
  const sh = e.target.closest('[data-ksheet]');
  if (sh) { loadAgg(); SHEETS[sh.dataset.ksheet]?.(); return; }
  const sell = e.target.closest('[data-ksell]');
  if (sell) { sellWord(Number(sell.dataset.ksell)); return; }
  const go = e.target.closest('[data-kgo]');
  if (go) goDest(go.dataset.kgo, { scrollText: go.dataset.kscroll,
    selector: go.dataset.kselector, click: go.dataset.kclick === '1' });
});

// ---------- Banner de flujo: cada logro ofrece el siguiente paso ----------
const FLOW_RULES = [
  [/Operación cerrada/, 'coin', 'Venta cerrada: el oro ya es tuyo', [['forja', 'Forjar con ese oro'], ['tienda', 'Comprar piedras']]],
  [/Orden publicada/, 'scroll', 'Orden en el libro, con respaldo reservado', [['maestria', 'Producir más palabras'], ['mercado', 'Ver mis órdenes']]],
  [/Forja exitosa/, 'hammer', 'Pieza mejorada: pruébala donde duele', [['jefes', 'Pelear con un jefe'], ['mochila', 'Ver mi equipo']]],
  [/Piedra comprada/, 'gemshop', 'Piedra en tu bolsa', [['forja', 'Ir a la forja']]],
  [/Pieza equipada/, 'swords', 'Equipo puesto', [['jefes', 'Probarlo con un jefe'], ['personaje', 'Ver mi aura']]],
  [/Donación registrada|puntos de nobleza|Nuevo título/, 'crown', 'La corona lo notó', [['corona', 'Ver mi título'], ['mercado', 'Comprar palabras baratas']]],
  [/Producción recogida/, 'box', 'Producción en el tesoro del clan', [['clan', 'Ver las reliquias']]],
  [/Personaje creado/, 'hero', 'Tu historia empieza', [['maestria', 'Primera palabra']]],
];
function flowBanner(msg) {
  const rule = FLOW_RULES.find(([re]) => re.test(msg));
  if (!rule) return;
  const [, ic, title, actions] = rule;
  document.querySelector('.k-flow-banner')?.remove();
  const el = document.createElement('div');
  el.className = 'k-flow-banner'; el.setAttribute('role', 'status');
  el.innerHTML = `<span class="k-notice-ic">${icon(ic)}</span>
    <span class="k-notice-tx"><b>${escH(title)}</b><span>${escH(msg.replace(/[\p{Extended_Pictographic}️]/gu, '').trim())}</span></span>
    <span class="k-flow-acts">${actions.map(([tab, label]) =>
      `<button type="button" data-kgo="${tab}">${label}</button>`).join('')}
    <button type="button" class="k-flow-x" aria-label="Cerrar aviso">✕</button></span>`;
  el.querySelector('.k-flow-x').addEventListener('click', () => el.remove());
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 9000);
  pushEvent({ id: 'ev-' + title, icon: ic, tone: 'gold', dest: 'heroe',
    title, sub: msg.replace(/[\p{Extended_Pictographic}️]/gu, '').trim(), tab: actions[0][0] });
}
window.addEventListener('kelo:toast', (e) => { flowBanner(e.detail?.msg || ''); loadAgg(true); });
window.addEventListener('kelo:produced', () => loadAgg(true));
window.addEventListener('kelo:screen', () => { paintHud(); loadAgg(); });
window.addEventListener('kelo:api', (e) => {
  paintHud();
  if (!/\/profile$|\/config$/.test(e.detail?.path || '')) loadAgg(true);
});

// ---------- Lugares con escena (tira compacta por destino) ----------
const SCENES = {
  mochila: ['backpack', 'Armería', 'Tu equipo ganado jugando, marco a marco'],
  forja: ['hammer', 'Forja del barrio', 'Yunque caliente: cada piedra es una apuesta'],
  tienda: ['gemshop', 'Vitrina de piedras', 'Solo piedras: el equipo no se compra'],
  maestria: ['learn', 'Zona de Maestría', 'Escenas de tu día, palabras que se quedan'],
  tablero: ['constellation', 'Tablero de destino', '721 estrellas sobre la ciudad'],
  mercado: ['market', 'Plaza del mercado', 'Puestos de palabras: oferta y demanda reales'],
  clan: ['banner', 'Sala del clan', 'Estandarte, reliquias y tu gente'],
  corona: ['crown', 'Salón de la corona', 'La escalera de títulos de la temporada'],
  tops: ['trophy', 'Salón de la fama', 'Seis formas de ser el mejor'],
  equipo: ['castle', 'Mazmorras', 'Subway, bodega y torre: en equipo'],
};
function paintScene() {
  const tab = currentTab();
  const conf = SCENES[tab];
  const scr = $('#screen');
  if (!conf || !scr || scr.querySelector('.k-place-scene') || !prof()) return;
  if (tab === 'clan' && !agg.clan?.clan && !scr.querySelector('.k-emblem-shield')) { /* fundar: su escena ya manda */ return; }
  const el = document.createElement('div');
  el.className = 'k-place-scene place-' + tab;
  const sceneArt = { mochila: 'r7/ui/iconos/mochila', forja: 'r7/ui/iconos/forja',
    tienda: 'r8/ui/iconos/llave', maestria: 'r8/ui/iconos/nav-aprender',
    tablero: 'r7/ui/iconos/mapa', mercado: 'r8/ui/iconos/nav-mercado',
    clan: 'r8/ui/iconos/nav-clan', corona: 'r8/objetos/corona-5-puntas',
    tops: 'r7/ui/iconos/trofeo', equipo: 'r7/ui/iconos/accion-proteger' }[tab];
  el.innerHTML = `${skylineSVG()}<span class="k-place-ic">${sceneArt
    ? `<img class="k-place-art" src="./assets/${sceneArt}.webp" alt="">` : icon(conf[0])}</span>
    <span class="k-place-tx"><b>${conf[1]}</b><span>${conf[2]}</span></span>`;
  scr.prepend(el);
}
// R8 · Plaza viva: minimapa pergamino + chat del mundo con datos reales
// (crónicas de guerra y chat del clan); NPC con nombres de tu clan.
function paintWorldHome() {
  const mini = $('#kMinimap');
  const chat = $('#kWorldChat');
  if (!mini && !chat) return;
  const w = agg.world?.world;
  if (mini && w?.territories?.length && !mini.dataset.kDone) {
    mini.dataset.kDone = '1';
    const cols = w.map?.cols || 8;
    const rows = Math.max(1, Math.ceil(w.territories.length / cols));
    // R11: solo 4 POI grandes y legibles a 390 (capital, asedio, frontera
    // y una muestra repartida por dueño); nunca puntitos en rejilla.
    const prio = (t) => (t.capital ? 0
      : t.mine && ((t.damageByClan || []).length || t.hpPct < 70) ? 1
      : t.frontier && !t.mine ? 2 : t.mine ? 3 : t.ownerClanId && !t.ally ? 4 : t.ally ? 5 : 6);
    const picked = [];
    const far = (i, min) => picked.every(([, j]) =>
      Math.abs((i % cols) - (j % cols)) + Math.abs(Math.floor(i / cols) - Math.floor(j / cols)) >= min);
    const ordered = w.territories.map((t, i) => [t, i])
      .sort((a, b) => prio(a[0]) - prio(b[0]) || a[1] - b[1]);
    for (const min of [3, 2, 1]) {
      for (const [t, i] of ordered) {
        if (picked.length >= 4) break;
        if (picked.some(([, j]) => j === i) || !far(i, prio(t) < 2 ? Math.min(min, 2) : min)) continue;
        picked.push([t, i]);
      }
      if (picked.length >= 4) break;
    }
    const POI_ART = { capital: 'poi-corona', attacked: 'poi-subway', mine: 'poi-clan',
      ally: 'poi-mercado', enemy: 'poi-bodega', free: 'poi-forja' };
    // R11: POI repartidos en 4 esquinas del pergamino (simbólico, como
    // GodsWar): nunca se solapan entre sí ni tapan el terreno central.
    const POI_SLOTS = [[27, 33], [74, 30], [28, 67], [75, 65]];
    const usedArt = new Set();
    const pois = picked.map(([t, i], n) => {
      const cls = t.mine ? 'mine' : t.ally ? 'ally' : t.ownerClanId ? 'enemy' : 'free';
      const attacked = t.mine && ((t.damageByClan || []).length || t.hpPct < 70);
      // R12: POI distintos entre sí — la corona es solo de TU capital;
      // la capital enemiga y cualquier repetido caen a su arte de clase.
      let art = t.capital && t.mine ? POI_ART.capital : attacked ? POI_ART.attacked : POI_ART[cls];
      if (usedArt.has(art)) {
        art = ['poi-bodega', 'poi-mercado', 'poi-forja', 'poi-subway', 'poi-clan']
          .find((a) => !usedArt.has(a)) || art;
      }
      usedArt.add(art);
      const [x, y] = POI_SLOTS[n % POI_SLOTS.length];
      return `<span class="k-poi ${cls}${attacked ? ' attacked' : ''}${t.capital ? ' capital' : ''}"
        style="left:${x}%;top:${y}%"><img src="./assets/r10/minimapa/${art}.webp" alt="" aria-hidden="true"></span>`;
    }).join('');
    mini.innerHTML = `<button type="button" class="k-minimap-btn" data-kgo="mundo"
      aria-label="Abrir KELO World, mapa de territorios">
      <img class="k-minimap-art" src="./assets/r11/minimapa/minimapa-terreno-zoom.webp" alt="" aria-hidden="true">
      <span class="k-minimap-zone">BRONX</span>${pois}
      <span class="k-minimap-open">Mapa</span></button>`;
  } else if (mini && !mini.innerHTML) {
    mini.innerHTML = `<button type="button" class="k-minimap-btn" data-kgo="mundo"
      aria-label="Abrir KELO World">
      <img class="k-minimap-art" src="./assets/r11/minimapa/minimapa-terreno-zoom.webp" alt="" aria-hidden="true">
      <span class="k-minimap-zone">BRONX</span>
      <span class="k-minimap-open">Mapa</span></button>`;
    loadAgg();
  }
  const clan = agg.clan?.clan;
  const members = (clan?.members || []).filter((m) => m.name !== prof()?.name);
  $$('[data-npc]').forEach((el, i) => {
    const m = members[i];
    if (m) el.textContent = `${m.name}${clan?.tag ? ` [${clan.tag}]` : ''}`;
  });
  if (chat) {
    const chron = (w?.chronicle || []).slice(0, 1)
      .map((n) => `<p><b class="sys">[Mundo]</b> ${escH(n.title)}</p>`);
    const clanChat = (clan?.chat || []).slice(-1)
      .map((m) => `<p><b class="clan">[Clan] ${escH(m.name)}:</b> ${escH(m.text)}</p>`);
    const obj = deriveObjective();
    const quest = obj ? `<p><b class="quest">[Misión]</b> ${escH(obj.title)}</p>` : '';
    const lines = [...chron, ...clanChat, quest];
    if (lines.length && chat.dataset.kLines !== lines.join('')) {
      chat.dataset.kLines = lines.join('');
      chat.innerHTML = `<div class="k-chat-tabs" aria-hidden="true">
        <span class="on">Mundo</span><span>Clan</span><span>Misión</span></div>
        <div class="k-chat-lines">${lines.join('')}</div>`;
    } else loadAgg();
  }
}
function enhanceR4() {
  paintScene();
  paintWorldHome();
  // R5 · modo inmersivo: combate y mapa sin rastreador ni subnav
  const immersive = currentTab() === 'mundo' || Boolean($('#screen .f2-arena'));
  document.body.classList.toggle('k-immersive', immersive);
  // R5 · una cabecera por pantalla: si la escena de lugar ya titula,
  // el h2 duplicado de la primera tarjeta se retira (queda la escena).
  const scene = $('#screen .k-place-scene');
  if (scene && !scene.dataset.kDedup) {
    scene.dataset.kDedup = '1';
    const sceneTitle = scene.querySelector('.k-place-tx b')?.textContent.trim().toLowerCase() || '';
    const firstH2 = $$('#screen .rpg-card > h2').find((h) => !h.closest('.k-need-banner'));
    if (firstH2) {
      const t = firstH2.textContent.replace(/\s+/g, ' ').trim().toLowerCase();
      const base = t.replace(/\s*\(\d+\)\s*$/, '');
      if (sceneTitle.includes(base) || base.includes(sceneTitle)
          || ['mochila', 'forja', 'tienda de piedras', 'clasificaciones'].includes(base)) {
        const count = t.match(/\((\d+)\)/)?.[1];
        if (count) scene.querySelector('.k-place-tx b')
          ?.insertAdjacentHTML('beforeend', ` <span class="k-place-count">${count}</span>`);
        firstH2.classList.add('k-dup-head');
      }
    }
  }
  // R5 · flujo producir: vender/donar entra en el pantallazo del feedback
  const sellBtn = $('#exFeedback [data-action="sell-word"]');
  if (sellBtn && !sellBtn.dataset.kSeen) {
    sellBtn.dataset.kSeen = '1';
    setTimeout(() => sellBtn.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
  }
  // R5 · defensa ganada: banner de celebración legible, nivel venta (52)
  $$('#screen .rpg-feedback.ok').forEach((fb) => {
    if (fb.dataset.kCeleb || !/Reparaste|Defensa heroica/.test(fb.textContent)) return;
    fb.dataset.kCeleb = '1';
    fb.insertAdjacentHTML('beforebegin', `<div class="k-celebrate">${icon('shield')}
      <span><b>¡Muralla reparada!</b><small>Tu inglés defendió el territorio.</small></span></div>`);
  });
  // Clan: necesidad visible con acción en un toque
  const need = clanNeed();
  const scr = $('#screen');
  if (need && currentTab() === 'clan' && scr && !scr.querySelector('.k-need-banner')) {
    const el = document.createElement('section');
    el.className = 'rpg-card k-need-banner';
    el.innerHTML = `<h2>${icon('banner')} Tu clan te necesita</h2>
      <p class="rpg-hint">Ahora mismo ${escH(need.text)}.</p>
      <div class="k-flow-row">
        <button type="button" class="rpg-btn" data-kgo="clan" data-kscroll="${need.kind === 'gem' ? 'Expediciones' : 'Tesoro y donaciones'}"><img class="k-ic-img" src="./assets/${need.kind === 'gem' ? 'r8/ui/iconos/recurso-esmeralda' : 'r7/ui/iconos/palabra-aa'}.webp" alt=""> ${need.kind === 'gem' ? 'Expedición' : 'Donar'}</button>
        <button type="button" class="rpg-btn secondary" data-kgo="maestria"><img class="k-ic-img" src="./assets/r8/ui/iconos/nav-aprender.webp" alt=""> Producir</button>
      </div>`;
    scr.querySelector('.k-place-scene')?.after(el) || scr.prepend(el);
  }
  // Mundo: territorio bajo ataque, defensa directa
  const atk = attackedTerritories()[0];
  if (atk && currentTab() === 'mundo' && scr && !scr.querySelector('.k-need-banner')) {
    const el = document.createElement('section');
    el.className = 'rpg-card k-need-banner danger';
    el.innerHTML = `<h2>${icon('swords')} ¡Atacan ${escH(atk.name)}!</h2>
      <p class="rpg-hint">Vida del territorio: <b>${atk.hpPct}%</b>. Cada acierto en inglés repara la muralla.</p>
      <button type="button" class="rpg-btn" data-kgo="mundo" data-kselector="[data-territory=&quot;${atk.id}&quot;]" data-kclick="1">${icon('shield')} Defender ahora</button>`;
    scr.prepend(el);
  }
  // Inventario: tooltip nativo con la lectura completa de la pieza
  $$('.rpg-item', scr || document).forEach((el) => {
    if (!el.title) el.title = el.textContent.replace(/\s+/g, ' ').trim();
  });
}
let enhanceQueued = false;
new MutationObserver(() => {
  if (enhanceQueued) return; enhanceQueued = true;
  requestAnimationFrame(() => { enhanceQueued = false; enhanceR4(); });
}).observe(document.body, { childList: true, subtree: true });
paintHud();
loadAgg();
window.__keloVisual = { ...window.__keloVisual, goTab: goDest, sellWord,
  openSheet: (name) => SHEETS[name]?.(), deriveNotices, deriveObjective,
  dailyQuests, chainQuests, loadAgg };

// ---------- Responsive/rendimiento (visual15) ----------
// Arte de pantallas no visibles en diferido: todo <img> del panel central
// carga lazy + decode async salvo el héroe de la plaza y el jefe en arena
// (primera pintura de su pantalla). El panel #screen es el único scroll:
// al cambiar de pestaña vuelve arriba (antes lo hacía la página).
{
  let lastTab = null;
  window.addEventListener('kelo:screen', (e) => {
    const t = e.detail?.tab;
    if (t && t !== lastTab) { lastTab = t; $('#screen')?.scrollTo({ top: 0 }); }
  });
  const lazyImgs = () => {
    $$('#screen img:not([loading])').forEach((img) => {
      if (img.classList.contains('k-hero-img') || img.closest('.k-arena-stage,.k-world')) {
        img.loading = 'eager'; img.fetchPriority = 'high';
      } else img.loading = 'lazy';
      img.decoding = 'async';
    });
  };
  let queued = false;
  new MutationObserver(() => {
    if (queued) return; queued = true;
    requestAnimationFrame(() => { queued = false; lazyImgs(); });
  }).observe(document.body, { childList: true, subtree: true });
  lazyImgs();
}
