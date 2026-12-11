// KELO RPG · pantalla de personaje (cliente)
// ============================================================================
// Pinta personaje/inventario/forja/tienda/Zona de Maestría contra /rpg-api.
// El servidor manda: recompensas, probabilidades y puntos se calculan allí;
// este cliente jamás decide un premio. Regla de audio táctil del fundador:
// todo toque en un ejercicio suena en inglés; si no hay voz, aviso visible.
// ============================================================================

import { screenTablero } from './board.mjs?v=rpg6';
import { screenJefes } from './boss-ui.mjs?v=rpg6';
import { screenEquipo } from './coop-ui.mjs?v=rpg6';
import { screenMercado } from './market.mjs?v=rpg6';
import { screenClan, screenCorona, screenTops } from './society.mjs?v=rpg6';
import { screenMundo } from './world.mjs?v=rpg6';

const DEFAULT_API = 'https://kelo-software-inbox.onrender.com';
const params = new URLSearchParams(location.search);
const override = params.get('rpgapi');
const API = override && (/^https:\/\//.test(override) || /^http:\/\/localhost(:\d+)?$/.test(override))
  ? override.replace(/\/$/, '') : DEFAULT_API;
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

async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'El servidor no respondió. Inténtalo de nuevo.');
  if (data.profile) profile = data.profile;
  if (typeof data.persistent === 'boolean') {
    document.getElementById('persistWarn').hidden = data.persistent;
  }
  paintGold();
  return data;
}

function paintGold() {
  document.getElementById('goldChip').textContent = profile ? `🪙 ${profile.gold}` : '🪙 —';
}

