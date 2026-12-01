import { useEffect, useState } from "react";
import { TV_CHANNELS } from "../keloTv/catalog";
import { playChannel, playMedia } from "../keloTv/engine";
import { t } from "../i18n";
import { NOT_CONNECTED, PUBLIC_FILMS, archiveDownload, archivePlayable, archivePoster, archiveSearchUrl, radioSearchUrl, radioStations, readLastPlay, readList, readProgressRatio, rememberPlay, safeHttps, toggleSaved, youtubeEmbed, youtubeId } from "./media";

type Card = { id: string; title: string; subtitle: string; poster?: string; provider: string; kind: "video" | "audio" | "embed" | "game"; url?: string; archiveId?: string; shape: "wide" | "poster" | "square" };
type Lane = "all" | "live" | "films" | "radio" | "game";
type Tab = "home" | "search" | "list";

async function resolveFilm(identifier: string) {
  const response = await fetch(`https://archive.org/metadata/${encodeURIComponent(identifier)}`);
  if (!response.ok) return null;
  const data = await response.json() as { metadata?: { description?: string | string[] }; files?: { name?: string; size?: string; format?: string }[] };
  const file = archivePlayable(data.files);
  const raw = data.metadata?.description;
  const description = (Array.isArray(raw) ? raw[0] : raw || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 280);
  return { url: file ? archiveDownload(identifier, file.name) : null, description };
}

function playCard(card: Card) {
  rememberPlay(card);
  if (card.provider === "live" && card.id.startsWith("live:")) {
    playChannel(card.id.slice(5));
    return;
  }
  if (card.kind === "game") {
    playMedia({ id: card.id, title: card.title, kind: "game" });
    return;
  }
  if (card.url) playMedia({ id: card.id, title: card.title, url: card.url, kind: card.kind === "audio" ? "audio" : card.kind === "embed" ? "embed" : "video" });
}

