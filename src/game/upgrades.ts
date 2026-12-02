import { UpgradeKey, UpgradeLevels } from './types';

export const DEFAULT_UPGRADES: UpgradeLevels = {
  sword: 0,
  solar_blade: 0,
  frost_edge: 0,
  quiver: 0,
  multibow: 0,
  phoenix_bow: 0,
  vitality: 0,
  discipline: 0,
  humor: 0,
  meteor_slam: 0,
  swift_step: 0,
  sky_wings: 0,
  iron_resolve: 0,
  ally: 0,
  ally_heal: 0,
  ally_nova: 0,
  ally_chrono: 0,
  ally_orb: 0,
  ally_blessing: 0,
  essence_magnet: 0,
  vampiric_light: 0,
  combo_frenzy: 0,
  thorns_aura: 0,
  treasure_luck: 0,
};

export type UpgradeCategory = 'weapon' | 'hero' | 'fairy' | 'relic';

export interface UpgradeDefinition {
  key: UpgradeKey;
  category: UpgradeCategory;
  name: string;
  description: string;
  maxLevel: number;
  costs: readonly number[];
  accentColor: string;
  effectLabel: (level: number) => string;
}

export const UPGRADE_CATALOG: readonly UpgradeDefinition[] = [
  // Armas (6)
  {
    key: 'sword',
    category: 'weapon',
    name: 'Filo de la Espada',
    description: 'Aumenta el daño cuerpo a cuerpo y el alcance del corte.',
    maxLevel: 3,
    costs: [45, 90, 150],
    accentColor: '#22d3ee',
    effectLabel: (lv) => `+${lv} daño · +${lv * 6} px alcance`,
  },
  {
    key: 'solar_blade',
    category: 'weapon',
    name: 'Espada Solar',
    description: 'Imbuye tu hoja en luz solar: rayos más fuertes y cortes que destruyen proyectiles.',
    maxLevel: 3,
    costs: [60, 115, 180],
    accentColor: '#f97316',
    effectLabel: (lv) =>
      lv === 0
        ? 'Hoja básica'
        : `+${lv} daño rayo · +${lv * 8} px remate · +${lv} ✨ al cortar`,
  },
  {
    key: 'frost_edge',
    category: 'weapon',
    name: 'Filo Glacial',
    description: 'Cada corte congela temporalmente a los enemigos y añade daño gélido al tercer golpe.',
    maxLevel: 3,
    costs: [55, 110, 175],
    accentColor: '#7dd3fc',
    effectLabel: (lv) =>
      lv === 0
        ? 'Sin congelación'
        : `${[0, 35, 65, 100][lv]}f aturdimiento · +${lv} daño remate`,
  },
  {
    key: 'quiver',
    category: 'weapon',
    name: 'Carcaj de Luz',
    description: 'Más flechas disponibles y recarga automática más veloz.',
    maxLevel: 3,
    costs: [40, 85, 140],
    accentColor: '#fbbf24',
    effectLabel: (lv) => `${4 + lv} flechas · ${[48, 38, 28, 20][lv]}f recarga`,
  },
  {
    key: 'multibow',
    category: 'weapon',
    name: 'Arco de Ráfaga',
    description: 'Dispara abanicos de múltiples flechas de luz que atraviesan enemigos en nivel 3.',
    maxLevel: 3,
    costs: [65, 120, 190],
    accentColor: '#f59e0b',
    effectLabel: (lv) =>
      lv === 0
        ? '1 flecha veloz'
        : lv === 1
          ? '2 flechas en ráfaga'
          : lv === 2
            ? '3 flechas en abanico'
            : '4 flechas perforantes',
  },
  {
    key: 'phoenix_bow',
    category: 'weapon',
    name: 'Arco Fénix',
    description: 'Flechas incendiarias más veloces que infligen daño extra y explotan al impactar.',
    maxLevel: 3,
    costs: [70, 130, 200],
    accentColor: '#fb7185',
    effectLabel: (lv) =>
      lv === 0
        ? 'Flecha estándar (3 daño)'
        : `${3 + lv} daño · +${lv * 12}% vel. · explosión ígnea`,
  },

  // Habilidades del Héroe (7)
  {
    key: 'vitality',
    category: 'hero',
    name: 'Corazón de Calma',
    description: 'Añade corazones máximos permanentes al iniciar cada batalla.',
    maxLevel: 3,
    costs: [50, 100, 165],
    accentColor: '#fb7185',
    effectLabel: (lv) => `${6 + lv} corazones máx.`,
  },
  {
    key: 'discipline',
    category: 'hero',
    name: 'Escudo de Disciplina',
    description: 'Reduce el tiempo sin recibir daño para activar el escudo.',
    maxLevel: 3,
    costs: [45, 95, 150],
    accentColor: '#38bdf8',
    effectLabel: (lv) => `${[14, 11, 8.3, 6.3][lv]}s para activar`,
  },
  {
    key: 'humor',
    category: 'hero',
    name: 'Onda de Humor',
    description: 'Recarga más rápido la risa aturdidora, inflige daño de luz y carga tu escudo.',
    maxLevel: 3,
    costs: [40, 80, 135],
    accentColor: '#fde047',
    effectLabel: (lv) =>
      `${Math.round(([290, 230, 175, 130][lv] / 60) * 10) / 10}s · ${lv + 1} daño · ${280 + lv * 38} px`,
  },
  {
    key: 'meteor_slam',
    category: 'hero',
    name: 'Golpe Meteoro (E)',
    description: 'Impacto sísmico que destruye proyectiles enemigos y libera ondas dobles perforantes.',
    maxLevel: 3,
    costs: [55, 110, 175],
    accentColor: '#c084fc',
    effectLabel: (lv) =>
      `${4 + lv * 2} daño área · ${Math.round(([210, 170, 135, 100][lv] / 60) * 10) / 10}s recarga`,
  },
  {
    key: 'swift_step',
    category: 'hero',
    name: 'Paso Relámpago',
    description: 'Aumenta tu velocidad, reduce la espera del esquive y electrocuta enemigos y jefes.',
    maxLevel: 3,
    costs: [50, 100, 160],
    accentColor: '#67e8f9',
    effectLabel: (lv) =>
      lv === 0
        ? '+6% velocidad base'
        : `+${6 + lv * 8}% vel. · ${[30, 24, 18, 13][lv]}f esquive · ${lv + 2} daño rayo`,
  },
  {
    key: 'sky_wings',
    category: 'hero',
    name: 'Alas del Viento',
    description: 'Concede saltos aéreos adicionales y mayor impulso vertical para dominar el cielo.',
    maxLevel: 3,
    costs: [60, 125, 195],
    accentColor: '#a5f3fc',
    effectLabel: (lv) =>
      lv === 0
        ? '1 salto aéreo'
        : `${1 + Math.min(2, lv)} saltos aéreos${lv === 3 ? ' · +10% impulso' : ''}`,
  },
  {
    key: 'iron_resolve',
    category: 'hero',
    name: 'Voluntad de Acero',
    description: 'Mayor invulnerabilidad tras ser golpeado y libera un pulso protector que daña alrededor.',
    maxLevel: 3,
    costs: [55, 115, 180],
    accentColor: '#94a3b8',
    effectLabel: (lv) =>
      lv === 0
        ? '90f invulnerabilidad'
        : `${90 + lv * 18}f invuln. · pulso ${lv + 1} daño`,
  },

  // Habilidades del Hada ("Ada") (6)
  {
    key: 'ally',
    category: 'fairy',
    name: 'Rayo en Cadena (Hada)',
    description: 'Tu hada ataca más seguido y desde nivel 2 rebota su rayo a otros enemigos.',
    maxLevel: 3,
    costs: [55, 110, 175],
    accentColor: '#34d399',
    effectLabel: (lv) =>
      `Cada ${Math.round(([280, 220, 170, 125][lv] / 60) * 10) / 10}s · ${lv >= 2 ? '3 daño + cadena' : '2 daño'}`,
  },
  {
    key: 'ally_heal',
    category: 'fairy',
    name: 'Aura Curativa (Hada)',
    description: 'Tu hada canaliza luz de calma para curar 1 corazón y recargar tu escudo.',
    maxLevel: 3,
    costs: [70, 130, 200],
    accentColor: '#4ade80',
    effectLabel: (lv) =>
      lv === 0
        ? 'Sin curación automática'
        : `Cada ${[0, 16, 12, 8.5][lv]}s · +1 ♥${lv >= 2 ? ' + disciplina' : ''}`,
  },
  {
    key: 'ally_nova',
    category: 'fairy',
    name: 'Destello Protector (Hada)',
    description: 'Cuando hay peligro cerca, tu hada libera una nova que destruye proyectiles y aturde.',
    maxLevel: 3,
    costs: [65, 125, 190],
    accentColor: '#a7f3d0',
    effectLabel: (lv) =>
      lv === 0
        ? 'Inactiva'
        : `Cada ${[0, 11, 8, 5.5][lv]}s · ${130 + lv * 25} px radio`,
  },
  {
    key: 'ally_chrono',
    category: 'fairy',
    name: 'Pulso Temporal (Hada)',
    description: 'Ada acelera la recarga de Humor, Golpe Meteoro, Esquive y flechas.',
    maxLevel: 3,
    costs: [60, 115, 185],
    accentColor: '#2dd4bf',
    effectLabel: (lv) =>
      lv === 0
        ? 'Recarga normal'
        : `+${[0, 15, 28, 42][lv]}% velocidad de recarga`,
  },
  {
    key: 'ally_orb',
    category: 'fairy',
    name: 'Orbes Astrales (Hada)',
    description: 'Tu hada dispara flechas astrales perforantes hacia enemigos, minijefes y el Vacío.',
    maxLevel: 3,
    costs: [65, 130, 195],
    accentColor: '#5eead4',
    effectLabel: (lv) =>
      lv === 0
        ? 'Sin disparos astrales'
        : `${[0, 1, 2, 3][lv]} orbe(s) cada ${[0, 4.5, 3.3, 2.3][lv]}s`,
  },
  {
    key: 'ally_blessing',
    category: 'fairy',
    name: 'Bendición Luminosa (Hada)',
    description: 'Mientras Ada esté contigo, carga tu Escudo de Disciplina y potencia tu espada.',
    maxLevel: 3,
    costs: [75, 140, 210],
    accentColor: '#6ee7b7',
    effectLabel: (lv) =>
      lv === 0
        ? 'Sin aura pasiva'
        : `+${[0, 1, 1, 2][lv]} daño espada · carga escudo`,
  },

  // Reliquias y Talismanes (5)
  {
    key: 'essence_magnet',
    category: 'relic',
    name: 'Imán de Esencia',
    description: 'Atrae gemas y corazones desde lejos y multiplica toda la Esencia obtenida.',
    maxLevel: 3,
    costs: [50, 100, 165],
    accentColor: '#facc15',
    effectLabel: (lv) =>
      lv === 0
        ? 'Recolección estándar'
        : `Imán ${90 + lv * 55} px · +${[0, 20, 40, 65][lv]}% ✨`,
  },
  {
    key: 'vampiric_light',
    category: 'relic',
    name: 'Sifón de Calma',
    description: 'Derrotar enemigos llena tu luz interior y restaura 1 corazón periódicamente.',
    maxLevel: 3,
    costs: [70, 135, 205],
    accentColor: '#f43f5e',
    effectLabel: (lv) =>
      lv === 0
        ? 'Sin robo vital'
        : `+1 ♥ cada ${[0, 6, 4, 3][lv]} bajas`,
  },
  {
    key: 'combo_frenzy',
    category: 'relic',
    name: 'Furia de Combo',
    description: 'Mantener combos altos (x4 o más) potencia el daño de espada y arco.',
    maxLevel: 3,
    costs: [65, 125, 195],
    accentColor: '#fb923c',
    effectLabel: (lv) =>
      lv === 0
        ? 'Sin bono por combo'
        : `+${lv} daño con combo x4+`,
  },
  {
    key: 'thorns_aura',
    category: 'relic',
    name: 'Armadura de Espinas',
    description: 'Aumenta el daño al rebotar sobre enemigos y daña al romperse tu Escudo.',
    maxLevel: 3,
    costs: [55, 110, 170],
    accentColor: '#e879f9',
    effectLabel: (lv) =>
      lv === 0
        ? 'Rebote estándar (2 daño)'
        : `Rebote ${2 + lv} daño · contraataque ${lv * 2}`,
  },
  {
    key: 'treasure_luck',
    category: 'relic',
    name: 'Brújula del Alma',
    description: 'Los Puntos de Calma curan más y los minijefes y élites dejan premios mayores.',
    maxLevel: 3,
    costs: [60, 120, 185],
    accentColor: '#a78bfa',
    effectLabel: (lv) =>
      lv === 0
        ? 'Botín estándar'
        : `Calma +${1 + lv} ♥${lv === 3 ? ' + Escudo' : ''} · botín extra`,
  },
];

