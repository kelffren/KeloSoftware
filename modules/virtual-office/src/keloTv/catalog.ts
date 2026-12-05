import { GENERATED_CHANNELS } from './generated';
export type TvChannel = {
  id: string;
  name: string;
  country: string;
  countryName: string;
  category: string;
  url: string;
  source: string;
};

/** Señales públicas del propio emisor. El vídeo no pasa por KELO. */
export const TV_CHANNELS: TvChannel[] = [
  { id: "es-24h", name: "24 Horas", country: "ES", countryName: "España", category: "Noticias", url: "https://rtvelivestream.rtve.es/rtvesec/24h/24h_main_dvr.m3u8", source: "rtve.es" },
  { id: "es-3cat", name: "3CatInfo", country: "ES", countryName: "España", category: "Noticias", url: "https://directes-tv-int.3catdirectes.cat/live-origin/canal324-hls/master.m3u8", source: "3cat.cat" },
  { id: "fr-f24-es", name: "France 24 Español", country: "FR", countryName: "Francia", category: "Noticias", url: "https://live.france24.com/hls/live/2037220-b/F24_ES_HI_HLS/master_5000.m3u8", source: "france24.com" },
  { id: "do-canal4", name: "Canal 4 RD", country: "DO", countryName: "República Dominicana", category: "Entretenimiento", url: "https://cdn.protvradiostream.com/canal4rd-1/ngrp:canal4rd-1_all/playlist.m3u8", source: "protvradiostream.com" },
  { id: "do-rtvd", name: "Canal 17 RTVD", country: "DO", countryName: "República Dominicana", category: "Canales regionales", url: "https://cdn.protvradiostream.com/rtvd17/ngrp:rtvd17_all/playlist.m3u8", source: "protvradiostream.com" },
  { id: "do-telenews", name: "Telenews", country: "DO", countryName: "República Dominicana", category: "Noticias", url: "https://stream1.28tv.online/TeleNewsCanal40/index.m3u8", source: "28tv.online" },
  { id: "mx-once", name: "Canal Once", country: "MX", countryName: "México", category: "Cultura", url: "https://vivo.canaloncelive.tv/securepkgr3/oncemexico/playlist.m3u8", source: "canaloncelive.tv" },
  { id: "mx-congreso", name: "Canal del Congreso", country: "MX", countryName: "México", category: "Noticias", url: "https://ccstreaming.packet.mx/WebRTCAppEE/streams/45.1_kd5oiNTTWO0gEOFc431277834.m3u8", source: "canal.congreso.gob.mx" },
  { id: "us-bloomberg", name: "Bloomberg TV", country: "US", countryName: "Estados Unidos", category: "Noticias", url: "https://www.bloomberg.com/media-manifest/streams/us.m3u8", source: "bloomberg.com" },
  { id: "de-dw", name: "DW English", country: "DE", countryName: "Alemania", category: "Noticias", url: "https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8", source: "dw.com" },
  { id: "de-tagesschau", name: "tagesschau24", country: "DE", countryName: "Alemania", category: "Noticias", url: "https://tagesschau.akamaized.net/hls/live/2020115/tagesschau/tagesschau_1/master.m3u8", source: "tagesschau.de" },
  { id: "qa-aje", name: "Al Jazeera English", country: "QA", countryName: "Catar", category: "Noticias", url: "https://live-hls-apps-aje-fa.getaj.net/AJE/index.m3u8", source: "aljazeera.com" },
  { id: "ve-telesur", name: "teleSUR", country: "VE", countryName: "Venezuela", category: "Noticias", url: "https://mblesmain01.telesur.ultrabase.net/mbliveMain/hd/playlist.m3u8", source: "telesur.net" },
  { id: "ar-fueguina", name: "TV Pública Fueguina", country: "AR", countryName: "Argentina", category: "Canales regionales", url: "https://nd106.republicaservers.com/hls/c8094/index.m3u8", source: "republicaservers.com" },
  { id: "fr-info", name: "franceinfo", country: "FR", countryName: "Francia", category: "Noticias", url: "https://r.eu.cdn-redge.media/livehls/oeu/mt/live/france_info/live.livx/playlist.m3u8", source: "franceinfo.fr" },
  ...GENERATED_CHANNELS,
];

export const TV_COUNTRIES = [...new Map(TV_CHANNELS.map(channel => [channel.country, channel.countryName])).entries()].map(([code, name]) => ({ code, name }));

export function isTelevision(kind: string | undefined) {
  return !!kind && /television|televisor/i.test(kind);
}

export function channelById(id: string | null) {
  return TV_CHANNELS.find(channel => channel.id === id) ?? null;
}
