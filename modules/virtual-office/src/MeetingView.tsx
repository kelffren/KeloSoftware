import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AtSign, Info, Link2, MessageCircle, MicOff, Paperclip, Send, Smile, UserPlus, Users, X } from 'lucide-react';
import type { ChatMessage, MeetingState, Participant } from './types';
import { locale, t } from './i18n';

export type MeetingPanel = 'chat' | 'people' | 'details' | null;

type Props = {
  reactions: { participantId: string; emoji: string }[];
  roomName: string;
  meeting: MeetingState | undefined;
  people: Participant[];
  selfId: string | null;
  localStream: MediaStream | null;
  remoteStreams: Record<string, MediaStream>;
  messages: ChatMessage[];
  panel: MeetingPanel;
  online: boolean;
  onPanel: (panel: MeetingPanel) => void;
  onSend: (text: string) => void;
  onCopyLink: () => void;
};

function StreamVideo({ stream, muted }: { stream: MediaStream; muted?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (ref.current) { ref.current.srcObject = stream; void ref.current.play().catch(() => {}); } }, [stream]);
  return <video ref={ref} autoPlay playsInline muted={muted} />;
}

const initial = (name: string) => name.trim().charAt(0).toUpperCase() || '?';

/** Relative start time as the reference shows it ("Started Just now", "Started 5 min ago"). */
function startedLabel(startedAt: number | undefined, now: number) {
  if (!startedAt) return t('Iniciada hace un momento');
  const minutes = Math.floor((now - startedAt) / 60_000);
  if (minutes < 1) return t('Iniciada hace un momento');
  if (minutes < 60) return t('Iniciada hace {n} min', { n: minutes });
  const hours = Math.floor(minutes / 60);
  return t('Iniciada hace {h} h {m} min', { h: hours, m: minutes % 60 });
}

/** One participant tile: their camera, or their initial on a coloured disc when the camera is off. */
export function Tile({ person, stream, self, reaction, speaking, teacher, style, onTap, onTeach }: { person: Participant; stream?: MediaStream; self: boolean; reaction?: string; speaking?: boolean; teacher?: boolean; style?: React.CSSProperties; onTap?: () => void; onTeach?: () => void }) {
  // Peers always negotiate a video transceiver; only a participant with the camera (or a screen) on has a picture.
  const video = !!stream && (person.camera || person.screen) && stream.getVideoTracks().some(track => track.readyState === 'live');
  return <div className={`meeting-tile${video ? ' has-video' : ''}${person.screen ? ' is-screen' : ''}${speaking ? ' speaking' : ''}`} style={style} onClick={onTap} role={onTap ? 'button' : undefined} title={onTap ? t('Toca para ver en grande') : undefined}>
    {video ? <StreamVideo stream={stream!} muted={self} /> : <span className="meeting-tile-avatar" style={{ background: person.color }}><span>{initial(person.name)}</span></span>}
    <span className="meeting-tile-name">{!person.mic && <MicOff size={12} />}{person.name}{teacher ? ' · ' + t('Profesor') : ''}{person.handRaised && ' ✋'}</span>{reaction && <span key={reaction} className="meeting-tile-reaction">{reaction}</span>}
    {onTeach && <button type="button" className="meeting-teach" aria-label={t('Marcar como profesor')} title={t('Marcar como profesor')} onClick={event => { event.stopPropagation(); onTeach(); }}>🎓</button>}
  </div>;
}

/**
 * Speaking detection by audio level (KELO Meet dynamic layouts, 2026-12-09).
 * Returns who is speaking now and who has held the floor >1.2s, so layouts
 * can ring the speaker green and grow a sustained speaker smoothly.
 */
