// Mecánicas de retención reales para «Inglés para Ganar Más» (sin datos ni alumnos inventados).
// Fuentes:
// - Duolingo Blog (Streak & Streak Freeze): https://blog.duolingo.com/how-duolingo-streak-builds-habit/
// - Duolingo Blog (Improving the streak): https://blog.duolingo.com/improving-the-streak/
// - Deconstructor of Fun (Duolingo Streaks / XP Boosts): https://duolingo.deconstructoroffun.com/mechanics/streaks
// - Speak Help Center (Streak states & 48h save): https://help.speak.com/en/articles/11645358-streak-101-how-streaks-work-how-to-keep-them
// - OpenAI x Praktika (real-work utility +24% D1 retention): https://openai.com/index/praktika/

export const RETENTION_KEY = 'kelo-ganar-mas-retencion-v1';
export const DAILY_META_KEY = 'kelo-ganar-mas-meta-v1';
export const MAX_SHIELDS = 2;
export const XP_BOOST_MS = 15 * 60 * 1000;

export function localDayKey(now = Date.now()) {
  const d = new Date(now);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function shiftDayKey(now, deltaDays) {
  const d = new Date(now);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + deltaDays);
  return localDayKey(d.getTime());
}

export function readRetention(storage) {
  const empty = { shields: 1, shieldedDays: [], bestStreak: 0, xpBoostUntil: 0, openedChests: {}, lastShieldAwardStreak: 0 };
  try {
    const v = JSON.parse(storage.getItem(RETENTION_KEY) || 'null');
    if (!v || typeof v !== 'object') return empty;
    return {
      shields: Number.isInteger(v.shields) ? Math.max(0, Math.min(MAX_SHIELDS, v.shields)) : 1,
      shieldedDays: Array.isArray(v.shieldedDays) ? v.shieldedDays.filter(s => /^\d{4}-\d{2}-\d{2}$/.test(s)).slice(-120) : [],
      bestStreak: Number.isFinite(v.bestStreak) ? Math.max(0, Math.floor(v.bestStreak)) : 0,
      xpBoostUntil: Number.isFinite(v.xpBoostUntil) ? v.xpBoostUntil : 0,
      openedChests: v.openedChests && typeof v.openedChests === 'object' ? v.openedChests : {},
      lastShieldAwardStreak: Number.isFinite(v.lastShieldAwardStreak) ? v.lastShieldAwardStreak : 0,
    };
  } catch {
    return empty;
  }
}

