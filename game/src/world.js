// Core world simulation: 15:00-19:00 sunset clock, spot travel cooldown, procedural angler animation,
// distinct spot habitats, tier-scaled tension fights, and bounded particle pools.

import {
  DAY_END_MINUTES,
  DAY_START_MINUTES,
  RARITY_META,
  REAL_SECONDS_PER_GAME_MINUTE,
  SPOTS,
  SPOT_SWITCH_COOLDOWN_SEC,
  SPOT_TRAVEL_MINUTES,
  VIEW_WIDTH,
  WATERLINE_Y,
  getDailyTargetCoins,
  getEffectiveSafeZoneWidth,
  getPhaseForMinutes,
} from './config.js';
import { getFishMouthPos } from './fishDraw.js';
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

const MAX_RIPPLES = 18;
const MAX_SPLASHES = 48;
const MAX_BUBBLES = 28;

export function createWorld(seed = 1) {
  const rng = createSeededRandom(seed);
  const world = {
    seed, rng, time: 0, day: 1, clockMinutes: DAY_START_MINUTES,
    coins: 65, dayEarnedCoins: 0, totalEarnedCoins: 0, targetCoins: getDailyTargetCoins(1),
    spotIndex: 0, spotCooldown: 0, spotSchools: {}, rodLevel: 1, boatLevel: 1,
    selectedBaitId: 'worm', baitStock: { worm: Infinity, pellet: 4, shrimp: 2 },
    basket: [], dayLog: [], allTimeRecords: {},
    activePanel: 'tutorial', shopFeedback: 'Sell fresh fish or upgrade your gear.',
    statusBanner: '', statusBannerTimer: 0,
    castState: 'idle', chargePower: 0, chargeDir: 1, castFlightT: 0,
    castStart: { x: 255, y: 270 }, castTargetX: 620, hookPos: { x: 255, y: 270 }, hookAngle: 0,
    bobberY: WATERLINE_Y, lineTension: 0.35, overTensionTimer: 0, slackTimer: 0, reelProgress: 0,
    biteTimer: 0, biteMaxTime: 1.38, biteFish: null, activeFish: null,
    fishMood: 'calm', moodTimer: 1.4, surgeTimer: 0.8, surgeFlashTimer: 0,
    isReeling: false, reelSoundCooldown: 0, rodBend: 0, lastCatch: null, caughtTimer: 0, daySummary: null,
    castSwingTimer: 0, strikeJerkTimer: 0, reelCrankAngle: 0,
    fishes: [], ripples: [], splashes: [], bubbles: [],
    fireflies: [], birds: [], dragonflies: [], abyssMotes: [], uiRegions: [], frozenShot: null,
  };

  initAmbientEntities(world);
  populateSpotFishes(world);
  const tip = getAnglerRodTip(world);
  world.hookPos.x = tip.tipX;
  world.hookPos.y = tip.tipY + 24;
  return world;
}

export function getCurrentSpot(world) {
  return SPOTS[world.spotIndex] || SPOTS[0];
}

export function getHookedFishTilt(world, fish) {
  if (world.activeFish !== fish) return 0;
  return Math.sin(world.time * 16) * (world.fishMood === 'thrash' ? 0.24 : 0.08) - 0.12;
}

