// World constants, distinct fishing spots, sunset time phases, tier difficulty metadata, and gear catalog.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const WATERLINE_Y = 344;
export const LAKEBED_Y = 678;

// Day runs from 15:00 to 19:00 (240 in-game minutes).
// At 1.75 real seconds per in-game minute, one full unhurried day lasts 420 real seconds (7 minutes).
export const DAY_START_MINUTES = 15 * 60; // 15:00
export const DAY_END_MINUTES = 19 * 60;   // 19:00
export const REAL_SECONDS_PER_GAME_MINUTE = 1.75;
export const DAY_DURATION_SECONDS = (DAY_END_MINUTES - DAY_START_MINUTES) * REAL_SECONDS_PER_GAME_MINUTE;

export const SPOT_SWITCH_COOLDOWN_SEC = 8.0;
export const SPOT_TRAVEL_MINUTES = 12;

export const TIME_PHASES = [
  {
    id: 'afternoon', label: 'Bright Afternoon', startMin: 15 * 60, endMin: 16 * 60 + 40,
    rareBonus: 0.9, epicBonus: 0.7, legendBonus: 0.35,
    skyTop: '#285894', skyMid: '#77a4cb', skyHorizon: '#fad994', waterSurface: '#49799c', waterDeep: '#102b42',
  },
  {
    id: 'golden', label: 'Golden Dusk', startMin: 16 * 60 + 40, endMin: 18 * 60 + 5,
    rareBonus: 1.35, epicBonus: 1.45, legendBonus: 1.3,
    skyTop: '#281c54', skyMid: '#c44d58', skyHorizon: '#ffab4a', waterSurface: '#524468', waterDeep: '#0e1d34',
  },
  {
    id: 'purple', label: 'Purple Twilight', startMin: 18 * 60 + 5, endMin: 19 * 60 + 1,
    rareBonus: 1.5, epicBonus: 1.7, legendBonus: 1.95,
    skyTop: '#100b28', skyMid: '#522152', skyHorizon: '#c85b4c', waterSurface: '#232042', waterDeep: '#060f1e',
  },
];

const ATMOSPHERE_STOPS = [
  { min: 900, skyTop: [36, 88, 152], skyMid: [112, 164, 206], skyHorizon: [250, 218, 152], waterSurface: [72, 124, 160], waterMid: [28, 78, 104], waterDeep: [16, 44, 68], sunGlow: [255, 244, 202] },
  { min: 985, skyTop: [46, 68, 124], skyMid: [186, 114, 102], skyHorizon: [252, 192, 108], waterSurface: [84, 106, 134], waterMid: [28, 72, 94], waterDeep: [15, 38, 60], sunGlow: [255, 214, 132] },
  { min: 1055, skyTop: [38, 26, 80], skyMid: [194, 72, 86], skyHorizon: [255, 164, 72], waterSurface: [78, 62, 98], waterMid: [26, 58, 82], waterDeep: [13, 28, 50], sunGlow: [255, 162, 84] },
  { min: 1095, skyTop: [22, 15, 52], skyMid: [108, 42, 88], skyHorizon: [216, 98, 76], waterSurface: [44, 38, 74], waterMid: [18, 42, 66], waterDeep: [9, 20, 38], sunGlow: [242, 112, 78] },
  { min: 1140, skyTop: [13, 9, 34], skyMid: [62, 26, 68], skyHorizon: [156, 68, 74], waterSurface: [28, 26, 56], waterMid: [13, 30, 52], waterDeep: [6, 14, 28], sunGlow: [190, 86, 84] },
];

