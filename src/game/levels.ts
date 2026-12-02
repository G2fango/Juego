import {
  BiomeConfig,
  Checkpoint,
  Collectible,
  Enemy,
  EnemyKind,
  Hazard,
  LevelConfig,
  MiniBoss,
  MiniBossKind,
  Platform,
} from './types';

export const GAME_WIDTH = 800;
export const GAME_HEIGHT = 450;

export const LEVELS: readonly LevelConfig[] = [
  {
    id: 0,
    name: 'NIVEL 1 · EL CELULAR',
    shortName: '1 · El Celular',
    subtitle: 'Apenas cruzas la puerta de tu casa…',
    enemyType: 'phone',
    hazardTitle: 'EL CELULAR',
    bg: ['#1b2a49', '#0e1626'],
    ground: '#2e4a7d',
    length: 3400,
    biomes: [
      {
        name: 'HOGAR',
        sky: ['#2b2140', '#15101f'],
        ground: '#5a3d7a',
        top: '#9b72c9',
        kind: 'home',
        weather: 'clear',
        weatherLabel: 'Brisa Serena',
      },
      {
        name: 'CIUDAD NEÓN',
        sky: ['#0b1d3a', '#2a0f4a'],
        ground: '#2e3f66',
        top: '#38e1ff',
        kind: 'city',
        weather: 'rain',
        weatherLabel: 'Lluvia de Neón',
      },
    ],
    defeatMessage: 'Te atrapó al llegar a casa. Deja el celular en la entrada y respira.',
    clearMessage: 'Apagaste las notificaciones y recuperaste tu atención.',
  },
  {
    id: 1,
    name: 'NIVEL 2 · LA COMPARACIÓN',
    shortName: '2 · La Comparación',
    subtitle: 'Miras a los lados y sientes que todos van delante…',
    enemyType: 'mirror',
    hazardTitle: 'LA COMPARACIÓN',
    bg: ['#2c1646', '#0d071c'],
    ground: '#4c2c73',
    length: 3650,
    biomes: [
      {
        name: 'ESPEJOS ROTOS',
        sky: ['#2d1b4e', '#110a24'],
        ground: '#4a356e',
        top: '#d946ef',
        kind: 'mirrors',
        weather: 'spores',
        weatherLabel: 'Polvo Prismático',
      },
      {
        name: 'RED DE SOMBRAS',
        sky: ['#101e36', '#060a14'],
        ground: '#223659',
        top: '#a855f7',
        kind: 'shadow_web',
        weather: 'ash',
        weatherLabel: 'Ceniza Sombría',
      },
    ],
    defeatMessage: 'Cada quien camina su propia ruta. Rompe el espejo ajeno y sigue tu paso.',
    clearMessage: 'Dejaste de medirte con la regla de otros y encontraste tu propio ritmo.',
  },
  {
    id: 2,
    name: 'NIVEL 3 · LA IRA',
    shortName: '3 · La Ira',
    subtitle: 'Alguien te provoca y el suelo arde…',
    enemyType: 'rage',
    hazardTitle: 'LA IRA',
    bg: ['#4a1414', '#1a0707'],
    ground: '#7d2e2e',
    length: 3850,
    biomes: [
      {
        name: 'BOSQUE ROJO',
        sky: ['#3a1a1a', '#150808'],
        ground: '#5a2a2a',
        top: '#c0523a',
        kind: 'forest',
        weather: 'petals',
        weatherLabel: 'Hojas Carmesí',
      },
      {
        name: 'VOLCÁN',
        sky: ['#4a1208', '#1a0502'],
        ground: '#4a2a2a',
        top: '#ff7a1f',
        kind: 'lava',
        weather: 'embers',
        weatherLabel: 'Lluvia de Brasas',
      },
    ],
    defeatMessage: 'Te sacaron de tus casillas. Cuenta hasta diez antes de reaccionar.',
    clearMessage: 'Dominaste el impulso y transformaste el fuego en templanza.',
  },
  {
    id: 3,
    name: 'NIVEL 4 · EL AGOTAMIENTO',
    shortName: '4 · El Agotamiento',
    subtitle: 'Las piernas pesan y la duda nubla el cielo…',
    enemyType: 'pressure',
    hazardTitle: 'EL AGOTAMIENTO Y LA DUDA',
    bg: ['#1f2937', '#090d16'],
    ground: '#334155',
    length: 4000,
    biomes: [
      {
        name: 'DESIERTO GRIS',
        sky: ['#2e2a36', '#121018'],
        ground: '#474354',
        top: '#94a3b8',
        kind: 'desert',
        weather: 'sandstorm',
        weatherLabel: 'Tormenta de Arena',
      },
      {
        name: 'TORMENTA ELÉCTRICA',
        sky: ['#0f172a', '#030712'],
        ground: '#1e293b',
        top: '#facc15',
        kind: 'storm',
        weather: 'storm_lightning',
        weatherLabel: 'Tormenta Eléctrica',
      },
    ],
    defeatMessage: 'Cargar todo a la vez agota. Usa tu humor para abrir brecha y avanza paso a paso.',
    clearMessage: 'Atravesaste la tormenta sin rendirte; la mente empieza a despejarse.',
  },
  {
    id: 4,
    name: 'NIVEL 5 · EL RUIDO DIGITAL',
    shortName: '5 · Ruido Digital',
    subtitle: 'Mil pantallas compiten por secuestrar tu calma…',
    enemyType: 'scroll',
    hazardTitle: 'EL RUIDO DIGITAL',
    bg: ['#082f49', '#040b18'],
    ground: '#164e63',
    length: 4100,
    biomes: [
      {
        name: 'NÚCLEO CIBER',
        sky: ['#062c30', '#030a14'],
        ground: '#11444d',
        top: '#2dd4bf',
        kind: 'cyber_core',
        weather: 'cyber_data',
        weatherLabel: 'Cascada de Datos',
      },
      {
        name: 'METRO HOLOGRÁFICO',
        sky: ['#0f1c3f', '#070a1c'],
        ground: '#1f2e59',
        top: '#38bdf8',
        kind: 'neon_subway',
        weather: 'rain',
        weatherLabel: 'Lluvia Holográfica',
      },
    ],
    defeatMessage: 'El flujo infinito te distrajo. Silencia las alertas y elige tu enfoque.',
    clearMessage: 'Apagaste el ruido digital y recuperaste el silencio interior.',
  },
  {
    id: 5,
    name: 'NIVEL 6 · LA FRIALDAD',
    shortName: '6 · La Frialdad',
    subtitle: 'Cuando el miedo a sentir congela tu voz…',
    enemyType: 'glacier',
    hazardTitle: 'LA FRIALDAD EMOCIONAL',
    bg: ['#0c2d48', '#04101f'],
    ground: '#1e4e68',
    length: 4200,
    biomes: [
      {
        name: 'CUMBRES AURORA',
        sky: ['#0a2e38', '#050f1e'],
        ground: '#1c4b5c',
        top: '#67e8f9',
        kind: 'aurora',
        weather: 'aurora_mist',
        weatherLabel: 'Bruma Boreal',
      },
      {
        name: 'CAVERNA GLACIAL',
        sky: ['#162447', '#080e1f'],
        ground: '#264073',
        top: '#a5f3fc',
        kind: 'glacier_cavern',
        weather: 'blizzard',
        weatherLabel: 'Ventisca Helada',
      },
    ],
    defeatMessage: 'Encerrarte en hielo no protege, solo aísla. Deja entrar un poco de calidez.',
    clearMessage: 'Derretiste la coraza fría y volviste a confiar en tu sentir.',
  },
  {
    id: 6,
    name: 'NIVEL 7 · LA PRISA CONSTANTE',
    shortName: '7 · La Prisa',
    subtitle: 'El reloj exige todo para ayer y nunca parece bastar…',
    enemyType: 'clock_bot',
    hazardTitle: 'LA PRISA Y LA URGENCIA',
    bg: ['#3b210d', '#140b05'],
    ground: '#633819',
    length: 4300,
    biomes: [
      {
        name: 'TORRE RELOJERÍA',
        sky: ['#3d2310', '#160c05'],
        ground: '#593317',
        top: '#f59e0b',
        kind: 'clockwork',
        weather: 'steam',
        weatherLabel: 'Vapor Dorado',
      },
      {
        name: 'FUNDICIÓN DE VAPOR',
        sky: ['#2e221b', '#120c08'],
        ground: '#543b2c',
        top: '#fb923c',
        kind: 'steam_foundry',
        weather: 'embers',
        weatherLabel: 'Chispas de Caldera',
      },
    ],
    defeatMessage: 'Correr sin pausa rompe el paso. Respira hondo y marca tu propio compás.',
    clearMessage: 'Detuviste el reloj frenético y avanzaste con paso firme y sereno.',
  },
  {
    id: 7,
    name: 'NIVEL 8 · RUINAS DEL AYER',
    shortName: '8 · Ruinas del Ayer',
    subtitle: 'Cargar errores antiguos vuelve pesado cada salto…',
    enemyType: 'totem',
    hazardTitle: 'EL PESO DEL PASADO',
    bg: ['#16332a', '#06120e'],
    ground: '#274d40',
    length: 4350,
    biomes: [
      {
        name: 'RUINAS MUSGOSAS',
        sky: ['#143028', '#07130f'],
        ground: '#2b5244',
        top: '#4ade80',
        kind: 'ruins',
        weather: 'rain',
        weatherLabel: 'Llovizna Antigua',
      },
      {
        name: 'BOSQUE DE BAMBÚ',
        sky: ['#143622', '#07170d'],
        ground: '#27593a',
        top: '#a3e635',
        kind: 'bamboo',
        weather: 'petals',
        weatherLabel: 'Brisa de Bambú',
      },
    ],
    defeatMessage: 'El pasado enseña, pero no debe encadenarte. Suelta esa carga.',
    clearMessage: 'Honraste tu historia sin quedarte atrapado entre sus piedras.',
  },
  {
    id: 8,
    name: 'NIVEL 9 · LA CULPA',
    shortName: '9 · La Culpa',
    subtitle: 'Una voz severa juzga cada tropiezo en la sombra…',
    enemyType: 'judge',
    hazardTitle: 'EL JUICIO INTERIOR',
    bg: ['#1e1033', '#07040f'],
    ground: '#341e54',
    length: 4450,
    biomes: [
      {
        name: 'ABISMO OBSIDIANA',
        sky: ['#1c0a2e', '#06020d'],
        ground: '#2e1647',
        top: '#e879f9',
        kind: 'obsidian',
        weather: 'void_rift',
        weatherLabel: 'Grietas del Abismo',
      },
      {
        name: 'CATEDRAL SOMBRÍA',
        sky: ['#1e1538', '#090617'],
        ground: '#34265e',
        top: '#c084fc',
        kind: 'cathedral',
        weather: 'ash',
        weatherLabel: 'Ceniza Sacra',
      },
    ],
    defeatMessage: 'Equivocarse no te define. Trátate con la misma compasión que das a otros.',
    clearMessage: 'Desarmaste al juez severo y transformaste la culpa en aprendizaje.',
  },
  {
    id: 9,
    name: 'NIVEL 10 · EL PERFECCIONISMO',
    shortName: '10 · Perfeccionismo',
    subtitle: 'Nada parece suficientemente bueno bajo la lupa…',
    enemyType: 'phantom',
    hazardTitle: 'LA EXIGENCIA IMPLACABLE',
    bg: ['#291d38', '#0d0914'],
    ground: '#47335e',
    length: 4550,
    biomes: [
      {
        name: 'PALACIO PRISMÁTICO',
        sky: ['#31184d', '#10071f'],
        ground: '#522f78',
        top: '#f472b6',
        kind: 'crystal_palace',
        weather: 'snow',
        weatherLabel: 'Nieve Cristalina',
      },
      {
        name: 'ARCHIVO DORADO',
        sky: ['#382610', '#140d04'],
        ground: '#5e421d',
        top: '#fbbf24',
        kind: 'golden_library',
        weather: 'spores',
        weatherLabel: 'Polvo Dorado',
      },
    ],
    defeatMessage: 'Esperar la perfección absoluta paraliza. Lo hecho con honestidad vale más.',
    clearMessage: 'Rompiste la coraza del perfeccionismo y celebraste cada progreso real.',
  },
  {
    id: 10,
    name: 'NIVEL 11 · LA FRUSTRACIÓN',
    shortName: '11 · Frustración',
    subtitle: 'Cuando el esfuerzo no da frutos inmediatos, todo quema…',
    enemyType: 'siren',
    hazardTitle: 'LA FRUSTRACIÓN',
    bg: ['#42110b', '#170503'],
    ground: '#6e2318',
    length: 4650,
    biomes: [
      {
        name: 'FORJA MAGMÁTICA',
        sky: ['#4a1409', '#190502'],
        ground: '#662418',
        top: '#f97316',
        kind: 'magma_forge',
        weather: 'embers',
        weatherLabel: 'Lluvia Ígnea',
      },
      {
        name: 'CAÑÓN DE BRASAS',
        sky: ['#3b1b12', '#140805'],
        ground: '#5e2e20',
        top: '#fb7185',
        kind: 'ash_canyon',
        weather: 'ash',
        weatherLabel: 'Tormenta de Ceniza',
      },
    ],
    defeatMessage: 'La rabia ciega no abre caminos. Descansa un instante y reintenta con claridad.',
    clearMessage: 'Templaste tu voluntad en la fragua sin perder el corazón.',
  },
  {
    id: 11,
    name: 'NIVEL 12 · LA ANSIEDAD',
    shortName: '12 · La Ansiedad',
    subtitle: 'Mil escenarios catastróficos relampaguean sin descanso…',
    enemyType: 'storm',
    hazardTitle: 'LA TORMENTA DE ANSIEDAD',
    bg: ['#0c1c36', '#030814'],
    ground: '#1a3259',
    length: 4700,
    biomes: [
      {
        name: 'CIUDADELA CELESTE',
        sky: ['#163259', '#071226'],
        ground: '#274d80',
        top: '#7dd3fc',
        kind: 'sky_citadel',
        weather: 'storm_lightning',
        weatherLabel: 'Relámpagos Celestes',
      },
      {
        name: 'AGUJAS MAGNÉTICAS',
        sky: ['#151b3d', '#060817'],
        ground: '#262f63',
        top: '#facc15',
        kind: 'magnetic_spire',
        weather: 'cyber_data',
        weatherLabel: 'Pulsos Magnéticos',
      },
    ],
    defeatMessage: 'El futuro aún no ocurre. Vuelve los pies al suelo y respira en este segundo.',
    clearMessage: 'Anclaste tu mente en el presente y calmaste la tempestad.',
  },
  {
    id: 12,
    name: 'NIVEL 13 · EL DESÁNIMO',
    shortName: '13 · El Desánimo',
    subtitle: 'Un pantano sombrío donde cuesta dar el siguiente paso…',
    enemyType: 'leech',
    hazardTitle: 'EL DESÁNIMO',
    bg: ['#1f2926', '#0a0f0e'],
    ground: '#334740',
    length: 4800,
    biomes: [
      {
        name: 'PANTANO DE NIEBLA',
        sky: ['#1e2e29', '#0b1210'],
        ground: '#344d45',
        top: '#84cc16',
        kind: 'swamp',
        weather: 'rain',
        weatherLabel: 'Lluvia de Pantano',
      },
      {
        name: 'GRUTA LUMINISCENTE',
        sky: ['#152538', '#060c17'],
        ground: '#24415e',
        top: '#2dd4bf',
        kind: 'mushroom',
        weather: 'spores',
        weatherLabel: 'Esporas Luminosas',
      },
    ],
    defeatMessage: 'Incluso en tierra húmeda brota una luz. Un paso pequeño sigue contando.',
    clearMessage: 'Encontraste vida entre la niebla y encendiste de nuevo la esperanza.',
  },
  {
    id: 13,
    name: 'NIVEL 14 · EL UMBRAL DE LUZ',
    shortName: '14 · Umbral de Luz',
    subtitle: 'Todas tus fortalezas se reúnen antes del último combate…',
    enemyType: 'colossus',
    hazardTitle: 'LA PRUEBA FINAL',
    bg: ['#122b3d', '#06111c'],
    ground: '#244e5e',
    length: 4950,
    biomes: [
      {
        name: 'ABISMO CORALINO',
        sky: ['#0b2d42', '#04111c'],
        ground: '#184e6b',
        top: '#38e1ff',
        kind: 'coral_abyss',
        weather: 'aurora_mist',
        weatherLabel: 'Corriente Abisal',
      },
      {
        name: 'SANTUARIO DORADO',
        sky: ['#1a2e22', '#09120d'],
        ground: '#33523b',
        top: '#fde047',
        kind: 'sanctuary',
        weather: 'petals',
        weatherLabel: 'Luz Dorada',
      },
    ],
    defeatMessage: 'Casi llegas a la cima. Recuerda todo lo que aprendiste en el camino.',
    clearMessage: 'Cruzaste el santuario sagrado. Es hora de mirar de frente al Vacío.',
  },
  {
    id: 14,
    name: 'JEFE FINAL · EL VACÍO',
    shortName: '15 · El Vacío',
    subtitle: 'Tu mayor miedo: quedarte solo.',
    enemyType: 'rage',
    hazardTitle: 'EL VACÍO (EL MIEDO A LA SOLEDAD)',
    bg: ['#151525', '#000000'],
    ground: '#2a2a44',
    length: 1000,
    isBoss: true,
    biomes: [
      {
        name: 'EL VACÍO',
        sky: ['#120a24', '#020108'],
        ground: '#2a2a44',
        top: '#8a6aff',
        kind: 'void',
        weather: 'void_rift',
        weatherLabel: 'Tormenta del Vacío',
      },
    ],
    defeatMessage: 'El Vacío ganó esta vez. Pero lealtad y humor siempre te acompañan.',
    clearMessage: 'G2fango dejó de tener miedo a la soledad.',
  },
];

function createSeededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

let nextEnemyId = 1;

export const MINI_BOSS_KINDS: readonly MiniBossKind[] = [
  'abyss_warden',
  'prism_seraph',
  'magma_titan',
];

export function pickRandomMiniBossAssignments(startLevel = 0): Record<number, MiniBossKind> {
  const minIdx = Math.max(1, Math.min(13, startLevel));
  const pool: number[] = [];
  for (let i = minIdx; i <= 13; i++) {
    pool.push(i);
  }
  while (pool.length < 3) {
    for (let i = 1; i <= 13 && pool.length < 3; i++) {
      if (!pool.includes(i)) pool.push(i);
    }
  }

  // Spread across early / mid / late buckets when starting near the beginning, still random per run!
  const chosenLevels: number[] = [];
  if (minIdx <= 4) {
    const early = pool.filter((n) => n >= 1 && n <= 4);
    const mid = pool.filter((n) => n >= 5 && n <= 9);
    const late = pool.filter((n) => n >= 10 && n <= 13);
    if (early.length > 0) chosenLevels.push(early[Math.floor(Math.random() * early.length)]);
    if (mid.length > 0) chosenLevels.push(mid[Math.floor(Math.random() * mid.length)]);
    if (late.length > 0) chosenLevels.push(late[Math.floor(Math.random() * late.length)]);
  }
  while (chosenLevels.length < 3) {
    const remaining = pool.filter((n) => !chosenLevels.includes(n));
    const source = remaining.length > 0 ? remaining : pool;
    chosenLevels.push(source[Math.floor(Math.random() * source.length)]);
  }

  const kinds = [...MINI_BOSS_KINDS];
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }

  const result: Record<number, MiniBossKind> = {};
  for (let i = 0; i < 3; i++) {
    result[chosenLevels[i]] = kinds[i];
  }
  return result;
}

