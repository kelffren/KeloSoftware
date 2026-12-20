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
  version: 6,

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
      u6: { name: 'La Tormenta de Enero', icon: '🌨️', desc: 'Habla de tu salud, el clima y tus planes.' },
      u7: { name: 'El Relojero de Bronce', icon: '💼', desc: 'Di la hora y el día antes de que cierre el reloj.' },
      u8: { name: 'El Chef de Fuego', icon: '🧾', desc: 'Haz tu pedido y pide la cuenta.' },
      u9: { name: 'La Tejedora de Sombras', icon: '🧾', desc: 'Busca tu talla y elige el color.' },
      u10: { name: 'El Guardián del Registro', icon: '🚪', desc: 'Preséntate y describe tu rutina.' },
      u11: { name: 'La Sombra del Mañana', icon: '🌨️', desc: 'Cuenta qué pasó ayer y qué harás mañana.' },
      u12: { name: 'El Vigilante del Cruce', icon: '🚪', desc: 'Compara tus opciones y pide ayuda.' },
      u13: { name: 'La Bestia del Último Andén', icon: '🚇', desc: 'Consigue transporte para llegar a tu cita.' },
      u14: { name: 'El Custodio de la Bóveda', icon: '🧾', desc: 'Resuelve un trámite sin perderte en el papeleo.' },
      u15: { name: 'El Capataz del Alba', icon: '💼', desc: 'Explica tus tareas y coordina tu horario.' },
      u16: { name: 'La Fiebre de Hielo', icon: '🌨️', desc: 'Describe tus síntomas y pide atención.' },
      u17: { name: 'El Dueño de las Llaves', icon: '🏠', desc: 'Negocia la renta y pide una reparación.' },
      u18: { name: 'La Centinela del Barrio', icon: '🏠', desc: 'Habla de tu familia y de tus vecinos.' },
      u19: { name: 'El Viajero de Medianoche', icon: '🚇', desc: 'Organiza el viaje y elige tu destino.' },
      u20: { name: 'El Eco del Pasado', icon: '🌨️', desc: 'Cuenta tu historia y tus planes.' },
      u21: { name: 'El Oráculo de la Plaza', icon: '🚪', desc: 'Defiende tu opinión y propón un plan.' },
      u22: { name: 'La Muralla de los Enredos', icon: '🏠', desc: 'Explica un problema y ofrece una solución.' },
      u23: { name: 'El Mensajero Mudo', icon: '💼', desc: 'Devuelve una llamada y responde un correo.' },
      u24: { name: 'La Entrevistadora de Acero', icon: '💼', desc: 'Habla de tu experiencia y tus habilidades.' },
      u25: { name: 'El Cronista de Atenas', icon: '🚪', desc: 'Narra un recuerdo de principio a fin.' },
      u26: { name: 'El Contador de Obsidiana', icon: '🧾', desc: 'Calcula tus gastos y ajusta el presupuesto.' },
      u27: { name: 'El Espectro de la Red', icon: '🚇', desc: 'Explica un fallo y busca ayuda técnica.' },
      u28: { name: 'La Capitana del Relevo', icon: '💼', desc: 'Reparte tareas y acuerda una fecha.' },
      u29: { name: 'El Mercader de las Mil Ofertas', icon: '🧾', desc: 'Propón un trato sin perder la calma.' },
      u30: { name: 'La Helada del Norte', icon: '🌨️', desc: 'Explica qué te duele y desde cuándo.' },
      u31: { name: 'El Heraldo del Ruido', icon: '🚇', desc: 'Distingue los hechos de las opiniones.' },
      u32: { name: 'La Voz del Espejo', icon: '🏠', desc: 'Describe tus fortalezas con confianza.' },
      u33: { name: 'El Consejo del Alba', icon: '💼', desc: 'Presenta tus ideas y resume el acuerdo.' },
      u34: { name: 'El Árbitro del Olimpo', icon: '🚪', desc: 'Negocia las condiciones de tu próximo trabajo.' },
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

  // --- Sociedad: clanes, reliquias, expediciones, edificios (Fase 5A) -----
  // Parte 3 KELO World: poder del clan = maestría de inglés de TODOS sus
  // miembros + poder de sus cinco reliquias. Ni el oro ni las donaciones
  // sustituyen el conocimiento: solo lo amplifican vía reliquias/edificios.
  society: {
    clan: {
      createGoldCost: 0,          // crear clan es gratis (retención primero)
      nameMin: 3, nameMax: 28,
      tagMin: 2, tagMax: 5,
      emblems: ['🦁', '🐺', '🔥', '🦅', '🐉', '⚡', '🌙', '⭐', '🗽', '🌴'],
      baseMaxMembers: 20,
      maxMembersPerLevel: 5,
      maxLevel: 10,
      // Subir de nivel exige donaciones de palabras: cantidad, variedad y
      // dificultad crecientes. Las palabras donadas se consumen (ledger F4).
      levelRequirement: (level) => ({
        units: Math.round(20 * (level ** 1.6)),
        distinctWords: 3 + level,
        hardUnits: Math.round(4 * (level ** 1.4)), // unidades rank > hardRankFrom
      }),
      hardRankFrom: 300,
      chatMaxLength: 240,
      chatHistoryCap: 200,
      chatPerMinute: 12,
      historyCap: 200,
    },
    ranks: ['recluta', 'soldado', 'capitan', 'general', 'comandante'],
    rankNames: {
      recluta: 'Recluta', soldado: 'Soldado', capitan: 'Capitán',
      general: 'General', comandante: 'Comandante',
    },
    rankIcons: { recluta: '🎖️', soldado: '🪖', capitan: '⭐', general: '🌟', comandante: '👑' },
    // Ascenso automático por aportaciones (piedras + palabras×2 + oro/10 +
    // expediciones×3). El líder también puede ascender a mano.
    rankThresholds: [0, 25, 100, 300, 800],
    contributionWeights: { gems: 1, words: 2, gold: 0.1, expeditions: 3, war: 2 },
    // Cinco reliquias del clan entero; tres caminos independientes.
    relics: {
      espada:   { name: 'Espada del Clan',   icon: '⚔️', stat: 'ataque',           statName: 'Ataque' },
      casco:    { name: 'Casco del Clan',    icon: '🪖', stat: 'resistencia',      statName: 'Resistencia' },
      armadura: { name: 'Armadura del Clan', icon: '🛡️', stat: 'vida',             statName: 'Vida' },
      escudo:   { name: 'Escudo del Clan',   icon: '🛡️', stat: 'defensa',          statName: 'Defensa' },
      botas:    { name: 'Botas del Clan',    icon: '🥾', stat: 'velocidad_ataque', statName: 'Velocidad de ataque' },
    },
    gems: {
      types: ['rubi', 'zafiro', 'esmeralda'],
      names: { rubi: 'Rubí', zafiro: 'Zafiro', esmeralda: 'Esmeralda' },
      icons: { rubi: '🔴', zafiro: '🔵', esmeralda: '🟢' },
      // Cada piedra alimenta un camino de la reliquia (Parte 3 §3).
      pathOf: { rubi: 'nivel', zafiro: 'calidad', esmeralda: 'atributos' },
    },
    relicPaths: {
      nivel:     { name: 'Nivel',     gem: 'rubi',      max: 30, baseCost: 3, costGrowth: 1.55, powerPerStep: 12 },
      calidad:   { name: 'Calidad',   gem: 'zafiro',    max: 5,  baseCost: 5, costGrowth: 3.2,  powerPerStep: 60 },
      atributos: { name: 'Atributos', gem: 'esmeralda', max: 30, baseCost: 2, costGrowth: 1.6,  powerPerStep: 15 },
    },
    relicQualityNames: ['Común', 'Poco común', 'Raro', 'Épico', 'Legendario', 'Mítico'],
    // Expediciones: elegir piedra, responder inglés, ganar piedras.
    expedition: {
      maxPerDay: 12,
      gemsOnCorrect: [1, 3],      // rango según banda de la palabra
      hardBandBonusFrom: 4,       // banda >= esto: +1 piedra extra
      ttlMs: 10 * 60e3,
    },
    // Edificios: beneficios colectivos; construcción y mantenimiento en
    // palabras donadas al tesoro. Sin mantenimiento, el beneficio se apaga
    // sin destruir el progreso (Parte 2 §6).
    buildings: {
      academia: {
        name: 'Academia del Clan', icon: '🏫', clanLevel: 1,
        desc: 'Expediciones del clan dan +1 piedra al acertar.',
        buildCostWords: 30, maintenanceWords: 8, maintenanceDays: 7, powerBonus: 0.02,
      },
      biblioteca: {
        name: 'Biblioteca de las 721', icon: '📚', clanLevel: 2,
        desc: 'El conocimiento guardado suma poder al clan.',
        buildCostWords: 60, maintenanceWords: 14, maintenanceDays: 7, powerBonus: 0.04,
      },
      forja_clan: {
        name: 'Forja del Clan', icon: '🔨', clanLevel: 3,
        desc: 'Las reliquias brillan más: poder del clan aumentado.',
        buildCostWords: 110, maintenanceWords: 22, maintenanceDays: 7, powerBonus: 0.06,
      },
      mercado_clan: {
        name: 'Mercado del Clan', icon: '🏪', clanLevel: 4,
        desc: 'Comerciantes del barrio: prestigio y poder colectivo.',
        buildCostWords: 180, maintenanceWords: 34, maintenanceDays: 7, powerBonus: 0.08,
      },
      muralla: {
        name: 'Muralla de la Capital', icon: '🧱', clanLevel: 5,
        desc: 'Defensa de la capital (preparada para la guerra 5B).',
        buildCostWords: 280, maintenanceWords: 50, maintenanceDays: 7, powerBonus: 0.10,
      },
    },
    buildingUpgradeGrowth: 2.2,   // coste × por nivel de edificio
    maxBuildingLevel: 5,
  },

  // --- Realeza por temporadas (Fase 5A · Parte 1 §10 + Parte 2 §8) ----------
  royalty: {
    seasonDays: 30,               // temporadas con reinicio periódico
    // Donar oro = puntos directos. Donar palabras = cotización de
    // referencia anti-manipulación (F4) × bonificación; sin referencia
    // suficiente, base pequeña por banda (nunca sobre humo inflado).
    wordBonus: 2,
    fallbackWordPointsByBand: [4, 5, 6, 8, 10, 12, 15, 18],
    titles: [
      { id: 'caballero', name: 'Caballero', icon: '🎖️', minPoints: 100,  mult: 1.01 },
      { id: 'baron',     name: 'Barón',     icon: '🏅', minPoints: 300,  mult: 1.02 },
      { id: 'conde',     name: 'Conde',     icon: '🎩', minPoints: 700,  mult: 1.03 },
      { id: 'duque',     name: 'Duque',     icon: '🏰', minPoints: 1500, mult: 1.04 },
      { id: 'principe',  name: 'Príncipe',  icon: '🤴', minPoints: 3000, mult: 1.05 },
      { id: 'rey',       name: 'Rey/Reina', icon: '👑', minPoints: 6000, mult: 1.06 },
    ],
    // El multiplicador nobiliario cuenta DENTRO del techo Coliseo +40%.
    coliseoCap: 0.06,
  },

  // --- KELO World: mapa, guerra de clanes y diplomacia (Fase 5B) ----------
  // Parte 3 íntegra: mundo compartido persistente, guerra semanal
  // asincrónica todos contra todos, capital protegida, saqueo del 10% de
  // UN recurso, honor, vasallaje y KELO CHRONICLES por plantillas.
  // Ninguna derrota borra progreso educativo: la guerra nunca toca
  // maestría/árbol/equipo del jugador.
  world: {
    map: { cols: 8, rows: 6 },          // rejilla de territorios (móvil ok)
    // Producción por hora de cada tipo de territorio (también offline,
    // acumulada al consultar con tope de horas). Ej. blueprint: 10/3/1.
    territoryKinds: {
      capital:       { name: 'Capital',           icon: '🏰', hp: 20000, rates: { rubi: 2, zafiro: 1, esmeralda: 0, gold: 5 } },
      mina_rubi:     { name: 'Mina de rubíes',    icon: '🔴', hp: 10000, rates: { rubi: 10, zafiro: 0, esmeralda: 0, gold: 0 } },
      mina_zafiro:   { name: 'Mina de zafiros',   icon: '🔵', hp: 10000, rates: { rubi: 0, zafiro: 3, esmeralda: 0, gold: 0 } },
      mina_esmeralda:{ name: 'Mina de esmeraldas',icon: '🟢', hp: 10000, rates: { rubi: 0, zafiro: 0, esmeralda: 1, gold: 0 } },
      fortaleza:     { name: 'Fortaleza',         icon: '🧱', hp: 16000, rates: { rubi: 1, zafiro: 1, esmeralda: 0, gold: 3 } },
      puerto:        { name: 'Puerto comercial',  icon: '⚓', hp: 8000,  rates: { rubi: 0, zafiro: 1, esmeralda: 0, gold: 12 } },
      academia:      { name: 'Academia antigua',  icon: '📚', hp: 8000,  rates: { rubi: 1, zafiro: 0, esmeralda: 1, gold: 2 } },
      llanura:       { name: 'Llanura fértil',    icon: '🌾', hp: 6000,  rates: { rubi: 1, zafiro: 0, esmeralda: 0, gold: 4 } },
    },
    productionCapHours: 48,             // tope de acumulación offline
    storedCap: 500,                     // tope por recurso guardado en territorio
    neutralHpFactor: 0.35,              // territorios sin dueño: más fáciles
    conqueredHpFactor: 0.5,             // vida al cambiar de dueño
    weekDays: 7,                        // guerra semanal asincrónica
    weeklyHpRegen: 0.25,                // al cerrar semana, vida que se restaura
    battle: {
      baseDamage: 220,                  // daño por acierto (antes de reliquias)
      defendRepair: 260,                // vida reparada por acierto defendiendo
      maxPerDay: 30,                    // batallas de guerra por jugador/día
      ttlMs: 10 * 60e3,
      goldOnCorrect: 4,                 // recompensa individual por participar
      contributionPerCorrect: 1,        // aportación de guerra (rangos)
      heroicThreshold: 0.15,            // defender bajo este % = defensa heroica
      heroicHonor: 25,
      heroicGold: 100,                  // al tesoro del clan defensor
    },
    // Reliquias en guerra: cada punto de reliquia suma fracción (con techo).
    relicWarBonusPerPoint: 0.0004,
    relicWarBonusCap: 0.35,
    loot: {
      pct: 0.10,                        // 10% de UN recurso del tesoro
      weeklyCapPct: 0.25,               // máx. saqueado a un clan por semana
      claimWindowDays: 7,
    },
    // Tabla de consecuencias (blueprint Parte 3 §11).
    consequences: {
      surrender:   { loot: false, offensiveBlockHours: 24, productionCutHours: 24, productionCutFactor: 0.5, honor: -50, whiteFlagHours: 24 },
      destruction: { loot: true,  offensiveBlockHours: 48, productionCutHours: 48, productionCutFactor: 0.5, honor: -100, whiteFlagHours: 0 },
    },
    honor: {
      conquest: 30, defendWin: 20, treatyKept: 10, betrayal: -75,
      allianceFormed: 5, vassalAccepted: 5, rebellion: -20,
    },
    diplomacy: {
      types: ['alianza', 'coalicion', 'confederacion'],
      typeNames: { alianza: 'Alianza', coalicion: 'Coalición', confederacion: 'Confederación' },
      offerTtlDays: 7,
      vassalDefaultPct: 0.15,           // % producción al señor
      vassalMaxPct: 0.40,
    },
    // Preparativos de guerra: consumidor recurrente de palabras/piedras.
    // La necesidad rota cada semana (banda de palabras distinta).
    warPrep: {
      wordUnitsPerBonus: 20,            // unidades donadas por +1% (con techo)
      gemPerBonus: 10,
      bonusCap: 0.20,
      needBandByWeek: [0, 1, 2, 3, 4, 5, 6, 7], // banda NGSL pedida esa semana
    },
    chronicleCap: 200,
  },

  limits: {
    maxItems: 200,
    nameMax: 24,
  },
});
