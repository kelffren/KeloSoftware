import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { TV_CHANNELS, TV_COUNTRIES, channelById } from "./catalog";
import { closeTelevision, getTvSnapshot, placeVideo, playChannel, setTvMode, setTvMuted, setTvVolume, subscribeTv } from "./engine";
import { t } from "../i18n";

export function KeloTv({ televisionId, onClose }: { televisionId: string; onClose: () => void }) {
  const snap = useSyncExternalStore(subscribeTv, getTvSnapshot);
  const screen = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("ALL");
  const [floatAt, setFloatAt] = useState({ x: 16, y: 72 });
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const channel = channelById(snap.channelId);
  const visible = useMemo(() => TV_CHANNELS.filter(item => (country === "ALL" || item.country === country) && (!query || `${item.name} ${item.countryName} ${item.category}`.toLowerCase().includes(query.toLowerCase()))), [country, query]);

  useEffect(() => {
    if (snap.mode !== "wall") return;
    let frame = 0;
    const follow = () => {
      const glass = document.querySelector(`[data-kelo-tv="${CSS.escape(televisionId)}"]`);
      const rect = glass?.getBoundingClientRect();
      if (rect && rect.width > 8 && rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth) placeVideo(null, rect);
      else placeVideo(null, { left: -9999, top: 0, width: 8, height: 8 });
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [snap.mode, televisionId]);

  useLayoutEffect(() => {
    if (snap.mode === "wall") return;
    placeVideo(screen.current);
  });

  const shellStyle = snap.mode === "float" ? { left: floatAt.x, top: floatAt.y, width: 280 } : undefined;
  return <section className={`kelo-tv kelo-tv-${snap.mode}`} style={shellStyle} role="dialog" aria-label={t("Televisión de la oficina")} onPointerDown={event => event.stopPropagation()}>
    <header onPointerDown={event => {
      if (snap.mode !== "float") return;
      drag.current = { x: event.clientX, y: event.clientY, left: floatAt.x, top: floatAt.y };
      event.currentTarget.setPointerCapture(event.pointerId);
    }} onPointerMove={event => {
      const start = drag.current;
      if (!start) return;
      setFloatAt({ x: Math.max(8, start.left + event.clientX - start.x), y: Math.max(8, start.top + event.clientY - start.y) });
    }} onPointerUp={() => { drag.current = null; }}>
      <strong>{channel?.name ?? t("Televisión")}</strong>
      <span>{snap.playing ? t("EN DIRECTO") : t("TV")}</span>
      <div>
        <button type="button" onClick={() => setTvMode("wall")}>{t("En el televisor")}</button>
        <button type="button" onClick={() => setTvMode(snap.mode === "float" ? "expanded" : "float")}>{snap.mode === "float" ? t("Ampliar") : t("Flotante")}</button>
        <button type="button" onClick={() => { closeTelevision(); onClose(); }}>{t("Apagar")}</button>
      </div>
    </header>
    {snap.mode !== "wall" && <div className="kelo-tv-screen" ref={screen} />}
    {snap.mode === "expanded" && <>
      <div className="kelo-tv-tools">
        <input value={query} onChange={event => setQuery(event.target.value)} placeholder={t("Buscar canal")} aria-label={t("Buscar canal")} />
        <button type="button" className={snap.muted ? "is-on" : ""} onClick={() => setTvMuted(!snap.muted)}>{snap.muted ? t("Activar sonido") : t("Silenciar")}</button>
        <input type="range" min={0} max={1} step={0.05} value={snap.muted ? 0 : snap.volume} aria-label={t("Volumen")} onChange={event => setTvVolume(Number(event.target.value))} />
      </div>
      <div className="kelo-tv-countries">
        <button type="button" className={country === "ALL" ? "is-on" : ""} onClick={() => setCountry("ALL")}>{t("Todos")}</button>
        {TV_COUNTRIES.map(item => <button type="button" key={item.code} className={country === item.code ? "is-on" : ""} onClick={() => setCountry(item.code)}>{item.name}</button>)}
      </div>
      {snap.error && <p className="kelo-tv-error">{t(snap.error)}</p>}
      <ul>
        {visible.map(item => <li key={item.id}><button type="button" className={item.id === snap.channelId ? "is-on" : ""} onClick={() => playChannel(item.id)}><b>{item.name}</b><small>{item.countryName} · {item.category}</small></button></li>)}
      </ul>
      <p className="kelo-tv-rights">{t("Señal directa del emisor. KELO no retransmite el vídeo.")}</p>
    </>}
    {snap.mode === "wall" && <p className="kelo-tv-wall-note">{t("El canal se ve en el televisor. Puedes seguir caminando.")}</p>}
  </section>;
}