export function writeRetention(storage, state) {
  try {
    storage.setItem(RETENTION_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function msUntilMidnight(now = Date.now()) {
  const d = new Date(now);
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, next.getTime() - d.getTime());
}

export function formatCountdown(ms) {
  const totalMin = Math.max(1, Math.ceil(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h >= 1) return h + 'h ' + String(m).padStart(2, '0') + 'm';
  return m + ' min';
}

export function activeXpBoost(storage, now = Date.now()) {
  const st = readRetention(storage);
  const remainingMs = Math.max(0, (st.xpBoostUntil || 0) - now);
  if (remainingMs <= 0) return { active: false, remainingMs: 0, multiplier: 1, label: '' };
  const totalSec = Math.ceil(remainingMs / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return {
    active: true,
    remainingMs,
    multiplier: 2,
    label: min + ':' + String(sec).padStart(2, '0'),
  };
}

/**
 * Calcula el estado real de la racha con soporte de Escudo de racha (Streak Freeze).
 * Si el alumno faltó ayer pero practicó anteayer y tiene un escudo, se aplica automáticamente
 * para que un turno doble o un día difícil no destruya su hábito.
 */
export function computeStreakStatus(storage, activityDays = [], now = Date.now()) {
  const st = readRetention(storage);
  const actSet = new Set(Array.isArray(activityDays) ? activityDays : []);
  const shieldSet = new Set(st.shieldedDays);
  const todayKey = localDayKey(now);
  const yesterdayKey = shiftDayKey(now, -1);
  const twoDaysAgoKey = shiftDayKey(now, -2);

  let changed = false;
  let shieldedYesterday = false;

  // Auto-escudo: ayer faltó, anteayer sí practicó (o estuvo protegido), no practicó hoy aún, tiene escudo disponible
  if (!actSet.has(yesterdayKey) && !shieldSet.has(yesterdayKey) && (actSet.has(twoDaysAgoKey) || shieldSet.has(twoDaysAgoKey)) && st.shields > 0) {
    st.shields = Math.max(0, st.shields - 1);
    shieldSet.add(yesterdayKey);
    st.shieldedDays = [...shieldSet].sort().slice(-120);
    shieldedYesterday = true;
    changed = true;
  }

  const practicedToday = actSet.has(todayKey);
  const covered = k => actSet.has(k) || shieldSet.has(k);

  // Contar días consecutivos reales (incluyendo días protegidos por escudo)
  let streak = 0;
  let offset = practicedToday ? 0 : -1;
  while (covered(shiftDayKey(now, offset)) && streak < 400) {
    streak++;
    offset--;
  }

  // Premio automático: +1 escudo cada 3 días seguidos (máx. MAX_SHIELDS)
  if (practicedToday && streak >= 3 && Math.floor(streak / 3) > Math.floor((st.lastShieldAwardStreak || 0) / 3)) {
    if (st.shields < MAX_SHIELDS) st.shields++;
    st.lastShieldAwardStreak = streak;
    changed = true;
  }

  if (streak > st.bestStreak) {
    st.bestStreak = streak;
    changed = true;
  }

  if (changed) writeRetention(storage, st);

  // Determinar estado explícito (estilo Speak / Duolingo)
  let state = 'new';
  if (practicedToday) {
    state = 'safe';
  } else if (shieldedYesterday || (shieldSet.has(yesterdayKey) && streak > 0)) {
    state = 'shielded';
  } else if (streak > 0) {
    state = 'at_risk';
  } else if (actSet.has(twoDaysAgoKey)) {
    state = 'save_48h';
  }

  // Tira de los últimos 7 días (de hace 6 días hasta hoy)
  const dayLetters = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
  const week = [];
  for (let i = -6; i <= 0; i++) {
    const d = new Date(now);
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + i);
    const key = localDayKey(d.getTime());
    week.push({
      key,
      label: dayLetters[d.getDay()],
      isToday: i === 0,
      done: actSet.has(key),
      shielded: !actSet.has(key) && shieldSet.has(key),
    });
  }

  return {
    state,
    streak,
    bestStreak: st.bestStreak,
    shields: st.shields,
    practicedToday,
    shieldedYesterday,
    msLeft: msUntilMidnight(now),
    week,
  };
}

/** Comparativa 100% honesta contra tu propia semana anterior (cero alumnos ni ligas falsas). */
export function weekComparison(activityDays = [], now = Date.now()) {
  const actSet = new Set(Array.isArray(activityDays) ? activityDays : []);
  let thisWeek = 0;
  let prevWeek = 0;
  for (let i = 0; i < 7; i++) {
    if (actSet.has(shiftDayKey(now, -i))) thisWeek++;
    if (actSet.has(shiftDayKey(now, -(i + 7)))) prevWeek++;
  }
  const diff = thisWeek - prevWeek;
  return { thisWeek, prevWeek, diff };
}

export function readDailyMeta(storage, now = Date.now()) {
  const todayStr = new Date(now).toDateString();
  const fallback = { date: todayStr, goal: 1, done: 0 };
  try {
    const v = JSON.parse(storage.getItem(DAILY_META_KEY) || 'null');
    if (!v || typeof v !== 'object') return fallback;
    const goal = [1, 2, 3].includes(v.goal) ? v.goal : 1;
    if (v.date === todayStr) return { date: todayStr, goal, done: Math.max(0, Number(v.done) || 0) };
    return { date: todayStr, goal, done: 0 };
  } catch {
    return fallback;
  }
}

export function setDailyGoal(storage, goal, now = Date.now()) {
  const meta = readDailyMeta(storage, now);
  meta.goal = [1, 2, 3].includes(goal) ? goal : 1;
  try { storage.setItem(DAILY_META_KEY, JSON.stringify(meta)); } catch {}
  return meta;
}

/**
 * Cofre de recompensa variable al terminar una lección (1 por día+lección, sin duplicar).
 * Otorga recompensa real y útil: 2× XP por 15 min (dispara «una lección más») + bonus XP o +1 escudo.
 */
export function openDailyChest(storage, dayN, now = Date.now()) {
  const st = readRetention(storage);
  const chestId = localDayKey(now) + ':d' + dayN;
  if (st.openedChests[chestId]) {
    return { alreadyOpened: true, reward: st.openedChests[chestId], state: st };
  }

  let reward;
  if (st.shields < MAX_SHIELDS && dayN % 2 === 0) {
    st.shields = Math.min(MAX_SHIELDS, st.shields + 1);
    st.xpBoostUntil = now + XP_BOOST_MS;
    reward = {
      kind: 'shield_and_boost',
      title: '+1 Escudo de racha y 2× XP',
      detail: 'Ahora tienes ' + st.shields + (st.shields === 1 ? ' escudo' : ' escudos') + ' y doble XP durante 15 min si haces una lección más.',
      bonusXp: 10,
      boostMinutes: 15,
    };
  } else if (dayN % 3 === 1) {
    st.xpBoostUntil = now + XP_BOOST_MS;
    reward = {
      kind: 'boost_2x',
      title: '⚡ Doble XP por 15 minutos',
      detail: 'Tu siguiente lección vale el doble de XP si la empiezas ahora.',
      bonusXp: 15,
      boostMinutes: 15,
    };
  } else {
    st.xpBoostUntil = now + XP_BOOST_MS;
    reward = {
      kind: 'bonus_xp',
      title: '+25 XP extra y ⚡ 2× XP',
      detail: 'Sumados a tu cuenta + doble XP por 15 min para seguir en racha.',
      bonusXp: 25,
      boostMinutes: 15,
    };
  }

  st.openedChests[chestId] = reward;
  // Mantener liviano: guardar solo últimos 30 cofres
  const keys = Object.keys(st.openedChests);
  if (keys.length > 30) {
    for (const k of keys.slice(0, keys.length - 30)) delete st.openedChests[k];
  }
  writeRetention(storage, st);
  return { alreadyOpened: false, reward, state: st };
}

/**
 * Tira abierta de retención en la portada del curso (sin tarjetas, relieve 3D solo en botones).
 */
export function renderHomeRetentionStrip(storage, activityDays, { cur = 1, onStartToday } = {}) {
  const sec = document.createElement('section');
  sec.className = 'gmr-strip';
  sec.setAttribute('aria-label', 'Tu racha y meta de hoy');

  const status = computeStreakStatus(storage, activityDays);
  const comp = weekComparison(activityDays);
  const boost = activeXpBoost(storage);

  // Fila superior: estado de racha + escudo + 2x XP si está activo
  const head = document.createElement('div');
  head.className = 'gmr-head';

  const statusText = document.createElement('div');
  statusText.className = 'gmr-status gmr-status--' + status.state;
  const title = document.createElement('strong');
  const sub = document.createElement('span');

  if (status.state === 'safe') {
    title.textContent = '🔥 ' + status.streak + (status.streak === 1 ? ' día seguido' : ' días seguidos') + ' · Hoy a salvo';
    sub.textContent = status.bestStreak > status.streak ? 'Tu récord: ' + status.bestStreak + ' días' : '¡Vas en tu mejor racha!';
  } else if (status.state === 'shielded') {
    title.textContent = '🛡️ Tu escudo salvó tu racha (' + status.streak + ' días)';
    sub.textContent = 'Haz 1 lección hoy antes de medianoche (' + formatCountdown(status.msLeft) + ')';
  } else if (status.state === 'at_risk') {
    title.textContent = '🔥 Racha de ' + status.streak + (status.streak === 1 ? ' día' : ' días') + ' en riesgo';
    sub.textContent = 'Quedan ' + formatCountdown(status.msLeft) + ' para no perderla hoy';
  } else if (status.state === 'save_48h') {
    title.textContent = '🔥 Rescata tu hábito hoy';
    sub.textContent = 'Faltaste ayer · vuelve hoy y retoma tu ritmo';
  } else {
    title.textContent = '🔥 Enciende tu racha hoy';
    sub.textContent = 'Completa el Día ' + Math.min(cur, 30) + ' (5 min) · 1 escudo gratis listo';
  }
  statusText.append(title, sub);

  const badges = document.createElement('div');
  badges.className = 'gmr-badges';
  const shieldPill = document.createElement('span');
  shieldPill.className = 'gmr-pill gmr-pill--shield';
  shieldPill.title = 'El escudo protege automáticamente tu racha si faltas un día';
  shieldPill.textContent = '🛡️ ' + status.shields;
  badges.append(shieldPill);

  if (boost.active) {
    const boostPill = document.createElement('span');
    boostPill.className = 'gmr-pill gmr-pill--boost';
    boostPill.textContent = '⚡ 2× XP · ' + boost.label;
    badges.append(boostPill);
  }
  head.append(statusText, badges);
  sec.append(head);

  // Tira de 7 días reales
  const weekRow = document.createElement('div');
  weekRow.className = 'gmr-week';
  weekRow.setAttribute('role', 'list');
  weekRow.setAttribute('aria-label', 'Últimos 7 días de práctica');
  for (const d of status.week) {
    const cell = document.createElement('div');
    cell.className = 'gmr-day' + (d.done ? ' is-done' : '') + (d.shielded ? ' is-shield' : '') + (d.isToday ? ' is-today' : '');
    cell.setAttribute('role', 'listitem');
    cell.setAttribute('aria-label', (d.isToday ? 'Hoy' : d.key) + (d.done ? ': practicado' : d.shielded ? ': protegido con escudo' : ': pendiente'));
    const dot = document.createElement('span');
    dot.className = 'gmr-dot';
    dot.textContent = d.done ? '✓' : d.shielded ? '🛡' : (d.isToday ? '•' : '');
    const lbl = document.createElement('span');
    lbl.className = 'gmr-lbl';
    lbl.textContent = d.label;
    cell.append(dot, lbl);
    weekRow.append(cell);
  }
  sec.append(weekRow);

  // Meta diaria editable + comparativa honesta contra tu semana anterior
  const foot = document.createElement('div');
  foot.className = 'gmr-foot';

  const metaWrap = document.createElement('div');
  metaWrap.className = 'gmr-meta';
  const metaLbl = document.createElement('span');
  metaLbl.className = 'gmr-meta-lbl';
  const metaPicks = document.createElement('div');
  metaPicks.className = 'gmr-picks';

  const paintMeta = () => {
    const m = readDailyMeta(storage);
    metaLbl.textContent = 'Meta hoy: ' + m.done + '/' + m.goal;
    metaPicks.replaceChildren();
    for (const g of [1, 2, 3]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gmr-pick' + (m.goal === g ? ' is-on' : '');
      b.textContent = g === 1 ? '1' : String(g);
      b.setAttribute('aria-label', 'Meta diaria de ' + g + (g === 1 ? ' lección' : ' lecciones'));
      b.setAttribute('aria-pressed', String(m.goal === g));
      b.onclick = () => { setDailyGoal(storage, g); paintMeta(); };
      metaPicks.append(b);
    }
  };
  paintMeta();
  metaWrap.append(metaLbl, metaPicks);

  const compEl = document.createElement('span');
  compEl.className = 'gmr-comp';
  if (comp.thisWeek === 0 && comp.prevWeek === 0) {
    compEl.textContent = 'Tu semana: 0/7 días';
  } else if (comp.diff > 0) {
    compEl.textContent = 'Esta semana: ' + comp.thisWeek + '/7 (+' + comp.diff + ' vs. pasada)';
  } else if (comp.diff === 0) {
    compEl.textContent = 'Esta semana: ' + comp.thisWeek + '/7 (igual que la pasada)';
  } else {
    compEl.textContent = 'Esta semana: ' + comp.thisWeek + '/7 (pasada: ' + comp.prevWeek + ')';
  }

  foot.append(metaWrap, compEl);
  sec.append(foot);

  // Botón de rescate inmediato si la racha está en riesgo o protegida
  if ((status.state === 'at_risk' || status.state === 'shielded') && typeof onStartToday === 'function') {
    const rescue = document.createElement('button');
    rescue.type = 'button';
    rescue.className = 'gmr-rescue-btn';
    rescue.textContent = status.state === 'shielded' ? 'Asegurar mi racha ahora (5 min)' : 'Salvar mi racha ahora · Día ' + Math.min(cur, 30);
    rescue.onclick = onStartToday;
    sec.append(rescue);
  }

  return sec;
}

/**
 * Bloque de cierre de alto impacto al terminar una lección:
 * 1) Cofre de recompensa variable (2× XP por 15 min / escudo / bonus XP)
 * 2) Frase lista para usar hoy en tu trabajo (con audio en 1 toque)
 * 3) CTA directo «Una lección más» arriba, sin tener que bajar un muro de texto.
 */
export function renderClosingRetention({
  storage,
  dayN,
  nextDayTitle,
  oficioShort,
  keyPhraseEn,
  keyPhraseEs,
  onSpeak,
  onNextDay,
  onAwardXp,
  onOpenChest,
}) {
  const wrap = document.createElement('section');
  wrap.className = 'gmr-close';
  wrap.setAttribute('aria-label', 'Recompensa y siguiente paso');

  const st = readRetention(storage);
  const chestId = localDayKey() + ':d' + dayN;
  const already = st.openedChests[chestId];

  const chestArea = document.createElement('div');
  chestArea.className = 'gmr-chest-area';

  const nextBtn = nextDayTitle && typeof onNextDay === 'function' ? document.createElement('button') : null;
  if (nextBtn) {
    nextBtn.type = 'button';
    nextBtn.className = 'gmr-next-btn';
    nextBtn.textContent = 'Una lección más · Día ' + (dayN + 1) + ': ' + nextDayTitle;
    nextBtn.onclick = onNextDay;
  }

  const paintOpened = (reward) => {
    chestArea.replaceChildren();
    const res = document.createElement('div');
    res.className = 'gmr-chest-opened';
    const t = document.createElement('strong');
    t.textContent = '🎁 ' + reward.title;
    const d = document.createElement('p');
    d.textContent = reward.detail;
    res.append(t, d);
    chestArea.append(res);
    if (nextBtn && reward.boostMinutes) {
      nextBtn.textContent = '⚡ Aprovechar 2× XP · Día ' + (dayN + 1) + ': ' + nextDayTitle;
      nextBtn.classList.add('has-boost');
    }
  };

  if (already) {
    paintOpened(already);
  } else {
    const chestBtn = document.createElement('button');
    chestBtn.type = 'button';
    chestBtn.className = 'gmr-chest-btn';
    chestBtn.innerHTML = '<span class="gmr-chest-ico" aria-hidden="true">🎁</span><span class="gmr-chest-copy"><strong>Abrir cofre del día</strong><span>Recompensa sorpresa por terminar el Día ' + dayN + '</span></span>';
    chestBtn.onclick = () => {
      const { alreadyOpened, reward } = openDailyChest(storage, dayN);
      if (!alreadyOpened && typeof onOpenChest === 'function') onOpenChest(reward);
      if (!alreadyOpened && reward.bonusXp && typeof onAwardXp === 'function') {
        onAwardXp(reward.bonusXp);
      }
      paintOpened(reward);
    };
    chestArea.append(chestBtn);
  }
  wrap.append(chestArea);

  // Bloque «Úsalo hoy en tu trabajo» (utilidad inmediata estilo Praktika / Babbel)
  if (keyPhraseEn) {
    const useBox = document.createElement('div');
    useBox.className = 'gmr-use';
    const k = document.createElement('span');
    k.className = 'gmr-use-kicker';
    k.textContent = oficioShort ? 'Úsalo hoy en ' + oficioShort : 'Úsalo hoy en tu trabajo';
    const row = document.createElement('div');
    row.className = 'gmr-use-row';
    const txt = document.createElement('div');
    const enEl = document.createElement('strong');
    enEl.lang = 'en';
    enEl.textContent = keyPhraseEn;
    const esEl = document.createElement('span');
    esEl.textContent = keyPhraseEs || '';
    txt.append(enEl, esEl);
    const hear = document.createElement('button');
    hear.type = 'button';
    hear.className = 'gmr-hear-btn';
    hear.setAttribute('aria-label', 'Escuchar tu frase de hoy');
    hear.textContent = '🔊';
    if (typeof onSpeak === 'function') hear.onclick = () => onSpeak(keyPhraseEn);
    row.append(txt, hear);
    useBox.append(k, row);
    wrap.append(useBox);
  }

  if (nextBtn) wrap.append(nextBtn);
  return wrap;
}
