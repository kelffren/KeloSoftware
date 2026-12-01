import { officeEndpoint } from './config';
import { createRoot } from 'react-dom/client';
import WorkspaceHome from './WorkspaceHome';
import './styles.css';
// KELO Pages has no office server. Open the original map immediately unless the workspace list is requested.
const params = new URLSearchParams(location.search);
const root = createRoot(document.getElementById('root')!);
if (params.has('home')) root.render(<WorkspaceHome />);
else {
  if (!params.get('room')) {
    params.set('room', 'kelo');
    params.set('offline', '1');
    params.set('play', '1');
    history.replaceState(null, '', `${location.pathname}?${params.toString()}${location.hash}`);
  }
  void (async () => {
    const slug = new URLSearchParams(location.search).get('room') || 'kelo';
    const offline = !new URLSearchParams(location.search).has('online');
    if (!offline) {
      try { const response = await fetch(officeEndpoint(`/api/workspaces/${encodeURIComponent(slug)}`), {signal: AbortSignal.timeout(8000)}); if (response.ok) (globalThis as { __OFFICE_MAP__?: string }).__OFFICE_MAP__ = (await response.json()).map; } catch { /* default map */ }
    }
    const { default: App } = await import('./App');
    root.render(<App />);
  })().catch(() => { root.render(<div role="alert">No se pudo cargar la oficina. <a href="../">Volver a KELO</a> <button onClick={() => location.reload()}>Reintentar</button></div>); });
}
