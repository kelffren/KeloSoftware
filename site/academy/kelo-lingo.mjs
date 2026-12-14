// Academy tab «KeloLingo». KeloLingo v3 is its own page (site/lingo/main.mjs).
// It is not a library anymore: ui.mjs was removed. The tab shows that page.
export function lingoScreen(box) {
  const host = document.createElement('div');
  host.className = 'kl-embed';
  const frame = document.createElement('iframe');
  frame.className = 'knw-frame is-lingo';
  frame.src = '../lingo/?embed=1';
  frame.title = 'KeloLingo';
  host.append(frame);
  box.append(host);
}
