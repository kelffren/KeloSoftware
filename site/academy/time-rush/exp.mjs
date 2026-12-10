// KELO Time Rush · PvP — lógica pura de la EXPERIENCIA (fuera de la batalla).
// ============================================================================
// GUÍA RÁPIDA
// ----------------------------------------------------------------------------
// Todo lo que vive ALREDEDOR del duelo: historial local de partidas, series
// contra cada rival, hitos, resiliencia de red (backoff y ritmo del poll),
// validación amable del apodo, textos para compartir y el feed de eventos.
//
// Es lógica PURA y testeable (tests/pvp-exp.test.mjs): ninguna función toca
// el DOM; el almacenamiento se recibe como parámetro con la forma mínima de
// localStorage ({ getItem, setItem }), así en Node se prueba con un doble.
//
// REGLAS QUE ESTE MÓDULO NO ROMPE NUNCA:
//   · Todo es local (este teléfono). Sin cuentas nuevas, sin servidor nuevo.
//   · Nada de premios falsos: los hitos celebran hechos reales del historial.
//   · La lectura activa al acierto vive en pvp.mjs y aquí ni se menciona.
// ============================================================================

export const HISTORY_KEY = 'kelo-pvp-history';
export const SERIES_KEY = 'kelo-pvp-series';
export const MILESTONE_SEEN_KEY = 'kelo-pvp-milestones-seen';
export const MAX_HISTORY = 20;   // últimas 20 partidas guardadas
export const MAX_ERRORS = 5;     // registro local de errores recientes
export const MAX_FEED = 4;       // eventos visibles del feed de la partida

/** Resultado de una partida desde tus ojos. */
export const outcomeOf = (winner, role) => (winner === 'draw' ? 'draw' : winner === role ? 'win' : 'lose');

