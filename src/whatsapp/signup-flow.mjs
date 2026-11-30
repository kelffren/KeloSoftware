import { acceptCode, storeToken, storeWaba, storePhoneChoice, choosePhone, markSubscribed, markConnected, finishConnected, cancelSession, failSession, publicSession } from './signup-machine.mjs';
import { classifyCoexistence, eligiblePhone } from './coexistence.mjs';

const PHONE_FIELDS = 'id,display_phone_number,verified_name,status,quality_rating,platform_type,is_on_biz_app';
const PHONE_FIELDS_SAFE = 'id,display_phone_number,verified_name,status,quality_rating';
const FINISH = new Set(['FINISH', 'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING']);
const AFTER_DISCOVERY = new Set(['PHONE_SELECTION_REQUIRED', 'PHONE_VERIFIED', 'WEBHOOK_SUBSCRIBED', 'COEXISTENCE_VERIFIED', 'DEGRADED', 'CONNECTED']);

async function phonesOf(graph, wabaId, token) {
  const rows = [];
  let cursor = null;
  const base = wabaId + '/phone_numbers?fields=' + PHONE_FIELDS + '&limit=100';
  const fallback = wabaId + '/phone_numbers?fields=' + PHONE_FIELDS_SAFE + '&limit=100';
  let path = base;
  let usedFallback = false;
  for (let i = 0; i < 10; i++) {
    const url = cursor ? path + '&after=' + encodeURIComponent(cursor) : path;
    let page;
    try { page = await graph(url, token); }
    catch (error) {
      if (usedFallback || cursor) throw error;
      usedFallback = true;
      path = fallback;
      page = await graph(path, token);
    }
    rows.push(...(page.data || []));
    const after = page.paging?.cursors?.after || null;
    if (!after || after === cursor) break;
    cursor = after;
  }
  return rows;
}

async function resolveToken(session, unseal) {
  if (session.plainToken) return session.plainToken;
  if (!session.sealedToken || typeof unseal !== 'function') return null;
  try {
    session.plainToken = unseal(session.sealedToken);
    return session.plainToken;
  } catch {
    return null;
  }
}

async function runAdvance(session, { graph, seal, saveAccount, now, unseal }) {
  const token = await resolveToken(session, unseal);
  if (!token) return publicSession(failSession(session, now(), 'Token no disponible', false));
  if (!session.phoneId) {
    let phones;
    try { phones = await phonesOf(graph, session.wabaId, token); }
    catch { return publicSession(failSession(session, now(), 'No se pudieron leer los números. El número del teléfono no se modificó.', true)); }
    storePhoneChoice(session, phones.map(phone => ({ ...phone, eligible: eligiblePhone(phone) })), session.hintedPhoneId || null, now());
    if (session.state !== 'PHONE_VERIFIED') return publicSession(session);
  }
  try { await graph(session.wabaId + '/subscribed_apps', token, {}); }
  catch { return publicSession(failSession(session, now(), 'No se pudo suscribir el webhook. El número no fue dado de baja.', true)); }
  markSubscribed(session, now());
  let coexistence = { state: 'unknown', reason: 'meta_no_devolvio_el_campo' };
  let label = session.phoneId;
  let quality = null;
  try {
    const fresh = await graph(session.phoneId + '?fields=is_on_biz_app,platform_type,status,display_phone_number,verified_name,quality_rating', token);
    coexistence = classifyCoexistence(fresh);
    label = fresh.display_phone_number || fresh.verified_name || session.phones.find(phone => phone.id === session.phoneId)?.display_phone_number || session.phoneId;
    quality = fresh.quality_rating || null;
  } catch { /* coexistence stays unknown; the number is not removed from the phone */ }
  try {
    await saveAccount({ id: session.phoneId, label, token: seal(token), wabaId: session.wabaId, coexistence: coexistence.state, quality });
  } catch {
    return publicSession(failSession(session, now(), 'No se pudo guardar la cuenta. El número no fue dado de baja.', true));
  }
  delete session.plainToken;
  markConnected(session, coexistence, now());
  finishConnected(session, now());
  return publicSession(session);
}

export async function advanceSignup(session, deps) {
  if (['CONNECTED', 'FAILED', 'CANCELLED', 'EXPIRED'].includes(session.state)) return publicSession(session);
  if (session.state === 'PHONE_SELECTION_REQUIRED') return publicSession(session);
  if (!session.sealedToken || !session.wabaId) return publicSession(session);
  if (session.advanceLock) return session.advanceLock;
  session.advanceLock = runAdvance(session, deps);
  try { return await session.advanceLock; }
  finally { session.advanceLock = null; }
}

export async function exchangeSignupCode(session, code, deps) {
  if (['CONNECTED', 'CANCELLED', 'EXPIRED', 'FAILED'].includes(session.state)) return publicSession(session);
  acceptCode(session, deps.now());
  if (session.state === 'EXPIRED' || session.error === 'El código ya fue utilizado') return publicSession(session);
  let access;
  try { access = await deps.exchange(code); }
  catch { return publicSession(failSession(session, deps.now(), 'Meta rechazó el código de autorización', true)); }
  if (typeof access !== 'string' || !access) return publicSession(failSession(session, deps.now(), 'Meta rechazó el código de autorización', true));
  session.plainToken = access;
  storeToken(session, deps.seal(access), deps.now());
  return advanceSignup(session, deps);
}

export async function noteSignupEvent(session, event, deps) {
  const name = event?.event;
  if (AFTER_DISCOVERY.has(session.state)) {
    if ((name === 'CANCEL' || name === 'ERROR') && session.state !== 'CONNECTED') return publicSession(cancelSession(session, deps.now(), name === 'ERROR' ? 'Meta devolvió un error' : 'Autorización cancelada'));
    return publicSession(session);
  }
  if (name === 'CANCEL' || name === 'ERROR') return publicSession(cancelSession(session, deps.now(), name === 'ERROR' ? 'Meta devolvió un error' : 'Autorización cancelada'));
  if (!FINISH.has(name)) return publicSession(session);
  if (event.phoneId) session.hintedPhoneId = String(event.phoneId);
  storeWaba(session, event.wabaId, deps.now());
  if (session.state === 'FAILED') return publicSession(session);
  return advanceSignup(session, deps);
}

export async function selectSignupPhone(session, phoneId, deps) {
  if (['CONNECTED', 'FAILED', 'CANCELLED', 'EXPIRED'].includes(session.state)) return publicSession(session);
  choosePhone(session, String(phoneId || ''), deps.now());
  if (session.state !== 'PHONE_VERIFIED') return publicSession(session);
  return advanceSignup(session, deps);
}
