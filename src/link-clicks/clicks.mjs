// KELO Acortador · Conteo de clics de /libro y /100 (orden del fundador 2026-12-11).
// Cada visita a las páginas de redirección manda un beacon a POST /links/click;
// el fundador ve el conteo en GET /api/links/clicks (tras el guard admin de
// server.mjs: Bearer ADMIN_KEY o sesión del CRM). Sin datos personales: solo
// enlace, ref corto opcional (?ref=ig), host del referrer y fecha. La IP solo
// vive en memoria para el rate limit, nunca se guarda.
// Si la tabla link_clicks aún no está aplicada en Supabase, el endpoint
// responde ok con stored:false y deja log estructurado: el redirect jamás se rompe.
export const CLICK_LINKS = ['libro', '100', 'libro-gratis'];

export function parseClick(body, referrer = '') {
  let data = body;
  if (typeof body === 'string') { try { data = JSON.parse(body); } catch { return null; } }
  if (!data || typeof data !== 'object') return null;
  if (!CLICK_LINKS.includes(data.link)) return null;
  const ref = typeof data.ref === 'string' && /^[a-z0-9_:\|\.-]{1,64}$/i.test(data.ref) ? data.ref.toLowerCase() : '';
  let refHost = '';
  try { refHost = new URL(referrer).hostname.slice(0, 120); } catch {}
  return { link: data.link, ref, ref_host: refHost };
}

export function summarizeClicks(rows, now = Date.now()) {
  const out = {};
  for (const link of CLICK_LINKS) out[link] = { total: 0, last7d: 0, last30d: 0 };
  for (const row of rows || []) {
    const bucket = out[row.link]; if (!bucket) continue;
    bucket.total++;
    const t = Date.parse(row.created_at);
    if (Number.isFinite(t)) {
      if (now - t <= 7 * 864e5) bucket.last7d++;
      if (now - t <= 30 * 864e5) bucket.last30d++;
    }
  }
  return out;
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object' && Object.keys(req.body).length) return req.body;
  let size = 0; const chunks = [];
  for await (const chunk of req) { size += chunk.length; if (size > 1024) return null; chunks.push(chunk); }
  return Buffer.concat(chunks).toString('utf8');
}

export function mountLinkClicks(app, { insert, fetchCounts, now = () => Date.now(), log = console.log } = {}) {
  const hits = new Map(); // ip -> [timestamps] solo en memoria (rate limit)
  app.post('/links/click', async (q, s) => {
    s.set('Cache-Control', 'no-store');
    const ip = String(q.get('x-forwarded-for') || q.ip || '').split(',').at(-1).trim();
    const t = now();
    const recent = (hits.get(ip) || []).filter(x => t - x < 60000);
    if (recent.length >= 60) return s.status(429).json({ ok: false });
    recent.push(t); hits.set(ip, recent);
    const click = parseClick(await readBody(q).catch(() => null), q.get('referer') || '');
    if (!click) return s.status(400).json({ ok: false });
    let stored = false;
    try { await insert(click); stored = true; }
    catch (e) { log(JSON.stringify({ event: 'link_click_unstored', ...click, error: String(e.message || e).slice(0, 120) })); }
    return s.json({ ok: true, stored });
  });
  // Registrar DESPUÉS del guard /api de server.mjs (admin/CRM).
  const adminHandler = async (q, s) => {
    s.set('Cache-Control', 'no-store');
    try { return s.json({ ok: true, links: await fetchCounts() }); }
    catch { return s.json({ ok: true, links: summarizeClicks([]), stored: false, note: 'Tabla link_clicks aún no aplicada en Supabase (ver docs/ACORTADOR-CLICS.md)' }); }
  };
  return { adminHandler };
}