export function getAnglerPose(world) {
  const spot = getCurrentSpot(world);
  const boatBob = spot.id === 'pier' ? 0 : Math.sin(world.time * 1.8) * 2.8;
  const breath = Math.sin(world.time * 2.2);
  const idleSway = Math.sin(world.time * 1.35) * 0.032;

  let torsoLean = idleSway;
  let headNod = breath * 0.025;
  let rodAngle = -0.62 + breath * 0.02; // Radians relative to +X (negative = pointing up-right)
  let celebrateLift = 0;

  if (world.castState === 'charging') {
    const p = world.chargePower;
    torsoLean = -0.22 * p + Math.sin(world.time * 8) * 0.012;
    headNod = -0.08 * p;
    rodAngle = -0.68 - p * 1.18; // Draws rod back over the shoulder
  } else if (world.castState === 'casting') {
    const t = Math.min(1, world.castFlightT);
    const swing = Math.sin(Math.min(1, t * 1.8) * Math.PI * 0.5);
    torsoLean = -0.16 * (1 - swing) + 0.18 * swing * (1 - t * 0.45);
    headNod = 0.06 * swing;
    rodAngle = -1.65 + swing * 1.32; // Whips rod forward cleanly toward the lake
  } else if (world.castState === 'waiting') {
    torsoLean = 0.04 + idleSway + (world.isReeling ? -0.05 : 0);
    headNod = 0.04 + breath * 0.02;
    rodAngle = -0.48 + (world.isReeling ? -0.1 : 0) + breath * 0.015;
  } else if (world.castState === 'bite') {
    const twitch = Math.sin(world.time * 24) * 0.03;
    torsoLean = 0.11 + twitch;
    headNod = 0.1;
    rodAngle = -0.38 + twitch * 1.4;
  } else if (world.castState === 'fighting') {
    const jerk = world.strikeJerkTimer > 0 ? (world.strikeJerkTimer / 0.42) * 0.22 : 0;
    const thrashPulse = world.fishMood === 'thrash' ? Math.sin(world.time * 24) * 0.035 : 0;
    torsoLean = -0.07 - world.lineTension * 0.19 - jerk + thrashPulse;
    headNod = -0.04 - jerk * 0.3;
    rodAngle = -0.74 - jerk * 0.35 + world.lineTension * 0.16 + thrashPulse;
  } else if (world.castState === 'caught') {
    celebrateLift = Math.abs(Math.sin(world.time * 6.2)) * 3.2;
    torsoLean = -0.08 + Math.sin(world.time * 5.2) * 0.04;
    headNod = -0.1;
    rodAngle = -0.98;
  }

  const hipX = spot.anglerX;
  const hipY = spot.anglerY + boatBob;
  const torsoLen = 33 + breath * 0.8;
  const shoulderX = hipX + Math.sin(torsoLean) * torsoLen;
  const shoulderY = hipY - Math.cos(torsoLean) * torsoLen - celebrateLift * 0.45;
  const headX = shoulderX + Math.sin(torsoLean + headNod) * 13;
  const headY = shoulderY - Math.cos(torsoLean + headNod) * 13;

  // Hands gripping the rod butt & reel seat
  const gripDist = 21;
  const gripAngle = rodAngle * 0.45 + 0.18;
  const baseX = shoulderX + 4 + Math.cos(gripAngle) * gripDist;
  const baseY = shoulderY + 5 + Math.sin(gripAngle) * gripDist;

  // Elastic rod tip and bezier control point with realistic flex under load
  const rodLen = 108;
  const rawTipX = baseX + Math.cos(rodAngle) * rodLen;
  const rawTipY = baseY + Math.sin(rodAngle) * rodLen;
  const bend = world.rodBend;
  const tipX = rawTipX + bend * 18;
  const tipY = rawTipY + bend * 54;
  const ctrlX = (baseX + rawTipX) * 0.52 - bend * 10;
  const ctrlY = (baseY + rawTipY) * 0.52 - 14 - Math.max(0, bend) * 18;

  // Reel hub & cranking hand position
  const reelX = baseX + Math.cos(rodAngle) * 11 + 2;
  const reelY = baseY + Math.sin(rodAngle) * 11 + 3;
  const crankR = 6.5;
  const reelHandX = reelX + Math.cos(world.reelCrankAngle) * crankR;
  const reelHandY = reelY + Math.sin(world.reelCrankAngle) * crankR;

  return {
    hipX, hipY, shoulderX, shoulderY, headX, headY, torsoLean, headNod, celebrateLift,
    rodAngle, baseX, baseY, ctrlX, ctrlY, tipX, tipY, reelX, reelY, reelHandX, reelHandY, boatBob,
  };
}

export function getAnglerRodTip(world) {
  return getAnglerPose(world);
}

export function initAmbientEntities(world) {
  world.fireflies = [];
  for (let i = 0; i < 20; i++) {
    world.fireflies.push({
      x: world.rng.range(90, VIEW_WIDTH - 40), y: world.rng.range(165, WATERLINE_Y - 12),
      phase: world.rng.range(0, Math.PI * 2), speedX: world.rng.range(-12, 14),
      speedY: world.rng.range(-6, 6), radius: world.rng.range(1.6, 3.0),
    });
  }
  world.birds = [];
  for (let i = 0; i < 5; i++) {
    world.birds.push({
      x: world.rng.range(240, VIEW_WIDTH - 120), y: world.rng.range(108, 206),
      speed: world.rng.range(14, 24), wingPhase: world.rng.range(0, Math.PI * 2), scale: world.rng.range(0.65, 1.05),
    });
  }
  world.dragonflies = [];
  for (let i = 0; i < 5; i++) {
    const ax = 430 + i * 165;
    const ay = WATERLINE_Y - 16 - (i % 3) * 11;
    world.dragonflies.push({
      x: ax, y: ay, anchorX: ax, anchorY: ay, phase: world.rng.range(0, Math.PI * 2),
      facing: i % 2 === 0 ? 1 : -1, hue: i % 2 === 0 ? '#5ef2d6' : '#7cc4ff',
    });
  }
  world.abyssMotes = [];
  for (let i = 0; i < 16; i++) {
    world.abyssMotes.push({
      x: world.rng.range(320, VIEW_WIDTH - 60), y: world.rng.range(WATERLINE_Y + 80, 675),
      phase: world.rng.range(0, Math.PI * 2), speedY: world.rng.range(6, 14), radius: world.rng.range(1.2, 2.5),
    });
  }
}

