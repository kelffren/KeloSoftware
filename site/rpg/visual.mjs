// KELO RPG · Capa visual Rondas 1-2: navegación de 5 destinos, iconografía
// propia (traduce los emojis-icono del servidor a SVG de la casa), luz por
// lugar, aviso técnico discreto y feedback de juego. SOLO piel: no cambia
// mecánicas, contratos API ni balance; reutiliza las pestañas originales
// como motor de navegación (los enlaces ?tab= siguen funcionando).
import { icon, chestSVG, skylineSVG, emblemSVG, EMBLEM_SYMBOL } from './icons.mjs?v=visual4';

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

// ---------- Navegación 5 destinos + sub-navegación ----------
const nav = document.createElement('nav');
nav.className = 'k-nav'; nav.setAttribute('aria-label', 'Destinos del juego');
nav.innerHTML = `<div class="k-nav-in">${DESTS.map((d) =>
  `<button type="button" data-dest="${d.id}">${icon(d.ic)}<span>${d.label}</span></button>`).join('')}</div>`;
const subnav = document.createElement('nav');
subnav.className = 'k-subnav'; subnav.setAttribute('aria-label', 'Secciones');
const dock = document.createElement('div');
dock.className = 'k-dock';
dock.append(subnav, nav);
document.body.append(dock);
nav.addEventListener('click', (e) => {
  const b = e.target.closest('[data-dest]'); if (!b) return;
  goTab(lastTab[b.dataset.dest]);
});
subnav.addEventListener('click', (e) => {
  const b = e.target.closest('[data-subtab]'); if (!b) return;
  goTab(b.dataset.subtab);
});

function paintNav() {
  const tab = currentTab();
  const dest = tabDest(tab);
  if (DESTS.some((d) => d.tabs.some(([t]) => t === tab))) lastTab[dest.id] = tab;
  document.body.dataset.place = PLACE[tab] || 'heroe';
  const hasProfile = !$('#tabs')?.hidden;
  dock.style.display = hasProfile ? '' : 'none';
  const hasSub = hasProfile && dest.tabs.length > 1;
  subnav.style.display = hasSub ? '' : 'none';
  document.body.classList.toggle('has-sub', hasSub);
  $$('.k-nav [data-dest]').forEach((b) => b.classList.toggle('on', b.dataset.dest === dest.id));
  const key = dest.id + ':' + tab;
  if (subnav.dataset.key !== key) {
    subnav.dataset.key = key;
    subnav.innerHTML = dest.tabs.map(([t, label, ic]) =>
      `<button type="button" data-subtab="${t}" class="${t === tab ? 'on' : ''}">${icon(ic)}${label}</button>`).join('');
  }
}

// ---------- Aviso técnico: punto discreto + hoja ----------
const warn = $('#persistWarn');
const dot = document.createElement('button');
dot.type = 'button'; dot.className = 'k-notice-dot'; dot.hidden = true;
dot.setAttribute('aria-label', 'Aviso del servidor');
dot.innerHTML = icon('warn');
$('.rpg-top')?.insertBefore(dot, $('#goldChip'));
function paintDot() { dot.hidden = !warn || warn.hidden; }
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
      av.outerHTML = `<div class="k-emblem-shield">${emblemSVG(EMBLEM_SYMBOL[txt] || 'lion',
        prefs.color || '#263D30', prefs.shape || 'escudo')}</div>`;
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
      const tpl = document.createElement('template');
      tpl.innerHTML = icon(name);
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
    ic.innerHTML = chestSVG('ready');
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
      hero.innerHTML = `<div class="k-price-hero">${icon('coin')} ${last}</div>
        <p class="rpg-hint" style="margin:2px 0 0">último precio${varHtml}</p>`;
      wordCard.insertBefore(hero, quote);
    }
    if (quote && prices.length > 1) {
      const min = Math.min(...prices), max = Math.max(...prices), range = max - min || 1;
      const pts = prices.map((p, i) => `${(i / (prices.length - 1)) * 340},${56 - ((p - min) / range) * 46}`).join(' ');
      const up = prices[prices.length - 1] >= prices[0];
      const svg = document.createElement('div');
      svg.innerHTML = `<svg class="k-spark" viewBox="0 0 340 64" preserveAspectRatio="none" aria-hidden="true">
        <polyline points="${pts}" fill="none" stroke="${up ? '#2EE6A8' : '#FF5A5A'}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
        <polyline points="0,64 ${pts} 340,64" fill="${up ? 'rgba(46,230,168,.14)' : 'rgba(255,90,90,.14)'}" stroke="none"/></svg>`;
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
    return `<div class="k-reward-chip" style="animation-delay:${0.55 + i * 0.16}s">
    ${icon(r.icon || 'coin')}<b data-count="${Number.isFinite(num) ? num : ''}" data-prefix="${prefix}">${amt}</b>
    <small>${String(r.label || '').replace(/[<>&"]/g, '')}</small></div>`;
  }).join('');
  back.innerHTML = `<div class="k-confetti">${confetti}</div>
    <div class="k-ceremony-in">${chestSVG('opening')}
      <h2>¡Cofre abierto!</h2>
      <div class="k-rewards-row">${chips}</div>
      <button type="button" class="rpg-btn">${icon('check')} A seguir jugando</button></div>`;
  setTimeout(() => {
    const c = back.querySelector('.k-chest');
    if (c) c.outerHTML = chestSVG('open');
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
  }, 650);
  back.addEventListener('click', () => back.remove());
  document.body.appendChild(back);
  if (navigator.vibrate) navigator.vibrate(15);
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
    crack.innerHTML = '<svg viewBox="0 0 120 120"><path d="M60 6 50 34l16 12-12 20 14 16-10 32" fill="none" stroke="#0A0F24" stroke-width="5" stroke-linejoin="round"/><path d="M50 34 30 44M66 46l20-6M54 66l-22 8M68 82l20 10" fill="none" stroke="#0A0F24" stroke-width="4" stroke-linecap="round"/></svg>';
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
  el.innerHTML = `<div class="k-lu-ring">${icon('crown')}</div><b>¡Nueva aura! Rango ${rank}/9</b>`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2000);
  if (navigator.vibrate) navigator.vibrate(20);
}
function donateCeremony(points) {
  document.querySelector('.k-levelup')?.remove();
  const el = document.createElement('div');
  el.className = 'k-levelup';
  el.innerHTML = `<div class="k-lu-ring">${icon('crown')}</div><b>+${Number(points) || 0} puntos de nobleza</b>`;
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
