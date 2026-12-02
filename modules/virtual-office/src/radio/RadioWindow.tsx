import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { Heart, Pause, Play, RotateCw, Square, Volume2, VolumeX, Search, Link2, Star } from 'lucide-react';
import { FloatingWindow } from '../FloatingWindow';
import { t } from '../i18n';
import { QUICK_FILTERS, fetchStats, loadFavorites, manualStation, parseManualUrl, saveFavorites, searchStations, toggleFavorite, type Filters, type Station } from './radioApi.js';
import { getAnalyser, getRadioSnapshot, playStation, retryStation, setRadioVolume, stopRadio, subscribeRadio, toggleRadio } from './engine';
import './radio.css';

type Tab = 'search' | 'favorites' | 'url';

/** FloatingWindow restores its geometry from localStorage; seed a taller, narrower default the first time (the generic 560x440 is too short for a player + list). */
function seedGeometry() {
  try {
    const key = 'kelo.window.radio';
    if (localStorage.getItem(key)) return;
    const w = Math.min(440, window.innerWidth - 16), h = Math.min(660, window.innerHeight - 96);
    localStorage.setItem(key, JSON.stringify({ x: Math.max(8, window.innerWidth - w - 24), y: 72, w, h: Math.max(360, h) }));
  } catch { /* storage unavailable: the default geometry applies */ }
}

function Logo({ station, size = 40 }: { station: Station | null; size?: number }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [station?.favicon]);
  const src = station?.favicon;
  return <span className="radio-logo" style={{ width: size, height: size }} aria-hidden="true">
    {src && !broken ? <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" width={size} height={size} onError={() => setBroken(true)} /> : <span>{(station?.name || '♪').slice(0, 1).toUpperCase()}</span>}
  </span>;
}

