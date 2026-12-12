'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { lanIpsFrom } = require('../src/lib');

const v4 = (address, internal = false) => ({ address, family: 'IPv4', internal });

// Caso real del fundador (2026-12-12): Windows listó primero una
// 169.254.x.x (APIPA) y el QR apuntaba ahí; el iPhone no entraba.
test('lanIpsFrom: excluye 169.254 y deja la LAN real primera (QR)', () => {
  const ifs = { Ethernet: [v4('169.254.10.20')], WiFi: [v4('192.168.1.50')] };
  assert.deepEqual(lanIpsFrom(ifs), ['192.168.1.50']);
});

test('lanIpsFrom: prefiere 192.168, luego 10, luego 172.16-31, luego el resto', () => {
  const ifs = { a: [v4('172.20.0.5'), v4('8.8.4.4')], b: [v4('10.0.0.7'), v4('192.168.0.2')] };
  assert.deepEqual(lanIpsFrom(ifs), ['192.168.0.2', '10.0.0.7', '172.20.0.5', '8.8.4.4']);
});

test('lanIpsFrom: solo APIPA devuelve vacío; ignora internas, IPv6 y duplicadas', () => {
  assert.deepEqual(lanIpsFrom({ a: [v4('169.254.1.1')] }), []);
  const ifs = {
    lo: [v4('127.0.0.1', true)],
    WiFi: [v4('192.168.1.50'), v4('192.168.1.50'),
      { address: 'fe80::1', family: 'IPv6', internal: false }],
  };
  assert.deepEqual(lanIpsFrom(ifs), ['192.168.1.50']);
  assert.deepEqual(lanIpsFrom({}), []);
  assert.deepEqual(lanIpsFrom(undefined), []);
});
