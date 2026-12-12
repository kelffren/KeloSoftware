// KELO RPG · Iconografía PINTADA (orden total visual20, regla dura de assets)
// ============================================================================
// Ningún icono se dibuja con código: icon() devuelve la pieza pintada de cada
// concepto (fiel/r7/r8 ya en el repo + assets/orden generados en hoja Atenas
// oro/laurel). El código solo monta la imagen. Cero emojis-icono: los emojis
// del servidor se traducen en visual.mjs a estos nombres.
// ============================================================================

const A = './assets/';
const PAINTED = {
  coin: 'fiel/moneda-buho', word: 'r7/ui/iconos/palabra-aa',
  crown: 'r8/objetos/corona-5-puntas', honor: 'orden/icono-trofeo',
  hero: 'fiel/icono-personaje', learn: 'fiel/icono-aprender',
  swords: 'orden/icono-espadas', market: 'fiel/icono-mercado',
  banner: 'fiel/icono-clan', backpack: 'fiel/icono-mochila',
  hammer: 'fiel/icono-forja', gemshop: 'r8/ui/iconos/llave',
  book: 'r8/ui/iconos/nav-aprender', constellation: 'r7/ui/iconos/especial-rayo',
  boss: 'r8/ui/iconos/nav-pelear', team: 'fiel/icono-clan',
  trophy: 'orden/icono-trofeo', map: 'r7/ui/iconos/mapa',
  helmet: 'r8/ui/iconos/equipo-casco', armor: 'r7/objetos/armadura-pintada',
  sword: 'r8/ui/iconos/equipo-espada', boots: 'r7/ui/iconos/equipo-botas',
  shield: 'fiel/habilidad-escudo', heart: 'orden/icono-corazon',
  star: 'orden/icono-estrella', spark: 'r7/ui/iconos/especial-llama',
  flame: 'r7/ui/iconos/especial-llama', check: 'orden/icono-check',
  warn: 'orden/icono-campana', sound: 'orden/icono-sonido',
  scroll: 'orden/icono-pergamino', door: 'r8/ui/iconos/llave',
  subway: 'r10/minimapa/poi-subway', receipt: 'orden/icono-pergamino',
  briefcase: 'fiel/icono-mochila', house: 'fiel/icono-templo',
  snow: 'r8/ui/iconos/pluma-fenix-verde', castle: 'fiel/icono-templo',
  tree: 'r8/ui/iconos/recurso-esmeralda', sprout: 'r8/ui/iconos/recurso-esmeralda',
  brick: 'r8/ui/iconos/piedra-vida', robot: 'r7/ui/iconos/nav-heroe',
  skull: 'r8/ui/iconos/nav-pelear', statue: 'fiel/icono-templo',
  target: 'orden/icono-diana', pickaxe: 'orden/icono-pico',
  diamond: 'r8/ui/iconos/recurso-zafiro', ruby: 'r8/ui/iconos/recurso-rubi',
  sapphire: 'r8/ui/iconos/recurso-zafiro', emerald: 'r8/ui/iconos/recurso-esmeralda',
  flag: 'r8/mapa/medallon-bandera-blanca', blackflag: 'r8/mapa/medallon-asedio-espadas',
  chain: 'r8/ui/iconos/llave', building: 'fiel/icono-templo',
  medal: 'orden/icono-trofeo', glove: 'r7/ui/iconos/accion-atacar',
  wheat: 'r7/ui/iconos/recurso-oro', anchor: 'r7/ui/iconos/mapa',
  store: 'fiel/icono-mercado', school: 'fiel/icono-aprender',
  hat: 'r8/objetos/corona-5-puntas', chat: 'fiel/icono-chat',
  people: 'fiel/icono-clan', news: 'orden/icono-pergamino',
  search: 'orden/icono-lupa', play: 'orden/icono-play',
  refresh: 'orden/icono-refrescar', moon: 'fiel/habilidad-rayo',
  palm: 'r8/ui/iconos/recurso-esmeralda', bolt: 'fiel/icono-rayo',
  wind: 'r8/ui/iconos/pluma-fenix-verde', feather: 'r8/ui/iconos/pluma-fenix-verde',
  drop: 'fiel/habilidad-cura', bounce: 'r7/ui/iconos/accion-revivir',
  heal: 'fiel/habilidad-cura', revive: 'r7/ui/iconos/accion-revivir',
  protect: 'r7/ui/iconos/accion-proteger', attack: 'r7/ui/iconos/accion-atacar',
  box: 'r7/ui/iconos/cofre', arena: 'r7/ui/iconos/accion-atacar',
  muscle: 'r7/ui/iconos/accion-atacar', boom: 'r7/ui/iconos/especial-llama',
  camera: 'orden/icono-lupa', signal: 'orden/icono-campana',
  lion: 'r8/ui/iconos/nav-clan', wolf: 'r8/mapa/medallon-propio-escudo',
  eagle: 'r8/ui/iconos/nav-clan', dragon: 'r8/ui/iconos/nav-clan',
  bell: 'orden/icono-campana', compass: 'orden/icono-brujula',
  dot: 'r7/ui/iconos/recurso-oro', 'k-seal': 'fiel/laurel-dorado',
  'shield-emblem': 'r8/mapa/medallon-propio-escudo',
  'stone-star': 'r8/ui/iconos/piedra-vida',
  volver: 'orden/icono-volver', cerrar: 'orden/icono-cerrar',
};

