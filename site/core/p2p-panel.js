import {P2PEngine} from './p2p-engine.js';
import {createReceiveSink} from './p2p-transfer.js';

export function mountP2PPanel({button, request, isAllowed, openRemote, ownerId}) {
  const dialog = document.createElement('dialog');
  dialog.className = 'p2p-panel'; dialog.setAttribute('aria-label', 'KELO P2P');
  dialog.innerHTML = `<header><div><small>INFRAESTRUCTURA PRIVADA · PILOTO</small><h1>KELO P2P</h1></div><button data-close>Cerrar</button></header>
    <p>Abre KELO Business OS e inicia sesión como propietario en ambos dispositivos. Los archivos viajan por WebRTC; Render solo intercambia señalización.</p>
    <p data-status role="status">Desconectado</p><p data-error role="alert"></p>
    <section><h2>Vincular dispositivo</h2><button data-create>Crear código temporal</button><output data-code></output>
    <form data-join><label>ID de sesión<input name="sessionId" required pattern="[a-f0-9]{16}" autocomplete="off"></label><label>Código de un solo uso<input name="code" required maxlength="9" autocomplete="off" autocapitalize="characters"></label><button>Conectar</button></form></section>
    <section><h2>Dispositivo vinculado</h2><p data-device>No hay una sesión vinculada.</p>
    <p data-safety></p><button data-verify disabled>Los códigos coinciden en ambos dispositivos</button>
    <label>Nombre del dispositivo de confianza<input data-device-name maxlength="80" placeholder="Mi iPhone / Mi PC"></label><button data-trust>Recordar identidad verificada</button><button data-devices>Ver dispositivos de confianza</button><div data-device-list></div><p>La confianza se guarda en este navegador. Cada conexión sigue requiriendo un código temporal y la sesión del propietario. La disponibilidad de equipos desconectados es desconocida.</p>
    <div class="p2p-actions"><button data-reconnect>Reconectar</button><button data-end>Desconectar</button><button data-revoke>Revocar acceso</button><button data-remote>Acceder a KELO Remote</button></div></section>
    <section><h2>KELO Transfer</h2><p>Mantén Safari abierto. Cada recepción requiere permiso y espacio local. Hasta 2 GiB por archivo; no se promete ejecución en segundo plano ni recuperación tras cerrar la página.</p>
    <label>Transferir archivos<input data-files type="file" multiple disabled></label><div data-transfers></div></section>
    <details><summary>KELO P2P Diagnostics</summary><p data-route>Ruta sin comprobar</p><pre data-metrics>Sin estadísticas</pre><button data-evidence>Descargar diagnóstico</button><p>Pérdida SCTP y CPU: no disponibles cuando el navegador no las expone. Los bytes ICE incluyen sobrecarga del transporte. Un candidato host puede usar LAN o VPN.</p></details>
    <details><summary>LAN sin Render · intercambio manual avanzado</summary><p>En una página HTTPS ya cargada, intercambia las descripciones por un canal local de confianza. Este modo no utiliza STUN. El navegador no permite explorar dispositivos mediante UDP multicast.</p><button data-local-offer>Crear oferta local</button><textarea data-local aria-label="Descripción local" rows="5"></textarea><button data-local-answer>Aceptar oferta y crear respuesta</button><button data-local-finish>Aplicar respuesta</button></details>`;
  document.body.append(dialog);
  const $ = selector => dialog.querySelector(selector), rows = new Map(), sinks = new Map(), urls = new Set();
  const labels = {waiting: 'Esperando dispositivo', connecting: 'Intentando conectar', connected: 'Conectado · identidad confirmada',
    'verify-peer': 'Canal abierto · compara la identidad', disconnected: 'Desconectado', reconnecting: 'Reconectando',
    'nat-error': 'Error de NAT Traversal / ruta no disponible', 'signaling-error': 'Señalización no disponible'};
  const transferLabels = {offered: 'Pendiente de permiso', sending: 'Enviando', receiving: 'Recibiendo', complete: 'Completado', cancelled: 'Cancelado', rejected: 'Rechazado', paused: 'En pausa', interrupted: 'Interrumpido', waiting: 'Esperando reanudación'};
  const run = fn => async event => {
    event?.preventDefault(); $('[data-error]').textContent = '';
    try { if (!isAllowed()) throw Error('Inicia sesión como propietario; desactiva el modo demo.'); await fn(event); }
    catch (error) { $('[data-error]').textContent = error.message; }
  };
  const engine = new P2PEngine({request, ownerId,
    onStatus(s) {
      $('[data-status]').textContent = (labels[s.state] || s.state) + (s.reason ? ' · ' + s.reason : '');
      $('[data-device]').textContent = s.sessionId ? 'Sesión ' + s.sessionId + ' · ' + s.role + (s.peerId ? ' · Dispositivo ' + s.peerId.slice(0, 16) : '') : 'Sin sesión vinculada';
      $('[data-safety]').textContent = s.safetyCode ? 'Compara este código por voz o en la pantalla del otro dispositivo: ' + s.safetyCode : '';
      $('[data-verify]').disabled = !s.safetyCode || s.verified;
      $('[data-files]').disabled = !s.verified;
      $('[data-revoke]').disabled = s.role !== 'host' || s.state === 'disconnected';
      if (s.state !== 'waiting') $('[data-code]').textContent = '';
    },
    onMetrics(m) {
      $('[data-route]').textContent = ({'direct-host': 'Conexión directa entre candidatos locales (LAN/VPN por confirmar)', 'direct-internet': 'Conexión P2P por Internet', relay: 'Conexión mediante relay', unknown: 'Ruta sin comprobar'})[m.route];
      $('[data-metrics]').textContent = JSON.stringify(m, null, 2);
    },
    onTransfer(item) {
      let row = rows.get(item.id);
      if (!row) {
        row = document.createElement('article'); row.innerHTML = '<strong></strong><p></p><progress max="1"></progress><div class="p2p-actions"></div>';
        rows.set(item.id, row); $('[data-transfers]').append(row);
        const actions = row.querySelector('div');
        const action = (label, fn, kind) => { const b = document.createElement('button'); b.textContent = label; b.dataset.kind = kind; b.onclick = run(fn); actions.append(b); };
        if (item.direction === 'receive') {
          action('Aceptar y guardar localmente', async () => {
            if (!engine.verified) throw Error('Compara y confirma primero la identidad.');
            const sink = await createReceiveSink(item);
            try { await engine.receiveFile(item.id, sink); sinks.set(item.id, sink); } catch (e) { await sink.abort(); throw e; }
          }, 'accept');
          action('Rechazar', () => engine.transfer.reject(item.id), 'reject');
        }
        action('Pausar', () => engine.transfer.pause(item.id), 'pause');
        action('Reanudar', () => engine.transfer.resume(item.id), 'resume');
        action('Cancelar', () => engine.transfer.cancel(item.id), 'cancel');
        if (item.direction === 'receive') {
          action('Guardar en Archivos / Descargar', async () => {
            const file = await sinks.get(item.id).file();
            const url = URL.createObjectURL(file); urls.add(url);
            const a = document.createElement('a'); a.href = url; a.download = item.name.replace(/[\\/\x00-\x1f]/g, '_'); a.click();
            setTimeout(() => { URL.revokeObjectURL(url); urls.delete(url); }, 60000);
          }, 'download');
          action('Eliminar copia local', async () => { await sinks.get(item.id).remove(); sinks.delete(item.id); row.remove(); }, 'remove');
        }
      }
      row.querySelector('strong').textContent = item.name;
      row.querySelector('p').textContent = `${item.direction === 'send' ? 'Envío' : 'Recepción'} · ${transferLabels[item.state] || item.state} · ${(item.offset / 1e6).toFixed(2)} / ${(item.size / 1e6).toFixed(2)} MB · ${item.speedMBps.toFixed(2)} MB/s · ${item.etaSeconds == null ? '—' : Math.ceil(item.etaSeconds) + ' s'}${item.error ? ' · ' + item.error : ''}`;
      row.querySelector('progress').value = item.size ? item.offset / item.size : item.state === 'complete' ? 1 : 0;
      for (const b of row.querySelectorAll('button')) {
        const kind = b.dataset.kind;
        b.hidden = ['accept', 'reject'].includes(kind) ? item.state !== 'offered' : ['download', 'remove'].includes(kind) ? item.state !== 'complete' : ['complete', 'cancelled', 'rejected', 'offered'].includes(item.state);
      }
    }
  });
  button.onclick = run(() => dialog.showModal());
  $('[data-close]').onclick = () => dialog.close();
  $('[data-create]').onclick = run(async () => { const pair = await engine.pairDevice(); $('[data-code]').textContent = 'ID: ' + pair.sessionId + ' · Código: ' + pair.code; });
  $('[data-join]').onsubmit = run(async e => { const form = e.target; await engine.connectDevice(Object.fromEntries(new FormData(form))); form.reset(); });
  $('[data-verify]').onclick = run(() => engine.verifyPeer());
  async function devices() {
    const list = $('[data-device-list]'); list.replaceChildren();
    const known = await engine.discoverDevices();
    if (!known.length) list.textContent = 'Todavía no hay identidades de confianza guardadas.';
    for (const device of known) {
      const row = document.createElement('p'), revoke = document.createElement('button');
      row.append(document.createTextNode(`${device.name || device.id.slice(0, 16)} · ${device.connected ? 'Conectado' : 'Disponibilidad desconocida'} `));
      revoke.textContent = 'Revocar confianza'; revoke.onclick = run(async () => { await engine.forgetDevice(device.id); await devices(); });
      row.append(revoke); list.append(row);
    }
  }
  $('[data-trust]').onclick = run(async () => { await engine.trustDevice($('[data-device-name]').value || 'Mi dispositivo'); await devices(); });
  $('[data-devices]').onclick = run(devices);
  $('[data-reconnect]').onclick = run(async () => {
    await engine.reconnect();
    if (engine.pc?.connectionState === 'connected') for (const item of engine.transfer?.items.values() || [])
      if (item.state === 'interrupted') engine.transfer.resume(item.id);
  });
  $('[data-end]').onclick = run(() => engine.disconnectDevice());
  $('[data-revoke]').onclick = run(() => engine.revokeDevice());
  $('[data-remote]').onclick = run(() => { dialog.close(); openRemote(); });
  $('[data-files]').onchange = run(async e => { for (const file of e.target.files) await engine.sendFile(file); e.target.value = ''; });
  $('[data-local-offer]').onclick = run(async () => { $('[data-local]').value = JSON.stringify(await engine.createLocalOffer()); });
  $('[data-local-answer]').onclick = run(async () => { $('[data-local]').value = JSON.stringify(await engine.acceptLocalOffer(JSON.parse($('[data-local]').value))); });
  $('[data-local-finish]').onclick = run(() => engine.acceptLocalAnswer(JSON.parse($('[data-local]').value)));
  $('[data-evidence]').onclick = () => {
    const data = {at: new Date().toISOString(), status: engine.state, metrics: engine.getConnectionMetrics(), physicalValidation: 'not-certified-by-client'};
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'}));
    const a = document.createElement('a'); a.href = url; a.download = 'kelo-p2p-diagnostics.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return {engine, reset() {
    engine.disconnectDevice('logout-or-mode-change'); dialog.close(); $('[data-code]').textContent = ''; $('[data-join]').reset();
    $('[data-device-list]').replaceChildren(); $('[data-device-name]').value = '';
    for (const url of urls) URL.revokeObjectURL(url); urls.clear();
    for (const sink of sinks.values()) sink.abort().catch(() => {}); sinks.clear(); rows.clear(); $('[data-transfers]').replaceChildren();
  }};
}
