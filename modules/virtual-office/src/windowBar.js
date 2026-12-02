/** Size of a floating window while it is minimized to its title bar. Only used by windows that opt in with minimizedBar.
    The window keeps its x/y; only the visible size shrinks, and the content stays mounted (hidden), so players keep their state. */
export const BAR_HEIGHT = 44;
export const BAR_MAX_WIDTH = 280;

export function barSize(g) {
  return { w: Math.max(160, Math.min(g.w, BAR_MAX_WIDTH)), h: BAR_HEIGHT };
}

/** The size the window really shows: the bar when minimized into one, otherwise its saved geometry. */
export function shownSize(g, bar) {
  return bar ? barSize(g) : { w: g.w, h: g.h };
}