export function icon(name, cls = '') {
  const art = PAINTED[name] || PAINTED.spark;
  return `<img class="k-ic k-ic-painted ${cls}" src="${A}${art}.webp" alt="" aria-hidden="true" loading="lazy">`;
}
export const hasIcon = (name) => Boolean(PAINTED[name]);

/** Cofre pintado (r7), mismo en sus estados; la ceremonia anima la pieza. */
export function chestSVG(state = 'closed', cls = '') {
  return `<img class="k-chest k-chest-${state} ${cls}" src="${A}r7/ui/iconos/cofre.webp" alt="" aria-hidden="true">`;
}

const BOSS_ART = { portero: 'fondos/jefe-portero-silencio',
  subway: 'fondos/jefe-bestia-subway', cajero: 'r7/jefes/jefe-cajero-piedra',
  turno: 'r8/jefes/jefe-jefe-turno', casero: 'r7/jefes/jefe-casero-hierro',
  tormenta: 'r7/jefes/jefe-tormenta-enero', generico: 'fondos/escena-jefe-mazmorra' };
export function bossSVG(kind = 'generico', cls = '') {
  return `<img class="k-boss-art ${cls}" src="${A}${BOSS_ART[kind] || BOSS_ART.generico}.webp" alt="" aria-hidden="true">`;
}

const PLACE_ART = { subway: 'r10/minimapa/poi-subway', bodega: 'r10/minimapa/poi-bodega',
  torre: 'fondos/escena-jefe-mazmorra' };
export function placeSVG(kind = 'subway', cls = '') {
  return `<img class="k-place-art ${cls}" src="${A}${PLACE_ART[kind] || PLACE_ART.subway}.webp" alt="" aria-hidden="true">`;
}

/** Emblema de clan: medallón pintado (el símbolo elegido manda la pieza). */
export function emblemSVG(symbol = 'lion', color = '#263D30', shape = 'escudo', cls = '') {
  const art = PAINTED[symbol] || PAINTED.lion;
  return `<img class="k-emblem-art ${cls}" src="${A}${art}.webp" alt="" aria-hidden="true">`;
}
export const EMBLEM_SYMBOL = { '🦁': 'lion', '🐺': 'wolf', '🔥': 'flame', '🦅': 'eagle',
  '🐉': 'dragon', '⚡': 'bolt', '🌙': 'moon', '⭐': 'star', '🗽': 'statue', '🌴': 'palm' };

/** Sin skyline de código: la escena pintada de Atenas manda. */
export function skylineSVG(cls = '') {
  return `<img class="k-skyline ${cls}" src="${A}fiel/fondo-atenas.webp" alt="" aria-hidden="true">`;
}
