// KeloResponsiveLogin — phone / tablet / desktop layout flags, safe areas and the on-screen keyboard.
//  • data-kc-layout = phone | tablet | desktop (CSS picks portrait or wide art and the column layout).
//  • --kc-vvh = visualViewport height in px; data-kc-keyboard = '1' while the iOS/Android keyboard covers the page,
//    and the focused field is scrolled into the visible part.
//  • data-kc-standalone = '1' when running as an installed PWA (status bar overlaps → safe-area padding in CSS).

/** Layout for a viewport size (pure; tested). */
export function layoutFor(width, height) {
  if (width >= 1024 && width / height >= 1.15) return 'desktop';
  if (width >= 700) return 'tablet';
  return 'phone';
}
/** True when the visual viewport is much shorter than the layout viewport → a keyboard is open (pure; tested). */
export const keyboardOpen = (visualHeight, layoutHeight) => visualHeight > 0 && visualHeight < layoutHeight * 0.75;

export function bindResponsive(root, { win = globalThis.window, doc = globalThis.document } = {}) {
  const vv = win.visualViewport;
  const update = () => {
    root.dataset.kcLayout = layoutFor(win.innerWidth, win.innerHeight);
    const h = vv?.height || win.innerHeight;
    root.style.setProperty('--kc-vvh', Math.round(h) + 'px');
    const open = keyboardOpen(h, win.innerHeight);
    root.dataset.kcKeyboard = open ? '1' : '0';
    if (open) { const f = doc.activeElement; if (f && root.contains(f) && f.scrollIntoView) f.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  };
  root.dataset.kcStandalone = (win.matchMedia?.('(display-mode: standalone)').matches || win.navigator?.standalone) ? '1' : '0';
  update();
  win.addEventListener('resize', update, { passive: true });
  vv?.addEventListener('resize', update, { passive: true });
  return { update, stop() { win.removeEventListener('resize', update); vv?.removeEventListener('resize', update); } };
}
