// Core world simulation for Senja di Danau Kaca: fish, casting, strikes, tension fights, and the day cycle.

import {
  BAITS,
  DAY_DURATION_SECONDS,
  DAY_END_MINUTES,
  DAY_START_MINUTES,
  LAKEBED_Y,
  SPOTS,
  VIEW_WIDTH,
  WATERLINE_Y,
  getDailyTargetCoins,
  getPhaseForMinutes,
} from './config.js';
import { createSeededRandom } from './random.js';
import {
  getActiveBait,
  getActiveBoat,
  getActiveRod,
  getBasketSellValue,
  isSpotUnlocked,
  sellAllBasketFish,
} from './shop.js';
import { chooseSpeciesForSpot, rollFishMetrics } from './species.js';

export function createWorld(seed = 1) {
  const rng = createSeededRandom(seed);
  const world = {
    seed,
    rng,
    time: 0,
    day: 1,
    clockMinutes: DAY_START_MINUTES + 38, // Start at 16:38 so the sunset is felt right away
    coins: 65,
    dayEarnedCoins: 0,
    totalEarnedCoins: 0,
    targetCoins: getDailyTargetCoins(1),
    spotIndex: 0,
    rodLevel: 1,
    boatLevel: 1,
    selectedBaitId: 'cacing',
    baitStock: { cacing: Infinity, pelet: 4, udang: 2 },
    basket: [],
    dayLog: [],
    allTimeRecords: {},
    activePanel: 'tutorial', // null | 'tutorial' | 'log' | 'shop' | 'summary'
    shopFeedback: 'Sell fresh fish or upgrade your gear.',
    statusBanner: '',
    statusBannerTimer: 0,

    // Fishing state
    castState: 'idle', // 'idle' | 'charging' | 'casting' | 'waiting' | 'bite' | 'fighting' | 'caught'
    chargePower: 0,
    chargeDir: 1,
    castFlightT: 0,
    castStart: { x: 255, y: 270 },
    castTargetX: 620,
    hookPos: { x: 255, y: 270 },
    bobberY: WATERLINE_Y,
    lineTension: 0.35,
    overTensionTimer: 0,
    slackTimer: 0,
    reelProgress: 0,
    biteTimer: 0,
    biteMaxTime: 1.28,
    biteFish: null,
    activeFish: null,
    fishMood: 'calm', // 'calm' | 'thrash'
    moodTimer: 1.4,
    reelSoundCooldown: 0,
    rodBend: 0,
    lastCatch: null,
    caughtTimer: 0,
    daySummary: null,

    // Environment entities
    fishes: [],
    ripples: [],
    splashes: [],
    bubbles: [],
    fireflies: [],
    birds: [],
    uiRegions: [],
    frozenShot: null,
  };

  initAmbientEntities(world);
  populateSpotFishes(world);
  return world;
}

export function getCurrentSpot(world) {
  return SPOTS[world.spotIndex] || SPOTS[0];
}

export function getAnglerRodTip(world) {
  const spot = getCurrentSpot(world);
  const boatBob = spot.id === 'dermaga' ? 0 : Math.sin(world.time * 1.8) * 3;
  const baseX = spot.anglerX + 26;
  const baseY = spot.anglerY - 16 + boatBob;
  const bend = world.rodBend;
  return {
    baseX,
    baseY,
    tipX: baseX + 86 + bend * 22,
    tipY: baseY - 68 + bend * 52,
  };
}

export function initAmbientEntities(world) {
  world.fireflies = [];
  for (let i = 0; i < 26; i++) {
    world.fireflies.push({
      x: world.rng.range(90, VIEW_WIDTH - 40),
      y: world.rng.range(165, WATERLINE_Y - 12),
      phase: world.rng.range(0, Math.PI * 2),
      speedX: world.rng.range(-12, 14),
      speedY: world.rng.range(-6, 6),
      radius: world.rng.range(1.6, 3.2),
    });
  }

  world.birds = [];
  for (let i = 0; i < 5; i++) {
    world.birds.push({
      x: world.rng.range(240, VIEW_WIDTH - 120),
      y: world.rng.range(110, 210),
      speed: world.rng.range(14, 24),
      wingPhase: world.rng.range(0, Math.PI * 2),
      scale: world.rng.range(0.65, 1.05),
    });
  }
}