function toast(msg) {
  document.querySelector('.rpg-toast')?.remove();
  const el = document.createElement('div');
  el.className = 'rpg-toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

// ---------------------------------------------------------------------------
// Pantallas
// ---------------------------------------------------------------------------

function itemCard(item, { equipped = false, action = '' } = {}) {
  return `<button type="button" class="rpg-item${equipped ? ' rpg-equipped' : ''}"
    data-action="${action}" data-item="${item.id}" style="border-color:${item.color}">
    <span class="ic">${item.slotIcon}</span>
    <h4>${esc(item.name)} <span class="rpg-forge">+${item.forgeLevel}</span></h4>
    <p class="rpg-q" style="color:${item.color}">${esc(item.qualityName)} · ${esc(item.slotName)}</p>
    <p>❤️ ${item.life} · 🛡️ ${item.defense} · ⭐ ${item.score}</p>
    <p>✨ ${esc(item.specialName)} ${(item.specialValue * 100).toFixed(1)}%</p>
    ${equipped ? '<p><b>Equipado</b></p>' : ''}
  </button>`;
}

function screenPersonaje() {
  const s = profile.score;
  const pct = s.nextAt ? Math.min(100, Math.round((s.score / s.nextAt) * 100)) : 100;
  const equippedItems = Object.values(profile.equipped)
    .map((id) => profile.items.find((i) => i.id === id)).filter(Boolean);
  const adv = Math.round((profile.coliseo?.advantage || 0) * 100);
  screen.innerHTML = `
    <section class="rpg-card rpg-hero">
      <div class="rpg-aura aura-${s.aura}" aria-hidden="true"></div>
      <div class="rpg-avatar" role="img" aria-label="Tu personaje con aura ${esc(s.rankName)}">🧙</div>
      <h1 class="rpg-name">${esc(profile.name)}</h1>
      <p class="rpg-rank">Rango ${s.rank}/9 · ${esc(s.rankName)}</p>
      <p class="rpg-score">Equipment Score <b>${s.score}</b>${s.nextAt ? ` · próximo aura «${esc(s.nextName)}» a los ${s.nextAt}` : ' · ¡aura divina!'}</p>
      <div class="rpg-meter"><i style="width:${pct}%"></i></div>
      <div class="rpg-stats">
        <div class="rpg-stat"><b>❤️ ${profile.totals.life}</b><small>vida de equipo</small></div>
        <div class="rpg-stat"><b>🛡️ ${profile.totals.defense}</b><small>defensa</small></div>
        <div class="rpg-stat"><b>📚 ${profile.mastery.totalPoints}</b><small>maestría (${profile.mastery.wordsStarted}/721)</small></div>
      </div>
      <p class="rpg-hint">Ventaja total en el Coliseo: <b>+${adv}%</b> (techo +${Math.round((config?.maxAdvantage || 0.4) * 100)}%: tu inglés manda, el equipo acompaña).</p>
      <button type="button" class="rpg-btn" data-action="coliseo">🏟️ Entrar al Coliseo 1v1</button>
      <button type="button" class="rpg-btn secondary" data-action="go-maestria">📚 Zona de Maestría: domina una palabra</button>
      <button type="button" class="rpg-btn secondary" data-action="go-tablero">🌌 Tablero de destino: tus 721 nodos</button>
      <button type="button" class="rpg-btn secondary" data-action="go-jefes">👹 Jefes de capítulo: pelea con lo aprendido</button>
      <button type="button" class="rpg-btn secondary" data-action="go-equipo">🤝 Equipo y mazmorras: 2v2, 3v3 y jefes en grupo</button>
      <button type="button" class="rpg-btn secondary" data-action="go-mercado">📈 Mercado de palabras: produce, vende y sube tu árbol</button>
      <button type="button" class="rpg-btn secondary" data-action="go-clan">🏰 Tu clan: reliquias, expediciones y chat</button>
      <button type="button" class="rpg-btn secondary" data-action="go-corona">👑 Realeza: dona y sube en la nobleza</button>
      ${profile.society?.royalty?.title ? `<p class="rpg-hint">👑 Título de la temporada: <b>${esc(profile.society.royalty.title)}</b> · ${profile.society.royalty.points} puntos de nobleza · multiplicador ×${profile.society.royalty.mult} dentro del techo Coliseo.</p>` : ''}
      ${profile.specialization ? `<p class="rpg-hint">Especialización actual: <b>${profile.specialization.icon} ${esc(profile.specialization.name)}</b> — ${esc(profile.specialization.desc)} Cambia tu equipamiento y cambias de rol, sin clases fijas.</p>` : ''}
      ${profile.mastery.attributes ? `<p class="rpg-hint">Atributos permanentes de maestría: ${Object.values(profile.mastery.attributes.byAttribute).map((a) => `${esc(a.name)} +${(a.value * 100).toFixed(1)}%`).join(' · ')} (cuentan en el Coliseo dentro del techo).</p>` : ''}
    </section>
    <section class="rpg-card">
      <h2>Tu equipo</h2>
      <div class="rpg-slots">${equippedItems.map((i) => itemCard(i, { equipped: true })).join('')}</div>
      <p class="rpg-hint">El equipamiento solo se gana jugando (cofres en tus lecciones). Nunca se compra: ni con oro ni con dinero real.</p>
    </section>`;
}

function screenMochila() {
  const equippedIds = new Set(Object.values(profile.equipped));
  screen.innerHTML = `<section class="rpg-card"><h2>🎒 Mochila (${profile.items.length})</h2>
    <p class="rpg-hint">Toca una pieza para equiparla. Cambiar de equipo cambia tu especialización: tanque, curador, atacante, protector o soporte, sin clases fijas.</p>
    <div class="rpg-slots">${profile.items.map((i) => itemCard(i, { equipped: equippedIds.has(i.id), action: 'equip' })).join('')}</div>
  </section>`;
}

function stoneOptions() {
  return Object.entries(profile.stones).filter(([, n]) => n > 0);
}

function screenForja() {
  const item = profile.items.find((i) => i.id === forgeItemId) || profile.items[0];
  forgeItemId = item?.id;
  const stones = stoneOptions();
  screen.innerHTML = `<section class="rpg-card"><h2>🔨 Forja</h2>
    <p class="rpg-hint">Piedra de <b>Poder</b>: sube el nivel (+1, +2…) y mejora vida, defensa y especial a la vez. <b>Vida</b> y <b>Defensa</b> suman solo su atributo. Si fallas, la piedra se destruye; 3 fallos seguidos bajan el nivel en uno. Tu equipo nunca se destruye ni cambia de calidad.</p>
    <label>Pieza
      <select class="rpg-input" id="forgeItem">${profile.items.map((i) =>
        `<option value="${i.id}" ${i.id === forgeItemId ? 'selected' : ''}>${i.slotIcon} ${esc(i.name)} +${i.forgeLevel} (${esc(i.qualityName)})</option>`).join('')}
      </select></label>
    ${item ? `<div class="rpg-slots">${itemCard(item)}</div>` : ''}
    <label>Piedra
      <select class="rpg-input" id="forgeStone">${stones.length
        ? stones.map(([key, n]) => `<option value="${key}">${esc(key.replace(':', ' · '))} ×${n}</option>`).join('')
        : '<option value="">Sin piedras: gana cofres o compra en la tienda</option>'}
      </select></label>
    <button type="button" class="rpg-btn" data-action="forge" ${stones.length ? '' : 'disabled'}>🔨 Forjar</button>
    <p class="rpg-hint" id="forgeOut"></p>
  </section>`;
  document.getElementById('forgeItem').addEventListener('change', (e) => {
    forgeItemId = e.target.value;
    screenForja();
  });
}

function screenTienda() {
  const rows = [];
  for (const type of config.stones.types) {
    for (const quality of config.stones.qualities) {
      const key = `${type}:${quality}`;
      const price = config.stones.prices[type][quality];
      const have = profile.stones[key] || 0;
      rows.push(`<div class="rpg-shoprow">
        <span>${config.stones.typeIcons[type]} <b>${esc(config.stones.typeNames[type])}</b><br>
        <small style="color:#9fb4ff">${esc(config.qualityNames[quality])} · tienes ${have}</small></span>
        <button type="button" data-action="buy" data-stone="${key}" ${profile.gold < price ? 'disabled' : ''}>🪙 ${price}</button>
      </div>`);
    }
  }
  screen.innerHTML = `<section class="rpg-card"><h2>🪨 Tienda de piedras</h2>
    <p class="rpg-hint">Aquí solo se venden piedras con el oro que ganas estudiando. El equipamiento y el aura no tienen precio: se ganan jugando.</p>
    ${rows.join('')}
    <h3>👑 Corona</h3>
    <p class="rpg-hint">Donado a la corona: <b>🪙 ${profile.crownGold}</b>. Donar oro da puntos de nobleza directos; donar palabras da bonificación sobre su cotización. Mira tu título en la pestaña Corona.</p>
    <button type="button" class="rpg-btn secondary" data-action="donate">Donar 50 de oro a la corona</button>
  </section>`;
}

async function screenMaestria() {
  if (masteryWord) return screenPalabra();
  screen.innerHTML = `<section class="rpg-card"><h2>📚 Zona de Maestría</h2>
    <p class="rpg-hint">Elige UNA de las 721 palabras y domínala en escenas de tu día a día. La dificultad se adapta a ti: si aciertas sube la exigencia, si fallas baja un escalón y te la re-enseñamos antes de preguntar otra vez.</p>
    <input class="rpg-input" id="wordSearch" type="search" placeholder="Busca en inglés o español… (ej: work, trabajo)" autocomplete="off">
    <div id="wordList"><p class="rpg-hint">Cargando palabras…</p></div>
  </section>`;
  const input = document.getElementById('wordSearch');
  let timer = null;
  const load = async () => {
    const data = await api(`/rpg-api/words?q=${encodeURIComponent(input.value.trim())}`);
    document.getElementById('wordList').innerHTML = data.words.map((w) => `
      <button type="button" class="rpg-word" data-action="word" data-rank="${w.rank}">
        <span><b>${esc(w.word)}</b> <small>${esc(w.phonetic)} · ${esc(w.meaning)} · ${esc(w.zone)}</small></span>
        <span class="rpg-pts">${w.progress?.points ? `${w.progress.points} pts` : ''}</span>
      </button>`).join('') || '<p class="rpg-hint">Ninguna palabra coincide. Prueba con otra.</p>';
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(load, 250); });
  await load();
}