export function makeMiniBoss(
  kind: MiniBossKind,
  cx: number,
  groundY: number,
  minX: number,
  maxX: number,
  levelIndex = 0
): MiniBoss {
  const specs: Record<
    MiniBossKind,
    { name: string; subtitle: string; w: number; h: number; hp: number; vx: number; flyOffset: number }
  > = {
    abyss_warden: {
      name: 'CENTINELA DEL CAOS',
      subtitle: 'Guardián acorazado del vacío',
      w: 66,
      h: 78,
      hp: 108,
      vx: 1.72,
      flyOffset: 0,
    },
    prism_seraph: {
      name: 'SERAFÍN PRISMÁTICO',
      subtitle: 'Heraldo astral de los espejos',
      w: 64,
      h: 74,
      hp: 102,
      vx: 1.92,
      flyOffset: 88,
    },
    magma_titan: {
      name: 'TITÁN DE CENIZA',
      subtitle: 'Coloso forjado en furia volcánica',
      w: 74,
      h: 84,
      hp: 126,
      vx: 1.48,
      flyOffset: 0,
    },
  };
  const sp = specs[kind];
  const levelBonusHp = levelIndex >= 9 ? 24 : levelIndex >= 5 ? 14 : 0;
  const finalHp = sp.hp + levelBonusHp;
  const speedScale = 1 + Math.min(0.24, levelIndex * 0.018);
  const y = sp.flyOffset > 0 ? groundY - sp.flyOffset : groundY - sp.h;
  return {
    id: nextEnemyId++,
    kind,
    name: sp.name,
    subtitle: sp.subtitle,
    x: cx - sp.w * 0.5,
    y,
    w: sp.w,
    h: sp.h,
    minX,
    maxX: Math.max(minX + 60, maxX - sp.w),
    vx: sp.vx * speedScale,
    hp: finalHp,
    maxHp: finalHp,
    phase: 1,
    phaseTransformTimer: 0,
    timer: 0,
    cd: 52,
    stun: 0,
    dir: -1,
    facing: -1,
    hitFlash: 0,
    baseY: y,
    activated: false,
    attackState: 0,
    attackTimer: 0,
    lightningCd: 88,
    riftCd: 135,
    riftTimer: 0,
    summonedPhase4: false,
  };
}

