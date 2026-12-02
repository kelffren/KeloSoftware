import { useCallback, useEffect, useRef, useState } from 'react';
import { FloatingWindow } from '../FloatingWindow';
import { BROWSER_ERROR_TEXT, buildViewerInit, type BrowserServerMessage } from './session';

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
  onClose: () => void;
};

type Phase = 'idle' | 'requesting' | 'loading' | 'live' | 'error' | 'ended';

/** Floating window with the adapted remote-browser viewer. The session token goes to the viewer
    by postMessage, never in a URL, and is dropped as soon as it has been delivered. */
export function RemoteBrowserWindow({ serverOrigin, online, requestSession, subscribe, viewerUrl = 'remote-browser/viewer/embed.html', onClose }: Props) {
  const [phase, setPhase] = useState<Phase>(online ? 'requesting' : 'idle');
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
  useEffect(() => {
    if (!online) return;
    viewerReady.current = false; pending.current = null;
    setPhase('requesting'); setMessage('');
    const off = subscribe(answer => {
      if (answer.type === 'browser:error') { setPhase('error'); setMessage(BROWSER_ERROR_TEXT[answer.code] ?? BROWSER_ERROR_TEXT.unavailable); return; }
      const init = buildViewerInit(answer, serverOrigin);
      if (!init) { setPhase('error'); setMessage(BROWSER_ERROR_TEXT.unavailable); return; }
      pending.current = init; setPhase('loading'); deliver();
    });
    requestSession();
    return off;
  }, [online, attempt, serverOrigin, subscribe, requestSession, deliver]);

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

  const showFrame = online && (phase === 'loading' || phase === 'live');
  return <FloatingWindow id="remote-browser" title="Navegador KELO" onClose={onClose}>
    <div data-testid="remote-browser" data-phase={phase} style={{ position: 'relative', width: '100%', height: '100%', background: '#0f1722', color: '#e8eef7' }}>
      {showFrame && <iframe key={attempt} ref={frame} title="Navegador KELO" src={src} allow="fullscreen" referrerPolicy="no-referrer"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, background: '#fff' }} />}
      {(phase === 'requesting' || phase === 'loading') && <p role="status" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', margin: 0, pointerEvents: 'none', background: phase === 'requesting' ? 'transparent' : '#0f1722cc' }}>Conectando con el navegador…</p>}
      {(phase === 'idle' || phase === 'error' || phase === 'ended') && <div role="alert" style={{ padding: 20, display: 'grid', gap: 12, justifyItems: 'start' }}>
        <strong>{phase === 'idle' ? 'El navegador necesita la oficina en línea' : phase === 'ended' ? 'Sesión terminada' : 'No se pudo abrir el navegador'}</strong>
        <span>{phase === 'idle' ? 'Estás en el modo sin conexión: no hay servidor al que pedirle el navegador compartido.' : message}</span>
        {phase !== 'idle' && <button type="button" className="primary" onClick={() => setAttempt(n => n + 1)}>Reintentar</button>}
      </div>}
    </div>
  </FloatingWindow>;
}