export interface ComputedPlayerStats {
  maxHp: number;
  maxArrows: number;
  arrowRechargeFrames: number;
  swordBonusDamage: number;
  swordReachBonus: number;
  solarBladeLv: number;
  frostEdgeLv: number;
  frostStunFrames: number;
  multibowLv: number;
  phoenixBowLv: number;
  shieldSafeFramesRequired: number;
  humorMaxCd: number;
  humorRadius: number;
  humorDamage: number;
  slamDamage: number;
  slamMaxCd: number;
  slamRadius: number;
  moveSpeedMultiplier: number;
  dashCd: number;
  dashShockDamage: number;
  maxAirJumps: number;
  jumpBoostMultiplier: number;
  hurtInvFrames: number;
  ironResolvePulseDamage: number;
  allyZapCd: number;
  allyDamage: number;
  allyChainCount: number;
  allyHealCd: number;
  allyNovaCd: number;
  allyNovaRadius: number;
  allyOrbCd: number;
  allyOrbCount: number;
  allyBlessingSwordBonus: number;
  allyBlessingShieldFrames: number;
  magnetRadius: number;
  essenceMultiplier: number;
  vampiricKillsNeeded: number;
  comboFrenzyLv: number;
  stompDamage: number;
  shieldThornsDamage: number;
  treasureLuckLv: number;
}

