import { seen, resolved } from './progreso.mjs';
// KELO RPG · Fase 5A · Sociedad: clan, realeza y clasificaciones (cliente)
// ===========================================================================
// Clan con chat privado, rangos, tesoro, cinco reliquias (rubí/zafiro/
// esmeralda), expediciones de farmeo, edificios con mantenimiento, realeza
// por temporadas y seis clasificaciones. El servidor manda: poder del clan
// = maestría de todos sus miembros + reliquias. Este cliente solo pinta.
//
// Contrato (lo integra rpg.mjs): screenClan(ctx), screenCorona(ctx),
// screenTops(ctx) con ctx = { screen, api, esc, speakEN, toast, goWord }
// ===========================================================================

import { icon, emblemSVG, skylineSVG } from './icons.mjs?v=visual20';

const GEM_ICON = { rubi: '🔴', zafiro: '🔵', esmeralda: '🟢' };
const GEM_SVG = { rubi: 'ruby', zafiro: 'sapphire', esmeralda: 'emerald' };
// R8: gemas con engaste dorado pintadas (nada de faceta de stock ni emoji)
const GEM_ART = { rubi: 'recurso-rubi', zafiro: 'recurso-zafiro', esmeralda: 'recurso-esmeralda' };
const gemImg = (g, cls = '') => `<img class="k-ic-img ${cls}" src="./assets/r8/ui/iconos/${GEM_ART[g] || GEM_ART.rubi}.webp" alt="">`;
// R8: emblema de clan pintado (fuera el león cartoon vectorial)
const EMBLEM_ART = { lion: 'r8/ui/iconos/nav-clan', wolf: 'r8/mapa/medallon-propio-escudo',
  flame: 'r7/ui/iconos/especial-llama', eagle: 'r8/ui/iconos/pluma-fenix-verde',
  dragon: 'r7/ui/iconos/especial-rayo', bolt: 'r7/ui/iconos/especial-rayo',
  moon: 'r7/ui/iconos/mapa', star: 'r7/ui/iconos/trofeo',
  statue: 'r8/mapa/medallon-capital-corona', palm: 'r7/ui/iconos/cofre' };
const emblemArt = (sym, color) => `<div class="k-emblem-shield" style="--bc:${color}">
  <img class="k-emblem-painted" src="./assets/${EMBLEM_ART[sym] || EMBLEM_ART.lion}.webp" alt="Emblema del clan"></div>`;
const GEM_COLOR = { rubi: '#E5484D', zafiro: '#3E8FE0', esmeralda: '#1FA873' };
const RELIC_SVG = { espada: 'sword', casco: 'helmet', armadura: 'armor', escudo: 'shield', botas: 'boots' };
const bannerPrefs = () => {
  try { return JSON.parse(localStorage.getItem('kelo-clan-banner') || '{}'); } catch { return {}; }
};
const GEM_NAME = { rubi: 'Rubí', zafiro: 'Zafiro', esmeralda: 'Esmeralda' };

