import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { channelById } from "./catalog";
import { closeTelevision, ensureVideo, getTvSnapshot, placeVideo, setTvMode, setTvMuted, setTvVolume, subscribeTv } from "./engine";
import { Entertainment } from "../keloEntertainment/Entertainment";
import { KeloGame } from "../keloEntertainment/KeloGame";
import { t } from "../i18n";

export function KeloTv({ televisionId, onClose, onShare }: { televisionId: string; onClose: () => void; onShare?: (text: string) => void }) {
  const snap = useSyncExternalStore(subscribeTv, getTvSnapshot);
  const screen = useRef<HTMLDivElement>(null);
  const [floatAt, setFloatAt] = useState({ x: 16, y: 72 });
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const channel = channelById(snap.channelId);
  const title = snap.title || channel?.name || t("Televisión");
  const showPicture = snap.mediaKind === "video" || snap.mediaKind === "audio";

  useEffect(() => {
    if (snap.mode !== "wall" || !showPicture) return;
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
  }, [snap.mode, televisionId, showPicture]);

  useLayoutEffect(() => {
    const node = ensureVideo();
    if (snap.mode === "wall" && showPicture) return;
    if (!showPicture) { node.style.display = "none"; return; }
    node.style.display = "block";
    placeVideo(screen.current);
  });

  const shellStyle = snap.mode === "float" ? { left: floatAt.x, top: floatAt.y, width: 280 } : undefined;
  return <section className={`kelo-tv kelo-tv-${snap.mode}`} style={shellStyle} role="dialog" aria-label={t("KELO Entertainment")} onPointerDown={event => event.stopPropagation()}>
    <header onPointerDown={event => {
      if (snap.mode !== "float") return;
      drag.current = { x: event.clientX, y: event.clientY, left: floatAt.x, top: floatAt.y };
      event.currentTarget.setPointerCapture(event.pointerId);
    }} onPointerMove={event => {
      const start = drag.current;
      if (!start) return;
      setFloatAt({ x: Math.max(8, start.left + event.clientX - start.x), y: Math.max(8, start.top + event.clientY - start.y) });
    }} onPointerUp={() => { drag.current = null; }}>
      <strong>{title}</strong>
      <span>{snap.playing ? (snap.mediaKind === "video" && channel ? t("EN DIRECTO") : t("REPRODUCIENDO")) : t("TV")}</span>
      <div>
        <button type="button" onClick={() => setTvMode("wall")}>{t("En el televisor")}</button>
        <button type="button" onClick={() => setTvMode(snap.mode === "float" ? "expanded" : "float")}>{snap.mode === "float" ? t("Ampliar") : t("Flotante")}</button>
        <button type="button" className={snap.muted ? "is-on" : ""} onClick={() => setTvMuted(!snap.muted)}>{snap.muted ? t("Activar sonido") : t("Silenciar")}</button>
        <input type="range" min={0} max={1} step={0.05} value={snap.muted ? 0 : snap.volume} aria-label={t("Volumen")} onChange={event => setTvVolume(Number(event.target.value))} />
        <button type="button" onClick={() => { closeTelevision(); onClose(); }}>{t("Apagar")}</button>
      </div>
    </header>
    {(snap.mode !== "wall" || !showPicture) && <div className={`kelo-tv-screen${snap.mediaKind === "audio" ? " is-audio" : ""}`} ref={screen}>
      {snap.mediaKind === "embed" && snap.embedUrl && <iframe className="kelo-tv-frame" src={snap.embedUrl} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />}
      {snap.mediaKind === "game" && <KeloGame />}
      {snap.mediaKind === "audio" && <b>{title}</b>}
    </div>}
    {snap.error && <p className="kelo-tv-error">{t(snap.error)}</p>}
    {snap.mode === "expanded" && <Entertainment onShare={onShare} />}
    {snap.mode === "wall" && <p className="kelo-tv-wall-note">{showPicture ? t("El canal se ve en el televisor. Puedes seguir caminando.") : t("Este contenido sigue en la ventana. El televisor de la pared reproduce vídeo y radio.")}</p>}
  </section>;
}