export function makeEnemy(
  kind: EnemyKind,
  cx: number,
  groundY: number,
  minX: number,
  maxX: number,
  levelIndex = 0
): Enemy {
  const isFlying =
    kind === 'scroll' ||
    kind === 'judge' ||
    kind === 'storm' ||
    kind === 'glacier' ||
    kind === 'phantom' ||
    kind === 'siren';
  const isLarge =
    kind === 'totem' || kind === 'pressure' || kind === 'mirror' || kind === 'colossus';

  const w =
    kind === 'colossus'
      ? 48
      : kind === 'totem'
        ? 44
        : kind === 'pressure'
          ? 42
          : kind === 'storm' || kind === 'siren'
            ? 46
            : 38;
  const h =
    kind === 'colossus'
      ? 54
      : kind === 'totem'
        ? 48
        : kind === 'pressure'
          ? 46
          : kind === 'mirror' || kind === 'clock_bot'
            ? 44
            : 38;

  const y =
    kind === 'storm'
      ? groundY - 122
      : kind === 'judge' || kind === 'phantom'
        ? groundY - 96
        : isFlying
          ? groundY - 78
          : groundY - h;

  const hpMap: Record<EnemyKind, number> = {
    phone: 4,
    scroll: 4,
    mirror: 5,
    judge: 5,
    rage: 6,
    totem: 7,
    storm: 6,
    pressure: 7,
    glacier: 5,
    clock_bot: 6,
    phantom: 6,
    siren: 6,
    leech: 6,
    colossus: 10,
  };

  const speedMap: Record<EnemyKind, number> = {
    phone: 1.34,
    scroll: 1.28,
    mirror: 1.82,
    judge: 1.15,
    rage: 1.62,
    totem: 0.85,
    storm: 1.48,
    pressure: 1.22,
    glacier: 1.26,
    clock_bot: 1.92,
    phantom: 1.36,
    siren: 1.68,
    leech: 1.68,
    colossus: 1.02,
  };

  const hpTierBonus =
    levelIndex >= 11 ? 5 : levelIndex >= 7 ? 4 : levelIndex >= 3 ? 3 : levelIndex >= 1 ? 1 : 0;
  const maxHp = hpMap[kind] + hpTierBonus;
  const speedScale = 1 + Math.min(0.56, levelIndex * 0.042);
  const enragedChance = Math.min(0.72, Math.max(0, (levelIndex - 1) * 0.06));

  return {
    id: nextEnemyId++,
    kind,
    x: cx - w / 2,
    y,
    w,
    h,
    minX,
    maxX: Math.max(minX + 12, maxX),
    vx: speedMap[kind] * speedScale,
    hp: maxHp,
    maxHp,
    state: 0,
    timer: 0,
    cd: isLarge ? 26 : 30 + Math.floor(Math.random() * 18),
    stun: 0,
    enraged: levelIndex >= 2 && Math.random() < enragedChance,
    dir: 1,
    hitFlash: 0,
    baseY: y,
    facing: 1,
  };
}

