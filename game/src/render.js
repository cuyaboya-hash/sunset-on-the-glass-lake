// Main world renderer for Sunset on the Glass Lake: smooth 15:00-19:00 sunset sky, realistic sun reflection that fades
// at horizon, three distinct fishing spots, procedural animated angler, proper barbed J-hook, and tier-scaled HUD.

import {
  BAITS,
  DAY_END_MINUTES,
  DAY_START_MINUTES,
  RARITY_META,
  SPOTS,
  SPOT_SWITCH_COOLDOWN_SEC,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  WATERLINE_Y,
  formatClock,
  getEffectiveSafeZoneWidth,
  getPhaseForMinutes,
  sampleAtmosphere,
} from './config.js';
import { drawSpeciesFish } from './fishDraw.js';
import { getActiveBait, getActiveBoat, getActiveRod, getBasketSellValue, isSpotUnlocked } from './shop.js';
import { drawActiveOverlay, drawCatchPopup, drawRoundedBox, registerButton } from './uiPanels.js';
import { getAnglerPose, getCurrentSpot, getHookedFishTilt } from './world.js';

// Module-level static geometry tables (zero per-frame array allocations)
const CLOUDS = [
  { x: 240, y: 124, w: 190, h: 24 },
  { x: 520, y: 108, w: 235, h: 28 },
  { x: 965, y: 134, w: 220, h: 26 },
  { x: 1120, y: 184, w: 170, h: 20 },
];

const PIER_FAR_PEAKS = [
  [0, 276], [150, 226], [300, 264], [470, 202], [635, 256],
  [795, 228], [965, 196], [1135, 242], [1280, 218], [1280, WATERLINE_Y],
];
const PIER_MID_PEAKS = [
  [0, 304], [185, 264], [365, 294], [555, 256], [740, 296],
  [930, 268], [1110, 250], [1280, 286], [1280, WATERLINE_Y],
];
const PIER_TREES = [34, 72, 146, 182, 1138, 1186, 1236];
const PIER_PILINGS = [42, 118, 194, 256];
const PIER_WEEDS = [340, 372, 520, 552, 748, 778, 968, 1165];

const BAY_FAR_PEAKS = [
  [0, 286], [175, 254], [370, 274], [560, 238], [760, 246],
  [950, 228], [1120, 258], [1280, 244], [1280, WATERLINE_Y],
];
const BAY_MID_PEAKS = [
  [0, 312], [210, 286], [420, 304], [640, 282], [855, 296],
  [1055, 278], [1280, 298], [1280, WATERLINE_Y],
];
const BAY_REEDS_LEFT = [18, 34, 52, 70, 92, 114, 136, 158, 178];
const BAY_REEDS_RIGHT = [1082, 1106, 1132, 1156, 1184, 1210, 1236, 1260];
const BAY_PADS = [395, 472, 560, 728, 815, 965, 1052];
const BAY_WEEDS = [318, 346, 430, 495, 535, 675, 760, 852, 930, 1010, 1110, 1185];

const TRENCH_FAR_PEAKS = [
  [0, 246], [125, 174], [250, 238], [410, 162], [565, 234],
  [715, 184], [855, 224], [1015, 158], [1165, 218], [1280, 182], [1280, WATERLINE_Y],
];
const TRENCH_MID_PEAKS = [
  [0, 288], [155, 232], [315, 282], [495, 228], [670, 286],
  [840, 248], [1020, 224], [1180, 266], [1280, 242], [1280, WATERLINE_Y],
];
const TRENCH_CRYSTALS = [368, 520, 695, 875, 1035, 1165];
const TRENCH_CORALS = [330, 455, 612, 790, 955, 1105];
const TRENCH_ROCKS = [305, 565, 815, 1020];

// Reusable offscreen backdrop cache so full-screen sky/water/sunbeam gradients only re-bake when clock/spot shifts
const bgCache = { canvas: null, ctx: null, spotId: '', clockBucket: -1 };

function ensureBackdropCanvas() {
  if (!bgCache.canvas && typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = VIEW_WIDTH;
    c.height = VIEW_HEIGHT;
    bgCache.canvas = c;
    bgCache.ctx = c.getContext('2d', { alpha: false });
  }
  return bgCache.ctx;
}

function fillPoly(ctx, pts, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
}

function vGrad(ctx, y0, y1, c0, c1) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, c0);
  g.addColorStop(1, c1);
  return g;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function getSunState(dayProgress, spot) {
  const sunX = 875 - dayProgress * 95;
  const sunY = 120 + dayProgress * 198;
  const sunRadius = 43;
  const ridgeY = spot.id === 'lily_bay' ? 243 : spot.id === 'trench' ? 220 : 228;
  const visibility = 1 - smoothstep(ridgeY - sunRadius * 0.45, ridgeY + sunRadius * 0.65, sunY);
  const afterglow = 1 - smoothstep(ridgeY, ridgeY + sunRadius * 1.9, sunY);
  return { sunX, sunY, sunRadius, ridgeY, visibility, afterglow };
}

function renderStaticBackdropPass(bctx, spot, dayProgress, atm, sun) {
  drawStaticSkyAndSun(bctx, atm, dayProgress, sun);
  drawStaticSpotLandforms(bctx, spot, dayProgress, atm);
  drawStaticWaterBase(bctx, atm, spot, sun);
  drawStaticUnderwaterBase(bctx, spot, dayProgress, atm, sun);
}

