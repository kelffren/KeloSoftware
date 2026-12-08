// Lesson drafts made in the visual editor. There is no lesson backend yet, so drafts live where the Academy
// already keeps its authoring drafts: localStorage of this device («kelo-learn-drafts-v1»), plus a JSON file the
// admin downloads and can import elsewhere or commit to site/academy/learn/lessons/ to publish for everyone.
// Pure helpers + a tiny admin check that reuses the KELO account role (Supabase app_metadata.kelo_admin).
import { validateLesson } from '../../shared/kelo-learn/src/index.js';
import { base, pub } from '../../core/seller-config.js';

export const DRAFTS_KEY = 'kelo-learn-drafts-v1';

export function loadDrafts(storage = globalThis.localStorage) {
  try { const x = JSON.parse(storage.getItem(DRAFTS_KEY) || '{}'); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; } catch { return {}; }
}
/** Saves one lesson draft (even with errors, so work is never lost). Returns the new map. */
export function saveDraft(lesson, storage = globalThis.localStorage) {
  const all = { ...loadDrafts(storage), [lesson.id]: { lesson, savedAt: Date.now(), valid: validateLesson(lesson).length === 0 } };
  storage.setItem(DRAFTS_KEY, JSON.stringify(all));
  return all;
}
export function deleteDraft(id, storage = globalThis.localStorage) {
  const all = loadDrafts(storage); delete all[id]; storage.setItem(DRAFTS_KEY, JSON.stringify(all)); return all;
}
/** Valid drafts only, ready for the lesson list (never shows a broken lesson to learners). */
export const playableDrafts = (storage = globalThis.localStorage) => Object.values(loadDrafts(storage)).filter(d => d.valid && validateLesson(d.lesson).length === 0).map(d => ({ ...d.lesson, draft: true }));

/** Parses an imported file: a lesson object or {lessons:[…]}. Returns {lessons, errors}. */
export function parseImport(text) {
  let data; try { data = JSON.parse(text); } catch { return { lessons: [], errors: ['El archivo no es JSON válido'] }; }
  const list = Array.isArray(data?.lessons) ? data.lessons : [data];
  const errors = list.flatMap(l => validateLesson(l).map(e => (l?.id || '?') + ': ' + e));
  return { lessons: errors.length ? [] : list, errors };
}
export const exportText = lesson => JSON.stringify(lesson, null, 2) + '\n';

/** True only for a KELO account with the admin role (same rule as site/core/auth-state.js isAdmin). */
export const isAdminUser = user => user?.app_metadata?.kelo_admin === true;

/** Reads the signed-in KELO user with the short-lived token the office keeps in sessionStorage. */
export async function loadUser({ session = globalThis.sessionStorage, fetchImpl = globalThis.fetch, timeout = 4000 } = {}) {
  let token = ''; try { token = session?.getItem('kelo.office.access') || ''; } catch {}
  if (!token) return null;
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), timeout);
  try { const r = await fetchImpl(base + '/auth/v1/user', { headers: { apikey: pub, Authorization: 'Bearer ' + token }, signal: ctl.signal }); return r.ok ? await r.json() : null; }
  catch { return null; } finally { clearTimeout(timer); }
}