export function Entertainment({ nowTitle, onShare }: { nowTitle: string; onShare?: (text: string) => void }) {
  const [films, setFilms] = useState<Card[]>(PUBLIC_FILMS.map(filmCard));
  const [radios, setRadios] = useState<Card[]>([]);
  const [found, setFound] = useState<Card[]>([]);
  const [saved, setSaved] = useState(readList);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [link, setLink] = useState("");
  const [lane, setLane] = useState<Lane>("all");
  const [tab, setTab] = useState<Tab>("home");
  const [detail, setDetail] = useState<Card | null>(null);
  const [blurb, setBlurb] = useState("");
  const last = readLastPlay();

  useEffect(() => {
    const controller = new AbortController();
    Promise.all(["ES", "US", "DO", "DE"].map(country => fetch(radioSearchUrl("", country), { signal: controller.signal }).then(response => response.json()).catch(() => []))).then(groups => {
      setRadios(radioStations(groups.flat()).map(station => ({ id: `radio:${station.id}`, title: station.name, subtitle: station.country || station.codec || t("Radio"), provider: "radio", kind: "audio" as const, url: station.url, shape: "square" as const })));
    }).catch(() => setRadios([]));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const clean = query.trim();
    if (tab !== "search" || clean.length < 2) { setFound([]); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      Promise.all([
        fetch(archiveSearchUrl(clean), { signal: controller.signal }).then(response => response.json()).catch(() => null),
        fetch(radioSearchUrl(clean), { signal: controller.signal }).then(response => response.json()).catch(() => null),
      ]).then(([filmsData, radioData]) => {
        const filmCards: Card[] = (filmsData?.response?.docs ?? []).filter((doc: { identifier?: string }) => typeof doc.identifier === "string").slice(0, 8).map((doc: { identifier: string; title?: string; year?: string }) => filmCard({ identifier: doc.identifier, title: String(doc.title || doc.identifier).slice(0, 80), year: String(doc.year || "") }));
        const radioCards: Card[] = radioStations(radioData).slice(0, 8).map(station => ({ id: `radio:${station.id}`, title: station.name, subtitle: station.country || t("Radio"), provider: "radio", kind: "audio", url: station.url, shape: "square" }));
        const liveCards = TV_CHANNELS.filter(channel => `${channel.name} ${channel.countryName}`.toLowerCase().includes(clean.toLowerCase())).map(liveCard);
        setFound([...liveCards, ...filmCards, ...radioCards]);
      }).catch(() => undefined);
    }, 350);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [query, tab]);

  async function openCard(card: Card) {
    setNotice("");
    setBlurb("");
    const archiveId = card.archiveId || (card.id.startsWith("archive:") ? card.id.slice(8) : "");
    if (archiveId) {
      try {
        const resolved = await resolveFilm(archiveId);
        if (!resolved?.url || !safeHttps(resolved.url)) { setNotice(t("Esa película no tiene un MP4 reproducible.")); return; }
        const ready = { ...card, url: resolved.url, archiveId };
        setBlurb(resolved.description);
        rememberPlay(ready);
        playMedia({ id: `archive:${archiveId}`, title: ready.title, url: resolved.url, kind: "video" });
        setDetail(ready);
      } catch { setNotice(t("Internet Archive no respondió.")); }
      return;
    }
    playCard(card);
    setDetail(null);
  }

  function openLink() {
    const id = youtubeId(link);
    const url = id ? youtubeEmbed(id) : null;
    if (!url) { setNotice(t("Pega un enlace de YouTube válido. La búsqueda de YouTube pide una clave y no está activada.")); return; }
    const card: Card = { id: `youtube:${id}`, title: t("Vídeo de YouTube"), subtitle: "YouTube", provider: "youtube", kind: "embed", url, shape: "wide" };
    setNotice("");
    playCard(card);
  }

  const live = TV_CHANNELS.map(liveCard);
  const game: Card = { id: "game:kelo", title: t("KELO Gemas"), subtitle: t("Juego original"), provider: "kelo", kind: "game", shape: "square" };
  const featured = films[0];
  const continueCard = last && last.title !== nowTitle ? { id: last.id, title: last.title, subtitle: last.provider || "", provider: last.provider || "", kind: (last.kind as Card["kind"]) || "video", shape: "wide" as const } : null;
  const show = (name: Lane) => lane === "all" || lane === name;

  return <div className="kelo-browse">
    <div className="kelo-home">
    <div className="kelo-pills" role="tablist">
      {([["all", t("Para ti")], ["live", t("En directo")], ["films", t("Películas")], ["radio", t("Radio")], ["game", t("Juegos")]] as const).map(([id, label]) => <button type="button" key={id} className={lane === id && tab === "home" ? "is-on" : ""} onClick={() => { setTab("home"); setLane(id); }}>{label}</button>)}
    </div>
    {notice && <p className="kelo-tv-error">{notice}</p>}
    {tab === "home" && <>
      {show("films") && featured && <section className="kelo-billboard" style={featured.poster ? { backgroundImage: `linear-gradient(180deg, #14141400 20%, #141414 100%), url(${featured.poster})` } : undefined}>
        <p>{t("Destacado")}</p>
        <strong>{featured.title}</strong>
        <span>{featured.subtitle}</span>
        <div>
          <button type="button" className="is-play" onClick={() => void openCard(featured)}>{t("Reproducir")}</button>
          <button type="button" onClick={() => setSaved(toggleSaved(featured))}>{saved.some(item => item.id === featured.id) ? t("En mi lista") : t("Mi lista")}</button>
          {onShare && <button type="button" onClick={() => onShare(t("Estoy viendo {title} en la televisión de la oficina.", { title: nowTitle }))}>{t("Invitar")}</button>}
        </div>
      </section>}
      {continueCard && <Shelf title={t("Continuar viendo")} cards={[{ ...continueCard, poster: continueCard.id.startsWith("archive:") ? archivePoster(continueCard.id.slice(8)) : undefined }]} ratio={readProgressRatio(continueCard.id)} onOpen={card => { const known = films.find(film => film.id === card.id) || radios.find(radio => radio.id === card.id) || live.find(item => item.id === card.id); void openCard(known || card); }} />}
      {show("live") && <Shelf title={t("Televisión en directo")} cards={live} wide onOpen={card => { setDetail(card); }} />}
      {show("films") && <Shelf title={t("Películas de dominio público")} cards={films} onOpen={card => setDetail(card)} />}
      {show("radio") && <Shelf title={t("Radio")} cards={radios} onOpen={card => setDetail(card)} />}
      {show("game") && <Shelf title={t("Juegos")} cards={[game]} onOpen={card => void openCard(card)} />}
    </>}
    {tab === "search" && <div className="kelo-search">
      <input value={query} onChange={event => setQuery(event.target.value)} placeholder={t("Buscar televisión, películas o radio")} aria-label={t("Buscar")} />
      <Shelf title={t("Resultados")} cards={found} onOpen={card => setDetail(card)} />
      <form className="kelo-link" onSubmit={event => { event.preventDefault(); openLink(); }}>
        <input value={link} onChange={event => setLink(event.target.value)} placeholder={t("Pega un enlace de YouTube")} aria-label={t("Enlace de YouTube")} />
        <button type="submit">{t("Abrir")}</button>
      </form>
      <p className="kelo-tv-rights">{t("KELO no retransmite el contenido. Vídeo y audio salen del proveedor a tu dispositivo.")}</p>
    </div>}
    {tab === "list" && <>
      <Shelf title={t("Mi lista")} cards={saved.map(item => ({ id: item.id, title: item.title, subtitle: item.provider || "", provider: item.provider || "", kind: (item.kind as Card["kind"]) || "video", shape: "poster" as const, poster: item.id.startsWith("archive:") ? archivePoster(item.id.slice(8)) : undefined }))} onOpen={card => { const known = films.find(film => film.id === card.id) || radios.find(radio => radio.id === card.id) || live.find(item => item.id === card.id); setDetail(known || card); }} />
      {saved.length === 0 && <p className="kelo-tv-rights">{t("Todavía no has guardado nada.")}</p>}
      <details className="kelo-limits">
        <summary>{t("Límites")}</summary>
        <ul>{NOT_CONNECTED.map(item => <li key={item.name}><b>{item.name}.</b> {item.reason}</li>)}</ul>
      </details>
    </>}
    </div>
    <nav className="kelo-tabs">
      <button type="button" className={tab === "home" ? "is-on" : ""} onClick={() => setTab("home")}>{t("Para ti")}</button>
      <button type="button" className={tab === "search" ? "is-on" : ""} onClick={() => setTab("search")}>{t("Buscar")}</button>
      <button type="button" className={tab === "list" ? "is-on" : ""} onClick={() => setTab("list")}>{t("Mi lista")}</button>
    </nav>
    {detail && <div className="kelo-detail" role="dialog" aria-label={detail.title}>
      {detail.poster && <img src={detail.poster} alt="" />}
      <strong>{detail.title}</strong>
      <span>{detail.subtitle}</span>
      {blurb && <p>{blurb}</p>}
      <div>
        <button type="button" className="is-play" onClick={() => void openCard(detail)}>{t("Reproducir")}</button>
        <button type="button" onClick={() => setSaved(toggleSaved(detail))}>{saved.some(item => item.id === detail.id) ? t("En mi lista") : t("Mi lista")}</button>
        <button type="button" onClick={() => setDetail(null)}>{t("Cerrar")}</button>
      </div>
    </div>}
  </div>;
}

