// Implementation of ai.generate: delegates to the provider router injected by the engine.
import { ERROR_CODES, KeloError } from '../errors.js';

export async function run(params, ctx) {
  if (!ctx.providers) throw new KeloError(ERROR_CODES.NO_PROVIDER, 'engine created without a provider router', { retryable: false });
  const { provider, ...rest } = params;
  return ctx.providers.call(rest, { prefer: provider });
}
