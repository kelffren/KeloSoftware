// KELO RPG · Sistema de iconografía e ítems propio (Ronda visual 1)
// ============================================================================
// Sprite SVG único: siluetas gruesas, contorno tinta, degradados de material,
// luz desde arriba. Legible a 24px (navegación), 32px (rejilla) y 96px
// (héroe/recompensa). Cero emojis como iconos: todo emoji que el servidor
// manda como "icono" se traduce aquí a arte propio (ver EMOJI_ICON en
// visual.mjs). Los únicos emojis que quedan son los que elige el jugador
// (emblema de clan) dentro de su escudo.
// Material por calidad: las clases .m1/.m2/.m3 se tiñen con variables CSS
// (--mat1/--mat2/--mat3) según la clase de rareza .q-* del contenedor.
// ============================================================================

const S = 'stroke="#0A0F24" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"';

export const ICON_DEFS = `
<defs>
  <linearGradient id="k-gold" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#FFE3A3"/><stop offset=".52" stop-color="#F5B544"/><stop offset="1" stop-color="#B97A1E"/>
  </linearGradient>
  <linearGradient id="k-steel" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#E8EEF9"/><stop offset=".55" stop-color="#9FB0C9"/><stop offset="1" stop-color="#5B6B8C"/>
  </linearGradient>
  <linearGradient id="k-green" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#7CF5C8"/><stop offset=".55" stop-color="#2EE6A8"/><stop offset="1" stop-color="#12805C"/>
  </linearGradient>
  <linearGradient id="k-wood" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#2E4A3A"/><stop offset="1" stop-color="#14251B"/>
  </linearGradient>
  <linearGradient id="k-paper" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#FFF6DE"/><stop offset="1" stop-color="#EBD9AE"/>
  </linearGradient>
  <radialGradient id="k-glow" cx=".5" cy=".5" r=".5">
    <stop offset="0" stop-color="#FFD98A" stop-opacity=".95"/><stop offset="1" stop-color="#FFD98A" stop-opacity="0"/>
  </radialGradient>
</defs>`;

