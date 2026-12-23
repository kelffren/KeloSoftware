import test from 'node:test';
import assert from 'node:assert/strict';
import { parseClick, summarizeClicks, mountLinkClicks } from '../src/link-clicks/clicks.mjs';

test('parseClick acepta solo la lista blanca y sanea ref/host', () => {
  assert.deepEqual(parseClick('{"link":"libro","ref":"IG"}', 'https://www.instagram.com/p/x'),
    { link: 'libro', ref: 'ig', ref_host: 'www.instagram.com' });
  assert.equal(parseClick({ link: 'otro' }), null);
  assert.deepEqual(parseClick({ link: 'libro-gratis', ref: 'landing_view:el-codigo-del-ingles|src:directo' }),
    { link: 'libro-gratis', ref: 'landing_view:el-codigo-del-ingles|src:directo', ref_host: '' });
  assert.equal(parseClick('no-json'), null);
  assert.deepEqual(parseClick({ link: '100', ref: 'con espacios y <script>' }),
    { link: '100', ref: '', ref_host: '' });
});

test('summarizeClicks cuenta total, 7 y 30 días por enlace', () => {
  const now = Date.parse('2026-12-11T20:00:00Z');
  const rows = [
    { link: 'libro', created_at: '2026-12-11T19:00:00Z' },
    { link: 'libro', created_at: '2026-11-20T19:00:00Z' },
    { link: '100', created_at: '2026-10-01T19:00:00Z' },
    { link: 'spam', created_at: '2026-12-11T19:00:00Z' },
  ];
  assert.deepEqual(summarizeClicks(rows, now), {
    libro: { total: 2, last7d: 1, last30d: 2 },
    '100': { total: 1, last7d: 0, last30d: 0 },
    'libro-gratis': { total: 0, last7d: 0, last30d: 0 },
  });
});

test('endpoint registra y degrada sin tabla (stored:false, ok:true)', async () => {
  const routes = {};
  const app = { post: (p, h) => { routes[p] = h; } };
  let inserted = null;
  mountLinkClicks(app, { insert: async c => { inserted = c; }, fetchCounts: async () => ({}), log: () => {} });
  const mk = body => ({
    body, ip: '1.2.3.4', get: h => (h === 'referer' ? 'https://facebook.com/x' : ''),
    async *[Symbol.asyncIterator]() {},
  });
  const res = () => ({ code: 200, data: null, set() {}, status(c) { this.code = c; return this; }, json(d) { this.data = d; return this; } });
  let s = res(); await routes['/links/click'](mk({ link: 'libro', ref: 'fb' }), s);
  assert.deepEqual(s.data, { ok: true, stored: true });
  assert.deepEqual(inserted, { link: 'libro', ref: 'fb', ref_host: 'facebook.com' });
  s = res(); await routes['/links/click'](mk({ link: 'malo' }), s);
  assert.equal(s.code, 400);
  const routes2 = {}; const app2 = { post: (p, h) => { routes2[p] = h; } };
  mountLinkClicks(app2, { insert: async () => { throw Error('link_clicks 404'); }, fetchCounts: async () => { throw Error('x'); }, log: () => {} });
  s = res(); await routes2['/links/click'](mk({ link: '100' }), s);
  assert.deepEqual(s.data, { ok: true, stored: false });
});
