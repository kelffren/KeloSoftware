// Manifiestos Evergreen de la biblioteca visual. La implementación no se importa hasta ejecutar.
import { defineCapability } from '../../kelo-core/src/index.js';

const common = {
  category: 'visual', version: '1.0.0', dependencies: [], permissions: [],
  cost: { tier: 'free' }, resources: { timeoutMs: 1000 }, status: 'beta',
  entry: 'packages/kelo-visual/src/capability-impl.mjs', tests: ['tests/visual-extract.test.mjs'],
  compat: { platforms: ['browser', 'node'], core: '^0.1' }, effects: 'none', idempotent: true,
};
const text = { type: 'string' };

export const VISUAL_CAPABILITIES = [
  defineCapability({
    ...common,
    id: 'visual.asset.get',
    name: 'Resolver recurso visual',
    description: 'Devuelve la licencia y el identificador de un recurso autorizado, o lista los identificadores si no se pide uno. No carga el SVG hasta que la interfaz hace preload.',
    input: { type: 'object', properties: { id: text, query: text } },
    output: { type: 'object' },
    load: () => import('./capability-impl.mjs'),
  }),
  defineCapability({
    ...common,
    id: 'visual.license.get',
    name: 'Licencia de un recurso visual',
    description: 'Devuelve licencia, autorización, atribución, repositorio, commit y hash de un recurso del catálogo visual.',
    input: { type: 'object', required: ['id'], properties: { id: text } },
    output: { type: 'object', required: ['id', 'license', 'authorization'], properties: { id: text, license: text, authorization: text } },
    load: () => import('./capability-impl.mjs').then(mod => mod.license),
  }),
];
