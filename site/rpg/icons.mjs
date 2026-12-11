// KELO RPG · Sistema de iconografía e ítems propio (Rondas visuales 1-2)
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
  <linearGradient id="k-boss-metal" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#4A5E8C"/><stop offset=".38" stop-color="#22315E"/>
    <stop offset=".72" stop-color="#101B42"/><stop offset="1" stop-color="#070D24"/>
  </linearGradient>
  <linearGradient id="k-boss-coat" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#2E2158"/><stop offset=".55" stop-color="#17102E"/><stop offset="1" stop-color="#05030F"/>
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
  word: `<path d="M9 5h20l10 10v28H9Z" fill="url(#k-paper)" stroke="#0A0F24" stroke-width="2.6" stroke-linejoin="round"/><path d="M29 5v10h10" fill="#D9BE82" stroke="#0A0F24" stroke-width="2.4" stroke-linejoin="round"/><text x="22" y="34" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="23" fill="#263D30">Aa</text><circle cx="36" cy="38" r="8.6" fill="url(#k-gold)" stroke="#0A0F24" stroke-width="2.4"/><text x="36" y="43" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="12" fill="#263D30">K</text>`,
  crown: `<path d="M6 34 4 12l13 10L24 6l7 16 13-10-2 22Z" fill="url(#k-gold)" stroke="#0A0F24" stroke-width="2.6" stroke-linejoin="round"/><circle cx="4.5" cy="10" r="3.6" fill="url(#k-gold)" stroke="#0A0F24" stroke-width="2.2"/><circle cx="24" cy="5" r="4" fill="url(#k-gold)" stroke="#0A0F24" stroke-width="2.2"/><circle cx="43.5" cy="10" r="3.6" fill="url(#k-gold)" stroke="#0A0F24" stroke-width="2.2"/><path d="M10 30 8.6 18l7 5.4L24 13l8.4 10.4 7-5.4L38 30Z" fill="#FFE3A3" opacity=".65"/><rect x="6" y="34" width="36" height="8" rx="3" fill="url(#k-gold)" stroke="#0A0F24" stroke-width="2.6"/><path d="M24 24.5 27.6 29 24 33.5 20.4 29Z" fill="#E5484D" stroke="#0A0F24" stroke-width="1.8"/><circle cx="13.5" cy="38" r="2.7" fill="#3E8FE0" stroke="#0A0F24" stroke-width="1.6"/><circle cx="34.5" cy="38" r="2.7" fill="#1FA873" stroke="#0A0F24" stroke-width="1.6"/><circle cx="24" cy="38" r="2.7" fill="#E5484D" stroke="#0A0F24" stroke-width="1.6"/>`,
  honor: `<path d="M14 40c-5-6-6-15-2-23M34 40c5-6 6-15 2-23" fill="none" stroke="#2EE6A8" stroke-width="3.4" stroke-linecap="round"/><path d="M12 30l-5-1 4-4M12 21l-5-2 5-3M36 30l5-1-4-4M36 21l5-2-5-3" fill="none" stroke="#2EE6A8" stroke-width="3" stroke-linecap="round"/><path d="M24 12l3.2 6.6 7.3 1-5.3 5.1 1.3 7.2L24 28.5l-6.5 3.4 1.3-7.2-5.3-5.1 7.3-1Z" fill="url(#k-gold)" ${S}/>`,
  'shield-emblem': `<path d="M24 4l16 5v14c0 10-6.8 17-16 21C14.8 40 8 33 8 23V9Z" fill="var(--mat1,#263D30)" ${S}/><path d="M24 9l11 3.4V23c0 7-4.6 12-11 15C17.6 35 13 30 13 23V12.4Z" fill="none" stroke="url(#k-gold)" stroke-width="2.4"/><text x="24" y="31" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="17" fill="#FFD98A">K</text>`,
  hero: `<circle cx="24" cy="17" r="8" fill="url(#k-paper)" ${S}/><path d="M10 42c1.5-8 7-12 14-12s12.5 4 14 12Z" fill="url(#k-green)" ${S}/><path d="M8 12a18 18 0 0 1 32 0" fill="none" stroke="url(#k-gold)" stroke-width="3.4" stroke-linecap="round"/><circle cx="24" cy="7" r="2.6" fill="#FFD98A"/>`,
  learn: `<path d="M9 5h20l10 10v28H9Z" fill="url(#k-paper)" stroke="#0A0F24" stroke-width="2.6" stroke-linejoin="round"/><path d="M29 5v10h10" fill="#D9BE82" stroke="#0A0F24" stroke-width="2.4" stroke-linejoin="round"/><text x="23" y="35" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="24" fill="#12805C">Aa</text>`,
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
  helmet: `<path d="M24 1c5 5 7 11 6 18H18C17 12 19 6 24 1Z" fill="url(#k-gold)" stroke="#0A0F24" stroke-width="2.6" stroke-linejoin="round"/><path d="M7 44V28a17 16 0 0 1 34 0v16l-9 2.6V34H16v12.6Z" fill="url(#k-steel)" stroke="#0A0F24" stroke-width="2.8" stroke-linejoin="round"/><path d="M13 25h22v6H27v13h-6V31h-8Z" fill="#0A0F24"/><path d="M12 20a14 13 0 0 1 6-6" fill="none" stroke="#FFFFFF" stroke-width="3.4" stroke-linecap="round" opacity=".85"/>`,
  armor: `<path d="M15 5h18l5 7 6 5-5 7v19H9V24L4 17l6-5Z" fill="url(#k-steel)" stroke="#0A0F24" stroke-width="2.8" stroke-linejoin="round"/><path d="M15 5c2 5 5 7 9 7s7-2 9-7" fill="none" stroke="#0A0F24" stroke-width="2.8"/><path d="M24 17l8 3.4v8c0 5.6-3.6 9.4-8 11.2-4.4-1.8-8-5.6-8-11.2v-8Z" class="m3" stroke="#0A0F24" stroke-width="2.6" stroke-linejoin="round"/><path d="M24 21v13M18.5 27h11" stroke="#0A0F24" stroke-width="3" stroke-linecap="round"/><path d="M12 12l-3 4M36 12l3 4" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity=".8"/>`,
  sword: `<path d="M34 3l11 2-2 11L22 37l-7-7Z" fill="url(#k-steel)" stroke="#0A0F24" stroke-width="2.8" stroke-linejoin="round"/><path d="M37 8 20 25" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/><path d="M12 26l10 10" stroke="url(#k-gold)" stroke-width="7" stroke-linecap="round"/><path d="M11 33l-7 9" stroke="#7A4A22" stroke-width="7" stroke-linecap="round"/><circle cx="6" cy="43" r="3.6" fill="url(#k-gold)" stroke="#0A0F24" stroke-width="2.2"/>`,
  boots: `<path d="M11 4h14v22l12 7v9H11Z" fill="url(#k-steel)" stroke="#0A0F24" stroke-width="2.8" stroke-linejoin="round"/><path d="M11 35h26v7H11Z" class="m3" stroke="#0A0F24" stroke-width="2.6" stroke-linejoin="round"/><path d="M15 11h7M15 18h7M15 25h7" stroke="#0A0F24" stroke-width="3.2" stroke-linecap="round"/><path d="M11 14C6 13 3 9 3 4c5 0 8 3 10 7" fill="url(#k-green)" stroke="#0A0F24" stroke-width="2.4" stroke-linejoin="round"/>`,
  shield: `<path d="M24 4l16 5v14c0 10-6.8 17-16 21C14.8 40 8 33 8 23V9Z" fill="#3E8FE0" ${S}/><path d="M24 9v29M13 15l11 4 11-4" fill="none" stroke="#BFE0FF" stroke-width="2.6"/>`,
  heart: `<path d="M24 42S7 30.6 7 18.4C7 11.6 12 7 17.6 7c3 0 5.4 1.5 6.4 3.6C25 8.5 27.4 7 30.4 7 36 7 41 11.6 41 18.4 41 30.6 24 42 24 42Z" fill="#E5484D" ${S}/><path d="M14 16a6 6 0 0 1 4-4" fill="none" stroke="#FFC9CE" stroke-width="3.4" stroke-linecap="round"/>`,
  star: `<path d="M24 5l5.4 11.4L42 18l-9.2 8.6L35.2 39 24 32.8 12.8 39l2.4-12.4L6 18l12.6-1.6Z" fill="url(#k-gold)" ${S}/>`,
  spark: `<path d="M24 4l3.4 13.6L41 21l-13.6 3.4L24 38l-3.4-13.6L7 21l13.6-3.4Z" fill="#FFE3A3" ${S}/><circle cx="39" cy="38" r="3" fill="#FFD98A"/><circle cx="9" cy="39" r="2.2" fill="#2EE6A8"/>`,
  flame: `<path d="M24 2c3 10 13 15 13 27a13 13 0 0 1-26 0c0-7 5-11 7-17 2 3.4 4 5.4 7 6.6C23.6 13 23.4 7 24 2Z" fill="#FF7A3C" stroke="#0A0F24" stroke-width="2.8" stroke-linejoin="round"/><path d="M24 25c3 3.6 6 6.4 6 10.4a6.4 6.4 0 0 1-12.8 0C17.2 31.4 20.4 28.6 24 25Z" fill="#FFE3A3" stroke="#0A0F24" stroke-width="2"/>`,
  check: `<circle cx="24" cy="24" r="18" fill="url(#k-green)" ${S}/><path d="M15 25l6.4 6.4L33 19" fill="none" stroke="#06281B" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  warn: `<path d="M24 6 44 40H4Z" fill="url(#k-gold)" ${S}/><path d="M24 19v10" stroke="#5A3A00" stroke-width="4.6" stroke-linecap="round"/><circle cx="24" cy="34.6" r="2.8" fill="#5A3A00"/>`,
  sound: `<path d="M7 18h8l13-11v34L15 30H7Z" fill="url(#k-steel)" stroke="#0A0F24" stroke-width="2.8" stroke-linejoin="round"/><path d="M33 16a11 11 0 0 1 0 16M38 11a17 17 0 0 1 0 26" fill="none" stroke="#2EE6A8" stroke-width="4.4" stroke-linecap="round"/>`,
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
  'stone-heart': `<path d="M24 44C10 33 5 24 5 15.5A10 10 0 0 1 24 9a10 10 0 0 1 19 6.5C43 24 38 33 24 44Z" fill="#E5484D" stroke="#0A0F24" stroke-width="2.8" stroke-linejoin="round"/><path d="M13 12a7 7 0 0 1 5-3" fill="none" stroke="#FFD3DE" stroke-width="3.6" stroke-linecap="round"/><path d="M24 34c-5-4-7-7-7-10a4.4 4.4 0 0 1 7-3 4.4 4.4 0 0 1 7 3c0 3-2 6-7 10Z" fill="#FFF3D0"/>`,
  'stone-shield': `<path d="M24 3l17 6v15c0 11-7.4 18.4-17 22C14.4 42.4 7 35 7 24V9Z" fill="#2F7FE0" stroke="#0A0F24" stroke-width="2.8" stroke-linejoin="round"/><path d="M24 10l10 3.6V24c0 6.6-4.2 11-10 13.4C18.2 35 14 30.6 14 24V13.6Z" fill="#BFE0FF"/><path d="M24 16v15M17 23h14" stroke="#0A2A4A" stroke-width="4" stroke-linecap="round"/>`,
  'stone-star': `<path d="M24 3l6.2 13.4L45 18l-10.8 10 3 14.4L24 35.4l-13.2 7 3-14.4L3 18l14.8-1.6Z" fill="#F5B544" stroke="#0A0F24" stroke-width="2.8" stroke-linejoin="round"/><circle cx="24" cy="24" r="6" fill="#FFF3D0" stroke="#0A0F24" stroke-width="2.4"/>`,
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

  lion: `<circle cx="24" cy="24" r="19" fill="#C97B1E" stroke="#0A0F24" stroke-width="2.4"/><circle cx="24" cy="24" r="19" fill="none" stroke="#8A4A10" stroke-width="5" stroke-dasharray="4.5 4.2"/><circle cx="24" cy="25" r="12.6" fill="#F2C894" stroke="#0A0F24" stroke-width="2.2"/><circle cx="14.6" cy="16.4" r="3.6" fill="#F2C894" stroke="#0A0F24" stroke-width="2"/><circle cx="33.4" cy="16.4" r="3.6" fill="#F2C894" stroke="#0A0F24" stroke-width="2"/><circle cx="19.6" cy="23" r="1.9" fill="#0A0F24"/><circle cx="28.4" cy="23" r="1.9" fill="#0A0F24"/><path d="M20.8 28.6h6.4L24 32Z" fill="#8E1E3C"/><path d="M24 32v2.6M19.8 36.6c1.3 1.1 2.7 1.6 4.2 1.6s2.9-.5 4.2-1.6" fill="none" stroke="#0A0F24" stroke-width="2" stroke-linecap="round"/>`,
  wolf: `<path d="M10 6l9 6h10l9-6-2.4 13L40 32l-9.4-3.4L24 44l-6.6-15.4L8 32l4.4-13Z" fill="#5B6B8C" stroke="#0A0F24" stroke-width="2.4" stroke-linejoin="round"/><path d="M15 21l5.4 2.4L15 27ZM33 21l-5.4 2.4L33 27Z" fill="#FFD98A"/><path d="M20.6 35.4 24 32l3.4 3.4L24 40Z" fill="#E8EEF9"/>`,
  eagle: `<path d="M22 16C14 7 6 4 2 5c1 8 6 14 13 16-4 1-7 3-9 7 6 1 12-1 16-5l2 12 2-12c4 4 10 6 16 5-2-4-5-6-9-7 7-2 12-8 13-16-4-1-12 2-20 11Z" fill="#8A5A33" stroke="#0A0F24" stroke-width="2.6" stroke-linejoin="round"/><circle cx="24" cy="14" r="8" fill="#FFF6DE" stroke="#0A0F24" stroke-width="2.6"/><path d="M28 13l9 3-8 5c-2-2-2.6-5-1-8Z" fill="url(#k-gold)" stroke="#0A0F24" stroke-width="2.2" stroke-linejoin="round"/><circle cx="23" cy="13" r="2.2" fill="#0A0F24"/>`,
  dragon: `<path d="M10 42c-2-12 3-22 12-28L14 4l13 7 4-8 4 10 12-5-6 11c4 4 5 9 3 14l-10-4c1 6-2 11-8 14Z" fill="#1FA873" stroke="#0A0F24" stroke-width="2.8" stroke-linejoin="round"/><path d="M34 22l11 3-9 6Z" fill="#B8F5DC" stroke="#0A0F24" stroke-width="2.4" stroke-linejoin="round"/><circle cx="29" cy="19" r="3" fill="#FFD98A" stroke="#0A0F24" stroke-width="1.8"/><path d="M16 36c4 3 9 4 14 2" fill="none" stroke="#0B3D28" stroke-width="3" stroke-linecap="round"/>`,
  'medal-gold': `<path d="M17 4l7 12 7-12h8L29 22H19L9 4Z" fill="#2B5EA8" stroke="#0A0F24" stroke-width="2.2" stroke-linejoin="round"/><circle cx="24" cy="32" r="11.5" fill="url(#k-gold)" stroke="#0A0F24" stroke-width="2.4"/><text x="24" y="38.5" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="16" fill="#7A4E0C">1</text>`,
  'medal-silver': `<path d="M17 4l7 12 7-12h8L29 22H19L9 4Z" fill="#5B2A86" stroke="#0A0F24" stroke-width="2.2" stroke-linejoin="round"/><circle cx="24" cy="32" r="11.5" fill="url(#k-steel)" stroke="#0A0F24" stroke-width="2.4"/><text x="24" y="38.5" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="16" fill="#33415E">2</text>`,
  'medal-bronze': `<path d="M17 4l7 12 7-12h8L29 22H19L9 4Z" fill="#12805C" stroke="#0A0F24" stroke-width="2.2" stroke-linejoin="round"/><circle cx="24" cy="32" r="11.5" fill="#C97B3D" stroke="#0A0F24" stroke-width="2.4"/><circle cx="24" cy="32" r="8" fill="#E09A58"/><text x="24" y="38.5" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="16" fill="#5A3410">3</text>`,
  bell: `<path d="M24 6a4 4 0 0 1 4 4c6 2 9 7 9 14l2 8H9l2-8c0-7 3-12 9-14a4 4 0 0 1 4-4Z" fill="url(#k-gold)" stroke="#0A0F24" stroke-width="2.6" stroke-linejoin="round"/><path d="M18 38a6 6 0 0 0 12 0Z" fill="#B97A1E" stroke="#0A0F24" stroke-width="2.4" stroke-linejoin="round"/><path d="M17 16c-2 2-3 5-3 8" fill="none" stroke="#FFF3D0" stroke-width="3" stroke-linecap="round"/>`,
  compass: `<circle cx="24" cy="24" r="19" fill="#101736" stroke="url(#k-gold)" stroke-width="3.4"/><path d="M31 17 27 27 17 31l4-10Z" fill="url(#k-gold)" stroke="#0A0F24" stroke-width="2.2" stroke-linejoin="round"/><circle cx="24" cy="24" r="3" fill="#2EE6A8" stroke="#0A0F24" stroke-width="1.8"/><path d="M24 8v4M24 36v4M8 24h4M36 24h4" stroke="#FFD98A" stroke-width="2.6" stroke-linecap="round"/>`,
  dot: `<circle cx="24" cy="24" r="13" fill="currentColor" ${S}/>`,
};

export function icon(name, cls = '') {
  const body = P[name] || P.spark;
  return `<svg class="k-ic ${cls}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${body}</svg>`;
}
export const hasIcon = (name) => Boolean(P[name]);

