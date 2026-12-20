import { seen, resolved } from './progreso.mjs';
// KELO RPG · Fase 2 · Jefes de capítulo + QTE (cliente)
// ============================================================================
// Seis jefes (uno por unidad) que se vencen respondiendo en inglés. El jefe
// ataca de vez en cuando sin avisar con contador: hay que esquivar
// respondiendo. En los momentos decisivos aparece un QTE cinematográfico
// (esquivar / bloquear / contraatacar / resucitar / ejecutar).
// El servidor manda daño, recompensas y ejercicios; este cliente solo pinta,
// avisa y recoge toques. Todo toque en una opción suena en inglés.
//
// Contrato (lo integra rpg.mjs):
//   screenJefes(ctx) con ctx = { screen, api, esc, speakEN, toast,
//                                goWord(rank), refreshProfile() }
// Devuelve una función cleanup que cancela todos los temporizadores; además
// cada temporizador comprueba que la pantalla sigue viva antes de actuar.
// ============================================================================

import { icon, bossSVG } from './icons.mjs?v=visual20';

const BOSS_KIND = (b) => {
  const n = `${b?.name || ''} ${b?.icon || ''}`.toLowerCase();
  if (n.includes('portero') || n.includes('🚪')) return 'portero';
  if (n.includes('subway') || n.includes('🚇')) return 'subway';
  if (n.includes('cajero') || n.includes('🧾')) return 'cajero';
  if (n.includes('turno') || n.includes('💼')) return 'turno';
  if (n.includes('casero') || n.includes('🏠')) return 'casero';
  if (n.includes('tormenta') || n.includes('🌨')) return 'tormenta';
  return 'generico';
};

// R8: los 6 jefes pintados. Jefe de Turno R7B sin goteo rojo ni gorra de
// plato (bolígrafo-lanza seco, reloj roto de halo, bodega con niebla verde).
const BOSS_PAINTED = { subway: 'kjefe-bestia', portero: 'kjefe-portero',
  cajero: 'kjefe-cajero', turno: 'kjefe-turno', casero: 'kjefe-casero',
  tormenta: 'kjefe-tormenta' };
const bossArt = (b) => {
  const kind = BOSS_KIND(b);
  return BOSS_PAINTED[kind]
    ? `<img class="kjefe ${BOSS_PAINTED[kind]} k-boss-art" alt="" aria-hidden="true">`
    : bossSVG(kind);
};

const QTE_META = {
  esquivar: ['🌀', '¡Esquiva!'],
  bloquear: ['🛡️', '¡Bloquea!'],
  contraatacar: ['⚔️', '¡Contraataca!'],
  resucitar: ['✨', '¡Vuelve a levantarte!'],
  ejecutar: ['👑', '¡Golpe final!'],
};

const escFallback = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** Texto legible de un evento/reteach/efecto que puede venir como objeto. */
function readable(value) {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? 'Sí' : '';
  if (Array.isArray(value)) return value.map(readable).filter(Boolean).join(' · ');
  return value.message || value.text || value.event || value.desc
    || value.name || value.label || value.effect || '';
}

