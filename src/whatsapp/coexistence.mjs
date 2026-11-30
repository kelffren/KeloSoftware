const BLOCKED = new Set(['BANNED', 'DELETED', 'DISCONNECTED', 'MIGRATED']);

export function eligiblePhone(phone) {
  if (!phone?.id || !/^\d+$/.test(String(phone.id))) return false;
  if (BLOCKED.has(String(phone.status || '').toUpperCase())) return false;
  return true;
}

// Graph API is the only source. A browser finish event never counts as confirmed.
export function classifyCoexistence(phone) {
  if (!phone || typeof phone !== 'object') return { state: 'unknown', reason: 'sin_numero' };
  const status = String(phone.status || '').toUpperCase();
  if (status === 'RESTRICTED' || status === 'FLAGGED') return { state: 'restricted', reason: status };
  if (status === 'DISCONNECTED') return { state: 'disconnected', reason: status };
  const onApp = phone.is_on_biz_app;
  const platform = phone.platform_type || null;
  if (onApp === true && platform === 'CLOUD_API') return { state: 'confirmed', platform };
  if (onApp === true) return { state: 'pending', platform, reason: 'aun_no_es_cloud_api' };
  if (onApp === false && platform === 'CLOUD_API') return { state: 'cloud_api', platform, reason: 'no_esta_en_la_app' };
  if (onApp === false) return { state: 'unavailable', platform, reason: 'coexistencia_no_disponible' };
  return { state: 'unknown', platform, reason: 'meta_no_devolvio_el_campo' };
}
