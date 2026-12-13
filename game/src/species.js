// Catalog of 10 original Indonesian freshwater fish species with distinct looks and fight behavior.
// `name` keeps the original proper name; `nameEn` is a short English equivalent.

export const FISH_SPECIES = [
  {
    id: 'wader_pari',
    name: 'Wader Pari',
    nameEn: 'Ray Minnow',
    rarity: 'umum',
    spots: ['dermaga', 'teratai', 'palung'],
    favoritePhases: ['sore', 'senja'],
    depthMin: 0.08,
    depthMax: 0.36,
    minCm: 12,
    maxCm: 21,
    minKg: 0.15,
    maxKg: 0.45,
    basePrice: 14,
    speed: 64,
    fightStrength: 0.62,
    thrashFreq: 2.2,
    thrashDuration: 0.75,
    bodyShape: 'slender',
    palette: { body: '#b7ced6', belly: '#eff7f9', fin: '#7a9ea8', stripe: '#385d6b', eye: '#142026' },
    whiskers: false,
    spotsPattern: 'stripe',
  },
  {
    id: 'nila_senja',
    name: 'Nila Senja',
    nameEn: 'Dusk Tilapia',
    rarity: 'umum',
    spots: ['dermaga', 'teratai'],
    favoritePhases: ['sore', 'senja'],
    depthMin: 0.14,
    depthMax: 0.52,
    minCm: 20,
    maxCm: 34,
    minKg: 0.5,
    maxKg: 1.4,
    basePrice: 22,
    speed: 56,
    fightStrength: 0.78,
    thrashFreq: 2.6,
    thrashDuration: 0.9,
    bodyShape: 'oval',
    palette: { body: '#d87b4a', belly: '#f4c794', fin: '#b44835', stripe: '#6f3224', eye: '#1a110e' },
    whiskers: false,
    spotsPattern: 'bars',
  },
  {
    id: 'mujair_kaca',
    name: 'Mujair Kaca',
    nameEn: 'Glass Tilapia',
    rarity: 'umum',
    spots: ['dermaga', 'palung'],
    favoritePhases: ['sore', 'magrib'],
    depthMin: 0.2,
    depthMax: 0.58,
    minCm: 19,
    maxCm: 32,
    minKg: 0.45,
    maxKg: 1.25,
    basePrice: 20,
    speed: 58,
    fightStrength: 0.72,
    thrashFreq: 2.4,
    thrashDuration: 0.85,
    bodyShape: 'oval',
    palette: { body: '#7ba7bd', belly: '#d7eef6', fin: '#4e7994', stripe: '#365872', eye: '#0f1b24' },
    whiskers: false,
    spotsPattern: 'bars',
  },
  {
    id: 'gabus_lumut',
    name: 'Gabus Lumut',
    nameEn: 'Moss Snakehead',
    rarity: 'tidak_umum',
    spots: ['dermaga', 'teratai'],
    favoritePhases: ['sore', 'senja'],
    depthMin: 0.22,
    depthMax: 0.65,
    minCm: 32,
    maxCm: 56,
    minKg: 1.1,
    maxKg: 2.9,
    basePrice: 36,
    speed: 72,
    fightStrength: 1.05,
    thrashFreq: 2.0,
    thrashDuration: 1.15,
    bodyShape: 'torpedo',
    palette: { body: '#527c57', belly: '#b5cba0', fin: '#36583e', stripe: '#223828', eye: '#e3b341' },
    whiskers: false,
    spotsPattern: 'mottle',
  },
  {
    id: 'gurame_emas',
    name: 'Gurame Emas',
    nameEn: 'Golden Gourami',
    rarity: 'tidak_umum',
    spots: ['dermaga', 'teratai'],
    favoritePhases: ['senja', 'magrib'],
    depthMin: 0.26,
    depthMax: 0.7,
    minCm: 30,
    maxCm: 52,
    minKg: 1.2,
    maxKg: 3.4,
    basePrice: 40,
    speed: 48,
    fightStrength: 1.12,
    thrashFreq: 2.5,
    thrashDuration: 1.1,
    bodyShape: 'deep',
    palette: { body: '#e59a3c', belly: '#fde08e', fin: '#c45b2b', stripe: '#9e471c', eye: '#261408' },
    whiskers: true,
    spotsPattern: 'none',
  },
  {
    id: 'baung_sungai',
    name: 'Baung Sungai',
    nameEn: 'River Catfish',
    rarity: 'langka',
    spots: ['dermaga', 'teratai', 'palung'],
    favoritePhases: ['senja', 'magrib'],
    depthMin: 0.54,
    depthMax: 0.92,
    minCm: 38,
    maxCm: 64,
    minKg: 1.6,
    maxKg: 4.1,
    basePrice: 56,
    speed: 60,
    fightStrength: 1.28,
    thrashFreq: 2.1,
    thrashDuration: 1.25,
    bodyShape: 'catfish',
    palette: { body: '#8f7b58', belly: '#d8c9a8', fin: '#5b4c37', stripe: '#423627', eye: '#1a1610' },
    whiskers: true,
    spotsPattern: 'none',
  },
  {
    id: 'belida_perak',
    name: 'Belida Perak',
    nameEn: 'Silver Knifefish',
    rarity: 'langka',
    spots: ['teratai', 'palung'],
    favoritePhases: ['senja', 'magrib'],
    depthMin: 0.38,
    depthMax: 0.84,
    minCm: 44,
    maxCm: 76,
    minKg: 1.8,
    maxKg: 4.9,
    basePrice: 66,
    speed: 68,
    fightStrength: 1.38,
    thrashFreq: 1.9,
    thrashDuration: 1.3,
    bodyShape: 'knife',
    palette: { body: '#aebfc9', belly: '#e9f2f7', fin: '#6f8799', stripe: '#1e2c38', eye: '#f4d35e' },
    whiskers: false,
    spotsPattern: 'ocelli',
  },
  {
    id: 'patin_pelangi',
    name: 'Patin Pelangi',
    nameEn: 'Rainbow Pangasius',
    rarity: 'epik',
    spots: ['dermaga', 'palung'],
    favoritePhases: ['senja'],
    depthMin: 0.45,
    depthMax: 0.9,
    minCm: 54,
    maxCm: 92,
    minKg: 2.8,
    maxKg: 7.4,
    basePrice: 92,
    speed: 82,
    fightStrength: 1.58,
    thrashFreq: 1.75,
    thrashDuration: 1.4,
    bodyShape: 'shark',
    palette: { body: '#5a8bb8', belly: '#dceef8', fin: '#2e557d', stripe: '#98e0f8', eye: '#fff0a6' },
    whiskers: true,
    spotsPattern: 'sheen',
  },
  {
    id: 'toman_bara',
    name: 'Toman Bara',
    nameEn: 'Ember Snakehead',
    rarity: 'epik',
    spots: ['teratai', 'palung'],
    favoritePhases: ['senja', 'magrib'],
    depthMin: 0.28,
    depthMax: 0.78,
    minCm: 62,
    maxCm: 108,
    minKg: 3.5,
    maxKg: 9.2,
    basePrice: 108,
    speed: 90,
    fightStrength: 1.72,
    thrashFreq: 1.6,
    thrashDuration: 1.55,
    bodyShape: 'torpedo',
    palette: { body: '#9a2f2b', belly: '#f08b49', fin: '#42161c', stripe: '#1d0d13', eye: '#ffcb47' },
    whiskers: false,
    spotsPattern: 'ember',
  },
  {
    id: 'arwana_kaca',
    name: 'Arwana Danau Kaca',
    nameEn: 'Glass Lake Arowana',
    rarity: 'legendaris',
    spots: ['dermaga', 'teratai', 'palung'],
    favoritePhases: ['senja', 'magrib'],
    depthMin: 0.34,
    depthMax: 0.86,
    minCm: 72,
    maxCm: 118,
    minKg: 4.5,
    maxKg: 11.6,
    basePrice: 165,
    speed: 78,
    fightStrength: 1.92,
    thrashFreq: 1.55,
    thrashDuration: 1.6,
    bodyShape: 'arowana',
    palette: { body: '#f0a832', belly: '#fff0b2', fin: '#d93829', stripe: '#ff6933', eye: '#ffe873' },
    whiskers: true,
    spotsPattern: 'scales',
  },
];

