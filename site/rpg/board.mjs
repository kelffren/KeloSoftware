// KELO RPG · Fase 2 · Tablero de destino de maestría (cliente)
// ============================================================================
// Mapa tipo constelación de las 721 palabras: cada palabra dominada en
// contextos del día a día desbloquea atributos permanentes (vida, defensa,
// regeneración, protección, poder, curación). El servidor manda los puntos y
// desbloqueos; este cliente solo pinta. Tocar un nodo pronuncia la palabra
// en inglés y abre su ficha con botón para practicarla en la Zona.
//
// Contrato (lo integra rpg.mjs):
//   screenTablero(ctx) con ctx = { screen, api, esc, speakEN, toast,
//                                  goWord(rank), refreshProfile() }
// Devuelve una función cleanup que cancela temporizadores pendientes.
// ============================================================================

import { icon } from './icons.mjs?v=visual20';

const ATTR_META = [
  ['vida', 'heart', 'Vida'],
  ['defensa', 'shield', 'Defensa'],
  ['regeneracion', 'leaf-plus', 'Regen.'],
  ['proteccion', 'protect', 'Protec.'],
  ['poder', 'attack', 'Poder'],
  ['curacion', 'heal', 'Curación'],
];
const ZONE_COLOR = (name) => {
  const n = String(name || '').toLowerCase();
  if (n.includes('calle')) return '#FF9B36';
  if (n.includes('casa')) return '#FF7A9C';
  if (n.includes('trabajo')) return '#3E8FE0';
  if (n.includes('dinero')) return '#2EE6A8';
  if (n.includes('salud')) return '#FF5A5A';
  if (n.includes('escuela')) return '#9B4DE0';
  return '#7C93E8';
};
const zoneShort = (name) => String(name || 'Zona').replace(' de los niños', '');
const ATTR_ALIASES = {
  regeneración: 'regeneracion', regen: 'regeneracion',
  protección: 'proteccion', proteccion_: 'proteccion',
  curación: 'curacion', cura: 'curacion', heal: 'curacion',
  health: 'vida', life: 'vida', defense: 'defensa', defence: 'defensa',
  power: 'poder', protection: 'proteccion', regeneration: 'regeneracion',
};
const LEVEL_LABELS = ['Sin empezar', 'Despertando', 'En camino', 'Casi tuya', 'Dominada'];

const escFallback = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const fmt = (v) => {
  if (v === null || v === undefined || v === '') return '0';
  if (typeof v === 'string') return v;
  const n = Number(v);
  if (!Number.isFinite(n)) return String(v);
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
};

