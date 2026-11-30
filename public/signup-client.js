export function stateText(view) {
  if (!view) return '';
  const map = {
    CREATED: 'Sesión creada.',
    AUTHORIZATION_PENDING: 'Autoriza tu cuenta en Meta.',
    CODE_RECEIVED: 'Código recibido. Intercambiando con Meta.',
    TOKEN_EXCHANGED: 'Autorización aceptada. Esperando la cuenta comercial.',
    WABA_DISCOVERED: 'Cuenta comercial identificada. Buscando el número.',
    PHONE_SELECTION_REQUIRED: 'Hay varios números. Elige cuál conectar. No se elegirá uno al azar.',
    PHONE_VERIFIED: 'Número verificado. Activando recepción.',
    WEBHOOK_SUBSCRIBED: 'Recepción activada. Comprobando coexistencia en Meta.',
    COEXISTENCE_VERIFIED: 'Coexistencia confirmada por Meta.',
    DEGRADED: 'El número se guardó, pero la coexistencia no está confirmada.',
    FAILED: 'No se pudo conectar.',
    CANCELLED: 'Autorización cancelada.',
    EXPIRED: 'La sesión expiró. Intenta nuevamente.'
  };
  if (view.state === 'CONNECTED') {
    if (view.coexistence?.state === 'confirmed') return 'Número conectado. Meta confirma coexistencia. Falta la prueba real: un cliente escribe, respondes en el teléfono y respondes desde KELO.';
    return 'Número guardado, pero Meta no confirmó coexistencia. El número del teléfono no se modificó.' + (view.error ? ' ' + view.error : '');
  }
  return (map[view.state] || view.state) + (view.error ? ' ' + view.error : '');
}

export function createEmbeddedController({ api, storage = { get: () => '', set() {}, clear() {} } }) {
  let sessionId = storage.get() || '';
  return {
    id: () => sessionId,
    async begin(openLogin) {
      const started = await api('whatsapp/signup/start', {});
      sessionId = started.id;
      storage.set(sessionId);
      return new Promise((resolve, reject) => {
        try {
          openLogin(code => {
            if (!code) { reject(Error('Meta no devolvió autorización')); return; }
            api('whatsapp/signup/exchange', { sessionId, code }).then(resolve, reject);
          });
        } catch (error) { reject(error); }
      });
    },
    async event(origin, data) {
      if (!['https://www.facebook.com', 'https://web.facebook.com'].includes(origin)) return { ignored: true };
      if (!sessionId || data?.type !== 'WA_EMBEDDED_SIGNUP') return { ignored: true };
      return api('whatsapp/signup/event', { sessionId, event: data.event, wabaId: data.data?.waba_id || null, phoneId: data.data?.phone_number_id || null });
    },
    select(phoneId) { return api('whatsapp/signup/' + sessionId + '/select-phone', { phoneId }); },
    async restore() {
      if (!sessionId) return null;
      try { return await api('whatsapp/signup/' + sessionId); }
      catch { storage.clear(); sessionId = ''; return null; }
    }
  };
}
