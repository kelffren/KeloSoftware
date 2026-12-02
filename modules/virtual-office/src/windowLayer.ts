/** Layer order of floating windows. Windows live in one band [LAYER_FLOOR, LAYER_CEIL]: above the office scene and HUD
    (their z-index is <= 80) and below the dock and the drag guides (2147482999+), so no window can cover a critical control. */
export const LAYER_FLOOR = 1000;
export const LAYER_CEIL = 60000;
export const LAYER_START = 2000;

export type LayerAction = 'front' | 'back';
export const clampLayer = (z: number) => Math.max(LAYER_FLOOR, Math.min(LAYER_CEIL, Math.round(z)));
export function dispatchWindowLayer(id: string, action: LayerAction) {
  window.dispatchEvent(new CustomEvent('kelo-window', { detail: { id, action } }));
}
