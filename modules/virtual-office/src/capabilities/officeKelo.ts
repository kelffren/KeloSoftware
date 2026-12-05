// Creates the office's KELO engine instance (one per App mount; no module-level instance).
import { createKelo, type Kelo } from '../../../../packages/kelo-core/src/index.js';
import { OFFICE_CAPABILITIES } from './manifests.ts';

export const OFFICE_PERMISSIONS = ['net:radio-browser', 'office:ui', 'office:audio'];

export function createOfficeKelo(options: { logger?: (event: unknown) => void } = {}): Kelo {
  const kelo = createKelo({ concurrency: 4, maxQueue: 50, moduleCacheSize: 16, defaultPermissions: OFFICE_PERMISSIONS, logger: options.logger });
  const { rejected } = kelo.register(OFFICE_CAPABILITIES);
  if (rejected.length) console.warn('[kelo] capabilities rejected', rejected);
  return kelo;
}
