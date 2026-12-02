import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { FloatingWindow } from '../FloatingWindow';
import { WindowLayerButtons } from '../WindowLayerButtons';
import { dispatchWindowLayer } from '../windowLayer';
import { DEMO_START, INPUT_ERROR_TEXT, parseAddressInput } from './urlInput';
import { WEBPROXY_ERROR_TEXT, buildForwardConfig, frameUrl, registerProxy, sendConfig, swSupported, targetOf, type ProxyConfig, type WebProxyServerMessage } from './proxyClient';

export const WEB_BROWSER_ID = 'web-browser';
type Phase = 'starting' | 'ready' | 'unsupported' | 'error';
type Pending = { kind: 'push' | 'back' | 'forward' | 'reload' } | null;

type Props = {
  /** Origin of the office server (the forwarder lives at <origin>/api/web-proxy/f). */
  serverOrigin: string;
  /** False in the offline office: there is no forwarder, so the browser runs in demo mode. */
  online: boolean;
  requestSession: () => void;
  subscribe: (listener: (message: WebProxyServerMessage) => void) => () => void;
  /** No answer from the server within this time switches to demo mode. */
  demoTimeoutMs?: number;
  onClose: () => void;
};

const START_LINKS = [{ label: 'example.com', url: 'https://example.com/' }, { label: 'Wikipedia (es)', url: 'https://es.wikipedia.org/' }, { label: 'Wikipedia (en)', url: 'https://en.wikipedia.org/' }];

/** Embedded browser window. A Service Worker (scope <office>/~kp/) serves the iframe; the office server only forwards.
    Scripts of proxied pages never run: the iframe is sandboxed without allow-scripts and every response carries a CSP. */