/** Cofre KELO en 4 estados (R2: volumen, herrajes laterales, sombra de
 * suelo y tapa con grosor que se lee como tapa al abrirse). */
export function chestSVG(state = 'closed', cls = '') {
  const shadow = `<ellipse cx="0" cy="56" rx="66" ry="12" fill="#000" opacity=".45"/>`;
  const body = `<path d="M52 -6l14 -10v52l-14 12Z" fill="#0E2417" ${S}/>
    <rect x="-52" y="-6" width="104" height="56" rx="9" fill="url(#k-wood)" ${S}/>
    <path d="M-52 12h104M-52 31h104" stroke="#0A1A12" stroke-width="5" opacity=".5"/>
    <path d="M-30 -6v56M30 -6v56" stroke="#0A1A12" stroke-width="3" opacity=".35"/>
    <rect x="-58" y="-14" width="14" height="64" rx="5" fill="url(#k-gold)" ${S}/>
    <rect x="44" y="-14" width="14" height="64" rx="5" fill="url(#k-gold)" ${S}/>
    <circle cx="-51" cy="2" r="2.6" fill="#7A4E0C"/><circle cx="-51" cy="34" r="2.6" fill="#7A4E0C"/>
    <circle cx="51" cy="2" r="2.6" fill="#7A4E0C"/><circle cx="51" cy="34" r="2.6" fill="#7A4E0C"/>`;
  const lock = (dy = 0) => `<g transform="translate(0 ${dy})"><rect x="-15" y="-16" width="30" height="34" rx="8" fill="url(#k-gold)" ${S}/><text x="0" y="9" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="22" fill="#263D30">K</text></g>`;
  const lid = (rot) => `<g class="k-chest-lid" transform="rotate(${rot} -56 -6)">
    <path d="M-56 -6Q0 -60 56 -6l14 -10Q7 -72 -42 -16Z" fill="#0E2417" ${S}/>
    <path d="M-56 -6Q0 -60 56 -6Z" fill="url(#k-wood)" stroke="${state === 'ready' ? '#FFD98A' : '#0A0F24'}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-42 -20Q0 -46 42 -20" fill="none" stroke="#0A1A12" stroke-width="5" opacity=".5"/>
    <path d="M-56 -6h112" stroke="url(#k-gold)" stroke-width="7"/>
    <rect x="-58" y="-26" width="13" height="22" rx="4" fill="url(#k-gold)" ${S}/>
    <rect x="45" y="-26" width="13" height="22" rx="4" fill="url(#k-gold)" ${S}/></g>`;
  const hinge = `<rect x="-64" y="-14" width="18" height="16" rx="4" fill="url(#k-gold)" ${S}/><rect x="46" y="-14" width="18" height="16" rx="4" fill="url(#k-gold)" ${S}/><circle cx="-55" cy="-6" r="3.4" fill="#263D30"/><circle cx="55" cy="-6" r="3.4" fill="#263D30"/>`;
  const beam = `<path class="k-chest-beam" d="M-16 -10 0 -104 16 -10Z" fill="#FFE3A3" opacity=".55"/>`;
  const rays = `<g class="k-chest-rays" opacity=".85">
    <path d="M0 -14 26 -96 6 -16Z" fill="#FFD98A" opacity=".5"/>
    <path d="M0 -14 -30 -90 -8 -16Z" fill="#FFD98A" opacity=".38"/>
    <path d="M0 -14 58 -70 14 -12Z" fill="#2EE6A8" opacity=".3"/>
    <path d="M0 -14 -58 -64 -14 -12Z" fill="#FFD98A" opacity=".3"/></g>`;
  const sparkles = `<path d="M-76 -52l3.4 8.6L-64 -40l-8.6 3.4L-76 -28l-3.4-8.6L-88 -40l8.6-3.4Z" fill="#FFE3A3"/><path d="M70 -44l2.6 6.4L79 -35l-6.4 2.6L70 -26l-2.6-6.4L61 -35l6.4-2.6Z" fill="#FFE3A3"/>`;
  let inner = '';
  if (state === 'ready') inner = `<circle r="86" fill="url(#k-glow)"/>${shadow}${lid(0)}${body}${lock()}${sparkles}`;
  else if (state === 'opening') inner = `<circle cy="-30" r="76" fill="url(#k-glow)"/>${shadow}${beam}${rays}${lid(-52)}${hinge}<ellipse cx="0" cy="-8" rx="50" ry="12" fill="#FFE3A3"/>${body}${lock(14)}${sparkles}`;
  else if (state === 'open') inner = `<circle cy="-42" r="70" fill="url(#k-glow)"/>${shadow}${beam}${rays}${lid(-82)}${hinge}<ellipse cx="0" cy="-8" rx="50" ry="12" fill="#B97A1E"/>${body}
    <circle cx="-20" cy="-34" r="11" fill="url(#k-gold)" ${S}/><circle cx="12" cy="-48" r="13" fill="url(#k-gold)" ${S}/>
    <text x="12" y="-43" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="14" fill="#7A4E0C">K</text>
    <path d="M32 -24l9-15 9 15-9 13Z" fill="#E5484D" ${S}/>${sparkles}`;
  else inner = `${shadow}${lid(0)}${body}${lock()}`;
  return `<svg class="k-chest k-chest-${state} ${cls}" viewBox="-98 -108 196 178" aria-hidden="true" focusable="false"><g transform="translate(0 8)">${inner}</g></svg>`;
}