export function populateSpotFishes(world) {
  const spot = getCurrentSpot(world);
  const list = [];
  const count = spot.id === 'trench' ? 8 : 9;
  for (let i = 0; i < count; i++) {
    list.push(spawnLakeFish(world, true));
  }
  world.fishes = list;
  world.spotSchools[spot.id] = {
    fishes: list,
    visitedAtClock: world.clockMinutes,
  };
}

export function spawnLakeFish(world, anywhere = false) {
  const spot = getCurrentSpot(world);
  const phase = getPhaseForMinutes(world.clockMinutes);
  const bait = getActiveBait(world);
  const species = chooseSpeciesForSpot(spot, phase, bait, world.rng);
  const metrics = rollFishMetrics(species, bait, spot, world.rng);
  const minWaterY = WATERLINE_Y + 32;
  const maxWaterY = (spot.bedY || 650) - 24;
  const depthRange = Math.max(120, maxWaterY - minWaterY);
  const depthFrac = world.rng.range(species.depthMin, species.depthMax);
  const y = minWaterY + depthFrac * depthRange;
  const facing = world.rng.next() < 0.5 ? 1 : -1;
  const x = anywhere
    ? world.rng.range(315, VIEW_WIDTH - 90)
    : facing === 1
      ? 290
      : VIEW_WIDTH + 40;

  return {
    id: Math.floor(world.rng.next() * 1e9), species,
    lengthCm: metrics.lengthCm, weightKg: metrics.weightKg, value: metrics.value,
    scale: 0.72 + metrics.sizeRatio * 0.54, x, y, homeY: y,
    vx: facing * species.speed * (spot.patrolSpeedMult || 1) * world.rng.range(0.68, 1.06),
    facing, swimPhase: world.rng.range(0, Math.PI * 2), state: 'cruise',
    interestTimer: 0, nibbleCount: 0, targetNibbles: world.rng.int(1, 2),
  };
}

export function addRipple(world, x, y, maxRadius = 46, color = 'rgba(255, 232, 186, 0.75)') {
  if (world.ripples.length >= MAX_RIPPLES) {
    world.ripples[0] = { x, y, radius: 5, maxRadius, alpha: 0.9, color };
    return;
  }
  world.ripples.push({ x, y, radius: 5, maxRadius, alpha: 0.9, color });
}

export function addSplashBurst(world, x, y, count = 10, power = 1) {
  for (let i = 0; i < count; i++) {
    if (world.splashes.length >= MAX_SPLASHES) break;
    const angle = -Math.PI * (0.15 + world.rng.next() * 0.7);
    const speed = (60 + world.rng.next() * 145) * power;
    world.splashes.push({
      x: x + world.rng.range(-10, 10),
      y: y + world.rng.range(-4, 4),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.45 + world.rng.next() * 0.35,
      maxLife: 0.8,
      size: 2.2 + world.rng.next() * 3.2,
    });
  }
}

export function addBubble(world, x, y) {
  if (world.bubbles.length >= MAX_BUBBLES) return;
  world.bubbles.push({
    x: x + world.rng.range(-8, 8),
    y,
    vy: -world.rng.range(24, 54),
    radius: world.rng.range(1.6, 4.0),
    alpha: 0.75,
  });
}

function travelToSpotIndex(world, targetIndex) {
  if (targetIndex < 0 || targetIndex >= SPOTS.length) return false;
  if (targetIndex === world.spotIndex) return false;

  if (world.castState !== 'idle') {
    world.statusBanner = 'Reel in your line before switching spots!';
    world.statusBannerTimer = 2.2;
    return false;
  }

  const targetSpot = SPOTS[targetIndex];
  if (!isSpotUnlocked(world, targetSpot.id)) {
    world.statusBanner = `Upgrade your boat in Shop [S] to unlock ${targetSpot.name}!`;
    world.statusBannerTimer = 2.6;
    return false;
  }

  if (world.spotCooldown > 0) {
    world.statusBanner = `Boat mooring — travel ready in ${world.spotCooldown.toFixed(1)}s`;
    world.statusBannerTimer = 2.0;
    return false;
  }

  const prevSpot = getCurrentSpot(world);
  world.spotSchools[prevSpot.id] = {
    fishes: world.fishes,
    visitedAtClock: world.clockMinutes,
  };

  world.spotIndex = targetIndex;
  world.spotCooldown = SPOT_SWITCH_COOLDOWN_SEC;
  world.clockMinutes = Math.min(DAY_END_MINUTES, world.clockMinutes + SPOT_TRAVEL_MINUTES);

  // Restore cached school if visited recently so switching spots cannot be exploited to reroll fish
  const cached = world.spotSchools[targetSpot.id];
  if (cached && world.clockMinutes - cached.visitedAtClock < 30 && cached.fishes.length > 0) {
    world.fishes = cached.fishes;
    for (let i = 0; i < world.fishes.length; i++) {
      const f = world.fishes[i];
      if (f.state !== 'cruise') f.state = 'cruise';
    }
  } else {
    populateSpotFishes(world);
  }

  const tip = getAnglerRodTip(world);
  world.hookPos.x = tip.tipX;
  world.hookPos.y = tip.tipY + 24;

  world.statusBanner = `Travelled to ${targetSpot.name} (+${SPOT_TRAVEL_MINUTES}m • ${SPOT_SWITCH_COOLDOWN_SEC}s cooldown)`;
  world.statusBannerTimer = 2.6;
  return true;
}

