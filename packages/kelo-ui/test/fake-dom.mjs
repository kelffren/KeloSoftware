// Minimal DOM double: just enough for the DOM builders (createElement/NS, text, attributes, style, children, classList).
class Node_ {
  constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this.style = { setProperty: (k, v) => { this.style[k] = v; } }; this.dataset = {}; this._text = ''; this.className = ''; }
  get classList() { const self = this; return { add: (...c) => { self.className = [...new Set([...self.className.split(' ').filter(Boolean), ...c])].join(' '); }, contains: c => self.className.split(' ').includes(c) }; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  append(...nodes) { for (const n of nodes) this.children.push(typeof n === 'string' ? Object.assign(new Node_('#text'), { _text: n }) : n); }
  appendChild(n) { this.append(n); return n; }
  set textContent(v) { this._text = String(v); this.children = []; }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  find(pred, out = []) { if (pred(this)) out.push(this); for (const c of this.children) c.find?.(pred, out); return out; }
}
export const fakeDoc = {
  createElement: tag => new Node_(tag),
  createElementNS: (_ns, tag) => new Node_(tag),
  createTextNode: text => Object.assign(new Node_('#text'), { _text: String(text) }),
};
