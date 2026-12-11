// KELO RPG · configuración editable (Fase 1 del Blueprint Maestro)
// ============================================================================
// GUÍA RÁPIDA: TODOS los números del RPG viven aquí. Balancear el juego =
// editar este archivo, sin tocar el motor (engine.mjs). Probabilidades,
// precios, atributos, techos y límites son datos, no código.
//
// Reglas del fundador que este archivo hace cumplir por construcción:
//   · El equipamiento NUNCA se compra (ni oro ni dinero real): la tienda
//     solo vende piedras. No existe precio de equipamiento en ninguna parte.
//   · Techo de ventaja efectiva en el Coliseo: +40% total (configurable).
//     El conocimiento manda; el equipo decide duelos parejos, no gana solo.
//   · El aura/Equipment Score refleja progreso real: no se compra.
// ============================================================================

export const RPG_CONFIG = Object.freeze({
  version: 1,

  // --- Equipamiento ---------------------------------------------------------
  slots: ['casco', 'armadura', 'espada', 'botas'],
  slotNames: { casco: 'Casco', armadura: 'Armadura', espada: 'Espada', botas: 'Botas' },
  slotIcons: { casco: '🪖', armadura: '🛡️', espada: '⚔️', botas: '🥾' },
  // Factor por pieza sobre la base de calidad (la espada pega, la armadura aguanta).
  slotFactor: {
    casco:    { life: 0.8, defense: 1.0, special: 1.0 },
    armadura: { life: 1.4, defense: 1.4, special: 0.8 },
    espada:   { life: 0.4, defense: 0.4, special: 1.5 },
    botas:    { life: 0.7, defense: 0.8, special: 1.1 },
  },
  qualities: ['comun', 'poco_comun', 'raro', 'epico', 'legendario', 'mitico'],
  qualityNames: {
    comun: 'Común', poco_comun: 'Poco común', raro: 'Raro',
    epico: 'Épico', legendario: 'Legendario', mitico: 'Mítico',
  },
  qualityColors: {
    comun: '#9aa3ad', poco_comun: '#3fae5a', raro: '#2f7fe0',
    epico: '#9b4de0', legendario: '#e08a1e', mitico: '#e02f4e',
  },
  // Base por calidad: vida, defensa y potencia del atributo especial (fracción).
  qualityBase: {
    comun:      { life: 10,  defense: 4,  special: 0.020, score: 10 },
    poco_comun: { life: 18,  defense: 7,  special: 0.035, score: 25 },
    raro:       { life: 30,  defense: 12, special: 0.055, score: 60 },
    epico:      { life: 48,  defense: 20, special: 0.080, score: 140 },
    legendario: { life: 75,  defense: 32, special: 0.110, score: 320 },
    mitico:     { life: 115, defense: 50, special: 0.150, score: 750 },
  },
  // Probabilidad de calidad al caer equipamiento en un cofre (suma 1).
  qualityOdds: {
    comun: 0.55, poco_comun: 0.25, raro: 0.12,
    epico: 0.05, legendario: 0.022, mitico: 0.008,
  },
  specials: ['regeneracion', 'resurreccion', 'evasion', 'escudo', 'curacion', 'contraataque'],
  specialNames: {
    regeneracion: 'Regeneración', resurreccion: 'Resurrección', evasion: 'Evasión',
    escudo: 'Escudo', curacion: 'Curación', contraataque: 'Contraataque',
  },
  specialDesc: {
    regeneracion: 'Recuperas vida con cada acierto en el Coliseo.',
    resurreccion: 'Si caes, revives una vez con parte de tu vida.',
    evasion: 'Probabilidad de esquivar por completo un golpe rival.',
    escudo: 'Un escudo absorbe los primeros golpes de la batalla.',
    curacion: 'Te curas al encadenar combos largos.',
    contraataque: 'Devuelves parte del daño que recibes.',
  },
  // Nombres con identidad por pieza (el objeto nace con nombre propio).
  itemNameParts: {
    casco: ['Yelmo', 'Casco', 'Corona de calle', 'Gorro de guerra'],
    armadura: ['Armadura', 'Chaqueta de batalla', 'Peto', 'Manto'],
    espada: ['Espada', 'Hoja', 'Filo', 'Machete de luz'],
    botas: ['Botas', 'Zapatillas de guerra', 'Pasos', 'Botines'],
  },
  itemEpithets: ['del Bronx', 'de la bodega', 'del subway', 'de la primera renta',
    'del turno de noche', 'de la entrevista', 'del deli', 'de la farmacia',
    'del primer sueldo', 'de la esquina', 'del invierno', 'de la llamada'],

  // --- Forja ----------------------------------------------------------------
  forge: {
    maxLevel: 15,
    // Éxito base según nivel de forja actual: baja con cada nivel.
    baseSuccess: (level) => Math.max(0.15, 0.95 - 0.07 * level),
    // Cada nivel de forja multiplica vida/defensa/especial por esto.
    levelGrowth: 1.08,
    scorePerLevel: 15,
    // Fallos consecutivos que bajan el nivel de forja en uno (nunca < +0).
    failsToDrop: 3,
  },
  stones: {
    types: ['vida', 'defensa', 'poder'],
    typeNames: { vida: 'Piedra de Vida', defensa: 'Piedra de Defensa', poder: 'Piedra de Poder' },
    typeIcons: { vida: '❤️', defensa: '🛡️', poder: '🔥' },
    qualities: ['comun', 'poco_comun', 'raro', 'epico'],
    // Bonus de probabilidad de éxito según calidad de la piedra.
    successBonus: { comun: 0, poco_comun: 0.05, raro: 0.10, epico: 0.16 },
    // Mejora plana de las piedras Vida/Defensa según calidad.
    lifeGain: { comun: 6, poco_comun: 12, raro: 22, epico: 38 },
    defenseGain: { comun: 2, poco_comun: 4, raro: 7, epico: 12 },
    // Precios de tienda (SOLO piedras; el equipamiento no tiene precio).
    prices: {
      vida:    { comun: 40,  poco_comun: 110, raro: 300, epico: 800 },
      defensa: { comun: 40,  poco_comun: 110, raro: 300, epico: 800 },
      poder:   { comun: 70,  poco_comun: 190, raro: 520, epico: 1400 },
    },
    // Calidad de piedra que cae en cofres (suma 1).
    dropOdds: { comun: 0.60, poco_comun: 0.27, raro: 0.10, epico: 0.03 },
  },

  // --- Cofres en lecciones ----------------------------------------------------
  chest: {
    appearChance: 0.18,        // por ejercicio completado en KeloLingo
    cooldownMs: 90 * 1000,     // mínimo entre cofres del mismo jugador
    maxPerDay: 6,
    challengeTtlMs: 10 * 60 * 1000,
    // Recompensa al abrir (tras resolver el ejercicio): suma 1.
    rewardOdds: { oro: 0.40, piedra: 0.35, equipamiento: 0.25 },
    goldRange: [30, 90],
  },

  // --- Oro --------------------------------------------------------------------
  gold: {
    starter: 100,
    // Fuentes de oro por estudiar/jugar, con tope diario por fuente.
    earn: {
      'lingo-leccion': { amount: 25, maxPerDay: 8 },
      'maestria-sesion': { amount: 15, maxPerDay: 6 },
      'coliseo-partida': { amount: 20, maxPerDay: 10 },
    },
  },

  // --- Equipment Score y auras (9 rangos) -------------------------------------
  ranks: [
    { min: 0,    name: 'Sin aura',        aura: 'none' },
    { min: 60,   name: 'Chispa',          aura: 'chispa' },
    { min: 140,  name: 'Brasa',           aura: 'brasa' },
    { min: 260,  name: 'Llama',           aura: 'llama' },
    { min: 430,  name: 'Fuego vivo',      aura: 'fuego' },
    { min: 680,  name: 'Tormenta',        aura: 'tormenta' },
    { min: 1050, name: 'Aurora',          aura: 'aurora' },
    { min: 1600, name: 'Corona de luz',   aura: 'corona' },
    { min: 2400, name: 'Divino',          aura: 'divino' },
  ],

  // --- Coliseo ------------------------------------------------------------------
  coliseo: {
    // Techo de ventaja efectiva TOTAL (vida+daño+defensa+especial+maestría).
    maxAdvantage: 0.40,
    lifeToHp: 1 / 900,        // vida total de equipo → fracción de HP extra
    defenseCurve: 400,        // reducción = defensa/(defensa+curva), con techo
    defenseCap: 0.25,
    swordScoreToDamage: 1 / 1600, // score de la espada → fracción de daño extra
    masteryToBonus: 1 / 4000, // puntos de maestría totales → fracción (con techo)
    masteryCap: 0.10,
  },

  // --- Zona de Maestría ---------------------------------------------------------
  mastery: {
    // Escalones de dificultad: reconocer → completar → construir → traducir → producir.
    steps: ['reconocer', 'completar', 'construir', 'traducir', 'producir'],
    stepNames: {
      reconocer: 'Reconocer', completar: 'Completar la frase', construir: 'Elegir la frase correcta',
      traducir: 'Traducir la escena', producir: 'Escribirla tú',
    },
    // Adaptativo: 2 aciertos seguidos suben un escalón; 1 fallo baja y re-enseña.
    correctStreakToUp: 2,
    // Puntos de maestría por acierto según escalón (antes de anti-farmeo).
    pointsPerStep: [1, 1.5, 2, 2.5, 3],
    // Anti-farmeo: repetir el MISMO contexto el mismo día rinde la mitad cada vez.
    repeatDecay: 0.5,
    // Desbloqueos de atributo por palabra según puntos acumulados en ella.
    unlockThresholds: [5, 15, 35, 70],
    attributes: ['vida', 'defensa', 'regeneracion', 'proteccion', 'poder', 'curacion'],
    attributeNames: {
      vida: 'Vida', defensa: 'Defensa', regeneracion: 'Regeneración',
      proteccion: 'Protección', poder: 'Poder', curacion: 'Curación',
    },
  },

  limits: {
    maxItems: 200,
    nameMax: 24,
  },
});
