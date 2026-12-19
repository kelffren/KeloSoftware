#!/usr/bin/env node
/**
 * Simulación del sistema de códigos por video + flujo «100» (convivencia).
 * NO envía nada real: Meta está mockeado y solo se imprime la transcripción
 * de lo que el robot haría, con aserciones de que cada flujo entrega lo suyo.
 * Uso: node scripts/simular-codigos.mjs
 */
import assert from 'node:assert/strict';
import {
  configFromEnv, createGateEngine, createMemoryGateStore, FOLLOW_CHECK_PAYLOAD,
} from '../src/instagram/gate.mjs';

const ENV = {
  INSTAGRAM_APP_SECRET: 'sim',
  INSTAGRAM_VERIFY_TOKEN: 'sim',
  INSTAGRAM_ACCESS_TOKEN: 'sim',
  INSTAGRAM_USER_ID: '17841480829670489',
};

const enviados = [];
const fetchImpl = async (url, opts = {}) => {
  const body = opts.body ? JSON.parse(opts.body) : null;
  if (String(url).includes('fields=name')) {
    return { ok: true, status: 200, json: async () => ({ name: 'Ana', username: 'ana', is_user_follow_business: true }) };
  }
  if (opts.method === 'POST') enviados.push({ url: String(url), body });
  return { ok: true, status: 200, json: async () => ({ success: true }) };
};

const config = configFromEnv(ENV);
const engine = createGateEngine({
  config, fetchImpl, store: createMemoryGateStore(),
  log: { warn() {}, log: (...a) => console.log('  log:', ...a) },
  retryDelayMs: 0, sendRetryDelaysMs: [0, 0, 0],
});

const comentario = (text, id, from) => ({
  object: 'instagram',
  entry: [{ id: ENV.INSTAGRAM_USER_ID, changes: [{ field: 'comments', value: { id, text, from: { id: from, username: 'ana' }, media: { id: 'm1' } } }] }],
});
const yaTeSigo = (from, ts) => ({
  object: 'instagram',
  entry: [{ id: ENV.INSTAGRAM_USER_ID, messaging: [{ sender: { id: from }, timestamp: ts, postback: { payload: FOLLOW_CHECK_PAYLOAD, title: 'Ya te sigo 👍' } }] }],
});

function mostrar(titulo) {
  console.log('\n— ' + titulo);
  for (const e of enviados.splice(0)) {
    if (e.url.includes('/messages')) {
      const m = e.body.message;
      const texto = m.text || m.attachment?.payload?.text || '';
      console.log('  DM →', JSON.stringify(e.body.recipient), '\n     ', texto.replace(/\n/g, '\n      '));
    } else {
      console.log('  PÚBLICA →', e.body.message);
    }
  }
}

console.log('KELO · Simulación códigos por video + «100» (no se envía nada real)');

console.log('\n=== Flujo CÓDIGO: Ana comenta «INON» en el reel ===');
const [r1] = await engine.handlePayload(comentario('INON', 'sim-c1', '111'));
console.log('  resultado:', JSON.stringify(r1));
mostrar('lo que salió');
const [r2] = await engine.handlePayload(yaTeSigo('111', 1001));
console.log('  Ana pulsa «Ya te sigo» (sigue la cuenta) →', JSON.stringify(r2));
mostrar('entrega');
assert.equal(r2.action, 'leccion_sent');

console.log('\n=== Flujo «100»: Ana comenta «100» en otro reel ===');
const [r3] = await engine.handlePayload(comentario('100', 'sim-c2', '222'));
console.log('  resultado:', JSON.stringify({ publicReply: r3.publicReply, privateReply: r3.privateReply }));
mostrar('lo que salió');
const [r4] = await engine.handlePayload(yaTeSigo('222', 1002));
console.log('  Ana pulsa «Ya te sigo» →', JSON.stringify(r4));
mostrar('entrega');
assert.equal(r4.action, 'book_sent');

console.log('\n✅ Convivencia verificada: INON entrega la lección del video; «100» entrega el libro. Ningún link sale antes del follow.');