export async function screenClan(ctx) {
  const { screen, api, esc, speakEN, toast } = ctx;
  const root = document.createElement('div');
  root.className = 'f5-root';
  screen.innerHTML = '';
  screen.appendChild(root);
  let data = null;
  let expedition = null;
  let busy = false;

  async function load() {
    data = await api('/rpg-api/clan');
    paint();
  }
  async function act(path, body, okMsg) {
    if (busy) return null;
    busy = true;
    try {
      const out = await api(path, { method: 'POST', body });
      data = out;
      if (okMsg) toast(okMsg);
      paint();
      return out;
    } catch (e) {
      toast(e.message);
      return null;
    } finally { busy = false; }
  }

  function directoryHtml() {
    const rows = (data.directory || []).map((c) => `
      <div class="f5-row">
        <span class="f5-main">${c.emblem} <b>${esc(c.name)}</b> [${esc(c.tag)}]
          <small>nivel ${c.level} · ${c.membersCount}/${c.maxMembers} miembros · poder ${c.power.total}
          (📚 ${c.power.mastery} + reliquias ${c.power.relics})</small></span>
        ${data.clan ? '' : `<button type="button" class="f5-mini" data-join-id="${c.id}">Unirme</button>`}
      </div>`).join('');
    return `<section class="rpg-card"><h2>🏰 Clanes del mundo</h2>
      <p class="rpg-hint">Poder del clan = <b>maestría de inglés de todos sus miembros + sus cinco reliquias</b>.
      Cuanto más aprende tu gente, más fuerte es tu clan.</p>
      ${rows || '<p class="rpg-hint">Aún no hay clanes. Funda el primero y haz historia.</p>'}
    </section>`;
  }

  // Estandarte editable: forma + color + símbolo propio (sin emoji en inputs).
  // El símbolo viaja al servidor como el emblema de siempre; forma y color
  // se guardan en este dispositivo y visten tu escudo y tus reliquias.
  const banner = { shape: 'escudo', color: '#263D30', symbol: 'lion', emblem: '🦁', ...bannerPrefs() };
  const SYMBOLS = [['lion', '🦁', 'León'], ['wolf', '🐺', 'Lobo'], ['flame', '🔥', 'Llama'],
    ['eagle', '🦅', 'Águila'], ['dragon', '🐉', 'Dragón'], ['bolt', '⚡', 'Rayo'],
    ['moon', '🌙', 'Luna'], ['star', '⭐', 'Estrella'], ['statue', '🗽', 'Libertad'], ['palm', '🌴', 'Palma']];
  const COLORS = [['#263D30', 'Verde KELO'], ['#2B5EA8', 'Azul'], ['#5B2A86', 'Morado'],
    ['#8E1E3C', 'Rubí'], ['#8A5A10', 'Oro viejo'], ['#0E3A3A', 'Mar']];
  const SHAPES = [['escudo', 'Escudo'], ['estandarte', 'Estandarte'], ['redondo', 'Redondo']];

  function createJoinHtml() {
    return `<section class="rpg-card">
      <div class="k-found-scene">
        <div id="f5BannerArt">${emblemArt(banner.symbol, banner.color)}</div>
        <p class="k-found-name" id="f5BannerName">Tu casa, tu nombre</p>
        <p class="k-found-tag" id="f5BannerTag">Funda tu clan</p>
      </div>
      <div class="k-clan-inputs">
        <input class="rpg-input" id="f5ClanName" maxlength="28" placeholder="Nombre del clan" autocomplete="off">
        <input class="rpg-input" id="f5ClanTag" maxlength="5" placeholder="LOBOS" autocomplete="off" style="text-transform:uppercase">
      </div>
      <div class="k-pick-row" role="group" aria-label="Símbolo del estandarte"><span class="k-pick-lab">Símbolo</span>
        ${SYMBOLS.map(([sym, emb, label]) => `<button type="button" data-banner-symbol="${sym}" data-emblem="${emb}"
          class="${banner.symbol === sym ? 'on' : ''}" aria-label="${label}" aria-pressed="${banner.symbol === sym}">${icon(sym)}<small>${label}</small></button>`).join('')}
      </div>
      <div class="k-pick-row" role="group" aria-label="Color del estandarte"><span class="k-pick-lab">Color</span>
        ${COLORS.map(([c, label]) => `<button type="button" class="k-swatch${banner.color === c ? ' on' : ''}"
          data-banner-color="${c}" style="background:${c}" aria-label="${label}" aria-pressed="${banner.color === c}"></button>`).join('')}
      </div>
      <div class="k-pick-row" role="group" aria-label="Forma del estandarte"><span class="k-pick-lab">Forma</span>
        ${SHAPES.map(([sh, label]) => `<button type="button" data-banner-shape="${sh}"
          class="${banner.shape === sh ? 'on' : ''}" aria-pressed="${banner.shape === sh}">${label}</button>`).join('')}
      </div>
      <button type="button" class="rpg-btn" id="f5Create">${icon('castle')} Fundar mi clan</button>
      <p class="rpg-hint">Capital protegida, chat privado, tesoro y cinco reliquias. Hasta quien
      acaba de empezar contribuye farmeando piedras en expediciones.</p>
    </section>
    <section class="rpg-card k-join-card"><h2>${icon('banner')} ¿Ya tienes casa?</h2>
      <p class="rpg-hint">Únete con el código de invitación de un amigo.</p>
      <input class="rpg-input" id="f5JoinCode" maxlength="6" placeholder="Código (6 letras)" autocomplete="off" style="text-transform:uppercase">
      <button type="button" class="rpg-btn secondary" id="f5Join">Unirme con código</button>
    </section>`;
  }

  function expeditionHtml() {
    if (!expedition) {
      const gems = data.profile.society.gems;
      return `<section class="rpg-card"><h2>${icon('pickaxe')} Expediciones</h2>
        <p class="rpg-hint">Elige qué piedra buscar, responde inglés y gana piedras para las reliquias de tu clan.</p>
        <div class="k-exp-grid">
          ${Object.keys(GEM_SVG).map((g) => `<button type="button" class="k-exp-card" data-exp="${g}"
            style="--gc:${GEM_COLOR[g]}">${gemImg(g, 'huge')}<b>${GEM_NAME[g]}</b>
            <small>${{ rubi: 'sube el nivel', zafiro: 'sube la calidad', esmeralda: 'sube atributos' }[g]}<br>tienes ${gems[g]}</small>
            <span class="k-exp-go">Buscar ${GEM_NAME[g]}</span></button>`).join('')}
        </div>
        <p class="rpg-hint">Cada acierto en la expedición suma piedras al tesoro de tu clan.</p></section>`;
    }
    const ex = expedition.exercise;
    const opts = ex.options
      ? ex.options.map((o) => `<button type="button" class="rpg-opt" data-exp-answer="${esc(o)}">${esc(o)}</button>`).join('')
      : `<input class="rpg-input" id="f5ExpFree" placeholder="Escribe la palabra en inglés" autocomplete="off">
         <button type="button" class="rpg-btn" id="f5ExpFreeBtn">Comprobar</button>`;
    return `<section class="rpg-card"><h2>${gemImg(expedition.gem, 'big')} Expedición por ${esc(expedition.gemName)}</h2>
      <p class="rpg-prompt">${esc(ex.prompt)}</p>
      <button type="button" class="rpg-btn secondary" id="f5ExpSpeak">${icon('sound')} Escuchar en inglés</button>
      ${opts}<div id="f5ExpFeedback"></div></section>`;
  }

  function clanHtml() {
    const c = data.clan;
    const req = c.levelProgress.requirement;
    const bc = bannerPrefs().color || '#263D30';
    const relics = c.relics.map((r) => `
      <div class="f5-relic">
        <div class="f5-main"><b>${esc(r.name)}</b> <small>${esc(r.qualityName)} · ${esc(r.statName)} · poder ${r.power}</small></div>
        <div class="k-relic-stage" style="--bc:${bc}${['espada','casco','armadura','botas','corona'].includes(r.id) ? `;--relic:url(./assets/r7/objetos/reliquia-${r.id}-monumento.webp)` : ''}">
          <div class="k-relic-banner" aria-hidden="true"></div>
          <div class="k-relic-art q-epico">${['espada','casco','armadura','botas','corona'].includes(r.id)
          ? `<img class="k-relic-img" src="./assets/r7/objetos/reliquia-${r.id}-monumento.webp" alt="" loading="lazy">`
          : icon(RELIC_SVG[r.id] || 'sword')}</div>
          <div class="k-relic-pedestal" aria-hidden="true"></div>
        </div>
        ${Object.entries(r.paths).map(([path, p], i) => {
          const total = Math.min(10, p.max || 10);
          const on = Math.round((p.value / (p.max || 1)) * total);
          const gem = ['rubi', 'zafiro', 'esmeralda'][i] || 'rubi';
          return `<div class="f5-path"><span>${esc(p.name)} <b>${p.value}/${p.max}</b></span>
          ${p.nextCost ? `<button type="button" class="f5-mini" data-relic="${r.id}" data-path="${path}">Mejorar · ${gemImg(gem)} ${p.nextCost}</button>` : '<span>¡Máximo!</span>'}
          </div>
          <div class="k-sockets" aria-hidden="true">${Array.from({ length: total }, (_, j) =>
            `<i class="${j < on ? 'on-' + gem : ''}"></i>`).join('')}</div>`;
        }).join('')}
      </div>`).join('');
    const buildings = c.buildings.map((b) => `
      <div class="f5-row"><span class="f5-main">${b.icon} <b>${esc(b.name)}</b> ${b.level ? `nivel ${b.level}` : ''}
        <small>${esc(b.desc)}${b.level
          ? (b.active ? ` · ✅ activo hasta ${new Date(b.activeUntil).toLocaleDateString()}` : ' · 💤 beneficio apagado (sin mantenimiento)')
          : ` · exige clan nivel ${b.clanLevelRequired}`}</small></span>
        <span class="f5-btns">
          <button type="button" class="f5-mini" data-build="${b.id}">${b.level ? 'Mejorar' : 'Construir'} · 📦 ${b.buildCostWords}</button>
          ${b.level ? `<button type="button" class="f5-mini" data-maintain="${b.id}">Mantener · 📦 ${b.maintenanceWords}</button>` : ''}
        </span></div>`).join('');
    const members = c.members.map((m) => `
      <div class="f5-row"><span class="f5-main">${m.rankIcon} <b>${esc(m.name)}</b>${m.isLeader ? ' 👑 líder' : ''}
        <small>${esc(m.rankName)} · 📚 maestría ${m.mastery} · aportación ${m.contributionScore}
        (💎 ${m.contributions.gems} · 📦 ${m.contributions.words} · ⛏️ ${m.contributions.expeditions})</small></span>
        ${c.isLeader && !m.isLeader ? `<span class="f5-btns">
          <button type="button" class="f5-mini" data-promote="${m.id}">Ascender</button>
          <button type="button" class="f5-mini danger" data-kick="${m.id}">Expulsar</button></span>` : ''}
      </div>`).join('');
    const chat = c.chat.map((m) => `
      <div class="f5-chat"><b>${esc(m.name)}:</b> ${esc(m.text)}</div>`).join('')
      || '<p class="rpg-hint">Chat vacío. Saluda a tu clan.</p>';
    const historyRows = c.history.map((h) => `
      <div class="f5-hist">📜 ${esc(h.text)}</div>`).join('');
    return `
    <section class="rpg-card rpg-hero">
      <div class="rpg-avatar">${c.emblem}</div>
      <h1 class="rpg-name">${esc(c.name)} [${esc(c.tag)}]</h1>
      <p class="rpg-rank">Nivel ${c.level} · ${c.membersCount}/${c.maxMembers} miembros · tu rango: ${esc(c.myRank)}</p>
      <div class="rpg-stats">
        <div class="rpg-stat"><b>${c.power.total}</b><small>poder del clan</small></div>
        <div class="rpg-stat"><b>📚 ${c.power.mastery}</b><small>maestría de miembros</small></div>
        <div class="rpg-stat"><b>⚔️ ${c.power.relics}</b><small>poder de reliquias</small></div>
      </div>
      <p class="rpg-hint">🏰 ${esc(c.capital.name)} (protegida) · honor ${c.honor}</p>
      <div class="k-invite"><span>Código de invitación <b>${esc(c.inviteCode)}</b></span>
        <button type="button" class="f5-mini" id="f5CopyCode" data-code="${esc(c.inviteCode)}">Copiar código</button></div>
      ${req ? `<p class="rpg-hint">Para nivel ${c.level + 1}: donen palabras — ${c.levelProgress.units}/${req.units} unidades ·
        ${c.levelProgress.distinctWords}/${req.distinctWords} palabras distintas ·
        ${c.levelProgress.hardUnits}/${req.hardUnits} difíciles. Se consumen al donar.</p>` : '<p class="rpg-hint">¡Clan al nivel máximo!</p>'}
    </section>
    ${expeditionHtml()}
    <section class="rpg-card"><h2>${icon('diamond')} Tesoro y donaciones</h2>
      <div class="k-hoard" aria-hidden="true"><span class="k-hoard-coins"><img class="k-ic-img" src="./assets/r7/ui/iconos/recurso-oro.webp" alt=""><img class="k-ic-img" src="./assets/r7/ui/iconos/recurso-oro.webp" alt=""><img class="k-ic-img" src="./assets/r7/ui/iconos/recurso-oro.webp" alt=""></span><span class="k-hoard-gems"><img class="k-ic-img" src="./assets/r8/ui/iconos/recurso-rubi.webp" alt=""><img class="k-ic-img" src="./assets/r8/ui/iconos/recurso-zafiro.webp" alt=""><img class="k-ic-img" src="./assets/r8/ui/iconos/recurso-esmeralda.webp" alt=""></span></div>
      <div class="k-tesoro">
        <span class="k-pill gold"><img class="k-ic-img" src="./assets/r7/ui/iconos/recurso-oro.webp" alt=""> ${c.treasury.gold}</span>
        <span class="k-pill"><img class="k-ic-img" src="./assets/r8/ui/iconos/recurso-rubi.webp" alt=""> ${c.treasury.gems.rubi}</span>
        <span class="k-pill"><img class="k-ic-img" src="./assets/r8/ui/iconos/recurso-zafiro.webp" alt=""> ${c.treasury.gems.zafiro}</span>
        <span class="k-pill"><img class="k-ic-img" src="./assets/r8/ui/iconos/recurso-esmeralda.webp" alt=""> ${c.treasury.gems.esmeralda}</span>
        <span class="k-pill">${icon('word')} ${c.treasury.wordUnits} palabras</span>
      </div>
      <p class="rpg-hint">Tus piedras: <img class="k-ic-img" src="./assets/r8/ui/iconos/recurso-rubi.webp" alt=""> ${c.myGems.rubi} · <img class="k-ic-img" src="./assets/r8/ui/iconos/recurso-zafiro.webp" alt=""> ${c.myGems.zafiro} · <img class="k-ic-img" src="./assets/r8/ui/iconos/recurso-esmeralda.webp" alt=""> ${c.myGems.esmeralda}. Dona y el clan entero se hace fuerte.</p>
      <div class="f5-actions">
        ${Object.keys(GEM_ICON).map((g) => `<button type="button" class="rpg-btn secondary k-donate-btn" data-donate-gem="${g}">${gemImg(g)} Donar 1 ${GEM_NAME[g]}</button>`).join('')}
        <button type="button" class="rpg-btn secondary k-donate-btn" id="f5DonateGold"><img class="k-ic-img" src="./assets/r7/ui/iconos/recurso-oro.webp" alt=""> Donar 50 de oro</button>
      </div>
      <div class="f5-form">
        <input class="rpg-input" id="f5WordSearch" placeholder="Palabra a donar" autocomplete="off">
        <input class="rpg-input f5-qty" id="f5WordQty" type="number" min="1" value="1" inputmode="numeric">
      </div>
      <div id="f5WordResults"></div>
      <p class="rpg-hint">Donar palabras las consume: desarrollan el clan y alimentan edificios.
        Prodúcelas en la Zona de Maestría o cómpralas en el Mercado.</p>
    </section>
    <section class="rpg-card"><h2>⚔️ Las cinco reliquias</h2>
      <img class="k-relic-sala" src="./assets/r7/objetos/reliquias-sala-5.webp" alt="La sala de las cinco reliquias del clan" loading="lazy">
      <p class="rpg-hint">Rubí sube el nivel · zafiro la calidad · esmeralda los atributos.</p>
      <details class="k-how"><summary>¿Cómo se mejoran?</summary><p class="rpg-hint">Pertenecen al clan entero y todos contribuyen. Se paga con piedras del tesoro, que se farmean en expediciones.</p></details>
      ${relics}</section>
    <section class="rpg-card"><h2>🏗️ Edificios</h2>
      <details class="k-how"><summary>¿Cómo funcionan los edificios?</summary><p class="rpg-hint">Beneficios colectivos que piden mantenimiento en palabras: si dejan de recibir recursos se apagan, sin destruir lo construido.</p></details>
      ${buildings}</section>
    <section class="rpg-card"><h2>👥 Miembros y rangos</h2>${members}</section>
    <section class="rpg-card"><h2>💬 Chat del clan</h2>
      <div class="f5-chatbox">${chat}</div>
      <div class="f5-form">
        <input class="rpg-input" id="f5ChatText" maxlength="240" placeholder="Mensaje…" autocomplete="off">
        <button type="button" class="rpg-btn" id="f5ChatSend">Enviar</button>
      </div></section>
    <section class="rpg-card"><h2>📜 Historial</h2>${historyRows}
      <button type="button" class="rpg-btn secondary" id="f5Leave">Salir del clan</button>
    </section>`;
  }

  function paint() {
    root.innerHTML = data.clan
      ? clanHtml() + directoryHtml()
      : createJoinHtml() + expeditionHtml() + directoryHtml();
    wire();
  }

  function wire() {
    const paintBanner = () => {
      const art = root.querySelector('#f5BannerArt');
      if (art) art.innerHTML = emblemArt(banner.symbol, banner.color);
      try { localStorage.setItem('kelo-clan-banner', JSON.stringify(banner)); } catch { /* sin guardado */ }
    };
    root.querySelector('#f5CopyCode')?.addEventListener('click', async (e) => {
      const code = e.currentTarget.dataset.code;
      try { await navigator.clipboard.writeText(code); toast(`Código ${code} copiado. Compártelo con tu gente.`); }
      catch { toast(`Tu código es ${code}. Cópialo y compártelo.`); }
    });
    root.querySelector('#f5ClanName')?.addEventListener('input', (e) => {
      const el = root.querySelector('#f5BannerName');
      if (el) el.textContent = e.target.value.trim() || 'Tu casa, tu nombre';
    });
    root.querySelector('#f5ClanTag')?.addEventListener('input', (e) => {
      const el = root.querySelector('#f5BannerTag');
      if (el) el.textContent = e.target.value.trim() ? `[${e.target.value.trim().toUpperCase()}]` : 'Funda tu clan';
    });
    root.querySelectorAll('[data-banner-symbol]').forEach((b) => b.addEventListener('click', () => {
      banner.symbol = b.dataset.bannerSymbol; banner.emblem = b.dataset.emblem;
      root.querySelectorAll('[data-banner-symbol]').forEach((x) => {
        x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b));
      });
      paintBanner();
    }));
    root.querySelectorAll('[data-banner-color]').forEach((b) => b.addEventListener('click', () => {
      banner.color = b.dataset.bannerColor;
      root.querySelectorAll('[data-banner-color]').forEach((x) => {
        x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b));
      });
      paintBanner();
    }));
    root.querySelectorAll('[data-banner-shape]').forEach((b) => b.addEventListener('click', () => {
      banner.shape = b.dataset.bannerShape;
      root.querySelectorAll('[data-banner-shape]').forEach((x) => {
        x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b));
      });
      paintBanner();
    }));
    root.querySelector('#f5Create')?.addEventListener('click', () => {
      paintBanner();
      act('/rpg-api/clan/create', {
        name: root.querySelector('#f5ClanName').value,
        tag: root.querySelector('#f5ClanTag').value,
        emblem: banner.emblem,
      }, '🏰 ¡Clan fundado! Tu capital está protegida.');
    });
    root.querySelector('#f5Join')?.addEventListener('click', () => act('/rpg-api/clan/join',
      { code: root.querySelector('#f5JoinCode').value }, '🛡️ ¡Bienvenido al clan!'));
    root.querySelectorAll('[data-join-id]').forEach((b) => b.addEventListener('click',
      () => act('/rpg-api/clan/join', { clanId: b.dataset.joinId }, '🛡️ ¡Bienvenido al clan!')));
    root.querySelector('#f5Leave')?.addEventListener('click',
      () => act('/rpg-api/clan/leave', {}, 'Saliste del clan.'));
    root.querySelectorAll('[data-kick]').forEach((b) => b.addEventListener('click',
      () => act('/rpg-api/clan/kick', { memberId: b.dataset.kick }, 'Miembro expulsado.')));
    root.querySelectorAll('[data-promote]').forEach((b) => b.addEventListener('click', async () => {
      const member = data.clan.members.find((m) => m.id === b.dataset.promote);
      const order = ['recluta', 'soldado', 'capitan', 'general', 'comandante'];
      const next = order[Math.min(order.length - 1, order.indexOf(member.rank) + 1)];
      await act('/rpg-api/clan/promote', { memberId: b.dataset.promote, rank: next },
        `⭐ ${member.name} ascendió.`);
    }));
    const sendChat = () => {
      const input = root.querySelector('#f5ChatText');
      if (input.value.trim()) act('/rpg-api/clan/chat', { text: input.value });
    };
    root.querySelector('#f5ChatSend')?.addEventListener('click', sendChat);
    root.querySelector('#f5ChatText')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') sendChat();
    });
    root.querySelectorAll('[data-donate-gem]').forEach((b) => b.addEventListener('click',
      () => act('/rpg-api/clan/donate-gems', { gem: b.dataset.donateGem, qty: 1 },
        '💎 Piedra donada al tesoro.')));
    root.querySelector('#f5DonateGold')?.addEventListener('click',
      () => act('/rpg-api/clan/donate-gold', { amount: 50 }, '🪙 Oro donado al tesoro.'));
    root.querySelectorAll('[data-relic]').forEach((b) => b.addEventListener('click',
      () => act('/rpg-api/clan/relic/upgrade',
        { relic: b.dataset.relic, path: b.dataset.path }, '⚔️ ¡Reliquia mejorada!')));
    root.querySelectorAll('[data-build]').forEach((b) => b.addEventListener('click',
      () => act('/rpg-api/clan/building/build', { buildingId: b.dataset.build },
        '🏗️ Edificio listo y activo.')));
    root.querySelectorAll('[data-maintain]').forEach((b) => b.addEventListener('click',
      () => act('/rpg-api/clan/building/maintain', { buildingId: b.dataset.maintain },
        '✅ Mantenimiento pagado: beneficio activo.')));
    // Buscar palabra para donar (inventario propio).
    const search = root.querySelector('#f5WordSearch');
    if (search) {
      let timer = null;
      search.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(async () => {
          const q = search.value.trim();
          const box = root.querySelector('#f5WordResults');
          if (!q) { box.innerHTML = ''; return; }
          try {
            const inv = await api(`/rpg-api/market/inventory?q=${encodeURIComponent(q)}`);
            box.innerHTML = (inv.inventory || []).map((r) => `
              <button type="button" class="f5-row" data-donate-word="${r.rank}">
                <span class="f5-main"><b>${esc(r.word)}</b> <small>${esc(r.meaning)}</small></span>
                <span>📦 ${r.units} · donar</span></button>`).join('')
              || '<p class="rpg-hint">No tienes unidades de esa palabra. Prodúcela en Maestría o cómprala en el Mercado.</p>';
            box.querySelectorAll('[data-donate-word]').forEach((b) => b.addEventListener('click',
              () => act('/rpg-api/clan/donate-words', {
                rank: Number(b.dataset.donateWord),
                qty: Number(root.querySelector('#f5WordQty').value || 1),
              }, '📦 Palabras donadas: el clan crece contigo.')));
          } catch (e) { toast(e.message); }
        }, 300);
      });
    }
    // Expediciones.
    root.querySelectorAll('[data-exp]').forEach((b) => b.addEventListener('click', async () => {
      const out = await act('/rpg-api/expedition/start', { gem: b.dataset.exp });
      if (out?.expedition) {
        expedition = out.expedition;
        seen(expedition.exercise);
        speakEN(expedition.exercise.speak);
        paint();
      }
    }));
    root.querySelector('#f5ExpSpeak')?.addEventListener('click',
      () => speakEN(expedition.exercise.speak));
    const answerExp = async (value) => {
      speakEN(expedition.exercise.speak);
      const out = await act('/rpg-api/expedition/answer',
        { id: expedition.id, answer: value });
      if (!out) return;
      const r = out.result;
      resolved(expedition.exercise, r);
      expedition = null;
      paint();
      toast(r.correct
        ? `⛏️ ¡${r.gemsWon} ${GEM_ICON[r.gem]} ${GEM_NAME[r.gem]}! Dónalas a tu clan.`
        : `💪 Casi: era «${r.answer}». ${r.reteach ? `${r.reteach.word} = ${r.reteach.meaning}.` : ''}`);
    };
    root.querySelectorAll('[data-exp-answer]').forEach((b) => b.addEventListener('click',
      () => answerExp(b.dataset.expAnswer)));
    root.querySelector('#f5ExpFreeBtn')?.addEventListener('click',
      () => answerExp(root.querySelector('#f5ExpFree').value));
  }

  await load();
}