// Cada icono: viewBox 0 0 48 48. .m1 material principal, .m2 secundario,
// .m3 acento; el resto usa degradados fijos de la casa.
const P = {
  'k-seal': `<circle cx="24" cy="24" r="19" fill="url(#k-gold)" ${S}/><circle cx="24" cy="24" r="14.5" fill="none" stroke="#8A5A10" stroke-width="1.6" stroke-dasharray="3 3"/><text x="24" y="32" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="21" fill="#263D30">K</text>`,
  coin: `<circle cx="24" cy="24" r="18" fill="url(#k-gold)" ${S}/><circle cx="24" cy="24" r="13" fill="none" stroke="#8A5A10" stroke-width="1.8"/><text x="24" y="31" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="18" fill="#7A4E0C">K</text><path d="M13 15a13 13 0 0 1 7-5" fill="none" stroke="#FFF3D0" stroke-width="3" stroke-linecap="round"/>`,
  word: `<path d="M12 6h19l9 9v27H12Z" fill="url(#k-paper)" ${S}/><path d="M31 6v9h9" fill="#D9BE82" ${S}/><text x="23" y="31" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="17" fill="#263D30">Aa</text><circle cx="36" cy="38" r="7.5" fill="url(#k-gold)" ${S}/><text x="36" y="42" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="10" fill="#263D30">K</text>`,
  crown: `<path d="M7 36 5 15l12 9 7-14 7 14 12-9-2 21Z" fill="url(#k-gold)" ${S}/><rect x="7" y="36" width="34" height="6" rx="2.5" fill="url(#k-gold)" ${S}/><circle cx="24" cy="29" r="3.6" fill="#E5484D" ${S}/><circle cx="14" cy="32" r="2.8" fill="#3E8FE0" ${S}/><circle cx="34" cy="32" r="2.8" fill="#2EE6A8" ${S}/>`,
  honor: `<path d="M14 40c-5-6-6-15-2-23M34 40c5-6 6-15 2-23" fill="none" stroke="#2EE6A8" stroke-width="3.4" stroke-linecap="round"/><path d="M12 30l-5-1 4-4M12 21l-5-2 5-3M36 30l5-1-4-4M36 21l5-2-5-3" fill="none" stroke="#2EE6A8" stroke-width="3" stroke-linecap="round"/><path d="M24 12l3.2 6.6 7.3 1-5.3 5.1 1.3 7.2L24 28.5l-6.5 3.4 1.3-7.2-5.3-5.1 7.3-1Z" fill="url(#k-gold)" ${S}/>`,
  'shield-emblem': `<path d="M24 4l16 5v14c0 10-6.8 17-16 21C14.8 40 8 33 8 23V9Z" fill="var(--mat1,#263D30)" ${S}/><path d="M24 9l11 3.4V23c0 7-4.6 12-11 15C17.6 35 13 30 13 23V12.4Z" fill="none" stroke="url(#k-gold)" stroke-width="2.4"/><text x="24" y="31" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="17" fill="#FFD98A">K</text>`,
  hero: `<circle cx="24" cy="17" r="8" fill="url(#k-paper)" ${S}/><path d="M10 42c1.5-8 7-12 14-12s12.5 4 14 12Z" fill="url(#k-green)" ${S}/><path d="M8 12a18 18 0 0 1 32 0" fill="none" stroke="url(#k-gold)" stroke-width="3.4" stroke-linecap="round"/><circle cx="24" cy="7" r="2.6" fill="#FFD98A"/>`,
  learn: `<path d="M12 6h19l9 9v27H12Z" fill="url(#k-paper)" ${S}/><path d="M31 6v9h9" fill="#D9BE82" ${S}/><text x="23" y="32" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="18" fill="#12805C">Aa</text>`,
  swords: `<path d="M10 6l20 20-4 4L6 10Z" fill="url(#k-steel)" ${S}/><path d="M38 6L18 26l4 4 20-20Z" fill="url(#k-steel)" ${S}/><path d="M8 32l8 8M40 32l-8 8" stroke="url(#k-gold)" stroke-width="5" stroke-linecap="round"/><circle cx="7" cy="41" r="3.4" fill="url(#k-gold)" ${S}/><circle cx="41" cy="41" r="3.4" fill="url(#k-gold)" ${S}/>`,
  market: `<path d="M8 40h32" stroke="#9FB0E8" stroke-width="3" stroke-linecap="round"/><path d="M10 34l9-11 7 6 12-15" fill="none" stroke="#2EE6A8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M31 14h8v8" fill="none" stroke="#2EE6A8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="19" cy="23" r="3" fill="#FFD98A" ${S}/>`,
  banner: `<path d="M13 44V5" stroke="url(#k-gold)" stroke-width="4" stroke-linecap="round"/><path d="M13 7h24l-6 8 6 8H13Z" fill="url(#k-green)" ${S}/><text x="22" y="20" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="13" fill="#0B2E20">K</text><circle cx="13" cy="5" r="3.4" fill="url(#k-gold)" ${S}/>`,
  backpack: `<path d="M13 42V20a11 11 0 0 1 22 0v22Z" fill="url(#k-green)" ${S}/><path d="M18 42V29h12v13" fill="#0E3A2A" ${S}/><path d="M18 14a6 6 0 0 1 12 0" fill="none" stroke="url(#k-gold)" stroke-width="3.6"/><rect x="20" y="20" width="8" height="6" rx="2" fill="url(#k-gold)" ${S}/>`,
  hammer: `<path d="M28 6h13v11H28z" fill="url(#k-steel)" ${S}/><path d="M28 9c-6-2-11 1-13 6l6 3c1-3 3-5 7-5Z" fill="url(#k-steel)" ${S}/><path d="M31 17 14 40l-5-4L25 13Z" fill="#8A5A33" ${S}/>`,
  gemshop: `<path d="M14 8h20l8 12-18 22L6 20Z" fill="#3E8FE0" ${S}/><path d="M6 20h36M14 8l6 12 4 22M34 8l-6 12-4 22" fill="none" stroke="#BFE0FF" stroke-width="2.2"/><path d="M14 8l10 6 10-6" fill="none" stroke="#BFE0FF" stroke-width="2.2"/>`,
  book: `<path d="M10 8c5-2.4 10-2.4 14 .6 4-3 9-3 14-.6v30c-5-2.4-10-2.4-14 .6-4-3-9-3-14-.6Z" fill="url(#k-paper)" ${S}/><path d="M24 8.6v30" stroke="#B98A3E" stroke-width="2.6"/><path d="M14 16c2.4-.8 4.8-.8 7 .2M14 23c2.4-.8 4.8-.8 7 .2M27 16.2c2.2-1 4.6-1 7-.2M27 23.2c2.2-1 4.6-1 7-.2" stroke="#8A6A35" stroke-width="2.2" stroke-linecap="round" fill="none"/>`,
  constellation: `<path d="M10 36 18 20l10 6 10-14" fill="none" stroke="#7C93E8" stroke-width="2.4" stroke-dasharray="4 4"/><path d="M10 30l2 6-6-2 6-2-2-6 2 6 6 2-6 2Z" fill="#FFD98A"/><circle cx="18" cy="20" r="3.4" fill="#2EE6A8" ${S}/><circle cx="28" cy="26" r="2.8" fill="#9FB0E8"/><path d="M38 6l1.8 5.2L45 13l-5.2 1.8L38 20l-1.8-5.2L31 13l5.2-1.8Z" fill="#FFE3A3"/>`,
  boss: `<path d="M12 14c-3-4-3-8-1-11 3 2 5 5 6 8M36 14c3-4 3-8 1-11-3 2-5 5-6 8" fill="#E5484D" ${S}/><ellipse cx="24" cy="27" rx="15" ry="16" fill="#5B2A86" ${S}/><circle cx="18" cy="24" r="3" fill="#FFD98A"/><circle cx="30" cy="24" r="3" fill="#FFD98A"/><path d="M16 35c3 3 13 3 16 0l-3 5h-3l-2-3-2 3h-3Z" fill="#FFF3D0" ${S}/>`,
  team: `<circle cx="17" cy="17" r="7" fill="url(#k-paper)" ${S}/><circle cx="33" cy="19" r="6" fill="#F2C894" ${S}/><path d="M5 42c1.4-7.4 6-11 12-11s10.6 3.6 12 11Z" fill="url(#k-green)" ${S}/><path d="M29 34c5.6-.6 10.4 2.4 12 8H29Z" fill="#3E8FE0" ${S}/>`,
  trophy: `<path d="M15 6h18v10a9 9 0 0 1-18 0Z" fill="url(#k-gold)" ${S}/><path d="M15 10H8a7 7 0 0 0 8 8M33 10h7a7 7 0 0 1-8 8" fill="none" stroke="url(#k-gold)" stroke-width="4"/><path d="M24 25v7M16 42h16M19 32h10l1.6 10H17.4Z" fill="url(#k-gold)" ${S}/><path d="M24 11l1.7 3.5 3.8.5-2.8 2.7.7 3.8L24 19.7l-3.4 1.8.7-3.8-2.8-2.7 3.8-.5Z" fill="#FFF3D0"/>`,
  map: `<path d="M6 12l12-4 12 4 12-4v28l-12 4-12-4-12 4Z" fill="url(#k-paper)" ${S}/><path d="M18 8v28M30 12v28" stroke="#B98A3E" stroke-width="2.4"/><path d="M13 28c4-6 9-2 12-7" fill="none" stroke="#E5484D" stroke-width="2.8" stroke-dasharray="4 3" stroke-linecap="round"/><circle cx="31" cy="17" r="4" fill="#E5484D" ${S}/>`,
  helmet: `<path d="M10 34V24a14 14 0 0 1 28 0v10l-6 3v-9H16v9Z" class="m1" ${S}/><path d="M24 6c5 1 8 4 9 8-3-1-6-1.4-9-1.4S18 13 15 14c1-4 4-7 9-8Z" class="m3" ${S}/><path d="M21 20h6v13h-6z" fill="#0A0F24"/><path d="M14 24h20" stroke="#0A0F24" stroke-width="3.4"/><circle cx="24" cy="40" r="2.6" class="m3"/>`,
  armor: `<path d="M15 8h18l4 8 5 4-4 6v15H10V26L6 20l5-4Z" class="m1" ${S}/><path d="M15 8c2 4 5 6 9 6s7-2 9-6" fill="none" stroke="#0A0F24" stroke-width="2.6"/><path d="M24 20l7 3v7c0 5-3.2 8.4-7 10-3.8-1.6-7-5-7-10v-7Z" class="m2" ${S}/><text x="24" y="34" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="13" fill="#FFD98A">K</text>`,
  sword: `<path d="M33 4l11 2-2 11L21 38l-7-7Z" class="m1" ${S}/><path d="M36 9 19 26" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" opacity=".75"/><path d="M13 27l8 8" stroke="url(#k-gold)" stroke-width="6" stroke-linecap="round"/><path d="M11 33l-6 8" stroke="#5A3A1E" stroke-width="6" stroke-linecap="round"/><circle cx="17" cy="31" r="3.6" class="m3" ${S}/>`,
  boots: `<path d="M12 6h11v20l11 6v8H12Z" class="m1" ${S}/><path d="M12 34h22v6H12z" class="m2" ${S}/><path d="M12 14c-4-1-7-4-8-8 4 0 7 2 9 5M13 21c-3.4-.6-6-3-7-6.4 3.4.2 6 1.8 7.6 4.4" class="m3" ${S}/><path d="M16 10h7M16 16h7" stroke="#0A0F24" stroke-width="2.4" stroke-linecap="round"/>`,
  shield: `<path d="M24 4l16 5v14c0 10-6.8 17-16 21C14.8 40 8 33 8 23V9Z" fill="#3E8FE0" ${S}/><path d="M24 9v29M13 15l11 4 11-4" fill="none" stroke="#BFE0FF" stroke-width="2.6"/>`,
  heart: `<path d="M24 42S7 30.6 7 18.4C7 11.6 12 7 17.6 7c3 0 5.4 1.5 6.4 3.6C25 8.5 27.4 7 30.4 7 36 7 41 11.6 41 18.4 41 30.6 24 42 24 42Z" fill="#E5484D" ${S}/><path d="M14 16a6 6 0 0 1 4-4" fill="none" stroke="#FFC9CE" stroke-width="3.4" stroke-linecap="round"/>`,
  star: `<path d="M24 5l5.4 11.4L42 18l-9.2 8.6L35.2 39 24 32.8 12.8 39l2.4-12.4L6 18l12.6-1.6Z" fill="url(#k-gold)" ${S}/>`,
  spark: `<path d="M24 4l3.4 13.6L41 21l-13.6 3.4L24 38l-3.4-13.6L7 21l13.6-3.4Z" fill="#FFE3A3" ${S}/><circle cx="39" cy="38" r="3" fill="#FFD98A"/><circle cx="9" cy="39" r="2.2" fill="#2EE6A8"/>`,
  flame: `<path d="M24 4c2 8 11 12 11 22a11 11 0 0 1-22 0c0-6 4-9 6-14 1.6 2.6 3 4 5 5C23.4 13 23.4 8 24 4Z" fill="#FF7A3C" ${S}/><path d="M24 24c2.4 3 5 5 5 8.4a5.4 5.4 0 0 1-10.8 0C18.2 28.6 21.4 27 24 24Z" fill="#FFD98A"/>`,
  check: `<circle cx="24" cy="24" r="18" fill="url(#k-green)" ${S}/><path d="M15 25l6.4 6.4L33 19" fill="none" stroke="#06281B" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  warn: `<path d="M24 6 44 40H4Z" fill="url(#k-gold)" ${S}/><path d="M24 19v10" stroke="#5A3A00" stroke-width="4.6" stroke-linecap="round"/><circle cx="24" cy="34.6" r="2.8" fill="#5A3A00"/>`,
  sound: `<path d="M8 19h7l11-9v28L15 29H8Z" fill="url(#k-steel)" ${S}/><path d="M31 17a9 9 0 0 1 0 14M35.4 13a15 15 0 0 1 0 22" fill="none" stroke="#2EE6A8" stroke-width="3.6" stroke-linecap="round"/>`,
  scroll: `<path d="M14 6h22a4 4 0 0 1 0 8H18v26h18a4 4 0 0 0 0-8" fill="url(#k-paper)" ${S}/><path d="M14 6a5 5 0 0 0-5 5v24a5 5 0 0 0 9 0V14" fill="#EBD9AE" ${S}/><path d="M23 21h10M23 28h10" stroke="#8A6A35" stroke-width="2.6" stroke-linecap="round"/>`,
  door: `<rect x="13" y="4" width="22" height="40" rx="3" fill="#3A2A5E" ${S}/><rect x="18" y="10" width="12" height="13" rx="2" fill="#17102E" ${S}/><circle cx="24" cy="16" r="2.6" fill="#FF5A5A"/><circle cx="24" cy="16" r="5" fill="none" stroke="#FF5A5A" stroke-width="1.6" opacity=".6"/><circle cx="31" cy="29" r="2.4" fill="url(#k-gold)"/><path d="M8 44h32" stroke="#9FB0E8" stroke-width="3" stroke-linecap="round"/>`,
  subway: `<rect x="9" y="6" width="30" height="30" rx="7" fill="#2B3A6E" ${S}/><rect x="14" y="12" width="20" height="11" rx="3" fill="#BFE0FF" ${S}/><circle cx="17" cy="29" r="3" fill="#FFD98A"/><circle cx="31" cy="29" r="3" fill="#FFD98A"/><path d="M15 36l-4 8M33 36l4 8M11 44h26" stroke="#9FB0E8" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="17.5" r="2.2" fill="#E5484D"/><circle cx="28" cy="17.5" r="2.2" fill="#E5484D"/>`,
  receipt: `<path d="M13 4h22v38l-3.6-2.6L27.8 42l-3.8-2.6L20.2 42l-3.6-2.6L13 42Z" fill="url(#k-paper)" ${S}/><path d="M18 13h12M18 20h12M18 27h7" stroke="#8A6A35" stroke-width="2.8" stroke-linecap="round"/><circle cx="20" cy="10" r="1.8" fill="#E5484D"/><circle cx="28" cy="10" r="1.8" fill="#E5484D"/>`,
  briefcase: `<rect x="6" y="16" width="36" height="24" rx="5" fill="#5A3A1E" ${S}/><path d="M17 16v-4a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v4" fill="none" stroke="#8A5A33" stroke-width="4"/><path d="M6 27h36" stroke="#0A0F24" stroke-width="3"/><rect x="20" y="23" width="8" height="8" rx="2" fill="url(#k-gold)" ${S}/><circle cx="19" cy="21" r="1.9" fill="#FF5A5A"/><circle cx="29" cy="21" r="1.9" fill="#FF5A5A"/>`,
  house: `<path d="M6 24 24 7l18 17" fill="none" stroke="#9FB0E8" stroke-width="5" stroke-linecap="round"/><path d="M11 22v20h26V22" fill="#3A2A5E" ${S}/><rect x="19" y="29" width="10" height="13" fill="#17102E" ${S}/><circle cx="20" cy="24" r="2" fill="#FF5A5A"/><circle cx="28" cy="24" r="2" fill="#FF5A5A"/>`,
  snow: `<path d="M24 5v38M8 14l32 20M40 14 8 34M24 5l-5 6M24 5l5 6M24 43l-5-6M24 43l5-6" stroke="#BFE0FF" stroke-width="3.6" stroke-linecap="round" fill="none"/><circle cx="24" cy="24" r="4" fill="#EAF6FF" ${S}/>`,
  castle: `<path d="M10 42V16l5 4v-8h7v6h4v-6h7v8l5-4v26Z" fill="#3A4A7E" ${S}/><path d="M20 42v-9a4 4 0 0 1 8 0v9" fill="#0A0F24"/><path d="M24 12V4l8 3-8 3" fill="url(#k-green)" ${S}/>`,
  tree: `<path d="M24 4 36 22h-7l9 12H10l9-12h-7Z" fill="#12805C" ${S}/><rect x="20.6" y="34" width="6.8" height="9" fill="#5A3A1E" ${S}/>`,
  sprout: `<path d="M24 42V26" stroke="#2EE6A8" stroke-width="4" stroke-linecap="round"/><path d="M24 26C24 17 18 11 8 11c0 10 6 15 16 15ZM24 21c0-8 5.4-13 14-13 0 9-5.4 13.4-14 13Z" fill="url(#k-green)" ${S}/>`,
  brick: `<rect x="6" y="12" width="36" height="24" rx="3" fill="#8A4A3A" ${S}/><path d="M6 20h36M6 28h36M18 12v8M30 12v8M12 20v8M24 20v8M36 20v8M18 28v8M30 28v8" stroke="#0A0F24" stroke-width="2.4"/>`,
  robot: `<rect x="10" y="15" width="28" height="24" rx="6" fill="url(#k-steel)" ${S}/><path d="M24 15V8" stroke="#9FB0C9" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="6" r="3" fill="#2EE6A8" ${S}/><circle cx="18" cy="26" r="3" fill="#0A0F24"/><circle cx="30" cy="26" r="3" fill="#0A0F24"/><path d="M18 34h12" stroke="#0A0F24" stroke-width="3" stroke-linecap="round"/>`,
  skull: `<path d="M24 5a16 15 0 0 1 16 15c0 6-3 9-6 11v7H14v-7c-3-2-6-5-6-11A16 15 0 0 1 24 5Z" fill="#E8EEF9" ${S}/><circle cx="17.5" cy="22" r="4" fill="#0A0F24"/><circle cx="30.5" cy="22" r="4" fill="#0A0F24"/><path d="M24 27l-2.4 5h4.8Z" fill="#0A0F24"/><path d="M19 38v-4M24 38v-4M29 38v-4" stroke="#0A0F24" stroke-width="2.4"/>`,
  statue: `<path d="M30 4l3 8M24 14a5 5 0 1 1 0 .01M20 20l-6 14h16l-4-12" fill="none" stroke="#2BB3A3" stroke-width="4" stroke-linecap="round"/><path d="M12 40h24M15 34h18" stroke="#2BB3A3" stroke-width="4" stroke-linecap="round"/><path d="M33 4l1.4 4L38 9.4l-3.6 1.4L33 15l-1.4-4.2L28 9.4l3.6-1.4Z" fill="url(#k-gold)"/>`,
  target: `<circle cx="24" cy="24" r="18" fill="#E8EEF9" ${S}/><circle cx="24" cy="24" r="12" fill="#E5484D"/><circle cx="24" cy="24" r="6" fill="#E8EEF9"/><circle cx="24" cy="24" r="2.6" fill="#E5484D"/><path d="M24 24 40 8M34 6h8v8" fill="none" stroke="url(#k-gold)" stroke-width="3.6" stroke-linecap="round"/>`,
  pickaxe: `<path d="M8 18c8-9 24-11 34-4-9 1-15 4-19 9l-4-3c2-3 1-4-2-3-3 1-6 3-9 1Z" fill="url(#k-steel)" ${S}/><path d="M24 20 12 42l-5-3L19 17Z" fill="#8A5A33" ${S}/>`,
  diamond: `<path d="M14 8h20l8 12-18 22L6 20Z" fill="#7CE7F5" ${S}/><path d="M6 20h36M14 8l6 12 4 22M34 8l-6 12-4 22" fill="none" stroke="#EAFBFF" stroke-width="2.2"/>`,
  ruby: `<path d="M15 7h18l9 13-18 21L6 20Z" fill="#E5484D" ${S}/><path d="M6 20h36M15 7l5 13 4 21M33 7l-5 13-4 21M15 7l9 6 9-6" fill="none" stroke="#FFC9CE" stroke-width="2.2"/>`,
  sapphire: `<path d="M15 7h18l9 13-18 21L6 20Z" fill="#3E8FE0" ${S}/><path d="M6 20h36M15 7l5 13 4 21M33 7l-5 13-4 21M15 7l9 6 9-6" fill="none" stroke="#BFE0FF" stroke-width="2.2"/>`,
  emerald: `<path d="M15 7h18l9 13-18 21L6 20Z" fill="#1FA873" ${S}/><path d="M6 20h36M15 7l5 13 4 21M33 7l-5 13-4 21M15 7l9 6 9-6" fill="none" stroke="#B8F5DC" stroke-width="2.2"/>`,
  'stone-heart': `<path d="M10 36c-4-8 0-20 10-24 9-3.6 20 2 21 12 1 11-8 19-18 19-6 0-11-3-13-7Z" fill="#5B6B8C" ${S}/><path d="M24 33s-8.4-5.4-8.4-10.6c0-3 2.2-5 4.8-5 1.6 0 3 .9 3.6 2.2.6-1.3 2-2.2 3.6-2.2 2.6 0 4.8 2 4.8 5C32.4 27.6 24 33 24 33Z" fill="#FF8FA0"/>`,
  'stone-shield': `<path d="M10 36c-4-8 0-20 10-24 9-3.6 20 2 21 12 1 11-8 19-18 19-6 0-11-3-13-7Z" fill="#5B6B8C" ${S}/><path d="M24 15l8 2.6v7c0 5-3.4 8.6-8 10.4-4.6-1.8-8-5.4-8-10.4v-7Z" fill="#7CC0FF"/>`,
  'stone-star': `<path d="M10 36c-4-8 0-20 10-24 9-3.6 20 2 21 12 1 11-8 19-18 19-6 0-11-3-13-7Z" fill="#5B6B8C" ${S}/><path d="M24 15l3 6.2 6.8.9-5 4.7 1.3 6.7L24 30.3l-6.1 3.2 1.3-6.7-5-4.7 6.8-.9Z" fill="#FFD98A"/>`,
  flag: `<path d="M13 44V5" stroke="#9FB0E8" stroke-width="4" stroke-linecap="round"/><path d="M13 7h23l-5.4 7L36 21H13Z" fill="#E8EEF9" ${S}/>`,
  blackflag: `<path d="M13 44V5" stroke="#9FB0E8" stroke-width="4" stroke-linecap="round"/><path d="M13 7h23l-5.4 7L36 21H13Z" fill="#17102E" ${S}/><circle cx="21" cy="14" r="3" fill="#E8EEF9"/>`,
  chain: `<path d="M20 28a8 8 0 0 0 11 0l6-6a8 8 0 1 0-11-11l-3 3M28 20a8 8 0 0 0-11 0l-6 6a8 8 0 1 0 11 11l3-3" fill="none" stroke="#9FB0C9" stroke-width="4.4" stroke-linecap="round"/>`,
  building: `<rect x="12" y="10" width="24" height="34" fill="#3A4A7E" ${S}/><path d="M8 44h32M18 18h5M26 18h5M18 26h5M26 26h5M21 44v-8h6v8" stroke="#FFD98A" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  medal: `<path d="M17 4l7 12 7-12h8L29 22H19L9 4Z" fill="#3E8FE0" ${S}/><circle cx="24" cy="32" r="11" fill="url(#k-gold)" ${S}/><path d="M24 26l1.9 3.9 4.3.6-3.1 3 .7 4.3L24 36l-3.8 1.8.7-4.3-3.1-3 4.3-.6Z" fill="#FFF3D0"/>`,
  glove: `<path d="M14 8a12 12 0 0 1 24 4c0 9-6 14-13 14h-6l-5 8v-8a12 12 0 0 1 0-18Z" fill="#E5484D" ${S}/><path d="M14 34h12v8H14z" fill="url(#k-paper)" ${S}/>`,
  wheat: `<path d="M24 44V18M24 18c-6 0-10-4-10-11 6 0 10 4 10 11ZM24 18c6 0 10-4 10-11-6 0-10 4-10 11ZM24 30c-6 0-10-4-10-11 6 0 10 4 10 11ZM24 30c6 0 10-4 10-11-6 0-10 4-10 11Z" fill="url(#k-gold)" ${S}/>`,
  anchor: `<circle cx="24" cy="9" r="4.4" fill="none" stroke="#9FB0C9" stroke-width="3.6"/><path d="M24 14v26M14 20h20M10 32c1 7 6.4 11 14 11s13-4 14-11M10 32l-2-7M10 32l7-2M38 32l2-7M38 32l-7-2" fill="none" stroke="#9FB0C9" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  store: `<path d="M9 20 12 8h24l3 12a7 7 0 0 1-14 0 7 7 0 0 1-14 0Z" fill="url(#k-green)" ${S}/><path d="M12 27v15h24V27M19 42V32h10v10" fill="#2B3A6E" ${S}/>`,
  school: `<path d="M24 8 44 18 24 28 4 18Z" fill="#17102E" ${S}/><path d="M13 23v10c0 4 22 4 22 0V23M40 20v12" fill="none" stroke="url(#k-gold)" stroke-width="3.6" stroke-linecap="round"/>`,
  hat: `<ellipse cx="24" cy="38" rx="19" ry="5" fill="#17102E" ${S}/><path d="M14 38V14h20v24" fill="#2B2145" ${S}/><path d="M14 31h20v5H14z" fill="url(#k-gold)"/>`,
  chat: `<path d="M8 8h32v24H24l-10 9v-9H8Z" fill="#2B3A6E" ${S}/><circle cx="17" cy="20" r="2.8" fill="#FFD98A"/><circle cx="24" cy="20" r="2.8" fill="#FFD98A"/><circle cx="31" cy="20" r="2.8" fill="#FFD98A"/>`,
  people: `<circle cx="17" cy="16" r="7" fill="url(#k-paper)" ${S}/><circle cx="34" cy="18" r="5.6" fill="#F2C894" ${S}/><path d="M5 42c1.4-7.4 6-11 12-11s10.6 3.6 12 11Z" fill="#3E8FE0" ${S}/><path d="M30 34c5.4-.4 9.8 2.6 11.4 8H30Z" fill="url(#k-green)" ${S}/>`,
  news: `<rect x="7" y="9" width="29" height="32" rx="3" fill="url(#k-paper)" ${S}/><path d="M36 16h4a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3h-4" fill="#EBD9AE" ${S}/><path d="M12 16h19M12 23h19M12 30h12" stroke="#8A6A35" stroke-width="2.8" stroke-linecap="round"/>`,
  search: `<circle cx="21" cy="21" r="12" fill="none" stroke="#9FB0E8" stroke-width="4.4"/><path d="M30 30l11 11" stroke="url(#k-gold)" stroke-width="5" stroke-linecap="round"/>`,
  play: `<circle cx="24" cy="24" r="18" fill="url(#k-green)" ${S}/><path d="M19 15l14 9-14 9Z" fill="#06281B"/>`,
  refresh: `<path d="M40 24a16 16 0 1 1-4.7-11.3M40 6v10H30" fill="none" stroke="#2EE6A8" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  moon: `<path d="M38 30A17 17 0 1 1 18 10a13.4 13.4 0 0 0 20 20Z" fill="url(#k-gold)" ${S}/>`,
  palm: `<path d="M22 44c1-10 1-18-2-26M20 18c-6-5-13-5-17-1 5 3 11 3 17 1ZM20 18c-1-8 3-13 9-15 1 6-2 12-9 15ZM20 18c6-4 13-4 17 1-5 3-11 2-17-1Z" fill="none" stroke="#2EE6A8" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  bolt: `<path d="M27 3 10 28h11l-3 17L36 19H24Z" fill="url(#k-gold)" ${S}/>`,
  wind: `<path d="M6 18h22a6 6 0 1 0-6-6M4 27h28a6 6 0 1 1-6 6M8 36h14" fill="none" stroke="#BFE0FF" stroke-width="4" stroke-linecap="round"/>`,
  feather: `<path d="M38 6C24 8 13 19 11 34l-3 8 8-3C31 37 40 24 38 6Z" fill="#EAF6FF" ${S}/><path d="M13 35C19 26 27 17 36 10" fill="none" stroke="#7CC0FF" stroke-width="2.8" stroke-linecap="round"/>`,
  drop: `<path d="M24 4s13 15 13 25a13 13 0 0 1-26 0C11 19 24 4 24 4Z" fill="#2EE6A8" ${S}/><path d="M18 29a6 6 0 0 0 4 6" fill="none" stroke="#D8FFF0" stroke-width="3.4" stroke-linecap="round"/>`,
  bounce: `<path d="M8 8v20h24M8 28l8-8M32 28l-7-9 12-3-1 12Z" fill="none" stroke="#FFD98A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
  'leaf-plus': `<path d="M38 8C22 10 12 20 11 36c16-1 26-11 27-28Z" fill="url(#k-green)" ${S}/><path d="M24 19v12M18 25h12" stroke="#06281B" stroke-width="4" stroke-linecap="round"/>`,
  heal: `<circle cx="24" cy="24" r="18" fill="#0E3A2A" ${S}/><path d="M20 13h8v7h7v8h-7v7h-8v-7h-7v-8h7Z" fill="#2EE6A8"/>`,
  revive: `<path d="M24 42c-8-6-13-12-13-19 0-5 4-9 8-9 2.4 0 4 1.2 5 3 1-1.8 2.6-3 5-3 4 0 8 4 8 9 0 7-5 13-13 19Z" fill="#FF8FA0" ${S}/><path d="M14 10a14 14 0 0 1 20 0M34 4v7h-7" fill="none" stroke="url(#k-gold)" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  protect: `<path d="M24 4l16 5v14c0 10-6.8 17-16 21C14.8 40 8 33 8 23V9Z" fill="#2B5EA8" ${S}/><path d="M16 24l6 6 11-12" fill="none" stroke="#D8FFF0" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  attack: `<path d="M33 4l11 2-2 11L21 38l-7-7Z" fill="url(#k-steel)" ${S}/><path d="M13 27l8 8M11 33l-6 8" stroke="url(#k-gold)" stroke-width="6" stroke-linecap="round"/>`,
  box: `<path d="M7 16 24 7l17 9v18L24 43 7 34Z" fill="#8A5A33" ${S}/><path d="M7 16l17 9 17-9M24 25v18" fill="none" stroke="#0A0F24" stroke-width="2.8"/><path d="M15.5 11.5 32.5 20" stroke="url(#k-gold)" stroke-width="3.4"/>`,
  arena: `<ellipse cx="24" cy="30" rx="19" ry="10" fill="#3A4A7E" ${S}/><path d="M5 30V20c0 5.4 8.4 10 19 10s19-4.6 19-10v10" fill="#2B3A6E" ${S}/><path d="M12 25v-4M20 27v-5M28 27v-5M36 25v-4" stroke="#FFD98A" stroke-width="3" stroke-linecap="round"/><path d="M24 6v8M24 6l9 3-9 3" fill="url(#k-green)" ${S}/>`,
  muscle: `<path d="M13 42V26a9 9 0 0 1 5-8c-1-5 2-10 7-11 6-1.2 11 3 11 9 0 3-1.4 5.4-3.4 7L36 42Z" fill="#F2C894" ${S}/><path d="M18 24c4 1 8-.4 10-4" fill="none" stroke="#B97A4E" stroke-width="3" stroke-linecap="round"/>`,
  boom: `<path d="M24 3l4 10 10-4-4 10 11 3-10 6 6 9-11-2-2 11-6-9-10 5 3-11L4 28l10-5L8 13l11 3Z" fill="#FF7A3C" ${S}/><circle cx="24" cy="24" r="5" fill="#FFD98A"/>`,
  camera: `<rect x="5" y="15" width="38" height="26" rx="5" fill="#2B3A6E" ${S}/><path d="M16 15l4-6h8l4 6" fill="#2B3A6E" ${S}/><circle cx="24" cy="28" r="7.4" fill="#BFE0FF" ${S}/><circle cx="24" cy="28" r="3.4" fill="#0A0F24"/>`,
  signal: `<path d="M8 38v-6M17 38V26M26 38V19M35 38V12" stroke="#2EE6A8" stroke-width="5" stroke-linecap="round"/>`,
  dot: `<circle cx="24" cy="24" r="13" fill="currentColor" ${S}/>`,
};

