// KELO Time Rush · comparison metrics per mode (Ético vs Dark). Pure; stored by game.mjs in localStorage['kelo.timerush.metrics.v1'].
export const blank = () => ({ sessions: 0, ms: 0, answers: 0, hits: 0, retained: 0, oneMore: 0, auto: 0, visits: 0, visitMs: 0 });
export function createMetrics(saved = {}) { return { etico: { ...blank(), ...(saved.etico || {}) }, dark: { ...blank(), ...(saved.dark || {}) } }; }
/** s = session.summary(); ms = real played time (a session can end early with «Terminar»). */
export function recordSession(m, mode, s, ms) {
  const x = m[mode]; x.sessions++; x.ms += Math.max(1000, ms); x.answers += s.total; x.hits += s.hits;
  x.retained += s.recovered + s.reviews + s.mastered; return x;
}
/** A visit = one page load. Its duration runs from the first round's start to the last round's end (end screens between rounds
 *  included). `visit` is the page-load scratch object kept by game.mjs. */
export function recordVisit(m, visit, mode, now, what) {
  const v = visit[mode];
  if (what === 'start') { if (!v) { visit[mode] = { last: now }; m[mode].visits++; } return; }
  if (v) { m[mode].visitMs += Math.max(0, now - v.last); v.last = now; }
}
export function recordOneMore(m, mode, auto = false) { m[mode].oneMore++; if (auto) m[mode].auto++; }
export function rates(x) {
  const min = x.ms / 60000;
  return { sessions: x.sessions, apm: min ? x.answers / min : 0, acc: x.answers ? x.hits / x.answers : 0, rpm: min ? x.retained / min : 0, oneMore: x.oneMore, auto: x.auto,
    visits: x.visits, perVisit: x.visits ? x.sessions / x.visits : 0, visitMin: x.visits ? x.visitMs / x.visits / 60000 : 0 };
}
export const ROWS = [
  ['sessions', 'Sesiones', v => String(v)],
  ['apm', 'Respuestas / min', v => v.toFixed(1)],
  ['acc', 'Aciertos', v => Math.round(v * 100) + '%'],
  ['rpm', 'Memoria demostrada / min', v => v.toFixed(2)],
  ['oneMore', '«Una más» aceptadas', v => String(v)],
  ['visits', 'Visitas', v => String(v)],
  ['perVisit', 'Rondas por visita', v => v.toFixed(1)],
  ['visitMin', 'Duración media de visita', v => { const t = Math.round(v * 60); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} min`; }],
];