/** Retrato de jefe con escenario propio (R2): figura + lugar, ≥96px.
 * kind: portero|subway|cajero|turno|casero|tormenta|generico */
export function bossSVG(kind = 'generico', cls = '') {
  const eyes = (x1, x2, y, c = '#FF5A5A') => `<circle cx="${x1}" cy="${y}" r="4.6" fill="${c}"/><circle cx="${x2}" cy="${y}" r="4.6" fill="${c}"/><circle cx="${x1}" cy="${y}" r="9" fill="${c}" opacity=".22"/><circle cx="${x2}" cy="${y}" r="9" fill="${c}" opacity=".22"/>`;
  const scenes = {
    portero: `<rect width="200" height="150" fill="#0A0618"/><path d="M10 150V30a90 34 0 0 1 180 0v120Z" fill="#1A1238"/><rect x="46" y="8" width="108" height="142" rx="6" fill="#3A2A12"/><rect x="52" y="14" width="96" height="136" rx="4" fill="#8A5A1E" opacity=".55"/><path d="M100 14v136M52 82h96" stroke="#2A1B02" stroke-width="3" opacity=".6"/><ellipse cx="100" cy="146" rx="84" ry="7" fill="#000" opacity=".75"/><path d="M100 40c-30 0-46 16-50 44l-7 66h114l-7-66c-4-28-20-44-50-44Z" fill="url(#k-boss-coat)" stroke="#5B4A8C" stroke-width="2.6"/><path d="M100 40l-14 110h28Z" fill="#05030F" opacity=".65"/><path d="M74 52c-16 22-24 54-26 98M126 52c16 22 24 54 26 98" fill="none" stroke="#000" stroke-width="17" stroke-linecap="round"/><path d="M74 52c-16 22-24 54-26 98M126 52c16 22 24 54 26 98" fill="none" stroke="#241A45" stroke-width="12" stroke-linecap="round"/><ellipse cx="100" cy="42" rx="24" ry="26" fill="#0D0820"/><path d="M58 30h84l-7-13H65Z" fill="#17102E" stroke="#F5B544" stroke-width="2.4" stroke-linejoin="round"/><rect x="76" y="6" width="48" height="18" rx="4" fill="#17102E" stroke="#F5B544" stroke-width="2.4"/><rect x="76" y="19" width="48" height="5" fill="#F5B544"/><path d="M78 46l13 5M122 46l-13 5" stroke="#FF5A5A" stroke-width="4.4" stroke-linecap="round"/><circle cx="86" cy="50" r="3.4" fill="#FF5A5A"/><circle cx="114" cy="50" r="3.4" fill="#FF5A5A"/><circle cx="86" cy="50" r="9" fill="#FF5A5A" opacity=".25"/><circle cx="114" cy="50" r="9" fill="#FF5A5A" opacity=".25"/><path d="M88 68h24" stroke="#3A2A5E" stroke-width="4" stroke-linecap="round"/><circle cx="146" cy="112" r="11" fill="none" stroke="#F5B544" stroke-width="4.4"/><path d="M146 123v20m0-7h10m-10 12h8M138 120l-6 16m6-8h-8" stroke="#F5B544" stroke-width="4.4" stroke-linecap="round"/><rect x="88" y="96" width="24" height="19" rx="4" fill="url(#k-gold)" stroke="#0A0F24" stroke-width="2.4"/><text x="100" y="110" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="13" fill="#263D30">K</text>`,
    subway: `<rect width="200" height="150" fill="#05081A"/><path d="M4 150V40a96 44 0 0 1 192 0v110Z" fill="#0E1738"/><path d="M24 150V54a76 36 0 0 1 152 0v96Z" fill="#070D24"/><path d="M34 150 74 118M166 150l-40-32M8 146h184" stroke="#5B6B8C" stroke-width="5" stroke-linecap="round"/><path d="M20 138h160M30 128h140" stroke="#2B3A6E" stroke-width="4"/><ellipse cx="100" cy="140" rx="86" ry="8" fill="#000" opacity=".8"/><path d="M40 126 34 34a10 10 0 0 1 10-10h112a10 10 0 0 1 10 10l-6 92Z" fill="url(#k-boss-metal)" stroke="#0A0F24" stroke-width="3.4" stroke-linejoin="round"/><path d="M40 126 34 34a10 10 0 0 1 10-10h20L58 126Z" fill="#FFF" opacity=".07"/><path d="M160 126l6-92a10 10 0 0 0-10-10h-18l8 102Z" fill="#000" opacity=".3"/><rect x="48" y="34" width="104" height="42" rx="8" fill="#04060F" stroke="#3E8FE0" stroke-width="2.4"/><path d="M58 38l26 30M84 36 66 72M138 38l-20 30" stroke="#BFE0FF" stroke-width="1.8" opacity=".4"/><path d="M62 58l24-8 4 9-24 7Z" fill="#FF5A5A"/><path d="M138 58l-24-8-4 9 24 7Z" fill="#FF5A5A"/><circle cx="76" cy="58" r="4" fill="#FFE3A3"/><circle cx="124" cy="58" r="4" fill="#FFE3A3"/><circle cx="76" cy="58" r="13" fill="#FF5A5A" opacity=".28"/><circle cx="124" cy="58" r="13" fill="#FF5A5A" opacity=".28"/><path d="M52 84h96l-4 24H56Z" fill="#0A0F24" stroke="#5B6B8C" stroke-width="2.2"/><path d="M58 84l7 20 7-17 8 21 8-18 7 20 8-21 8 18 7-20 8 19 7-22 6 16 5-16" fill="none" stroke="#C9D6EE" stroke-width="4.6" stroke-linejoin="round"/><circle cx="54" cy="118" r="9" fill="#FFD98A" stroke="#0A0F24" stroke-width="2.4"/><circle cx="146" cy="118" r="9" fill="#FFD98A" stroke="#0A0F24" stroke-width="2.4"/><path d="M54 118 8 150h64Z" fill="#FFD98A" opacity=".16"/><path d="M146 118l46 32h-64Z" fill="#FFD98A" opacity=".16"/><g fill="#8FA3C4"><circle cx="44" cy="30" r="2.4"/><circle cx="156" cy="30" r="2.4"/><circle cx="42" cy="122" r="2.4"/><circle cx="158" cy="122" r="2.4"/></g><path d="M44 24h112" stroke="#E02F4E" stroke-width="5" stroke-linecap="round"/><g fill="#FF9B36"><circle cx="36" cy="132" r="2"/><circle cx="164" cy="128" r="2.4"/><circle cx="52" cy="142" r="1.6"/></g>`,
    cajero: `<rect width="200" height="150" fill="#101736"/><path d="M0 118h200v32H0Z" fill="#0A0F24"/><rect x="58" y="14" width="84" height="104" rx="6" fill="url(#k-paper)" ${S}/><path d="M58 104l10 8 11-8 11 8 10-8 11 8 10-8 10 8 9-8v14H58Z" fill="url(#k-paper)"/>${eyes(84, 116, 44, '#E02F4E')}<path d="M72 66h56M72 80h38" stroke="#8A6A35" stroke-width="5" stroke-linecap="round"/><path d="M78 94l8 6 8-8 8 8 8-6" fill="none" stroke="#0A0F24" stroke-width="3.4" stroke-linejoin="round"/><rect x="34" y="106" width="132" height="30" rx="7" fill="#263D30" ${S}/><rect x="46" y="114" width="44" height="13" rx="3" fill="#7CF5C8"/><circle cx="128" cy="120" r="6" fill="url(#k-gold)"/><circle cx="148" cy="120" r="6" fill="#E5484D"/>`,
    turno: `<rect width="200" height="150" fill="#141038"/><circle cx="100" cy="52" r="34" fill="url(#k-glow)"/><path d="M58 150v-34a42 30 0 0 1 84 0v34Z" fill="#2B2145" ${S}/><circle cx="100" cy="62" r="24" fill="#F2C894" ${S}/><path d="M76 56a24 24 0 0 1 48 0l-6-14H82Z" fill="#17102E"/>${eyes(91, 109, 64, '#0A0F24')}<path d="M90 78c6-3 14-3 20 0" fill="none" stroke="#0A0F24" stroke-width="3.4" stroke-linecap="round"/><path d="M94 92h12l-3 26h-6Z" fill="#E5484D"/><rect x="66" y="116" width="68" height="30" rx="7" fill="#5A3A1E" ${S}/><rect x="90" y="124" width="20" height="13" rx="3" fill="url(#k-gold)" ${S}/><circle cx="162" cy="34" r="17" fill="#E8EEF9" ${S}/><path d="M162 24v11l8 5" fill="none" stroke="#E02F4E" stroke-width="4" stroke-linecap="round"/>`,
    casero: `<rect width="200" height="150" fill="#0D1430"/><path d="M100 12 178 74H22Z" fill="#3A2A5E" ${S}/><rect x="40" y="72" width="120" height="78" fill="#241A45" ${S}/><rect x="80" y="96" width="40" height="54" fill="#0D0820" ${S}/>${eyes(92, 108, 112)}<rect x="52" y="84" width="20" height="20" fill="#FFD98A" opacity=".85"/><rect x="128" y="84" width="20" height="20" fill="#FFD98A" opacity=".85"/><path d="M52 94h20M62 84v20M128 94h20M138 84v20" stroke="#0A0F24" stroke-width="2.6"/><path d="M40 150c2-20-2-34-10-44M160 150c-2-20 2-34 10-44" fill="none" stroke="#120C28" stroke-width="15" stroke-linecap="round"/><circle cx="160" cy="34" r="10" fill="none" stroke="url(#k-gold)" stroke-width="5"/><path d="M160 44v18m0-6h10m-10 12h8" stroke="url(#k-gold)" stroke-width="5" stroke-linecap="round"/>`,
    tormenta: `<rect width="200" height="150" fill="#0A1230"/><path d="M38 74a30 26 0 0 1 8-58 38 30 0 0 1 66-12 34 28 0 0 1 50 20 26 24 0 0 1-8 50Z" fill="#3A4A7E" ${S}/>${eyes(82, 118, 44, '#BFE0FF')}<path d="M76 64c14 8 34 8 48 0l-8 10H84Z" fill="#EAF6FF"/><path d="M104 76 84 112h16l-8 30 34-44H108l12-22Z" fill="url(#k-gold)" ${S}/><g stroke="#BFE0FF" stroke-width="3.6" stroke-linecap="round"><path d="M34 92l-6 14M58 98l-6 14M150 92l-6 14M172 98l-6 14"/></g><path d="M0 150l34-16 30 10 36-18 34 12 32-14 34 16v10H0Z" fill="#EAF6FF" opacity=".92"/>`,
    generico: `<rect width="200" height="150" fill="#17102E"/><circle cx="100" cy="76" r="52" fill="#5B2A86" ${S}/><path d="M62 44c-8-12-8-24-3-34 8 6 13 13 15 22M138 44c8-12 8-24 3-34-8 6-13 13-15 22" fill="#E5484D" ${S}/>${eyes(84, 116, 70)}<path d="M76 98c12 10 36 10 48 0l-8 14h-8l-8-8-8 8h-8Z" fill="#FFF3D0" ${S}/>`,
  };
  const threat = `<defs><radialGradient id="k-boss-vig" cx=".5" cy=".42" r=".75">
      <stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".72"/></radialGradient></defs>
    <rect width="200" height="150" fill="url(#k-boss-vig)"/>
    <path d="M6 0l14 26-9 14 16 18M194 0l-12 24 10 16-18 16" fill="none" stroke="#000" stroke-width="3" opacity=".55" stroke-linejoin="round"/>
    <path d="M0 150c6-22 4-38-4-52 12 8 18 20 20 34 4-14 2-26-4-38 14 12 20 30 20 56Z" fill="#05030F" opacity=".88"/>
    <path d="M200 150c-6-22-4-38 4-52-12 8-18 20-20 34-4-14-2-26 4-38-14 12-20 30-20 56Z" fill="#05030F" opacity=".88"/>
    <g fill="#FF9B36"><circle cx="34" cy="118" r="2.2" opacity=".8"/><circle cx="164" cy="104" r="1.8" opacity=".7"/>
    <circle cx="52" cy="132" r="1.5" opacity=".6"/><circle cx="148" cy="130" r="2.4" opacity=".75"/></g>`;
  return `<svg class="k-boss-art ${cls}" viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${scenes[kind] || scenes.generico}${threat}</svg>`;
}