/** Lee JSON de un storage sin explotar jamás: dato corrupto = valor por defecto. */
export function loadJSON(storage, key, fallback) {
  try {
    const raw = storage?.getItem?.(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch { return fallback; }
}

/** Guarda JSON; devuelve false si el storage falló (cuota, modo privado…). */
export function saveJSON(storage, key, value) {
  try { storage?.setItem?.(key, JSON.stringify(value)); return true; }
  catch { return false; }
}

// --- Historial y series ------------------------------------------------------

/** Historial local de partidas (la más reciente primero). */
export function loadHistory(storage) {
  const h = loadJSON(storage, HISTORY_KEY, []);
  return Array.isArray(h) ? h : [];
}

/** Mapa de series por nombre de rival: { [nombre]: { w, l, d, lastAt } }. */
export function loadSeries(storage) {
  const s = loadJSON(storage, SERIES_KEY, {});
  return s && typeof s === 'object' && !Array.isArray(s) ? s : {};
}

/** Serie contra un rival concreto (ceros si nunca jugaste contra él). */
export function seriesFor(storage, rivalName) {
  const s = loadSeries(storage)[rivalName];
  return { w: 0, l: 0, d: 0, ...(s ?? {}) };
}

/**
 * Hitos locales: hechos REALES del historial, sin premios falsos.
 * `suddenDeath` en una entrada = esa partida se decidió en muerte súbita.
 */
export const MILESTONES = [
  { id: 'first-win', label: '🏅 Primera victoria', test: (h) => h.some((e) => e.outcome === 'win') },
  { id: 'ten-games', label: '🎮 10 partidas jugadas', test: (h) => h.length >= 10 },
  { id: 'five-wins', label: '🔥 5 victorias', test: (h) => h.filter((e) => e.outcome === 'win').length >= 5 },
  { id: 'sd-win', label: '💥 Primera muerte súbita ganada', test: (h) => h.some((e) => e.outcome === 'win' && e.suddenDeath) },
];

/** Estado de cada hito contra un historial dado: [{ id, label, done }]. */
export function milestonesStatus(history) {
  return MILESTONES.map((m) => ({ id: m.id, label: m.label, done: !!m.test(history) }));
}

/**
 * Registra una partida terminada: historial (tope 20), serie contra el rival
 * e hitos recién desbloqueados (cada hito se celebra UNA sola vez).
 * @param {Storage} storage
 * @param {{at:number, mode:string, rival:string, myScore:number, rivalScore:number,
 *          outcome:'win'|'lose'|'draw', bestCombo?:number, suddenDeath?:boolean,
 *          mistakes?:Array, practice?:boolean}} entry
 *          `practice:true` = partida contra la IA programada: entra en el
 *          historial MARCADA, pero NO alimenta la serie contra ese rival
 *          (las series son contra humanos) ni los récords personales.
 * @returns {{history:Array, series:object, newMilestones:Array}}
 */
export function recordMatch(storage, entry) {
  const clean = {
    at: entry.at ?? Date.now(),
    mode: entry.mode === 'race' ? 'race' : 'battle',
    rival: String(entry.rival ?? 'Rival'),
    myScore: entry.myScore | 0,
    rivalScore: entry.rivalScore | 0,
    outcome: ['win', 'lose', 'draw'].includes(entry.outcome) ? entry.outcome : 'lose',
    bestCombo: entry.bestCombo | 0,
    suddenDeath: !!entry.suddenDeath,
    practice: !!entry.practice,
    mistakes: Array.isArray(entry.mistakes) ? entry.mistakes.slice(0, 20) : [],
  };
  const history = [clean, ...loadHistory(storage)].slice(0, MAX_HISTORY);
  saveJSON(storage, HISTORY_KEY, history);

  // Serie contra el rival: SOLO partidas contra humanos. La práctica se
  // devuelve tal cual estaba la serie, sin tocarla.
  const all = loadSeries(storage);
  const s = { w: 0, l: 0, d: 0, ...(all[clean.rival] ?? {}) };
  if (!clean.practice) {
    if (clean.outcome === 'win') s.w++; else if (clean.outcome === 'lose') s.l++; else s.d++;
    s.lastAt = clean.at;
    all[clean.rival] = s;
    saveJSON(storage, SERIES_KEY, all);
  }

  const seen = new Set(loadJSON(storage, MILESTONE_SEEN_KEY, []));
  const newMilestones = milestonesStatus(history).filter((m) => m.done && !seen.has(m.id));
  if (newMilestones.length) {
    newMilestones.forEach((m) => seen.add(m.id));
    saveJSON(storage, MILESTONE_SEEN_KEY, [...seen]);
  }
  return { history, series: s, newMilestones };
}

/** Borra historial y series (la pantalla pide confirmación antes de llamar). */
export function clearHistory(storage) {
  saveJSON(storage, HISTORY_KEY, []);
  saveJSON(storage, SERIES_KEY, {});
  saveJSON(storage, MILESTONE_SEEN_KEY, []);
}

/** Rivales frecuentes: más partidas primero; a igual, el más reciente. */
export function frequentRivals(storage) {
  return Object.entries(loadSeries(storage))
    .map(([name, s]) => ({ name, w: s.w ?? 0, l: s.l ?? 0, d: s.d ?? 0, games: (s.w ?? 0) + (s.l ?? 0) + (s.d ?? 0), lastAt: s.lastAt ?? 0 }))
    .filter((r) => r.games > 0)
    .sort((a, b) => b.games - a.games || b.lastAt - a.lastAt);
}

/**
 * Récords personales, global y por modalidad, calculados del historial.
 * Las prácticas contra la IA cuentan APARTE (bucket `practice`): ganarle
 * a Tito no infla tu récord contra humanos, pero tu progreso practicando
 * también merece verse.
 */
export function personalRecords(history) {
  const blank = () => ({ games: 0, wins: 0, losses: 0, draws: 0, bestScore: 0, bestCombo: 0 });
  const rec = { ...blank(), byMode: { battle: blank(), race: blank() }, practice: blank() };
  for (const e of history) {
    const buckets = e.practice ? [rec.practice] : [rec, rec.byMode[e.mode === 'race' ? 'race' : 'battle']];
    for (const bucket of buckets) {
      bucket.games++;
      if (e.outcome === 'win') bucket.wins++; else if (e.outcome === 'lose') bucket.losses++; else bucket.draws++;
      bucket.bestScore = Math.max(bucket.bestScore, e.myScore | 0);
      bucket.bestCombo = Math.max(bucket.bestCombo, e.bestCombo | 0);
    }
  }
  return rec;
}

/** «Tu semana»: partidas y victorias de los últimos 7 días. */
export function weekSummary(history, now = Date.now()) {
  const week = history.filter((e) => now - e.at < 7 * 24 * 3600 * 1000);
  return { games: week.length, wins: week.filter((e) => e.outcome === 'win').length };
}

/**
 * Racha de días jugados al PvP (solo informativa): días consecutivos con al
 * menos una partida, contando hoy; si hoy aún no jugaste, la racha de ayer
 * sigue viva (no castiga: informa).
 */
export function dayStreak(history, now = Date.now()) {
  const day = 24 * 3600 * 1000;
  const days = new Set(history.map((e) => Math.floor(e.at / day)));
  let cursor = Math.floor(now / day);
  if (!days.has(cursor)) cursor--; // hoy sin partida: medimos hasta ayer
  let streak = 0;
  while (days.has(cursor)) { streak++; cursor--; }
  return streak;
}

// --- Apodo -------------------------------------------------------------------

/** Sugerencias rápidas de apodo (un toque y queda escrito). */
export const NICK_SUGGESTIONS = ['Estrella', 'Tiburón', 'Capitán', 'Relámpago', 'La Profe', 'El Búho'];

/**
 * Validación AMABLE del apodo: nunca bloquea jugar.
 * Vacío → aviso de que jugará como «Invitado»; muy largo → se recorta con aviso.
 * @returns {{name:string, warning:string|null}}
 */
export function validateNickname(raw) {
  const name = String(raw ?? '').trim().replace(/\s+/g, ' ');
  if (!name) return { name: '', warning: 'Sin apodo jugarás como «Invitado». ¡También vale!' };
  if (name.length > 24) return { name: name.slice(0, 24), warning: 'Apodo recortado a 24 letras para que quepa en la pantalla.' };
  return { name, warning: null };
}

// --- Red: backoff y ritmo del poll -------------------------------------------

/** Espera extra tras N fallos seguidos del poll: 1 s, 2 s, 4 s… tope 4 s. */
export function nextBackoffMs(failures) {
  if (!failures || failures < 1) return 0;
  return Math.min(4000, 1000 * 2 ** (failures - 1));
}

/**
 * Ritmo del poll según el estado: rápido donde el juego se mueve (batalla,
 * cuenta atrás), lento donde solo se espera (lobby, resultados). Los fallos
 * añaden backoff para no martillear un servidor dormido o caído.
 */
export function pollIntervalFor(state, failures = 0) {
  const base = {
    playing: 600, suddendeath: 600,
    countdown: 400,
    ready: 700,
    waiting: 1200,
    finished: 2500, abandoned: 2500,
  }[state] ?? 1000;
  return Math.min(8000, base + nextBackoffMs(failures));
}

// --- Registro de errores y feed de eventos -----------------------------------

/** Anota un error en el registro local (solo memoria): anillo de los últimos 5. */
export function pushErrorLog(log, entry) {
  const clean = { at: entry.at ?? Date.now(), msg: String(entry.msg ?? 'Error'), code: entry.code ?? null };
  return [...(Array.isArray(log) ? log : []), clean].slice(-MAX_ERRORS);
}

/** Añade un evento al feed textual de la partida (anillo de los últimos 4). */
export function pushFeed(feed, event) {
  const clean = { icon: String(event.icon ?? '•'), text: String(event.text ?? ''), at: event.at ?? Date.now() };
  return [...(Array.isArray(feed) ? feed : []), clean].slice(-MAX_FEED);
}

// --- Textos para compartir -----------------------------------------------------

const MODE_SHARE_NAME = { battle: 'Duelo Relámpago', race: 'Carrera Time Rush' };

/** Texto de invitación, distinto por modalidad. */
export function shareInviteText(mode, url) {
  return mode === 'race'
    ? `🏁 Te reto a una CARRERA TIME RUSH de inglés: 45 segundos, el mismo examen para los dos, cada uno a su ritmo y sin registrarte. ¿Te atreves? ${url}`
    : `⚔️ Te reto a un DUELO RELÁMPAGO de inglés en KELO Time Rush: 60 segundos, mismas preguntas para los dos y sin registrarte. ¿Te atreves? ${url}`;
}

/**
 * Texto para compartir el resultado, con la serie contra ese rival incluida.
 * series = { w, l, d } ya actualizado con esta partida.
 * badge (opcional, paquete Diversión): tu «premio de papel» de la partida
 * («Francotirador», «Corazón de Acero»…) viaja en el texto que compartes.
 */
export function shareResultText({ mode, outcome, myScore, rivalScore, rivalName, series, url, badge }) {
  const modeName = MODE_SHARE_NAME[mode] ?? MODE_SHARE_NAME.battle;
  const serie = series ? ` La serie va ${series.w}–${series.l}${series.d ? ` (${series.d} empates)` : ''}.` : '';
  const papel = badge ? ` Me llevé el premio de papel: ${badge}.` : '';
  if (outcome === 'draw') return `⚔️ Empate ${myScore}–${rivalScore} contra ${rivalName} en el ${modeName} de KELO Time Rush.${serie}${papel} ¿Te atreves a desempatarnos? ${url}`;
  if (outcome === 'win') return `🏆 Gané ${myScore}–${rivalScore} a ${rivalName} en el ${modeName} de KELO Time Rush.${serie}${papel} ¿Te atreves tú? Juega gratis sin registrarte: ${url}`;
  return `⚔️ Caí ${myScore}–${rivalScore} contra ${rivalName} en el ${modeName} de KELO Time Rush…${serie}${papel} y la revancha será mía. ¿Te atreves tú? ${url}`;
}

/** Tarjeta de resultado como texto formateado, lista para copiar y pegar. */
export function resultCardText({ mode, outcome, myName, rivalName, myScore, rivalScore, accuracyPct, series, suddenDeath }) {
  const modeName = MODE_SHARE_NAME[mode] ?? MODE_SHARE_NAME.battle;
  const head = outcome === 'draw' ? '🤝 EMPATE' : outcome === 'win' ? '🏆 VICTORIA' : '💪 DERROTA CON HONOR';
  const lines = [
    `KELO TIME RUSH · ${modeName}`,
    `${head}${suddenDeath ? ' · ¡en MUERTE SÚBITA!' : ''}`,
    `${myName} ${myScore} — ${rivalScore} ${rivalName}`,
    `Precisión: ${accuracyPct}%`,
  ];
  if (series) lines.push(`Serie contra ${rivalName}: ${series.w}–${series.l}${series.d ? ` (${series.d} empates)` : ''}`);
  lines.push('Inglés gratis, sin registro y sin apuestas. Solo conocimiento.');
  return lines.join('\n');
}

// --- Título de la pestaña según el estado --------------------------------------

const TITLES = {
  waiting: '⏳ Esperando a tu rival… · KELO PvP',
  ready: '🎯 ¡Tu rival está en la sala! · KELO PvP',
  countdown: '⚔️ ¡A luchar! · KELO PvP',
  playing: '⚔️ Batalla en curso · KELO PvP',
  suddendeath: '💥 ¡MUERTE SÚBITA! · KELO PvP',
  finished: '🏆 Resultado · KELO PvP',
  abandoned: '🏆 Resultado · KELO PvP',
};

/** Título (y emoji de favicon) para un estado de sala. */
export function titleForState(state) {
  return TITLES[state] ?? 'KELO Time Rush · PvP';
}
