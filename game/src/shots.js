// Konstruktor state deterministik kaya untuk mode tangkapan layar (?shot=cover|fight|log|shop&seed=1).

import { LAKEBED_Y, WATERLINE_Y, getDailyTargetCoins } from './config.js';
import { getSpeciesById } from './species.js';
import { addBubble, addRipple, addSplashBurst, createWorld } from './world.js';

function makeCatchEntry(speciesId, lengthCm, weightKg, value, clock, spotName, isNewRecord = false) {
  const sp = getSpeciesById(speciesId);
  return {
    speciesId: sp.id,
    name: sp.name,
    rarity: sp.rarity,
    lengthCm,
    weightKg,
    value,
    clock,
    spotName,
    isNewRecord,
  };
}

function makeLakeFish(speciesId, x, y, scale, facing, swimPhase, id) {
  const sp = getSpeciesById(speciesId);
  return {
    id,
    species: sp,
    lengthCm: Math.round((sp.minCm + sp.maxCm) * 0.65),
    weightKg: Number(((sp.minKg + sp.maxKg) * 0.65).toFixed(2)),
    value: Math.round(sp.basePrice * 1.15),
    scale,
    x,
    y,
    homeY: y,
    vx: facing * sp.speed * 0.7,
    facing,
    swimPhase,
    state: 'cruise',
    interestTimer: 0,
    nibbleCount: 0,
    targetNibbles: 1,
  };
}

function populateShowcaseSchool(world, hookedConfig) {
  const list = [
    makeLakeFish('wader_pari', 430, WATERLINE_Y + 72, 0.9, 1, 0.6, 101),
    makeLakeFish('nila_senja', 525, WATERLINE_Y + 135, 1.0, -1, 1.8, 102),
    makeLakeFish('gurame_emas', 935, WATERLINE_Y + 128, 1.15, -1, 2.4, 103),
    makeLakeFish('gabus_lumut', 455, WATERLINE_Y + 210, 1.05, 1, 3.1, 104),
    makeLakeFish('belida_perak', 840, WATERLINE_Y + 225, 1.12, -1, 0.9, 105),
    makeLakeFish('baung_sungai', 610, LAKEBED_Y - 46, 1.12, 1, 4.2, 106),
    makeLakeFish('patin_pelangi', 1075, WATERLINE_Y + 188, 1.18, -1, 1.5, 107),
  ];

  if (hookedConfig) {
    const sp = getSpeciesById(hookedConfig.speciesId);
    const hookedFish = {
      id: 999,
      species: sp,
      lengthCm: hookedConfig.lengthCm,
      weightKg: hookedConfig.weightKg,
      value: hookedConfig.value,
      scale: hookedConfig.scale,
      x: hookedConfig.x,
      y: hookedConfig.y,
      homeY: hookedConfig.y,
      vx: 0,
      facing: hookedConfig.facing,
      swimPhase: 2.1,
      state: 'hooked',
      interestTimer: 0,
      nibbleCount: 2,
      targetNibbles: 2,
    };
    list.push(hookedFish);
    world.activeFish = hookedFish;
    world.hookPos = {
      x: hookedFish.x + hookedFish.facing * (38 * hookedFish.scale),
      y: hookedFish.y - 4,
    };
  }

  world.fishes = list;
}