export async function screenCorona(ctx) {
  const { screen, api, esc, toast } = ctx;
  const root = document.createElement('div');
  root.className = 'f5-root';
  screen.innerHTML = '';
  screen.appendChild(root);
  let data = await api('/rpg-api/royalty');
  let busy = false;

  function paint() {
    const r = data.royalty;
    const nowIdx = r.titles.findIndex((t) => r.title?.id === t.id);
    const prevMin = nowIdx > 0 ? r.titles[nowIdx].minPoints : 0;
    const nextMin = r.nextTitle?.minPoints || r.titles[r.titles.length - 1]?.minPoints || 1;
    const pct = r.nextTitle
      ? Math.max(4, Math.min(100, Math.round(((r.points - prevMin) / Math.max(1, nextMin - prevMin)) * 100)))
      : 100;
    const ladder = r.titles.map((t, i) => {
      const cls = i === nowIdx ? 'now' : i < nowIdx ? 'done' : i === nowIdx + 1 ? 'next' : 'locked';
      const ic = i >= 2 ? 'crown' : i === 1 ? 'medal-silver' : 'medal-bronze';
      return `<div class="k-step ${cls}" style="margin-left:${i * 10}px">
        ${icon(ic)}
        <span><b>${esc(t.name)}</b><small>${t.minPoints} puntos${i === nowIdx ? ' · tu título' : i === nowIdx + 1 ? ' · el siguiente' : ''}</small></span>
        <span class="k-step-mult">×${t.mult}</span></div>`;
    }).join('');
    root.innerHTML = `<section class="rpg-card">
      <div class="k-crown-scene">
        <img class="k-crown-hero k-crown-art" src="./assets/r8/objetos/corona-5-puntas.webp" alt="Corona de la temporada">
        <div class="k-crown-pedestal" aria-hidden="true"></div>
        <h1 class="rpg-name">${r.title ? esc(r.title.name) : 'Sin título aún'}</h1>
        <span class="k-crown-points"><img class="k-ic-img" src="./assets/r7/ui/iconos/recurso-oro.webp" alt=""> ${r.points} puntos de nobleza · ×${r.mult}</span>
        <div class="k-next-bar">
          <div class="rpg-meter" role="img" aria-label="Progreso al siguiente título ${pct}%"><i style="width:${pct}%"></i></div>
          <p>${r.nextTitle
            ? `Te faltan <b>${r.nextTitle.pointsLeft}</b> para <b>${esc(r.nextTitle.name)}</b>`
            : '¡Título máximo de la temporada!'}</p>
        </div>
      </div>
      <div class="k-ladder">${ladder}</div>
      <p class="rpg-hint">Temporada hasta el ${new Date(r.seasonEndsAt).toLocaleDateString()}: al reiniciar,
      los puntos vuelven a cero y la corona se defiende estudiando. Donado en tu vida: <img class="k-ic-img" src="./assets/r7/ui/iconos/recurso-oro.webp" alt=""> ${r.crownGold}.</p>
    </section>
    ${r.nextTitle ? `<section class="rpg-card k-crown-routes"><h2>${icon('compass')} Cómo acortar los ${r.nextTitle.pointsLeft} puntos</h2>
      <div class="k-route"><b><img class="k-ic-img" src="./assets/r7/ui/iconos/recurso-oro.webp" alt=""> Donar oro</b><span>${r.nextTitle.pointsLeft} de oro = ${r.nextTitle.pointsLeft} puntos directos, hoy mismo.</span>
        <button type="button" class="rpg-btn secondary" id="kRouteGold">Donar ${Math.min(50, r.nextTitle.pointsLeft)} ahora</button></div>
      <div class="k-route"><b>${icon('word')} Donar palabras</b><span>Suman ×${r.wordBonus} su cotización: una palabra de 20 da 40 puntos. Producirlas es gratis; comprarlas baratas en la plaza, también.</span>
        <div class="k-flow-row"><button type="button" class="rpg-btn secondary" data-kgo="maestria">${icon('learn')} Producir</button>
        <button type="button" class="rpg-btn secondary" data-kgo="mercado">${icon('market')} Gangas</button></div></div>
      <div class="k-route"><b>${icon('boss')} Ganar oro jugando</b><span>Jefes, cofres y ventas en la plaza llenan la bolsa sin gastar un dólar.</span>
        <button type="button" class="rpg-btn secondary" data-kgo="jefes">${icon('swords')} Ir por un jefe</button></div>
    </section>` : ''}
    <section class="rpg-card"><h2><img class="k-ic-img" src="./assets/r8/objetos/corona-5-puntas.webp" alt=""> Donar a la corona</h2>
      <details class="k-how"><summary>¿Cómo funciona la corona?</summary>
      <p class="rpg-hint">El oro da puntos directos. Las palabras dan <b>bonificación ×${r.wordBonus}
        sobre su cotización</b>: una palabra que vale 20 da 40 puntos. Por eso a los ricos
        les conviene comprarte tus palabras en el Mercado en vez de donar su oro.
        Tú decides: ¿inviertes en tu equipo o compites por la corona?</p></details>
      <div class="f5-form">
        <input class="rpg-input" id="f5RoyGold" type="number" min="1" value="50" inputmode="numeric" aria-label="Oro a donar">
        <button type="button" class="rpg-btn" id="f5RoyGoldBtn">Donar oro</button>
      </div>
      <div class="f5-form">
        <input class="rpg-input" id="f5RoySearch" placeholder="Palabra a donar" autocomplete="off">
        <input class="rpg-input f5-qty" id="f5RoyQty" type="number" min="1" value="1" inputmode="numeric" aria-label="Cantidad">
      </div>
      <div id="f5RoyResults"></div>
      <p class="rpg-hint">Cada donación acerca tu próximo título y sube tu multiplicador de temporada.</p>
    </section>`;
    root.querySelector('#kRouteGold')?.addEventListener('click', () => {
      root.querySelector('#f5RoyGold').value = Math.min(50, r.nextTitle?.pointsLeft || 50);
      root.querySelector('#f5RoyGoldBtn').click();
    });
    root.querySelector('#f5RoyGoldBtn').addEventListener('click', async () => {
      if (busy) return; busy = true;
      try {
        data = await api('/rpg-api/royalty/donate-gold', {
          method: 'POST',
          body: { amount: Number(root.querySelector('#f5RoyGold').value || 0) },
        });
        toast(data.royaltyDonation.titleUp
          ? `👑 ¡Nuevo título: ${data.royaltyDonation.title.name}!`
          : `👑 +${data.royaltyDonation.awarded} puntos de nobleza.`);
        window.__keloVisual?.donateCeremony?.(data.royaltyDonation.awarded);
        paint();
      } catch (e) { toast(e.message); } finally { busy = false; }
    });
    const search = root.querySelector('#f5RoySearch');
    let timer = null;
    search.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const q = search.value.trim();
        const box = root.querySelector('#f5RoyResults');
        if (!q) { box.innerHTML = ''; return; }
        try {
          const inv = await api(`/rpg-api/market/inventory?q=${encodeURIComponent(q)}`);
          box.innerHTML = (inv.inventory || []).map((row) => `
            <button type="button" class="f5-row" data-roy-word="${row.rank}">
              <span class="f5-main"><b>${esc(row.word)}</b> <small>${esc(row.meaning)}</small></span>
              <span>📦 ${row.units} · donar</span></button>`).join('')
            || '<p class="rpg-hint">No tienes unidades de esa palabra.</p>';
          box.querySelectorAll('[data-roy-word]').forEach((b) => b.addEventListener('click', async () => {
            if (busy) return; busy = true;
            try {
              data = await api('/rpg-api/royalty/donate-words', {
                method: 'POST',
                body: {
                  rank: Number(b.dataset.royWord),
                  qty: Number(root.querySelector('#f5RoyQty').value || 1),
                },
              });
              toast(`👑 +${data.royaltyDonation.awarded} puntos de nobleza.`);
              paint();
            } catch (e) { toast(e.message); } finally { busy = false; }
          }));
        } catch (e) { toast(e.message); }
      }, 300);
    });
  }
  paint();
}