function makePlatform(
  x: number,
  y: number,
  w: number,
  h: number,
  extra?: Partial<Platform>
): Platform {
  return {
    x,
    y,
    w,
    h,
    baseX: x,
    baseY: y,
    dx: 0,
    dy: 0,
    crumbleState: 'solid',
    crumbleTimer: 0,
    ...extra,
  };
}

export interface GeneratedLevel {
  platforms: Platform[];
  enemies: Enemy[];
  miniBoss: MiniBoss | null;
  hazards: Hazard[];
  collectibles: Collectible[];
  checkpoint: Checkpoint | null;
  flagX: number;
  actualLength: number;
}

export function getBiomeAt(level: LevelConfig, worldX: number, actualLength: number): BiomeConfig {
  const len = Math.max(1, actualLength);
  const idx = Math.min(
    level.biomes.length - 1,
    Math.max(0, Math.floor((worldX / len) * level.biomes.length))
  );
  return level.biomes[idx];
}

function pickStageEnemy(
  levelIndex: number,
  primary: EnemyKind,
  inSecondHalf: boolean,
  roll: number
): EnemyKind {
  switch (levelIndex) {
    case 0:
      return inSecondHalf && roll < 0.45 ? 'scroll' : 'phone';
    case 1:
      return roll < (inSecondHalf ? 0.45 : 0.3) ? 'judge' : 'mirror';
    case 2:
      return roll < (inSecondHalf ? 0.45 : 0.3) ? 'totem' : 'rage';
    case 3:
      return roll < (inSecondHalf ? 0.48 : 0.32) ? 'storm' : 'pressure';
    case 4:
      return roll < 0.55 ? 'scroll' : roll < 0.82 ? 'phone' : 'storm';
    case 5:
      return roll < 0.56 ? 'glacier' : roll < 0.82 ? 'mirror' : 'judge';
    case 6:
      return roll < 0.56 ? 'clock_bot' : roll < 0.82 ? 'phone' : 'scroll';
    case 7:
      return roll < 0.52 ? 'totem' : roll < 0.82 ? 'rage' : 'pressure';
    case 8:
      return roll < 0.52 ? 'judge' : roll < 0.8 ? 'leech' : 'mirror';
    case 9:
      return roll < 0.54 ? 'phantom' : roll < 0.82 ? 'pressure' : 'clock_bot';
    case 10:
      return roll < 0.54 ? 'siren' : roll < 0.82 ? 'rage' : 'totem';
    case 11:
      return roll < 0.54 ? 'storm' : roll < 0.82 ? 'phantom' : 'scroll';
    case 12:
      return roll < 0.54 ? 'leech' : roll < 0.82 ? 'siren' : 'pressure';
    case 13:
      return inSecondHalf
        ? roll < 0.46
          ? 'colossus'
          : roll < 0.74
            ? 'siren'
            : 'storm'
        : roll < 0.48
          ? 'colossus'
          : roll < 0.78
            ? 'glacier'
            : 'clock_bot';
    default:
      return primary;
  }
}