export function createShotWorld(shotName, seed = 1) {
  const world = createWorld(seed);
  world.frozenShot = shotName;
  world.time = 14.6;
  world.day = 2;
  world.targetCoins = getDailyTargetCoins(2); // 250 Koin
  world.rodLevel = 2;
  world.boatLevel = 2;
  world.coins = 420;
  world.baitStock = { cacing: Infinity, pelet: 7, udang: 4 };
  world.selectedBaitId = 'udang';
  world.activePanel = null;

  const sampleLog = [
    makeCatchEntry('arwana_kaca', 102, 7.8, 195, 17 * 60 + 42, 'Dermaga Kayu', true),
    makeCatchEntry('toman_bara', 91, 6.4, 126, 17 * 60 + 28, 'Teluk Teratai', true),
    makeCatchEntry('patin_pelangi', 76, 4.6, 102, 17 * 60 + 12, 'Dermaga Kayu', false),
    makeCatchEntry('belida_perak', 62, 3.2, 74, 16 * 60 + 54, 'Teluk Teratai', false),
    makeCatchEntry('gurame_emas', 44, 2.4, 48, 16 * 60 + 36, 'Dermaga Kayu', false),
    makeCatchEntry('nila_senja', 29, 1.15, 24, 16 * 60 + 18, 'Dermaga Kayu', false),
  ];

  world.allTimeRecords = {
    arwana_kaca: 7.8,
    toman_bara: 6.4,
    patin_pelangi: 4.6,
    belida_perak: 3.2,
    gurame_emas: 2.4,
    nila_senja: 1.15,
    wader_pari: 0.34,
  };

  if (shotName === 'cover') {
    world.spotIndex = 0; // Dermaga Kayu
    world.clockMinutes = 17 * 60 + 46; // Senja Emas puncak
    world.dayEarnedCoins = 72;
    world.basket = sampleLog.slice(2, 6); // 4 ikan di keranjang
    world.dayLog = sampleLog.slice(1, 6);
    world.castState = 'fighting';
    world.fishMood = 'calm';
    world.lineTension = 0.54;
    world.reelProgress = 0.74;
    world.rodBend = 0.78;
    world.castTargetX = 760;

    populateShowcaseSchool(world, {
      speciesId: 'arwana_kaca',
      lengthCm: 102,
      weightKg: 7.8,
      value: 195,
      scale: 1.32,
      x: 695,
      y: WATERLINE_Y + 56,
      facing: -1,
    });

    addRipple(world, 682, WATERLINE_Y + 3, 56, 'rgba(255, 224, 140, 0.92)');
    addRipple(world, 682, WATERLINE_Y + 3, 28, 'rgba(255, 245, 210, 0.95)');
    addSplashBurst(world, 670, WATERLINE_Y + 2, 16, 1.15);
    for (let i = 0; i < 8; i++) {
      addBubble(world, 675 + i * 7, WATERLINE_Y + 38 + i * 6);
    }
    return world;
  }

  if (shotName === 'fight') {
    world.spotIndex = 1; // Teluk Teratai (di atas perahu + daun teratai)
    world.clockMinutes = 18 * 60 + 4;
    world.dayEarnedCoins = 120;
    world.basket = sampleLog.slice(2, 6);
    world.dayLog = sampleLog.slice(1, 6);
    world.castState = 'fighting';
    world.fishMood = 'thrash';
    world.lineTension = 0.81;
    world.reelProgress = 0.62;
    world.rodBend = 0.96;
    world.castTargetX = 790;

    populateShowcaseSchool(world, {
      speciesId: 'toman_bara',
      lengthCm: 92,
      weightKg: 6.9,
      value: 132,
      scale: 1.38,
      x: 642,
      y: WATERLINE_Y + 46,
      facing: 1,
    });

    addRipple(world, 668, WATERLINE_Y + 3, 70, 'rgba(255, 146, 102, 0.95)');
    addRipple(world, 668, WATERLINE_Y + 3, 38, 'rgba(255, 232, 178, 0.95)');
    addSplashBurst(world, 665, WATERLINE_Y - 2, 24, 1.45);
    for (let i = 0; i < 11; i++) {
      addBubble(world, 620 + i * 8, WATERLINE_Y + 30 + (i % 4) * 14);
    }
    return world;
  }

  if (shotName === 'log') {
    world.spotIndex = 0;
    world.clockMinutes = 18 * 60 + 26;
    world.dayEarnedCoins = 194;
    world.basket = sampleLog.slice(0, 4);
    world.dayLog = sampleLog;
    world.activePanel = 'log';
    populateShowcaseSchool(world, null);
    return world;
  }

  if (shotName === 'shop') {
    world.spotIndex = 0;
    world.clockMinutes = 18 * 60 + 10;
    world.coins = 460;
    world.dayEarnedCoins = 148;
    world.basket = sampleLog.slice(0, 5);
    world.dayLog = sampleLog;
    world.activePanel = 'shop';
    world.shopFeedback = 'Hasil tangkapan melimpah! Jual ikan atau naikkan joran & perahu.';
    populateShowcaseSchool(world, null);
    return world;
  }

  // Fallback jika nama shot tidak dikenal: mulai bermain langsung tanpa tutorial
  world.frozenShot = null;
  world.activePanel = null;
  return world;
}
