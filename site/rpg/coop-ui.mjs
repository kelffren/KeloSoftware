import { seen, resolved } from './progreso.mjs';
// KELO RPG · Fase 3 · Equipo y mazmorras (cliente)
// ============================================================================
// Batallas 2v2/3v3 (normal en igualdad o Coliseo con atributos) y
// mazmorras cooperativas con jefes de fases y QTE de grupo. El servidor
// manda daño, curación, eventos y recompensas; aquí solo se elige acción
// y objetivo y se resuelve el ejercicio de inglés. Todo toque en una
// opción suena en inglés (regla de audio táctil del fundador).
// Contrato: screenEquipo(ctx) con ctx = { screen, api, esc, speakEN, toast }.
// ============================================================================

import { icon, placeSVG } from './icons.mjs?v=visual20';

const escFallback = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

const ACTION_META = {
  atacar: ['⚔️', 'Atacar'],
  curar: ['💚', 'Curar aliado'],
  proteger: ['🛡️', 'Proteger aliado'],
  defender: ['🧱', 'Defenderme'],
  revivir: ['🌟', 'Revivir aliado'],
};

export async function screenEquipo(ctx) {
  const { screen, api, toast } = ctx;
  const esc = typeof ctx.esc === 'function' ? ctx.esc : escFallback;
  const speakEN = typeof ctx.speakEN === 'function' ? ctx.speakEN : () => {};
  const root = document.createElement('div');
  root.className = 'f3-root';
  screen.innerHTML = '';
  screen.appendChild(root);
  const alive = () => root.isConnected && screen.contains(root);

  let catalog = null;
  let state = null;        // roomPublic
  let exercise = null;     // ejercicio en curso {action, exercise}
  let selectedAction = 'atacar';
  let busy = false;
  let pollTimer = null;

  const me = () => state?.members.find((m) => m.you);
  const myTeam = () => me()?.team;

  function hpBar(m) {
    const pct = Math.max(0, Math.min(100, Math.round((m.hp / m.maxHp) * 100)));
    return `<div class="f3-member${m.alive ? '' : ' dead'}${m.you ? ' you' : ''}${m.trapped ? ' trapped' : ''}">
      <div class="f3-mtop"><span>${m.roleIcon} <b>${esc(m.name)}</b>${m.bot ? ' 🤖' : ''}${m.you ? ' (tú)' : ''}</span>
      <span>${m.alive ? `❤️ ${m.hp}${m.shield ? ` 🛡️${m.shield}` : ''}` : '💀 caído'}${m.trapped ? ' ⛓️' : ''}</span></div>
      <div class="rpg-meter"><i style="width:${pct}%"></i></div>
      <small>${esc(m.roleName)}${m.advantage ? ` · ventaja Coliseo +${Math.round(m.advantage * 100)}%` : ''} · aciertos ${m.correct}/${m.attempts}</small>
    </div>`;
  }

  function targetOptions() {
    if (!state || state.state !== 'battle' || exercise) return '';
    const mine = me();
    if (!mine?.alive || mine.trapped) {
      return `<p class="rpg-hint">${mine?.trapped
        ? '⛓️ Estás atrapado: tus compañeros deben liberarte acertando ejercicios.'
        : '💀 Estás caído: un compañero Soporte o Curador puede revivirte.'}</p>`;
    }
    if (state.event) {
      const ev = state.event;
      return `<section class="rpg-card f3-event">
        <h2>🎬 ${ev.type === 'rescate' ? '¡Rescata a tu compañero!' : '¡Interrumpe el ataque devastador!'}</h2>
        <p class="rpg-hint">Progreso del grupo: <b>${ev.progress}/${ev.needed}</b> aciertos · intentos restantes: ${ev.attemptsLeft}</p>
        <button type="button" class="rpg-btn" data-f3="event">🎯 Resolver ejercicio en equipo</button>
      </section>`;
    }
    const enemies = state.members.filter((m) => m.team !== myTeam() && m.alive);
    const allies = state.members.filter((m) => m.team === myTeam());
    const actions = Object.keys(ACTION_META).filter((a) => {
      if (a === 'revivir') return ['soporte', 'curador'].includes(mine.role)
        && allies.some((m) => !m.alive);
      return true;
    });
    let targets = '';
    if (selectedAction === 'atacar' && state.kind === 'equipo') {
      targets = enemies.map((m) => `<button type="button" class="rpg-opt" data-f3="target" data-id="${m.id}">⚔️ Atacar a ${esc(m.name)} (❤️ ${m.hp})</button>`).join('');
    } else if (selectedAction === 'atacar') {
      targets = `<button type="button" class="rpg-opt" data-f3="target" data-id="boss">⚔️ Atacar al jefe (❤️ ${state.boss.hp})</button>`;
    } else if (['curar', 'proteger'].includes(selectedAction)) {
      targets = allies.filter((m) => m.alive).map((m) =>
        `<button type="button" class="rpg-opt" data-f3="target" data-id="${m.id}">${ACTION_META[selectedAction][0]} ${esc(m.name)} (❤️ ${m.hp})</button>`).join('');
    } else if (selectedAction === 'revivir') {
      targets = allies.filter((m) => !m.alive).map((m) =>
        `<button type="button" class="rpg-opt" data-f3="target" data-id="${m.id}">🌟 Revivir a ${esc(m.name)}</button>`).join('');
    } else {
      targets = `<button type="button" class="rpg-opt" data-f3="target" data-id="${mine.id}">🧱 Escudo para mí</button>`;
    }
    return `<section class="rpg-card">
      <h2>Tu acción</h2>
      <p class="rpg-hint">Elige acción y objetivo; después resuelve el ejercicio en inglés. Sin acierto no hay efecto: tu inglés es el arma.</p>
      <div class="f3-actions">${actions.map((a) =>
        `<button type="button" class="f3-action${a === selectedAction ? ' on' : ''}" data-f3="action" data-id="${a}">${ACTION_META[a][0]} ${ACTION_META[a][1]}</button>`).join('')}
      </div>
      ${targets}
    </section>`;
  }

  function exerciseHtml() {
    if (!exercise) return '';
    const ex = exercise.exercise;
    const opts = ex.options
      ? ex.options.map((o) => `<button type="button" class="rpg-opt" data-f3="answer" data-value="${esc(o)}">${esc(o)}</button>`).join('')
      : `<input class="rpg-input" id="f3free" placeholder="Escribe la palabra en inglés" autocomplete="off">
         <button type="button" class="rpg-btn" data-f3="answer-free">Comprobar</button>`;
    return `<section class="rpg-card f3-exercise">
      <p class="rpg-prompt">${esc(ex.prompt)}</p>
      <button type="button" class="rpg-btn secondary" data-f3="speak" data-text="${esc(ex.speak)}"><img class="k-ic-img" src="./assets/r7/ui/iconos/palabra-aa.webp" alt=""> Escuchar en inglés</button>
      ${opts}<div id="f3feedback"></div>
    </section>`;
  }

  function paint() {
    if (!alive()) return;
    if (!state) return paintHome();
    const s = state;
    const title = s.kind === 'mazmorra'
      ? `${s.dungeon.icon} ${esc(s.dungeon.name)}`
      : `⚔️ Batalla ${s.format}v${s.format} · ${s.variant === 'coliseo' ? 'Coliseo' : 'Igualdad'}`;
    const teamBlock = (team, label) => {
      const ms = s.members.filter((m) => m.team === team);
      return ms.length ? `<h3>${label}</h3>${ms.map(hpBar).join('')}` : '';
    };
    const boss = s.boss ? `<section class="rpg-card f3-boss">
      <h2>${s.boss.icon} ${esc(s.boss.name)} · fase ${s.boss.phase}/3</h2>
      <div class="rpg-meter"><i style="width:${Math.max(0, Math.round((s.boss.hp / s.boss.maxHp) * 100))}%"></i></div>
      <p class="rpg-hint">❤️ ${s.boss.hp} / ${s.boss.maxHp} · ${esc(s.boss.desc)}</p>
    </section>` : '';
    const lobby = s.state === 'lobby' ? `<section class="rpg-card">
      <h2>Sala ${esc(s.code)}</h2>
      <p class="rpg-hint">Comparte este código con tus amigos para que se unan desde su pestaña Equipo, o rellena con bots y juega ya.</p>
      <button type="button" class="rpg-btn secondary" data-f3="bots">🤖 Rellenar con bots</button>
      <button type="button" class="rpg-btn" data-f3="start">▶️ Empezar</button>
    </section>` : '';
    const finished = s.state === 'finished' ? `<section class="rpg-card">
      <h2>${s.winner === 'boss' ? '👹 El jefe ganó esta vez'
        : s.winner === 'party' ? '🏆 ¡Mazmorra conquistada!'
          : `🏆 ¡Equipo ${esc(s.winner)} gana!`}</h2>
      ${s.rewards ? `<p class="rpg-prompt">Recompensa: 🪙 ${s.rewards.gold}
        ${s.rewards.stone ? `<br>${s.rewards.stone.icon} ${esc(s.rewards.stone.name)} (${esc(s.rewards.stone.quality)})` : ''}
        ${s.rewards.item ? `<br>✨ Equipamiento exclusivo: <b>${esc(s.rewards.item.name)}</b> (${esc(s.rewards.item.qualityName)})` : ''}</p>` : ''}
      <button type="button" class="rpg-btn" data-f3="home">Volver a Equipo</button>
    </section>` : '';
    root.innerHTML = `
      <section class="rpg-card"><h2>${title}</h2>
        <p class="rpg-hint">Código de sala: <b>${esc(s.code)}</b> · ${s.state === 'lobby' ? 'esperando grupo' : s.state === 'battle' ? 'en batalla' : 'terminada'}</p>
        ${s.kind === 'mazmorra' ? teamBlock('party', 'Tu grupo') : teamBlock('A', 'Equipo A') + teamBlock('B', 'Equipo B')}
      </section>
      ${boss}${lobby}${finished}${targetOptions()}${exerciseHtml()}
      <section class="rpg-card"><h3>Crónica</h3>
        ${[...s.log].reverse().slice(0, 8).map((l) => `<p class="rpg-hint f3-log">${esc(l)}</p>`).join('')}
      </section>`;
  }

  function paintHome() {
    const dungeons = catalog?.dungeons || [];
    const PLACE = { subway: 'subway', bodega: 'bodega', torre: 'torre' };
    root.innerHTML = `
      <section class="rpg-card">
        <h2>${icon('team')} Equipo y mazmorras</h2>
        <p class="rpg-hint">Cada acierto en inglés es un golpe, una curación o un escudo.</p>
        <details class="k-how"><summary>¿Cómo funciona el equipo?</summary><p class="rpg-hint">Pelea con amigos o bots. Tu especialización (tanque, curador, atacante, protector o soporte) sale de tu equipamiento.</p></details>
        <h3>Batalla en equipo</h3>
        <div class="f3-actions">
          <button type="button" class="f3-action" data-f3="create-team" data-format="2" data-variant="normal">${icon('swords')} 2v2 · Igualdad</button>
          <button type="button" class="f3-action" data-f3="create-team" data-format="3" data-variant="normal">${icon('swords')} 3v3 · Igualdad</button>
          <button type="button" class="f3-action" data-f3="create-team" data-format="2" data-variant="coliseo">${icon('arena')} 2v2 · Coliseo</button>
          <button type="button" class="f3-action" data-f3="create-team" data-format="3" data-variant="coliseo">${icon('arena')} 3v3 · Coliseo</button>
        </div>
      </section>
      <section class="rpg-card">
        <h2>${icon('castle')} Mazmorras cooperativas</h2>
        ${dungeons.map((d) => `<button type="button" class="k-dungeon" data-f3="create-dungeon" data-id="${d.id}"
            aria-label="Entrar a ${esc(d.name)} con tu grupo">
          ${placeSVG(PLACE[d.id] || 'subway')}
          <span class="k-dungeon-body" style="display:block"><b>${esc(d.name)}</b>
            <small>${esc(d.desc)}</small>
            <span class="k-dungeon-meta">
              <span class="k-pill danger"><img class="k-ic-img" src="./assets/r8/ui/iconos/piedra-vida.webp" alt=""> Jefe ${d.bossHp} de vida</span>
              <span class="k-pill gold"><img class="k-ic-img" src="./assets/r7/ui/iconos/recurso-oro.webp" alt=""> Gana ${d.rewards.gold[0]}–${d.rewards.gold[1]}</span>
              <span class="k-pill">${icon('sword')} Equipo exclusivo</span>
              <span class="k-pill go">Entrar ${icon('play')}</span>
            </span></span>
        </button>`).join('')}
        <h3>Unirse con código</h3>
        <input class="rpg-input" id="f3code" maxlength="6" placeholder="Código: ABC234" autocomplete="off" style="text-transform:uppercase">
        <button type="button" class="rpg-btn secondary" data-f3="join">Unirme a la sala</button>
      </section>`;
  }

  async function refresh() {
    if (!state || exercise || busy || !alive()) return;
    try {
      const data = await api(`/rpg-api/coop/state?code=${encodeURIComponent(state.code)}`);
      state = data.state;
      paint();
    } catch { /* polling silencioso: el próximo intento lo arregla */ }
  }

  root.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-f3]');
    if (!btn || busy) return;
    const kind = btn.dataset.f3;
    try {
      if (kind === 'action') { selectedAction = btn.dataset.id; paint(); return; }
      if (kind === 'speak') { speakEN(btn.dataset.text); return; }
      busy = true;
      if (kind === 'create-team') {
        const data = await api('/rpg-api/coop/create', {
          method: 'POST',
          body: { kind: 'equipo', format: Number(btn.dataset.format), variant: btn.dataset.variant },
        });
        state = data.state;
      } else if (kind === 'create-dungeon') {
        const data = await api('/rpg-api/coop/create', {
          method: 'POST', body: { kind: 'mazmorra', dungeonId: btn.dataset.id, variant: 'coliseo' },
        });
        state = data.state;
      } else if (kind === 'join') {
        const code = document.getElementById('f3code').value.trim().toUpperCase();
        const data = await api('/rpg-api/coop/join', { method: 'POST', body: { code } });
        state = data.state;
      } else if (kind === 'bots') {
        state = (await api('/rpg-api/coop/bots', { method: 'POST', body: { code: state.code } })).state;
      } else if (kind === 'start') {
        state = (await api('/rpg-api/coop/start', { method: 'POST', body: { code: state.code } })).state;
        toast('¡A pelear con inglés!');
      } else if (kind === 'target' || kind === 'event') {
        const data = await api('/rpg-api/coop/action', {
          method: 'POST',
          body: {
            code: state.code,
            action: kind === 'event' ? 'evento' : selectedAction,
            targetId: btn.dataset.id,
          },
        });
        exercise = data.chosen;
        seen(exercise.exercise);
        state = data.state;
      } else if (kind === 'answer' || kind === 'answer-free') {
        const value = kind === 'answer' ? btn.dataset.value
          : document.getElementById('f3free').value;
        speakEN(exercise.exercise.speak); // todo toque suena en inglés
        const data = await api('/rpg-api/coop/answer', {
          method: 'POST', body: { code: state.code, answer: value },
        });
        const r = data.result;
        resolved(exercise.exercise, r);
        toast(r.correct ? '✅ ¡Acierto! Efecto aplicado.' : `💪 Casi: era «${r.answer}». ${r.reteach ? `${r.reteach.word} = ${r.reteach.meaning}.` : ''}`);
        exercise = null;
        state = data.state;
        if (state.state === 'finished') await ctx.refreshProfile?.();
      } else if (kind === 'home') {
        state = null; exercise = null;
      }
      paint();
    } catch (err) {
      toast(err.message);
    } finally {
      busy = false;
    }
  });

  try {
    catalog = (await api('/rpg-api/coop')).catalog;
  } catch { catalog = null; }
  paint();
  pollTimer = setInterval(() => { if (alive()) refresh(); else clearInterval(pollTimer); }, 3500);
}