export function generateLevel(
  levelIndex: number,
  miniBossKind: MiniBossKind | null = null
): GeneratedLevel {
  const level = LEVELS[levelIndex] ?? LEVELS[0];
  const rand = createSeededRandom(17 + levelIndex * 43);

  const platforms: Platform[] = [];
  const enemies: Enemy[] = [];
  const hazards: Hazard[] = [];
  const collectibles: Collectible[] = [];
  let miniBoss: MiniBoss | null = null;
  let checkpoint: Checkpoint | null = null;
  let flagX = 900;
  let actualLength = level.length;

  if (level.isBoss) {
    platforms.push(
      makePlatform(0, 390, 1000, 60),
      makePlatform(95, 298, 145, 14),
      makePlatform(425, 240, 150, 14, { moveX: 52, moveSpeed: 0.03, movePhase: 0 }),
      makePlatform(760, 298, 145, 14)
    );
    collectibles.push(
      { x: 158, y: 264, collected: false, kind: 'calm', bobOffset: 0 },
      { x: 492, y: 204, collected: false, kind: 'shield_boost', bobOffset: 1.8 },
      { x: 822, y: 264, collected: false, kind: 'calm', bobOffset: 3.1 }
    );
    actualLength = 1000;
    return { platforms, enemies, miniBoss, hazards, collectibles, checkpoint, flagX, actualLength };
  }

  const tier = Math.min(levelIndex, 8);
  const miniBossBiomeHalf = Math.random() < 0.5 ? 0 : 1;
  let x = 0;
  let lastGround = makePlatform(0, 390, 360, 60);
  let segIndex = 0;
  let checkpointPlaced = false;

  while (x < level.length) {
    const isStart = segIndex === 0;
    const progress = x / level.length;
    const inSecondHalf = progress > 0.46;
    const wantsMiniBossHere =
      Boolean(miniBossKind) &&
      !miniBoss &&
      !isStart &&
      (miniBossBiomeHalf === 0
        ? progress >= 0.24 && progress <= 0.43
        : progress >= 0.62 && progress <= 0.85);

    const minSeg = levelIndex >= 5 ? 210 : levelIndex >= 2 ? 230 : 275;
    const segW = wantsMiniBossHere
      ? 470
      : isStart
        ? 340
        : minSeg + ((rand() * 205) | 0);
    const seg = makePlatform(x, 390, segW, 60);
    platforms.push(seg);
    lastGround = seg;

    // Checkpoint near midpoint
    if (!checkpointPlaced && inSecondHalf && segW >= 240 && !wantsMiniBossHere) {
      checkpointPlaced = true;
      checkpoint = {
        x: x + 65,
        y: 390,
        activated: false,
      };
    }

    if (wantsMiniBossHere && miniBossKind) {
      miniBoss = makeMiniBoss(miniBossKind, x + segW * 0.62, 390, x + 28, x + segW - 24, levelIndex);
      // Arena helper platforms for dodging Mini-Boss 4-phase attacks
      platforms.push(
        makePlatform(x + 70, 294, 108, 14),
        makePlatform(x + segW - 185, 294, 108, 14)
      );
      collectibles.push({
        x: x + segW * 0.5 - 9,
        y: 256,
        collected: false,
        kind: 'shield_boost',
        bobOffset: rand() * 6,
      });
      x += segW + 96;
      segIndex++;
      continue;
    }

    const nearCheckpoint = checkpoint && Math.abs(x + segW / 2 - checkpoint.x) < 120;

    // Floor hazards (thorns / embers / voltage) — denser challenge
    if (
      !isStart &&
      !nearCheckpoint &&
      levelIndex >= 1 &&
      segW >= 245 &&
      rand() < Math.min(0.88, 0.48 + tier * 0.06)
    ) {
      const hx = x + segW * 0.35;
      hazards.push({ x: hx, y: 378, w: levelIndex >= 5 ? 50 : 42, h: 12 });
    }

    // Ground / Flying enemies — denser and higher level scaling
    if (!isStart && !nearCheckpoint) {
      const enemyKind = pickStageEnemy(levelIndex, level.enemyType, inSecondHalf, rand());
      enemies.push(makeEnemy(enemyKind, x + segW * 0.62, 390, x + 22, x + segW - 58, levelIndex));

      if (levelIndex >= 1 && (inSecondHalf || levelIndex >= 2) && segW > 275 && rand() < 0.8) {
        const secondKind = pickStageEnemy(levelIndex, level.enemyType, true, rand());
        enemies.push(makeEnemy(secondKind, x + segW * 0.24, 390, x + 18, x + segW * 0.5, levelIndex));
      }
    }

    // Upper platforms (static, moving, or crumbling in later levels)
    if (rand() < 0.86) {
      const platW = levelIndex >= 3 ? 92 + ((rand() * 24) | 0) : 108 + ((rand() * 28) | 0);
      const platX = x + segW * 0.26;
      const platY = rand() < 0.45 ? 292 : 265;

      const useCrumble = !isStart && levelIndex >= 1 && rand() < Math.min(0.52, 0.26 + tier * 0.035);
      const useMoving = !isStart && !useCrumble && levelIndex >= 1 && rand() < 0.4;

      platforms.push(
        makePlatform(platX, platY, platW, 14, {
          crumble: useCrumble,
          moveY: useMoving && levelIndex >= 2 && rand() < 0.55 ? 28 : 0,
          moveX: useMoving && (levelIndex < 2 || rand() < 0.5) ? 34 : 0,
          moveSpeed: 0.034 + tier * 0.0025,
          movePhase: rand() * Math.PI * 2,
        })
      );

      if (!isStart && !useCrumble && !useMoving && rand() < 0.62) {
        const upperEnemy = pickStageEnemy(levelIndex, level.enemyType, inSecondHalf, rand());
        const isFlyKind =
          upperEnemy === 'storm' ||
          upperEnemy === 'judge' ||
          upperEnemy === 'scroll' ||
          upperEnemy === 'glacier' ||
          upperEnemy === 'phantom' ||
          upperEnemy === 'siren';
        const safeUpper = isFlyKind ? level.enemyType : upperEnemy;
        const finalUpper =
          safeUpper === 'storm' ||
          safeUpper === 'judge' ||
          safeUpper === 'scroll' ||
          safeUpper === 'glacier' ||
          safeUpper === 'phantom' ||
          safeUpper === 'siren'
            ? 'clock_bot'
            : safeUpper;
        enemies.push(
          makeEnemy(finalUpper, platX + platW / 2, platY, platX + 6, platX + platW - 44, levelIndex)
        );
        collectibles.push({
          x: platX + platW * 0.25 - 9,
          y: platY - 48,
          collected: false,
          kind: 'essence',
          bobOffset: rand() * 6,
        });
      } else {
        const rollCol = rand();
        collectibles.push({
          x: platX + platW / 2 - 9,
          y: platY - 32,
          collected: false,
          kind: rollCol < 0.38 ? 'calm' : rollCol < 0.68 ? 'shield_boost' : 'essence',
          bobOffset: rand() * 6,
        });
      }
    }

    // Gap between ground segments — safely capped so every jump is fair across all 15 levels
    const baseGap = isStart ? 82 : 90 + Math.min(levelIndex, 6) * 8;
    const rawGap = baseGap + ((rand() * 44) | 0);

    if (!isStart && levelIndex >= 1 && rawGap > 116 && rand() < 0.72) {
      const bridgeGap = Math.min(186, rawGap + 24);
      const bridgeW = 66;
      const bridgeX = x + segW + (bridgeGap - bridgeW) * 0.5;
      platforms.push(
        makePlatform(bridgeX, 342, bridgeW, 14, {
          crumble: levelIndex >= 1 && rand() < 0.58,
          moveX: levelIndex === 1 || rand() < 0.45 ? 20 : 0,
          moveSpeed: 0.038,
          movePhase: rand() * Math.PI,
        })
      );
      if (rand() < 0.55) {
        collectibles.push({
          x: bridgeX + bridgeW / 2 - 9,
          y: 306,
          collected: false,
          kind: 'essence',
          bobOffset: rand() * 6,
        });
      }
      x += segW + bridgeGap;
    } else {
      x += segW + Math.min(rawGap, 136);
    }

    segIndex++;
  }

  // Fallback if level ended before spawning requested miniBoss
  if (miniBossKind && !miniBoss) {
    const arenaX = lastGround.x + lastGround.w + 90;
    const arenaW = 470;
    const arenaPlat = makePlatform(arenaX, 390, arenaW, 60);
    platforms.push(
      arenaPlat,
      makePlatform(arenaX + 70, 294, 108, 14),
      makePlatform(arenaX + arenaW - 185, 294, 108, 14)
    );
    miniBoss = makeMiniBoss(miniBossKind, arenaX + arenaW * 0.6, 390, arenaX + 28, arenaX + arenaW - 24, levelIndex);
    lastGround = makePlatform(arenaX + arenaW + 90, 390, 280, 60);
    platforms.push(lastGround);
  }

  if (lastGround.w < 250) {
    lastGround.w = 260;
  }
  flagX = lastGround.x + lastGround.w - 110;
  actualLength = lastGround.x + lastGround.w;

  return { platforms, enemies, miniBoss, hazards, collectibles, checkpoint, flagX, actualLength };
}
