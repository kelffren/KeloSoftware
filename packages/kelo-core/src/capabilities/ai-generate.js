// ai.generate: text generation through swappable provider adapters (see providers.js). No keys, no paid deps here.
import { defineCapability } from '../manifest.js';

export const aiGenerate = defineCapability({
  id: 'ai.generate',
  name: 'Generar texto con IA',
  description: 'Genera texto a partir de un prompt usando el proveedor disponible (local u OpenAI-compatible) con fallback automático.',
  category: 'ai',
  version: '1.0.0',
  input: {
    type: 'object',
    required: ['prompt'],
    additionalProperties: false,
    properties: {
      prompt: { type: 'string', minLength: 1, maxLength: 20000 },
      system: { type: 'string', maxLength: 4000 },
      maxTokens: { type: 'integer', minimum: 1, maximum: 4096 },
      provider: { type: 'string', maxLength: 64 },
    },
  },
  output: { type: 'object', required: ['text', 'provider'], properties: { text: { type: 'string' }, provider: { type: 'string' }, model: { type: 'string' } } },
  dependencies: [],
  permissions: ['ai:generate'],
  cost: { tier: 'free' },
  resources: { timeoutMs: 60000, network: true },
  status: 'beta',
  entry: 'packages/kelo-core/src/capabilities/ai-generate.impl.js',
  load: () => import('./ai-generate.impl.js'),
  providers: ['local-template', 'openai-compatible'],
  tests: ['packages/kelo-core/test/providers.test.mjs'],
  compat: { platforms: ['browser', 'node'], core: '^0.1' },
  effects: 'none',
  idempotent: true,
  retry: { attempts: 1, backoffMs: 200 },
  tags: ['texto', 'llm', 'prompt', 'copy', 'generate'],
});
