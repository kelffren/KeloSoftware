export async function authorizeSignup({ header, adminKey, equal, lookupUser }) {
  if (typeof header === 'string' && equal(header, 'Bearer ' + adminKey)) return { ok: true, owner: 'admin-key', role: 'admin' };
  const token = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return { ok: false, status: 401 };
  const user = await lookupUser(token);
  if (!user?.id) return { ok: false, status: 401 };
  if (user.app_metadata?.kelo_admin === true) return { ok: true, owner: String(user.id), role: 'admin' };
  return { ok: false, status: 403 };
}
