import { createRoot } from 'react-dom/client';
import WorkspaceHome from './WorkspaceHome';
import './styles.css';
// KELO Pages has no office server. Open the original map immediately unless the workspace list is requested.
const params = new URLSearchParams(location.search);
const root = createRoot(document.getElementById('root')!);
if (params.has('home') && (params.has('online') || params.get('offline') === '0')) root.render(<WorkspaceHome />);
else {
  if (params.has('home')) {
    params.delete('home');
    history.replaceState(null, '', `${location.pathname}?${params.toString()}${location.hash}`);
  }
  if (!params.get('room')) {
    params.set('room', 'kelo');
    if (!params.has('online') && params.get('offline') !== '0') {
      params.set('offline', '1');
      params.set('play', '1');
    }
    history.replaceState(null, '', `${location.pathname}?${params.toString()}${location.hash}`);
  }
  void (async () => {
    const slug = new URLSearchParams(location.search).get('room') || 'kelo';
    const offline = !params.has('online') && params.get('offline') !== '0';
    if (!offline) {
      try { const response = await fetch(`./api/workspaces/${encodeURIComponent(slug)}`); if (response.ok) (globalThis as { __OFFICE_MAP__?: string }).__OFFICE_MAP__ = (await response.json()).map; } catch { /* default map */ }
    }
    const { default: App } = await import('./App');
    root.render(<App />);
  })();
}

// Register only for the offline laboratory; never cache API responses or online sessions.
if (import.meta.env.PROD && !params.has('online') && params.get('offline') !== '0' && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register(new URL('./office-sw.js', location.href), { scope: './' }).catch(error => console.warn('Office offline cache unavailable', error));
}
