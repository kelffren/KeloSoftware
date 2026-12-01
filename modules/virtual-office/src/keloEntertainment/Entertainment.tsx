import { useEffect, useState } from "react";
import { TV_CHANNELS } from "../keloTv/catalog";
import { playChannel, playMedia } from "../keloTv/engine";
import { t } from "../i18n";
import { NOT_CONNECTED, PUBLIC_FILMS, archiveDownload, archivePlayable, archivePoster, archiveSearchUrl, radioSearchUrl, radioStations, readLastPlay, readList, rememberPlay, safeHttps, toggleSaved, youtubeEmbed, youtubeId } from "./media";

type Card = { id: string; title: string; subtitle: string; poster?: string; provider: string; kind: "video" | "audio" | "embed" | "game"; url?: string; archiveId?: string };

async function resolveFilm(identifier: string) {
  const response = await fetch(`https://archive.org/metadata/${encodeURIComponent(identifier)}`);
  if (!response.ok) return null;
  const data = await response.json() as { files?: { name?: string; size?: string; format?: string }[] };
  const file = archivePlayable(data.files);
  return file ? archiveDownload(identifier, file.name) : null;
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

export function Entertainment({ onShare }: { onShare?: (text: string) => void }) {
  const [films, setFilms] = useState<Card[]>(PUBLIC_FILMS.map(film => ({ id: `archive:${film.identifier}`, title: film.title, subtitle: film.year, poster: archivePoster(film.identifier), provider: "archive", kind: "video", archiveId: film.identifier })));
  const [radios, setRadios] = useState<Card[]>([]);
  const [found, setFound] = useState<Card[]>([]);
  const [saved, setSaved] = useState(readList);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [link, setLink] = useState("");
  const [showLimits, setShowLimits] = useState(false);
  const last = readLastPlay();

  useEffect(() => {
    const controller = new AbortController();
    Promise.all(["ES", "US", "DO", "DE"].map(country => fetch(radioSearchUrl("", country), { signal: controller.signal }).then(response => response.json()).catch(() => []))).then(groups => {
      setRadios(radioStations(groups.flat()).map(station => ({ id: `radio:${station.id}`, title: station.name, subtitle: station.country || station.codec || t("Radio"), provider: "radio", kind: "audio", url: station.url })));
    }).catch(() => setRadios([]));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) { setFound([]); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      Promise.all([
        fetch(archiveSearchUrl(clean), { signal: controller.signal }).then(response => response.json()).catch(() => null),
        fetch(radioSearchUrl(clean), { signal: controller.signal }).then(response => response.json()).catch(() => null),
      ]).then(([filmsData, radioData]) => {
        const filmCards: Card[] = (filmsData?.response?.docs ?? []).filter((doc: { identifier?: string }) => typeof doc.identifier === "string").slice(0, 8).map((doc: { identifier: string; title?: string; year?: string }) => ({
          id: `archive:${doc.identifier}`, title: String(doc.title || doc.identifier).slice(0, 80), subtitle: String(doc.year || t("Película")), poster: archivePoster(doc.identifier), provider: "archive", kind: "video" as const, archiveId: doc.identifier,
        }));
        const radioCards = radioStations(radioData).slice(0, 8).map(station => ({ id: `radio:${station.id}`, title: station.name, subtitle: station.country || t("Radio"), provider: "radio", kind: "audio" as const, url: station.url }));
        const liveCards = TV_CHANNELS.filter(channel => `${channel.name} ${channel.countryName}`.toLowerCase().includes(clean.toLowerCase())).map(channel => ({ id: `live:${channel.id}`, title: channel.name, subtitle: channel.countryName, provider: "live", kind: "video" as const }));
        setFound([...liveCards, ...filmCards, ...radioCards]);
      }).catch(() => undefined);
    }, 350);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [query]);

  async function openCard(card: Card) {
    setNotice("");
    const archiveId = card.archiveId || (card.id.startsWith("archive:") ? card.id.slice(8) : "");
    if (archiveId) {
      try {
        const url = await resolveFilm(archiveId);
        if (!url || !safeHttps(url)) { setNotice(t("Esa película no tiene un MP4 reproducible.")); return; }
        const ready = { ...card, url, archiveId };
        rememberPlay(ready);
        playMedia({ id: `archive:${archiveId}`, title: ready.title, url, kind: "video" });
      } catch { setNotice(t("Internet Archive no respondió.")); }
      return;
    }
    playCard(card);
  }

  function resume() {
    if (!last) { playChannel("es-24h"); return; }
    if (last.id.startsWith("live:")) { playChannel(last.id.slice(5)); return; }
    if (last.kind === "game") { playMedia({ id: last.id, title: last.title, kind: "game" }); return; }
    void openCard({ id: last.id, title: last.title, subtitle: "", provider: last.provider || "", kind: (last.kind as Card["kind"]) || "video" });
  }

  function openLink() {
    const id = youtubeId(link);
    const url = id ? youtubeEmbed(id) : null;
    if (!url) { setNotice(t("Pega un enlace de YouTube válido. La búsqueda de YouTube pide una clave y no está activada.")); return; }
    const card: Card = { id: `youtube:${id}`, title: t("Vídeo de YouTube"), subtitle: "YouTube", provider: "youtube", kind: "embed", url };
    setNotice("");
    playCard(card);
  }

  const live: Card[] = TV_CHANNELS.map(channel => ({ id: `live:${channel.id}`, title: channel.name, subtitle: `${channel.countryName} · ${channel.category}`, provider: "live", kind: "video" }));
  const game: Card = { id: "game:kelo", title: t("KELO Gemas"), subtitle: t("Juego original"), provider: "kelo", kind: "game" };
  const continueCard = last ? { id: last.id, title: last.title, subtitle: t("Continuar"), provider: last.provider || "", kind: (last.kind as Card["kind"]) || "video" } : null;

  return <div className="kelo-home">
    <div className="kelo-hero">
      <div>
        <p>{t("KELO Entertainment")}</p>
        <strong>{continueCard?.title || t("24 Horas")}</strong>
        <span>{t("Dentro de la oficina. La señal llega directo del emisor.")}</span>
      </div>
      <div>
        <button type="button" className="is-on" onClick={resume}>{t("Reproducir")}</button>
        {onShare && <button type="button" onClick={() => onShare(t("Estoy viendo {title} en la televisión de la oficina.", { title: continueCard?.title || "24 Horas" }))}>{t("Invitar")}</button>}
      </div>
    </div>
    <div className="kelo-tv-tools">
      <input value={query} onChange={event => setQuery(event.target.value)} placeholder={t("Buscar televisión, películas o radio")} aria-label={t("Buscar")} />
      <button type="button" onClick={() => setShowLimits(value => !value)}>{t("Límites")}</button>
    </div>
    {notice && <p className="kelo-tv-error">{notice}</p>}
    {query.trim().length >= 2 && <Shelf title={t("Resultados")} cards={found} onOpen={openCard} />}
    {saved.length > 0 && <Shelf title={t("Mi lista")} cards={saved.map(item => ({ id: item.id, title: item.title, subtitle: item.provider || "", provider: item.provider || "", kind: (item.kind as Card["kind"]) || "video" }))} onOpen={card => { const known = films.find(film => film.id === card.id) || radios.find(radio => radio.id === card.id) || live.find(item => item.id === card.id); openCard(known || card); }} />}
    <Shelf title={t("Televisión en directo")} cards={live} onOpen={openCard} />
    <Shelf title={t("Películas de dominio público")} cards={films} onOpen={openCard} onSave={card => setSaved(toggleSaved(card))} saved={saved} />
    <Shelf title={t("Radio")} cards={radios} onOpen={openCard} />
    <Shelf title={t("Juego")} cards={[game]} onOpen={openCard} />
    <form className="kelo-link" onSubmit={event => { event.preventDefault(); openLink(); }}>
      <input value={link} onChange={event => setLink(event.target.value)} placeholder={t("Pega un enlace de YouTube")} aria-label={t("Enlace de YouTube")} />
      <button type="submit">{t("Abrir")}</button>
    </form>
    {showLimits && <ul className="kelo-limits">{NOT_CONNECTED.map(item => <li key={item.name}><b>{item.name}.</b> {item.reason}</li>)}</ul>}
    <p className="kelo-tv-rights">{t("KELO no retransmite el contenido. Vídeo y audio salen del proveedor a tu dispositivo.")}</p>
  </div>;
}

function Shelf({ title, cards, onOpen, onSave, saved = [] }: { title: string; cards: Card[]; onOpen: (card: Card) => void; onSave?: (card: Card) => void; saved?: { id: string }[] }) {
  if (!cards.length) return null;
  return <section className="kelo-shelf">
    <h3>{title}</h3>
    <div className="kelo-row">
      {cards.map(card => <div className="kelo-card" key={card.id}>
        <button type="button" onClick={() => onOpen(card)}>
          {card.poster ? <img src={card.poster} alt="" onError={event => { event.currentTarget.style.display = "none"; }} /> : <i />}
          <b>{card.title}</b>
          <small>{card.subtitle}</small>
        </button>
        {onSave && <button type="button" className={saved.some(item => item.id === card.id) ? "kelo-save is-on" : "kelo-save"} onClick={() => onSave(card)}>{saved.some(item => item.id === card.id) ? t("En mi lista") : t("Guardar")}</button>}
      </div>)}
    </div>
  </section>;
}