export function icon(name, cls = '') {
  const body = P[name] || P.spark;
  return `<svg class="k-ic ${cls}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${body}</svg>`;
}
export const hasIcon = (name) => Boolean(P[name]);

/** Cofre KELO en 4 estados (boceto Ronda 0): cerrado/listo/abriéndose/abierto. */
export function chestSVG(state = 'closed', cls = '') {
  const body = `<rect x="-52" y="-6" width="104" height="56" rx="10" fill="url(#k-wood)" ${S}/>
    <rect x="-52" y="13" width="104" height="6" fill="#0A1A12" opacity=".55"/>
    <rect x="-52" y="32" width="104" height="6" fill="#0A1A12" opacity=".55"/>
    <rect x="-58" y="-14" width="14" height="64" rx="5" fill="url(#k-gold)" ${S}/>
    <rect x="44" y="-14" width="14" height="64" rx="5" fill="url(#k-gold)" ${S}/>`;
  const lock = (dy = 0) => `<g transform="translate(0 ${dy})"><rect x="-15" y="-16" width="30" height="34" rx="8" fill="url(#k-gold)" ${S}/><text x="0" y="9" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="22" fill="#263D30">K</text></g>`;
  const lid = (rot) => `<g transform="rotate(${rot} -56 -6)"><path d="M-56 -6Q0 -58 56 -6Z" fill="url(#k-wood)" stroke="${state === 'ready' ? '#FFD98A' : '#0A0F24'}" stroke-width="3"/><path d="M-40 -22Q0 -44 40 -22" fill="none" stroke="#0A1A12" stroke-width="5" opacity=".5"/></g>`;
  const sparkles = `<path d="M-72 -50l3.4 8.6L-60 -38l-8.6 3.4L-72 -26l-3.4-8.6L-84 -38l8.6-3.4Z" fill="#FFE3A3"/><path d="M66 -40l2.6 6.4L75 -31l-6.4 2.6L66 -22l-2.6-6.4L57 -31l6.4-2.6Z" fill="#FFE3A3"/>`;
  let inner = '';
  if (state === 'ready') inner = `<circle r="84" fill="url(#k-glow)"/>${lid(0)}${body}${lock()}${sparkles}`;
  else if (state === 'opening') inner = `<circle cy="-28" r="72" fill="url(#k-glow)"/>${lid(-40)}<ellipse cx="0" cy="-8" rx="48" ry="11" fill="#FFE3A3"/>${body}${lock(12)}${sparkles}`;
  else if (state === 'open') inner = `<circle cy="-40" r="66" fill="url(#k-glow)"/>${lid(-74)}<ellipse cx="0" cy="-8" rx="48" ry="11" fill="#B97A1E"/>${body}
    <circle cx="-18" cy="-36" r="11" fill="url(#k-gold)" ${S}/><circle cx="13" cy="-48" r="13" fill="url(#k-gold)" ${S}/>
    <text x="13" y="-43" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="14" fill="#7A4E0C">K</text>
    <path d="M30 -26l10-16 10 16-10 14Z" fill="#E5484D" ${S}/>${sparkles}`;
  else inner = `${lid(0)}${body}${lock()}`;
  return `<svg class="k-chest k-chest-${state} ${cls}" viewBox="-95 -105 190 175" aria-hidden="true" focusable="false"><g transform="translate(0 8)">${inner}</g></svg>`;
}

