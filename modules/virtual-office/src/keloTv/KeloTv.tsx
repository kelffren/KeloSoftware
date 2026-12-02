import { FloatingWindow } from '../FloatingWindow';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { YouTubePanel } from "./YouTubePanel";
import { channelById } from "./catalog";
import { closeTelevision, ensureVideo, setPictureSuspended, getTvSnapshot, placeVideo, seekTv, setTvMode, setTvMuted, setTvVolume, subscribeTv, toggleTvPlayback } from "./engine";
import { Entertainment } from "../keloEntertainment/Entertainment";
import { KeloGame } from "../keloEntertainment/KeloGame";
import { progressRatio } from "../keloEntertainment/media";
import { t } from "../i18n";

export function KeloTv({ televisionId, onClose, onShare }: { televisionId: string; onClose: () => void; onShare?: (text: string) => void }) {
  const snap = useSyncExternalStore(subscribeTv, getTvSnapshot);
  const screen = useRef<HTMLDivElement>(null);
  const channel = channelById(snap.channelId);
  const title = snap.title || channel?.name || t("Televisión");
  const showPicture = snap.mediaKind === "video" || snap.mediaKind === "audio";
  const canSeek = snap.duration > 1 && snap.mediaKind === "video" && !channel;
  const live = Boolean(channel) && snap.mediaKind === "video";
  // IPTV | YouTube share this one window. The IPTV <video> node is never unmounted: on the YouTube tab it is paused and hidden.
  const [source, setSource] = useState<"iptv" | "youtube">("iptv");
  const youtube = source === "youtube";

  useEffect(() => {
    if (snap.mode !== "wall" || !showPicture || youtube) return;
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
  }, [snap.mode, televisionId, showPicture, youtube]);

  useLayoutEffect(() => {
    const node = ensureVideo();
    if (youtube) { node.style.display = "none"; return; }
    if (snap.mode === "wall" && showPicture) return;
    if (!showPicture) { node.style.display = "none"; return; }
    node.style.display = "block";
    if (!document.fullscreenElement && !((node as HTMLVideoElement & { webkitDisplayingFullscreen?: boolean }).webkitDisplayingFullscreen)) placeVideo(screen.current);
  });

  useEffect(() => {
    ensureVideo();
    setPictureSuspended(youtube);
  }, [youtube]);

  const shell = useRef<HTMLElement>(null);
  const [videoOnly, setVideoOnly] = useState(false);
  const nativeFullscreen = useRef(false);
  const [glass, setGlass] = useState(true);

  useEffect(() => {
    const node = ensureVideo();
    const leaveNative = () => {
      if (!nativeFullscreen.current || document.fullscreenElement) return;
      nativeFullscreen.current = false;
      setVideoOnly(false);
    };
    const endWebkit = () => { nativeFullscreen.current = false; setVideoOnly(false); };
    document.addEventListener("fullscreenchange", leaveNative);
    node.addEventListener("webkitendfullscreen", endWebkit);
    return () => {
      document.removeEventListener("fullscreenchange", leaveNative);
      node.removeEventListener("webkitendfullscreen", endWebkit);
    };
  }, []);

  useEffect(() => {
    if (!videoOnly) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && !nativeFullscreen.current) leaveCinema(); };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  function tellWindow(action: "full" | "mini" | "window" | "glass" | "glass-on") {
    window.dispatchEvent(new CustomEvent("kelo-window", { detail: { id: "television", action } }));
  }

  function goCinema() {
    const node = ensureVideo() as HTMLVideoElement & { webkitEnterFullscreen?: () => void; webkitSupportsFullscreen?: boolean };
    if (snap.mediaKind === "video" && typeof node.webkitEnterFullscreen === "function" && node.webkitSupportsFullscreen !== false) {
      try { node.webkitEnterFullscreen(); return; } catch { /* use video-only fallback */ }
    }
    const host = screen.current;
    if (host?.requestFullscreen) {
      nativeFullscreen.current = true;
      setVideoOnly(true);
      void host.requestFullscreen().catch(() => { nativeFullscreen.current = false; });
    } else setVideoOnly(true);
  }

  function leaveCinema() {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    nativeFullscreen.current = false;
    setVideoOnly(false);
  }

  function minimize() {
    setGlass(true);
    tellWindow("glass-on");
    tellWindow("mini");
    setTvMode("float");
  }

  // Window minimize (title bar, FloatingWindow) and IPTV fullscreen (button over the picture) are different controls.
  // Minimizing never changes playback: the window collapses to its bar, the <video> and the YouTube iframe stay mounted,
  // and whatever was playing keeps playing (like a background player). Leaving fullscreen first keeps the two states from clashing.
  return <FloatingWindow id="television" title={title} glass minimizedBar labels={{ minimize: t("Minimizar ventana de la tele"), restore: t("Restaurar ventana de la tele") }} onMinimizeChange={(min) => { if (min) leaveCinema(); }} onClose={() => { closeTelevision(); onClose(); }}>
    <section ref={shell} className={`kelo-tv kelo-tv-${snap.mode}${glass || snap.mode === "float" ? " is-glass" : ""}`} style={{ position: "relative", inset: "auto", width: "100%", height: snap.mode === "cinema" || snap.mode === "float" ? "100%" : "auto", maxHeight: "none", zIndex: "auto", transform: "none", boxShadow: "none", background: "transparent" }} aria-label={t("KELO Entertainment")}>
    <header className="kelo-top">
      {snap.mode !== "float" && <b className="kelo-mark">KELO</b>}
      {snap.mode !== "expanded" && <strong className="kelo-now">{title}</strong>}
      <div>
        {snap.mode !== "float" && snap.mode !== "cinema" && <button type="button" onClick={() => setTvMode(snap.mode === "wall" ? "expanded" : "wall")}>{snap.mode === "wall" ? t("Catálogo") : t("En el televisor")}</button>}
        {snap.mode === "cinema" && <button type="button" onClick={leaveCinema}>{t("Ventana")}</button>}
        {snap.mode === "float" && <button type="button" onClick={() => setTvMode("expanded")}>{t("Ampliar")}</button>}
        <button type="button" onClick={() => { closeTelevision(); onClose(); }}>{t("Cerrar")}</button>
      </div>
    </header>
    {snap.mode !== "cinema" && <div className="kelo-source" role="tablist" aria-label={t("Fuente de la televisión")} data-testid="kelo-source">
      <button type="button" role="tab" aria-selected={!youtube} data-source="iptv" onClick={() => setSource("iptv")}>IPTV</button>
      <button type="button" role="tab" aria-selected={youtube} data-source="youtube" onClick={() => { setSource("youtube"); if (videoOnly) leaveCinema(); }}>YouTube</button>
    </div>}
    {youtube && <YouTubePanel compact={snap.mode === "float"} />}
    {(snap.mode !== "wall" || !showPicture) && <div hidden={youtube} className={`kelo-tv-screen${snap.mediaKind === "audio" ? " is-audio" : ""}`} ref={screen} data-video-only={videoOnly ? true : undefined} style={videoOnly ? { position: "fixed", inset: 0, width: "100vw", height: "100dvh", maxHeight: "none", aspectRatio: "auto", zIndex: 2147483647, background: "#000" } : undefined}>
      {videoOnly && <style>{`.kelo-tv-screen:fullscreen { background:#000; width:100%; height:100%; } .kelo-tv-screen:fullscreen video, .kelo-tv-screen[data-video-only] video { object-fit:contain!important; } section[role=region]:has([data-video-only]) { z-index:2147483647!important; backdrop-filter:none!important; -webkit-backdrop-filter:none!important; }`}</style>}
      {snap.mediaKind === "embed" && snap.embedUrl && <iframe className="kelo-tv-frame" src={snap.embedUrl} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />}
      {snap.mediaKind === "game" && <KeloGame />}
      {!youtube && (snap.mediaKind === "video" || snap.mediaKind === "embed") && <button type="button" data-no-drag data-testid="kelo-iptv-fullscreen" aria-pressed={videoOnly} aria-label={videoOnly ? t("Salir de la pantalla completa del IPTV") : t("Pantalla completa del IPTV")} title={videoOnly ? t("Salir de la pantalla completa del IPTV") : t("Pantalla completa del IPTV")} onClick={videoOnly ? leaveCinema : goCinema} style={{position:"absolute",right:videoOnly?"calc(12px + env(safe-area-inset-right))":8,bottom:videoOnly?"calc(12px + env(safe-area-inset-bottom))":8,zIndex:12,width:44,height:44,display:"grid",placeItems:"center",padding:0,borderRadius:10,background:"#000b",color:"#fff",touchAction:"manipulation"}}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">{videoOnly ? <path d="M4 14h6v6 M20 10h-6V4 M14 10l7-7 M3 21l7-7"/> : <path d="M9 3H3v6 M15 3h6v6 M21 15v6h-6 M3 15v6h6"/>}</svg></button>}
      {showPicture && !videoOnly && <div className="kelo-tv-caption" style={{paddingRight:60}}><strong>{title}</strong>{live && <em>{t("EN DIRECTO")}</em>}</div>}
    </div>}
    {snap.mode !== "wall" && !youtube && <div className="kelo-transport">
      {showPicture && <button type="button" className="is-play" onClick={() => toggleTvPlayback()}>{snap.playing ? t("Pausa") : t("Reproducir")}</button>}
      {canSeek && <button type="button" onClick={() => seekTv(-10)}>{t("−10 s")}</button>}
      {canSeek && <button type="button" onClick={() => seekTv(10)}>{t("+10 s")}</button>}
      <button type="button" onClick={() => setTvMuted(!snap.muted)}>{snap.muted ? t("Activar sonido") : t("Silenciar")}</button>
      
      <button type="button" onClick={minimize}>{t("Mini")}</button>
      {snap.mode === "expanded" && <button type="button" className={glass ? "is-on" : ""} onClick={() => { setGlass(value => !value); tellWindow("glass"); }}>{t("Cristal")}</button>}
      <input type="range" min={0} max={1} step={0.05} value={snap.muted ? 0 : snap.volume} aria-label={t("Volumen")} onChange={event => setTvVolume(Number(event.target.value))} />
    </div>}
    {canSeek && snap.mode !== "wall" && !youtube && <div className="kelo-scrub" aria-hidden="true"><i style={{ width: `${progressRatio(snap.currentTime, snap.duration) * 100}%` }} /></div>}
    {snap.error && !youtube && <p className="kelo-tv-error">{t(snap.error)}</p>}
    {snap.mode === "expanded" && <div hidden={youtube}><Entertainment nowTitle={title} onShare={onShare} /></div>}
    {snap.mode === "wall" && <p className="kelo-tv-wall-note">{youtube ? t("YouTube se ve solo en esta ventana. El televisor de la pared reproduce IPTV.") : showPicture ? t("El canal se ve en el televisor. Puedes seguir caminando.") : t("Este contenido sigue en la ventana. El televisor de la pared reproduce vídeo y radio.")}</p>}
  </section></FloatingWindow>;
}