function filmCard(film: { identifier: string; title: string; year: string }): Card {
  return { id: `archive:${film.identifier}`, title: film.title, subtitle: film.year || t("Película"), poster: archivePoster(film.identifier), provider: "archive", kind: "video", archiveId: film.identifier, shape: "poster" };
}

function liveCard(channel: { id: string; name: string; countryName: string; category: string }): Card {
  return { id: `live:${channel.id}`, title: channel.name, subtitle: `${channel.countryName} · ${channel.category}`, provider: "live", kind: "video", shape: "wide" };
}

function Shelf({ title, cards, onOpen, wide, ratio = 0 }: { title: string; cards: Card[]; onOpen: (card: Card) => void; wide?: boolean; ratio?: number }) {
  if (!cards.length) return null;
  return <section className={`kelo-shelf${wide ? " is-wide" : ""}`}>
    <h3>{title}</h3>
    <div className="kelo-row">
      {cards.map(card => <button type="button" className={`kelo-card is-${card.shape}`} key={card.id} onClick={() => onOpen(card)}>
        <span className="kelo-art">{card.poster && <img src={card.poster} alt="" onError={event => { event.currentTarget.remove(); }} />}<i>{card.title.slice(0, 22)}</i></span>
        {card.poster && <b>{card.title}</b>}
        {ratio > 0 && <span className="kelo-progress"><em style={{ width: `${Math.round(ratio * 100)}%` }} /></span>}
      </button>)}
    </div>
  </section>;
}