export function renderGame(ctx, world, input, audio) {
  world.uiRegions.length = 0;

  const phase = getPhaseForMinutes(world.clockMinutes);
  const atm = sampleAtmosphere(world.clockMinutes);
  const span = DAY_END_MINUTES - DAY_START_MINUTES;
  const dayProgress = Math.max(0, Math.min(1, (world.clockMinutes - DAY_START_MINUTES) / span));
  const spot = getCurrentSpot(world);
  const sun = getSunState(dayProgress, spot);

  const bctx = ensureBackdropCanvas();
  const clockBucket = world.frozenShot ? -1 : Math.round(world.clockMinutes * 7);
  if (bctx) {
    if (world.frozenShot || bgCache.spotId !== spot.id || bgCache.clockBucket !== clockBucket) {
      renderStaticBackdropPass(bctx, spot, dayProgress, atm, sun);
      bgCache.spotId = spot.id;
      bgCache.clockBucket = clockBucket;
    }
    ctx.drawImage(bgCache.canvas, 0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  } else {
    renderStaticBackdropPass(ctx, spot, dayProgress, atm, sun);
  }

  drawDynamicSkyAndShore(ctx, world, spot, dayProgress, atm);
  drawDistantBirds(ctx, world);
  drawDynamicWaterSurface(ctx, world, atm, sun);
  drawDynamicUnderwaterFlora(ctx, world, spot);
  drawSwimmingFishes(ctx, world);
  drawPierOrBoatAndAngler(ctx, world, spot, dayProgress);
  drawFishingLineAndRig(ctx, world);
  drawWaterEffects(ctx, world);

  if (spot.id === 'lily_bay') drawDragonflies(ctx, world, dayProgress);
  drawFireflies(ctx, world, dayProgress);

  if (!world.activePanel) {
    drawChargeMeter(ctx, world);
    drawStrikeIndicator(ctx, world);
    drawTensionHud(ctx, world);
    drawCatchPopup(ctx, world);
  }

  drawTopHud(ctx, world, input, audio, phase, spot);
  if (!world.activePanel) {
    drawBottomDock(ctx, world, input);
    drawStatusBanner(ctx, world);
  }
  drawActiveOverlay(ctx, world, input);
}

function drawStaticSkyAndSun(ctx, atm, dayProgress, sun) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, WATERLINE_Y);
  skyGrad.addColorStop(0, atm.skyTop);
  skyGrad.addColorStop(0.56, atm.skyMid);
  skyGrad.addColorStop(1, atm.skyHorizon);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, VIEW_WIDTH, WATERLINE_Y + 2);

  if (sun.afterglow > 0.01) {
    const haloR = sun.sunRadius * 5.2;
    const halo = ctx.createRadialGradient(sun.sunX, sun.sunY, sun.sunRadius * 0.25, sun.sunX, sun.sunY, haloR);
    halo.addColorStop(0, `rgba(${atm.sunRgb}, ${(0.82 * sun.afterglow).toFixed(3)})`);
    halo.addColorStop(0.28, `rgba(${atm.sunRgb}, ${(0.42 * sun.afterglow).toFixed(3)})`);
    halo.addColorStop(0.62, `rgba(232, 96, 84, ${(0.16 * sun.afterglow).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(232, 96, 84, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(Math.max(0, sun.sunX - haloR), 0, Math.min(VIEW_WIDTH, haloR * 2), WATERLINE_Y + 2);
  }

  if (sun.visibility > 0.005) {
    const diskGrad = ctx.createLinearGradient(sun.sunX, sun.sunY - sun.sunRadius, sun.sunX, sun.sunY + sun.sunRadius);
    diskGrad.addColorStop(0, '#fff9d6');
    diskGrad.addColorStop(0.6, dayProgress < 0.38 ? '#ffe082' : '#ffbc54');
    diskGrad.addColorStop(1, dayProgress < 0.38 ? '#ffb74d' : '#ff7547');
    ctx.save();
    ctx.globalAlpha = Math.min(1, sun.visibility * 1.15);
    ctx.fillStyle = diskGrad;
    ctx.beginPath();
    ctx.arc(sun.sunX, sun.sunY, sun.sunRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawDynamicSkyAndShore(ctx, world, spot, dayProgress, atm) {
  const starAlpha = Math.max(0, (dayProgress - 0.52) * 1.85);
  if (starAlpha > 0.015) {
    ctx.save();
    for (let i = 0; i < 30; i++) {
      const sx = ((i * 197) % (VIEW_WIDTH - 60)) + 30;
      const sy = 74 + ((i * 73) % 124);
      if (sy > 176) continue;
      const twinkle = 0.55 + Math.sin(world.time * 2.1 + i) * 0.45;
      ctx.fillStyle = `rgba(255, 245, 224, ${(Math.min(1, starAlpha) * twinkle * 0.82).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 1.7 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.fillStyle =
    dayProgress < 0.35
      ? `rgba(255, 250, 240, ${(0.28 + dayProgress * 0.16).toFixed(2)})`
      : `rgba(${atm.sunRgb}, ${(0.22 - dayProgress * 0.06).toFixed(2)})`;
  for (let idx = 0; idx < CLOUDS.length; idx++) {
    const c = CLOUDS[idx];
    if (c.y > 165 && spot.id === 'trench') continue;
    const drift = ((world.time * (3.6 + idx * 0.9) + c.x) % (VIEW_WIDTH + 280)) - 140;
    ctx.beginPath();
    ctx.ellipse(drift, c.y, c.w * 0.5, c.h * 0.5, 0, 0, Math.PI * 2);
    ctx.ellipse(drift - c.w * 0.25, c.y + 5, c.w * 0.34, c.h * 0.4, 0, 0, Math.PI * 2);
    ctx.ellipse(drift + c.w * 0.27, c.y + 4, c.w * 0.32, c.h * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (spot.id === 'lily_bay') {
    drawCattailBank(ctx, world, BAY_REEDS_LEFT, 1);
    drawCattailBank(ctx, world, BAY_REEDS_RIGHT, -1);
  }
}

function fillRidgePolygon(ctx, peaks, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WATERLINE_Y);
  for (let i = 0; i < peaks.length; i++) ctx.lineTo(peaks[i][0], peaks[i][1]);
  ctx.closePath();
  ctx.fill();
}

function drawStaticSpotLandforms(ctx, spot, dayProgress, atm) {
  if (spot.id === 'pier') {
    const farCol = dayProgress > 0.72 ? '#2c1e44' : dayProgress < 0.32 ? '#4d658c' : '#573560';
    const midCol = dayProgress > 0.72 ? '#1d1533' : dayProgress < 0.32 ? '#314668' : '#382248';
    fillRidgePolygon(ctx, PIER_FAR_PEAKS, farCol);
    ctx.fillStyle = vGrad(ctx, 255, WATERLINE_Y, `rgba(${atm.sunRgb}, 0)`, `rgba(${atm.sunRgb}, ${(0.24 - dayProgress * 0.1).toFixed(3)})`);
    ctx.fillRect(0, 255, VIEW_WIDTH, WATERLINE_Y - 255);
    fillRidgePolygon(ctx, PIER_MID_PEAKS, midCol);

    ctx.fillStyle = '#181328';
    ctx.beginPath();
    ctx.moveTo(0, WATERLINE_Y);
    ctx.lineTo(0, 290);
    ctx.quadraticCurveTo(118, 282, 238, 316);
    ctx.lineTo(306, WATERLINE_Y);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(1045, WATERLINE_Y);
    ctx.quadraticCurveTo(1158, 296, 1280, 280);
    ctx.lineTo(1280, WATERLINE_Y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#130e20';
    ctx.fillRect(86, 272, 48, 30);
    fillPoly(ctx, [[78, 274], [110, 254], [142, 274]], '#130e20');
    ctx.fillStyle = dayProgress > 0.25 ? '#ffd478' : '#b89b6a';
    ctx.fillRect(102, 280, 7, 9);
    ctx.fillRect(113, 280, 7, 9);

    for (let i = 0; i < PIER_TREES.length; i++) {
      const tx = PIER_TREES[i];
      const h = 40 + (i % 3) * 14;
      const baseY = tx < 300 ? 300 : 298;
      fillPoly(ctx, [[tx, baseY - h], [tx - 15, baseY + 6], [tx + 15, baseY + 6]], '#110d20');
    }
    return;
  }

  if (spot.id === 'lily_bay') {
    const farCol = dayProgress > 0.72 ? '#232842' : dayProgress < 0.32 ? '#477078' : '#4a435e';
    const midCol = dayProgress > 0.72 ? '#162133' : dayProgress < 0.32 ? '#2b5254' : '#2c3246';
    fillRidgePolygon(ctx, BAY_FAR_PEAKS, farCol);
    ctx.fillStyle = vGrad(ctx, 245, WATERLINE_Y, 'rgba(136, 224, 186, 0)', `rgba(136, 224, 186, ${(0.22 - dayProgress * 0.08).toFixed(3)})`);
    ctx.fillRect(0, 245, VIEW_WIDTH, WATERLINE_Y - 245);
    fillRidgePolygon(ctx, BAY_MID_PEAKS, midCol);

    ctx.fillStyle = '#142423';
    ctx.beginPath();
    ctx.moveTo(0, WATERLINE_Y);
    ctx.lineTo(0, 308);
    ctx.quadraticCurveTo(96, 304, 198, WATERLINE_Y);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(1055, WATERLINE_Y);
    ctx.quadraticCurveTo(1165, 304, 1280, 306);
    ctx.lineTo(1280, WATERLINE_Y);
    ctx.closePath();
    ctx.fill();
    return;
  }

  const farCol = dayProgress > 0.72 ? '#1e1c42' : dayProgress < 0.32 ? '#3b5888' : '#443264';
  const midCol = dayProgress > 0.72 ? '#13132e' : dayProgress < 0.32 ? '#263c64' : '#2a2046';
  fillRidgePolygon(ctx, TRENCH_FAR_PEAKS, farCol);
  ctx.fillStyle = vGrad(ctx, 238, WATERLINE_Y, 'rgba(124, 212, 255, 0)', `rgba(124, 212, 255, ${(0.2 - dayProgress * 0.06).toFixed(3)})`);
  ctx.fillRect(0, 238, VIEW_WIDTH, WATERLINE_Y - 238);
  fillRidgePolygon(ctx, TRENCH_MID_PEAKS, midCol);

  fillPoly(ctx, [[0, WATERLINE_Y], [0, 206], [54, 218], [92, 268], [138, 282], [174, WATERLINE_Y]], '#14172e');
  fillPoly(ctx, [[1088, WATERLINE_Y], [1124, 274], [1176, 258], [1222, 198], [1280, 188], [1280, WATERLINE_Y]], '#14172e');

  ctx.strokeStyle = 'rgba(124, 222, 255, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(36, 236);
  ctx.lineTo(52, 276);
  ctx.lineTo(44, 312);
  ctx.moveTo(1218, 224);
  ctx.lineTo(1196, 268);
  ctx.lineTo(1208, 308);
  ctx.stroke();
}

function drawCattailBank(ctx, world, xs, side) {
  ctx.save();
  for (let i = 0; i < xs.length; i++) {
    const rx = xs[i];
    const h = 38 + (i % 3) * 14;
    const sway = Math.sin(world.time * 1.9 + i * 0.8) * 4 * side;
    ctx.strokeStyle = '#172b24';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(rx, WATERLINE_Y + 4);
    ctx.quadraticCurveTo(rx + sway * 0.5, WATERLINE_Y - h * 0.5, rx + sway, WATERLINE_Y - h);
    ctx.stroke();

    if (i % 2 === 0) {
      ctx.strokeStyle = '#3d261c';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rx + sway * 0.72, WATERLINE_Y - h * 0.68);
      ctx.lineTo(rx + sway * 0.9, WATERLINE_Y - h * 0.86);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawDistantBirds(ctx, world) {
  ctx.save();
  ctx.strokeStyle = 'rgba(28, 18, 42, 0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < world.birds.length; i++) {
    const b = world.birds[i];
    const flap = Math.sin(b.wingPhase) * 5 * b.scale;
    const span = 11 * b.scale;
    ctx.beginPath();
    ctx.moveTo(b.x - span, b.y + flap);
    ctx.quadraticCurveTo(b.x - span * 0.4, b.y - 4 * b.scale, b.x, b.y);
    ctx.quadraticCurveTo(b.x + span * 0.4, b.y - 4 * b.scale, b.x + span, b.y + flap);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStaticWaterBase(ctx, atm, spot, sun) {
  const waterGrad = ctx.createLinearGradient(0, WATERLINE_Y, 0, VIEW_HEIGHT);
  waterGrad.addColorStop(0, atm.waterSurface);
  waterGrad.addColorStop(0.22, atm.waterMid);
  waterGrad.addColorStop(1, atm.waterDeep);
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, WATERLINE_Y, VIEW_WIDTH, VIEW_HEIGHT - WATERLINE_Y);

  ctx.fillStyle = spot.waterTint;
  ctx.fillRect(0, WATERLINE_Y + 14, VIEW_WIDTH, VIEW_HEIGHT - WATERLINE_Y - 14);

  const seamAlpha = 0.08 + 0.18 * sun.afterglow;
  ctx.fillStyle = vGrad(ctx, WATERLINE_Y - 1, WATERLINE_Y + 6, `rgba(${atm.sunRgb}, ${seamAlpha.toFixed(3)})`, `rgba(${atm.sunRgb}, 0)`);
  ctx.fillRect(0, WATERLINE_Y - 1, VIEW_WIDTH, 7);

  if (sun.visibility > 0.01) {
    ctx.save();
    ctx.translate(sun.sunX, WATERLINE_Y + 4);
    ctx.scale(2.05, 0.56);
    const glowR = 115;
    const reflGrad = ctx.createRadialGradient(0, 0, 4, 0, 22, glowR);
    reflGrad.addColorStop(0, `rgba(${atm.sunRgb}, ${(0.42 * sun.visibility).toFixed(3)})`);
    reflGrad.addColorStop(0.45, `rgba(${atm.sunRgb}, ${(0.18 * sun.visibility).toFixed(3)})`);
    reflGrad.addColorStop(1, `rgba(${atm.sunRgb}, 0)`);
    ctx.fillStyle = reflGrad;
    ctx.beginPath();
    ctx.arc(0, 14, glowR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawDynamicWaterSurface(ctx, world, atm, sun) {
  ctx.save();
  if (sun.visibility > 0.01) {
    ctx.lineCap = 'round';
    for (let i = 0; i < 13; i++) {
      const alpha = 0.52 * sun.visibility * (1 - i / 13.5);
      if (alpha <= 0.012) continue;
      const ry = WATERLINE_Y + 3 + i * 5.6;
      const halfW = Math.max(5, (48 - i * 2.9) * (0.55 + 0.45 * sun.visibility) + Math.sin(world.time * 2.5 + i * 1.3) * 6);
      const offset = Math.sin(world.time * 1.85 + i * 0.9) * (7 + i * 0.65);
      ctx.strokeStyle = `rgba(${atm.sunRgb}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 2.1 - i * 0.08;
      ctx.beginPath();
      ctx.moveTo(sun.sunX + offset - halfW, ry);
      ctx.lineTo(sun.sunX + offset + halfW, ry);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = `rgba(220, 232, 245, ${(0.08 + 0.07 * sun.afterglow).toFixed(3)})`;
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 10; i++) {
    const rx = ((i * 163 + world.time * 12) % (VIEW_WIDTH - 120)) + 40;
    const ry = WATERLINE_Y + 10 + (i % 5) * 13;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 38 + (i % 3) * 16, ry);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStaticUnderwaterBase(ctx, spot, dayProgress, atm, sun) {
  const bedY = spot.bedY || 650;
  ctx.save();

  if (sun.visibility > 0.02) {
    const rayAlpha = (spot.id === 'trench' ? 0.11 : 0.09) * sun.visibility;
    const slant = -70 - dayProgress * 45;
    for (let i = -2; i <= 2; i++) {
      const rx = sun.sunX + i * 115 - 60;
      const grad = ctx.createLinearGradient(rx, WATERLINE_Y, rx + slant, bedY);
      grad.addColorStop(0, `rgba(${atm.sunRgb}, ${rayAlpha.toFixed(3)})`);
      grad.addColorStop(1, `rgba(${atm.sunRgb}, 0)`);
      fillPoly(ctx, [[rx, WATERLINE_Y + 2], [rx + 48, WATERLINE_Y + 2], [rx + 48 + slant * 1.15, bedY], [rx + slant * 0.85, bedY]], grad);
    }
  }

  if (spot.id === 'pier') {
    ctx.fillStyle = vGrad(ctx, bedY - 30, VIEW_HEIGHT, '#23383f', '#0c171e');
    ctx.beginPath();
    ctx.moveTo(0, VIEW_HEIGHT);
    ctx.lineTo(0, 448);
    ctx.quadraticCurveTo(155, 472, 295, bedY - 10);
    for (let x = 320; x <= VIEW_WIDTH; x += 80) {
      ctx.lineTo(x, bedY + Math.sin(x * 0.016) * 8 + Math.cos(x * 0.03) * 4);
    }
    ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(48, 72, 82, 0.55)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.ellipse(330 + i * 135, bedY + 6, 18 + (i % 3) * 6, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spot.id === 'lily_bay') {
    const bedGrad = ctx.createLinearGradient(0, bedY - 18, 0, VIEW_HEIGHT);
    bedGrad.addColorStop(0, '#1f4236');
    bedGrad.addColorStop(0.45, '#132a24');
    bedGrad.addColorStop(1, '#091513');
    ctx.fillStyle = bedGrad;
    ctx.beginPath();
    ctx.moveTo(0, VIEW_HEIGHT);
    ctx.lineTo(0, bedY - 24);
    for (let x = 0; x <= VIEW_WIDTH; x += 64) {
      ctx.lineTo(x, bedY + Math.sin(x * 0.02) * 9 + Math.cos(x * 0.045) * 4);
    }
    ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#2d241c';
    ctx.strokeStyle = 'rgba(72, 134, 96, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(575, bedY + 4);
    ctx.quadraticCurveTo(655, bedY - 22, 748, bedY - 6);
    ctx.lineTo(758, bedY - 22);
    ctx.lineTo(740, bedY + 10);
    ctx.lineTo(572, bedY + 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    fillPoly(ctx, [[0, WATERLINE_Y + 12], [155, WATERLINE_Y + 12], [220, 465], [295, 585], [335, bedY], [0, VIEW_HEIGHT]], '#0e1d36');
    fillPoly(ctx, [[VIEW_WIDTH, WATERLINE_Y + 12], [1110, WATERLINE_Y + 12], [1060, 488], [1005, 605], [965, bedY], [VIEW_WIDTH, VIEW_HEIGHT]], '#0e1d36');

    ctx.fillStyle = vGrad(ctx, bedY - 26, VIEW_HEIGHT, '#132544', '#060d1c');
    ctx.beginPath();
    ctx.moveTo(0, VIEW_HEIGHT);
    ctx.lineTo(0, bedY - 12);
    for (let x = 0; x <= VIEW_WIDTH; x += 72) {
      ctx.lineTo(x, bedY + Math.sin(x * 0.025) * 12 + Math.cos(x * 0.05) * 6);
    }
    ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < TRENCH_ROCKS.length; i++) {
      const rx = TRENCH_ROCKS[i];
      const rh = 32 + (i % 2) * 16;
      fillPoly(ctx, [[rx - 34, bedY + 10], [rx - 14, bedY - rh], [rx + 12, bedY - rh * 0.78], [rx + 36, bedY + 10]], '#182d4f');
    }

    for (let idx = 0; idx < TRENCH_CRYSTALS.length; idx++) {
      const cx = TRENCH_CRYSTALS[idx];
      const ch = 44 + (idx % 3) * 15;
      const col = idx % 2 === 0 ? 'rgba(110, 222, 255, 0.32)' : 'rgba(176, 142, 255, 0.28)';
      fillPoly(ctx, [[cx - 14, bedY + 8], [cx - 2, bedY - ch], [cx + 13, bedY + 8]], col);
      fillPoly(ctx, [[cx - 2, bedY - ch], [cx + 4, bedY + 8], [cx + 13, bedY + 8]], 'rgba(220, 248, 255, 0.22)');
    }
  }
  ctx.restore();
}

function drawDynamicUnderwaterFlora(ctx, world, spot) {
  const bedY = spot.bedY || 650;
  ctx.save();

  if (spot.id === 'pier') {
    ctx.strokeStyle = 'rgba(44, 112, 106, 0.56)';
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    for (let i = 0; i < PIER_WEEDS.length; i++) {
      const wx = PIER_WEEDS[i];
      const h = 44 + (i % 3) * 18;
      const sway = Math.sin(world.time * 1.7 + i) * 9;
      ctx.beginPath();
      ctx.moveTo(wx, bedY + 6);
      ctx.quadraticCurveTo(wx + sway * 0.5, bedY - h * 0.5, wx + sway, bedY - h);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (spot.id === 'lily_bay') {
    ctx.lineCap = 'round';
    for (let i = 0; i < BAY_WEEDS.length; i++) {
      const wx = BAY_WEEDS[i];
      const h = 62 + (i % 4) * 22;
      const sway = Math.sin(world.time * 1.9 + i * 0.7) * 11;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(54, 146, 104, 0.7)' : 'rgba(38, 114, 82, 0.62)';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(wx, bedY + 8);
      ctx.quadraticCurveTo(wx + sway * 0.55, bedY - h * 0.5, wx + sway, bedY - h);
      ctx.stroke();
    }

    for (let idx = 0; idx < BAY_PADS.length; idx++) {
      const px = BAY_PADS[idx];
      const bob = Math.sin(world.time * 2.0 + idx * 1.1) * 1.8;
      const py = WATERLINE_Y + 3 + (idx % 2) * 2.5 + bob;

      ctx.strokeStyle = 'rgba(42, 112, 80, 0.5)';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(px, py + 2);
      ctx.quadraticCurveTo(px + (idx % 2 === 0 ? 14 : -14), (py + bedY) * 0.5, px - 6, bedY + 4);
      ctx.stroke();

      ctx.fillStyle = 'rgba(8, 28, 22, 0.36)';
      ctx.beginPath();
      ctx.ellipse(px, py + 4, 29, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = idx % 2 === 0 ? '#2f8a5e' : '#3ba06d';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.ellipse(px, py, 28, 7, 0, 0.22, Math.PI * 1.92);
      ctx.closePath();
      ctx.fill();

      if (idx % 3 !== 1) {
        ctx.fillStyle = idx % 2 === 0 ? '#f47ca8' : '#f8bfd2';
        ctx.beginPath();
        ctx.ellipse(px - 7, py - 4, 5, 9, -0.45, 0, Math.PI * 2);
        ctx.ellipse(px + 7, py - 4, 5, 9, 0.45, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = idx % 2 === 0 ? '#fba6c4' : '#ffe8ef';
        ctx.beginPath();
        ctx.moveTo(px - 6, py - 1);
        ctx.quadraticCurveTo(px, py - 18, px + 6, py - 1);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffd65c';
        ctx.beginPath();
        ctx.arc(px, py - 3, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  ctx.lineCap = 'round';
  for (let idx = 0; idx < TRENCH_CORALS.length; idx++) {
    const kx = TRENCH_CORALS[idx];
    const ky = bedY + 2;
    const sway = Math.sin(world.time * 1.4 + idx) * 3;
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(255, 126, 178, 0.62)' : 'rgba(98, 238, 224, 0.58)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(kx, ky);
    ctx.lineTo(kx + sway, ky - 32);
    ctx.moveTo(kx + sway * 0.4, ky - 14);
    ctx.lineTo(kx - 14 + sway, ky - 28);
    ctx.moveTo(kx + sway * 0.6, ky - 18);
    ctx.lineTo(kx + 15 + sway, ky - 30);
    ctx.stroke();

    ctx.fillStyle = idx % 2 === 0 ? '#ffc2dc' : '#b8fff6';
    ctx.beginPath();
    ctx.arc(kx + sway, ky - 33, 3, 0, Math.PI * 2);
    ctx.arc(kx - 14 + sway, ky - 29, 2.6, 0, Math.PI * 2);
    ctx.arc(kx + 15 + sway, ky - 31, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < world.abyssMotes.length; i++) {
    const m = world.abyssMotes[i];
    const pulse = 0.35 + Math.sin(m.phase * 1.6) * 0.35;
    ctx.fillStyle = `rgba(138, 232, 255, ${pulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDragonflies(ctx, world, dayProgress) {
  ctx.save();
  ctx.globalAlpha = Math.max(0.25, 1 - dayProgress * 0.65);
  for (let i = 0; i < world.dragonflies.length; i++) {
    const df = world.dragonflies[i];
    const flutter = Math.sin(world.time * 42 + i * 1.7) * 4.5;
    ctx.save();
    ctx.translate(df.x, df.y);
    ctx.scale(df.facing, 1);

    ctx.fillStyle = 'rgba(220, 248, 255, 0.58)';
    ctx.beginPath();
    ctx.ellipse(2, -3 + flutter * 0.4, 8.5, 2.4, -0.35, 0, Math.PI * 2);
    ctx.ellipse(-1, -2 - flutter * 0.35, 7.5, 2.1, -0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = df.hue;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 1);
    ctx.lineTo(5, 0);
    ctx.stroke();

    ctx.fillStyle = '#132826';
    ctx.beginPath();
    ctx.arc(6.2, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawSwimmingFishes(ctx, world) {
  for (let i = 0; i < world.fishes.length; i++) {
    const fish = world.fishes[i];
    if (fish.x < -80 || fish.x > VIEW_WIDTH + 80) continue;
    const isHooked = world.activeFish === fish;
    drawSpeciesFish(ctx, fish.species, {
      x: fish.x,
      y: fish.y,
      scale: isHooked ? fish.scale * 1.24 : fish.scale,
      facing: fish.facing,
      angle: getHookedFishTilt(world, fish),
      swimPhase: fish.swimPhase,
      underwaterAlpha: isHooked ? 1 : 0.86,
      highlightGlow: isHooked || fish.species.rarity === 'legendary',
      struggleIntensity: isHooked && world.fishMood === 'thrash' ? 1 : 0,
    });
  }
}

function drawPierOrBoatAndAngler(ctx, world, spot, dayProgress) {
  const pose = getAnglerPose(world);
  ctx.save();

  if (spot.id === 'pier') {
    for (let i = 0; i < PIER_PILINGS.length; i++) {
      const px = PIER_PILINGS[i];
      ctx.fillStyle = '#2d1c17';
      ctx.fillRect(px - 8, 326, 16, 86);
      ctx.fillStyle = '#8d6844';
      ctx.fillRect(px - 9, 336, 18, 4);
      ctx.fillStyle = 'rgba(10, 14, 24, 0.34)';
      ctx.fillRect(px - 7, 412, 14, 50);
    }

    ctx.fillStyle = '#4e3123';
    ctx.fillRect(0, 316, 272, 18);
    ctx.fillStyle = '#6c4430';
    for (let x = 8; x < 264; x += 24) ctx.fillRect(x, 316, 19, 10);
    ctx.fillStyle = '#291711';
    ctx.fillRect(0, 332, 272, 6);

    ctx.fillStyle = '#382218';
    ctx.fillRect(244, 248, 8, 72);
    ctx.fillRect(244, 248, 22, 5);
    const lx = 263;
    const ly = 264;
    const gs = 0.55 + dayProgress * 0.45;
    const glow = ctx.createRadialGradient(lx, ly, 3, lx, ly, 60);
    glow.addColorStop(0, `rgba(255, 228, 130, ${(0.9 * gs).toFixed(2)})`);
    glow.addColorStop(0.38, `rgba(255, 166, 66, ${(0.36 * gs).toFixed(2)})`);
    glow.addColorStop(1, 'rgba(255, 166, 66, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe58f';
    ctx.fillRect(lx - 5, ly - 7, 10, 14);
    ctx.strokeStyle = '#26140c';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(lx - 5, ly - 7, 10, 14);

    ctx.fillStyle = '#6e472b';
    drawRoundedBox(ctx, 144, 294, 42, 22, 5);
    ctx.fill();
    ctx.strokeStyle = '#331d10';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (world.basket.length > 0) {
      ctx.fillStyle = '#e8c47a';
      ctx.beginPath();
      ctx.ellipse(160, 294, 11, 4.8, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#78b5cc';
      ctx.beginPath();
      ctx.ellipse(173, 295, 9, 4.2, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    drawWoodenBoat(ctx, 88, WATERLINE_Y + 6 + Math.sin(world.time * 1.9) * 2.2, 0.72, world.boatLevel);
  } else {
    drawWoodenBoat(ctx, spot.anglerX - 16, WATERLINE_Y + 4 + pose.boatBob, 1.06, world.boatLevel);
  }

  drawAnimatedAngler(ctx, world, spot, pose, dayProgress);
  ctx.restore();
}

function drawAnimatedAngler(ctx, world, spot, pose, dayProgress) {
  const {
    hipX, hipY, shoulderX, shoulderY, headX, headY, torsoLean, headNod,
    rodAngle, baseX, baseY, ctrlX, ctrlY, tipX, tipY, reelX, reelY, reelHandX, reelHandY,
  } = pose;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (spot.id !== 'pier') {
    ctx.fillStyle = '#2b1912';
    ctx.fillRect(hipX - 16, hipY - 1, 30, 5);
  }
  ctx.fillStyle = '#161126';
  ctx.strokeStyle = '#161126';
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  if (spot.id === 'pier') {
    ctx.moveTo(hipX - 5, hipY - 2);
    ctx.lineTo(hipX - 7, hipY + 12);
    ctx.moveTo(hipX + 5, hipY - 2);
    ctx.lineTo(hipX + 10, hipY + 12);
  } else {
    ctx.moveTo(hipX - 2, hipY - 1);
    ctx.lineTo(hipX + 14, hipY - 2);
    ctx.lineTo(hipX + 19, hipY + 6);
  }
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(hipX - 13, hipY + 2);
  ctx.lineTo(shoulderX - 11, shoulderY + 2);
  ctx.quadraticCurveTo(shoulderX, shoulderY - 8, shoulderX + 12, shoulderY + 3);
  ctx.lineTo(hipX + 13, hipY + 2);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle =
    spot.id === 'trench'
      ? 'rgba(130, 232, 255, 0.48)'
      : `rgba(255, 206, 128, ${(0.46 - dayProgress * 0.1).toFixed(2)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 11, shoulderY + 3);
  ctx.lineTo(hipX + 12, hipY + 1);
  ctx.stroke();
  ctx.strokeStyle = '#161126';

  const buttX = baseX - Math.cos(rodAngle) * 11;
  const buttY = baseY - Math.sin(rodAngle) * 11;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 3, shoulderY + 5);
  ctx.lineTo((shoulderX - 3 + buttX) * 0.5 - 5, (shoulderY + 5 + buttY) * 0.5 + 7);
  ctx.lineTo(buttX, buttY);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(headX, headY, 9.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(headX, headY - 4);
  ctx.rotate((torsoLean + headNod) * 0.85);
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(0, -15);
  ctx.lineTo(24, 0);
  ctx.quadraticCurveTo(0, 4, -24, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle =
    spot.id === 'trench'
      ? 'rgba(146, 236, 255, 0.62)'
      : `rgba(255, 206, 128, ${(0.62 - dayProgress * 0.14).toFixed(2)})`;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-22, -0.5);
  ctx.lineTo(0, -14.5);
  ctx.lineTo(23, -0.5);
  ctx.stroke();
  ctx.restore();

  const rod = getActiveRod(world);
  ctx.strokeStyle = rod.rodColor;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(buttX, buttY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();

  ctx.fillStyle = '#d8b46a';
  ctx.beginPath();
  ctx.arc(reelX, reelY, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff0c4';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(reelX, reelY);
  ctx.lineTo(reelHandX, reelHandY);
  ctx.stroke();

  ctx.strokeStyle = '#161126';
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  if (world.castState === 'caught') {
    const wave = Math.sin(world.time * 10) * 5;
    ctx.moveTo(shoulderX + 5, shoulderY + 4);
    ctx.lineTo(shoulderX + 18, shoulderY - 12);
    ctx.lineTo(shoulderX + 24 + wave * 0.4, shoulderY - 28 + wave * 0.2);
  } else {
    ctx.moveTo(shoulderX + 5, shoulderY + 4);
    ctx.lineTo((shoulderX + 5 + reelHandX) * 0.5 + 2, (shoulderY + 4 + reelHandY) * 0.5 + 7);
    ctx.lineTo(reelHandX, reelHandY);
  }
  ctx.stroke();

  if (world.castState === 'bite') {
    ctx.strokeStyle = '#ffd55a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(headX + 18, headY - 22);
    ctx.lineTo(headX + 24, headY - 31);
    ctx.moveTo(headX + 25, headY - 17);
    ctx.lineTo(headX + 34, headY - 22);
    ctx.stroke();
  }
}

function drawWoodenBoat(ctx, cx, cy, scale, boatLevel) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(8, 14, 24, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 86, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = boatLevel >= 3 ? '#32223d' : '#4a2b1d';
  ctx.beginPath();
  ctx.moveTo(-88, -14);
  ctx.quadraticCurveTo(-68, 14, -44, 14);
  ctx.lineTo(48, 14);
  ctx.quadraticCurveTo(78, 12, 92, -16);
  ctx.lineTo(74, -8);
  ctx.lineTo(-72, -8);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = boatLevel >= 3 ? '#6ce8ff' : '#d89b52';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-80, -8);
  ctx.lineTo(82, -8);
  ctx.stroke();

  if (boatLevel >= 2) {
    ctx.strokeStyle = '#24140e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(76, -10);
    ctx.lineTo(82, -40);
    ctx.lineTo(94, -40);
    ctx.stroke();

    const g = ctx.createRadialGradient(94, -30, 2, 94, -30, 38);
    g.addColorStop(0, boatLevel >= 3 ? 'rgba(130, 236, 255, 0.9)' : 'rgba(255, 212, 114, 0.85)');
    g.addColorStop(1, 'rgba(255, 212, 114, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(94, -30, 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = boatLevel >= 3 ? '#ccf8ff' : '#ffe89e';
    ctx.fillRect(90, -35, 8, 11);
  }
  ctx.restore();
}

function drawFishingLineAndRig(ctx, world) {
  const tip = getAnglerPose(world);
  const hx = world.hookPos.x;
  const hy = world.hookPos.y;
  const bait = getActiveBait(world);

  ctx.save();
  const isFight = world.castState === 'fighting';
  const isBite = world.castState === 'bite';
  const hookedInMouth = isFight || isBite;

  let lineEndX = hx;
  let lineEndY = hy;
  let mouthDirAngle = 0;
  if (hookedInMouth) {
    const dx = hx - tip.tipX;
    const dy = hy - tip.tipY;
    const len = Math.max(1, Math.hypot(dx, dy));
    lineEndX = hx - (dx / len) * 8.5;
    lineEndY = hy - (dy / len) * 8.5;
    mouthDirAngle = Math.atan2(dy, dx) - Math.PI * 0.5;
  }

  if (isFight && world.lineTension > 0.72) {
    ctx.strokeStyle = 'rgba(255, 112, 82, 0.96)';
    ctx.lineWidth = 2.5;
  } else if (hookedInMouth) {
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.92)';
    ctx.lineWidth = 2.1;
  } else {
    ctx.strokeStyle = 'rgba(242, 242, 236, 0.8)';
    ctx.lineWidth = 1.5;
  }

  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);

  if (world.castState === 'waiting' || isBite) {
    const bx = hx;
    const by = world.bobberY;
    ctx.quadraticCurveTo((tip.tipX + bx) * 0.5, Math.max(tip.tipY, by) - 18 + (isBite ? 16 : 25), bx, by);
    ctx.lineTo(lineEndX, lineEndY);
    ctx.stroke();

    ctx.fillStyle = '#e8483c';
    ctx.beginPath();
    ctx.ellipse(bx, by - 2.5, 5.5, 7, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5e4';
    ctx.beginPath();
    ctx.ellipse(bx, by + 2, 5.5, 6, 0, 0, Math.PI);
    ctx.fill();
  } else if (isFight) {
    const vibrate = world.fishMood === 'thrash' ? Math.sin(world.time * 42) * 3.8 : 0;
    const midY = (tip.tipY + lineEndY) * 0.5 + (1 - world.lineTension) * 24 + vibrate;
    ctx.quadraticCurveTo((tip.tipX + lineEndX) * 0.5, midY, lineEndX, lineEndY);
    ctx.stroke();
  } else {
    ctx.quadraticCurveTo((tip.tipX + lineEndX) * 0.5, (tip.tipY + lineEndY) * 0.5 + 10, lineEndX, lineEndY);
    ctx.stroke();
  }

  if (world.castState !== 'caught') {
    const hookFlip = hookedInMouth ? -1 : 1;
    const hookRot = hookedInMouth ? mouthDirAngle : world.hookAngle || 0;
    drawFishHookAndBait(ctx, world, lineEndX, lineEndY, hookRot, hookFlip, bait, !hookedInMouth);
  }
  ctx.restore();
}

function drawFishHookAndBait(ctx, world, x, y, angle, flip, bait, showBait) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip, 1);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (showBait && bait) {
    if (bait.id === 'worm') {
      const wiggle = Math.sin(world.time * 5.2) * 1.6;
      ctx.strokeStyle = '#9e3b38';
      ctx.lineWidth = 5.2;
      ctx.beginPath();
      ctx.moveTo(-1.5, 6.5);
      ctx.bezierCurveTo(-4.5, 11.5, 3.5, 17.5, 8.2, 13.5 + wiggle * 0.5);
      ctx.quadraticCurveTo(11.5, 11.2 + wiggle, 12.2, 15.2 + wiggle);
      ctx.stroke();
      ctx.strokeStyle = '#f0867e';
      ctx.lineWidth = 3.2;
      ctx.stroke();
    } else if (bait.id === 'pellet') {
      ctx.fillStyle = '#c4861c';
      ctx.beginPath();
      ctx.ellipse(3.6, 12.6, 5.2, 4.6, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd15c';
      ctx.beginPath();
      ctx.ellipse(3.3, 12.1, 4.1, 3.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (bait.id === 'shrimp') {
      ctx.fillStyle = 'rgba(108, 232, 255, 0.22)';
      ctx.beginPath();
      ctx.arc(4.2, 12.4, 9.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#52cde8';
      ctx.lineWidth = 4.8;
      ctx.beginPath();
      ctx.arc(3.8, 11.6, 4.4, 0.15, Math.PI * 1.15);
      ctx.stroke();
      ctx.strokeStyle = '#d4fbff';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      fillPoly(ctx, [[-0.8, 11.5], [-4.2, 9.8], [-3.6, 13.4]], '#7ceeff');
      ctx.fillStyle = '#122838';
      ctx.beginPath();
      ctx.arc(7.8, 12.8, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass === 0 ? 'rgba(18, 28, 40, 0.85)' : '#e6eff7';
    ctx.lineWidth = pass === 0 ? 2.9 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 1.8);
    ctx.lineTo(0, 10.6);
    ctx.arc(4.4, 10.6, 4.4, Math.PI, 0, true);
    ctx.lineTo(8.8, 7.1);
    ctx.lineTo(6.9, 9.1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWaterEffects(ctx, world) {
  ctx.save();
  for (let i = 0; i < world.ripples.length; i++) {
    const r = world.ripples[i];
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = Math.max(0, r.alpha);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  for (let i = 0; i < world.bubbles.length; i++) {
    const b = world.bubbles[i];
    ctx.strokeStyle = `rgba(214, 244, 255, ${b.alpha.toFixed(2)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (let i = 0; i < world.splashes.length; i++) {
    const p = world.splashes[i];
    ctx.fillStyle = `rgba(255, 245, 226, ${Math.max(0, p.life / p.maxLife).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFireflies(ctx, world, dayProgress) {
  const visibility = Math.max(0, (dayProgress - 0.22) * 1.25);
  if (visibility <= 0.02) return;

  ctx.save();
  for (let i = 0; i < world.fireflies.length; i++) {
    const ff = world.fireflies[i];
    const pulse = (0.35 + Math.sin(ff.phase * 1.8) * 0.65) * Math.min(1, visibility);
    if (pulse <= 0.05) continue;

    ctx.fillStyle = `rgba(218, 255, 118, ${(pulse * 0.24).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(ff.x, ff.y, ff.radius * 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(255, 248, 162, ${(pulse * 0.92).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(ff.x, ff.y, ff.radius * 1.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawChargeMeter(ctx, world) {
  if (world.castState !== 'charging') return;
  const spot = getCurrentSpot(world);
  const bx = Math.max(24, spot.anglerX - 60);
  const by = spot.anglerY - 124;
  const bw = 180;
  const bh = 22;

  ctx.save();
  drawRoundedBox(ctx, bx - 8, by - 28, bw + 16, 62, 12);
  ctx.fillStyle = 'rgba(14, 18, 34, 0.86)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 206, 108, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe5a8';
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  ctx.fillText(`CAST POWER: ${Math.round(world.chargePower * 100)}%`, bx + bw / 2, by - 9);

  drawRoundedBox(ctx, bx, by, bw, bh, 8);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fill();

  const fillGrad = ctx.createLinearGradient(bx, by, bx + bw, by);
  fillGrad.addColorStop(0, '#59d999');
  fillGrad.addColorStop(0.6, '#ffd24c');
  fillGrad.addColorStop(1, '#ff6b4a');
  drawRoundedBox(ctx, bx + 2, by + 2, (bw - 4) * world.chargePower, bh - 4, 6);
  ctx.fillStyle = fillGrad;
  ctx.fill();
  ctx.restore();
}

function drawStrikeIndicator(ctx, world) {
  if (world.castState !== 'bite') return;
  const x = Math.max(130, Math.min(VIEW_WIDTH - 130, world.hookPos.x));
  const y = WATERLINE_Y - 58;
  const ratio = Math.max(0, world.biteTimer / Math.max(0.1, world.biteMaxTime));

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 210, 76, 0.92)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(world.hookPos.x, WATERLINE_Y, 18 + ratio * 42, 0, Math.PI * 2);
  ctx.stroke();

  drawRoundedBox(ctx, x - 112, y - 34, 224, 52, 14);
  ctx.fillStyle = 'rgba(214, 48, 49, 0.94)';
  ctx.fill();
  ctx.strokeStyle = '#ffe58f';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 23px "Trebuchet MS", sans-serif';
  ctx.fillText('STRIKE! HOOK IT!', x, y - 2);
  ctx.fillStyle = '#ffe58f';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText('CLICK / PRESS [SPACE]', x, y + 13);
  ctx.restore();
}

function drawTensionHud(ctx, world) {
  if (world.castState !== 'fighting' || !world.activeFish) return;

  const fish = world.activeFish;
  const sp = fish.species;
  const rod = getActiveRod(world);
  const rarity = RARITY_META[sp.rarity] || RARITY_META.common;
  const isThrash = world.fishMood === 'thrash';
  const isSurge = world.surgeFlashTimer > 0;
  const safeWidth = getEffectiveSafeZoneWidth(rod, sp.rarity);

  const w = 412;
  const h = 166;
  const x = VIEW_WIDTH - w - 20;
  const y = 80;

  ctx.save();
  drawRoundedBox(ctx, x, y, w, h, 16);
  ctx.fillStyle = 'rgba(13, 17, 32, 0.91)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = isThrash ? '#ff6247' : '#58df9b';
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = rarity.color;
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText(`${rarity.label.toUpperCase()} ${rarity.stars} ${rarity.difficulty} • ${fish.weightKg.toFixed(1)} kg`, x + 16, y + 22, w - 202);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillText(sp.name, x + 16, y + 47, w - 204);

  drawRoundedBox(ctx, x + w - 182, y + 12, 166, 38, 10);
  ctx.fillStyle = isThrash ? (isSurge ? '#ff3b2f' : 'rgba(255, 86, 64, 0.94)') : 'rgba(46, 196, 118, 0.94)';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  ctx.fillText(isThrash ? (isSurge ? 'SURGE! LET GO!' : 'THRASHING! LET GO!') : 'CALM • REEL IN!', x + w - 99, y + 36, 154);

  const barX = x + 16;
  const barY = y + 66;
  const barW = w - 32;
  const barH = 26;

  drawRoundedBox(ctx, barX, barY, barW, barH, 8);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fill();

  const safeStart = 0.5 - safeWidth * 0.5;
  const safeEnd = 0.5 + safeWidth * 0.5;
  ctx.fillStyle = 'rgba(86, 178, 255, 0.34)';
  ctx.fillRect(barX + 2, barY + 2, barW * safeStart - 2, barH - 4);
  ctx.fillStyle = 'rgba(66, 218, 134, 0.72)';
  ctx.fillRect(barX + barW * safeStart, barY + 2, barW * safeWidth, barH - 4);
  ctx.fillStyle = 'rgba(255, 82, 66, 0.64)';
  ctx.fillRect(barX + barW * safeEnd, barY + 2, barW * (1 - safeEnd) - 2, barH - 4);

  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#eaf6ff';
  ctx.textAlign = 'center';
  ctx.fillText(`SAFE ZONE (${Math.round(safeWidth * 100)}%)`, barX + barW * 0.5, barY + 17);

  const needleX = barX + Math.max(0, Math.min(1, world.lineTension)) * barW;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(needleX - 3, barY - 4, 6, barH + 8);
  ctx.strokeStyle = '#121826';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(needleX - 3, barY - 4, 6, barH + 8);

  const progY = y + 118;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cde0f5';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText(`REEL PROGRESS • TIER ${rarity.tier}/5`, barX, progY - 6);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd24c';
  ctx.fillText(`${Math.round(world.reelProgress * 100)}%`, barX + barW, progY - 6);

  drawRoundedBox(ctx, barX, progY, barW, 18, 7);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fill();
  drawRoundedBox(ctx, barX + 2, progY + 2, Math.max(8, (barW - 4) * world.reelProgress), 14, 5);
  ctx.fillStyle = '#ffd24c';
  ctx.fill();
  ctx.restore();
}

function drawTopHud(ctx, world, input, audio, phase, spot) {
  const boat = getActiveBoat(world);
  const basketVal = getBasketSellValue(world);
  const totalDayWorth = world.dayEarnedCoins + basketVal;
  const targetRatio = Math.min(1, totalDayWorth / Math.max(1, world.targetCoins));
  const onCooldown = world.spotCooldown > 0;

  ctx.save();
  ctx.fillStyle = 'rgba(13, 15, 30, 0.85)';
  ctx.fillRect(0, 0, VIEW_WIDTH, 66);
  ctx.fillStyle = 'rgba(255, 198, 108, 0.42)';
  ctx.fillRect(0, 65, VIEW_WIDTH, 2);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd573';
  ctx.font = 'bold 21px "Trebuchet MS", sans-serif';
  ctx.fillText(`DAY ${world.day}  •  ${formatClock(world.clockMinutes)}`, 18, 28);
  ctx.fillStyle = '#c8d6ea';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText(`${phase.label.toUpperCase()}  •  ${spot.name}`, 18, 50, 226);

  drawHudPill(ctx, world, input, 'btn_prev_spot', 252, 10, 34, 32, '◀', 'prev_spot', false, onCooldown);
  drawHudPill(ctx, world, input, 'btn_next_spot', 292, 10, 34, 32, '▶', 'next_spot', false, onCooldown);
  ctx.textAlign = 'center';
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.fillStyle = onCooldown ? '#ffb36b' : '#95adc8';
  ctx.fillText(onCooldown ? `Wait ${world.spotCooldown.toFixed(1)}s` : `${spot.maxDepthMeters}m max`, 289, 56);

  const tx = 344;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#dce6f5';
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  const met = totalDayWorth >= world.targetCoins;
  ctx.fillText(met ? `DAILY GOAL MET ✓ (${totalDayWorth} Coins)` : `DAILY GOAL: ${totalDayWorth} / ${world.targetCoins} Coins`, tx, 25, 252);
  drawRoundedBox(ctx, tx, 34, 244, 18, 7);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fill();
  drawRoundedBox(ctx, tx + 2, 36, Math.max(8, 240 * targetRatio), 14, 5);
  ctx.fillStyle = met ? '#54de94' : '#f5b342';
  ctx.fill();

  drawRoundedBox(ctx, 608, 10, 152, 46, 11);
  ctx.fillStyle = 'rgba(255, 210, 76, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 76, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#ffe59c';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.fillText('YOUR COINS', 622, 26);
  ctx.fillStyle = '#ffd24c';
  ctx.font = 'bold 23px "Trebuchet MS", sans-serif';
  ctx.fillText(`${world.coins}`, 622, 49);

  drawRoundedBox(ctx, 772, 10, 220, 46, 11);
  ctx.fillStyle = 'rgba(110, 216, 255, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(110, 216, 255, 0.48)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#bce9ff';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.fillText('CATCH BASKET', 786, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillText(`${world.basket.length}/${boat.basketCap} Fish • ${basketVal} Coins`, 786, 49, 192);

  drawHudPill(ctx, world, input, 'btn_hud_log', 1008, 12, 84, 42, 'Log [L]', 'toggle_log', world.activePanel === 'log');
  drawHudPill(ctx, world, input, 'btn_hud_shop', 1100, 12, 92, 42, 'Shop [S]', 'toggle_shop', world.activePanel === 'shop');
  drawHudPill(ctx, world, input, 'btn_hud_help', 1200, 12, 32, 42, '?', 'toggle_tutorial', world.activePanel === 'tutorial');
  drawHudPill(ctx, world, input, 'btn_hud_mute', 1238, 12, 30, 42, audio && audio.isMuted() ? '✕' : '♪', 'toggle_mute');
  ctx.restore();
}

function drawHudPill(ctx, world, input, id, x, y, w, h, label, action, active = false, disabled = false) {
  const hovered = input.hoverRegionId === id;
  drawRoundedBox(ctx, x, y, w, h, 9);
  ctx.fillStyle = active ? '#f2a838' : disabled ? 'rgba(255, 255, 255, 0.05)' : hovered ? 'rgba(255, 206, 118, 0.34)' : 'rgba(255, 255, 255, 0.12)';
  ctx.fill();
  ctx.strokeStyle = active ? '#ffe59c' : disabled ? 'rgba(255, 180, 110, 0.25)' : 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = active ? '#181020' : disabled ? '#8d99ad' : '#ffffff';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillText(label, x + w / 2, y + h / 2 + 5);
  registerButton(world, id, x, y, w, h, action);
}

function drawBottomDock(ctx, world, input) {
  const y = VIEW_HEIGHT - 56;
  const cdRatio = Math.min(1, world.spotCooldown / SPOT_SWITCH_COOLDOWN_SEC);

  ctx.save();
  for (let idx = 0; idx < BAITS.length; idx++) {
    const bait = BAITS[idx];
    const x = 18 + idx * 178;
    const w = 170;
    const h = 42;
    const selected = world.selectedBaitId === bait.id;
    const stockText = bait.infinite ? '∞' : `x${world.baitStock[bait.id] || 0}`;

    drawRoundedBox(ctx, x, y, w, h, 10);
    ctx.fillStyle = selected ? 'rgba(245, 178, 72, 0.93)' : 'rgba(13, 18, 34, 0.85)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#fff1c2' : 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = bait.color;
    ctx.beginPath();
    ctx.arc(x + 15, y + 21, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = selected ? '#1c1222' : '#eef5ff';
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.fillText(`[${bait.key}] ${bait.shortName}`, x + 26, y + 26);

    ctx.textAlign = 'right';
    ctx.fillStyle = selected ? '#2c1c0b' : '#ffe08a';
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.fillText(stockText, x + w - 10, y + 26);

    registerButton(world, `btn_bait_${bait.id}`, x, y, w, h, 'select_bait', bait.id);
  }

  if (world.castState === 'idle') {
    drawRoundedBox(ctx, 560, y + 4, 212, 34, 9);
    ctx.fillStyle = 'rgba(13, 18, 34, 0.76)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe4a8';
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.fillText('Hold Click / [Space] to Cast', 666, y + 25, 198);
  }

  const spotStartX = VIEW_WIDTH - 492;
  for (let idx = 0; idx < SPOTS.length; idx++) {
    const sp = SPOTS[idx];
    const sx = spotStartX + idx * 158;
    const sw = 150;
    const sh = 42;
    const active = world.spotIndex === idx;
    const unlocked = isSpotUnlocked(world, sp.id);
    const cooling = !active && unlocked && world.spotCooldown > 0;

    drawRoundedBox(ctx, sx, y, sw, sh, 10);
    ctx.fillStyle = active ? 'rgba(84, 198, 232, 0.92)' : unlocked ? 'rgba(13, 18, 34, 0.85)' : 'rgba(13, 18, 34, 0.58)';
    ctx.fill();

    if (cooling) {
      ctx.save();
      drawRoundedBox(ctx, sx, y, sw, sh, 10);
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 166, 76, 0.24)';
      ctx.fillRect(sx, y, sw * cdRatio, sh);
      ctx.restore();
    }

    ctx.strokeStyle = active ? '#e2f9ff' : cooling ? 'rgba(255, 176, 96, 0.55)' : 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = active ? '#0b1b26' : cooling ? '#ffd199' : unlocked ? '#e4effa' : '#8ea0b5';
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    const label = !unlocked ? `🔒 ${sp.name}` : cooling ? `${sp.name} (${world.spotCooldown.toFixed(1)}s)` : sp.name;
    ctx.fillText(label, sx + sw / 2, y + 20, sw - 12);

    ctx.font = '11px "Trebuchet MS", sans-serif';
    ctx.fillStyle = active ? '#133246' : cooling ? '#ffb870' : unlocked ? '#9bb2cc' : '#6f8196';
    const subLabel = active
      ? `Active • ${sp.maxDepthMeters}m deep`
      : !unlocked
        ? `Need Boat Lv.${sp.requiredBoatLevel}`
        : cooling
          ? 'Mooring cooldown...'
          : `Travel +12m • ${sp.maxDepthMeters}m`;
    ctx.fillText(subLabel, sx + sw / 2, y + 34, sw - 12);

    registerButton(world, `btn_spot_${sp.id}`, sx, y, sw, sh, 'select_spot', idx);
  }
  ctx.restore();
}

function drawStatusBanner(ctx, world) {
  if (!world.statusBanner || world.statusBannerTimer <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.statusBannerTimer * 1.4);
  const w = 510;
  const x = (VIEW_WIDTH - w) / 2;
  const y = 82;
  drawRoundedBox(ctx, x, y, w, 40, 12);
  ctx.fillStyle = 'rgba(18, 22, 42, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#ffd24c';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff5d6';
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  ctx.fillText(world.statusBanner, x + w / 2, y + 25, w - 24);
  ctx.restore();
}