export function populateSpotFishes(world) {
  world.fishes = [];
  const count = 9;
  for (let i = 0; i < count; i++) {
    world.fishes.push(spawnLakeFish(world, true));
  }
}

export function spawnLakeFish(world, anywhere = false) {
  const spot = getCurrentSpot(world);
  const phase = getPhaseForMinutes(world.clockMinutes);
  const bait = getActiveBait(world);
  const species = chooseSpeciesForSpot(spot.id, phase, bait, world.rng);
  const metrics = rollFishMetrics(species, bait, world.rng);
  const depthRange = LAKEBED_Y - (WATERLINE_Y + 34);
  const depthFrac = world.rng.range(species.depthMin, species.depthMax);
  const y = WATERLINE_Y + 34 + depthFrac * depthRange;
  const facing = world.rng.next() < 0.5 ? 1 : -1;
  const x = anywhere
    ? world.rng.range(310, VIEW_WIDTH - 90)
    : facing === 1
      ? 290
      : VIEW_WIDTH + 40;

  return {
    id: Math.floor(world.rng.next() * 1e9),
    species,
    lengthCm: metrics.lengthCm,
    weightKg: metrics.weightKg,
    value: metrics.value,
    scale: 0.72 + metrics.sizeRatio * 0.54,
    x,
    y,
    homeY: y,
    vx: facing * species.speed * world.rng.range(0.65, 1.05),
    facing,
    swimPhase: world.rng.range(0, Math.PI * 2),
    state: 'cruise', // 'cruise' | 'approach' | 'nibble' | 'hooked' | 'flee'
    interestTimer: 0,
    nibbleCount: 0,
    targetNibbles: world.rng.int(1, 2),
  };
}

export function addRipple(world, x, y, maxRadius = 46, color = 'rgba(255, 232, 186, 0.75)') {
  world.ripples.push({ x, y, radius: 5, maxRadius, alpha: 0.9, color });
}

export function addSplashBurst(world, x, y, count = 10, power = 1) {
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI * (0.15 + world.rng.next() * 0.7);
    const speed = (60 + world.rng.next() * 145) * power;
    world.splashes.push({
      x: x + world.rng.range(-10, 10),
      y: y + world.rng.range(-4, 4),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.45 + world.rng.next() * 0.35,
      maxLife: 0.8,
      size: 2.2 + world.rng.next() * 3.4,
    });
  }
}

export function addBubble(world, x, y) {
  world.bubbles.push({
    x: x + world.rng.range(-8, 8),
    y,
    vy: -world.rng.range(24, 54),
    radius: world.rng.range(1.6, 4.2),
    alpha: 0.75,
  });
}

export function switchSpot(world, delta) {
  if (world.castState !== 'idle') {
    world.statusBanner = 'Reel in your line before switching spots!';
    world.statusBannerTimer = 2.0;
    return false;
  }
  const nextIndex = (world.spotIndex + delta + SPOTS.length) % SPOTS.length;
  const targetSpot = SPOTS[nextIndex];
  if (!isSpotUnlocked(world, targetSpot.id)) {
    world.statusBanner = `Buy a boat in Shop [S] to unlock ${targetSpot.name}!`;
    world.statusBannerTimer = 2.6;
    return false;
  }
  world.spotIndex = nextIndex;
  populateSpotFishes(world);
  world.statusBanner = `Moved to ${targetSpot.name}`;
  world.statusBannerTimer = 2.0;
  return true;
}

export function setSpotByIndex(world, index) {
  if (index < 0 || index >= SPOTS.length) return false;
  if (world.castState !== 'idle') return false;
  const targetSpot = SPOTS[index];
  if (!isSpotUnlocked(world, targetSpot.id)) {
    world.statusBanner = `Upgrade your boat in Shop [S] to unlock ${targetSpot.name}!`;
    world.statusBannerTimer = 2.6;
    return false;
  }
  world.spotIndex = index;
  populateSpotFishes(world);
  world.statusBanner = `Active spot: ${targetSpot.name}`;
  world.statusBannerTimer = 2.0;
  return true;
}