export function WebBrowserWindow({ serverOrigin, online, requestSession, subscribe, demoTimeoutMs = 6000, onClose }: Props) {
  const [phase, setPhase] = useState<Phase>('starting');
  const [mode, setMode] = useState<'demo' | 'forward' | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState('');
  const [address, setAddress] = useState('');
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [nav, setNav] = useState({ index: -1, length: 0 });
  const [minimized, setMinimized] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const prefix = useRef('');
  const registration = useRef<ServiceWorkerRegistration | null>(null);
  const config = useRef<ProxyConfig | null>(null);
  const stack = useRef<string[]>([]);
  const index = useRef(-1);
  const pending = useRef<Pending>(null);
  const loadTimer = useRef(0);

  const syncNav = () => setNav({ index: index.current, length: stack.current.length });

  const go = useCallback((target: string, kind: NonNullable<Pending>['kind']) => {
    const view = frame.current; if (!view || !prefix.current) return;
    pending.current = { kind };
    setLoading(true); setNotice(null);
    window.clearTimeout(loadTimer.current);
    loadTimer.current = window.setTimeout(() => { setLoading(false); setNotice('timeout'); }, 30000);
    const url = frameUrl(prefix.current, target);
    try { if (view.contentWindow && view.contentWindow.location.href !== 'about:blank') view.contentWindow.location.replace(url); else view.src = url; } catch { view.src = url; }
  }, []);

  const open = useCallback((raw: string) => {
    const parsed = parseAddressInput(raw);
    if (!parsed.ok) { setNotice(`input:${parsed.reason}`); return; }
    go(parsed.url, 'push');
  }, [go]);

  // Boot: register the worker, decide demo or forward mode, hand the session to the worker.
  useEffect(() => {
    let cancelled = false; let refresh = 0;
    setPhase('starting'); setMessage(''); setMode(null);
    const demo: ProxyConfig = { mode: 'demo' };
    const askSession = () => new Promise<WebProxyServerMessage | null>(resolve => {
      const timer = window.setTimeout(() => { off(); resolve(null); }, demoTimeoutMs);
      const off = subscribe(answer => { window.clearTimeout(timer); off(); resolve(answer); });
      requestSession();
    });
    const resolveConfig = async (): Promise<ProxyConfig> => {
      if (!online) return demo;
      const answer = await askSession();
      if (!answer) return demo;
      if (answer.type === 'webproxy:error') {
        if (answer.code === 'busy' || answer.code === 'quota') throw new Error(WEBPROXY_ERROR_TEXT[answer.code]);
        return demo;
      }
      return buildForwardConfig(answer, serverOrigin) ?? demo;
    };
    const apply = async (next: ProxyConfig) => {
      config.current = next;
      if (registration.current) await sendConfig(registration.current, next);
      if (cancelled) return;
      setMode(next.mode);
      if (next.mode === 'forward') {
        const wait = Math.max(30_000, next.expiresAt - Date.now() - 120_000);
        refresh = window.setTimeout(() => { void resolveConfig().then(apply, () => { /* the next page load asks again */ }); }, wait);
      }
    };
    (async () => {
      if (!swSupported()) { setPhase('unsupported'); return; }
      try {
        const done = await registerProxy(document.baseURI);
        if (cancelled) return;
        registration.current = done.registration; prefix.current = done.prefix;
        await apply(await resolveConfig());
        if (cancelled) return;
        setPhase('ready');
      } catch (cause) {
        if (cancelled) return;
        setPhase('error'); setMessage(cause instanceof Error && cause.message && !/^(sw_|no_worker)/.test(cause.message) ? cause.message : 'No se pudo iniciar el Service Worker del navegador.');
      }
    })();
    // The worker asks the office page for the session again after it has been restarted by the browser.
    const onWorkerMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string } | null;
      if (data?.type === 'kelo-proxy:need-config' && event.ports[0] && config.current) event.ports[0].postMessage({ config: config.current });
    };
    navigator.serviceWorker?.addEventListener('message', onWorkerMessage);
    return () => { cancelled = true; window.clearTimeout(refresh); window.clearTimeout(loadTimer.current); navigator.serviceWorker?.removeEventListener('message', onWorkerMessage); };
  }, [attempt, online, serverOrigin, subscribe, requestSession, demoTimeoutMs]);

  // First page: the demo site in demo mode; in forward mode the start panel waits for an address.
  const started = useRef(false);
  useEffect(() => { if (phase === 'ready' && mode === 'demo' && !started.current) { started.current = true; go(DEMO_START, 'push'); } }, [phase, mode, go]);

  function onLoad() {
    const view = frame.current; const win = view?.contentWindow; if (!view || !win) return;
    let href = ''; let doc: Document | null = null;
    try { href = win.location.href; doc = win.document; } catch { return; }
    if (href === 'about:blank' || !doc) return;
    window.clearTimeout(loadTimer.current); setLoading(false);
    // Pointer events inside the iframe do not reach the window: raise it explicitly when its page is clicked.
    doc.addEventListener('pointerdown', () => dispatchWindowLayer(WEB_BROWSER_ID, 'front'), true);
    const meta = (name: string) => doc!.querySelector(`meta[name="${name}"]`)?.getAttribute('content') || '';
    const real = meta('kelo-final-url') || targetOf(prefix.current, href) || '';
    const errorCode = meta('kelo-error');
    const textLength = (doc.body?.innerText ?? '').trim().length;
    setNotice(errorCode ? `page:${errorCode}` : !meta('kelo-final-url') ? 'worker' : textLength < 12 && !doc.images.length ? 'empty' : null);
    setTitle(doc.title || '');
    if (!real) return;
    const p = pending.current; pending.current = null;
    if (p?.kind === 'back' || p?.kind === 'forward' || p?.kind === 'reload') stack.current[index.current] = real;
    else if (p?.kind === 'push' || real !== stack.current[index.current]) { stack.current = [...stack.current.slice(0, index.current + 1), real]; index.current = stack.current.length - 1; }
    syncNav();
    if (!editing) setAddress(real);
  }

  const back = () => { if (index.current > 0) { index.current -= 1; syncNav(); go(stack.current[index.current], 'back'); } };
  const forward = () => { if (index.current < stack.current.length - 1) { index.current += 1; syncNav(); go(stack.current[index.current], 'forward'); } };
  const reload = () => { const current = stack.current[index.current]; if (current) go(current, 'reload'); };
  const submit = (event: FormEvent) => { event.preventDefault(); setEditing(false); open(address); };
  useEffect(() => { if (!editing) setAddress(stack.current[index.current] ?? ''); }, [editing, nav]);

  const noticeText = (() => {
    if (!notice) return '';
    if (notice.startsWith('input:')) return INPUT_ERROR_TEXT[notice.slice(6) as keyof typeof INPUT_ERROR_TEXT] ?? 'Dirección no válida.';
    if (notice === 'timeout') return 'La página tarda demasiado. Puede que el servidor esté despertando o que el sitio no responda.';
    if (notice === 'worker') return 'El Service Worker no respondió a esta dirección (¿se actualizó la oficina? Recarga la página).';
    if (notice === 'empty') return 'Esta página parece vacía: probablemente necesita JavaScript, que el navegador integrado no ejecuta por seguridad. Prueba el navegador Chromium remoto.';
    if (notice.startsWith('page:')) return `No se pudo mostrar la página (${notice.slice(5)}).`;
    return '';
  })();
  const showStart = phase === 'ready' && stack.current.length === 0 && !loading && mode === 'forward';

  return <FloatingWindow id={WEB_BROWSER_ID} title="Navegador web" onClose={onClose} minimizedBar labels={{ minimize: 'Minimizar navegador web', restore: 'Restaurar navegador web' }} onMinimizeChange={setMinimized}>
    <div data-testid="webproxy" data-phase={phase} data-mode={mode ?? ''} data-loading={loading ? '1' : '0'} data-minimized={minimized ? '1' : '0'} style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#14110b', color: '#f3e7c9' }}>
      <form onSubmit={submit} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 8px', background: '#2a2113', borderBottom: '1px solid #c9a54a' }} data-no-drag>
        <button type="button" data-nav="back" aria-label="Atrás" title="Atrás" disabled={phase !== 'ready' || nav.index <= 0} onClick={back}>◀</button>
        <button type="button" data-nav="forward" aria-label="Adelante" title="Adelante" disabled={phase !== 'ready' || nav.index >= nav.length - 1} onClick={forward}>▶</button>
        <button type="button" data-nav="reload" aria-label="Recargar" title="Recargar" disabled={phase !== 'ready' || nav.index < 0} onClick={reload}>↻</button>
        <input data-testid="webproxy-address" aria-label="Dirección o búsqueda" placeholder="Dirección o búsqueda" value={address} onFocus={event => { setEditing(true); event.currentTarget.select(); }} onBlur={() => setEditing(false)} onChange={event => setAddress(event.target.value)} spellCheck={false} autoCapitalize="off" autoCorrect="off" disabled={phase !== 'ready'} style={{ flex: '1 1 140px', minWidth: 100 }} />
        <button type="submit" data-nav="go" aria-label="Ir" disabled={phase !== 'ready'}>Ir</button>
        <span data-testid="webproxy-mode" role="status" style={{ background: mode === 'demo' ? '#e5b84b' : '#3f8f5b', color: '#14110b', fontWeight: 700, borderRadius: 999, padding: '2px 10px', fontSize: 11, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{mode === 'demo' ? 'modo demo' : mode === 'forward' ? 'reenvío activo' : '…'}</span>
        <WindowLayerButtons id={WEB_BROWSER_ID} />
      </form>
      <div aria-hidden="true" data-testid="webproxy-progress" style={{ height: 2, background: loading ? 'linear-gradient(90deg,#c9a54a,#e5b84b,#c9a54a)' : 'transparent' }} />
      {noticeText && <p role="alert" data-testid="webproxy-notice" data-notice={notice} style={{ margin: 0, padding: '6px 10px', background: '#4a2a14', color: '#ffd9a8', fontSize: 13 }}>{noticeText}</p>}
      <div style={{ position: 'relative', flex: 1, minHeight: 0 }}>
        {phase === 'ready' && <iframe ref={frame} data-testid="webproxy-frame" title={title || 'Página web'} sandbox="allow-same-origin allow-forms" referrerPolicy="no-referrer" onLoad={onLoad} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, background: '#fff', visibility: showStart ? 'hidden' : 'visible' }} />}
        {phase === 'starting' && <p role="status" style={{ margin: 0, padding: 20 }}>Iniciando el navegador…</p>}
        {phase === 'unsupported' && <div role="alert" style={{ padding: 20 }}><strong>Navegador no disponible</strong><p>Este navegador web necesita Service Workers y HTTPS (o localhost). Usa el navegador Chromium remoto.</p></div>}
        {phase === 'error' && <div role="alert" style={{ padding: 20, display: 'grid', gap: 12, justifyItems: 'start' }}><strong>No se pudo abrir el navegador</strong><span>{message}</span><button type="button" onClick={() => setAttempt(n => n + 1)}>Reintentar</button></div>}
        {showStart && <div data-testid="webproxy-start" style={{ position: 'absolute', inset: 0, padding: 20, display: 'grid', alignContent: 'start', gap: 10 }}>
          <strong style={{ color: '#e5b84b' }}>Navegador web de la oficina</strong>
          <span style={{ fontSize: 13 }}>Escribe una dirección o una búsqueda. Solo páginas, imágenes y fuentes: sin JavaScript de las páginas.</span>
          <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{START_LINKS.map(link => <button key={link.url} type="button" onClick={() => open(link.url)}>{link.label}</button>)}</span>
        </div>}
      </div>
    </div>
  </FloatingWindow>;
}
