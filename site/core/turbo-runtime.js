import { resourceBudget } from './turbo-resources.js';
import { installSessionGuard } from './turbo-session.js';
import { installDiagnostics } from './turbo-diagnostics.js';

// Static-only predictive loading. No CRM data, tokens or messages are persisted.
const root = new URL('../', import.meta.url);
const conn = navigator.connection;
const seen = new Set();
let last = Date.now(), running = false;
for (const event of ['pointerdown', 'keydown', 'input']) document.addEventListener(event, () => last = Date.now(), true);
const metrics = { bootMs: null, prefetched: 0, errors: 0, skipped: 0 };
window.addEventListener('load', () => { metrics.bootMs = Math.round(performance.now()); }, { once: true });

const freqKey = 'kelo-nav-freq';
function frequencies() {
  try { return JSON.parse(localStorage.getItem(freqKey) || '{}'); } catch { return {}; }
}
document.addEventListener('click', event => {
  const el = event.target.closest?.('[data-view], a[href]');
  if (!el) return;
  const key = el.dataset.view || el.getAttribute('href') || '';
  if (!el.closest('.enterprise-nav') || !key || key.length > 120) return;
  const freq = frequencies();
  freq[key] = (freq[key] || 0) + 1;
  try { localStorage.setItem(freqKey, JSON.stringify(freq)); } catch { /* ignore quota */ }
}, true);

function budget() {
  return resourceBudget({
    saveData: !!conn?.saveData,
    effectiveType: conn?.effectiveType || '4g',
    hidden: document.hidden,
    busy: Date.now() - last < 5000
  });
}

async function warm() {
  const plan = budget();
  if (running || !plan.prefetch || !navigator.onLine) { metrics.skipped++; return; }
  running = true;
  try {
    const nav = document.querySelector('#workspace:not([hidden]) .enterprise-nav');
    if (!nav) return;
    const freq = frequencies();
    if (nav.querySelector('[data-view="connect"]') && freq.connect && !seen.has('connect-module')) {
      const hint = document.createElement('link');
      hint.rel = 'modulepreload';
      hint.href = new URL('connect-preview/modules/connect/index.js',root).href;
      hint.onerror = () => { seen.delete('connect-module'); hint.remove(); };
      hint.onload = () => metrics.prefetched++;
      seen.add('connect-module');
      document.head.append(hint);
      return;
    }
    const links = [...nav.querySelectorAll('a[href]')].sort((a, b) => (freq[b.getAttribute('href')] || 0) - (freq[a.getAttribute('href')] || 0));
    for (const link of links) {
      const url = new URL(link.href);
      if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname) || seen.has(url.pathname)) continue;
      seen.add(url.pathname);
      const hint = document.createElement('link');
      hint.rel = 'prefetch';
      hint.href = url.href;
      hint.as = 'document';
      hint.onload = () => metrics.prefetched++;
      hint.onerror = () => { metrics.errors++; seen.delete(url.pathname); hint.remove(); };
      document.head.append(hint);
      break;
    }
  } finally { running = false; }
}
setInterval(warm, 15000);
window.addEventListener('online', warm);
window.keloTurboMetrics = () => ({ ...metrics, budget: budget() });

const optimized = new WeakSet();
const pendingImages = new Set();
let scheduled = false;
function flushImages() {
  scheduled = false;
  let count = 0;
  const plan = budget();
  for (const node of pendingImages) {
    pendingImages.delete(node);
    if (node.isConnected) optimize(node);
    if (++count >= plan.images) break;
  }
  if (pendingImages.size) scheduleImages();
}
function scheduleImages() {
  if (scheduled) return;
  scheduled = true;
  if ('requestIdleCallback' in window) requestIdleCallback(flushImages, { timeout: 1000 });
  else setTimeout(flushImages, 50);
}
function optimize(node) {
  const imgs = node instanceof HTMLImageElement ? [node] : node.querySelectorAll?.('img') || [];
  for (const img of imgs) {
    if (optimized.has(img) || img.closest('header,dialog') || img.src.startsWith('blob:') || img.src.startsWith('data:')) continue;
    optimized.add(img);
    img.decoding = 'async';
    if (img.getBoundingClientRect().top > innerHeight * 1.5 && !img.hasAttribute('loading')) img.loading = 'lazy';
  }
}
optimize(document);
const observer = new MutationObserver(records => {
  for (const record of records) for (const node of record.addedNodes) if (node.nodeType === 1) { pendingImages.add(node); scheduleImages(); }
});
observer.observe(document.body, { childList: true, subtree: true });
installSessionGuard();
installDiagnostics();

const profile = {longTasks:0, worstTaskMs:0, viewPaintMs:null};
const constrained = () => !!conn?.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
  (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
function adaptMotion() { document.documentElement.classList.toggle('turbo-lite', !!constrained()); }
adaptMotion();
conn?.addEventListener?.('change',adaptMotion);
if (globalThis.PerformanceObserver?.supportedEntryTypes?.includes('longtask')) {
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) {
      profile.longTasks++;
      profile.worstTaskMs=Math.max(profile.worstTaskMs,Math.round(entry.duration));
    }
  }).observe({type:'longtask',buffered:true});
}
document.addEventListener('click', event => {
  if (!event.target.closest?.('[data-view]')) return;
  const start = performance.now();
  requestAnimationFrame(()=>requestAnimationFrame(()=>profile.viewPaintMs=Math.round(performance.now()-start)));
},true);
window.keloTurboProfile = () => ({...profile});
