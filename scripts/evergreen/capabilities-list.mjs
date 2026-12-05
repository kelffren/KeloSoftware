// Single list of every capability manifest in the repo (core + modules). Add new catalogs here.
import { aiGenerate } from '../../packages/kelo-core/src/index.js';
import { OFFICE_CAPABILITIES } from '../../modules/virtual-office/src/capabilities/manifests.ts';

import { ACADEMY_CAPABILITIES } from '../../modules/academy/capabilities.mjs';
import { VISUAL_CAPABILITIES } from '../../packages/kelo-visual/src/capabilities.mjs';

export const ALL_CAPABILITIES = [aiGenerate, ...OFFICE_CAPABILITIES, ...ACADEMY_CAPABILITIES, ...VISUAL_CAPABILITIES];