/** Arte de lugar de mazmorra (R2): subway|bodega|torre. */
export function placeSVG(kind = 'subway', cls = '') {
  const scenes = {
    subway: `<rect width="360" height="170" fill="#0B1026"/><path d="M30 170V62a150 58 0 0 1 300 0v108Z" fill="#141E45"/><path d="M70 170V76a110 44 0 0 1 220 0v94Z" fill="#0D1434"/><rect x="128" y="52" width="104" height="84" rx="15" fill="#2B3A6E" ${S}/><rect x="140" y="64" width="80" height="34" rx="7" fill="#BFE0FF" opacity=".9"/><circle cx="164" cy="81" r="4.4" fill="#E02F4E"/><circle cx="196" cy="81" r="4.4" fill="#E02F4E"/><circle cx="146" cy="116" r="8" fill="#FFD98A"/><circle cx="214" cy="116" r="8" fill="#FFD98A"/><path d="M140 136 92 170M220 136l48 34M70 164h220" stroke="#7C93E8" stroke-width="5" stroke-linecap="round"/><rect x="30" y="30" width="62" height="24" rx="6" fill="#12805C" stroke="#0A0F24" stroke-width="2.4"/><circle cx="48" cy="42" r="6" fill="#EAF6FF"/><path d="M60 36h24M60 44h18" stroke="#EAF6FF" stroke-width="3.4" stroke-linecap="round"/><rect x="268" y="30" width="62" height="24" rx="6" fill="#E02F4E" stroke="#0A0F24" stroke-width="2.4"/><path d="M282 38l14 8-14 8M304 38l14 8-14 8" fill="none" stroke="#FFF3D0" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    bodega: `<rect width="360" height="170" fill="#160F26"/><path d="M120 170 158 40h44l38 130Z" fill="#241A3E"/><g fill="#3A2A12" stroke="#0A0F24" stroke-width="2.4"><path d="M8 30h112l8 16H8Z"/><path d="M8 78h118l6 16H8Z"/><path d="M8 126h124l6 16H8Z"/><path d="M240 30h112v16H232Z"/><path d="M234 78h118v16H228Z"/><path d="M228 126h124v16H222Z"/></g><g><rect x="22" y="8" width="17" height="22" rx="3" fill="#E5484D"/><rect x="46" y="12" width="15" height="18" rx="3" fill="#F5B544"/><rect x="68" y="6" width="17" height="24" rx="3" fill="#2EE6A8"/><rect x="24" y="56" width="16" height="22" rx="3" fill="#3E8FE0"/><rect x="52" y="60" width="15" height="18" rx="3" fill="#9B4DE0"/><rect x="276" y="8" width="17" height="22" rx="3" fill="#2EE6A8"/><rect x="302" y="12" width="15" height="18" rx="3" fill="#E5484D"/><rect x="280" y="56" width="16" height="22" rx="3" fill="#F5B544"/><rect x="306" y="60" width="15" height="18" rx="3" fill="#3E8FE0"/></g><circle cx="180" cy="66" r="25" fill="url(#k-glow)"/><rect x="162" y="52" width="36" height="52" rx="5" fill="url(#k-paper)" ${S}/><circle cx="173" cy="68" r="3.4" fill="#E02F4E"/><circle cx="187" cy="68" r="3.4" fill="#E02F4E"/><path d="M170 86h20M170 95h13" stroke="#8A6A35" stroke-width="3.6" stroke-linecap="round"/>`,
    torre: `<rect width="360" height="170" fill="#0A1230"/><path d="M40 44a34 28 0 0 1 10-54M330 30a30 26 0 0 0-8-48" fill="#3A4A7E"/><path d="M148 170V58l32-34 32 34v112Z" fill="#241A45" ${S}/><path d="M180 24V4l30 8-30 8" fill="#E02F4E" ${S}/><rect x="164" y="66" width="32" height="42" rx="14" fill="#0D0820" ${S}/><circle cx="174" cy="84" r="3.6" fill="#BFE0FF"/><circle cx="186" cy="84" r="3.6" fill="#BFE0FF"/><g fill="#FFD98A"><rect x="158" y="122" width="11" height="14"/><rect x="191" y="122" width="11" height="14"/><rect x="174" y="144" width="12" height="16"/></g><path d="M96 20 74 62h18L76 104l44-56H100l16-28Z" fill="url(#k-gold)" ${S}/><path d="M286 8l-18 36h15l-14 36 38-48h-17l13-24Z" fill="url(#k-gold)" opacity=".85"/><path d="M0 170l52-20 44 12 54-22 50 14 52-20 54 16 54-14v34H0Z" fill="#EAF6FF"/><g stroke="#BFE0FF" stroke-width="3.4" stroke-linecap="round"><path d="M52 92l-6 14M310 96l-6 14M120 118l-6 14M244 120l-6 14"/></g>`,
  };
  return `<svg class="k-place-art ${cls}" viewBox="0 0 360 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${scenes[kind] || scenes.subway}</svg>`;
}

/** Escudo de clan editable (R2): forma + color + símbolo propio, sin emoji.
 * shape: escudo|estandarte|redondo · color: hex de la casa · symbol: icono. */
export function emblemSVG(symbol = 'lion', color = '#263D30', shape = 'escudo', cls = '') {
  const shapes = {
    escudo: 'M60 6l44 13v38c0 28-18.6 47.4-44 59C34.6 104.4 16 85 16 57V19Z',
    estandarte: 'M22 6h76v66l-38 30-38-30Z',
    redondo: 'M60 8a52 52 0 1 1 0 104 52 52 0 0 1 0-104Z',
  };
  const inner = {
    escudo: 'M60 16l34 10v31c0 21.4-14 36.4-34 46-20-9.6-34-24.6-34-46V26Z',
    estandarte: 'M31 15h58v52L60 90 31 67Z',
    redondo: 'M60 18a42 42 0 1 1 0 84 42 42 0 0 1 0-84Z',
  };
  const d = shapes[shape] || shapes.escudo;
  const di = inner[shape] || inner.escudo;
  return `<svg class="k-emblem-art ${cls}" viewBox="0 0 120 124" aria-hidden="true" focusable="false">
    <path d="${d}" fill="${color}" stroke="#0A0F24" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="${d}" fill="url(#k-glow)" opacity=".28"/>
    <path d="${di}" fill="none" stroke="url(#k-gold)" stroke-width="3" stroke-linejoin="round"/>
    <g transform="translate(26 27) scale(1.42)">${(P[symbol] || P.lion)}</g></svg>`;
}
export const EMBLEM_SYMBOL = { '🦁': 'lion', '🐺': 'wolf', '🔥': 'flame', '🦅': 'eagle',
  '🐉': 'dragon', '⚡': 'bolt', '🌙': 'moon', '⭐': 'star', '🗽': 'statue', '🌴': 'palm' };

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
  const back = [[8,34,44],[66,18,36],[118,42,48],[182,24,40],[238,38,46],[300,20,38],[352,44,40]]
    .map(([x, top, w]) => `M${x} 130V${top}h${w}V130Z`).join('');
  return `<svg class="k-skyline ${cls}" viewBox="0 0 390 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    <circle cx="316" cy="24" r="13" fill="#FFF3D0" opacity=".9"/><circle cx="310" cy="20" r="11" fill="#0A1030" opacity=".35"/>
    <path d="${back}" fill="#1B2A5E" opacity=".75"/><path d="${sil}" fill="#0D1533"/><path d="M136 22l5-14 5 14ZM196 84l6-18 6 18Z" fill="#0D1533"/>${wins.join('')}</svg>`;
}

// Los degradados viven una sola vez en el DOM (sprite oculto).
if (typeof document !== 'undefined' && !document.getElementById('k-icon-defs')) {
  const holder = document.createElement('div');
  holder.innerHTML = `<svg id="k-icon-defs" width="0" height="0" style="position:absolute" aria-hidden="true">${ICON_DEFS}</svg>`;
  (document.body || document.documentElement).appendChild(holder.firstChild);
}
