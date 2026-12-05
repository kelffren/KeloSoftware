// Test helpers: valid manifest factory.
export function manifest(overrides = {}) {
  return {
    id: 'test.echo',
    name: 'Echo de prueba',
    description: 'Devuelve el texto recibido para pruebas del motor.',
    category: 'test',
    version: '1.0.0',
    input: { type: 'object', required: ['text'], properties: { text: { type: 'string', maxLength: 100 } }, additionalProperties: false },
    output: { type: 'object', required: ['text'], properties: { text: { type: 'string' } } },
    dependencies: [],
    permissions: [],
    cost: { tier: 'free' },
    resources: { timeoutMs: 1000 },
    status: 'stable',
    entry: 'packages/kelo-core/test/fixtures/echo.impl.js',
    load: () => import('./fixtures/echo.impl.js'),
    tests: ['packages/kelo-core/test/engine.test.mjs'],
    compat: { platforms: ['node', 'browser'], core: '^0.1' },
    effects: 'none',
    idempotent: true,
    ...overrides,
  };
}
export const delay = (ms) => new Promise(r => setTimeout(r, ms));
