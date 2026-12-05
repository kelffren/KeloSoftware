// Deterministic synthetic catalog generator for scale tests (not real tools).
const REAL = 'radio emisora musica video pdf documento imagen editar convertir buscar traducir resumir correo whatsapp cliente venta inventario factura pago calendario reunion chat mapa clima noticia perfume pedido entrega ruta reporte grafico tabla hoja audio voz subtitulo youtube tele navegador web archivo zip foto recortar comprimir firmar contrato'.split(' ');
const CATEGORIES = ['media', 'documents', 'ai', 'commerce', 'communication', 'office', 'data', 'web', 'images', 'audio', 'video', 'crm', 'finance', 'logistics', 'dev', 'security'];

export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }

export function vocabulary(size = 4000) {
  const words = [...REAL];
  const syll = ['ka', 'lo', 'ne', 'ri', 'to', 'ma', 'su', 'pe', 'di', 'zo', 'bra', 'quen', 'tor', 'vel', 'mix', 'gen'];
  const r = rng(7);
  while (words.length < size) words.push(syll[Math.floor(r() * 16)] + syll[Math.floor(r() * 16)] + syll[Math.floor(r() * 16)] + words.length.toString(36));
  return words;
}

const INPUT = Object.freeze({ type: 'object', required: ['text'], properties: { text: { type: 'string', maxLength: 1000 } }, additionalProperties: false });
const OUTPUT = Object.freeze({ type: 'object', required: ['text'], properties: { text: { type: 'string' } } });
const TESTS = Object.freeze(['packages/kelo-core/test/engine.test.mjs']);
const COMPAT = Object.freeze({ platforms: ['node', 'browser'], core: '^0.1' });
const COST = Object.freeze({ tier: 'free' });
const RES = Object.freeze({ timeoutMs: 5000 });
const NONE = Object.freeze([]);

/** i-th synthetic manifest. Schemas/arrays are shared objects (as a real catalog sharing contracts would). */
export function syntheticManifest(i, words, load) {
  const r = rng(i + 1);
  const pick = () => words[Math.floor(r() * words.length)];
  const cat = CATEGORIES[i % CATEGORIES.length];
  const verb = REAL[Math.floor(r() * REAL.length)];
  const desc = Array.from({ length: 12 }, pick).join(' ');
  return {
    id: `${cat}.${verb}-${i.toString(36)}`, name: `${verb} ${pick()} ${i}`, description: `Herramienta sintética: ${desc}.`, category: cat, version: `1.${i % 7}.0`,
    input: INPUT, output: OUTPUT, dependencies: NONE, permissions: NONE, cost: COST, resources: RES, status: 'stable',
    entry: 'synthetic', load, tests: TESTS, compat: COMPAT, effects: 'none', idempotent: true,
  };
}
export { CATEGORIES };
