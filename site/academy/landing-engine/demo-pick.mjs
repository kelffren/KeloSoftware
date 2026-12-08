// KELO Landing Engine · pure session picker for the demo (no DOM; unit-tested).
const TYPES = ['listen', 'choose', 'build', 'speak', 'match'];
export const shuffle = (a, rnd = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Picks `n` lessons of different types; the first is always a quick listen/choose. Never repeats `last` exactly. */
export function pickSession(pool, n = 4, last = '', rnd = Math.random) {
  const byType = t => pool.filter(x => x.type === t);
  for (let tries = 0; tries < 20; tries++) {
    const opener = shuffle(['listen', 'choose'].filter(t => byType(t).length), rnd)[0];
    const rest = shuffle(TYPES.filter(t => t !== opener && byType(t).length), rnd).slice(0, n - 1);
    const set = [opener, ...rest].map(t => shuffle(byType(t), rnd)[0]);
    const key = set.map(x => x.id).sort().join(',');
    if (key !== last || tries === 19) return set;
  }
}
