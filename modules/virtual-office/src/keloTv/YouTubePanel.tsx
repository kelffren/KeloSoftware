import { useEffect, useRef, useState, type FormEvent } from "react";
import LiteYouTubeEmbed from "react-lite-youtube-embed";
import "react-lite-youtube-embed/dist/LiteYouTubeEmbed.css";
import { officeConfig, officeEndpoint } from "../config";
import { youtubeErrorText, youtubeParse, youtubeThumb } from "../keloEntertainment/media";
import { t } from "../i18n";

type Result = { id: string; title: string; channel: string; duration: string; thumb: string };
type Picked = { id: string; title: string };

// Remembered for this browser session, so closing and reopening the television keeps the last video on screen.
let remembered: Picked | null = null;

/** A pasted link or ID is read locally. Plain words are a search, but only when the server says search is available. */
const looksLikeLink = (text: string) => !/\s/.test(text) && /[./:]/.test(text);

export function YouTubePanel({ compact = false }: { compact?: boolean }) {
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<Picked | null>(remembered);
  const [notice, setNotice] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  // Text search is offered only when the office server reports it (/config). Static Pages never does; a failed request turns it off.
  const [canSearch, setCanSearch] = useState(() => officeConfig().ytSearch === true);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  function play(next: Picked) {
    remembered = next;
    setPicked(next);
    setResults([]);
    setNotice("");
  }

  async function search(query: string) {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(officeEndpoint(`/api/yt/search?q=${encodeURIComponent(query)}`), { signal: controller.signal });
      if (response.status === 429) { setNotice(t("Demasiadas búsquedas seguidas. Espera un minuto o pega un enlace.")); return; }
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json() as { items?: Result[] };
      const items = (data.items ?? []).filter(item => /^[\w-]{11}$/.test(item.id)).slice(0, 10);
      setResults(items);
      if (!items.length) setNotice(t("No encontré vídeos para esa búsqueda."));
    } catch (cause) {
      if ((cause as Error).name === "AbortError") return;
      setCanSearch(false);
      setResults([]);
      setNotice(t("La búsqueda no está disponible ahora. Pega un enlace de YouTube o el ID de 11 caracteres."));
    } finally { if (abort.current === controller) setBusy(false); }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const value = text.trim();
    const parsed = youtubeParse(value);
    if (parsed.id) { play({ id: parsed.id, title: t("Vídeo de YouTube") }); setText(""); return; }
    if (canSearch && value.length >= 2 && !looksLikeLink(value)) { void search(value); return; }
    setResults([]);
    setNotice(t(youtubeErrorText(parsed.error ?? "invalid")) + (!canSearch && !looksLikeLink(value) && value ? ` ${t("La búsqueda por texto no está activada en esta oficina.")}` : ""));
  }

  return <div className={`kelo-yt${compact ? " is-compact" : ""}`} data-testid="kelo-yt-panel" data-search={canSearch ? "on" : "off"}>
    {!compact && <form className="kelo-yt-form" onSubmit={submit}>
      <input value={text} onChange={event => setText(event.target.value)} placeholder={canSearch ? t("Pega un enlace, el ID de 11 caracteres o busca") : t("Pega un enlace de YouTube o el ID de 11 caracteres")} aria-label={canSearch ? t("Enlace, ID o búsqueda de YouTube") : t("Enlace o ID de YouTube")} autoComplete="off" spellCheck={false} />
      <button type="submit" disabled={busy}>{canSearch ? t("Ver o buscar") : t("Ver")}</button>
    </form>}
    {notice && !compact && <p className="kelo-tv-error" role="status">{notice}</p>}
    {busy && <p className="kelo-yt-hint">{t("Buscando…")}</p>}
    {results.length > 0 && !compact && <ul className="kelo-yt-results" data-testid="kelo-yt-results">
      {results.map(item => <li key={item.id}><button type="button" onClick={() => play({ id: item.id, title: item.title })}>
        <img src={youtubeThumb(item.id) ?? item.thumb} alt="" loading="lazy" width={96} height={54} />
        <span><strong>{item.title}</strong><em>{[item.channel, item.duration].filter(Boolean).join(" · ")}</em></span>
      </button></li>)}
    </ul>}
    {picked
      ? <div className="kelo-yt-player" data-testid="kelo-yt-player" data-video-id={picked.id}>
        <LiteYouTubeEmbed key={picked.id} id={picked.id} title={picked.title} cookie={false} poster="mqdefault" params="rel=0&modestbranding=1" lazyLoad noscriptFallback={false} />
      </div>
      : !compact && !results.length && <p className="kelo-yt-hint">{t("Pega un enlace de YouTube y el vídeo aparece aquí. Se carga al pulsar play.")}</p>}
    {!compact && <p className="kelo-tv-rights">{t("KELO no retransmite el contenido. El vídeo sale de YouTube (youtube-nocookie.com) a tu dispositivo.")}</p>}
  </div>;
}
