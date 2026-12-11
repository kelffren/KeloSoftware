// KELO World · Fase 5B · mapa, guerra de clanes y diplomacia (cliente)
// ============================================================================
// Mundo compartido: rejilla de territorios con dueño/vida/producción/daño
// por clan, guerra semanal asincrónica resolviendo inglés, diplomacia
// (alianzas/coaliciones/confederaciones/traiciones/rendición/vasallaje),
// saqueo del 10% de un recurso, honor y KELO CHRONICLES. El servidor
// manda en todo daño, saqueo y tratado; este cliente solo pinta.
// Contrato (lo integra rpg.mjs): screenMundo(ctx).
// ============================================================================

import { icon, EMBLEM_SYMBOL } from './icons.mjs?v=visual8';

const GEM_ICON = { rubi: '🔴', zafiro: '🔵', esmeralda: '🟢' };
const TREATY_NAME = { alianza: 'Alianza', coalicion: 'Coalición', confederacion: 'Confederación' };

export async function screenMundo(ctx) {
  const { screen, api, esc, speakEN, toast } = ctx;
  const root = document.createElement('div');
  root.className = 'f6-root';
  screen.innerHTML = '';
  screen.appendChild(root);
  let data = null;      // respuesta /rpg-api/world {world, profile, persistent}
  let selectedId = null;
  let battle = null;    // batalla en curso {id, mode, exercise, territory}
  let feedback = '';
  let busy = false;
  let zoom = 1;

  const world = () => data?.world;
  const selected = () => world()?.territories.find((t) => t.id === selectedId);

  async function load() {
    data = await api('/rpg-api/world');
    if (!selectedId) {
      const mine = world().territories.find((t) => t.capital && t.mine)
        || world().territories.find((t) => t.mine);
      selectedId = mine?.id || world().territories[0]?.id;
    }
    paint();
  }

  async function act(path, body, okMsg) {
    if (busy) return null;
    busy = true;
    try {
      const out = await api(path, { method: 'POST', body });
      if (out.world) data = out;
      if (okMsg) toast(okMsg);
      paint();
      return out;
    } catch (e) {
      toast(e.message);
      return null;
    } finally { busy = false; }
  }

  function ratesText(t) {
    const parts = [];
    for (const g of Object.keys(GEM_ICON)) {
      if (t.rates[g]) parts.push(`${GEM_ICON[g]} ${t.rates[g]}/h`);
    }
    if (t.rates.gold) parts.push(`🪙 ${t.rates.gold}/h`);
    return parts.join(' · ') || 'sin producción';
  }

  const KIND_SVG = { mina_rubi: 'ruby', mina_zafiro: 'sapphire', mina_esmeralda: 'emerald',
    llanura: 'wheat', puerto: 'anchor', fortaleza: 'brick', academia: 'school' };
  const CLAN_COLORS = ['#8E1E3C', '#5B2A86', '#8A5A10', '#0E5A6E', '#7A2A5E', '#4A5E10'];
  const clanColor = (id) => {
    let hash = 0;
    for (const ch of String(id || '')) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    return CLAN_COLORS[hash % CLAN_COLORS.length];
  };

  // R5: el zoom escala el territorio pintado desde el foco (atacado >
  // seleccionado > capital), no solo ensancha la rejilla.
  function zoomOrigin(w) {
    const cols = w.map.cols || 8;
    const rows = Math.max(1, Math.ceil(w.territories.length / cols));
    const focus = w.territories.find((t) => t.mine && ((t.damageByClan || []).length || t.hpPct < 70))
      || w.territories.find((t) => t.id === selectedId)
      || w.territories.find((t) => t.capital) || w.territories[0];
    const i = Math.max(0, w.territories.indexOf(focus));
    const x = ((i % cols) + 0.5) / cols * 100;
    const y = (Math.floor(i / cols) + 0.5) / rows * 100;
    return `${x.toFixed(1)}% ${y.toFixed(1)}%`;
  }

  function mapHtml() {
    const w = world();
    const mineN = w.territories.filter((t) => t.mine).length;
    const enemyN = w.territories.filter((t) => t.ownerClanId && !t.mine && !t.ally).length;
    const cells = w.territories.map((t) => {
      const enemy = Boolean(t.ownerClanId && !t.mine && !t.ally);
      const frontier = t.frontier && !t.mine;
      const initial = t.ownerName ? t.ownerName.trim().charAt(0).toUpperCase() : '';
      const medallion = t.capital
        ? icon('crown', 'k-cap-big')
        : icon(KIND_SVG[t.kind] || 'map', 'k-cell-kind')
          + (initial ? `<span class="k-owner-seal" aria-hidden="true">${esc(initial)}</span>` : '');
      const resource = ['mina_rubi', 'mina_zafiro', 'mina_esmeralda'].includes(t.kind) && !t.capital && (t.ownerClanId || frontier)
        ? `<span class="k-cell-res" aria-hidden="true">${icon(KIND_SVG[t.kind])}</span>` : '';
      const attacked = t.mine && ((t.damageByClan || []).length > 0 || t.hpPct < 70);
      return `
      <button type="button" class="f6-cell${t.mine ? ' mine' : ''}${t.ally ? ' ally' : ''}${enemy ? ' enemy' : ''}${frontier ? ' frontier' : ''}${t.id === selectedId ? ' on' : ''}${t.capital ? ' capital' : ''}${attacked ? ' attacked' : ''}" data-kind="${esc(t.kindName || '')}"
        data-territory="${t.id}" aria-label="${esc(t.name)}${t.ownerName ? `, de ${esc(t.ownerName)}` : ', sin dueño'}${t.capital ? ', capital protegida' : ''}">
        ${medallion}${resource}
        ${frontier ? `<span class="k-cell-front" aria-hidden="true">${icon('swords')}</span>` : ''}
        ${attacked ? `<span class="k-cell-attacked" aria-hidden="true">${icon('swords')}</span>` : ''}
        <span class="k-cell-name" aria-hidden="true">${esc(t.name)}</span>
        <span class="f6-hpbar"><i style="width:${t.hpPct}%"></i></span>
      </button>`;
    }).join('');
    return `<section class="rpg-card k-world-card"><h2>${icon('map')} KELO World · semana de guerra</h2>
      <div class="k-war-banner"><span class="mine">${icon('banner')} Tuyos <b>${mineN}</b></span>
        <span class="vs" aria-hidden="true">⚔</span>
        <span class="enemy">${icon('blackflag')} Otro clan <b>${enemyN}</b></span>
        <span class="cap">${icon('crown')} Capital protegida</span></div>
      <div class="k-map-tools" role="group" aria-label="Zoom del mapa">
        <button type="button" data-zoom="1" class="${zoom === 1 ? 'on' : ''}">Territorio</button>
        <button type="button" data-zoom="1.6" class="${zoom === 1.6 ? 'on' : ''}">Detalle</button>
        <button type="button" data-zoom="2.3" class="${zoom === 2.3 ? 'on' : ''}">Zoom</button>
      </div>
      <div class="k-map-scroll k-zoom-${String(zoom).replace('.', '')}"><div class="f6-map" style="grid-template-columns:repeat(${w.map.cols},1fr);transform:scale(${zoom});transform-origin:${zoomOrigin(w)}">${cells}</div></div>
      <div class="k-legend">
        <span><i style="background:#12805C"></i> Tuyo</span>
        <span><i style="background:#2B5EA8"></i> Aliado</span>
        <span><i style="background:#8E1E3C"></i> Otro clan</span>
        <span><i style="background:#2B3A6E"></i> Libre</span>
        <span>${icon('swords')} Frontera atacable</span>
      </div>
      <p class="rpg-hint">Toca un territorio para ver dueño, vida de guerra, producción y atacar.</p>
      <details class="k-how"><summary>¿Cómo se conquista?</summary>
      <p class="rpg-hint">Todos los clanes comparten este mapa. Ataca desde tus fronteras
      resolviendo inglés: el daño es acumulativo toda la semana y varios clanes pueden
      golpear el mismo territorio. Las capitales están protegidas para siempre.</p></details>
    </section>`;
  }

  function detailHtml() {
    const t = selected();
    if (!t) return '';
    const w = world();
    const damage = t.damageByClan.length
      ? t.damageByClan.map((d) => `<div class="f6-row"><span>⚔️ <b>${esc(d.name)}</b> [${esc(d.tag)}]</span><b>${d.damage}</b></div>`).join('')
      : '<p class="rpg-hint">Nadie lo está atacando esta semana.</p>';
    const stored = Object.entries(t.stored).filter(([, n]) => n > 0)
      .map(([r, n]) => `${r === 'gold' ? '🪙' : GEM_ICON[r]} ${n}`).join(' · ');
    const canAttack = w.myClan && !t.mine && !t.capital && t.frontier;
    const canDefend = w.myClan && t.mine && t.hp < t.maxHp;
    return `<section class="rpg-card k-territory-detail"><h2>${t.icon} ${esc(t.name)}</h2>
      <p class="rpg-hint">${esc(t.kindName)} · dueño: <b>${t.ownerName ? `${esc(t.ownerEmblem || '')} ${esc(t.ownerName)} [${esc(t.ownerTag)}]` : 'sin dueño'}</b>
      ${t.capital ? ' · 🏰 <b>capital protegida</b>' : ''}${t.ally ? ' · 🤝 aliado' : ''}</p>
      <div class="rpg-meter"><i style="width:${t.hpPct}%"></i></div>
      <p class="rpg-hint">❤️ Vida <b>${t.hp} / ${t.maxHp}</b> · produce ${ratesText(t)} (también desconectado)</p>
      ${stored ? `<p class="rpg-hint">📦 Guardado sin recoger: ${stored}</p>` : ''}
      <h3>Daño recibido por clan</h3>${damage}
      <div class="f6-actions">
        ${canAttack ? `<button type="button" class="rpg-btn" data-war="attack">⚔️ Atacar con inglés</button>` : ''}
        ${canDefend ? `<button type="button" class="rpg-btn" data-war="defend">🛡️ Defender / reparar</button>` : ''}
        ${t.mine && stored ? `<button type="button" class="rpg-btn secondary" id="f6Claim">📦 Recoger producción</button>` : ''}
        ${t.mine && !t.capital && t.damageByClan.length && w.myClan?.isLeader
          ? `<button type="button" class="rpg-btn secondary" id="f6Surrender">🏳️ Ofrecer rendición negociada</button>` : ''}
      </div>
      ${w.myClan && !t.mine && !t.capital && !t.frontier
        ? '<p class="rpg-hint">No toca tus fronteras: conquista los territorios vecinos primero.</p>' : ''}
      ${!w.myClan ? '<p class="rpg-hint">Únete a un clan en la pestaña 🏰 Clan para conquistar territorio.</p>' : ''}
    </section>`;
  }

  function battleHtml() {
    if (!battle) return feedback ? `<section class="rpg-card">${feedback}</section>` : '';
    const ex = battle.exercise;
    const options = ex.options
      ? ex.options.map((o) => `<button type="button" class="rpg-btn secondary f6-opt" data-answer="${esc(o)}">${esc(o)}</button>`).join('')
      : `<input class="rpg-input" id="f6Free" placeholder="Escribe tu respuesta en inglés">
         <button type="button" class="rpg-btn" id="f6FreeBtn">Responder</button>`;
    return `<section class="rpg-card"><h2>${battle.mode === 'attack' ? '⚔️ Ataque' : '🛡️ Defensa'} · ${esc(battle.territory.name)}</h2>
      <p class="rpg-hint">Acierta y tu inglés golpea${battle.mode === 'defend' ? ' reparando la muralla' : ''}.
      Batallas hoy: quedan ${battle.todayLeft}.</p>
      <p class="f6-prompt">${esc(ex.prompt)}</p>
      <button type="button" class="f6-mini" id="f6Speak">🔊 Escuchar en inglés</button>
      <div class="f6-opts">${options}</div>
      ${feedback}
    </section>`;
  }

  function clanHtml() {
    const w = world();
    if (!w.myClan) return '';
    const c = w.myClan;
    const loot = w.pendingLoot.map((l) => `
      <div class="f6-row"><span>🏴‍☠️ Botín de <b>${esc(l.fromName || '')}</b> por ${esc(l.territoryName)}:
      elige UN recurso (10% de su tesoro)</span>
      <span class="f6-btns">${Object.keys(GEM_ICON).map((g) =>
        `<button type="button" class="f6-mini" data-loot="${l.id}" data-resource="${g}">${GEM_ICON[g]}</button>`).join('')}</span></div>`).join('');
    return `<section class="rpg-card"><h2>${esc(c.emblem)} ${esc(c.name)} [${esc(c.tag)}]</h2>
      <p class="rpg-hint">🗺️ ${c.territories} territorios · 🎖️ honor <b>${c.honor}</b>
      ${c.whiteFlag ? '· 🏳️ bandera blanca' : ''} · ⚔️ ${c.war.wins} victorias / ${c.war.losses} derrotas
      ${c.vassalOf ? `· vasallo de <b>${esc(c.vassalOf)}</b>` : ''}</p>
      <p class="rpg-hint">Tesoro: 🪙 ${c.treasury.gold} · ${Object.keys(GEM_ICON).map((g) => `${GEM_ICON[g]} ${c.treasury.gems[g]}`).join(' · ')}
      · preparativos de guerra: <b>+${Math.round(c.warPrep.bonus * 100)}%</b>
      (esta semana el frente pide palabras de banda ${w.need.band}: valen doble)</p>
      ${c.offensiveBlockUntil > Date.now() ? '<p class="rpg-hint">⛔ Bloqueo ofensivo activo: puedes aprender, farmear y defender.</p>' : ''}
      ${loot}
      <div class="f6-form">
        <input class="rpg-input" id="f6PrepRank" type="number" min="1" max="721" placeholder="Nº palabra (1-721)">
        <input class="rpg-input f6-qty" id="f6PrepQty" type="number" min="1" value="20">
        <button type="button" class="rpg-btn secondary" id="f6Prep">🎒 Donar palabras a preparativos</button>
      </div>
      ${c.vassalOf && c.isLeader ? '<button type="button" class="rpg-btn secondary" id="f6Rebel">🔥 Rebelarme y recuperar independencia</button>' : ''}
    </section>`;
  }

  function diplomacyHtml() {
    const w = world();
    const offers = w.offers.map((o) => `
      <div class="f6-row"><span>${o.kind === 'tratado' ? '🤝' : o.kind === 'rendicion' ? '🏳️' : '👑'}
        <b>${esc(o.fromName || '')}</b> → <b>${esc(o.toName || '')}</b>:
        ${o.kind === 'tratado' ? `${TREATY_NAME[o.type]}${o.type === 'coalicion' ? ` (reparto ${o.sharePct}/${100 - o.sharePct})` : ''}` : ''}
        ${o.kind === 'rendicion' ? `rinde ${esc(o.territoryName || '')}${o.offerGold ? ` + 🪙 ${o.offerGold}` : ''}` : ''}
        ${o.kind === 'vasallaje' ? `vasallaje al ${Math.round(o.pct * 100)}% de producción` : ''}
        ${o.incoming ? '' : '<small>(esperando respuesta)</small>'}</span>
        ${o.incoming && w.myClan?.isLeader ? `<span class="f6-btns">
          <button type="button" class="f6-mini" data-offer-yes="${o.id}">Aceptar</button>
          <button type="button" class="f6-mini danger" data-offer-no="${o.id}">Rechazar</button></span>` : ''}
      </div>`).join('');
    const treaties = w.treaties.map((tr) => `
      <div class="f6-row"><span>🤝 <b>${esc(tr.aName || '')}</b> + <b>${esc(tr.bName || '')}</b>
        · ${TREATY_NAME[tr.type]}${tr.type === 'coalicion' ? ` · reparto ${tr.sharePct}/${100 - tr.sharePct}` : ''}</span>
        ${tr.mine && w.myClan?.isLeader ? `<button type="button" class="f6-mini danger" data-break="${tr.id}">Romper</button>` : ''}
      </div>`).join('');
    const others = w.clans.filter((c) => !w.myClan || c.id !== w.myClan.id).map((c) => `
      <div class="f6-row"><span>${esc(c.emblem)} <b>${esc(c.name)}</b> [${esc(c.tag)}]
        <small>🗺️ ${c.territories} territorios · 🎖️ honor ${c.honor}${c.whiteFlag ? ' · 🏳️' : ''}
        ${c.betrayals ? ` · 🗡️ ${c.betrayals} traición(es) en su historial público` : ' · sin traiciones'}
        ${c.vassalOf ? ` · vasallo de ${esc(c.vassalOf)}` : ''}</small></span>
        ${w.myClan?.isLeader ? `<span class="f6-btns">
          <button type="button" class="f6-mini" data-treaty="${c.id}" data-type="alianza">Alianza</button>
          <button type="button" class="f6-mini" data-treaty="${c.id}" data-type="coalicion">Coalición</button>
          <button type="button" class="f6-mini" data-treaty="${c.id}" data-type="confederacion">Confederación</button>
          <button type="button" class="f6-mini" data-vassal="${c.id}">Pedir vasallaje</button>
        </span>` : ''}
      </div>`).join('');
    return `<section class="rpg-card"><h2>🤝 Diplomacia</h2>
      <p class="rpg-hint">Alianzas y coaliciones con reparto pactado antes de la guerra;
      confederaciones con defensa mutua sin perder independencia. Traicionar es posible…
      y queda registrado públicamente para siempre.</p>
      ${offers ? `<h3>Ofertas sobre la mesa</h3>${offers}` : ''}
      ${treaties ? `<h3>Tratados activos</h3>${treaties}` : ''}
      <h3>Clanes del mundo</h3>${others || '<p class="rpg-hint">Aún no hay otros clanes. El mapa es tuyo… por ahora.</p>'}
    </section>`;
  }

  function chronicleHtml() {
    const items = world().chronicle.map((n) => `
      <article class="f6-news"><h3>${esc(n.title)}</h3><p>${esc(n.text)}</p>
      <small>${new Date(n.at).toLocaleString('es')}</small></article>`).join('');
    return `<section class="rpg-card"><h2>📰 KELO CHRONICLES</h2>
      <p class="rpg-hint">El periódico del mundo: conquistas, rendiciones, traiciones y
      defensas heroicas, narrados automáticamente desde hechos reales del juego.</p>
      ${items || '<p class="rpg-hint">Todavía no ha pasado nada digno de portada. Haz historia.</p>'}
    </section>`;
  }

  function paint() {
    if (!world()) { root.innerHTML = '<section class="rpg-card">Cargando el mapa…</section>'; return; }
    root.innerHTML = mapHtml() + battleHtml() + detailHtml() + clanHtml()
      + diplomacyHtml() + chronicleHtml();
    wire();
  }

  async function startBattle(mode, betray = false) {
    const out = await act('/rpg-api/world/battle/start',
      { territoryId: selectedId, mode, betray });
    if (out?.battle) {
      battle = out.battle;
      feedback = '';
      speakEN(battle.exercise.speak);
      paint();
    }
  }

  async function answer(value) {
    if (!battle || busy) return;
    busy = true;
    try {
      const out = await api('/rpg-api/world/battle/answer', {
        method: 'POST', body: { id: battle.id, answer: value },
      });
      data = out;
      const r = out.result;
      speakEN(r.answer);
      feedback = r.correct
        ? `<div class="rpg-feedback ok">✅ ¡Eso es! ${r.mode === 'attack'
          ? `Tu inglés hizo <b>${r.damage}</b> de daño.` : `Reparaste <b>${r.repaired}</b> de vida.`}
          ${r.heroic ? '🛡️ ¡Defensa heroica! Honor y oro para tu clan.' : ''}
          ${r.conquered ? `⚔️ <b>${esc(r.conquered.territoryName)}</b> cayó: conquista <b>${esc(r.conquered.winnerName)}</b>${r.conquered.lootId && r.conquered.mine ? '. Elige tu saqueo abajo 🏴‍☠️' : ''}.` : ''}
          ${r.production?.produced ? `📦 Produjiste una unidad de palabra vendible.` : ''}</div>`
        : `<div class="rpg-feedback bad">💪 Casi. La respuesta era «${esc(r.answer)}».<br>
           <b>${esc(r.reteach.word)}</b> (${esc(r.reteach.phonetic)}) = ${esc(r.reteach.meaning)}.
           Sin daño esta vez: la próxima sale.</div>`;
      battle = null;
      paint();
    } catch (e) {
      toast(e.message);
    } finally { busy = false; }
  }

  function wire() {
    root.querySelectorAll('[data-territory]').forEach((b) => b.addEventListener('click', () => {
      selectedId = b.dataset.territory;
      paint();
      root.querySelector('.f6-actions')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }));
    root.querySelectorAll('[data-zoom]').forEach((b) => b.addEventListener('click', () => {
      zoom = Number(b.dataset.zoom) || 1;
      paint();
    }));
    // R6: en zoom, una etiqueta que el borde recortaría no se muestra a
    // medias; las visibles llevan el nombre completo, sin truncar.
    requestAnimationFrame(() => {
      const box = root.querySelector('.k-map-scroll')?.getBoundingClientRect();
      if (!box) return;
      root.querySelectorAll('.k-cell-name').forEach((n) => {
        const r = n.getBoundingClientRect();
        if (r.width && (r.left < box.left + 1 || r.right > box.right - 1
          || r.top < box.top + 1 || r.bottom > box.bottom - 1)) n.classList.add('k-name-off');
      });
    });
    root.querySelectorAll('[data-war]').forEach((b) => b.addEventListener('click', async () => {
      const mode = b.dataset.war;
      const t = selected();
      if (mode === 'attack' && t?.ally
        && !window.confirm(`${t.ownerName} es tu aliado. Atacarlo es una TRAICIÓN pública y pierdes honor. ¿Seguro?`)) return;
      await startBattle(mode, Boolean(t?.ally));
    }));
    root.querySelectorAll('[data-answer]').forEach((b) => b.addEventListener('click',
      () => answer(b.dataset.answer)));
    root.querySelector('#f6FreeBtn')?.addEventListener('click',
      () => answer(root.querySelector('#f6Free').value));
    root.querySelector('#f6Speak')?.addEventListener('click',
      () => speakEN(battle?.exercise?.speak));
    root.querySelector('#f6Claim')?.addEventListener('click',
      () => act('/rpg-api/world/claim', { territoryId: selectedId }, '📦 Producción recogida al tesoro.'));
    root.querySelector('#f6Surrender')?.addEventListener('click', () => {
      if (!window.confirm('Ofrecer la rendición negociada de este territorio al atacante principal? '
        + 'Proteges tu tesoro; pierdes el territorio, 50 de honor y muestras bandera blanca 24 h.')) return;
      act('/rpg-api/world/surrender', { territoryId: selectedId }, '🏳️ Rendición ofrecida. El atacante decide.');
    });
    root.querySelectorAll('[data-loot]').forEach((b) => b.addEventListener('click',
      () => act('/rpg-api/world/loot', { lootId: b.dataset.loot, resource: b.dataset.resource },
        '🏴‍☠️ Saqueo cobrado al tesoro.')));
    root.querySelectorAll('[data-treaty]').forEach((b) => b.addEventListener('click',
      () => act('/rpg-api/world/treaty/propose',
        { toClanId: b.dataset.treaty, type: b.dataset.type, sharePct: 50 },
        '🤝 Propuesta enviada. Su líder decide.')));
    root.querySelectorAll('[data-vassal]').forEach((b) => b.addEventListener('click', () => {
      if (!window.confirm('Pedir vasallaje: entregas un % de tu producción a cambio de protección. '
        + 'Podrás rebelarte cuando quieras.')) return;
      act('/rpg-api/world/vassal/propose', { overlordClanId: b.dataset.vassal },
        '👑 Vasallaje propuesto.');
    }));
    root.querySelectorAll('[data-offer-yes]').forEach((b) => b.addEventListener('click',
      () => act('/rpg-api/world/treaty/answer', { offerId: b.dataset.offerYes, accept: true },
        '✅ Oferta aceptada.')));
    root.querySelectorAll('[data-offer-no]').forEach((b) => b.addEventListener('click',
      () => act('/rpg-api/world/treaty/answer', { offerId: b.dataset.offerNo, accept: false },
        'Oferta rechazada.')));
    root.querySelectorAll('[data-break]').forEach((b) => b.addEventListener('click', () => {
      const betray = window.confirm('¿Romper el pacto TRAICIONANDO (para atacar)? '
        + 'Aceptar = traición pública con pérdida de honor. Cancelar = disolución pública sin traición.');
      act('/rpg-api/world/treaty/break', { treatyId: b.dataset.break, betray },
        betray ? '🗡️ Traición registrada en tu historial público.' : '📜 Pacto disuelto a plena luz.');
    }));
    root.querySelector('#f6Rebel')?.addEventListener('click', () => {
      if (!window.confirm('¿Rebelarte contra tu señor y recuperar tu independencia?')) return;
      act('/rpg-api/world/vassal/rebel', {}, '🔥 Independencia recuperada.');
    });
    root.querySelector('#f6Prep')?.addEventListener('click', () => {
      const rank = Number(root.querySelector('#f6PrepRank').value);
      const qty = Number(root.querySelector('#f6PrepQty').value);
      act('/rpg-api/world/prep', { rank, qty }, '🎒 Preparativos reforzados para esta semana.');
    });
  }

  try {
    await load();
  } catch (e) {
    root.innerHTML = `<section class="rpg-card"><h2>🗺️ KELO World</h2>
      <p class="rpg-hint">${esc(e.message)}</p></section>`;
  }
}