export function useSpeaking(streams: Record<string, MediaStream | null | undefined>) {
  const [speaking, setSpeaking] = useState<Set<string>>(new Set());
  const [sustained, setSustained] = useState<string | null>(null);
  const analysers = useRef(new Map<string, AnalyserNode>());
  const since = useRef(new Map<string, number>());
  const key = Object.keys(streams).sort().join(',');
  useEffect(() => {
    let ctx: AudioContext | null = null;
    try {
      for (const [id, stream] of Object.entries(streams)) {
        if (!stream?.getAudioTracks().length || analysers.current.has(id)) continue;
        ctx ??= new AudioContext();
        const analyser = ctx.createAnalyser(); analyser.fftSize = 512;
        ctx.createMediaStreamSource(stream).connect(analyser);
        analysers.current.set(id, analyser);
      }
    } catch { /* audio level is an enhancement, never a blocker */ }
    const timer = setInterval(() => {
      const now = Date.now(); const loud = new Set<string>();
      for (const [id, analyser] of analysers.current) {
        const buf = new Uint8Array(analyser.fftSize); analyser.getByteTimeDomainData(buf);
        let sum = 0; for (const v of buf) { const d = (v - 128) / 128; sum += d * d; }
        if (Math.sqrt(sum / buf.length) > 0.035) { loud.add(id); if (!since.current.has(id)) since.current.set(id, now); }
        else since.current.delete(id);
      }
      setSpeaking(prev => (prev.size === loud.size && [...loud].every(id => prev.has(id)) ? prev : loud));
      setSustained([...loud].find(id => now - (since.current.get(id) ?? now) > 1200) ?? null);
    }, 160);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { speaking, sustained };
}

type Rect = { x: number; y: number; w: number; h: number; z?: number };
/** Layout rects (fractions of the stage) for duo/grid/class/focus modes. */
export function layoutRects(ids: string[], selfId: string | null, opts: { focusId: string | null; classMode: boolean; teacherId: string | null; stageId: string | null; duoSwap: boolean; pip: { x: number; y: number } | null; sustained: string | null; screenId: string | null; landscape: boolean }): Record<string, Rect> {
  const R: Record<string, Rect> = {}; const put = (id: string, x: number, y: number, w: number, h: number, z = 1) => { R[id] = { x, y, w, h, z }; };
  if (!ids.length) return R;
  if (ids.length === 1) { put(ids[0], 0, 0, 1, 1); return R; }
  const mainId = (opts.focusId && ids.includes(opts.focusId)) ? opts.focusId
    : opts.screenId && ids.includes(opts.screenId) ? opts.screenId
    : opts.classMode ? (ids.includes(opts.stageId ?? '') ? opts.stageId : ids.includes(opts.teacherId ?? '') ? opts.teacherId : ids[0]) : null;
  if (mainId) { put(mainId, 0, 0, 1, 0.72); const rest = ids.filter(id => id !== mainId); rest.forEach((id, i) => put(id, i / rest.length, 0.73, 1 / rest.length, 0.27)); return R; }
  if (ids.length === 2) {
    const pipId = opts.duoSwap ? ids.find(id => id !== selfId) ?? ids[0] : (selfId && ids.includes(selfId) ? selfId : ids[0]);
    const bigId = ids.find(id => id !== pipId) ?? ids[0];
    put(bigId, 0, 0, 1, 1); const p = opts.pip ?? { x: 0.69, y: 0.73 }; put(pipId, p.x, p.y, 0.29, 0.25, 3); return R;
  }
  if (opts.sustained && ids.includes(opts.sustained)) {
    put(opts.sustained, 0, 0, opts.landscape ? 0.62 : 1, opts.landscape ? 1 : 0.58);
    const rest = ids.filter(id => id !== opts.sustained);
    rest.forEach((id, i) => { if (opts.landscape) put(id, 0.63, i / rest.length, 0.37, 1 / rest.length); else put(id, i / rest.length, 0.59, 1 / rest.length, 0.41); });
    return R;
  }
  if (ids.length === 3) {
    if (opts.landscape) { put(ids[0], 0, 0, 0.58, 1); put(ids[1], 0.59, 0, 0.41, 0.495); put(ids[2], 0.59, 0.505, 0.41, 0.495); }
    else { put(ids[0], 0, 0, 1, 0.54); put(ids[1], 0, 0.55, 0.495, 0.45); put(ids[2], 0.505, 0.55, 0.495, 0.45); }
    return R;
  }
  if (ids.length === 4) { ids.forEach((id, i) => put(id, (i % 2) * 0.505, Math.floor(i / 2) * 0.505, 0.495, 0.495)); return R; }
  const rows = [ids.slice(0, Math.ceil(ids.length / 2)), ids.slice(Math.ceil(ids.length / 2))];
  rows.forEach((row, r) => row.forEach((id, i) => put(id, i / row.length, r * 0.505, 1 / row.length, 0.495)));
  return R;
}

/** The reference's full-screen meeting view: participant mosaic, side panel (chat, people, details) and the meeting tools. */
export default function MeetingView({ reactions, roomName, meeting, people, selfId, localStream, remoteStreams, messages, panel, online, onPanel, onSend, onCopyLink }: Props) {
  const [text, setText] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(timer); }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [messages.length, panel]);
  const submit = (event: FormEvent) => { event.preventDefault(); if (!text.trim()) return; onSend(text.trim()); setText(''); };
  // Dynamic camera layouts: duo WhatsApp / grid with speaker / class / focus.
  const [focusId, setFocusId] = useState<string | null>(null);
  const [classMode, setClassMode] = useState(false);
  const [teacherId, setTeacherId] = useState<string | null>(null);
  const [stageId, setStageId] = useState<string | null>(null);
  const [duoSwap, setDuoSwap] = useState(false);
  const [pip, setPip] = useState<{ x: number; y: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const streams: Record<string, MediaStream | null | undefined> = { ...(selfId ? { [selfId]: localStream } : {}), ...remoteStreams };
  const { speaking, sustained } = useSpeaking(streams);
  const screenId = people.find(person => person.screen)?.id ?? null;
  const ids = people.map(person => person.id);
  const rects = layoutRects(ids, selfId, { focusId, classMode, teacherId, stageId, duoSwap, pip, sustained: focusId || classMode ? null : sustained, screenId, landscape: (stageRef.current?.clientWidth ?? 1) >= (stageRef.current?.clientHeight ?? 1) });
  const tapTile = (id: string) => {
    if (dragRef.current?.moved) return;
    if (ids.length === 2 && !classMode && !focusId) { setDuoSwap(v => !v); return; }
    if (classMode && id !== stageId) { setStageId(id); return; }
    setFocusId(current => (current === id ? null : id));
  };
  const dragPip = (event: React.PointerEvent) => {
    if (ids.length !== 2 || classMode || focusId || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (event.type === 'pointerdown') dragRef.current = { x: event.clientX, y: event.clientY, moved: false };
    else if (event.type === 'pointermove' && dragRef.current) {
      if (Math.abs(event.clientX - dragRef.current.x) + Math.abs(event.clientY - dragRef.current.y) > 6) dragRef.current.moved = true;
      if (dragRef.current.moved) setPip({ x: Math.min(0.7, Math.max(0, (event.clientX - rect.left) / rect.width - 0.14)), y: Math.min(0.74, Math.max(0, (event.clientY - rect.top) / rect.height - 0.12)) });
    } else if (event.type === 'pointerup') setTimeout(() => { dragRef.current = null; }, 60);
  };

  return <div className={`meeting-view${panel ? ' with-panel' : ''}`}>
    <div ref={stageRef} className={`meeting-stage is-dynamic${people.length > 1 ? ' is-grid' : ''}`} data-mode={focusId ? 'focus' : classMode ? 'class' : ids.length === 2 ? 'duo' : ids.length > 2 ? 'grid' : 'solo'}>
      {people.map(person => { const r = rects[person.id]; const isPip = ids.length === 2 && !classMode && !focusId && (duoSwap ? person.id !== selfId : person.id === selfId);
        return <div key={person.id} className="meeting-slot" style={r ? { left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%`, zIndex: r.z } : undefined}
          onPointerDown={isPip ? dragPip : undefined} onPointerMove={isPip ? dragPip : undefined} onPointerUp={isPip ? dragPip : undefined}>
          <Tile person={person} self={person.id === selfId} stream={person.id === selfId ? localStream ?? undefined : remoteStreams[person.id]}
            reaction={reactions.filter(item => item.participantId === person.id).at(-1)?.emoji}
            speaking={speaking.has(person.id)} teacher={classMode && person.id === teacherId}
            onTap={() => tapTile(person.id)}
            onTeach={classMode && person.id !== teacherId ? () => { setTeacherId(person.id); setStageId(person.id); } : undefined} />
        </div>; })}
    </div>
    {panel && <aside className="meeting-panel" aria-label={panel === 'chat' ? t('Chat de la reunión') : panel === 'people' ? t('Personas') : t('Detalles de la reunión')}>
      <header><p>{panel === 'chat' ? t('Chat de la reunión') : panel === 'people' ? t('Personas') : t('Detalles de la reunión')}</p><button type="button" className="meeting-panel-close" aria-label={t('Cerrar panel')} title={t('Cerrar panel')} onClick={() => onPanel(null)}><X size={16} /></button></header>
      {panel === 'chat' && <>
        <div className="meeting-chat-history">
          <div className="meeting-chat-spacer" />
          {messages.map(message => message.system
            ? <div className="meeting-chat-system" key={message.id}><span className="meeting-chat-dot" style={{ background: people.find(person => person.id === message.participantId)?.color }}>{initial(message.name)}</span><strong>{message.name}</strong> {t(message.text)}</div>
            : <div className={`meeting-chat-message${message.participantId === selfId ? ' own' : ''}`} key={message.id}><div><strong>{message.name}</strong><time>{new Date(message.createdAt).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}</time></div><p>{message.text}</p></div>)}
          <div ref={end} />
        </div>
        <form className="meeting-composer" onSubmit={submit}>
          <input value={text} onChange={event => setText(event.target.value)} placeholder={t('Mensaje a {name}', { name: roomName })} aria-label={t('Mensaje a {name}', { name: roomName })} maxLength={1000} disabled={!online} />
          <div><button type="button" aria-label={t('Adjuntar archivo')} title={t('Adjuntar archivo')} disabled><Paperclip size={16} /></button><button type="button" aria-label={t('Mencionar')} title={t('Mencionar')} onClick={() => setText(value => `${value}@`)}><AtSign size={16} /></button><button type="button" aria-label={t('Emoji')} title={t('Emoji')} onClick={() => setText(value => `${value}🙂`)}><Smile size={16} /></button><button type="submit" className="meeting-send" aria-label={t('Enviar mensaje')} title={t('Enviar mensaje')} disabled={!online || !text.trim()}><Send size={15} /></button></div>
        </form>
      </>}
      {panel === 'people' && <div className="meeting-panel-body">
        <div className="meeting-panel-actions"><button type="button" className="primary" onClick={onCopyLink}><UserPlus size={15} />{t('Añadir personas')}</button><button type="button" className="meeting-secondary" onClick={onCopyLink}><Link2 size={15} />{t('Enlace de la reunión')}</button></div>
        <div className="meeting-people-heading"><span>{t('Aquí ahora')}</span><span className="meeting-count">{people.length}</span></div>
        <ul className="meeting-people">{people.map(person => <li key={person.id}><span className="meeting-person-avatar" style={{ background: person.color }}>{initial(person.name)}<i className={`status-dot ${person.status}`} /></span><span>{person.name}{person.id === selfId ? t(' (tú)') : ''}</span>{!person.mic && <MicOff size={14} />}</li>)}</ul>
      </div>}
      {panel === 'details' && <div className="meeting-panel-body">
        <button type="button" className="meeting-secondary wide" onClick={onCopyLink}><Link2 size={15} />{t('Enlace de la reunión')}</button>
        <dl className="meeting-details"><div><dt>{t('Inicio')}</dt><dd>{startedLabel(meeting?.startedAt, now)}</dd></div><div><dt>{t('Sala')}</dt><dd>{roomName}</dd></div><div><dt>{t('Personas')}</dt><dd>{t('{n} aquí', { n: people.length })}</dd></div><div><dt>{t('Acceso')}</dt><dd>{meeting?.locked ? t('Privada: nadie más puede entrar') : t('Abierta: otras personas pueden unirse')}</dd></div></dl>
      </div>}
    </aside>}
    <div className="meeting-corner" aria-label={t('Paneles de la reunión')}>
      <button type="button" className={classMode ? 'is-active' : ''} aria-label={t('Modo clase')} title={t('Modo clase: profesor en grande, estudiantes abajo')} aria-pressed={classMode} onClick={() => { setClassMode(v => !v); setFocusId(null); if (!stageId) setStageId(teacherId ?? selfId); }}>🎓</button>
      <button type="button" title="Abrir intérprete independiente (no traduce la reunión todavía)" aria-label="Abrir intérprete independiente" onClick={() => window.open(new URL('../interpreter/', window.location.href).href, '_blank', 'noopener,noreferrer')}>🌐</button>
      <button type="button" className={panel === 'details' ? 'is-active' : ''} aria-label={t('Detalles de la reunión')} title={t('Detalles de la reunión')} aria-pressed={panel === 'details'} onClick={() => onPanel(panel === 'details' ? null : 'details')}><Info size={18} /></button>
      <button type="button" className={panel === 'people' ? 'is-active' : ''} aria-label={t('Personas')} title={t('Personas')} aria-pressed={panel === 'people'} onClick={() => onPanel(panel === 'people' ? null : 'people')}><Users size={18} /><span className="meeting-badge">{people.length}</span></button>
      <button type="button" className={panel === 'chat' ? 'is-active' : ''} aria-label={t('Chat de la reunión')} title={t('Chat de la reunión')} aria-pressed={panel === 'chat'} onClick={() => onPanel(panel === 'chat' ? null : 'chat')}><MessageCircle size={18} /></button>
    </div>
  </div>;
}