export async function screenTablero(ctx) {
  const { screen, api, toast, goWord } = ctx;
  const esc = typeof ctx.esc === 'function' ? ctx.esc : escFallback;
  const speakEN = typeof ctx.speakEN === 'function' ? ctx.speakEN : () => {};

  const root = document.createElement('div');
  root.className = 'f2-root';
  screen.innerHTML = '';
  screen.appendChild(root);
  const alive = () => root.isConnected && screen.contains(root);

  let board = null;
  let view = 'zone';            // 'zone' | 'band'
  let selected = null;          // zona (string) o banda (number) elegida
  let nodes = [];
  let selectedNode = null;
  let searchTimer = null;
  let loadSeq = 0;              // evita que una carga vieja pise a la nueva
  let dead = false;

  const cleanup = () => {
    dead = true;
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = null;
  };

  // ------------------------------------------------------------- atributos
  function attrEntries() {
    const raw = board?.attributes?.byAttribute || board?.attributes || {};
    const byKey = {};
    for (const [key, value] of Object.entries(raw)) {
      const canon = ATTR_ALIASES[key] || key;
      byKey[canon] = (value && typeof value === 'object') ? value : { value };
    }
    const known = ATTR_META.map(([key, icon, label]) => ({
      key, icon, label, data: byKey[key] || { value: 0 },
    }));
    const extras = Object.entries(byKey)
      .filter(([key]) => !ATTR_META.some(([k]) => k === key))
      .map(([key, data]) => ({
        key, icon: 'star', label: data.name || data.label || key, data,
      }));
    return [...known, ...extras];
  }

  function attrGlyph({ icon: ic, label, data }) {
    const value = data.value ?? data.total ?? data.amount ?? 0;
    const off = !num(value) && !num(data.level);
    const shown = num(value) && num(value) < 1
      ? '+' + (num(value) * 100).toFixed(1) + '%' : fmt(value);
    return `<div class="${off ? 'off' : 'on'}" title="${esc(label)}${data.level ? ` · nivel ${esc(fmt(data.level))}` : ''}">
      ${icon(ic)}<b>${off ? '·' : esc(shown)}</b><small>${esc({ 'Regeneración': 'Regen.', 'Protección': 'Protec.' }[label] || label)}</small>${off ? '<small class="k-attr-wake">domina para despertar</small>' : ''}</div>`;
  }

  // Cielo de constelaciones: 6 zonas NYC con color propio y estrellas
  // encendidas por dominio, visible sin scroll (corrección 3 del veredicto).
  function skyHtml() {
    const zones = board?.zones || [];
    if (!zones.length) return '';
    return `<div class="k-sky"><div class="k-sky-grid">${zones.map((g, zi) => {
      const total = num(g.total); const mastered = num(g.mastered); const started = num(g.started);
      const pct = total ? Math.min(100, Math.round((mastered / total) * 100)) : 0;
      const lit = mastered ? Math.max(1, Math.round(12 * (mastered / Math.max(1, started)))) : 0;
      let seed = 11 + zi * 37;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const pts = Array.from({ length: 12 }, () => [8 + rnd() * 84, 8 + rnd() * 80]);
      const linePts = pts.slice(0, Math.max(lit, 2)).map(([x, y]) => `${x.toFixed(0)},${y.toFixed(0)}`).join(' ');
      const stars = `<svg class="k-const-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${linePts}" fill="none" stroke="var(--zc)" stroke-width="1.6" opacity="${lit ? .85 : .28}" stroke-linejoin="round"/></svg>`
        + pts.map(([x, y], i) =>
        `<i class="${i < lit ? 'lit' : ''}${i === lit && started > mastered ? ' next' : ''}" style="left:${x.toFixed(0)}%;top:${y.toFixed(0)}%"></i>`).join('');
      const on = view === 'zone' && String(g.zone) === String(selected);
      return `<button type="button" class="k-zone${on ? ' on' : ''}" data-act="sky-zone" data-idx="${zi}"
          style="--zc:${ZONE_COLOR(g.zone)}" aria-pressed="${on}"
          aria-label="Zona ${esc(g.zone)}: ${mastered} de ${total} dominadas">
        <span class="k-zone-stars" aria-hidden="true">${stars}</span>
        <b>${esc(zoneShort(g.zone))}</b>
        <small>${mastered}/${total} dominadas</small>
        <span class="k-zone-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>
      </button>`;
    }).join('')}</div></div>`;
  }

  // ------------------------------------------------------- zonas y bandas
  const groups = () => (view === 'zone' ? (board?.zones || []) : (board?.bands || []));
  const groupKey = (g) => (view === 'zone' ? g.zone : g.band);
  const groupTitle = (g) => (view === 'zone'
    ? (g.zone || 'Zona')
    : (g.label || `Banda ${g.band}`));

  function chipsHtml() {
    const list = groups();
    if (!list.length) return '<p class="rpg-hint">Todavía no hay nada que mostrar aquí.</p>';
    return `<div class="f2-chips">${list.map((g, i) => {
      const total = num(g.total);
      const mastered = num(g.mastered);
      const pct = total ? Math.min(100, Math.round((mastered / total) * 100)) : 0;
      const on = String(groupKey(g)) === String(selected);
      return `<button type="button" class="f2-chip${on ? ' on' : ''}" data-act="group" data-idx="${i}"
          aria-pressed="${on}">
        <b>${esc(groupTitle(g))}</b>
        <small>${mastered}/${total} dominadas · ${num(g.started)} empezadas${g.points !== undefined ? ` · ${esc(fmt(g.points))} pts` : ''}</small>
        <span class="f2-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>
      </button>`;
    }).join('')}</div>`;
  }

  // ------------------------------------------------------------ constelación
  function nodeSize(points) {
    // 44px sin puntos → 62px con muchos; crecimiento suave, sin saltos.
    return Math.round(44 + Math.min(18, Math.sqrt(Math.max(0, num(points))) * 2.2));
  }

  function mapHtml() {
    if (!nodes.length) {
      return '<p class="rpg-hint">Elige una zona o banda para ver su constelación de palabras.</p>';
    }
    const legend = LEVEL_LABELS.map((label, lv) =>
      `<span><i class="f2-dot f2-lv${lv}" aria-hidden="true"></i>${esc(label)}</span>`).join('');
    const cells = nodes.map((n, i) => {
      const lv = Math.max(0, Math.min(4, Math.round(num(n.unlockLevel))));
      const sel = selectedNode && String(selectedNode.rank) === String(n.rank);
      return `<div class="f2-node-wrap">
        <button type="button" class="f2-node f2-lv${lv}${sel ? ' sel' : ''}"
          style="--s:${nodeSize(n.points)}px" data-act="node" data-idx="${i}"
          aria-label="${esc(n.word)}, ${esc(n.meaning || '')}, ${esc(LEVEL_LABELS[lv])}, ${esc(fmt(n.points))} puntos">
          ${lv >= 4 ? '★' : lv > 0 ? lv : '·'}
        </button>
        <span class="f2-node-word">${esc(n.word)}</span>
      </div>`;
    }).join('');
    return `<div class="f2-legend" aria-hidden="true">${legend}</div>
      <div class="f2-map" role="group" aria-label="Constelación de palabras">${cells}</div>`;
  }

  function fichaHtml() {
    const n = selectedNode;
    if (!n) {
      return '<p class="rpg-hint">Toca una estrella para escuchar la palabra y ver qué desbloquea. Cuanto más la practicas en escenas reales, más brilla.</p>';
    }
    const lv = Math.max(0, Math.min(4, Math.round(num(n.unlockLevel))));
    const contexts = Array.isArray(n.contexts) ? n.contexts.length : num(n.contexts);
    const next = (n.nextUnlockAt === null || n.nextUnlockAt === undefined)
      ? (lv >= 4 ? '¡Desbloqueo completo!' : 'Sigue practicando para el próximo desbloqueo.')
      : `Próximo desbloqueo a los ${esc(fmt(n.nextUnlockAt))} puntos.`;
    return `<div class="f2-ficha" aria-live="polite">
      <p class="f2-word-big">${esc(n.word)}</p>
      <p class="rpg-hint">${esc(n.phonetic || '')}${n.meaning ? ` · <b>${esc(n.meaning)}</b>` : ''}${n.zone ? ` · zona ${esc(n.zone)}` : ''} · #${esc(fmt(n.rank))} de 721</p>
      <div class="rpg-stats">
        <div class="rpg-stat"><b>${esc(fmt(n.points))}</b><small>puntos de maestría</small></div>
        <div class="rpg-stat"><b>${contexts}</b><small>contextos dominados</small></div>
        <div class="rpg-stat"><b>${lv}/4</b><small>${esc(LEVEL_LABELS[lv])}</small></div>
      </div>
      <p class="rpg-hint">Desbloquea <b>${esc(n.attributeName || n.attribute || 'un atributo')}</b>${n.step !== undefined && n.step !== null && n.step !== '' ? ` · escalón ${esc(n.step)}` : ''}. ${next}</p>
      <button type="button" class="rpg-btn secondary" data-act="speak-node">${icon('sound')} Escuchar «${esc(n.word)}»</button>
      <button type="button" class="rpg-btn" data-act="practice-node">${icon('target')} Practicar en la Zona</button>
    </div>`;
  }

  // ----------------------------------------------------------------- pintado
  function paint() {
    if (!alive() || dead) return;
    const t = board?.totals || {};
    root.innerHTML = `
    <section class="rpg-card">
      <h2>${icon('constellation')} Tablero de destino</h2>
      ${skyHtml()}
      <div class="k-board-totals">
        <span><b>${esc(fmt(t.points))}</b> puntos</span>
        <span><b>${esc(fmt(t.wordsMastered))}</b> dominadas</span>
        <span><b>${esc(fmt(t.wordsStarted))}</b> empezadas</span>
        ${t.unlocks !== undefined ? `<span><b>${esc(fmt(t.unlocks))}</b> desbloqueos</span>` : ''}
      </div>
      <div class="k-attr-row">${attrEntries().slice(0, 6).map(attrGlyph).join('')}</div>
      <details class="k-how"><summary>¿Cómo funciona el tablero?</summary><p class="rpg-hint">Cada palabra que dominas en escenas de tu día a día enciende una estrella en su zona y desbloquea atributos permanentes. Toca una zona para ver su constelación.</p></details>
    </section>
    <section class="rpg-card" id="f2MapCard">
      <h2>${icon('map')} Mapa de palabras</h2>
      <div class="f2-segment" role="group" aria-label="Ver el mapa por zona o por banda">
        <button type="button" data-act="view" data-view="zone" class="${view === 'zone' ? 'on' : ''}" aria-pressed="${view === 'zone'}">${icon('statue')} Zona NYC</button>
        <button type="button" data-act="view" data-view="band" class="${view === 'band' ? 'on' : ''}" aria-pressed="${view === 'band'}">${icon('signal')} Banda</button>
      </div>
      <div id="f2Chips">${chipsHtml()}</div>
      <div id="f2Map"><p class="rpg-hint">Cargando constelación…</p></div>
      <div id="f2Ficha">${fichaHtml()}</div>
    </section>
    <section class="rpg-card">
      <h2>${icon('search')} Buscar una palabra</h2>
      <p class="rpg-hint">Busca en inglés o español y salta directo a practicarla.</p>
      <input class="rpg-input" id="f2Search" type="search" autocomplete="off"
        placeholder="Ej: work, trabajo, subway…">
      <div class="f2-search-results" id="f2SearchResults"></div>
    </section>`;
    paintMap();
    wireSearch();
  }

  function paintMap() {
    const mapEl = root.querySelector('#f2Map');
    const fichaEl = root.querySelector('#f2Ficha');
    const chipsEl = root.querySelector('#f2Chips');
    if (chipsEl) chipsEl.innerHTML = chipsHtml();
    if (mapEl) mapEl.innerHTML = mapHtml();
    if (fichaEl) fichaEl.innerHTML = fichaHtml();
  }

  async function loadNodes() {
    const seq = ++loadSeq;
    const mapEl = root.querySelector('#f2Map');
    if (mapEl) mapEl.innerHTML = '<p class="rpg-hint">Cargando constelación…</p>';
    if (selected === null || selected === undefined || selected === '') {
      nodes = [];
      paintMap();
      return;
    }
    const qs = view === 'zone'
      ? `zone=${encodeURIComponent(selected)}`
      : `band=${encodeURIComponent(selected)}`;
    try {
      const data = await api(`/rpg-api/board/nodes?${qs}`);
      if (dead || !alive() || seq !== loadSeq) return;
      nodes = Array.isArray(data?.nodes) ? data.nodes : [];
      if (selectedNode && !nodes.some((n) => String(n.rank) === String(selectedNode.rank))) {
        selectedNode = null;
      }
      paintMap();
    } catch (err) {
      if (dead || !alive() || seq !== loadSeq) return;
      nodes = [];
      paintMap();
      toast(err.message || 'No se pudo cargar el mapa. Inténtalo de nuevo.');
    }
  }

  function pickDefaultGroup() {
    const list = groups();
    if (!list.length) { selected = null; return; }
    const withProgress = list.find((g) => num(g.started) > 0) || list[0];
    selected = groupKey(withProgress);
  }

  // --------------------------------------------------------------- buscador
  function wireSearch() {
    const input = root.querySelector('#f2Search');
    const results = root.querySelector('#f2SearchResults');
    if (!input || !results) return;
    input.addEventListener('input', () => {
      if (searchTimer) clearTimeout(searchTimer);
      const q = input.value.trim();
      if (!q) { results.innerHTML = ''; return; }
      searchTimer = setTimeout(async () => {
        try {
          const data = await api(`/rpg-api/words?q=${encodeURIComponent(q)}`);
          if (dead || !alive() || input.value.trim() !== q) return;
          const words = Array.isArray(data?.words) ? data.words : [];
          results.innerHTML = words.length ? words.map((w) => `
            <button type="button" class="rpg-word" data-act="search-word"
              data-rank="${esc(fmt(w.rank))}" data-word="${esc(w.word)}">
              <span><b>${esc(w.word)}</b>
              <small>${esc(w.phonetic || '')}${w.meaning ? ` · ${esc(w.meaning)}` : ''}${w.zone ? ` · ${esc(w.zone)}` : ''}</small></span>
              <span class="rpg-pts">${w.progress?.points ? `${esc(fmt(w.progress.points))} pts` : ''}</span>
            </button>`).join('')
            : '<p class="rpg-hint">Ninguna palabra coincide. Prueba con otra.</p>';
        } catch (err) {
          if (dead || !alive()) return;
          toast(err.message || 'No se pudo buscar. Inténtalo de nuevo.');
        }
      }, 250);
    });
  }

  // ------------------------------------------------------------------ toques
  root.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn || dead) return;
    const act = btn.dataset.act;
    try {
      if (act === 'view') {
        if (view === btn.dataset.view) return;
        view = btn.dataset.view;
        selectedNode = null;
        nodes = [];
        pickDefaultGroup();
        // Solo se actualiza el selector y el mapa: la búsqueda no se pierde.
        root.querySelectorAll('[data-act="view"]').forEach((b) => {
          const on = b.dataset.view === view;
          b.classList.toggle('on', on);
          b.setAttribute('aria-pressed', String(on));
        });
        paintMap();
        await loadNodes();
      } else if (act === 'sky-zone') {
        const g = (board?.zones || [])[Number(btn.dataset.idx)];
        if (!g) return;
        view = 'zone';
        selected = g.zone;
        selectedNode = null;
        paint();
        await loadNodes();
        root.querySelector('#f2MapCard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (act === 'group') {
        const g = groups()[Number(btn.dataset.idx)];
        if (!g) return;
        selected = groupKey(g);
        selectedNode = null;
        paintMap();
        await loadNodes();
      } else if (act === 'node') {
        const node = nodes[Number(btn.dataset.idx)];
        if (!node) return;
        selectedNode = node;
        speakEN(node.word);    // tocar la estrella pronuncia la palabra
        paintMap();
        root.querySelector('#f2Ficha')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } else if (act === 'speak-node') {
        if (selectedNode) speakEN(selectedNode.word);
      } else if (act === 'practice-node') {
        if (selectedNode) goWord(Number(selectedNode.rank));
      } else if (act === 'search-word') {
        speakEN(btn.dataset.word);
        goWord(Number(btn.dataset.rank));
      } else if (act === 'retry') {
        await load();
      }
    } catch (err) {
      if (!dead && alive()) toast(err.message || 'Algo salió mal. Inténtalo de nuevo.');
    }
  });

  // -------------------------------------------------------------------- carga
  async function load() {
    root.innerHTML = '<section class="rpg-card"><p class="rpg-loading">Encendiendo tu constelación…</p></section>';
    try {
      const data = await api('/rpg-api/board');
      board = data?.board || data;
      if (dead || !alive()) return;
      if (!groups().length && (board?.bands || []).length) view = 'band';
      pickDefaultGroup();
      paint();
      await loadNodes();
    } catch (err) {
      if (dead || !alive()) return;
      root.innerHTML = `<section class="rpg-card">
        <h2>${icon('constellation')} Tablero de destino</h2>
        <p class="rpg-hint">${esc(err.message || 'No se pudo cargar tu tablero.')}</p>
        <button type="button" class="rpg-btn" data-act="retry">Intentarlo de nuevo</button>
      </section>`;
      toast(err.message || 'No se pudo cargar tu tablero.');
    }
  }

  await load();
  return cleanup;
}