export function switchSpot(world, delta) {
  const nextIndex = (world.spotIndex + delta + SPOTS.length) % SPOTS.length;
  return travelToSpotIndex(world, nextIndex);
}

export function setSpotByIndex(world, index) {
  return travelToSpotIndex(world, index);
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
      world.selectedBaitId = 'worm';
      world.statusBanner = 'Special bait ran out — switched back to Earthworm.';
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

  world.castStart.x = tip.tipX;
  world.castStart.y = tip.tipY;
  world.castTargetX = spot.minCastX + usableSpan * Math.max(0.12, world.chargePower);
  world.castFlightT = 0;
  world.castSwingTimer = 0.45;
  world.castState = 'casting';
  world.rodBend = 0.28;
  if (audio) audio.playCastWhoosh(world.chargePower);
}

function triggerHookAttempt(world, audio) {
  const fish = world.biteFish;
  if (!fish) {
    world.castState = 'waiting';
    return;
  }
  const precision = Math.max(0, Math.min(1, world.biteTimer / Math.max(0.1, world.biteMaxTime)));
  const bait = getActiveBait(world);
  if (!bait.infinite && (world.baitStock[bait.id] || 0) > 0) {
    world.baitStock[bait.id] -= 1;
  }

  const meta = RARITY_META[fish.species.rarity] || RARITY_META.common;
  fish.state = 'hooked';
  world.activeFish = fish;
  world.biteFish = null;
  world.castState = 'fighting';
  world.reelProgress = 0.16 + precision * 0.13;
  world.lineTension = 0.46;
  world.overTensionTimer = 0;
  world.slackTimer = 0;
  world.fishMood = 'thrash';
  world.moodTimer = 0.85 + meta.tier * 0.08;
  world.surgeTimer = 0.48;
  world.surgeFlashTimer = 0;
  world.strikeJerkTimer = 0.42;
  world.rodBend = 0.86;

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
  let biggest = null;
  for (let i = 0; i < world.dayLog.length; i++) {
    if (!biggest || world.dayLog[i].weightKg > biggest.weightKg) {
      biggest = world.dayLog[i];
    }
  }
  world.daySummary = {
    day: world.day, catchCount: world.dayLog.length, totalValue: totalDayValue,
    targetCoins: world.targetCoins, reached, bonus, biggest,
  };
  if (world.activeFish) world.activeFish.state = 'cruise';
  if (world.biteFish) world.biteFish.state = 'cruise';
  world.castState = 'idle';
  world.activeFish = null;
  world.biteFish = null;
  world.isReeling = false;
  world.rodBend = 0;
  world.activePanel = 'summary';
}

export function startNextDay(world) {
  world.day += 1;
  world.clockMinutes = DAY_START_MINUTES; // Always starts fresh at 15:00
  world.spotCooldown = 0;
  world.spotSchools = {};
  world.dayEarnedCoins = 0;
  world.dayLog = [];
  world.daySummary = null;
  world.targetCoins = getDailyTargetCoins(world.day);
  world.activePanel = null;
  world.castState = 'idle';
  populateSpotFishes(world);
  world.statusBanner = `Day ${world.day} begins at 15:00! Goal: ${world.targetCoins} Coins`;
  world.statusBannerTimer = 2.8;
}

export function updateWorld(world, dt, input, audio) {
  if (world.frozenShot) return;

  const clampedDt = Number.isFinite(dt) ? Math.max(0, Math.min(0.05, dt)) : 0;
  if (clampedDt <= 0) return;

  world.time += clampedDt;

  if (world.statusBannerTimer > 0) {
    world.statusBannerTimer = Math.max(0, world.statusBannerTimer - clampedDt);
  }
  if (world.spotCooldown > 0) {
    world.spotCooldown = Math.max(0, world.spotCooldown - clampedDt);
  }
  if (world.castSwingTimer > 0) {
    world.castSwingTimer = Math.max(0, world.castSwingTimer - clampedDt);
  }
  if (world.strikeJerkTimer > 0) {
    world.strikeJerkTimer = Math.max(0, world.strikeJerkTimer - clampedDt);
  }
  if (world.surgeFlashTimer > 0) {
    world.surgeFlashTimer = Math.max(0, world.surgeFlashTimer - clampedDt);
  }

  updateAmbientEntities(world, clampedDt);

  if (world.activePanel) {
    world.isReeling = false;
    updateFishes(world, clampedDt * 0.35, audio);
    return;
  }

  // Advance the relaxed sunset clock (1 in-game minute per REAL_SECONDS_PER_GAME_MINUTE real seconds)
  world.clockMinutes += clampedDt / REAL_SECONDS_PER_GAME_MINUTE;
  if (world.clockMinutes >= DAY_END_MINUTES && world.castState !== 'fighting' && world.castState !== 'caught') {
    world.clockMinutes = DAY_END_MINUTES;
    finishDay(world);
    return;
  }

  updateCastState(world, clampedDt, input, audio);
  updateFishes(world, clampedDt, audio);
}