export function beginActionPress(world, audio) {
  if (world.activePanel === 'tutorial') {
    world.activePanel = null;
    return;
  }
  if (world.activePanel) return;

  if (world.castState === 'caught') {
    world.castState = 'idle';
    world.lastCatch = null;
    return;
  }

  if (world.castState === 'idle') {
    const boat = getActiveBoat(world);
    if (world.basket.length >= boat.basketCap) {
      world.statusBanner = 'Basket full! Press [S] to sell fish at the Shop.';
      world.statusBannerTimer = 2.8;
      return;
    }
    const bait = getActiveBait(world);
    if (!bait.infinite && (world.baitStock[bait.id] || 0) <= 0) {
      world.selectedBaitId = 'cacing';
      world.statusBanner = 'Special bait ran out — back to Earthworm.';
      world.statusBannerTimer = 2.2;
    }
    world.castState = 'charging';
    world.chargePower = 0.16;
    world.chargeDir = 1;
    return;
  }

  if (world.castState === 'bite') {
    triggerHookAttempt(world, audio);
  }
}

export function releaseActionPress(world, audio) {
  if (world.activePanel) {
    if (world.castState === 'charging') {
      world.castState = 'idle';
      world.chargePower = 0;
      world.rodBend = 0;
    }
    return;
  }
  if (world.castState === 'charging') {
    launchCast(world, audio);
  }
}

function launchCast(world, audio) {
  const spot = getCurrentSpot(world);
  const rod = getActiveRod(world);
  const tip = getAnglerRodTip(world);
  const usableSpan = (spot.maxCastX - spot.minCastX) * rod.castRangeMult;

  world.castStart = { x: tip.tipX, y: tip.tipY };
  world.castTargetX = spot.minCastX + usableSpan * Math.max(0.12, world.chargePower);
  world.castFlightT = 0;
  world.castState = 'casting';
  world.rodBend = 0.32;
  if (audio) audio.playCastWhoosh(world.chargePower);
}

function triggerHookAttempt(world, audio) {
  const fish = world.biteFish;
  if (!fish) {
    world.castState = 'waiting';
    return;
  }
  const precision = Math.max(0, Math.min(1, world.biteTimer / world.biteMaxTime));
  const bait = getActiveBait(world);
  if (!bait.infinite && (world.baitStock[bait.id] || 0) > 0) {
    world.baitStock[bait.id] -= 1;
  }

  fish.state = 'hooked';
  world.activeFish = fish;
  world.biteFish = null;
  world.castState = 'fighting';
  world.reelProgress = 0.16 + precision * 0.14;
  world.lineTension = 0.44;
  world.overTensionTimer = 0;
  world.slackTimer = 0;
  world.fishMood = 'thrash';
  world.moodTimer = 0.95;
  world.rodBend = 0.85;

  addSplashBurst(world, fish.x, WATERLINE_Y, 14, 1.25);
  addRipple(world, fish.x, WATERLINE_Y + 2, 72, 'rgba(255, 200, 120, 0.95)');
  if (audio) audio.playHookConfirm();
}

export function finishDay(world) {
  const pendingValue = getBasketSellValue(world);
  const totalDayValue = world.dayEarnedCoins + pendingValue;
  const reached = totalDayValue >= world.targetCoins;
  let bonus = 0;
  if (world.basket.length > 0) {
    sellAllBasketFish(world, null);
  }
  if (reached) {
    bonus = 45 + world.day * 15;
    world.coins += bonus;
    world.totalEarnedCoins += bonus;
  }
  const biggest = world.dayLog.reduce(
    (best, item) => (!best || item.weightKg > best.weightKg ? item : best),
    null,
  );
  world.daySummary = {
    day: world.day,
    catchCount: world.dayLog.length,
    totalValue: totalDayValue,
    targetCoins: world.targetCoins,
    reached,
    bonus,
    biggest,
  };
  if (world.activeFish) world.activeFish.state = 'cruise';
  if (world.biteFish) world.biteFish.state = 'cruise';
  world.castState = 'idle';
  world.activeFish = null;
  world.biteFish = null;
  world.rodBend = 0;
  world.activePanel = 'summary';
}