async function screenPalabra() {
  const { word, progress } = await api(`/rpg-api/mastery/${masteryWord}`);
  screen.innerHTML = `<section class="rpg-card">
    <button type="button" class="rpg-btn secondary" data-action="back-words">‹ Las 721 palabras</button>
    <h2 style="font-size:34px;margin:10px 0 0">${esc(word.word)}</h2>
    <p class="rpg-hint">${esc(word.phonetic)} · <b>${esc(word.meaning)}</b> · zona ${esc(word.zone)} · #${word.rank} de 721</p>
    <p class="rpg-prompt">«${esc(word.phrase)}»<br><small style="color:#9fb4ff">${esc(word.phraseEs)}</small></p>
    <button type="button" class="rpg-btn secondary" data-action="speak" data-text="${esc(word.phrase)}">🔊 Escuchar la escena</button>
    <div class="rpg-stats">
      <div class="rpg-stat"><b>${progress.points}</b><small>puntos de maestría</small></div>
      <div class="rpg-stat"><b>${progress.contextsDominated}</b><small>contextos dominados</small></div>
      <div class="rpg-stat"><b>${esc(progress.stepName)}</b><small>escalón actual</small></div>
    </div>
    <p class="rpg-hint">Desbloquea <b>${esc(progress.attributeName)}</b> nivel ${progress.unlockLevel}/4${progress.nextUnlockAt ? ` · próximo desbloqueo a los ${progress.nextUnlockAt} puntos` : ' · ¡desbloqueo completo!'}</p>
    <div id="exerciseZone">
      <button type="button" class="rpg-btn" data-action="exercise">🎯 Practicar «${esc(word.word)}»</button>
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
    <button type="button" class="rpg-btn secondary" data-action="speak" data-text="${esc(exercise.speak)}">🔊 Escuchar en inglés</button>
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
    if (btn) btn.classList.add(r.correct ? 'ok' : 'bad');
    const fb = document.getElementById('exFeedback');
    fb.innerHTML = r.correct
      ? `<div class="rpg-feedback ok">✅ ¡Eso es! +${r.points} de maestría en «${esc(exercise.word)}». Llevas ${r.progress.points} puntos · escalón ${esc(r.progress.stepName)}.${r.production?.produced ? ` 📦 ¡Produjiste ${r.production.produced} unidad vendible! Véndela en el Mercado o consúmela en tu árbol.` : r.production ? ` Producción: ${r.production.progress}/${r.production.effort} hacia tu próxima unidad.` : ''}</div>`
      : `<div class="rpg-feedback bad">💪 Casi. La respuesta era «${esc(r.answer)}».<br>
         <b>${esc(r.reteach.word)}</b> (${esc(r.reteach.phonetic)}) = ${esc(r.reteach.meaning)}.<br>
         «${esc(r.reteach.phrase)}» — ${esc(r.reteach.phraseEs)}<br>
         Bajamos un escalón para afianzarla: la próxima sale.</div>`;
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
  tabsEl.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  if (!profile) return screenCrear();
  await (SCREENS[tab] || screenPersonaje)();
}

function screenCrear() {
  const savedName = localStorage.getItem('kelo-pvp-name') || '';
  screen.innerHTML = `<section class="rpg-card rpg-hero">
    <div class="rpg-avatar">🧙</div>
    <h1 class="rpg-name">Tu personaje KELO</h1>
    <p class="rpg-hint">Aprender inglés te da poder: equipo que solo se gana jugando, forja, cofres en tus lecciones, Coliseo 1v1 y la Zona de Maestría de las 721 palabras.</p>
    <input class="rpg-input" id="heroName" maxlength="24" placeholder="Nombre de tu personaje" value="${esc(savedName)}">
    <button type="button" class="rpg-btn" data-action="create">⚔️ Crear mi personaje</button>
  </section>`;
}

document.addEventListener('click', async (e) => {
  const tabBtn = e.target.closest('[data-tab]');
  if (tabBtn) { tab = tabBtn.dataset.tab; masteryWord = null; await paint(); return; }
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  try {
    if (action === 'create') {
      const name = document.getElementById('heroName').value.trim() || 'Jugador KELO';
      const data = await api('/rpg-api/profile', { method: 'POST', body: { name } });
      token = data.token;
      localStorage.setItem(TOKEN_KEY, token);
      toast('¡Personaje creado! Kit común equipado y 100 de oro para empezar.');
      await paint();
    } else if (action === 'equip') {
      await api('/rpg-api/equip', { method: 'POST', body: { itemId: btn.dataset.item } });
      toast('Pieza equipada.');
      await paint();
    } else if (action === 'forge') {
      const stone = document.getElementById('forgeStone').value;
      const data = await api('/rpg-api/forge', { method: 'POST', body: { itemId: forgeItemId, stone } });
      const f = data.forge;
      toast(f.success
        ? `🔥 ¡Forja exitosa! ${f.item.name} ahora es +${f.item.forgeLevel}.`
        : `💥 La piedra se rompió${f.dropped ? ' y la pieza bajó un nivel de forja' : ''}. El equipo sigue intacto.`);
      await paint();
    } else if (action === 'buy') {
      await api('/rpg-api/shop/buy', { method: 'POST', body: { stone: btn.dataset.stone } });
      toast('Piedra comprada con tu oro de estudio.');
      await paint();
    } else if (action === 'donate') {
      await api('/rpg-api/crown/donate', { method: 'POST', body: { amount: 50 } });
      toast('👑 Donación registrada en la corona.');
      await paint();
    } else if (action === 'coliseo') {
      location.href = '../academy/time-rush/?coliseo=1';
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

(async () => {
  try {
    config = await api('/rpg-api/config');
    if (token) {
      try { await api('/rpg-api/profile'); }
      catch { token = ''; profile = null; localStorage.removeItem(TOKEN_KEY); }
    }
  } catch {
    screen.innerHTML = `<section class="rpg-card"><h2>El servidor está despertando</h2>
      <p class="rpg-hint">Render tarda hasta un minuto en despertar. Espera unos segundos y recarga.</p>
      <button type="button" class="rpg-btn" onclick="location.reload()">Recargar</button></section>`;
    return;
  }
  await paint();
})();