export function getSpeciesById(id) {
  return FISH_SPECIES.find((item) => item.id === id) || FISH_SPECIES[0];
}

export function chooseSpeciesForSpot(spotId, phase, bait, rng) {
  const candidates = FISH_SPECIES.filter((sp) => sp.spots.includes(spotId));
  const weighted = candidates.map((sp) => {
    let weight = 10;
    if (sp.rarity === 'umum') weight = 36;
    else if (sp.rarity === 'tidak_umum') weight = 22;
    else if (sp.rarity === 'langka') weight = 12 * phase.rareBonus;
    else if (sp.rarity === 'epik') weight = 6.5 * phase.epicBonus;
    else if (sp.rarity === 'legendaris') weight = 2.6 * phase.legendBonus;

    if (sp.favoritePhases.includes(phase.id)) {
      weight *= 1.38;
    }
    if (spotId === 'palung' && (sp.rarity === 'epik' || sp.rarity === 'legendaris')) {
      weight *= 1.65;
    }
    if (spotId === 'dermaga' && sp.rarity === 'legendaris') {
      weight *= 0.35;
    }
    if (bait && bait.rarityWeights[sp.rarity]) {
      weight *= bait.rarityWeights[sp.rarity];
    }
    return { species: sp, weight };
  });

  const total = weighted.reduce((acc, item) => acc + item.weight, 0);
  let cursor = rng.next() * total;
  for (const item of weighted) {
    cursor -= item.weight;
    if (cursor <= 0) return item.species;
  }
  return weighted[0].species;
}

export function rollFishMetrics(species, bait, rng) {
  const factor = Math.min(1, Math.pow(rng.next(), 1.15) * (bait ? bait.sizeBonus : 1));
  const lengthCm = Math.round(species.minCm + (species.maxCm - species.minCm) * factor);
  const weightKg = Number((species.minKg + (species.maxKg - species.minKg) * factor).toFixed(2));
  const priceMult = 0.8 + factor * 0.65;
  const value = Math.max(8, Math.round(species.basePrice * priceMult));
  return { lengthCm, weightKg, value, sizeRatio: factor };
}
