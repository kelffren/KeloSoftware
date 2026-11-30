const TYPES = new Set(['smb_app_state_sync', 'history']);

export async function startSmbSync({ graph, token, phoneId, type, already }) {
  if (!TYPES.has(type)) return { ok: false, status: 400, error: 'Tipo de sincronización no soportado' };
  if (await already()) return { ok: false, status: 409, error: 'La sincronización ya fue solicitada. Meta puede permitirla una sola vez.' };
  await graph(phoneId + '/smb_app_data', token, { messaging_product: 'whatsapp', sync_type: type });
  return { ok: true, state: 'requested' };
}