/** Skyline NYC nocturno en silueta con ventanas encendidas (fondo de escena). */
export function skylineSVG(cls = '') {
  const wins = [];
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const buildings = [[0, 62, 34], [30, 40, 26], [52, 78, 30], [78, 30, 22], [96, 58, 34], [126, 22, 20], [142, 70, 28], [166, 44, 24], [186, 84, 32], [214, 36, 22], [232, 64, 30], [258, 26, 20], [274, 54, 28], [298, 42, 24], [318, 74, 30], [344, 34, 22], [362, 58, 28]];
  for (const [x, top, w] of buildings) {
    for (let wy = top + 8; wy < 118; wy += 11) {
      for (let wx = x + 4; wx < x + w - 4; wx += 9) {
        if (rnd() > 0.52) wins.push(`<rect x="${wx}" y="${wy}" width="3.6" height="5" rx="1" fill="${rnd() > 0.24 ? '#FFD98A' : '#BFE0FF'}" opacity="${(0.35 + rnd() * 0.6).toFixed(2)}"/>`);
      }
    }
  }
  const sil = buildings.map(([x, top, w]) => `M${x} 130V${top}h${w}V130Z`).join('');
  return `<svg class="k-skyline ${cls}" viewBox="0 0 390 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    <circle cx="316" cy="24" r="13" fill="#FFF3D0" opacity=".9"/><circle cx="310" cy="20" r="11" fill="#0A1030" opacity=".35"/>
    <path d="${sil}" fill="#0D1533"/><path d="M136 22l5-14 5 14ZM196 84l6-18 6 18Z" fill="#0D1533"/>${wins.join('')}</svg>`;
}

// Los degradados viven una sola vez en el DOM (sprite oculto).
if (typeof document !== 'undefined' && !document.getElementById('k-icon-defs')) {
  const holder = document.createElement('div');
  holder.innerHTML = `<svg id="k-icon-defs" width="0" height="0" style="position:absolute" aria-hidden="true">${ICON_DEFS}</svg>`;
  (document.body || document.documentElement).appendChild(holder.firstChild);
}
