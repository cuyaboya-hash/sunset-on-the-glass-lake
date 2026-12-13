// Deterministic showcase state builder for screenshot mode (?shot=cover|fight|log|shop|trench|afternoon&seed=1).

import { WATERLINE_Y, getDailyTargetCoins } from './config.js';
import { getFishMouthPos } from './fishDraw.js';
import { getSpeciesById } from './species.js';
import {
  addBubble,
  addRipple,
  addSplashBurst,
  createWorld,
  getAnglerPose,
  getHookedFishTilt,
} from './world.js';

const SCHOOLS = {
  pier: [
    ['silver_minnow', 415, 68, 0.92, 1, 0.6, 101],
    ['amber_sunbream', 525, 128, 1.0, -1, 1.8, 102],
    ['glass_perch', 885, 112, 0.98, -1, 1.2, 103],
    ['moss_bass', 455, 196, 1.06, 1, 3.1, 104],
    ['honey_bream', 985, 185, 1.14, -1, 2.4, 105],
    ['bronze_catfish', 640, 236, 1.08, 1, 4.1, 106],
  ],
  lily_bay: [
    ['amber_sunbream', 420, 78, 0.98, 1, 0.9, 201],
    ['moss_bass', 530, 148, 1.08, 1, 2.2, 202],
    ['honey_bream', 910, 118, 1.15, -1, 1.7, 203],
    ['moon_knifefish', 825, 178, 1.12, -1, 0.8, 204],
    ['bronze_catfish', 625, 206, 1.06, 1, 3.6, 205],
  ],
  trench: [
    ['glass_perch', 430, 82, 0.96, 1, 0.7, 301],
    ['moon_knifefish', 540, 162, 1.12, 1, 1.9, 302],
    ['prism_catshark', 970, 158, 1.18, -1, 2.5, 303],
    ['ember_pike', 845, 224, 1.16, -1, 1.2, 304],
    ['bronze_catfish', 485, 248, 1.1, 1, 3.8, 305],
    ['glass_dragonfish', 1055, 236, 1.2, -1, 0.5, 306],
  ],
};

function makeCatchEntry(speciesId, lengthCm, weightKg, value, clock, spotName, isNewRecord = false) {
  const sp = getSpeciesById(speciesId);
  return { speciesId: sp.id, name: sp.name, rarity: sp.rarity, lengthCm, weightKg, value, clock, spotName, isNewRecord };
}

function populateShowcase(world, key, hooked) {
  const list = SCHOOLS[key].map(([speciesId, x, dy, scale, facing, swimPhase, id]) => {
    const sp = getSpeciesById(speciesId);
    const y = WATERLINE_Y + dy;
    return {
      id, species: sp, scale, x, y, homeY: y, vx: facing * sp.speed * 0.7, facing, swimPhase,
      lengthCm: Math.round((sp.minCm + sp.maxCm) * 0.65),
      weightKg: Number(((sp.minKg + sp.maxKg) * 0.65).toFixed(2)),
      value: Math.round(sp.basePrice * 1.15),
      state: 'cruise', interestTimer: 0, nibbleCount: 0, targetNibbles: 1,
    };
  });

  if (hooked) {
    const sp = getSpeciesById(hooked.speciesId);
    const hf = {
      id: 999, species: sp, lengthCm: hooked.lengthCm, weightKg: hooked.weightKg, value: hooked.value,
      scale: hooked.scale, x: hooked.x, y: hooked.y, homeY: hooked.y, vx: 0, facing: hooked.facing,
      swimPhase: 2.1, state: 'hooked', interestTimer: 0, nibbleCount: 2, targetNibbles: 2,
    };
    list.push(hf);
    world.activeFish = hf;
    const mouth = getFishMouthPos(hf, getHookedFishTilt(world, hf), hf.scale * 1.24);
    const tip = getAnglerPose(world);
    world.hookPos = { x: mouth.x, y: mouth.y };
    world.hookAngle = Math.atan2(mouth.y - tip.tipY, mouth.x - tip.tipX) - Math.PI * 0.5;
  }
  world.fishes = list;
}

