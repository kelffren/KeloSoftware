// KELO RPG · Fase 4 · Mercado de palabras (cliente)
// ============================================================================
// Bolsa interna de las 721 palabras: tablón de demanda/contratos, búsqueda,
// cotización e historial, libro de órdenes, compra/venta respaldadas,
// inventario de palabras y árbol de maestría 9 niveles. El servidor manda:
// precios solo por oferta/demanda entre jugadores; este cliente jamás crea
// oro ni palabras. Economía 100% virtual, sin conversión a dinero real.
//
// Contrato (lo integra rpg.mjs): screenMercado(ctx) con
// ctx = { screen, api, esc, speakEN, toast, goWord(rank), refreshProfile() }
// ============================================================================

import { icon } from './icons.mjs?v=visual20';

import { treeLink } from './batalla.mjs';

export async function screenMercado(ctx) {
  const { screen, api, esc, speakEN, toast, goWord } = ctx;
  const root = document.createElement('div');
  root.className = 'f4-root';
  screen.innerHTML = '';
  screen.appendChild(root);

  let data = null;       // GET /rpg-api/market
  let view = null;       // palabra abierta
  let inventory = [];
  let busy = false;

  const fmt = (n) => (n === null || n === undefined ? '—' : String(n));

  async function load() {
    data = await api('/rpg-api/market');
    const inv = await api('/rpg-api/market/inventory');
    inventory = inv.inventory || [];
    paint();
    const pending = Number(sessionStorage.getItem('kelo-open-market-rank') || 0);
    if (pending) {
      sessionStorage.removeItem('kelo-open-market-rank');
      await openWord(pending).catch(e => toast(e.message));
    }
  }

  function demandHtml() {
    if (!data.demand?.length) {
      return '<p class="rpg-hint">Todavía nadie busca palabras. Publica una compra grande y serás el primer contrato de abastecimiento: los estudiantes producirán lo que necesitas.</p>';
    }
    return data.demand.map((d) => `
      <button type="button" class="f4-row" data-open="${d.rank}">
        <img class="k-ic-img big" src="./assets/r7/ui/iconos/palabra-aa.webp" alt="">
        <span class="f4-word">${esc(d.word || '')} <small>${esc(d.meaning || '')}</small></span>
        <span class="f4-meta">buscan <b>${d.wantedQty}</b> · hasta <b>🪙 ${d.bestPrice}</b>${d.contracts ? ` · 📜 ${d.contracts} contrato(s)` : ''}</span>
      </button>`).join('');
  }

  function inventoryHtml() {
    if (!inventory.length) {
      return '<p class="rpg-hint">Aún no tienes unidades. Practica una palabra en la Zona de Maestría: cada acierto validado acerca tu primera unidad vendible.</p>';
    }
    return inventory.map((r) => `
      <button type="button" class="f4-row" data-open="${r.rank}">
        <img class="k-ic-img big" src="./assets/r7/ui/iconos/palabra-aa.webp" alt="">
        <span class="f4-word">${esc(r.word)} <small>${esc(r.meaning)}</small></span>
        <span class="f4-meta">📦 ${r.units}${r.reserved ? ` (+${r.reserved} en venta)` : ''}
          · 🌳 nivel ${r.tree.level}/9
          ${r.estimatedValue ? `· ≈ 🪙 ${r.estimatedValue}` : ''}</span>
      </button>`).join('');
  }

  function myOrdersHtml() {
    const orders = data.mine?.orders || [];
    if (!orders.length) return '<p class="rpg-hint">Sin órdenes abiertas.</p>';
    return orders.map((o) => `
      <div class="f4-row static">
        <span class="f4-word">${o.side === 'buy' ? '🟢 Compra' : '🔴 Venta'} · #${o.rank}${o.contract ? ' 📜' : ''}</span>
        <span class="f4-meta">${o.remaining}/${o.qty} a 🪙 ${o.price}</span>
        <button type="button" class="f4-cancel k-btn-cromo-mini" data-cancel="${o.id}">Cancelar</button>
      </div>`).join('');
  }

  function wordHtml() {
    if (!view) return '';
    const q = view.quote;
    const hist = (view.history || []).slice(-12)
      .map((h) => `<span class="f4-chip" data-price="${h.price}">🪙 ${h.price} ×${h.qty}</span>`).join(' ') || 'sin operaciones aún';
    const book = (rows, label) => rows.length
      ? rows.map((r) => `<div class="f4-book-row"><span>${label}</span><b>🪙 ${r.price}</b><span>× ${r.qty}</span></div>`).join('')
      : `<div class="f4-book-row"><span>${label}</span><span>—</span></div>`;
    return `
    <section class="rpg-card k-tablon" id="f4Word">
      <h2>📈 «${esc(view.word)}» <small>${esc(view.meaning)} · ${esc(view.zone)}</small></h2>
      ${treeLink(view.word)}
      <div class="f4-quote">
        <div><b>${fmt(q.lastPrice)}</b><small>último precio</small></div>
        <div><b>${fmt(q.referencePrice)}</b><small>referencia</small></div>
        <div><b>${fmt(q.bestBid)}</b><small>mejor compra</small></div>
        <div><b>${fmt(q.bestAsk)}</b><small>mejor venta</small></div>
        <div><b>${q.volume24h}</b><small>volumen 24 h</small></div>
      </div>
      <p class="rpg-hint" hidden>Historial: ${hist}</p>
      <div class="f4-book">${book(view.book.bids, '🟢')}${book(view.book.asks, '🔴')}</div>
      <p class="rpg-hint">Tienes <b>📦 ${view.units}</b> unidades${view.reserved ? ` (+${view.reserved} reservadas en venta)` : ''}
        · producción ${view.production.progress}/${view.production.effort} hacia la próxima
        · 🌳 árbol nivel <b>${view.tree.level}/9</b>${view.tree.nextCost
          ? ` · subir consume ${view.tree.nextCost} unidades y exige ${view.tree.masteryRequired} pts de dominio`
          : ' · ¡nivel máximo!'}</p>
      <div class="f4-form">
        <label>Precio en oro <input class="rpg-input" id="f4Price" type="number" min="1" inputmode="numeric"
          value="${q.bestAsk || q.bestBid || q.lastPrice || 10}"></label>
        <label>Cantidad <input class="rpg-input" id="f4Qty" type="number" min="1" inputmode="numeric" value="1"></label>
      </div>
      <div class="f4-actions">
        <button type="button" class="rpg-btn secondary" data-order="buy">Comprar</button>
        <button type="button" class="rpg-btn danger" data-order="sell">Vender</button>
      </div>
      <p class="rpg-hint">Compra grande (25+) = 📜 contrato de abastecimiento con oro reservado.
        Impuesto de venta ${Math.round((data.taxRate || 0.05) * 100)}%: se quema, no va a ningún jugador.</p>
      ${view.tree.nextCost ? `<button type="button" class="rpg-btn secondary" data-tree="${view.rank}">🌳 Subir árbol a nivel ${view.tree.level + 1} (consume ${view.tree.nextCost})</button>` : ''}
      <button type="button" class="rpg-btn secondary" data-practice="${view.rank}">📚 Producir practicando esta palabra</button>
      <div class="k-flow-row">
        <button type="button" class="rpg-btn secondary" data-kgo="clan" data-kscroll="Tesoro y donaciones">${icon('banner')} Donar a mi clan</button>
        <button type="button" class="rpg-btn secondary" data-kgo="corona"><img class="k-ic-img" src="./assets/r8/objetos/corona-5-puntas.webp" alt=""> Donar a la corona</button>
      </div>
      <p class="rpg-hint">Vender te da oro para la forja; donar palabras al clan lo hace subir de nivel; a la corona le suman el doble de su cotización.</p>
    </section>`;
  }

  function paint() {
    const h = data.health || {};
    const g = data.general || {};
    const demand = (data.demand || []).slice(0, 5);
    const maxPrice = Math.max(1, ...demand.map((d) => d.bestPrice || 0));
    const chartPts = demand.map((d, i) => `${demand.length > 1 ? (i / (demand.length - 1)) * 320 + 10 : 170},${74 - ((d.bestPrice || 0) / maxPrice) * 56}`).join(' ');
    const chart = demand.length ? `<div class="k-market-chart" role="img" aria-label="Palabras más buscadas y su precio">
        <svg viewBox="0 0 340 88" preserveAspectRatio="none" aria-hidden="true">
          <g stroke="rgba(90,58,20,.35)" stroke-width="1" stroke-dasharray="3 4"><line x1="8" y1="24" x2="332" y2="24"/><line x1="8" y1="50" x2="332" y2="50"/><line x1="8" y1="76" x2="332" y2="76"/></g>
          <polyline points="10,82 ${chartPts} 330,82" fill="rgba(122,78,12,.18)" stroke="none"/>
          <polyline points="${chartPts}" fill="none" stroke="#4A2E0C" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>
          ${demand.map((d, i) => `<circle cx="${demand.length > 1 ? (i / (demand.length - 1)) * 320 + 10 : 170}" cy="${74 - ((d.bestPrice || 0) / maxPrice) * 56}" r="5" fill="#F5B544" stroke="#5A3A08" stroke-width="2"/>`).join('')}
        </svg>
        <div class="k-chart-labels">${demand.map((d) => `<span><b>${esc(d.word || '')}</b><small>${d.bestPrice} oro</small></span>`).join('')}</div>
      </div>` : '';
    root.innerHTML = `
    <section class="rpg-card k-tablon">
      <h2><img class="k-ic-img big" src="./assets/r8/ui/iconos/nav-mercado.webp" alt=""> Mercado de palabras</h2>
      ${chart}
      <div class="k-board-totals">
        <span>Nivel <b>${g.level ?? 0}</b></span>
        <span><img class="k-ic-img" src="./assets/r7/ui/iconos/recurso-oro.webp" alt=""> <b>${h.goldTotal ?? 0}</b> en circulación</span>
        <span><b>${h.trades ?? 0}</b> operaciones</span>
      </div>
      <div class="k-search-row">
        <input class="rpg-input" id="f4Search" placeholder="Busca: work…" autocomplete="off">
        <button type="button" class="rpg-btn secondary k-search-btn" id="f4SearchBtn"><img class="k-ic-img" src="./assets/r8/ui/iconos/nav-mercado.webp" alt=""> Buscar</button>
      </div>
      <div id="f4Results"></div>
      <details class="k-how"><summary>¿Cómo funciona el mercado?</summary>
        <p class="rpg-hint">Las palabras son la materia prima y tu aprendizaje el trabajo:
        prodúcelas acertando, véndelas a quien las necesita o consúmelas en tu árbol.
        Precios solo por oferta y demanda entre jugadores. <b>Economía 100% virtual,
        sin conversión a dinero real.</b></p>
        <p class="rpg-hint">Nivel general de maestría: <b>${g.level ?? 0}</b>
        (progreso ${g.progress ?? 0}${g.nextAt ? ` / ${g.nextAt}` : ''})
        · impuesto quemado 🪙 ${h.taxBurned ?? 0}. Mientras no se aplique la migración de
        economía, el mercado vive en la memoria del servidor: si reinicia, órdenes e
        historial se reinician.</p></details>
    </section>
    ${wordHtml()}
    <section class="rpg-card">
      <h2>${icon('scroll')} Demanda y contratos</h2>
      <p class="rpg-hint">Lo que los jugadores buscan, con oro ya reservado. Practica lo que el mercado necesita y véndelo.</p>
      ${demandHtml()}
    </section>
    <section class="rpg-card">
      <h2><img class="k-ic-img big" src="./assets/r7/ui/iconos/palabra-aa.webp" alt=""> Mis palabras</h2>
      ${inventoryHtml()}
    </section>
    <section class="rpg-card">
      <h2>${icon('receipt')} Mis órdenes</h2>
      ${myOrdersHtml()}
    </section>`;
    wire();
  }

  async function openWord(rank) {
    const out = await api(`/rpg-api/market/word/${rank}`);
    view = out.view;
    speakEN(view.word);
    paint();
    document.getElementById('f4Word')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function wire() {
    root.querySelectorAll('[data-open]').forEach((b) => {
      b.addEventListener('click', () => openWord(Number(b.dataset.open)).catch((e) => toast(e.message)));
    });
    root.querySelectorAll('[data-cancel]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (busy) return; busy = true;
        try {
          await api('/rpg-api/market/cancel', { method: 'POST', body: { orderId: b.dataset.cancel } });
          toast('Orden cancelada: respaldo devuelto.');
          await load();
        } catch (e) { toast(e.message); } finally { busy = false; }
      });
    });
    root.querySelectorAll('[data-order]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (busy || !view) return; busy = true;
        try {
          const price = Number(document.getElementById('f4Price').value);
          const qty = Number(document.getElementById('f4Qty').value);
          const out = await api('/rpg-api/market/order', {
            method: 'POST',
            body: { side: b.dataset.order, rank: view.rank, price, qty },
          });
          view = out.view;
          toast(out.trades?.length
            ? `✅ Operación cerrada: ${out.trades.map((t) => `${t.qty} × 🪙 ${t.price}`).join(', ')}`
            : 'Orden publicada en el libro, con respaldo reservado.');
          await load();
          if (view) { const v = await api(`/rpg-api/market/word/${view.rank}`); view = v.view; paint(); }
        } catch (e) { toast(e.message); } finally { busy = false; }
      });
    });
    root.querySelector('[data-tree]')?.addEventListener('click', async (e) => {
      if (busy) return; busy = true;
      try {
        const out = await api('/rpg-api/tree/levelup', {
          method: 'POST', body: { rank: Number(e.currentTarget.dataset.tree) },
        });
        toast(`🌳 ¡Árbol nivel ${out.tree.level}/9! Atributo permanente reforzado.`);
        await load();
        await openWord(out.tree.rank);
      } catch (err) { toast(err.message); } finally { busy = false; }
    });
    root.querySelector('[data-practice]')?.addEventListener('click', (e) => {
      goWord(Number(e.currentTarget.dataset.practice));
    });
    const search = async () => {
      const q = document.getElementById('f4Search').value.trim();
      if (!q) return;
      try {
        const out = await api(`/rpg-api/words?q=${encodeURIComponent(q)}`);
        const box = document.getElementById('f4Results');
        box.innerHTML = (out.words || []).slice(0, 12).map((w) => `
          <button type="button" class="f4-row" data-open="${w.rank}">
            <span class="f4-word">${esc(w.word)} <small>${esc(w.meaning)}</small></span>
            <span class="f4-meta">${esc(w.zone)}</span>
          </button>`).join('') || '<p class="rpg-hint">Sin resultados en las 721.</p>';
        box.querySelectorAll('[data-open]').forEach((b) => {
          b.addEventListener('click', () => openWord(Number(b.dataset.open)).catch((e) => toast(e.message)));
        });
      } catch (e) { toast(e.message); }
    };
    document.getElementById('f4SearchBtn')?.addEventListener('click', search);
    document.getElementById('f4Search')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') search();
    });
  }

  root.innerHTML = `<section class="rpg-card k-market-skeleton" aria-label="Abriendo el mercado">
    <div class="k-skel-head"><span class="k-skel-bar w55"></span><span class="k-skel-bar w30"></span></div>
    <div class="k-skel-search"></div>
    ${'<div class="k-skel-row"><span class="k-skel-coin"></span><span class="k-skel-lines"><i class="w70"></i><i class="w45"></i></span><span class="k-skel-price"></span></div>'.repeat(5)}
    <p class="rpg-hint k-skel-note">Abriendo la plaza del mercado…</p></section>`;
  await load();
}
