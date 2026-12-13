// Catalog of 10 original English freshwater fish species with distinct anatomy, spot habitats, and tier difficulty.

export const FISH_SPECIES = [
  {
    id: 'silver_minnow', name: 'Silver Dart Minnow', rarity: 'common',
    spots: ['pier'], favoritePhases: ['afternoon', 'golden'], depthMin: 0.08, depthMax: 0.36,
    minCm: 12, maxCm: 21, minKg: 0.15, maxKg: 0.45, basePrice: 14,
    speed: 64, fightStrength: 0.58, thrashFreq: 2.5, thrashDuration: 0.7,
    bodyShape: 'slender', whiskers: false, spotsPattern: 'stripe',
    palette: { body: '#b7ced6', belly: '#eff7f9', fin: '#7a9ea8', stripe: '#385d6b', eye: '#142026' },
  },
  {
    id: 'amber_sunbream', name: 'Amber Sunbream', rarity: 'common',
    spots: ['pier', 'lily_bay'], favoritePhases: ['afternoon', 'golden'], depthMin: 0.14, depthMax: 0.52,
    minCm: 20, maxCm: 34, minKg: 0.5, maxKg: 1.4, basePrice: 22,
    speed: 56, fightStrength: 0.74, thrashFreq: 2.7, thrashDuration: 0.82,
    bodyShape: 'oval', whiskers: false, spotsPattern: 'bars',
    palette: { body: '#d87b4a', belly: '#f4c794', fin: '#b44835', stripe: '#6f3224', eye: '#1a110e' },
  },
  {
    id: 'glass_perch', name: 'Glasswater Perch', rarity: 'common',
    spots: ['pier', 'trench'], favoritePhases: ['afternoon', 'purple'], depthMin: 0.18, depthMax: 0.56,
    minCm: 19, maxCm: 32, minKg: 0.45, maxKg: 1.25, basePrice: 21,
    speed: 58, fightStrength: 0.7, thrashFreq: 2.5, thrashDuration: 0.8,
    bodyShape: 'oval', whiskers: false, spotsPattern: 'bars',
    palette: { body: '#7ba7bd', belly: '#d7eef6', fin: '#4e7994', stripe: '#365872', eye: '#0f1b24' },
  },
  {
    id: 'moss_bass', name: 'Velvet Mossbass', rarity: 'uncommon',
    spots: ['pier', 'lily_bay'], favoritePhases: ['afternoon', 'golden'], depthMin: 0.22, depthMax: 0.68,
    minCm: 32, maxCm: 56, minKg: 1.1, maxKg: 2.9, basePrice: 36,
    speed: 74, fightStrength: 1.04, thrashFreq: 2.1, thrashDuration: 1.08,
    bodyShape: 'torpedo', whiskers: false, spotsPattern: 'mottle',
    palette: { body: '#527c57', belly: '#b5cba0', fin: '#36583e', stripe: '#223828', eye: '#e3b341' },
  },
  {
    id: 'honey_bream', name: 'Honeyfin Bream', rarity: 'uncommon',
    spots: ['pier', 'lily_bay'], favoritePhases: ['golden', 'purple'], depthMin: 0.26, depthMax: 0.72,
    minCm: 30, maxCm: 52, minKg: 1.2, maxKg: 3.4, basePrice: 42,
    speed: 50, fightStrength: 1.1, thrashFreq: 2.35, thrashDuration: 1.05,
    bodyShape: 'deep', whiskers: true, spotsPattern: 'none',
    palette: { body: '#e59a3c', belly: '#fde08e', fin: '#c45b2b', stripe: '#9e471c', eye: '#261408' },
  },
  {
    id: 'bronze_catfish', name: 'Bronze Whiskercat', rarity: 'rare',
    spots: ['pier', 'lily_bay', 'trench'], favoritePhases: ['golden', 'purple'], depthMin: 0.56, depthMax: 0.92,
    minCm: 38, maxCm: 66, minKg: 1.6, maxKg: 4.3, basePrice: 58,
    speed: 62, fightStrength: 1.28, thrashFreq: 1.95, thrashDuration: 1.25,
    bodyShape: 'catfish', whiskers: true, spotsPattern: 'none',
    palette: { body: '#a87d46', belly: '#ebd6ad', fin: '#694b2a', stripe: '#4a351e', eye: '#1a140c' },
  },
  {
    id: 'moon_knifefish', name: 'Moonspot Knifefish', rarity: 'rare',
    spots: ['lily_bay', 'trench'], favoritePhases: ['golden', 'purple'], depthMin: 0.36, depthMax: 0.84,
    minCm: 44, maxCm: 76, minKg: 1.8, maxKg: 4.9, basePrice: 68,
    speed: 70, fightStrength: 1.36, thrashFreq: 1.85, thrashDuration: 1.32,
    bodyShape: 'knife', whiskers: false, spotsPattern: 'ocelli',
    palette: { body: '#aebfc9', belly: '#e9f2f7', fin: '#6f8799', stripe: '#1e2c38', eye: '#f4d35e' },
  },
  {
    id: 'prism_catshark', name: 'Prismfin Catshark', rarity: 'epic',
    spots: ['trench'], favoritePhases: ['golden', 'purple'], depthMin: 0.44, depthMax: 0.9,
    minCm: 54, maxCm: 94, minKg: 2.8, maxKg: 7.5, basePrice: 96,
    speed: 84, fightStrength: 1.56, thrashFreq: 1.65, thrashDuration: 1.42,
    bodyShape: 'shark', whiskers: true, spotsPattern: 'sheen',
    palette: { body: '#5a8bb8', belly: '#dceef8', fin: '#2e557d', stripe: '#98e0f8', eye: '#fff0a6' },
  },
  {
    id: 'ember_pike', name: 'Emberjaw Pike', rarity: 'epic',
    spots: ['lily_bay', 'trench'], favoritePhases: ['golden', 'purple'], depthMin: 0.26, depthMax: 0.78,
    minCm: 62, maxCm: 108, minKg: 3.5, maxKg: 9.2, basePrice: 110,
    speed: 92, fightStrength: 1.68, thrashFreq: 1.52, thrashDuration: 1.52,
    bodyShape: 'torpedo', whiskers: false, spotsPattern: 'ember',
    palette: { body: '#9a2f2b', belly: '#f08b49', fin: '#42161c', stripe: '#1d0d13', eye: '#ffcb47' },
  },
  {
    id: 'glass_dragonfish', name: 'Glasslake Dragonfish', rarity: 'legendary',
    spots: ['trench'], favoritePhases: ['golden', 'purple'], depthMin: 0.34, depthMax: 0.88,
    minCm: 72, maxCm: 118, minKg: 4.5, maxKg: 11.6, basePrice: 170,
    speed: 80, fightStrength: 1.86, thrashFreq: 1.42, thrashDuration: 1.6,
    bodyShape: 'arowana', whiskers: true, spotsPattern: 'scales',
    palette: { body: '#f0a832', belly: '#fff0b2', fin: '#d93829', stripe: '#ff6933', eye: '#ffe873' },
  },
];

