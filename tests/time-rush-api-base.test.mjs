// Seguridad: ?rpgapi= / ?pvpapi= solo aceptan una lista blanca (evita enviar el token a un servidor ajeno).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEFAULT_API, validateApiOverride, resolveApiBase } from '../site/academy/time-rush/api-base.mjs';

const none = { warn() {} };

test('acepta el backend de Render, keloacademy.com (preparado) y localhost para desarrollo', () => {
  assert.equal(validateApiOverride('https://kelo-software-inbox.onrender.com'), 'https://kelo-software-inbox.onrender.com');
  assert.equal(validateApiOverride('https://kelo-software-inbox.onrender.com/'), 'https://kelo-software-inbox.onrender.com');
  assert.equal(validateApiOverride('https://keloacademy.com'), 'https://keloacademy.com');
  assert.equal(validateApiOverride('https://api.keloacademy.com'), 'https://api.keloacademy.com');
  assert.equal(validateApiOverride('http://localhost:8787'), 'http://localhost:8787');
  assert.equal(validateApiOverride('http://127.0.0.1:3000'), 'http://127.0.0.1:3000');
});

test('rechaza hosts ajenos y trucos de URL', () => {
  for (const bad of [
    'https://evil.example', 'http://evil.example', 'https://evil.example/',
    'https://kelo-software-inbox.onrender.com.evil.example',
    'https://keloacademy.com.evil.example',
    'https://evil.example/https://keloacademy.com',
    'https://keloacademy.com@evil.example', 'https://user:pw@keloacademy.com',
    'https://sub.keloacademy.com', 'http://keloacademy.com', 'http://kelo-software-inbox.onrender.com',
    'https://keloacademy.com/api', 'https://keloacademy.com?x=1', 'https://keloacademy.com:8443',
    'http://localhost.evil.example', 'javascript:alert(1)', '//evil.example', 'evil.example', '', null, undefined,
  ]) assert.equal(validateApiOverride(bad), null, String(bad));
});

test('resolveApiBase: sin parámetro o con override rechazado usa el servidor por defecto', () => {
  assert.equal(resolveApiBase('', 'rpgapi', none), DEFAULT_API);
  assert.equal(resolveApiBase('?rpgapi=https://evil.example', 'rpgapi', none), DEFAULT_API);
  assert.equal(resolveApiBase('?pvpapi=https://evil.example', 'pvpapi', none), DEFAULT_API);
  assert.equal(resolveApiBase('?pvpapi=http://localhost:8787', 'pvpapi', none), 'http://localhost:8787');
  let warned = 0;
  resolveApiBase('?rpgapi=https://evil.example', 'rpgapi', { warn: () => { warned++; } });
  assert.equal(warned, 1, 'avisa en consola cuando rechaza');
});

test('los clientes de Time Rush y RPG usan el módulo y ya no aceptan cualquier https://', () => {
  const rpg = readFileSync(new URL('../site/rpg/rpg.mjs', import.meta.url), 'utf8');
  const pvp = readFileSync(new URL('../site/academy/time-rush/pvp.mjs', import.meta.url), 'utf8');
  assert.ok(rpg.includes('resolveApiBase(') && rpg.includes('api-base.mjs'));
  assert.ok(pvp.includes('resolveApiBase(') && pvp.includes('api-base.mjs'));
  for (const src of [rpg, pvp]) assert.ok(!src.includes('^https:\\/\\/'), 'sin regex abierta /^https:\\/\\//');
});