export function startNextDay(world) {
  world.day += 1;
  world.clockMinutes = DAY_START_MINUTES + 20;
  world.dayEarnedCoins = 0;
  world.dayLog = [];
  world.daySummary = null;
  world.targetCoins = getDailyTargetCoins(world.day);
  world.activePanel = null;
  world.castState = 'idle';
  populateSpotFishes(world);
  world.statusBanner = `Day ${world.day} begins! Goal: ${world.targetCoins} Coins`;
  world.statusBannerTimer = 2.8;
}

export function updateWorld(world, dt, input, audio) {
  if (world.frozenShot) return;

  const clampedDt = Math.max(0, Math.min(0.05, dt));
  world.time += clampedDt;

  if (world.statusBannerTimer > 0) {
    world.statusBannerTimer = Math.max(0, world.statusBannerTimer - clampedDt);
  }

  updateAmbientEntities(world, clampedDt);

  if (world.activePanel) {
    updateFishes(world, clampedDt * 0.35, audio);
    return;
  }

  // Advance the sunset clock
  const minutesPerSec = (DAY_END_MINUTES - DAY_START_MINUTES) / DAY_DURATION_SECONDS;
  world.clockMinutes += minutesPerSec * clampedDt;
  if (world.clockMinutes >= DAY_END_MINUTES && world.castState !== 'fighting' && world.castState !== 'caught') {
    finishDay(world);
    return;
  }

  updateCastState(world, clampedDt, input, audio);
  updateFishes(world, clampedDt, audio);
}

