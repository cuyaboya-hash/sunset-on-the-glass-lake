// Konstanta dunia, spot pemancingan, fase waktu senja, dan katalog peningkatan perlengkapan.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const WATERLINE_Y = 344;
export const LAKEBED_Y = 678;

export const DAY_START_MINUTES = 16 * 60; // 16:00
export const DAY_END_MINUTES = 19 * 60;   // 19:00
export const DAY_DURATION_SECONDS = 165;  // Durasi 1 hari bermain nyata (detik)

export const TIME_PHASES = [
  {
    id: 'sore',
    label: 'Sore Cerah',
    startMin: 16 * 60,
    endMin: 17 * 60 + 10,
    rareBonus: 1.0,
    epicBonus: 0.85,
    legendBonus: 0.4,
    skyTop: '#2c3d72',
    skyMid: '#c86c5a',
    skyHorizon: '#f8be6e',
    waterSurface: '#52657c',
    waterDeep: '#102438',
  },
  {
    id: 'senja',
    label: 'Senja Emas',
    startMin: 17 * 60 + 10,
    endMin: 18 * 60 + 15,
    rareBonus: 1.35,
    epicBonus: 1.45,
    legendBonus: 1.25,
    skyTop: '#24184a',
    skyMid: '#b94456',
    skyHorizon: '#ffaa4c',
    waterSurface: '#4a3d5f',
    waterDeep: '#0d1a2e',
  },
  {
    id: 'magrib',
    label: 'Magrib Ungu',
    startMin: 18 * 60 + 15,
    endMin: 19 * 60 + 1,
    rareBonus: 1.45,
    epicBonus: 1.55,
    legendBonus: 1.85,
    skyTop: '#120d2d',
    skyMid: '#5a2556',
    skyHorizon: '#d96b4e',
    waterSurface: '#262445',
    waterDeep: '#071120',
  },
];

export const SPOTS = [
  {
    id: 'dermaga',
    name: 'Dermaga Kayu',
    subtitle: 'Air tenang dekat lentera dermaga',
    requiredBoatLevel: 1,
    maxDepthMeters: 8,
    anglerX: 218,
    anglerY: 318,
    minCastX: 330,
    maxCastX: 980,
    waterTint: 'rgba(18, 54, 72, 0.72)',
    accent: '#f6b352',
    lilyPads: false,
    crystalBed: false,
  },
  {
    id: 'teratai',
    name: 'Teluk Teratai',
    subtitle: 'Perairan rimbun sarang predator air tawar',
    requiredBoatLevel: 2,
    maxDepthMeters: 12,
    anglerX: 248,
    anglerY: 326,
    minCastX: 360,
    maxCastX: 1080,
    waterTint: 'rgba(14, 58, 62, 0.76)',
    accent: '#63d297',
    lilyPads: true,
    crystalBed: false,
  },
  {
    id: 'palung',
    name: 'Palung Kaca',
    subtitle: 'Jurang jernih habitat ikan legendaris',
    requiredBoatLevel: 3,
    maxDepthMeters: 17,
    anglerX: 244,
    anglerY: 326,
    minCastX: 370,
    maxCastX: 1140,
    waterTint: 'rgba(15, 36, 68, 0.80)',
    accent: '#7cd4ff',
    lilyPads: false,
    crystalBed: true,
  },
];

export const ROD_UPGRADES = [
  {
    level: 1,
    name: 'Joran Bambu Tua',
    desc: 'Lentur untuk ikan harian di tepian dermaga.',
    cost: 0,
    castRangeMult: 0.72,
    safeZoneWidth: 0.34,
    reelPower: 1.0,
    tensionDamping: 1.0,
    rodColor: '#a6763f',
  },
  {
    level: 2,
    name: 'Joran Rotan Emas',
    desc: 'Lemparan +22% lebih jauh & kendali tali lebih stabil.',
    cost: 150,
    castRangeMult: 0.88,
    safeZoneWidth: 0.42,
    reelPower: 1.24,
    tensionDamping: 0.86,
    rodColor: '#d99a4e',
  },
  {
    level: 3,
    name: 'Joran Karbon Kaca',
    desc: 'Jangkauan penuh, zona aman lebar & tenaga tarik tinggi.',
    cost: 340,
    castRangeMult: 1.0,
    safeZoneWidth: 0.50,
    reelPower: 1.5,
    tensionDamping: 0.74,
    rodColor: '#56c2e6',
  },
];

