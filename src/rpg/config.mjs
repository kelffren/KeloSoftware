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
  version: 4,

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
    // Fase 2 · valor de atributo permanente por nivel de desbloqueo de una
    // palabra, escalado por dificultad (banda de frecuencia: las palabras
    // menos frecuentes cuestan más y pagan más). Fracción de ventaja.
    attributeValuePerLevel: 0.0015,
    difficultyScale: [0.8, 1.0, 1.2, 1.45, 1.7, 2.0, 2.3, 2.6], // por banda de 100 ranks
    // Techo de la ventaja que aportan los atributos de maestría en Coliseo
    // (dentro del techo total +40% de config.coliseo.maxAdvantage).
    attributeCap: 0.12,
  },

  // --- Tablero de destino (Fase 2) -------------------------------------------
  board: {
    bandSize: 100, // bandas de frecuencia NGSL: 1-100, 101-200, ...
    masteredAtLevel: 2, // nivel de desbloqueo que cuenta como «dominada»
  },

  // --- Jefes de capítulo (Fase 2) ----------------------------------------------
  boss: {
    baseHp: 600,
    hpPerUnit: 180,
    playerBaseHp: 1000,
    hitDamage: [55, 85],
    comboDamagePerStreak: 4,
    errorDamage: 45,
    attackDamage: [60, 95],
    attackEveryMs: [14000, 24000],
    telegraphMs: 6000,
    qteChance: 0.22,
    executeAtHpFrac: 0.15,
    rewards: { gold: [80, 160], stoneChance: 0.7, chestChance: 0.35 },
    bosses: {
      u1: { name: 'El Portero del Silencio', icon: '🚪', desc: 'Guarda la primera puerta: saludar sin miedo.' },
      u2: { name: 'La Bestia del Subway', icon: '🚇', desc: 'Ruge entre trenes. Solo se calma si sabes moverte.' },
      u3: { name: 'El Cajero de Piedra', icon: '🧾', desc: 'No acepta señas. Pide, pregunta y paga en inglés.' },
      u4: { name: 'El Jefe de Turno', icon: '💼', desc: 'El inglés que se convierte en mejor sueldo, o no pasas.' },
      u5: { name: 'El Casero de Hierro', icon: '🏠', desc: 'Defiende tu casa y tu familia con palabras.' },
      u6: { name: 'La Tormenta de Enero', icon: '🌨️', desc: 'Salud, clima y planes: el jefe final de la ruta.' },
    },
  },

  // --- Eventos cinematográficos QTE (Fase 2) -----------------------------------
  qte: {
    types: ['esquivar', 'bloquear', 'contraatacar', 'resucitar', 'ejecutar'],
    typeNames: {
      esquivar: '¡Esquiva!', bloquear: '¡Bloquea!', contraatacar: '¡Contraataca!',
      resucitar: '¡Levántate!', ejecutar: '¡Ejecuta!',
    },
    windowMs: 9000,
    healFrac: 0.18,
    shieldGain: 60,
    counterDamage: [70, 110],
    executeDamage: 9999,
    resurrectHpFrac: 0.35,
    standaloneGold: [5, 15],
    standaloneMaxPerDay: 12,
  },

  // --- Especialización sin clases fijas (Fase 3) -------------------------------
  // Derivada del equipamiento/atributos puestos; cambiar de equipo la cambia.
  specialization: {
    roles: ['tanque', 'curador', 'atacante', 'protector', 'soporte'],
    names: {
      tanque: 'Tanque', curador: 'Curador', atacante: 'Atacante',
      protector: 'Protector', soporte: 'Soporte',
    },
    icons: { tanque: '🧱', curador: '💚', atacante: '⚔️', protector: '🛡️', soporte: '🌟' },
    desc: {
      tanque: 'Resistes daño y el jefe te mira a ti antes que a tus aliados.',
      curador: 'Tus curaciones de equipo pegan mucho más fuerte.',
      atacante: 'Tus golpes de equipo hacen más daño.',
      protector: 'Tus escudos sobre aliados aguantan más.',
      soporte: 'Curas, revives aliados caídos y potencias al grupo.',
    },
    // Multiplicadores de rol en combate de equipo/mazmorra.
    bonus: {
      tanque: { damageTaken: 0.82, damage: 0.95, heal: 1, shield: 1.1 },
      curador: { damageTaken: 1, damage: 0.9, heal: 1.45, shield: 1 },
      atacante: { damageTaken: 1.05, damage: 1.28, heal: 0.9, shield: 0.9 },
      protector: { damageTaken: 0.92, damage: 0.95, heal: 1, shield: 1.5 },
      soporte: { damageTaken: 1, damage: 0.95, heal: 1.2, shield: 1.15 },
    },
  },

  // --- Cooperativo: equipos y mazmorras (Fase 3) --------------------------------
  coop: {
    formats: [2, 3],              // 2v2 y 3v3 (arquitectura lista para más)
    maxParty: 3,                  // grupo de mazmorra
    roomTtlMs: 45 * 60 * 1000,    // salas en memoria con caducidad
    maxRooms: 200,
    baseHp: 1000,
    hitDamage: [55, 85],
    healAmount: [70, 110],
    shieldAmount: [60, 95],
    reviveHpFrac: 0.35,           // soporte/curador pueden revivir caídos
    errorSelfDamage: 30,          // fallar el ejercicio duele un poco
    coordinatedBonus: 0.15,       // atacar el mismo objetivo que un aliado: +15%
    botAccuracy: { tito: 0.55, vecina: 0.7, leyenda: 0.85 },
    botNames: ['Tito', 'La Vecina', 'KELO-BOT', 'Doña Rosa', 'El Primo', 'La Jefa'],
    teamRewards: { winGold: [40, 80], loseGold: [15, 30] },
    // Gancho Parte 2 (Economy & Mastery): coste de entrada a mazmorra en
    // recursos, configurable. Hoy 0 = gratis; el motor económico futuro
    // podrá cobrar oro/unidades de palabra sin tocar este motor.
    dungeonEntryCost: { gold: 0, wordUnits: {} },
    dungeons: {
      subway: {
        name: 'La Profundidad del Subway', icon: '🚇',
        desc: 'Tres andenes bajo la ciudad. El tren que nadie aborda.',
        bossHp: 1600, bossDamage: [55, 85], partyHpScale: 0.35,
        rewards: { gold: [120, 220], stoneChance: 0.8, exclusiveChance: 0.35 },
      },
      bodega: {
        name: 'La Bodega Infinita', icon: '🏪',
        desc: 'Pasillos que no terminan y un cajero que nunca duerme.',
        bossHp: 2400, bossDamage: [70, 105], partyHpScale: 0.35,
        rewards: { gold: [180, 320], stoneChance: 0.9, exclusiveChance: 0.5 },
      },
      torre: {
        name: 'La Torre de Enero', icon: '🌨️',
        desc: 'La tormenta tiene casa. Sube con tu grupo y apágala.',
        bossHp: 3400, bossDamage: [85, 130], partyHpScale: 0.35,
        rewards: { gold: [260, 460], stoneChance: 1, exclusiveChance: 0.7 },
      },
    },
    // Fases del jefe de mazmorra: al cruzar cada fracción, sube su daño y
    // puede lanzar el ataque devastador cooperativo.
    bossPhases: [0.66, 0.33],
    bossPhaseDamageUp: 0.25,
    bossAttackEveryAnswers: 3,    // el jefe responde cada N respuestas del grupo
    // QTE cooperativos.
    coopQte: {
      trapChance: 0.16,           // tras un ataque del jefe: atrapa a un aliado
      rescueNeeded: 2,            // aciertos de compañeros para liberarlo
      interruptNeeded: 2,         // aciertos del grupo para interrumpir devastador
      attempts: 4,                // intentos del grupo antes de que ocurra
      devastadorDamageFrac: 0.28, // daño a todo el grupo si no se interrumpe
      trapDamage: 90,             // daño al atrapado si no lo rescatan
    },
    // Equipamiento exclusivo de mazmorra: calidades mejores que un cofre,
    // sigue sin poder comprarse jamás.
    exclusiveQualityOdds: {
      comun: 0.15, poco_comun: 0.3, raro: 0.3,
      epico: 0.16, legendario: 0.07, mitico: 0.02,
    },
  },

  // --- Economía de palabras (Fase 4 · Parte 2 Economy & Mastery) -------------
  // Las palabras son la materia prima, el aprendizaje el trabajo, el oro el
  // medio de intercambio y el poder el incentivo. El mercado NO crea oro ni
  // palabras: solo mueve lo que los jugadores produjeron/ganaron estudiando.
  // El grifo de oro sigue siendo estudiar/jugar con topes (config.gold.earn
  // + cofres/jefes/mazmorras); los sumideros son tienda de piedras, corona,
  // impuestos de mercado (quemados) y consumo de palabras (árbol; en Fase 5
  // clanes/realeza/guerras/invocaciones). Economía 100% virtual.
  economy: {
    // Producción: esfuerzo (puntos de acierto validados, ya con anti-farmeo)
    // para producir 1 unidad; las palabras difíciles cuestan más esfuerzo.
    production: {
      baseEffort: 6,            // aciertos efectivos de una palabra común
      effortByBand: [1, 1.15, 1.3, 1.5, 1.7, 1.95, 2.2, 2.5], // × banda 100 ranks
      maxUnitsPerWordPerDay: 12, // techo anti-bot por palabra y día
      maxUnitsPerDay: 60,        // techo total de producción diaria
      sourceWeight: { maestria: 1, cofre: 1, jefe: 1, qte: 1, coop: 1, leccion: 1 },
    },
    market: {
      taxRate: 0.05,             // impuesto sobre la venta (se quema)
      minPrice: 1, maxPrice: 100000,
      maxQtyPerOrder: 500,
      maxOpenOrders: 40,         // por jugador
      ordersPerMinute: 20,       // anti-bot
      contractMinQty: 25,        // compra grande = contrato de abastecimiento
      historyCap: 500,           // operaciones guardadas por palabra
      refWindowMs: 7 * 24 * 3600e3, // ventana de cotización de referencia
      refMinTrades: 3,           // mínimo de operaciones para referencia
      // Ganchos Fase 5 (modelo preparado, sin mecánica cerrada):
      royaltyWordBonus: 2,       // donar palabra = cotización ref × esto
      shortEnabled: false,       // Short: preparado, apagado
    },
    // Árbol de maestría 9 niveles por palabra: consume unidades de ESA
    // palabra, requisitos exponenciales; exige dominio lingüístico real.
    tree: {
      maxLevel: 9,
      baseCost: 2,               // unidades para nivel 1 (palabra común)
      costGrowth: 2.1,           // × por nivel (exponencial)
      costByBand: [1, 1.1, 1.2, 1.35, 1.5, 1.7, 1.9, 2.1],
      // Dominio lingüístico exigido para subir A cada nivel (puntos de
      // maestría demostrados usando la palabra + contextos distintos).
      masteryRequired: [3, 8, 15, 25, 40, 60, 85, 115, 150],
      contextsRequired: [1, 1, 2, 2, 3, 3, 4, 4, 5],
      attributeValuePerLevel: 0.002, // fracción de ventaja por nivel de árbol
      // Nivel general de maestría por progreso acumulado (árbol + desbloqueos).
      generalThresholds: [10, 40, 100, 220, 420, 750, 1250, 2000, 3000],
      expansionAtGeneralLevel: 7,    // ~nivel 7: expansión a 3.000 (preparada)
      expansionWords: 3000,
    },
  },

  limits: {
    maxItems: 200,
    nameMax: 24,
  },
});