function Visualizer({ live, real }: { live: boolean; real: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let raf = 0;
    const bars = 32, levels = new Array(bars).fill(0);
    const data = new Uint8Array(128);
    const draw = (time: number) => {
      raf = requestAnimationFrame(draw);
      const el = canvas.current;
      if (!el || el.offsetParent === null || document.hidden) return; // minimized or hidden tab: no work
      const c = el.getContext('2d'); if (!c) return;
      const w = el.width, h = el.height;
      const analyser = real ? getAnalyser() : null;
      if (analyser) analyser.getByteFrequencyData(data);
      for (let i = 0; i < bars; i++) {
        let target = 0.04;
        if (analyser) target = data[Math.min(data.length - 1, Math.floor(i * 1.6))] / 255;
        else if (live) target = 0.18 + 0.32 * Math.abs(Math.sin(time / 380 + i * 0.7)) * (0.55 + 0.45 * Math.sin(time / 1100 + i * 1.9)) + 0.1 * Math.abs(Math.sin(time / 130 + i * 3.1));
        levels[i] += (target - levels[i]) * 0.25;
      }
      c.clearRect(0, 0, w, h);
      const gradient = c.createLinearGradient(0, h, 0, 0); gradient.addColorStop(0, '#8a6d1d'); gradient.addColorStop(1, '#f5d77a');
      c.fillStyle = gradient;
      const slot = w / bars;
      for (let i = 0; i < bars; i++) { const bh = Math.max(2, levels[i] * h); c.fillRect(i * slot + 1, h - bh, slot - 3, bh); }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [live, real]);
  return <canvas ref={canvas} className="radio-viz" width={320} height={52} role="img" aria-label={real ? t('Visualizador de audio') : t('Visualizador de audio (simulado)')} data-testid="radio-viz" data-mode={real ? 'analyser' : 'simulated'} />;
}

function useDebounced<T>(value: T, ms: number) {
  const [state, setState] = useState(value);
  useEffect(() => { const id = window.setTimeout(() => setState(value), ms); return () => window.clearTimeout(id); }, [value, ms]);
  return state;
}

const STATUS_TEXT = { idle: 'Sin emisora', loading: 'Cargando…', live: 'En vivo', paused: 'En pausa', error: 'Error' } as const;
const ERROR_TEXT = {
  mixed: 'Esta emisora usa http y el navegador la bloquea en una página https. Busca otra con https.',
  stream: 'No se pudo reproducir esta emisora (caída o bloqueada). Prueba otra.',
  autoplay: 'El navegador pidió un toque para reproducir. Pulsa ▶.',
} as const;

export function RadioWindow({ onClose }: { onClose: () => void }) {
  const snap = useSyncExternalStore(subscribeRadio, getRadioSnapshot);
  useState(seedGeometry);
  const [tab, setTab] = useState<Tab>('search');
  const [name, setName] = useState('');
  const [filters, setFilters] = useState<Omit<Filters, 'name'>>({});
  const [quick, setQuick] = useState('top');
  const [stations, setStations] = useState<Station[]>([]);
  const [searchState, setSearchState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [searchNote, setSearchNote] = useState('');
  const [favorites, setFavorites] = useState<Station[]>(() => loadFavorites());
  const [total, setTotal] = useState<number | null>(null);
  const [manual, setManual] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualMsg, setManualMsg] = useState<{ kind: 'error' | 'warn' | 'ok'; text: string } | null>(null);
  const debouncedName = useDebounced(name, 400);
  const debouncedFilters = useDebounced(filters, 400);

  useEffect(() => { const c = new AbortController(); fetchStats({ signal: c.signal }).then(s => setTotal(s.stations)).catch(() => undefined); return () => c.abort(); }, []);

  useEffect(() => {
    const controller = new AbortController();
    setSearchState('loading');
    searchStations({ name: debouncedName, ...debouncedFilters }, { signal: controller.signal })
      .then(result => { setStations(result.stations); setSearchState('ready'); setSearchNote(result.stale ? t('Sin conexión con radio-browser: se muestran resultados guardados.') : ''); })
      .catch(error => { if ((error as Error)?.name === 'AbortError') return; setStations([]); setSearchState('error'); });
    return () => controller.abort();
  }, [debouncedName, debouncedFilters]);

  const updateFavorites = useCallback((station: Station) => {
    setFavorites(list => { const next = toggleFavorite(list, station); saveFavorites(next); return next; });
  }, []);
  const isFavorite = (station: Station | null) => !!station && favorites.some(f => f.id === station.id);

  // Closing the window stops the radio; minimizing (done by FloatingWindow) keeps this component mounted, so the music keeps playing.
  const close = () => { stopRadio(); onClose(); };

  function pickQuick(id: string) {
    const preset = QUICK_FILTERS.find(q => q.id === id);
    setQuick(id); setName(''); setFilters(preset?.filters ?? {}); setTab('search');
  }
  function submitManual(event: FormEvent, saveOnly = false) {
    event.preventDefault();
    const parsed = parseManualUrl(manual, location.protocol);
    if (!parsed.ok) { setManualMsg({ kind: 'error', text: parsed.error === 'protocol' ? t('Solo se aceptan enlaces http:// o https://.') : t('Ese enlace no es válido.') }); return; }
    const station = manualStation(parsed.url, manualName);
    if (saveOnly) {
      if (!isFavorite(station)) updateFavorites(station);
      setManualMsg({ kind: 'ok', text: t('Guardada en favoritos.') }); return;
    }
    if (parsed.mixedContent) { setManualMsg({ kind: 'warn', text: t('Este enlace usa http: el navegador lo bloquea en esta página https. Puedes guardarlo, pero no sonará aquí.') }); return; }
    setManualMsg({ kind: 'ok', text: t('Intentando reproducir…') });
    playStation(station);
  }

  const busy = snap.status === 'loading', live = snap.status === 'live';
  const now = snap.nowPlaying;
  const nowText = now.title || (snap.station ? (now.source === 'pending' && live ? t('Buscando el título de la canción…') : t('Título de la canción no disponible en esta emisora')) : '');
  const art = now.artwork ? { ...(snap.station ?? {}), favicon: now.artwork } as Station : snap.station;
  const list = tab === 'favorites' ? favorites : stations;

  const row = (station: Station) => {
    const active = snap.station?.id === station.id && snap.status !== 'idle';
    return <li key={station.id} className={'radio-row' + (active ? ' is-active' : '')} data-testid="radio-station" data-station-id={station.id}>
      <button type="button" className="radio-row-main" aria-label={t('Reproducir {name}', { name: station.name })} onClick={() => playStation(station)}>
        <Logo station={station} />
        <span className="radio-row-text"><strong>{station.name}</strong>
          <small>{[station.countrycode || station.country, station.codec, station.bitrate ? station.bitrate + ' kbps' : '', station.tags.slice(0, 2).join(', ')].filter(Boolean).join(' · ')}{!station.https && <b className="radio-http"> http</b>}</small></span>
        {active && snap.status === 'live' && <span className="radio-eq" aria-hidden="true">●</span>}
      </button>
      <button type="button" className={'radio-fav' + (isFavorite(station) ? ' is-on' : '')} aria-pressed={isFavorite(station)} aria-label={isFavorite(station) ? t('Quitar {name} de favoritos', { name: station.name }) : t('Guardar {name} en favoritos', { name: station.name })} onClick={() => updateFavorites(station)}><Heart size={17} fill={isFavorite(station) ? 'currentColor' : 'none'} /></button>
    </li>;
  };

  return <FloatingWindow id="radio" title={snap.station && snap.status !== 'idle' ? t('Radio KELO') + ' · ' + snap.station.name : t('Radio KELO')} minimizedBar labels={{ minimize: t('Minimizar radio (la música sigue)'), restore: t('Restaurar ventana de la radio') }} onClose={close}>
    <div className="radio-root" data-testid="radio-window" data-status={snap.status} data-engine={snap.engine ?? ''}>
      <section className="radio-player" aria-label={t('Reproductor')}>
        <div className="radio-now">
          <Logo station={art} size={72} />
          <div className="radio-now-text">
            <strong data-testid="radio-station-name">{snap.station?.name ?? t('Elige una emisora')}</strong>
            <span className="radio-title" data-testid="radio-now-title" data-source={now.source} title={now.reason ? t('Sin metadatos: {reason}', { reason: now.reason }) : undefined}>{nowText}</span>
            <small><span className={'radio-badge is-' + snap.status} data-testid="radio-status">{t(STATUS_TEXT[snap.status])}</span>
              {snap.station && <> {[snap.station.countrycode, snap.station.codec, snap.station.bitrate ? snap.station.bitrate + ' kbps' : ''].filter(Boolean).join(' · ')}</>}</small>
          </div>
          {snap.station && <button type="button" className={'radio-fav' + (isFavorite(snap.station) ? ' is-on' : '')} aria-pressed={isFavorite(snap.station)} aria-label={isFavorite(snap.station) ? t('Quitar de favoritos') : t('Guardar en favoritos')} onClick={() => snap.station && updateFavorites(snap.station)}><Heart size={19} fill={isFavorite(snap.station) ? 'currentColor' : 'none'} /></button>}
        </div>
        <Visualizer live={live} real={snap.visual === 'analyser'} />
        <div className="radio-controls">
          <button type="button" className="radio-btn radio-play" data-testid="radio-toggle" disabled={!snap.station} aria-label={live || busy ? t('Pausar') : t('Reproducir')} onClick={toggleRadio}>{live || busy ? <Pause size={22} /> : <Play size={22} />}</button>
          <button type="button" className="radio-btn" aria-label={t('Detener')} disabled={!snap.station} onClick={stopRadio}><Square size={17} /></button>
          {snap.status === 'error' && <button type="button" className="radio-btn" aria-label={t('Reintentar')} onClick={retryStation}><RotateCw size={17} /></button>}
          <span className="radio-volume">{snap.volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
            <input type="range" min={0} max={100} step={1} value={Math.round(snap.volume * 100)} aria-label={t('Volumen de la radio')} data-testid="radio-volume" onChange={e => setRadioVolume(Number(e.target.value) / 100)} /></span>
        </div>
        {snap.error && <p className="radio-alert" role="alert" data-testid="radio-error">{t(ERROR_TEXT[snap.error])}</p>}
        <p className="radio-hint">{snap.visual === 'analyser' ? t('Espectro real (la emisora permite análisis).') : t('Visualizador simulado: esta emisora no permite analizar el audio, pero suena igual.')}</p>
      </section>

      <div className="radio-tabs" role="tablist" aria-label={t('Radio')}>
        <button type="button" role="tab" aria-selected={tab === 'search'} onClick={() => setTab('search')}><Search size={15} /> {t('Buscar')}</button>
        <button type="button" role="tab" aria-selected={tab === 'favorites'} data-testid="radio-tab-favorites" onClick={() => setTab('favorites')}><Star size={15} /> {t('Favoritas')} ({favorites.length})</button>
        <button type="button" role="tab" aria-selected={tab === 'url'} data-testid="radio-tab-url" onClick={() => setTab('url')}><Link2 size={15} /> {t('Enlace')}</button>
      </div>

      {tab === 'search' && <form className="radio-search" role="search" onSubmit={e => e.preventDefault()}>
        <input type="search" value={name} data-testid="radio-search" placeholder={t('Buscar emisora por nombre')} aria-label={t('Buscar emisora por nombre')} onChange={e => { setName(e.target.value); setQuick(''); }} />
        <div className="radio-chips" role="group" aria-label={t('Filtros rápidos')}>
          {QUICK_FILTERS.map(q => <button type="button" key={q.id} data-testid={'radio-chip-' + q.id} className={quick === q.id ? 'is-on' : ''} aria-pressed={quick === q.id} onClick={() => pickQuick(q.id)}>{q.label}</button>)}
        </div>
        <details className="radio-advanced"><summary>{t('Filtros: país, idioma, etiqueta')}</summary>
          <div className="radio-filter-grid">
            <input value={filters.country ?? ''} placeholder={t('País (US, MX o nombre)')} aria-label={t('País')} onChange={e => { setFilters(f => ({ ...f, country: e.target.value })); setQuick(''); }} />
            <input value={filters.language ?? ''} placeholder={t('Idioma (spanish)')} aria-label={t('Idioma')} onChange={e => { setFilters(f => ({ ...f, language: e.target.value })); setQuick(''); }} />
            <input value={filters.tag ?? ''} placeholder={t('Etiqueta (jazz)')} aria-label={t('Etiqueta')} onChange={e => { setFilters(f => ({ ...f, tag: e.target.value })); setQuick(''); }} />
          </div></details>
      </form>}

      {tab === 'url' && <form className="radio-manual" onSubmit={submitManual}>
        <input value={manual} data-testid="radio-url" inputMode="url" placeholder="https://servidor.com/stream.mp3" aria-label={t('Enlace del stream')} onChange={e => { setManual(e.target.value); setManualMsg(null); }} />
        <input value={manualName} placeholder={t('Nombre (opcional)')} aria-label={t('Nombre de la emisora')} onChange={e => setManualName(e.target.value)} />
        <div className="radio-manual-actions"><button type="submit" className="radio-btn radio-wide" data-testid="radio-url-play"><Play size={16} /> {t('Reproducir')}</button>
          <button type="button" className="radio-btn radio-wide" data-testid="radio-url-save" onClick={e => submitManual(e as unknown as FormEvent, true)}><Heart size={16} /> {t('Guardar en favoritos')}</button></div>
        {manualMsg && <p className={'radio-msg is-' + manualMsg.kind} role="status" data-testid="radio-url-msg">{manualMsg.text}</p>}
        <p className="radio-hint">{t('Solo https suena en esta página. Los enlaces http se bloquean por seguridad del navegador.')}</p>
      </form>}

      {tab !== 'url' && <div className="radio-list" data-testid="radio-list">
        {tab === 'search' && searchState === 'loading' && <p className="radio-msg" role="status">{t('Buscando…')}</p>}
        {tab === 'search' && searchState === 'error' && <p className="radio-msg is-error" role="alert">{t('No se pudo contactar con radio-browser.info. Revisa tu conexión.')}</p>}
        {tab === 'search' && searchState === 'ready' && !stations.length && <p className="radio-msg">{t('Sin resultados. Prueba con otro nombre o filtro.')}</p>}
        {tab === 'favorites' && !favorites.length && <p className="radio-msg">{t('Aún no tienes favoritas. Toca el corazón de una emisora.')}</p>}
        {searchNote && tab === 'search' && <p className="radio-msg is-warn">{searchNote}</p>}
        <ul>{list.map(row)}</ul>
        {tab === 'search' && total !== null && <p className="radio-foot" data-testid="radio-total">{t('Catálogo: {n} emisoras en radio-browser.info (solo se muestran las que usan https).', { n: total.toLocaleString() })}</p>}
      </div>}
    </div>
  </FloatingWindow>;
}