export async function screenTops(ctx) {
  const { screen, api, esc } = ctx;
  const data = await api('/rpg-api/rankings');
  const tables = Object.values(data.rankings).map((t, ti) => {
    const FACES = [
      ['#F2C894', '#3A2410', '#5B2A86'], ['#C98A5E', '#120C28', '#12805C'],
      ['#F7D7B0', '#7A4A22', '#2B5EA8'], ['#A96B42', '#0A0F24', '#8E1E3C']];
    const faceSVG = (name, pos) => {
      let h = 0; for (const ch of String(name || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      const [skin, hair, cloth] = FACES[h % FACES.length];
      return `<span class="k-face" aria-hidden="true"><svg viewBox="0 0 64 64">
        <rect width="64" height="64" fill="#16224E"/>
        <circle cx="32" cy="30" r="27" fill="#FFD98A" opacity=".16"/>
        ${h % 2 ? `<path d="M15 24c-2 14 0 26 5 36h6c-4-12-5-24-3-36Z M49 24c2 14 0 26-5 36h-6c4-12 5-24 3-36Z" fill="${hair}"/>` : ''}
        <path d="M6 64c2-14 12-20 26-20s24 6 26 20Z" fill="${cloth}"/>
        <path d="M26 46h12l-6 8Z" fill="#FFF3D0" opacity=".85"/>
        <rect x="27" y="38" width="10" height="9" rx="3" fill="${skin}"/>
        <circle cx="16.5" cy="30" r="3.4" fill="${skin}"/><circle cx="47.5" cy="30" r="3.4" fill="${skin}"/>
        <ellipse cx="32" cy="29" rx="15.5" ry="16.5" fill="${skin}"/>
        <path d="M16.5 27a15.5 16 0 0 1 31 0c-1-8-6-12-10-13-5 3-12 3-17 0-2.4 3-3.6 7-4 13Z" fill="${hair}"/>
        <path d="M22 28.4c1.6-1 3.4-1 5 0M37 28.4c1.6-1 3.4-1 5 0" fill="none" stroke="${hair}" stroke-width="1.9" stroke-linecap="round"/>
        <ellipse cx="24.6" cy="31.4" rx="2.5" ry="2.9" fill="#FFF"/><ellipse cx="39.4" cy="31.4" rx="2.5" ry="2.9" fill="#FFF"/>
        <circle cx="24.6" cy="31.8" r="1.45" fill="#14102A"/><circle cx="39.4" cy="31.8" r="1.45" fill="#14102A"/>
        <path d="M32 33.4l-1.4 3.4h2.6" fill="none" stroke="#00000055" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="21" cy="37" r="2.6" fill="#E5484D" opacity=".28"/><circle cx="43" cy="37" r="2.6" fill="#E5484D" opacity=".28"/>
        <path d="M26.4 40.4c3.2 2.8 8 2.8 11.2 0" fill="none" stroke="#14102A" stroke-width="2.3" stroke-linecap="round"/>
        ${pos === 1 ? '<path d="M20 12l3-7 6 6 3-8 3 8 6-6 3 7Z" fill="#F5B544" stroke="#7A4E0C" stroke-width="1.6" stroke-linejoin="round"/>' : ''}
      </svg></span>`;
    };
    const podium = t.top.length >= 3 ? `<div class="k-podium">
      ${[[t.top[1], 2, 'medal-silver'], [t.top[0], 1, 'medal-gold'], [t.top[2], 3, 'medal-bronze']]
        .map(([r, pos, ic]) => `<div class="k-pod p${pos}">${faceSVG(r.name, pos)}${icon(ic)}
          <div class="k-pos">#${pos}</div><b>${esc(r.name)}</b>
          ${r.title ? `<small>${esc(r.title)}</small>` : ''}<small>${r.value}</small></div>`).join('')}
    </div>` : '';
    const rest = (t.top.length >= 3 ? t.top.slice(3) : t.top).map((r) => `
      <div class="f5-row${t.me && r.position === t.me.position ? ' k-me' : ''}">
        <span class="k-avatar-init sm" aria-hidden="true">${esc((r.name || '?').trim().charAt(0).toUpperCase())}</span>
        <span class="f5-main"><b>#${r.position}</b> ${esc(r.name)}
        ${r.title ? `<small>${esc(r.title)}</small>` : ''}</span><b>${r.value}</b></div>`).join('');
    const meBar = ti === 0 && t.me ? `<div class="k-me-sticky">${icon('hero')}
      <b>#${t.me.position}</b> Tú<span>${t.me.value} · ${esc(t.unit || '')}</span></div>` : '';
    return `<section class="rpg-card"><h2>${icon(ti === 0 ? 'trophy' : 'medal')} ${esc(t.name)}</h2>
      <p class="rpg-hint">${esc(t.unit)}${t.me ? ` · vas <b>#${t.me.position}</b> con ${t.me.value}` : ''}</p>
      ${podium}
      ${t.top.length ? rest : '<p class="rpg-hint">Tabla vacía por ahora: sé el primero.</p>'}
      ${meBar}
    </section>`;
  }).join('');
  screen.innerHTML = `<section class="rpg-card"><h2>${icon('trophy')} Clasificaciones</h2>
    <p class="rpg-hint">Seis formas de ser el mejor, cada una con su tabla. Elige tu gloria.</p>
    </section>${tables}`;
}
