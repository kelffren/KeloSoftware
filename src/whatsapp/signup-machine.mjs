export const SIGNUP_TTL_MS = 10 * 60 * 1000;

export function createSignupSession({ id, owner, now }) {
  return {
    id, owner, state: 'CREATED', sealedToken: null, codeUsed: false, wabaId: null,
    phoneId: null, hintedPhoneId: null, phones: [], coexistence: null, error: null, retryable: false,
    createdAt: now, updatedAt: now, expiresAt: now + SIGNUP_TTL_MS, transitions: []
  };
}

function expired(session, now) {
  return now > session.expiresAt && !['CONNECTED', 'FAILED', 'CANCELLED', 'EXPIRED'].includes(session.state);
}

function move(session, state, now, extra = {}) {
  if (expired(session, now)) state = 'EXPIRED';
  const from = session.state;
  Object.assign(session, extra, { state, updatedAt: now });
  session.transitions.push({ from, to: session.state, at: now, error: extra.error || null, retryable: extra.retryable === true });
  if (session.transitions.length > 30) session.transitions.shift();
  return session;
}

export function publicSession(session) {
  return {
    id: session.id,
    state: session.state,
    wabaId: session.wabaId,
    phoneId: session.phoneId,
    phones: session.phones.map(phone => ({ id: phone.id, label: phone.display_phone_number || phone.verified_name || phone.id })),
    coexistence: session.coexistence,
    error: session.error,
    retryable: session.retryable
  };
}

export function beginAuthorization(session, now) {
  if (session.state !== 'CREATED') return session;
  return move(session, 'AUTHORIZATION_PENDING', now);
}

export function acceptCode(session, now) {
  if (expired(session, now)) return move(session, 'EXPIRED', now, { error: 'Sesión expirada', retryable: true });
  if (session.codeUsed) return move(session, session.state, now, { error: 'El código ya fue utilizado', retryable: false });
  session.codeUsed = true;
  return move(session, 'CODE_RECEIVED', now, { error: null });
}

export function storeToken(session, sealedToken, now) {
  if (session.state === 'EXPIRED') return session;
  return move(session, 'TOKEN_EXCHANGED', now, { sealedToken, error: null });
}

export function storeWaba(session, wabaId, now) {
  if (!/^\d+$/.test(String(wabaId || ''))) return move(session, 'FAILED', now, { error: 'WABA inválida', retryable: false });
  if (session.wabaId && session.wabaId !== String(wabaId)) return move(session, 'FAILED', now, { error: 'La WABA no coincide con la sesión', retryable: false });
  session.wabaId = String(wabaId);
  if (session.sealedToken) return move(session, 'WABA_DISCOVERED', now);
  return move(session, session.state === 'CREATED' ? 'AUTHORIZATION_PENDING' : session.state, now);
}

export function storePhoneChoice(session, phones, hintedPhoneId, now) {
  const eligible = phones.filter(phone => phone && phone.eligible !== false && /^\d+$/.test(String(phone.id || '')));
  session.phones = eligible.map(phone => ({ id: String(phone.id), display_phone_number: phone.display_phone_number || null, verified_name: phone.verified_name || null }));
  if (!eligible.length) return move(session, 'FAILED', now, { error: 'No hay un número elegible en esta cuenta. El número del teléfono no se modificó.', retryable: false });
  if (hintedPhoneId) {
    const hint = String(hintedPhoneId);
    if (!eligible.some(phone => String(phone.id) === hint)) return move(session, 'FAILED', now, { error: 'El número indicado no pertenece a la WABA', retryable: false });
    return move(session, 'PHONE_VERIFIED', now, { phoneId: hint });
  }
  if (eligible.length === 1) return move(session, 'PHONE_VERIFIED', now, { phoneId: String(eligible[0].id) });
  return move(session, 'PHONE_SELECTION_REQUIRED', now, { phoneId: null, error: null });
}

export function choosePhone(session, phoneId, now) {
  if (session.state !== 'PHONE_SELECTION_REQUIRED') return move(session, session.state, now, { error: 'Esta sesión no está esperando un número', retryable: false });
  if (!session.phones.some(phone => phone.id === phoneId)) return move(session, 'PHONE_SELECTION_REQUIRED', now, { error: 'Número no autorizado para esta cuenta', retryable: false });
  return move(session, 'PHONE_VERIFIED', now, { phoneId, error: null });
}

export function markSubscribed(session, now) {
  return move(session, 'WEBHOOK_SUBSCRIBED', now);
}

export function markConnected(session, coexistence, now) {
  const confirmed = coexistence?.state === 'confirmed';
  return move(session, confirmed ? 'COEXISTENCE_VERIFIED' : 'DEGRADED', now, { coexistence, error: confirmed ? null : coexistence?.reason || null, retryable: false });
}

export function finishConnected(session, now) {
  if (!['COEXISTENCE_VERIFIED', 'DEGRADED', 'WEBHOOK_SUBSCRIBED'].includes(session.state)) return session;
  return move(session, 'CONNECTED', now);
}

export function cancelSession(session, now, error = 'Autorización cancelada') {
  return move(session, 'CANCELLED', now, { error, retryable: true });
}

export function failSession(session, now, error, retryable = false) {
  return move(session, 'FAILED', now, { error, retryable });
}