export function computeUpgradeStats(upgrades: UpgradeLevels): ComputedPlayerStats {
  const clampLv = (k: UpgradeKey) => Math.max(0, Math.min(3, upgrades[k] ?? 0));
  const swordLv = clampLv('sword');
  const solarLv = clampLv('solar_blade');
  const frostLv = clampLv('frost_edge');
  const quiverLv = clampLv('quiver');
  const multibowLv = clampLv('multibow');
  const phoenixLv = clampLv('phoenix_bow');
  const vitLv = clampLv('vitality');
  const discLv = clampLv('discipline');
  const humorLv = clampLv('humor');
  const slamLv = clampLv('meteor_slam');
  const swiftLv = clampLv('swift_step');
  const skyLv = clampLv('sky_wings');
  const ironLv = clampLv('iron_resolve');
  const allyLv = clampLv('ally');
  const allyHealLv = clampLv('ally_heal');
  const allyNovaLv = clampLv('ally_nova');
  const allyChronoLv = clampLv('ally_chrono');
  const allyOrbLv = clampLv('ally_orb');
  const allyBlessingLv = clampLv('ally_blessing');
  const magnetLv = clampLv('essence_magnet');
  const vampLv = clampLv('vampiric_light');
  const comboLv = clampLv('combo_frenzy');
  const thornsLv = clampLv('thorns_aura');
  const luckLv = clampLv('treasure_luck');

  const hasteMult = [1, 0.85, 0.72, 0.58][allyChronoLv];

  return {
    maxHp: 6 + vitLv,
    maxArrows: 4 + quiverLv,
    arrowRechargeFrames: Math.max(12, Math.round([48, 38, 28, 20][quiverLv] * hasteMult)),
    swordBonusDamage: swordLv + (solarLv >= 1 ? 1 : 0) + (solarLv >= 3 ? 1 : 0),
    swordReachBonus: swordLv * 7 + solarLv * 5,
    solarBladeLv: solarLv,
    frostEdgeLv: frostLv,
    frostStunFrames: [0, 35, 65, 100][frostLv],
    multibowLv,
    phoenixBowLv: phoenixLv,
    shieldSafeFramesRequired: [840, 660, 500, 380][discLv],
    humorMaxCd: Math.max(70, Math.round([290, 230, 175, 130][humorLv] * hasteMult)),
    humorRadius: 280 + humorLv * 38,
    humorDamage: 1 + humorLv,
    slamDamage: 4 + slamLv * 2,
    slamMaxCd: Math.max(55, Math.round([210, 170, 135, 100][slamLv] * hasteMult)),
    slamRadius: 130 + slamLv * 26,
    moveSpeedMultiplier: 1.06 + swiftLv * 0.08,
    dashCd: Math.max(9, Math.round([30, 24, 18, 13][swiftLv] * hasteMult)),
    dashShockDamage: swiftLv > 0 ? swiftLv + 2 : 0,
    maxAirJumps: 1 + Math.min(2, skyLv),
    jumpBoostMultiplier: skyLv >= 3 ? 1.1 : skyLv >= 1 ? 1.03 : 1.0,
    hurtInvFrames: 90 + ironLv * 18,
    ironResolvePulseDamage: ironLv > 0 ? ironLv + 1 : 0,
    allyZapCd: [280, 220, 170, 125][allyLv],
    allyDamage: allyLv >= 2 ? 3 : 2,
    allyChainCount: allyLv >= 2 ? (allyLv >= 3 ? 2 : 1) : 0,
    allyHealCd: [0, 960, 720, 510][allyHealLv],
    allyNovaCd: [0, 660, 480, 330][allyNovaLv],
    allyNovaRadius: allyNovaLv > 0 ? 130 + allyNovaLv * 25 : 0,
    allyOrbCd: [0, 270, 200, 140][allyOrbLv],
    allyOrbCount: allyOrbLv,
    allyBlessingSwordBonus: [0, 1, 1, 2][allyBlessingLv],
    allyBlessingShieldFrames: [0, 40, 85, 140][allyBlessingLv],
    magnetRadius: magnetLv > 0 ? 90 + magnetLv * 55 : 0,
    essenceMultiplier: [1, 1.2, 1.4, 1.65][magnetLv],
    vampiricKillsNeeded: [0, 6, 4, 3][vampLv],
    comboFrenzyLv: comboLv,
    stompDamage: 2 + thornsLv,
    shieldThornsDamage: thornsLv * 2,
    treasureLuckLv: luckLv,
  };
}

export function getUpgradeCost(def: UpgradeDefinition, currentLevel: number): number | null {
  if (currentLevel >= def.maxLevel) return null;
  return def.costs[currentLevel] ?? null;
}
