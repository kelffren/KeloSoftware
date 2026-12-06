// Dark Connect login: real connection state, social buttons only when really configured, markup contract with app.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readAuthSettings, socialToShow, oauthUrl, SOCIAL_PROVIDERS, OAUTH_RETURN_READY } from '../site/core/login-connection.js';

const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const welcome = html.slice(html.indexOf('<section id="welcome"'), html.indexOf('</section>', html.indexOf('<section id="welcome"')) + 10);

test('Supabase pill state comes from a real response', async () => {
  const ok = await readAuthSettings({ fetchImpl: async () => ({ ok: true, json: async () => ({ external: { google: true, apple: false } }) }) });
  assert.deepEqual(ok, { state: 'online', external: { google: true, apple: false } });
  assert.equal((await readAuthSettings({ fetchImpl: async () => ({ ok: false }) })).state, 'offline');
  assert.equal((await readAuthSettings({ fetchImpl: async () => { throw new TypeError('network'); } })).state, 'offline');
  assert.deepEqual((await readAuthSettings({ fetchImpl: async () => ({ ok: true, json: async () => [] }) })).external, {});
});
test('social buttons: only enabled providers, and only once OAuth returns are handled', () => {
  assert.equal(OAUTH_RETURN_READY, false);
  assert.deepEqual(socialToShow({ google: true, apple: true, azure: true }), []);
  assert.deepEqual(socialToShow({ google: true, apple: false }, true), ['google']);
  assert.deepEqual(socialToShow({}, true), []);
  assert.deepEqual(SOCIAL_PROVIDERS, ['apple', 'google', 'azure']);
  assert.match(oauthUrl('google', 'https://k.test/'), /\/auth\/v1\/authorize\?provider=google&redirect_to=https%3A%2F%2Fk.test%2F$/);
});
test('login markup keeps every id app.js and live.js rely on, all text is real DOM', () => {
  for (const id of ['id="login"', 'id="email"', 'id="key"', 'id="remember"', 'class="primary"', 'data-practice', 'id="dcConn"', 'id="dcFooter"', 'id="dcSocial"', 'id="dcEye"'])
    assert.ok(welcome.includes(id), id);
  for (const text of ['THE BUSINESS EXPERIENCE / 01', 'Control absoluto.', 'Una sola plataforma.', 'Gestiona conversaciones, clientes y operaciones desde un único espacio.',
    'Acceso al equipo', 'Usuario, teléfono o correo', 'Clave de acceso', 'Entrar →', 'Recordarme en este dispositivo', 'o continuar con', 'Probar demo sin iniciar sesión', 'BUSINESS OS', 'Supabase'])
    assert.ok(welcome.includes(text), text);
  assert.ok(!/<img/i.test(welcome), 'no image carries UI');
  assert.match(welcome, /id="dcSocial" hidden/);
});