function lerpRgb(a, b, t) {
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)}, ${Math.round(a[1] + (b[1] - a[1]) * t)}, ${Math.round(a[2] + (b[2] - a[2]) * t)})`;
}

export function sampleAtmosphere(minutes) {
  const m = Math.max(DAY_START_MINUTES, Math.min(DAY_END_MINUTES, minutes));
  let s0 = ATMOSPHERE_STOPS[0];
  let s1 = ATMOSPHERE_STOPS[ATMOSPHERE_STOPS.length - 1];
  for (let i = 0; i < ATMOSPHERE_STOPS.length - 1; i++) {
    if (m >= ATMOSPHERE_STOPS[i].min && m <= ATMOSPHERE_STOPS[i + 1].min) {
      s0 = ATMOSPHERE_STOPS[i];
      s1 = ATMOSPHERE_STOPS[i + 1];
      break;
    }
  }
  const t = Math.max(0, Math.min(1, (m - s0.min) / Math.max(1, s1.min - s0.min)));
  const r = Math.round(s0.sunGlow[0] + (s1.sunGlow[0] - s0.sunGlow[0]) * t);
  const g = Math.round(s0.sunGlow[1] + (s1.sunGlow[1] - s0.sunGlow[1]) * t);
  const b = Math.round(s0.sunGlow[2] + (s1.sunGlow[2] - s0.sunGlow[2]) * t);
  return {
    skyTop: lerpRgb(s0.skyTop, s1.skyTop, t),
    skyMid: lerpRgb(s0.skyMid, s1.skyMid, t),
    skyHorizon: lerpRgb(s0.skyHorizon, s1.skyHorizon, t),
    waterSurface: lerpRgb(s0.waterSurface, s1.waterSurface, t),
    waterMid: lerpRgb(s0.waterMid, s1.waterMid, t),
    waterDeep: lerpRgb(s0.waterDeep, s1.waterDeep, t),
    sunRgb: `${r}, ${g}, ${b}`,
  };
}

export const SPOTS = [
  {
    id: 'pier', name: 'Wooden Pier', subtitle: 'Sheltered timber cove by the warm pier lantern',
    requiredBoatLevel: 1, maxDepthMeters: 7, bedY: 626, anglerX: 214, anglerY: 316, minCastX: 330, maxCastX: 980,
    sinkMult: 1.0, biteWindowSec: 1.38, patrolSpeedMult: 0.92, sizeBonus: 1.0,
    tierWeights: { common: 1.35, uncommon: 1.15, rare: 0.9, epic: 0, legendary: 0 },
    waterTint: 'rgba(18, 56, 74, 0.56)', accent: '#f6b352',
  },
  {
    id: 'lily_bay', name: 'Lily Pad Bay', subtitle: 'Shallow lotus marsh with dragonflies & ambush predators',
    requiredBoatLevel: 2, maxDepthMeters: 10, bedY: 594, anglerX: 238, anglerY: 336, minCastX: 355, maxCastX: 1085,
    sinkMult: 0.84, biteWindowSec: 1.18, patrolSpeedMult: 1.12, sizeBonus: 1.05,
    tierWeights: { common: 0.52, uncommon: 1.45, rare: 1.4, epic: 1.35, legendary: 0 },
    waterTint: 'rgba(14, 68, 56, 0.64)', accent: '#63d297',
  },
  {
    id: 'trench', name: 'Glass Trench', subtitle: 'Deep crystal chasm & coral reef of lake legends',
    requiredBoatLevel: 3, maxDepthMeters: 18, bedY: 660, anglerX: 236, anglerY: 336, minCastX: 365, maxCastX: 1145,
    sinkMult: 1.24, biteWindowSec: 1.06, patrolSpeedMult: 1.06, sizeBonus: 1.12,
    tierWeights: { common: 0.28, uncommon: 0.45, rare: 1.45, epic: 1.9, legendary: 2.55 },
    waterTint: 'rgba(12, 30, 68, 0.72)', accent: '#7cd4ff',
  },
];

export const ROD_UPGRADES = [
  {
    level: 1, name: 'Old Bamboo Rod', desc: 'Supple starter rod suited for common & uncommon cove fish.',
    cost: 0, castRangeMult: 0.72, safeZoneWidth: 0.36, reelPower: 1.0, tensionDamping: 1.0, rodColor: '#a6763f',
  },
  {
    level: 2, name: 'Golden Rattan Rod', desc: '+22% cast reach, wider safe zone & steadier drag control.',
    cost: 150, castRangeMult: 0.88, safeZoneWidth: 0.45, reelPower: 1.25, tensionDamping: 0.84, rodColor: '#d99a4e',
  },
  {
    level: 3, name: 'Glass Carbon Rod', desc: 'Full lake reach, widest safe zone & heavy-duty line damping.',
    cost: 340, castRangeMult: 1.0, safeZoneWidth: 0.54, reelPower: 1.52, tensionDamping: 0.72, rodColor: '#56c2e6',
  },
];

export const BOAT_UPGRADES = [
  { level: 1, name: 'Pier & Wooden Bucket', desc: 'Fish from the Wooden Pier. Holds 10 fish.', cost: 0, basketCap: 10, sellBonus: 1.0, unlocksSpot: 'Wooden Pier' },
  { level: 2, name: 'Wooden Skiff', desc: 'Unlocks Lily Pad Bay, 14-fish capacity, +10% sell price.', cost: 190, basketCap: 14, sellBonus: 1.1, unlocksSpot: 'Lily Pad Bay' },
  { level: 3, name: 'Glass Lantern Boat', desc: 'Unlocks Glass Trench, 18-fish capacity, +20% sell price.', cost: 420, basketCap: 18, sellBonus: 1.2, unlocksSpot: 'Glass Trench' },
];

export const BAITS = [
  {
    id: 'worm', key: '1', name: 'Earthworm', shortName: 'Worm',
    desc: 'Unlimited everyday bait that attracts common & shallow fish.',
    packCost: 0, packQty: 0, infinite: true, attractRadius: 155, sizeBonus: 1.0, sinkSpeed: 66, color: '#e57a72',
    rarityWeights: { common: 1.25, uncommon: 1.0, rare: 0.72, epic: 0.42, legendary: 0.18 },
  },
  {
    id: 'pellet', key: '2', name: 'Golden Pellet', shortName: 'Gold Pellet',
    desc: 'Honey-scented dough; lures Honeyfin, Whiskercat & Knifefish (+20% weight).',
    packCost: 45, packQty: 6, infinite: false, attractRadius: 215, sizeBonus: 1.2, sinkSpeed: 82, color: '#f5c249',
    rarityWeights: { common: 0.72, uncommon: 1.38, rare: 1.58, epic: 1.08, legendary: 0.58 },
  },
  {
    id: 'shrimp', key: '3', name: 'Glass Shrimp', shortName: 'Shrimp',
    desc: 'Glowing live bait prized by Catshark, Emberjaw & Dragonfish (+38% weight).',
    packCost: 85, packQty: 5, infinite: false, attractRadius: 265, sizeBonus: 1.38, sinkSpeed: 100, color: '#6ce8ff',
    rarityWeights: { common: 0.32, uncommon: 0.85, rare: 1.42, epic: 2.0, legendary: 2.45 },
  },
];

export const RARITY_META = {
  common: { tier: 1, label: 'Common', difficulty: 'EASY', stars: '★☆☆☆☆', color: '#a8c6d8', bg: 'rgba(168, 198, 216, 0.22)', safeZoneMult: 1.26, surgeFreq: 0.25, surgePower: 0.04, escapePull: 0.018, thrashRestTension: 0.28 },
  uncommon: { tier: 2, label: 'Uncommon', difficulty: 'MILD', stars: '★★☆☆☆', color: '#6ee09e', bg: 'rgba(110, 224, 158, 0.22)', safeZoneMult: 1.05, surgeFreq: 0.65, surgePower: 0.08, escapePull: 0.032, thrashRestTension: 0.31 },
  rare: { tier: 3, label: 'Rare', difficulty: 'HARD', stars: '★★★☆☆', color: '#5cb8ff', bg: 'rgba(92, 184, 255, 0.24)', safeZoneMult: 0.82, surgeFreq: 1.05, surgePower: 0.13, escapePull: 0.048, thrashRestTension: 0.35 },
  epic: { tier: 4, label: 'Epic', difficulty: 'FIERCE', stars: '★★★★☆', color: '#d48cff', bg: 'rgba(212, 140, 255, 0.25)', safeZoneMult: 0.65, surgeFreq: 1.45, surgePower: 0.17, escapePull: 0.068, thrashRestTension: 0.38 },
  legendary: { tier: 5, label: 'Legendary', difficulty: 'EXTREME', stars: '★★★★★', color: '#ffd24c', bg: 'rgba(255, 210, 76, 0.28)', safeZoneMult: 0.51, surgeFreq: 1.85, surgePower: 0.21, escapePull: 0.086, thrashRestTension: 0.42 },
};

export function getEffectiveSafeZoneWidth(rod, rarityKey) {
  const meta = RARITY_META[rarityKey] || RARITY_META.common;
  return Math.max(0.16, Math.min(0.58, rod.safeZoneWidth * meta.safeZoneMult));
}

export function getDailyTargetCoins(dayNumber) {
  return 180 + (dayNumber - 1) * 95;
}

export function getPhaseForMinutes(minutes) {
  for (const phase of TIME_PHASES) {
    if (minutes >= phase.startMin && minutes < phase.endMin) return phase;
  }
  return TIME_PHASES[TIME_PHASES.length - 1];
}

export function formatClock(minutes) {
  const clamped = Math.max(DAY_START_MINUTES, Math.min(DAY_END_MINUTES, Math.floor(minutes)));
  return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(2, '0')}`;
}