function updateAmbientEntities(world, dt) {
  for (const ff of world.fireflies) {
    ff.phase += dt * 2.4;
    ff.x += (ff.speedX + Math.sin(ff.phase) * 8) * dt;
    ff.y += (ff.speedY + Math.cos(ff.phase * 1.3) * 5) * dt;
    if (ff.x < 50) ff.x = VIEW_WIDTH - 50;
    if (ff.x > VIEW_WIDTH - 40) ff.x = 60;
    if (ff.y < 145) ff.y = WATERLINE_Y - 18;
    if (ff.y > WATERLINE_Y - 8) ff.y = 160;
  }

  for (const bird of world.birds) {
    bird.x -= bird.speed * dt;
    bird.wingPhase += dt * 5.2;
    if (bird.x < -60) {
      bird.x = VIEW_WIDTH + 60;
      bird.y = world.rng.range(105, 205);
    }
  }

  for (let i = world.ripples.length - 1; i >= 0; i--) {
    const r = world.ripples[i];
    r.radius += dt * 44;
    r.alpha -= dt * 0.65;
    if (r.alpha <= 0 || r.radius >= r.maxRadius) {
      world.ripples.splice(i, 1);
    }
  }

  for (let i = world.splashes.length - 1; i >= 0; i--) {
    const p = world.splashes[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
    p.life -= dt;
    if (p.life <= 0) {
      world.splashes.splice(i, 1);
    }
  }

  for (let i = world.bubbles.length - 1; i >= 0; i--) {
    const b = world.bubbles[i];
    b.y += b.vy * dt;
    b.x += Math.sin(world.time * 4 + b.y * 0.05) * 10 * dt;
    b.alpha -= dt * 0.28;
    if (b.y <= WATERLINE_Y + 2 || b.alpha <= 0) {
      world.bubbles.splice(i, 1);
    }
  }
}

function updateCastState(world, dt, input, audio) {
  const tip = getAnglerRodTip(world);

  if (world.castState === 'idle') {
    world.rodBend += (0 - world.rodBend) * Math.min(1, dt * 8);
    world.hookPos.x = tip.tipX;
    world.hookPos.y = tip.tipY + 26;
    return;
  }

  if (world.castState === 'charging') {
    world.chargePower += world.chargeDir * dt * 1.15;
    if (world.chargePower >= 1) {
      world.chargePower = 1;
      world.chargeDir = -1;
    } else if (world.chargePower <= 0.14) {
      world.chargePower = 0.14;
      world.chargeDir = 1;
    }
    world.rodBend = -0.35 * world.chargePower;
    world.hookPos.x = tip.tipX - 8;
    world.hookPos.y = tip.tipY + 22;
    return;
  }

  if (world.castState === 'casting') {
    world.castFlightT += dt * 1.9;
    const t = Math.min(1, world.castFlightT);
    const arcHeight = 125 + world.chargePower * 90;
    world.hookPos.x = world.castStart.x + (world.castTargetX - world.castStart.x) * t;
    world.hookPos.y =
      world.castStart.y + (WATERLINE_Y - world.castStart.y) * t - Math.sin(t * Math.PI) * arcHeight;
    world.rodBend = (1 - t) * 0.25;

    if (t >= 1) {
      world.castState = 'waiting';
      world.hookPos.y = WATERLINE_Y + 14;
      world.bobberY = WATERLINE_Y;
      addRipple(world, world.hookPos.x, WATERLINE_Y + 2, 54);
      addSplashBurst(world, world.hookPos.x, WATERLINE_Y, 10, 0.9);
      if (audio) audio.playSplash(0.85);
    }
    return;
  }

  if (world.castState === 'waiting') {
    const bait = getActiveBait(world);
    world.rodBend += (0.08 - world.rodBend) * Math.min(1, dt * 6);
    world.bobberY = WATERLINE_Y + Math.sin(world.time * 3.4) * 2.2;

    if (input.isActionHeld) {
      // Slowly pull the bait up / closer to adjust its depth
      world.hookPos.y = Math.max(WATERLINE_Y + 14, world.hookPos.y - 110 * dt);
      world.hookPos.x -= 85 * dt;
      world.rodBend = 0.22;
      if (world.hookPos.x < tip.tipX + 65) {
        world.castState = 'idle';
        world.rodBend = 0;
      }
    } else {
      world.hookPos.y = Math.min(LAKEBED_Y - 22, world.hookPos.y + bait.sinkSpeed * dt);
    }

    if (world.rng.next() < dt * 1.4) {
      addBubble(world, world.hookPos.x, world.hookPos.y);
    }
    return;
  }

  if (world.castState === 'bite') {
    world.biteTimer -= dt;
    world.bobberY = WATERLINE_Y + 12 + Math.sin(world.time * 28) * 4;
    world.rodBend = 0.45 + Math.sin(world.time * 22) * 0.12;
    if (world.biteFish) {
      world.hookPos.x = world.biteFish.x + world.biteFish.facing * 20;
      world.hookPos.y = world.biteFish.y;
    }
    if (world.biteTimer <= 0) {
      // Too late to strike
      if (world.biteFish) {
        world.biteFish.state = 'flee';
        world.biteFish.vx = (world.biteFish.x > 650 ? 1 : -1) * 220;
      }
      world.biteFish = null;
      world.castState = 'waiting';
      world.statusBanner = 'Missed the strike! The fish got away.';
      world.statusBannerTimer = 2.0;
    }
    return;
  }

  if (world.castState === 'fighting') {
    updateFightingState(world, dt, input, audio);
    return;
  }

  if (world.castState === 'caught') {
    world.caughtTimer -= dt;
    world.rodBend += (0 - world.rodBend) * Math.min(1, dt * 6);
    if (world.caughtTimer <= 0) {
      world.castState = 'idle';
      world.lastCatch = null;
    }
  }
}

function updateFightingState(world, dt, input, audio) {
  const fish = world.activeFish;
  if (!fish) {
    world.castState = 'idle';
    return;
  }

  const rod = getActiveRod(world);
  const tip = getAnglerRodTip(world);
  const sp = fish.species;

  // Fish behavior alternates between calm and thrashing (the player must read it!)
  world.moodTimer -= dt;
  if (world.moodTimer <= 0) {
    if (world.fishMood === 'calm') {
      world.fishMood = 'thrash';
      world.moodTimer = sp.thrashDuration * world.rng.range(0.82, 1.2);
      addSplashBurst(world, fish.x, Math.min(fish.y, WATERLINE_Y + 18), 8, 1.0);
    } else {
      world.fishMood = 'calm';
      world.moodTimer = sp.thrashFreq * world.rng.range(0.78, 1.18);
    }
  }

  const safeCenter = 0.5;
  const safeHalf = rod.safeZoneWidth * 0.5;
  const inSafeZone = Math.abs(world.lineTension - safeCenter) <= safeHalf;
  const reeling = input.isActionHeld;

  if (world.fishMood === 'thrash') {
    if (reeling) {
      world.lineTension += (0.64 * sp.fightStrength * rod.tensionDamping) * dt;
      world.reelProgress += 0.03 * rod.reelPower * dt;
    } else {
      world.lineTension -= 0.14 * dt;
      world.reelProgress -= 0.045 * sp.fightStrength * dt;
    }
    if (world.rng.next() < dt * 7) {
      addSplashBurst(world, fish.x, Math.max(WATERLINE_Y, fish.y - 10), 2, 0.75);
      addRipple(world, fish.x, WATERLINE_Y + 2, 48, 'rgba(255, 160, 110, 0.85)');
    }
  } else {
    if (reeling) {
      const zoneBonus = inSafeZone ? 1.38 : 0.92;
      world.lineTension += (0.24 * sp.fightStrength * rod.tensionDamping) * dt;
      world.reelProgress += (0.24 * rod.reelPower * zoneBonus / Math.pow(sp.fightStrength, 0.6)) * dt;
    } else {
      world.lineTension -= 0.34 * dt;
      world.reelProgress -= 0.015 * dt;
    }
  }

  world.lineTension = Math.max(0, Math.min(1.06, world.lineTension));
  world.reelProgress = Math.max(0, Math.min(1, world.reelProgress));
  world.rodBend = 0.35 + world.lineTension * 0.72;

  if (reeling && audio) {
    world.reelSoundCooldown -= dt;
    if (world.reelSoundCooldown <= 0) {
      audio.playReelTick(world.lineTension);
      world.reelSoundCooldown = 0.11;
    }
  }

  // Dramatically move the fish toward the angler according to reelProgress
  const startFightX = Math.max(480, world.castTargetX);
  const desiredX = startFightX - (startFightX - (tip.tipX + 125)) * world.reelProgress;
  const desiredY =
    WATERLINE_Y + 135 * (1 - world.reelProgress) + (world.fishMood === 'thrash' ? Math.sin(world.time * 22) * 18 : Math.sin(world.time * 6) * 8);
  fish.x += (desiredX - fish.x) * Math.min(1, dt * 4.5);
  fish.y += (Math.max(WATERLINE_Y + 12, desiredY) - fish.y) * Math.min(1, dt * 4.5);
  fish.facing = world.fishMood === 'thrash' ? 1 : -1;
  fish.swimPhase += dt * (world.fishMood === 'thrash' ? 26 : 11);

  world.hookPos.x = fish.x + fish.facing * (28 * fish.scale);
  world.hookPos.y = fish.y;
  if (world.rng.next() < dt * 9) {
    addBubble(world, fish.x, fish.y);
  }

  // Check for a snapped line or an escape
  if (world.lineTension >= 0.99) {
    world.overTensionTimer += dt;
    if (world.overTensionTimer >= 0.38) {
      loseActiveFish(world, audio, 'Line snapped! Let go when the fish thrashes.');
      return;
    }
  } else {
    world.overTensionTimer = Math.max(0, world.overTensionTimer - dt * 1.5);
  }

  if (world.lineTension <= 0.04) {
    world.slackTimer += dt;
    if (world.slackTimer >= 1.35) {
      loseActiveFish(world, audio, 'Line too slack — the fish broke free!');
      return;
    }
  } else {
    world.slackTimer = Math.max(0, world.slackTimer - dt * 2);
  }

  // Fish landed!
  if (world.reelProgress >= 1) {
    landActiveFish(world, audio);
  }
}

function loseActiveFish(world, audio, message) {
  if (world.activeFish) {
    world.activeFish.state = 'flee';
    world.activeFish.vx = 250;
  }
  world.activeFish = null;
  world.castState = 'idle';
  world.rodBend = 0;
  world.statusBanner = message;
  world.statusBannerTimer = 3.0;
  if (audio) audio.playLineSnap();
}

function landActiveFish(world, audio) {
  const fish = world.activeFish;
  const sp = fish.species;
  const prevBest = world.allTimeRecords[sp.id] || 0;
  const isNewRecord = fish.weightKg > prevBest;
  if (isNewRecord) {
    world.allTimeRecords[sp.id] = fish.weightKg;
  }

  const catchEntry = {
    speciesId: sp.id,
    name: sp.name,
    nameEn: sp.nameEn,
    rarity: sp.rarity,
    lengthCm: fish.lengthCm,
    weightKg: fish.weightKg,
    value: fish.value,
    clock: world.clockMinutes,
    spotName: getCurrentSpot(world).name,
    isNewRecord,
  };

  world.basket.push(catchEntry);
  world.dayLog.unshift(catchEntry);
  world.lastCatch = catchEntry;
  world.caughtTimer = 2.6;
  world.castState = 'caught';
  world.activeFish = null;

  // Remove the fish from the lake & spawn a replacement
  world.fishes = world.fishes.filter((item) => item.id !== fish.id);
  world.fishes.push(spawnLakeFish(world, false));

  addSplashBurst(world, fish.x, WATERLINE_Y, 18, 1.4);
  addRipple(world, fish.x, WATERLINE_Y + 2, 85, 'rgba(255, 224, 120, 0.95)');
  if (audio) audio.playCatchFanfare(sp.rarity);
}

function updateFishes(world, dt, audio) {
  const bait = getActiveBait(world);
  const canAttract = !world.activePanel && world.castState === 'waiting' && !world.biteFish;
  let alreadyApproaching = world.fishes.some((f) => f.state === 'approach' || f.state === 'nibble');

  for (let i = world.fishes.length - 1; i >= 0; i--) {
    const fish = world.fishes[i];
    if (fish.state === 'hooked') continue;

    fish.swimPhase += dt * (fish.state === 'flee' ? 22 : fish.state === 'approach' ? 11 : 6);

    if (fish.state === 'flee') {
      fish.x += fish.vx * dt;
      fish.facing = fish.vx >= 0 ? 1 : -1;
      if (fish.x < 180 || fish.x > VIEW_WIDTH + 120) {
        world.fishes[i] = spawnLakeFish(world, false);
      }
      continue;
    }

    if (canAttract && !alreadyApproaching) {
      const dx = world.hookPos.x - fish.x;
      const dy = world.hookPos.y - fish.y;
      const dist = Math.hypot(dx, dy);
      if (dist < bait.attractRadius) {
        fish.state = 'approach';
        fish.interestTimer = 0;
        alreadyApproaching = true;
      }
    }

    if (fish.state === 'approach' || fish.state === 'nibble') {
      if (world.activePanel) {
        continue;
      }
      if (world.castState !== 'waiting' && world.castState !== 'bite') {
        fish.state = 'cruise';
        continue;
      }
      if (world.castState === 'bite' && world.biteFish === fish) {
        continue;
      }
      const dx = world.hookPos.x - fish.x;
      const dy = world.hookPos.y - fish.y;
      const dist = Math.hypot(dx, dy);
      fish.facing = dx >= 0 ? 1 : -1;

      if (dist > 26) {
        const pullSpeed = fish.species.speed * 1.45;
        fish.x += (dx / dist) * pullSpeed * dt;
        fish.y += (dy / dist) * pullSpeed * dt;
      } else {
        fish.state = 'nibble';
        fish.interestTimer += dt;
        if (fish.interestTimer >= 0.55) {
          fish.interestTimer = 0;
          fish.nibbleCount += 1;
          addRipple(world, world.hookPos.x, WATERLINE_Y + 2, 34);
          if (fish.nibbleCount > fish.targetNibbles) {
            world.castState = 'bite';
            world.biteFish = fish;
            world.biteTimer = world.biteMaxTime;
            addSplashBurst(world, world.hookPos.x, WATERLINE_Y, 9, 0.9);
            if (audio) audio.playStrike();
          } else if (audio) {
            audio.playNibble();
          }
        }
      }
      continue;
    }

    // Lazily patrol at its natural depth
    fish.x += fish.vx * dt;
    fish.y = fish.homeY + Math.sin(world.time * 1.4 + fish.id * 0.001) * 10;
    fish.facing = fish.vx >= 0 ? 1 : -1;

    if (fish.x < 305 && fish.vx < 0) {
      fish.vx = Math.abs(fish.vx);
    } else if (fish.x > VIEW_WIDTH - 65 && fish.vx > 0) {
      fish.vx = -Math.abs(fish.vx);
    }
  }
}
