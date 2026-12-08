// KELO Time Rush · comparison metrics per mode (Ético vs Dark). Pure; stored by game.mjs in localStorage['kelo.timerush.metrics.v1'].
export const blank = () => ({ sessions: 0, ms: 0, answers: 0, hits: 0, retained: 0, oneMore: 0, auto: 0 });
export function createMetrics(saved = {}) { return { etico: { ...blank(), ...(saved.etico || {}) }, dark: { ...blank(), ...(saved.dark || {}) } }; }
/** s = session.summary(); ms = real played time (a session can end early with «Terminar»). */
export function recordSession(m, mode, s, ms) {
  const x = m[mode]; x.sessions++; x.ms += Math.max(1000, ms); x.answers += s.total; x.hits += s.hits;
  x.retained += s.recovered + s.reviews + s.mastered; return x;
}
export function recordOneMore(m, mode, auto = false) { m[mode].oneMore++; if (auto) m[mode].auto++; }
export function rates(x) {
  const min = x.ms / 60000;
  return { sessions: x.sessions, apm: min ? x.answers / min : 0, acc: x.answers ? x.hits / x.answers : 0, rpm: min ? x.retained / min : 0, oneMore: x.oneMore, auto: x.auto };
}
export const ROWS = [
  ['sessions', 'Sesiones', v => String(v)],
  ['apm', 'Respuestas / min', v => v.toFixed(1)],
  ['acc', 'Aciertos', v => Math.round(v * 100) + '%'],
  ['rpm', 'Memoria demostrada / min', v => v.toFixed(2)],
  ['oneMore', '«Una más» aceptadas', v => String(v)],
];
