export const INBOX_ORIGIN_MISSING = 'El servidor de recepción no tiene URL pública en esta interfaz. GitHub Pages no puede intercambiar el código de Meta ni guardar el token. El número de WhatsApp no se modifica. Cuando exista la URL real del servicio, se escribe solo el origen https en site/inbox-origin.json.';

export function readInboxOrigin(payload) {
  if (!payload || typeof payload.origin !== 'string' || !payload.origin) return '';
  try {
    const url = new URL(payload.origin);
    if (url.protocol !== 'https:') return '';
    return url.origin;
  } catch { return ''; }
}

export function prepareConnect({ origin, isAdmin }) {
  if (!isAdmin) return { ok: false, code: 'forbidden', message: 'Solo un administrador puede conectar el número comercial.' };
  if (!origin) return { ok: false, code: 'origin_missing', message: INBOX_ORIGIN_MISSING };
  return { ok: true, code: 'ready', origin };
}

export function stateText(view) {
  if (!view) return '';
  if (view.state === 'CONNECTED' && view.coexistence?.state === 'confirmed') return 'Número conectado. Meta confirma coexistencia. Falta la prueba real: un cliente escribe, respondes en el teléfono y respondes desde KELO.';
  if (view.state === 'CONNECTED') return 'Número guardado, pero Meta no confirmó coexistencia. El número del teléfono no se modificó.' + (view.error ? ' ' + view.error : '');
  if (view.state === 'PHONE_SELECTION_REQUIRED') return 'Hay varios números. Elige cuál conectar. No se elegirá uno al azar.';
  return (view.error ? view.state + ' ' + view.error : view.state || '');
}

function controllerFor(call) {
  let sessionId = '';
  return {
    async begin(openLogin) {
      const started = await call('signup/start', {});
      sessionId = started.id;
      return new Promise((resolve, reject) => {
        openLogin(code => {
          if (!code) { reject(Error('Meta no devolvió autorización')); return; }
          call('signup/exchange', { sessionId, code }).then(resolve, reject);
        });
      });
    },
    event(origin, data) {
      if (!['https://www.facebook.com', 'https://web.facebook.com'].includes(origin) || !sessionId || data?.type !== 'WA_EMBEDDED_SIGNUP') return Promise.resolve({ ignored: true });
      return call('signup/event', { sessionId, event: data.event, wabaId: data.data?.waba_id || null, phoneId: data.data?.phone_number_id || null });
    },
    select(phoneId) { return call('signup/' + sessionId + '/select-phone', { phoneId }); }
  };
}

export function bindWhatsappConnect({ button, status, phones, isAdmin, token, loadOrigin, openSdk, fetchImpl = globalThis.fetch }) {
  if (!button || !status) return;
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      const decision = prepareConnect({ origin: readInboxOrigin(await loadOrigin()), isAdmin: !!isAdmin() });
      if (!decision.ok) { status.textContent = decision.message; phones?.replaceChildren(); return; }
      const call = async (path, body) => {
        const response = await fetchImpl(decision.origin + '/api/whatsapp/' + path, {
          method: body ? 'POST' : 'GET',
          headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' },
          ...(body ? { body: JSON.stringify(body) } : {})
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw Error(payload.error || ('HTTP ' + response.status));
        return payload;
      };
      const config = await call('signup/config');
      if (!config.configured || !config.appId || !config.configId) {
        status.textContent = 'Embedded Signup no está configurado en el servidor. El número no se modifica.';
        return;
      }
      if (typeof openSdk !== 'function') {
        status.textContent = 'El SDK de Meta no está disponible en esta pantalla. El número no se modifica.';
        return;
      }
      const flow = controllerFor(call);
      const show = view => {
        if (!view || view.ignored) return;
        status.textContent = stateText(view);
        if (!phones) return;
        phones.replaceChildren();
        if (view.state !== 'PHONE_SELECTION_REQUIRED') return;
        for (const phone of view.phones || []) {
          const choice = document.createElement('button');
          choice.type = 'button';
          choice.textContent = phone.label || phone.id;
          choice.addEventListener('click', () => flow.select(phone.id).then(show).catch(error => { status.textContent = error.message; }));
          phones.append(choice);
        }
      };
      show(await flow.begin(deliver => openSdk({
        appId: config.appId,
        version: config.version,
        configId: config.configId,
        onCode: deliver,
        onEvent: (origin, data) => flow.event(origin, data).then(show).catch(error => { status.textContent = error.message; })
      })));
    } catch (error) {
      status.textContent = error.message || 'No se pudo conectar. El número no se modifica.';
    } finally {
      button.disabled = false;
    }
  });
}
