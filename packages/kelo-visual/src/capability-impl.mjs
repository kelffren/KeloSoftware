// Implementación perezosa de las capacidades visuales. Solo metadatos: no devuelve markup enorme.
import { getAssetLicense, listVisualAssets } from './index.js';

/** Lista o resuelve un recurso por id. Sin id, devuelve los identificadores (el markup sigue perezoso). */
export async function run(params) {
  if (params?.id) return getAssetLicense(params.id);
  const q = (params?.query || '').toLowerCase();
  const items = listVisualAssets().filter(id => !q || id.includes(q));
  return { total: items.length, items };
}
export const license = {
  run(params) {
    if (!params?.id) throw new Error('id requerido');
    return getAssetLicense(params.id);
  },
};
