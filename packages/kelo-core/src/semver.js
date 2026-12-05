// Minimal semantic versioning: parse, compare and range matching (^, ~, exact, >=, <, x/*). No dependencies.
const VERSION = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/;

/** @returns {{ major:number, minor:number, patch:number, pre:string|null } | null} */
export function parseVersion(text) {
  const m = VERSION.exec(String(text ?? '').trim());
  if (!m) return null;
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]), pre: m[4] ?? null };
}

export function isValidVersion(text) { return parseVersion(text) !== null; }

export function compareVersions(a, b) {
  const x = typeof a === 'string' ? parseVersion(a) : a;
  const y = typeof b === 'string' ? parseVersion(b) : b;
  if (!x || !y) throw new TypeError('invalid version');
  if (x.major !== y.major) return x.major - y.major;
  if (x.minor !== y.minor) return x.minor - y.minor;
  if (x.patch !== y.patch) return x.patch - y.patch;
  if (x.pre === y.pre) return 0;
  if (x.pre === null) return 1; // release > prerelease
  if (y.pre === null) return -1;
  return x.pre < y.pre ? -1 : 1;
}

/** Parses "1", "1.2", "1.x", "*" into a lower bound with wildcards. */
function partial(text) {
  const parts = text.split('.');
  if (parts.length > 3) return null;
  const nums = [];
  for (const p of parts) {
    if (p === 'x' || p === 'X' || p === '*') break;
    if (!/^\d+$/.test(p)) {
      const full = parseVersion(text);
      return full ? { v: full, depth: 3 } : null;
    }
    nums.push(Number(p));
  }
  return { v: { major: nums[0] ?? 0, minor: nums[1] ?? 0, patch: nums[2] ?? 0, pre: null }, depth: nums.length };
}

/** Compiles a range into a predicate. Supports a space-separated AND of comparators. */
export function compileRange(range) {
  const text = String(range ?? '').trim();
  if (text === '' || text === '*' || text === 'latest' || text === 'x') return () => true;
  const tests = [];
  for (const token of text.split(/\s+/)) {
    const m = /^(\^|~|>=|<=|>|<|=)?(.+)$/.exec(token);
    if (!m) return null;
    const op = m[1] ?? '';
    const p = partial(m[2]);
    if (!p) return null;
    const lo = p.v;
    if (op === '^') {
      const hi = lo.major > 0 || p.depth < 2 ? { major: lo.major + 1, minor: 0, patch: 0, pre: null }
        : lo.minor > 0 || p.depth < 3 ? { major: 0, minor: lo.minor + 1, patch: 0, pre: null }
        : { major: 0, minor: 0, patch: lo.patch + 1, pre: null };
      tests.push(v => compareVersions(v, lo) >= 0 && compareVersions(v, hi) < 0);
    } else if (op === '~') {
      const hi = p.depth < 2 ? { major: lo.major + 1, minor: 0, patch: 0, pre: null } : { major: lo.major, minor: lo.minor + 1, patch: 0, pre: null };
      tests.push(v => compareVersions(v, lo) >= 0 && compareVersions(v, hi) < 0);
    } else if (op === '>=') tests.push(v => compareVersions(v, lo) >= 0);
    else if (op === '>') tests.push(v => compareVersions(v, lo) > 0);
    else if (op === '<') tests.push(v => compareVersions(v, lo) < 0);
    else if (op === '<=') tests.push(v => compareVersions(v, lo) <= 0);
    else if (p.depth === 3) tests.push(v => compareVersions(v, lo) === 0);
    else {
      // "1" or "1.2" or "1.x": same as ~ on the given depth
      const hi = p.depth === 0 ? null : p.depth === 1 ? { major: lo.major + 1, minor: 0, patch: 0, pre: null } : { major: lo.major, minor: lo.minor + 1, patch: 0, pre: null };
      tests.push(v => compareVersions(v, lo) >= 0 && (hi === null || compareVersions(v, hi) < 0));
    }
  }
  return v => {
    const parsed = typeof v === 'string' ? parseVersion(v) : v;
    if (!parsed) return false;
    if (parsed.pre !== null && !text.includes('-')) return false; // prereleases only when asked explicitly
    return tests.every(t => t(parsed));
  };
}

export function satisfies(version, range) {
  const test = compileRange(range);
  return test ? test(version) : false;
}

/** Highest version in `versions` matching `range`, or null. */
export function maxSatisfying(versions, range) {
  const test = compileRange(range);
  if (!test) return null;
  let best = null;
  for (const v of versions) if (test(v) && (best === null || compareVersions(v, best) > 0)) best = v;
  return best;
}

/** Splits "pdf.edit@^1" into { id, range }. */
export function parseRef(ref) {
  const text = String(ref ?? '').trim();
  const at = text.indexOf('@', 1);
  const id = at === -1 ? text : text.slice(0, at);
  const range = at === -1 ? '*' : text.slice(at + 1) || '*';
  return { id, range };
}