export const BOAT_UPGRADES = [
  {
    level: 1,
    name: 'Dermaga & Ember Kayu',
    desc: 'Memancing dari Dermaga Kayu. Kapasitas 10 ikan.',
    cost: 0,
    basketCap: 10,
    sellBonus: 1.0,
    unlocksSpot: 'Dermaga Kayu',
  },
  {
    level: 2,
    name: 'Perahu Sampan Kayu',
    desc: 'Buka spot Teluk Teratai, keranjang 14 ikan, +10% harga.',
    cost: 190,
    basketCap: 14,
    sellBonus: 1.1,
    unlocksSpot: 'Teluk Teratai',
  },
  {
    level: 3,
    name: 'Perahu Lentera Kaca',
    desc: 'Buka spot Palung Kaca, keranjang 18 ikan, +20% harga.',
    cost: 420,
    basketCap: 18,
    sellBonus: 1.2,
    unlocksSpot: 'Palung Kaca',
  },
];

export const BAITS = [
  {
    id: 'cacing',
    key: '1',
    name: 'Cacing Tanah',
    shortName: 'Cacing',
    desc: 'Umpan harian tak terbatas, cocok untuk semua ikan.',
    packCost: 0,
    packQty: 0,
    infinite: true,
    attractRadius: 155,
    rarityWeights: { umum: 1.2, tidak_umum: 1.0, langka: 0.75, epik: 0.45, legendaris: 0.2 },
    sizeBonus: 1.0,
    sinkSpeed: 68,
    color: '#e57a72',
  },
  {
    id: 'pelet',
    key: '2',
    name: 'Pelet Emas',
    shortName: 'Pelet Emas',
    desc: 'Harum madu; memikat Gurame, Baung & Belida (+20% bobot).',
    packCost: 45,
    packQty: 6,
    infinite: false,
    attractRadius: 215,
    rarityWeights: { umum: 0.75, tidak_umum: 1.35, langka: 1.55, epik: 1.05, legendaris: 0.6 },
    sizeBonus: 1.2,
    sinkSpeed: 84,
    color: '#f5c249',
  },
  {
    id: 'udang',
    key: '3',
    name: 'Udang Kaca',
    shortName: 'Udang Kaca',
    desc: 'Umpan hidup bercahaya; incaran Patin, Toman & Arwana (+38% bobot).',
    packCost: 85,
    packQty: 5,
    infinite: false,
    attractRadius: 265,
    rarityWeights: { umum: 0.35, tidak_umum: 0.9, langka: 1.4, epik: 1.95, legendaris: 2.35 },
    sizeBonus: 1.38,
    sinkSpeed: 102,
    color: '#6ce8ff',
  },
];

export const RARITY_META = {
  umum: { label: 'Umum', color: '#a8c6d8', bg: 'rgba(168, 198, 216, 0.22)' },
  tidak_umum: { label: 'Tidak Umum', color: '#6ee09e', bg: 'rgba(110, 224, 158, 0.22)' },
  langka: { label: 'Langka', color: '#5cb8ff', bg: 'rgba(92, 184, 255, 0.24)' },
  epik: { label: 'Epik', color: '#d48cff', bg: 'rgba(212, 140, 255, 0.25)' },
  legendaris: { label: 'Legendaris', color: '#ffd24c', bg: 'rgba(255, 210, 76, 0.28)' },
};

export function getDailyTargetCoins(dayNumber) {
  return 160 + (dayNumber - 1) * 90;
}

export function getPhaseForMinutes(minutes) {
  for (const phase of TIME_PHASES) {
    if (minutes >= phase.startMin && minutes < phase.endMin) {
      return phase;
    }
  }
  return TIME_PHASES[TIME_PHASES.length - 1];
}

export function formatClock(minutes) {
  const clamped = Math.max(DAY_START_MINUTES, Math.min(DAY_END_MINUTES, Math.floor(minutes)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}