export function getSpeciesById(id) {
  for (let i = 0; i < FISH_SPECIES.length; i++) {
    if (FISH_SPECIES[i].id === id) return FISH_SPECIES[i];
  }
  return FISH_SPECIES[0];
}

export function chooseSpeciesForSpot(spot, phase, bait, rng) {
  const spotId = typeof spot === 'string' ? spot : spot.id;
  const tierWeights = typeof spot === 'object' && spot.tierWeights ? spot.tierWeights : null;
  let total = 0;
  const candidates = [];

  for (let i = 0; i < FISH_SPECIES.length; i++) {
    const sp = FISH_SPECIES[i];
    if (!sp.spots.includes(spotId)) continue;

    let weight = 10;
    if (sp.rarity === 'common') weight = 36;
    else if (sp.rarity === 'uncommon') weight = 23;
    else if (sp.rarity === 'rare') weight = 13 * phase.rareBonus;
    else if (sp.rarity === 'epic') weight = 7 * phase.epicBonus;
    else if (sp.rarity === 'legendary') weight = 3 * phase.legendBonus;

    if (tierWeights && tierWeights[sp.rarity] !== undefined) weight *= tierWeights[sp.rarity];
    if (weight <= 0) continue;
    if (sp.favoritePhases.includes(phase.id)) weight *= 1.38;
    if (bait && bait.rarityWeights[sp.rarity]) weight *= bait.rarityWeights[sp.rarity];

    total += weight;
    candidates.push({ species: sp, weight });
  }

  if (!candidates.length || total <= 0) return FISH_SPECIES[0];
  let cursor = rng.next() * total;
  for (let i = 0; i < candidates.length; i++) {
    cursor -= candidates[i].weight;
    if (cursor <= 0) return candidates[i].species;
  }
  return candidates[0].species;
}

export function rollFishMetrics(species, bait, spot, rng) {
  const spotSizeMult = spot && spot.sizeBonus ? spot.sizeBonus : 1;
  const baitSizeMult = bait ? bait.sizeBonus : 1;
  const factor = Math.min(1, Math.pow(rng.next(), 1.12) * baitSizeMult * spotSizeMult);
  const lengthCm = Math.round(species.minCm + (species.maxCm - species.minCm) * factor);
  const weightKg = Number((species.minKg + (species.maxKg - species.minKg) * factor).toFixed(2));
  const value = Math.max(8, Math.round(species.basePrice * (0.8 + factor * 0.65)));
  return { lengthCm, weightKg, value, sizeRatio: factor };
}