export function createShotWorld(shotName, seed = 1) {
  const world = createWorld(seed);
  world.frozenShot = shotName;
  world.time = 14.6;
  world.day = 2;
  world.targetCoins = getDailyTargetCoins(2);
  world.rodLevel = 2;
  world.boatLevel = 3;
  world.coins = 420;
  world.baitStock = { worm: Infinity, pellet: 7, shrimp: 4 };
  world.selectedBaitId = 'shrimp';
  world.activePanel = null;

  const sampleLog = [
    makeCatchEntry('glass_dragonfish', 104, 8.2, 205, 18 * 60 + 14, 'Glass Trench', true),
    makeCatchEntry('ember_pike', 92, 6.6, 132, 17 * 60 + 42, 'Lily Pad Bay', true),
    makeCatchEntry('prism_catshark', 78, 4.9, 108, 17 * 60 + 16, 'Glass Trench', false),
    makeCatchEntry('moon_knifefish', 63, 3.4, 76, 16 * 60 + 44, 'Lily Pad Bay', false),
    makeCatchEntry('honey_bream', 45, 2.5, 50, 16 * 60 + 8, 'Wooden Pier', false),
    makeCatchEntry('amber_sunbream', 29, 1.15, 24, 15 * 60 + 26, 'Wooden Pier', false),
  ];

  world.allTimeRecords = {
    glass_dragonfish: 8.2, ember_pike: 6.6, prism_catshark: 4.9, moon_knifefish: 3.4,
    bronze_catfish: 3.8, honey_bream: 2.5, amber_sunbream: 1.15, silver_minnow: 0.34,
  };

  if (shotName === 'cover') {
    Object.assign(world, {
      spotIndex: 0, boatLevel: 2, clockMinutes: 17 * 60 + 8, dayEarnedCoins: 96,
      basket: sampleLog.slice(2, 6), dayLog: sampleLog.slice(1, 6), castState: 'fighting',
      fishMood: 'calm', isReeling: true, reelCrankAngle: 1.9, lineTension: 0.54,
      reelProgress: 0.72, rodBend: 0.74, castTargetX: 760,
    });
    populateShowcase(world, 'pier', {
      speciesId: 'bronze_catfish', lengthCm: 59, weightKg: 3.8, value: 74,
      scale: 1.34, x: 682, y: WATERLINE_Y + 58, facing: -1,
    });
    addRipple(world, 672, WATERLINE_Y + 3, 56, 'rgba(255, 224, 140, 0.92)');
    addRipple(world, 672, WATERLINE_Y + 3, 28, 'rgba(255, 245, 210, 0.95)');
    addSplashBurst(world, 665, WATERLINE_Y + 2, 15, 1.12);
    for (let i = 0; i < 8; i++) addBubble(world, 665 + i * 7, WATERLINE_Y + 38 + i * 6);
    return world;
  }

  if (shotName === 'fight') {
    Object.assign(world, {
      spotIndex: 1, clockMinutes: 16 * 60 + 12, dayEarnedCoins: 128, spotCooldown: 5.4,
      basket: sampleLog.slice(2, 6), dayLog: sampleLog.slice(1, 6), castState: 'fighting',
      fishMood: 'thrash', surgeFlashTimer: 0.22, reelCrankAngle: 0.7, lineTension: 0.81,
      reelProgress: 0.62, rodBend: 0.94, castTargetX: 790,
    });
    populateShowcase(world, 'lily_bay', {
      speciesId: 'ember_pike', lengthCm: 94, weightKg: 7.1, value: 136,
      scale: 1.36, x: 642, y: WATERLINE_Y + 46, facing: 1,
    });
    addRipple(world, 668, WATERLINE_Y + 3, 70, 'rgba(255, 146, 102, 0.95)');
    addRipple(world, 668, WATERLINE_Y + 3, 38, 'rgba(255, 232, 178, 0.95)');
    addSplashBurst(world, 665, WATERLINE_Y - 2, 22, 1.4);
    for (let i = 0; i < 10; i++) addBubble(world, 620 + i * 8, WATERLINE_Y + 30 + (i % 4) * 14);
    return world;
  }

  if (shotName === 'log') {
    Object.assign(world, {
      spotIndex: 2, clockMinutes: 18 * 60 + 28, dayEarnedCoins: 194,
      basket: sampleLog.slice(0, 4), dayLog: sampleLog, activePanel: 'log',
    });
    populateShowcase(world, 'trench', null);
    return world;
  }

  if (shotName === 'shop') {
    Object.assign(world, {
      spotIndex: 0, boatLevel: 2, clockMinutes: 17 * 60 + 52, coins: 460, dayEarnedCoins: 148,
      basket: sampleLog.slice(0, 5), dayLog: sampleLog, activePanel: 'shop',
      shopFeedback: 'Great haul! Sell fish or upgrade your rod & boat.',
    });
    populateShowcase(world, 'pier', null);
    return world;
  }

  world.frozenShot = null;
  world.activePanel = null;
  return world;
}