function removeSwapPop(arr, index) {
  const last = arr.length - 1;
  if (index !== last) arr[index] = arr[last];
  arr.pop();
}

function updateAmbientEntities(world, dt) {
  const spot = getCurrentSpot(world);

  for (let i = 0; i < world.fireflies.length; i++) {
    const ff = world.fireflies[i];
    ff.phase += dt * 2.4;
    ff.x += (ff.speedX + Math.sin(ff.phase) * 8) * dt;
    ff.y += (ff.speedY + Math.cos(ff.phase * 1.3) * 5) * dt;
    if (ff.x < 50) ff.x = VIEW_WIDTH - 50;
    else if (ff.x > VIEW_WIDTH - 40) ff.x = 60;
    if (ff.y < 145) ff.y = WATERLINE_Y - 18;
    else if (ff.y > WATERLINE_Y - 8) ff.y = 160;
  }

  for (let i = 0; i < world.birds.length; i++) {
    const bird = world.birds[i];
    bird.x -= bird.speed * dt;
    bird.wingPhase += dt * 5.2;
    if (bird.x < -60) {
      bird.x = VIEW_WIDTH + 60;
      bird.y = world.rng.range(105, 205);
    }
  }

  if (spot.id === 'lily_bay') {
    for (let i = 0; i < world.dragonflies.length; i++) {
      const df = world.dragonflies[i];
      df.phase += dt * 3.1;
      const targetX = df.anchorX + Math.sin(df.phase * 0.85) * 46 + Math.cos(df.phase * 2.1) * 14;
      const targetY = df.anchorY + Math.cos(df.phase * 1.4) * 9;
      const dx = targetX - df.x;
      if (Math.abs(dx) > 0.25) df.facing = dx >= 0 ? 1 : -1;
      df.x = targetX;
      df.y = targetY;
    }
  } else if (spot.id === 'trench') {
    for (let i = 0; i < world.abyssMotes.length; i++) {
      const m = world.abyssMotes[i];
      m.phase += dt * 1.8;
      m.y -= m.speedY * dt;
      m.x += Math.sin(m.phase) * 7 * dt;
      if (m.y < WATERLINE_Y + 45) {
        m.y = 678;
        m.x = world.rng.range(310, VIEW_WIDTH - 60);
      }
    }
  }

  for (let i = world.ripples.length - 1; i >= 0; i--) {
    const r = world.ripples[i];
    r.radius += dt * 44;
    r.alpha -= dt * 0.65;
    if (r.alpha <= 0 || r.radius >= r.maxRadius) {
      removeSwapPop(world.ripples, i);
    }
  }

  for (let i = world.splashes.length - 1; i >= 0; i--) {
    const p = world.splashes[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
    p.life -= dt;
    if (p.life <= 0) {
      removeSwapPop(world.splashes, i);
    }
  }

  for (let i = world.bubbles.length - 1; i >= 0; i--) {
    const b = world.bubbles[i];
    b.y += b.vy * dt;
    b.x += Math.sin(world.time * 4 + b.y * 0.05) * 10 * dt;
    b.alpha -= dt * 0.28;
    if (b.y <= WATERLINE_Y + 2 || b.alpha <= 0) {
      removeSwapPop(world.bubbles, i);
    }
  }
}

function updateCastState(world, dt, input, audio) {
  const spot = getCurrentSpot(world);
  const tip = getAnglerRodTip(world);

  if (world.castState === 'idle') {
    world.isReeling = false;
    world.rodBend += (0 - world.rodBend) * Math.min(1, dt * 8);
    const sway = Math.sin(world.time * 2.3) * 2.2;
    world.hookPos.x = tip.tipX + sway;
    world.hookPos.y = tip.tipY + 24;
    world.hookAngle = Math.sin(world.time * 2.3) * 0.08;
    return;
  }

  if (world.castState === 'charging') {
    world.isReeling = false;
    world.chargePower += world.chargeDir * dt * 1.15;
    if (world.chargePower >= 1) {
      world.chargePower = 1;
      world.chargeDir = -1;
    } else if (world.chargePower <= 0.14) {
      world.chargePower = 0.14;
      world.chargeDir = 1;
    }
    world.rodBend = -0.28 * world.chargePower;
    const updatedTip = getAnglerRodTip(world);
    world.hookPos.x = updatedTip.tipX - 6 * world.chargePower;
    world.hookPos.y = updatedTip.tipY + 22;
    world.hookAngle = -0.22 * world.chargePower;
    return;
  }

  if (world.castState === 'casting') {
    world.isReeling = false;
    const prevX = world.hookPos.x;
    const prevY = world.hookPos.y;
    world.castFlightT += dt * 1.9;
    const t = Math.min(1, world.castFlightT);
    const arcHeight = 125 + world.chargePower * 90;
    world.hookPos.x = world.castStart.x + (world.castTargetX - world.castStart.x) * t;
    world.hookPos.y =
      world.castStart.y + (WATERLINE_Y - world.castStart.y) * t - Math.sin(t * Math.PI) * arcHeight;
    const vx = world.hookPos.x - prevX;
    const vy = world.hookPos.y - prevY;
    if (Math.abs(vx) + Math.abs(vy) > 0.1) {
      world.hookAngle = Math.atan2(vy, vx) - Math.PI * 0.5;
    }
    world.rodBend = (1 - t) * 0.26;

    if (t >= 1) {
      world.castState = 'waiting';
      world.hookPos.y = WATERLINE_Y + 18;
      world.hookAngle = 0;
      world.bobberY = WATERLINE_Y;
      addRipple(world, world.hookPos.x, WATERLINE_Y + 2, 54);
      addSplashBurst(world, world.hookPos.x, WATERLINE_Y, 10, 0.9);
      if (audio) audio.playSplash(0.85);
    }
    return;
  }

  if (world.castState === 'waiting') {
    const bait = getActiveBait(world);
    const bedLimitY = (spot.bedY || 650) - 20;
    world.rodBend += (0.08 - world.rodBend) * Math.min(1, dt * 6);
    world.bobberY = WATERLINE_Y + Math.sin(world.time * 3.4) * 2.2;
    world.isReeling = Boolean(input.isActionHeld);

    if (input.isActionHeld) {
      world.reelCrankAngle += dt * 10.5;
      world.hookPos.y = Math.max(WATERLINE_Y + 16, world.hookPos.y - 110 * dt);
      world.hookPos.x -= 85 * dt;
      world.hookAngle = -0.18;
      world.rodBend = 0.22;
      if (world.hookPos.x < tip.tipX + 62) {
        world.castState = 'idle';
        world.isReeling = false;
        world.rodBend = 0;
      }
    } else {
      const sinkRate = bait.sinkSpeed * (spot.sinkMult || 1);
      world.hookPos.y = Math.min(bedLimitY, world.hookPos.y + sinkRate * dt);
      world.hookAngle = Math.sin(world.time * 2.2) * 0.05;
    }

    if (world.rng.next() < dt * 1.3) {
      addBubble(world, world.hookPos.x, world.hookPos.y);
    }
    return;
  }

  if (world.castState === 'bite') {
    world.isReeling = false;
    world.biteTimer -= dt;
    world.bobberY = WATERLINE_Y + 12 + Math.sin(world.time * 28) * 4;
    world.rodBend = 0.46 + Math.sin(world.time * 22) * 0.12;
    if (world.biteFish) {
      const mouth = getFishMouthPos(world.biteFish, 0, world.biteFish.scale);
      world.hookPos.x = mouth.x;
      world.hookPos.y = mouth.y;
      world.hookAngle = world.biteFish.facing > 0 ? -0.35 : 0.35;
    }
    if (world.biteTimer <= 0) {
      if (world.biteFish) {
        world.biteFish.state = 'flee';
        world.biteFish.vx = (world.biteFish.x > 650 ? 1 : -1) * 220;
      }
      world.biteFish = null;
      world.castState = 'waiting';
      world.statusBanner = 'Missed the strike! The fish slipped away.';
      world.statusBannerTimer = 2.0;
    }
    return;
  }

  if (world.castState === 'fighting') {
    updateFightingState(world, dt, input, audio);
    return;
  }

  if (world.castState === 'caught') {
    world.isReeling = false;
    world.caughtTimer -= dt;
    world.rodBend += (0 - world.rodBend) * Math.min(1, dt * 6);
    world.hookPos.x = tip.tipX;
    world.hookPos.y = tip.tipY + 24;
    world.hookAngle = 0;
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

  const spot = getCurrentSpot(world);
  const rod = getActiveRod(world);
  const tip = getAnglerRodTip(world);
  const sp = fish.species;
  const meta = RARITY_META[sp.rarity] || RARITY_META.common;

  // Alternate between calm reeling windows and aggressive thrash/escape bursts
  world.moodTimer -= dt;
  if (world.moodTimer <= 0) {
    if (world.fishMood === 'calm') {
      world.fishMood = 'thrash';
      world.moodTimer = sp.thrashDuration * world.rng.range(0.84, 1.2);
      world.surgeTimer = 0.25;
      addSplashBurst(world, fish.x, Math.min(fish.y, WATERLINE_Y + 18), 7, 1.0);
    } else {
      world.fishMood = 'calm';
      world.moodTimer = sp.thrashFreq * world.rng.range(0.82, 1.18);
    }
  }

  const safeWidth = getEffectiveSafeZoneWidth(rod, sp.rarity);
  const safeHalf = safeWidth * 0.5;
  const inSafeZone = Math.abs(world.lineTension - 0.5) <= safeHalf;
  const reeling = Boolean(input.isActionHeld);
  world.isReeling = reeling;
  if (reeling) {
    world.reelCrankAngle += dt * 15.5;
  }

  if (world.fishMood === 'thrash') {
    // Rarer fish trigger sharp tension surges and darting escape runs
    world.surgeTimer -= dt;
    if (world.surgeTimer <= 0 && meta.surgeFreq > 0) {
      world.surgeTimer = (1 / meta.surgeFreq) * world.rng.range(0.75, 1.25);
      const kick = meta.surgePower * rod.tensionDamping;
      if (reeling) {
        world.lineTension += kick * 0.85;
      } else {
        // When letting go properly, surges buck the needle visibly without exceeding safe slack-drag limits
        world.lineTension = Math.min(0.82, world.lineTension + kick * 0.42);
      }
      world.surgeFlashTimer = 0.28;
      addSplashBurst(world, fish.x, WATERLINE_Y + 4, 5, 0.95);
    }

    if (reeling) {
      world.lineTension += ((0.56 + meta.surgePower * 1.1) * sp.fightStrength * rod.tensionDamping) * dt;
      world.reelProgress += 0.022 * rod.reelPower * dt;
    } else {
      // Line settles toward natural drag resistance while the fish pulls outward (never false-slacks!)
      const dragRest = meta.thrashRestTension;
      world.lineTension += (dragRest - world.lineTension) * Math.min(1, dt * 2.4);
      const escapeLoss = (meta.escapePull * sp.fightStrength) / Math.pow(rod.reelPower, 0.6);
      world.reelProgress -= escapeLoss * dt;
    }

    if (world.rng.next() < dt * 6.5) {
      addSplashBurst(world, fish.x, Math.max(WATERLINE_Y, fish.y - 10), 2, 0.75);
      addRipple(world, fish.x, WATERLINE_Y + 2, 48, 'rgba(255, 160, 110, 0.85)');
    }
  } else {
    if (reeling) {
      const zoneBonus = inSafeZone ? 1.44 : 0.88;
      world.lineTension += (0.24 * sp.fightStrength * rod.tensionDamping) * dt;
      world.reelProgress += ((0.26 * rod.reelPower * zoneBonus) / Math.pow(sp.fightStrength, 0.56)) * dt;
    } else {
      world.lineTension -= 0.36 * dt;
      world.reelProgress -= 0.014 * dt;
    }
  }

  world.lineTension = Math.max(0, Math.min(1.06, world.lineTension));
  world.reelProgress = Math.max(0, Math.min(1, world.reelProgress));
  world.rodBend = 0.34 + world.lineTension * 0.72;

  if (reeling && audio) {
    world.reelSoundCooldown -= dt;
    if (world.reelSoundCooldown <= 0) {
      audio.playReelTick(world.lineTension);
      world.reelSoundCooldown = 0.11;
    }
  }

  // Move fish across the lake according to reelProgress, with deeper dives in Glass Trench
  const startFightX = Math.max(480, world.castTargetX);
  const escapeJitter = world.fishMood === 'thrash' ? Math.sin(world.time * 14) * (6 + meta.tier * 3) : 0;
  const desiredX = startFightX - (startFightX - (tip.tipX + 118)) * world.reelProgress + escapeJitter;
  const maxDive = spot.id === 'trench' ? 185 : spot.id === 'lily_bay' ? 105 : 135;
  const desiredY =
    WATERLINE_Y +
    maxDive * (1 - world.reelProgress * 0.88) +
    (world.fishMood === 'thrash' ? Math.sin(world.time * 21) * 18 : Math.sin(world.time * 6) * 7);

  fish.x += (desiredX - fish.x) * Math.min(1, dt * 4.6);
  fish.y += (Math.min((spot.bedY || 650) - 22, Math.max(WATERLINE_Y + 14, desiredY)) - fish.y) * Math.min(1, dt * 4.6);
  fish.facing = world.fishMood === 'thrash' ? 1 : -1;
  fish.swimPhase += dt * (world.fishMood === 'thrash' ? 26 : 11);

  const tilt = getHookedFishTilt(world, fish);
  const mouth = getFishMouthPos(fish, tilt, fish.scale * 1.24);
  world.hookPos.x = mouth.x;
  world.hookPos.y = mouth.y;
  world.hookAngle = Math.atan2(mouth.y - tip.tipY, mouth.x - tip.tipX) - Math.PI * 0.5;

  if (world.rng.next() < dt * 8) {
    addBubble(world, fish.x, fish.y);
  }

  // Check for line snap or slack escape
  if (world.lineTension >= 0.99) {
    world.overTensionTimer += dt;
    if (world.overTensionTimer >= 0.4) {
      loseActiveFish(world, audio, 'Line snapped! Release when the fish thrashes or surges.');
      return;
    }
  } else {
    world.overTensionTimer = Math.max(0, world.overTensionTimer - dt * 1.6);
  }

  if (world.fishMood === 'calm' && world.lineTension <= 0.04) {
    world.slackTimer += dt;
    if (world.slackTimer >= 1.45) {
      loseActiveFish(world, audio, 'Line went too slack — the fish threw the hook!');
      return;
    }
  } else {
    world.slackTimer = Math.max(0, world.slackTimer - dt * 2.2);
  }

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
  world.isReeling = false;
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
    speciesId: sp.id, name: sp.name, rarity: sp.rarity,
    lengthCm: fish.lengthCm, weightKg: fish.weightKg, value: fish.value,
    clock: world.clockMinutes, spotName: getCurrentSpot(world).name, isNewRecord,
  };

  world.basket.push(catchEntry);
  world.dayLog.unshift(catchEntry);
  world.lastCatch = catchEntry;
  world.caughtTimer = 2.6;
  world.castState = 'caught';
  world.isReeling = false;
  world.activeFish = null;

  for (let i = 0; i < world.fishes.length; i++) {
    if (world.fishes[i].id === fish.id) {
      world.fishes[i] = spawnLakeFish(world, false);
      break;
    }
  }

  addSplashBurst(world, fish.x, WATERLINE_Y, 18, 1.4);
  addRipple(world, fish.x, WATERLINE_Y + 2, 85, 'rgba(255, 224, 120, 0.95)');
  if (audio) audio.playCatchFanfare(sp.rarity);
}

function updateFishes(world, dt, audio) {
  const spot = getCurrentSpot(world);
  const bait = getActiveBait(world);
  const canAttract = !world.activePanel && world.castState === 'waiting' && !world.biteFish;
  let alreadyApproaching = false;
  for (let i = 0; i < world.fishes.length; i++) {
    const st = world.fishes[i].state;
    if (st === 'approach' || st === 'nibble') {
      alreadyApproaching = true;
      break;
    }
  }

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
      if (Math.hypot(dx, dy) < bait.attractRadius) {
        fish.state = 'approach';
        fish.interestTimer = 0;
        alreadyApproaching = true;
      }
    }

    if (fish.state === 'approach' || fish.state === 'nibble') {
      if (world.activePanel) continue;
      if (world.castState !== 'waiting' && world.castState !== 'bite') {
        fish.state = 'cruise';
        continue;
      }
      if (world.castState === 'bite' && world.biteFish === fish) continue;

      const dx = world.hookPos.x - fish.x;
      const dy = world.hookPos.y - fish.y;
      const dist = Math.hypot(dx, dy);
      fish.facing = dx >= 0 ? 1 : -1;

      if (dist > 25) {
        const pullSpeed = fish.species.speed * (spot.id === 'lily_bay' ? 1.62 : 1.45);
        fish.x += (dx / dist) * pullSpeed * dt;
        fish.y += (dy / dist) * pullSpeed * dt;
      } else {
        fish.state = 'nibble';
        fish.interestTimer += dt;
        const nibbleInterval = spot.id === 'lily_bay' ? 0.46 : 0.55;
        if (fish.interestTimer >= nibbleInterval) {
          fish.interestTimer = 0;
          fish.nibbleCount += 1;
          addRipple(world, world.hookPos.x, WATERLINE_Y + 2, 34);
          if (fish.nibbleCount > fish.targetNibbles) {
            world.castState = 'bite';
            world.biteFish = fish;
            world.biteMaxTime = spot.biteWindowSec || 1.28;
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

    // Distinct spot patrol behavior:
    // Lily Pad Bay ambush predators stalk in bursts; Glass Trench dwellers make deep vertical glides.
    let speedMod = 1;
    let verticalWave = 9;
    if (spot.id === 'lily_bay') {
      speedMod = 0.65 + 0.65 * Math.max(0, Math.sin(world.time * 1.9 + fish.id * 0.01));
      verticalWave = 6;
    } else if (spot.id === 'trench') {
      verticalWave = 16;
    }

    fish.x += fish.vx * speedMod * dt;
    const minY = WATERLINE_Y + 26;
    const maxY = (spot.bedY || 650) - 20;
    fish.y = Math.max(minY, Math.min(maxY, fish.homeY + Math.sin(world.time * 1.4 + fish.id * 0.001) * verticalWave));
    fish.facing = fish.vx >= 0 ? 1 : -1;

    if (fish.x < 305 && fish.vx < 0) {
      fish.vx = Math.abs(fish.vx);
    } else if (fish.x > VIEW_WIDTH - 65 && fish.vx > 0) {
      fish.vx = -Math.abs(fish.vx);
    }
  }
}
