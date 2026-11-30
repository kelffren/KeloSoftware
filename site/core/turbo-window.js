// Fixed row geometry keeps the scroll range stable before any row is mounted.
export function windowList(host, rowHeight = 56) {
  let items = [], draw, frame = 0, first = -1, last = -1;
  const surface = document.createElement('div');
  host.style.maxHeight = 'min(65vh, 720px)';
  host.style.overflowY = 'auto';
  surface.style.position = 'relative';
  function paint() {
    frame = 0;
    const start = Math.max(0, Math.floor(host.scrollTop / rowHeight) - 4);
    const end = Math.min(items.length, Math.ceil((host.scrollTop + (host.clientHeight || 560)) / rowHeight) + 4);
    if (start === first && end === last) return;
    first = start; last = end;
    const focused = surface.contains(document.activeElement) ? document.activeElement.closest('[data-list-index]') : null;
    const fragment = document.createDocumentFragment();
    for (let index = start; index < end; index++) {
      const row = draw(items[index]);
      row.dataset.listIndex = index;
      row.style.cssText += ';position:absolute;inset-inline:0;box-sizing:border-box;margin:0;width:100%;height:' + rowHeight + 'px;top:' + index * rowHeight + 'px;overflow:hidden';
      fragment.append(row);
    }
    surface.replaceChildren(fragment);
    if (focused && focused.parentNode === null) surface.querySelector('[data-list-index="' + focused.dataset.listIndex + '"]')?.focus({preventScroll:true});
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(paint); }
  host.addEventListener('scroll', schedule, {passive:true});
  if (typeof ResizeObserver === 'function') new ResizeObserver(schedule).observe(host);
  host.addEventListener('keydown', event => {
    const at = Number(event.target.dataset.listIndex);
    if (!Number.isInteger(at)) return;
    const to = {ArrowDown:at+1, ArrowUp:at-1, End:items.length-1, Home:0}[event.key];
    if (to == null) return;
    event.preventDefault();
    const index = Math.max(0, Math.min(items.length-1, to));
    host.scrollTop = index * rowHeight;
    paint(); surface.querySelector('[data-list-index="' + index + '"]')?.focus();
  });
  return (rows, render, empty = '') => {
    items = rows; draw = render; first = last = -1;
    if (!rows.length) { surface.replaceChildren(); host.textContent = empty; return; }
    if (surface.parentNode !== host) host.replaceChildren(surface);
    surface.style.height = items.length * rowHeight + 'px';
    paint();
  };
}
