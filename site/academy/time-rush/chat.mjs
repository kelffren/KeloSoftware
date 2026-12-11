// KELO Time Rush · Chat Panel
// Tabs: Global, Privado, Clan, Grupo, Trade, Mercado
// Click on username in global opens context menu: amigo, PM, clan, grupo, trade
// Trade tab: enter username to open trade window (items + money)

export function initChat(root = document.body) {
  const panel = document.createElement('div');
  panel.id = 'trChat';
  panel.className = 'tr-chat';
  panel.innerHTML = `
    <div class="tr-chat-header">
      <span class="tr-chat-title">CHAT</span>
      <button class="tr-chat-toggle" type="button" aria-label="Minimizar chat">–</button>
    </div>
    <div class="tr-chat-tabs" role="tablist">
      <button data-tab="global" class="on" role="tab">Global</button>
      <button data-tab="private" role="tab">Privado</button>
      <button data-tab="clan" role="tab">Clan</button>
      <button data-tab="group" role="tab">Grupo</button>
      <button data-tab="trade" role="tab">Trade</button>
      <button data-tab="market" role="tab">Mercado</button>
    </div>
    <div class="tr-chat-body">
      <div class="tr-chat-pane" data-pane="global"></div>
      <div class="tr-chat-pane" data-pane="private" hidden></div>
      <div class="tr-chat-pane" data-pane="clan" hidden></div>
      <div class="tr-chat-pane" data-pane="group" hidden></div>
      <div class="tr-chat-pane" data-pane="trade" hidden>
        <div class="tr-trade-start">
          <input id="tradeUser" type="text" placeholder="Nombre de usuario" aria-label="Usuario para trade">
          <button id="tradeOpen" type="button">Abrir Trade</button>
        </div>
        <div id="tradeWindow" class="tr-trade-window" hidden>
          <p>Trade con <b id="tradeWith"></b></p>
          <div class="tr-trade-sides">
            <div><small>Tú</small><ul id="tradeYou"></ul><input type="number" id="tradeMoneyYou" placeholder="Dinero" min="0"></div>
            <div><small>Ellos</small><ul id="tradeThem"></ul><input type="number" id="tradeMoneyThem" placeholder="Dinero" min="0" disabled></div>
          </div>
          <button id="tradeConfirm" type="button">Confirmar intercambio</button>
          <button id="tradeCancel" type="button">Cancelar</button>
        </div>
      </div>
      <div class="tr-chat-pane" data-pane="market" hidden>
        <p class="tr-market-note">Mercado — publicaciones de venta / compra (prototipo)</p>
        <div id="marketList"></div>
        <form id="marketForm">
          <input type="text" placeholder="Ítem o descripción" required>
          <input type="number" placeholder="Precio" min="0" required>
          <button type="submit">Publicar</button>
        </form>
      </div>
    </div>
    <form class="tr-chat-input" id="chatForm">
      <input id="chatInput" type="text" placeholder="Escribe un mensaje…" autocomplete="off">
      <button type="submit">Enviar</button>
    </form>
    <div id="contextMenu" class="tr-context" hidden></div>
  `;
  root.appendChild(panel);

  // Tab switching
  const tabs = panel.querySelectorAll('.tr-chat-tabs button');
  const panes = panel.querySelectorAll('.tr-chat-pane');
  tabs.forEach(btn => {
    btn.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('on'));
      btn.classList.add('on');
      panes.forEach(p => p.hidden = p.dataset.pane !== btn.dataset.tab);
      // Hide input for trade/market or show differently
      const form = panel.querySelector('#chatForm');
      form.hidden = ['trade', 'market'].includes(btn.dataset.tab);
    });
  });

  // Minimize
  panel.querySelector('.tr-chat-toggle').addEventListener('click', () => {
    panel.classList.toggle('minimized');
  });

  // Chat send (local simulation for now)
  const form = panel.querySelector('#chatForm');
  const input = panel.querySelector('#chatInput');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    const active = panel.querySelector('.tr-chat-tabs .on').dataset.tab;
    if (['trade', 'market'].includes(active)) return;
    addMessage(active, 'Tú', text);
    input.value = '';
  });

  // Username click context menu (for global)
  panel.addEventListener('click', e => {
    const nameEl = e.target.closest('.tr-chat-user');
    if (!nameEl) {
      panel.querySelector('#contextMenu').hidden = true;
      return;
    }
    const user = nameEl.dataset.user;
    showContext(user, e.clientX, e.clientY);
  });

  // Trade flow
  panel.querySelector('#tradeOpen').addEventListener('click', () => {
    const user = panel.querySelector('#tradeUser').value.trim();
    if (!user) return alert('Pon un nombre de usuario');
    openTrade(user);
  });
  panel.querySelector('#tradeCancel').addEventListener('click', () => {
    panel.querySelector('#tradeWindow').hidden = true;
  });
  panel.querySelector('#tradeConfirm').addEventListener('click', () => {
    alert('Trade confirmado (prototipo local)');
    panel.querySelector('#tradeWindow').hidden = true;
  });

  // Market form
  panel.querySelector('#marketForm').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const item = e.target[0].value;
    const price = e.target[1].value;
    const list = panel.querySelector('#marketList');
    const div = document.createElement('div');
    div.className = 'tr-market-item';
    div.textContent = `${item} — ${price} 🪙`;
    list.appendChild(div);
    e.target.reset();
  });

  function addMessage(pane, user, text) {
    const p = panel.querySelector(`.tr-chat-pane[data-pane="${pane}"]`);
    const msg = document.createElement('div');
    msg.className = 'tr-chat-msg';
    msg.innerHTML = `<span class="tr-chat-user" data-user="${user}">${user}</span>: ${escape(text)}`;
    p.appendChild(msg);
    p.scrollTop = p.scrollHeight;
  }

  function showContext(user, x, y) {
    const menu = panel.querySelector('#contextMenu');
    menu.innerHTML = `
      <button data-action="friend">Agregar amigo</button>
      <button data-action="pm">Mensaje privado</button>
      <button data-action="clan">Invitar a clan</button>
      <button data-action="group">Invitar a grupo</button>
      <button data-action="trade">Trade</button>
    `;
    menu.style.left = x + 'px';
    menu.style.top = y + 'px';
    menu.hidden = false;
    menu.querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => {
        const action = b.dataset.action;
        menu.hidden = true;
        if (action === 'trade') {
          panel.querySelector('[data-tab="trade"]').click();
          panel.querySelector('#tradeUser').value = user;
          openTrade(user);
        } else if (action === 'pm') {
          panel.querySelector('[data-tab="private"]').click();
          addMessage('private', 'Sistema', `Chat privado con ${user} abierto`);
        } else {
          alert(`${action} con ${user} (prototipo)`);
        }
      });
    });
  }

  function openTrade(user) {
    panel.querySelector('#tradeWith').textContent = user;
    panel.querySelector('#tradeWindow').hidden = false;
    // Demo items
    const you = panel.querySelector('#tradeYou');
    you.innerHTML = '<li>Palabra dominada ×1</li><li>Oración ×1</li>';
    const them = panel.querySelector('#tradeThem');
    them.innerHTML = '<li>Insignia ×1</li>';
  }

  function escape(s) {
    return s.replace(/[&<>]/g, c => ({'&':'&','<':'<','>':'>'}[c]));
  }

  // Demo messages
  addMessage('global', 'Kelffren', 'Bienvenidos a Time Rush');
  addMessage('global', 'Jugador1', 'Hola!');

  return panel;
}
