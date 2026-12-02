import { useCallback, useEffect, useRef, useState } from 'react';
import { FloatingWindow } from '../FloatingWindow';
import { BROWSER_ERROR_TEXT, buildViewerInit, type BrowserServerMessage } from './session';
import { DEMO_LABEL, DEMO_PAGES, buildDemoDoc, requestMockSession, shouldFallbackToDemo, type DemoPageId } from './mockGateway';

type Props = {
  /** Absolute origin that serves the office server (and its /rb proxy). */
  serverOrigin: string;
  /** False when the office runs offline (no server): the window explains instead of connecting. */
  online: boolean;
  /** Sends `browser:open` over the office room socket. */
  requestSession: () => void;
  /** Subscribe to `browser:session` / `browser:error` answers. */
  subscribe: (listener: (message: BrowserServerMessage) => void) => () => void;
  /** Where the built viewer lives, relative to the office page. */
  viewerUrl?: string;
  /** No answer from the gateway within this time switches to demo mode. */
  demoTimeoutMs?: number;
  onClose: () => void;
};

type Phase = 'idle' | 'requesting' | 'loading' | 'live' | 'error' | 'ended' | 'demo';

/** Floating window with the adapted remote-browser viewer. The session token goes to the viewer
    by postMessage, never in a URL, and is dropped as soon as it has been delivered. */
export function RemoteBrowserWindow({ serverOrigin, online, requestSession, subscribe, viewerUrl = 'remote-browser/viewer/embed.html', demoTimeoutMs = 7000, onClose }: Props) {
  const [phase, setPhase] = useState<Phase>('requesting');
  const [demoPage, setDemoPage] = useState<DemoPageId>('inicio');
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const pending = useRef<ReturnType<typeof buildViewerInit>>(null);
  const viewerReady = useRef(false);
  const src = new URL(viewerUrl, document.baseURI).href;

  const deliver = useCallback(() => {
    const target = frame.current?.contentWindow;
    if (!target || !pending.current || !viewerReady.current) return;
    target.postMessage(pending.current, location.origin);
    pending.current = null;
  }, []);

  // Handshake: ask the office server for a session; its answer carries the token.
  // Without an online gateway (offline office, gateway disabled/unreachable, no answer in time) the
  // same flow runs against the simulated gateway and the window says "modo demo".
  useEffect(() => {
    viewerReady.current = false; pending.current = null;
    setPhase('requesting'); setMessage('');
    let cancelled = false;
    const goDemo = () => { void requestMockSession().then(() => { if (!cancelled) setPhase('demo'); }); };
    if (!online) { goDemo(); return () => { cancelled = true; }; }
    let answered = false;
    const timer = setTimeout(() => { if (!answered) { answered = true; goDemo(); } }, demoTimeoutMs);
    const off = subscribe(answer => {
      if (answered) return;
      answered = true; clearTimeout(timer);
      if (answer.type === 'browser:error') {
        if (shouldFallbackToDemo(answer.code)) { goDemo(); return; }
        setPhase('error'); setMessage(BROWSER_ERROR_TEXT[answer.code] ?? BROWSER_ERROR_TEXT.unavailable); return;
      }
      const init = buildViewerInit(answer, serverOrigin);
      if (!init) { goDemo(); return; }
      pending.current = init; setPhase('loading'); deliver();
    });
    requestSession();
    return () => { cancelled = true; clearTimeout(timer); off(); };
  }, [online, attempt, serverOrigin, subscribe, requestSession, deliver, demoTimeoutMs]);

  // Messages from the viewer iframe (same origin only).
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== location.origin || event.source !== frame.current?.contentWindow) return;
      const data = event.data as { type?: string; reason?: string } | null;
      if (data?.type === 'kelo-rb:ready') { viewerReady.current = true; deliver(); }
      else if (data?.type === 'kelo-rb:started') setPhase('live');
      else if (data?.type === 'kelo-rb:fatal') {
        setPhase('ended');
        setMessage(data.reason === 'idle' ? 'La sesión se cerró por inactividad.' : 'Se perdió la conexión con el navegador compartido.');
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [deliver]);

  const showFrame = (phase === 'loading' || phase === 'live');
  return <FloatingWindow id="remote-browser" title="Navegador KELO" onClose={onClose}>
    <div data-testid="remote-browser" data-phase={phase} style={{ position: 'relative', width: '100%', height: '100%', background: '#0f1722', color: '#e8eef7' }}>
      {showFrame && <iframe key={attempt} ref={frame} title="Navegador KELO" src={src} allow="fullscreen" referrerPolicy="no-referrer"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, background: '#fff' }} />}
      {(phase === 'requesting' || phase === 'loading') && <p role="status" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', margin: 0, pointerEvents: 'none', background: phase === 'requesting' ? 'transparent' : '#0f1722cc' }}>Conectando con el navegador…</p>}
      {phase === 'demo' && <div data-testid="remote-browser-demo" style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', background: '#fff', color: '#1b2430' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, padding: '6px 8px', background: '#eef2f7', borderBottom: '1px solid #d5dce6' }}>
          <span data-testid="remote-browser-demo-label" role="status" style={{ background: '#f59e0b', color: '#1b2430', fontWeight: 700, borderRadius: 999, padding: '2px 10px', fontSize: 12, textTransform: 'uppercase' }}>{DEMO_LABEL}</span>
          {(Object.keys(DEMO_PAGES) as DemoPageId[]).map(id => <button key={id} type="button" aria-pressed={demoPage === id} onClick={() => setDemoPage(id)} style={{ fontWeight: demoPage === id ? 700 : 400 }}>{DEMO_PAGES[id].title}</button>)}
          <input readOnly aria-label="Dirección (demo)" value={DEMO_PAGES[demoPage].url} style={{ flex: '1 1 140px', minWidth: 120 }} />
          <button type="button" onClick={() => setAttempt(n => n + 1)} title="Buscar el gateway real otra vez">Usar gateway real</button>
        </div>
        <iframe key={demoPage} title="Página de demostración" sandbox="allow-scripts" srcDoc={buildDemoDoc(demoPage)} style={{ flex: 1, border: 0, width: '100%', background: '#fffbe6' }} />
      </div>}
      {(phase === 'idle' || phase === 'error' || phase === 'ended') && <div role="alert" style={{ padding: 20, display: 'grid', gap: 12, justifyItems: 'start' }}>
        <strong>{phase === 'ended' ? 'Sesión terminada' : 'No se pudo abrir el navegador'}</strong>
        <span>{message}</span>
        <button type="button" className="primary" onClick={() => setAttempt(n => n + 1)}>Reintentar</button>
      </div>}
    </div>
  </FloatingWindow>;
}