export async function screenJefes(ctx, { training = false } = {}) {
  const { screen, api, toast } = ctx;
  const esc = typeof ctx.esc === 'function' ? ctx.esc : escFallback;
  const speakEN = typeof ctx.speakEN === 'function' ? ctx.speakEN : () => {};
  const reducedMotion = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const root = document.createElement('div');
  root.className = 'f2-root';
  screen.innerHTML = '';
  screen.appendChild(root);
  const alive = () => !dead && root.isConnected && screen.contains(root);

  let dead = false;
  let bosses = [];
  let savedBattle = null;
  const chapter = new URLSearchParams(location.search).get('unidad');
  let state = null;          // bossPublic en curso (o terminado)
  let busy = false;          // una respuesta en vuelo: nada de doble toque
  let showingFeedback = false;
  let telegraphTimer = null;
  let expiryTimer = null;
  let advanceTimer = null;
  let telegraphFailures = 0;
  let gestured = false;      // el sonido solo suena tras un toque del jugador
  let audioCtx = null;
  let practice = null;       // QTE de práctica en curso { id, qte }

  // ------------------------------------------------------------ temporizadores
  function clearTimers() {
    for (const t of [telegraphTimer, expiryTimer, advanceTimer]) {
      if (t) clearTimeout(t);
    }
    telegraphTimer = expiryTimer = advanceTimer = null;
  }
  const cleanup = () => { dead = true; clearTimers(); };

  // ------------------------------------------------------------------- sonido
  function ensureAudio() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    } catch { audioCtx = null; }
  }
  /** Tono corto y suave de aviso: nada estridente, solo tras gesto. */
  function softAlert() {
    if (!gestured) return;
    ensureAudio();
    if (!audioCtx) return;
    try {
      const t0 = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523, t0);
      osc.frequency.exponentialRampToValueAtTime(392, t0 + 0.32);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.07, t0 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.38);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.42);
    } catch { /* sin sonido, el aviso visual sigue ahí */ }
  }

  // --------------------------------------------------------------- normalizar
  function pickState(data) {
    if (!data || typeof data !== 'object') return null;
    if (data.state && typeof data.state === 'object') return data.state;
    if (data.bossState && typeof data.bossState === 'object') return data.bossState;
    if ('active' in data || (data.boss && data.player)) return data;
    return null;
  }
  /** Si la respuesta no trae el estado completo, se pide de nuevo. */
  async function ensureState(data) {
    const picked = pickState(data);
    if (picked) return picked;
    const fresh = await api('/rpg-api/boss');
    if (Array.isArray(fresh?.bosses)) bosses = fresh.bosses;
    return fresh?.state || null;
  }
  const inBattle = () => Boolean(state && state.active !== false && !state.finished);
  const optionLabel = (o) => (o && typeof o === 'object'
    ? String(o.label ?? o.text ?? o.value ?? '') : String(o ?? ''));
  const optionValue = (o) => (o && typeof o === 'object'
    ? (o.value ?? o.label ?? o.text ?? '') : o);
  const optionSpeak = (o) => (o && typeof o === 'object' && o.speak
    ? String(o.speak) : optionLabel(o));

  function optionsHtml(exercise, act) {
    const options = Array.isArray(exercise?.options) ? exercise.options : [];
    if (!options.length) {
      return `<input class="rpg-input" data-free placeholder="Escribe tu respuesta en inglés" autocomplete="off">
        <button type="button" class="rpg-btn" data-act="${act}-free">Responder</button>`;
    }
    return `<div class="k-opts-grid">${options.map((o, i) =>
      `<button type="button" class="rpg-opt" data-act="${act}" data-idx="${i}">${esc(optionLabel(o))}</button>`).join('')}</div>`;
  }

  function exerciseHtml(exercise, act, { listen = true } = {}) {
    seen(exercise);
    if (!exercise) return '<p class="rpg-hint">Preparando el siguiente reto…</p>';
    return `<div class="f2-exercise">
      ${exercise.kind ? `<p class="rpg-hint">${esc(exercise.kind)}</p>` : ''}
      <p class="rpg-prompt">${esc(exercise.prompt || '')}</p>
      ${listen && exercise.speak
        ? `<button type="button" class="k-ghost-btn" data-act="speak" data-text="${esc(exercise.speak)}"><img class="k-ic-img" src="./assets/r7/ui/iconos/palabra-aa.webp" alt=""> Escuchar en inglés</button>`
        : ''}
      ${optionsHtml(exercise, act)}
    </div>`;
  }

  function reteachHtml(reteach) {
    if (!reteach) return '';
    if (typeof reteach === 'object' && reteach.word) {
      return `<div class="f2-reteach">💡 <b>${esc(reteach.word)}</b>${reteach.phonetic ? ` (${esc(reteach.phonetic)})` : ''}${reteach.meaning ? ` = ${esc(reteach.meaning)}` : ''}.
        ${reteach.phrase ? `<br>«${esc(reteach.phrase)}»${reteach.phraseEs ? ` — ${esc(reteach.phraseEs)}` : ''}` : ''}</div>`;
    }
    const text = readable(reteach);
    return text ? `<div class="f2-reteach">💡 ${esc(text)}</div>` : '';
  }

  /** Resumen de lo que pasó tras responder: acierto, daño, evento, reteach. */
  function feedbackHtml(data, { withContinue = true } = {}) {
    if (!data) return '';
    const lines = [];
    lines.push(data.correct ? '✅ ¡Eso es!' : '💪 Casi. La próxima sale.');
    if (num(data.damageToBoss) > 0) {
      lines.push(`<span class="f2-dmg f2-dmg-boss">⚔️ Le quitaste ${num(data.damageToBoss)} de vida al jefe.</span>`);
    }
    if (num(data.damageToPlayer) > 0) {
      lines.push(`<span class="f2-dmg f2-dmg-player">💥 El jefe te quitó ${num(data.damageToPlayer)} de vida.</span>`);
    }
    const event = readable(data.event);
    if (event) lines.push(esc(event));
    return `<div class="rpg-feedback ${data.correct ? 'ok' : 'bad'}" aria-live="polite">
        ${lines.join('<br>')}${data.correct ? '' : reteachHtml(data.reteach)}
      </div>
      ${withContinue ? '<button type="button" class="rpg-btn" data-act="continue">Seguir luchando</button>' : ''}`;
  }

  // ------------------------------------------------------------------- lista
  function paintList() {
    if (!alive()) return;
    clearTimers();
    showingFeedback = false;
    const cards = bosses.map((b, i) => {
      const threat = Math.max(1, Math.min(5, Math.round(num(b.hp) / 320)));
      return `
      <section class="rpg-card f2-boss-card">
        ${bossArt(b)}
        <div class="f2-boss-body">
          <h3>${i + 1} · ${esc(b.name || 'Jefe')}</h3>
          ${b.desc ? `<p class="rpg-hint" style="margin:2px 0 0">${esc(b.desc)}</p>` : ''}
          <div class="k-boss-meta">
            <span class="k-pill danger"><img class="k-ic-img" src="./assets/r8/ui/iconos/piedra-vida.webp" alt=""> ${num(b.hp)} de vida</span>
            <span class="k-threat" title="Amenaza ${threat} de 5" aria-label="Amenaza ${threat} de 5">${[1, 2, 3, 4, 5]
              .map((j) => `<i class="${j <= threat ? 'on' : ''}"></i>`).join('')}</span>
            ${b.won ? `<span class="f2-won">${icon('check')} Ya lo venciste</span>` : ''}
          </div>
          <button type="button" class="rpg-btn" data-act="start" data-idx="${i}">${b.won ? `${icon('refresh')} Revancha` : `${icon('swords')} Luchar`}</button>
        </div>
      </section>`;
    }).join('');
    root.innerHTML = `
      <section class="rpg-card k-boss-head">
        ${savedBattle ? `<button type="button" class="rpg-btn" data-act="resume">Continuar contra ${esc(savedBattle.boss.name)}</button>` : ''}
        <h2>${icon('boss')} Jefes de capítulo</h2>
        <p class="rpg-hint">Cada acierto en inglés le quita vida al jefe.</p>
        <div class="k-head-row"><details class="k-how"><summary>¿Cómo se pelea?</summary><p class="rpg-hint">Un jefe guarda cada unidad. De vez en cuando ataca sin avisar y toca esquivar respondiendo rápido.</p></details>
        <button type="button" class="k-ghost-btn" data-act="practice">${icon('camera')} QTE de práctica</button></div>
      </section>
      ${cards || '<section class="rpg-card"><p class="rpg-hint">Los jefes están descansando. Vuelve en un rato.</p></section>'}`;
  }

  // ----------------------------------------------------------------- batalla
  function hpBar(label, hp, maxHp, cls) {
    const max = Math.max(1, num(maxHp) || num(hp) || 1);
    const cur = Math.max(0, Math.min(max, num(hp)));
    const pct = Math.round((cur / max) * 100);
    return `<div class="f2-hp-label"><span>${label}</span><span data-hp-text="${cls}"><img class="k-ic-img" src="./assets/r8/ui/iconos/piedra-vida.webp" alt=""> ${cur}/${max}</span></div>
      <div class="f2-hp k-canal ${cls}" role="progressbar" aria-label="${label}" aria-valuenow="${cur}" aria-valuemin="0" aria-valuemax="${max}">
        <span class="k-canal-fill"><i data-hp-fill="${cls}" style="width:${pct}%"></i></span>
      </div>`;
  }

  function rewardsHtml(rewards) {
    if (!rewards) return '';
    const cells = [];
    if (num(rewards.gold) > 0) {
      cells.push(`<div class="f2-reward"><span class="f2-reward-ic">🪙</span><b>+${num(rewards.gold)}</b><small>oro</small></div>`);
    }
    const stone = readable(rewards.stone) || (rewards.stone === true ? 'Una piedra' : '');
    if (stone) {
      cells.push(`<div class="f2-reward"><span class="f2-reward-ic">🪨</span><b>${esc(stone)}</b><small>piedra para la forja</small></div>`);
    }
    const chest = readable(rewards.chest) || (rewards.chest === true ? 'Un cofre' : '');
    if (chest) {
      const rw = [];
      if (num(rewards.gold) > 0) rw.push({ icon: 'coin', amount: `+${num(rewards.gold)}`, label: 'oro' });
      if (stone) rw.push({ icon: 'stone-star', amount: '×1', label: stone });
      cells.push(`<div class="f2-reward" data-rewards='${esc(JSON.stringify(rw))}'><span class="f2-reward-ic">🎁</span><b>${esc(chest)}</b><small>tócalo para abrirlo</small></div>`);
    }
    return cells.length ? `<div class="f2-rewards">${cells.join('')}</div>` : '';
  }

  function paintBattle(feedback = null, animate = '') {
    if (!alive() || !state) return;
    const boss = state.boss || {};
    const player = state.player || {};
    let body = '';

    if (state.finished === 'victoria') {
      body = `<section class="rpg-card f2-result">
        <div class="f2-result-ic" aria-hidden="true">🏆</div>
        <h2>¡Jefe vencido!</h2>
        <p class="rpg-hint">Tu inglés pudo con ${esc(boss.name || 'el jefe')}. Así se hace, campeón.</p>
        ${feedback ? feedbackHtml(feedback, { withContinue: false }) : ''}
        ${rewardsHtml(state.rewards)}
        <button type="button" class="rpg-btn" data-act="next-boss">${icon('swords')} Siguiente jefe</button>
        <div class="k-flow-row">
          <button type="button" class="rpg-btn secondary" data-kgo="forja">${icon('hammer')} Usar la piedra en la forja</button>
          <button type="button" class="rpg-btn secondary" data-kgo="mochila">${icon('backpack')} Equipar lo ganado</button>
        </div>
        <button type="button" class="rpg-btn secondary" data-act="back">Volver a los jefes</button>
      </section>`;
    } else if (state.finished === 'derrota') {
      body = `<section class="rpg-card f2-result">
        <div class="f2-result-ic" aria-hidden="true">🌱</div>
        <h2>Esta vez ganó el jefe</h2>
        <p class="rpg-hint">No pasa nada: cada intento te hace más fuerte. Repasa un poco en la Zona de Maestría y vuelve por la revancha, que este jefe ya te tiene miedo.</p>
        ${feedback ? feedbackHtml(feedback, { withContinue: false }) : ''}
        <button type="button" class="rpg-btn" data-act="retry-boss">🔁 Reintentar</button>
        <div class="k-flow-row">
          <button type="button" class="rpg-btn secondary" data-kgo="maestria">${icon('learn')} Practicar y volver</button>
          <button type="button" class="rpg-btn secondary" data-kgo="forja">${icon('hammer')} Mejorar mi equipo</button>
        </div>
        <button type="button" class="rpg-btn secondary" data-act="back">Volver a los jefes</button>
      </section>`;
    } else if (state.telegraph) {
      // Ataque espontáneo: aviso claro, SIN contador visible.
      body = `<section class="f2-telegraph" role="alert">
          <h3>⚠️ ¡El jefe ataca! Esquiva respondiendo</h3>
          ${exerciseHtml(state.telegraph.exercise, 'telegraph-opt')}
        </section>
        ${feedback ? feedbackHtml(feedback, { withContinue: false }) : ''}`;
    } else if (feedback) {
      body = `<section class="rpg-card">${feedbackHtml(feedback)}</section>`;
    } else {
      body = `<section class="rpg-card">
          <h3 style="margin-top:0">Tu turno: responde en inglés</h3>
          ${exerciseHtml(state.exercise, 'opt')}
        </section>`;
    }

    root.innerHTML = `
      <section class="rpg-card f2-arena">
        <div class="k-arena-stage">
          <div class="f2-boss-icon${animate ? ` f2-${animate}` : ''}" id="f2BossIcon" role="img"
            aria-label="Jefe ${esc(boss.name || '')}">${bossArt(boss)}</div>
          <div class="k-arena-shadow" aria-hidden="true"></div>
          <div class="k-arena-hero"><span class="k-arena-ground" aria-hidden="true"></span><img class="k-vs-hero" src="./assets/r7/heroe/kelffren-guardia.webp" alt="Kelffren en guardia, tú">
            <b>Kelffren · Tú</b></div>
          <div class="k-arena-nameplate"><b>${esc(boss.name || 'Jefe')}</b></div>
        </div>
        ${hpBar('Vida del jefe', boss.hp, boss.maxHp, 'f2-hp-boss')}
        ${hpBar('Tu vida', player.hp, player.maxHp, 'f2-hp-player')}
        <p class="f2-round">Ronda ${num(state.round) || 1} · ${num(state.correct)} aciertos · ${num(state.errors)} fallos${num(player.shield) > 0 ? ` · escudo ${num(player.shield)}` : ''}
        ${inBattle() ? '<button type="button" class="k-leave" data-act="back">Salir</button>' : ''}</p>
      </section>
      ${body}`;

    showingFeedback = Boolean(feedback) && inBattle() && !state.telegraph && !state.qte;
    if (state.qte && inBattle()) paintQte(state.qte, 'qte-opt');
    scheduleExpiry();
    scheduleTelegraph();
  }

  /** Actualiza barras e icono sin repintar, para ver el golpe al instante. */
  function paintHit(data) {
    const next = pickState(data);
    const icon = root.querySelector('#f2BossIcon');
    if (icon && !reducedMotion) {
      icon.classList.remove('f2-shake', 'f2-lunge');
      void icon.offsetWidth; // reinicia la animación
      if (num(data?.damageToBoss) > 0) icon.classList.add('f2-shake');
      else if (num(data?.damageToPlayer) > 0) icon.classList.add('f2-lunge');
    }
    if (!next) return;
    const set = (cls, hp, maxHp) => {
      const fill = root.querySelector(`[data-hp-fill="${cls}"]`);
      const text = root.querySelector(`[data-hp-text="${cls}"]`);
      const max = Math.max(1, num(maxHp) || num(hp) || 1);
      const cur = Math.max(0, Math.min(max, num(hp)));
      if (fill) fill.style.width = `${Math.round((cur / max) * 100)}%`;
      if (text) text.innerHTML = `<img class="k-ic-img" src="./assets/r8/ui/iconos/piedra-vida.webp" alt=""> ${cur}/${max}`;
    };
    set('f2-hp-boss', next.boss?.hp, next.boss?.maxHp);
    set('f2-hp-player', next.player?.hp, next.player?.maxHp);
  }

  // ------------------------------------------------- ataque espontáneo y plazos
  function scheduleTelegraph() {
    if (telegraphTimer) clearTimeout(telegraphTimer);
    telegraphTimer = null;
    if (!alive() || busy || showingFeedback || !inBattle()
      || state.telegraph || state.qte || practice) return;
    const wait = 14000 + Math.random() * 10000; // 14-24 s, sin contador visible
    telegraphTimer = setTimeout(async () => {
      telegraphTimer = null;
      if (!alive() || busy || showingFeedback || !inBattle()
        || state.telegraph || state.qte || practice) return;
      const stateAtFire = state;
      try {
        const data = await api('/rpg-api/boss/telegraph', { method: 'POST', body: {} });
        // Si el jugador respondió mientras tanto, su respuesta manda: el
        // ataque se descarta y se reprograma tras el feedback.
        if (!alive() || busy || showingFeedback || state !== stateAtFire) return;
        const next = await ensureState(data);
        if (!alive() || busy || showingFeedback || state !== stateAtFire) return;
        telegraphFailures = 0;
        if (next) state = next;
        if (state?.telegraph) {
          paintBattle(null, 'lunge');
          softAlert();
        } else if (inBattle()) {
          paintBattle(); // el servidor decidió esperar: se reprograma solo
        }
      } catch (err) {
        if (!alive()) return;
        telegraphFailures += 1;
        if (telegraphFailures <= 1) {
          toast(err.message || 'El jefe amagó con atacar… sigue respondiendo.');
          scheduleTelegraph();
        }
      }
    }, wait);
  }

  /** Si el plazo del ataque/QTE vence, se pide el estado fresco al servidor. */
  function scheduleExpiry() {
    if (expiryTimer) clearTimeout(expiryTimer);
    expiryTimer = null;
    const expiresAt = state?.telegraph?.expiresAt ?? state?.qte?.expiresAt;
    if (!alive() || !inBattle() || !expiresAt) return;
    const when = typeof expiresAt === 'number' ? expiresAt : Date.parse(expiresAt);
    if (!Number.isFinite(when)) return;
    const wait = Math.min(90000, Math.max(1200, when - Date.now() + 800));
    const hpBefore = num(state.player?.hp);
    expiryTimer = setTimeout(async () => {
      expiryTimer = null;
      if (!alive() || busy || !inBattle()) return;
      try {
        const fresh = await api('/rpg-api/boss');
        if (!alive() || busy) return;
        if (Array.isArray(fresh?.bosses)) bosses = fresh.bosses;
        if (fresh?.state) {
          const hurt = num(fresh.state.player?.hp) < hpBefore;
          state = fresh.state;
          paintBattle();
          if (hurt && inBattle()) toast('💥 El jefe te alcanzó. ¡A responder, que se puede!');
        }
      } catch { /* el próximo toque refresca el estado */ }
    }, wait);
  }

  // --------------------------------------------------------------------- QTE
  function qteMeta(type) {
    return QTE_META[type] || ['🎬', '¡Momento decisivo!'];
  }

  function paintQte(qte, act, { practiceMode = false } = {}) {
    if (!alive() || !qte) return;
    root.querySelector('.f2-qte-overlay')?.remove();
    const [icon, title] = qteMeta(qte.type);
    const overlay = document.createElement('div');
    overlay.className = 'f2-qte-overlay';
    overlay.setAttribute('role', 'alertdialog');
    overlay.setAttribute('aria-label', title);
    overlay.innerHTML = `<div class="f2-qte-card">
      <div class="f2-qte-ic" aria-hidden="true">${icon}</div>
      <h2>${esc(title)}</h2>
      ${practiceMode ? '<p class="rpg-hint">Modo práctica: sin riesgo, solo para calentar.</p>' : ''}
      ${exerciseHtml(qte, act)}
    </div>`;
    root.appendChild(overlay);
    overlay.querySelector('.rpg-opt, .rpg-input')?.focus?.({ preventScroll: true });
  }

  /** Consecuencia breve del QTE dentro del overlay, y de vuelta al combate. */
  function paintQteResult(data, { practiceMode = false } = {}) {
    const overlay = root.querySelector('.f2-qte-overlay');
    if (!overlay) return;
    const effect = readable(data?.effect) || readable(data?.event);
    const card = overlay.querySelector('.f2-qte-card');
    card.classList.add(data?.correct ? 'f2-qte-ok' : 'f2-qte-bad');
    card.innerHTML = `
      <div class="f2-qte-ic" aria-hidden="true">${data?.correct ? '🌟' : '🌱'}</div>
      <h2>${data?.correct ? '¡Lo lograste!' : 'Casi…'}</h2>
      <p class="f2-qte-result">
        ${effect ? esc(effect) : (data?.correct ? 'Movimiento perfecto.' : 'La próxima sale, sigue así.')}
        ${num(data?.damageToBoss) > 0 ? `<br><span class="f2-dmg f2-dmg-boss">⚔️ Le quitaste ${num(data.damageToBoss)} de vida al jefe.</span>` : ''}
        ${num(data?.damageToPlayer) > 0 ? `<br><span class="f2-dmg f2-dmg-player">💥 El jefe te quitó ${num(data.damageToPlayer)} de vida.</span>` : ''}
      </p>
      ${data?.correct ? '' : reteachHtml(data?.reteach)}
      <button type="button" class="rpg-btn" data-act="${practiceMode ? 'practice-close' : 'qte-continue'}">
        ${practiceMode ? 'Cerrar' : 'Seguir luchando'}</button>`;
  }

  function closeQte() {
    root.querySelector('.f2-qte-overlay')?.remove();
  }

  // ---------------------------------------------------------------- respuestas
  function lockOptions(btn) {
    root.querySelectorAll('.rpg-opt, [data-free] + .rpg-btn').forEach((el) => { el.disabled = true; });
    return btn;
  }

  // Only handle a victory on a new server response, never on a reload.
  function recordVictory(data) {
    if (pickState(data)?.finished === 'victoria') {
      window.KeloArbolBus?.desbloquearSiguientes(2, 'KELO RPG', 'victoria contra jefe');
    }
  }

  async function afterAnswer(data) {
    const next = await ensureState(data);
    if (!alive()) return;
    if (next) state = next;
    const animate = num(data?.damageToBoss) > 0 ? 'shake'
      : num(data?.damageToPlayer) > 0 ? 'lunge' : '';
    paintBattle(data, animate);
    if (state?.finished) {
      clearTimers();
      try { await ctx.refreshProfile?.(); } catch { /* el oro se refresca al volver */ }
      return;
    }
    // Acierto limpio: avanza solo tras leer el daño. Con reteach, manda el jugador.
    if (data?.correct && !data?.reteach && inBattle() && !state.telegraph && !state.qte) {
      if (advanceTimer) clearTimeout(advanceTimer);
      advanceTimer = setTimeout(() => {
        advanceTimer = null;
        if (alive() && !busy && inBattle() && showingFeedback) paintBattle();
      }, reducedMotion ? 900 : 1900);
    }
  }

  async function answer(path, answer, btn) {
    if (busy || !inBattle()) return;
    busy = true;
    if (telegraphTimer) clearTimeout(telegraphTimer);
    if (expiryTimer) clearTimeout(expiryTimer);
    lockOptions(btn);
    try {
      const data = await api(path, { method: 'POST', body: { answer } });
      recordVictory(data);
      resolved(path.includes('/telegraph/') ? state?.telegraph?.exercise : state?.exercise, data, answer);
      if (!alive()) return;
      if (btn) btn.classList.add(data?.correct ? 'ok' : 'bad');
      paintHit(data);
      await sleep(reducedMotion ? 150 : 650); // que se vea el golpe
      if (!alive()) return;
      await afterAnswer(data);
    } catch (err) {
      if (!alive()) return;
      toast(err.message || 'No se pudo enviar tu respuesta. Inténtalo de nuevo.');
      paintBattle(); // estado intacto, opciones otra vez tocables
    } finally {
      busy = false;
      if (alive() && inBattle() && !showingFeedback) scheduleTelegraph();
    }
  }

  async function answerQte(answer, btn) {
    if (busy) return;
    busy = true;
    if (expiryTimer) clearTimeout(expiryTimer);
    lockOptions(btn);
    try {
      const data = await api('/rpg-api/boss/qte/answer', { method: 'POST', body: { answer } });
      recordVictory(data);
      resolved(state.qte, data, answer);
      if (!alive()) return;
      if (btn) btn.classList.add(data?.correct ? 'ok' : 'bad');
      await sleep(reducedMotion ? 150 : 550);
      if (!alive()) return;
      const next = await ensureState(data);
      if (!alive()) return;
      if (next) state = next;
      paintQteResult(data);
      if (data?.correct && !data?.reteach) {
        if (advanceTimer) clearTimeout(advanceTimer);
        advanceTimer = setTimeout(() => {
          advanceTimer = null;
          if (alive() && !busy) { closeQte(); paintBattle(); }
        }, reducedMotion ? 900 : 2100);
      }
    } catch (err) {
      if (!alive()) return;
      toast(err.message || 'No se pudo enviar tu respuesta. Inténtalo de nuevo.');
      closeQte();
      paintBattle();
    } finally {
      busy = false;
    }
  }

  async function answerPractice(answer, btn) {
    if (busy || !practice) return;
    busy = true;
    lockOptions(btn);
    try {
      const data = await api('/rpg-api/qte/answer', {
        method: 'POST', body: { id: practice.id, answer },
      });
      resolved(practice.qte, data, answer);
      if (!alive()) return;
      if (btn) btn.classList.add(data?.correct ? 'ok' : 'bad');
      await sleep(reducedMotion ? 150 : 550);
      if (!alive()) return;
      paintQteResult(data, { practiceMode: true });
      try { await ctx.refreshProfile?.(); } catch { /* sin efecto en el perfil */ }
    } catch (err) {
      if (!alive()) return;
      toast(err.message || 'No se pudo enviar tu respuesta. Inténtalo de nuevo.');
      practice = null;
      closeQte();
    } finally {
      busy = false;
    }
  }

  async function startBoss(unitId) {
    if (busy) return;
    busy = true;
    try {
      const data = await api('/rpg-api/boss/start', { method: 'POST', body: { unitId } });
      if (!alive()) return;
      state = await ensureState(data);
      if (!alive()) return;
      telegraphFailures = 0;
      if (state) paintBattle();
      else { toast('El jefe no apareció. Inténtalo de nuevo.'); paintList(); }
    } catch (err) {
      if (alive()) toast(err.message || 'No se pudo empezar la batalla.');
    } finally {
      busy = false;
      if (alive() && inBattle()) scheduleTelegraph();
    }
  }

  async function startPractice() {
    if (busy) return;
    busy = true;
    try {
      const data = await api('/rpg-api/qte', { method: 'POST', body: { context: 'practica' } });
      if (!alive()) return;
      const qte = (data?.qte && typeof data.qte === 'object') ? data.qte : data;
      practice = { id: qte?.id ?? data?.id, qte };
      if (!qte || (!qte.prompt && !qte.options)) throw new Error('El QTE de práctica no llegó. Inténtalo de nuevo.');
      paintQte(qte, 'practice-opt', { practiceMode: true });
    } catch (err) {
      practice = null;
      if (alive()) toast(err.message || 'No se pudo preparar el QTE de práctica.');
    } finally {
      busy = false;
    }
  }

  async function loadList({ forceList = false } = {}) {
    root.innerHTML = '<section class="rpg-card"><p class="rpg-loading">Despertando a los jefes…</p></section>';
    try {
      const data = await api('/rpg-api/boss');
      if (!alive()) return;
      bosses = Array.isArray(data?.bosses) ? data.bosses : [];
      state = data?.state || null;
      if (!forceList && state && (inBattle() || state.finished)) {
        paintBattle();
        return;
      }
      savedBattle = inBattle() ? state : null;
      state = null;
      paintList();
      const i = bosses.findIndex(b => b.unitId === chapter);
      if (i >= 0) {
        const card = root.querySelectorAll('.f2-boss-card')[i];
        root.querySelector('.k-boss-head')?.after(card);
      }
    } catch (err) {
      if (!alive()) return;
      root.innerHTML = `<section class="rpg-card">
        <h2>${icon('boss')} Jefes de capítulo</h2>
        <p class="rpg-hint">${esc(err.message || 'No se pudo cargar la lista de jefes.')}</p>
        <button type="button" class="rpg-btn" data-act="reload">Intentarlo de nuevo</button>
      </section>`;
      toast(err.message || 'No se pudo cargar la lista de jefes.');
    }
  }

  // -------------------------------------------------------------------- toques
  root.addEventListener('click', async (e) => {
    gestured = true;
    ensureAudio();
    const btn = e.target.closest('[data-act]');
    if (!btn || dead) return;
    const act = btn.dataset.act;
    const idx = Number(btn.dataset.idx);

    // Tocar una opción la pronuncia en inglés antes de responder.
    const speakOption = (exercise) => {
      const opt = exercise?.options?.[idx];
      if (opt !== undefined) speakEN(optionSpeak(opt));
      return opt === undefined ? undefined : optionValue(opt);
    };
    const freeValue = () => btn.closest('.f2-exercise')?.querySelector('[data-free]')?.value?.trim();

    try {
      if (act === 'speak') {
        speakEN(btn.dataset.text);
      } else if (act === 'resume') {
        await loadList();
      } else if (act === 'start') {
        const boss = bosses[idx];
        if (boss) await startBoss(boss.unitId);
      } else if (act === 'retry-boss') {
        if (state?.unitId !== undefined) await startBoss(state.unitId);
      } else if (act === 'next-boss') {
        const previous = state?.unitId;
        clearTimers(); practice = null; closeQte(); state = null;
        await loadList({ forceList: true });
        const index = bosses.findIndex(b => b.unitId === previous);
        const next = bosses[index + 1] || bosses.find(b => !b.won);
        if (next) await startBoss(next.unitId);
      } else if (act === 'back') {
        clearTimers();
        practice = null;
        closeQte();
        state = null;
        // Lista fresca (el jefe vencido ya sale marcado); salir = no seguir
        // la batalla ni quedarse en la pantalla de victoria/derrota.
        await loadList({ forceList: true });
      } else if (act === 'reload') {
        await loadList();
      } else if (act === 'continue') {
        if (advanceTimer) clearTimeout(advanceTimer);
        advanceTimer = null;
        paintBattle();
      } else if (act === 'opt') {
        const value = speakOption(state?.exercise);
        if (value !== undefined) await answer('/rpg-api/boss/answer', value, btn);
      } else if (act === 'opt-free') {
        const value = freeValue();
        if (value) { speakEN(value); await answer('/rpg-api/boss/answer', value, btn); }
        else toast('Escribe tu respuesta primero.');
      } else if (act === 'telegraph-opt') {
        const value = speakOption(state?.telegraph?.exercise);
        if (value !== undefined) await answer('/rpg-api/boss/telegraph/answer', value, btn);
      } else if (act === 'telegraph-opt-free') {
        const value = freeValue();
        if (value) { speakEN(value); await answer('/rpg-api/boss/telegraph/answer', value, btn); }
        else toast('Escribe tu respuesta primero.');
      } else if (act === 'qte-opt') {
        const value = speakOption(state?.qte);
        if (value !== undefined) await answerQte(value, btn);
      } else if (act === 'qte-opt-free') {
        const value = freeValue();
        if (value) { speakEN(value); await answerQte(value, btn); }
        else toast('Escribe tu respuesta primero.');
      } else if (act === 'qte-continue') {
        if (advanceTimer) clearTimeout(advanceTimer);
        advanceTimer = null;
        closeQte();
        paintBattle();
      } else if (act === 'practice') {
        await startPractice();
      } else if (act === 'practice-opt') {
        const value = speakOption(practice?.qte);
        if (value !== undefined) await answerPractice(value, btn);
      } else if (act === 'practice-opt-free') {
        const value = freeValue();
        if (value) { speakEN(value); await answerPractice(value, btn); }
        else toast('Escribe tu respuesta primero.');
      } else if (act === 'practice-close') {
        practice = null;
        closeQte();
        if (state?.finished) paintBattle();
        else if (!inBattle()) paintList();
        else scheduleTelegraph();
      }
    } catch (err) {
      if (alive()) toast(err.message || 'Algo salió mal. Inténtalo de nuevo.');
    }
  });

  await loadList({ forceList: training || Boolean(chapter) });
  if (training && alive() && bosses.length) await startPractice();
  return cleanup;
}
