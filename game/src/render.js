// Renderer utama dunia Senja di Danau Kaca: langit senja, gunung, refleksi air, dermaga, perahu,
// siluet pemancing, tali pancing, ikan bawah air, kunang-kunang, indikator strike, tension meter, dan HUD.

import {
  BAITS,
  DAY_END_MINUTES,
  DAY_START_MINUTES,
  LAKEBED_Y,
  RARITY_META,
  SPOTS,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  WATERLINE_Y,
  formatClock,
  getPhaseForMinutes,
} from './config.js';
import { drawSpeciesFish } from './fishDraw.js';
import {
  getActiveBait,
  getActiveBoat,
  getActiveRod,
  getBasketSellValue,
  isSpotUnlocked,
} from './shop.js';
import {
  drawActiveOverlay,
  drawCatchPopup,
  drawRoundedBox,
  registerButton,
} from './uiPanels.js';
import { getAnglerRodTip, getCurrentSpot } from './world.js';

export function renderGame(ctx, world, input, audio) {
  world.uiRegions = [];

  const phase = getPhaseForMinutes(world.clockMinutes);
  const dayProgress = Math.max(
    0,
    Math.min(1, (world.clockMinutes - DAY_START_MINUTES) / (DAY_END_MINUTES - DAY_START_MINUTES)),
  );
  const spot = getCurrentSpot(world);

  // 1. Langit senja, bintang, matahari & awan
  drawSunsetSky(ctx, world, phase, dayProgress);

  // 2. Pegunungan berlapis & siluet pepohonan tepi danau
  drawMountainLayers(ctx, dayProgress);
  drawDistantBirds(ctx, world);

  // 3. Permukaan & bagian bawah air Danau Kaca
  drawLakeWater(ctx, world, phase, dayProgress, spot);
  drawUnderwaterEnvironment(ctx, world, spot, dayProgress);

  // 4. Ikan berenang di bawah permukaan air
  drawSwimmingFishes(ctx, world);

  // 5. Dermaga kayu / Perahu & Pemancing siluet + Joran
  drawPierOrBoatAndAngler(ctx, world, spot, dayProgress);

  // 6. Tali pancing, pelampung, umpan, cipratan & riak air
  drawFishingLineAndRig(ctx, world);
  drawWaterEffects(ctx, world);

  // 7. Kunang-kunang senja
  drawFireflies(ctx, world, dayProgress);

  // 8. Indikator gameplay kontekstual (charge bar, strike alert, tension meter)
  if (!world.activePanel) {
    drawChargeMeter(ctx, world);
    drawStrikeIndicator(ctx, world);
    drawTensionHud(ctx, world);
    drawCatchPopup(ctx, world);
  }

  // 9. HUD Atas (di luar air!) dan Dock Umpan Bawah
  drawTopHud(ctx, world, input, audio, phase, spot);
  if (!world.activePanel) {
    drawBottomDock(ctx, world, input);
    drawStatusBanner(ctx, world);
  }

  // 10. Overlay Panel (Tutorial, Log, Toko, Ringkasan Hari)
  drawActiveOverlay(ctx, world, input);
}

function drawSunsetSky(ctx, world, phase, dayProgress) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, WATERLINE_Y);
  skyGrad.addColorStop(0, phase.skyTop);
  skyGrad.addColorStop(0.55, phase.skyMid);
  skyGrad.addColorStop(1, phase.skyHorizon);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, VIEW_WIDTH, WATERLINE_Y + 4);

  // Bintang redup muncul saat mendekati Magrib
  const starAlpha = Math.max(0, (dayProgress - 0.35) * 1.3);
  if (starAlpha > 0.02) {
    ctx.save();
    for (let i = 0; i < 34; i++) {
      const sx = ((i * 197) % (VIEW_WIDTH - 60)) + 30;
      const sy = 76 + ((i * 73) % 120);
      const twinkle = 0.55 + Math.sin(world.time * 2.2 + i) * 0.45;
      ctx.fillStyle = `rgba(255, 245, 224, ${(starAlpha * twinkle * 0.8).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Matahari terbenam dengan halo cahaya senja berlapis
  const sunX = 835 - dayProgress * 45;
  const sunY = 175 + dayProgress * 124;
  const sunRadius = 46;

  const halo = ctx.createRadialGradient(sunX, sunY, sunRadius * 0.35, sunX, sunY, sunRadius * 5.2);
  halo.addColorStop(0, 'rgba(255, 244, 198, 0.85)');
  halo.addColorStop(0.24, 'rgba(255, 186, 92, 0.48)');
  halo.addColorStop(0.56, 'rgba(232, 92, 86, 0.18)');
  halo.addColorStop(1, 'rgba(232, 92, 86, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 260, 0, 520, WATERLINE_Y + 4);

  const diskGrad = ctx.createLinearGradient(sunX, sunY - sunRadius, sunX, sunY + sunRadius);
  diskGrad.addColorStop(0, '#fff7cc');
  diskGrad.addColorStop(0.65, '#ffbe55');
  diskGrad.addColorStop(1, '#ff7b47');
  ctx.fillStyle = diskGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
  ctx.fill();

  // Awan senja bergradasi hangat
  const clouds = [
    { x: 240, y: 128, w: 190, h: 24 },
    { x: 520, y: 112, w: 235, h: 28 },
    { x: 965, y: 138, w: 220, h: 26 },
    { x: 1120, y: 188, w: 170, h: 20 },
  ];
  ctx.save();
  clouds.forEach((c, idx) => {
    const drift = ((world.time * (4 + idx) + c.x) % (VIEW_WIDTH + 280)) - 140;
    const cg = ctx.createLinearGradient(drift, c.y - c.h, drift, c.y + c.h);
    cg.addColorStop(0, 'rgba(84, 42, 88, 0.42)');
    cg.addColorStop(1, 'rgba(255, 174, 102, 0.62)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(drift, c.y, c.w * 0.5, c.h * 0.5, 0, 0, Math.PI * 2);
    ctx.ellipse(drift - c.w * 0.25, c.y + 5, c.w * 0.34, c.h * 0.4, 0, 0, Math.PI * 2);
    ctx.ellipse(drift + c.w * 0.27, c.y + 4, c.w * 0.32, c.h * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawMountainLayers(ctx, dayProgress) {
  // Lapis 1: Pegunungan jauh berkabut hangat
  ctx.fillStyle = dayProgress > 0.7 ? '#2c1e44' : '#57335e';
  ctx.beginPath();
  ctx.moveTo(0, WATERLINE_Y);
  const farPeaks = [
    [0, 275], [145, 224], [290, 266], [460, 198], [625, 258],
    [795, 232], [965, 192], [1135, 242], [1280, 218], [1280, WATERLINE_Y],
  ];
  for (const [px, py] of farPeaks) ctx.lineTo(px, py);
  ctx.closePath();
  ctx.fill();

  // Kabut lembut di kaki pegunungan jauh
  const mist = ctx.createLinearGradient(0, 255, 0, WATERLINE_Y);
  mist.addColorStop(0, 'rgba(255, 168, 108, 0)');
  mist.addColorStop(1, 'rgba(255, 168, 108, 0.28)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, 255, VIEW_WIDTH, WATERLINE_Y - 255);

  // Lapis 2: Bukit tengah
  ctx.fillStyle = dayProgress > 0.7 ? '#1d1533' : '#382147';
  ctx.beginPath();
  ctx.moveTo(0, WATERLINE_Y);
  const midPeaks = [
    [0, 304], [180, 262], [360, 294], [550, 254], [735, 298],
    [930, 268], [1110, 248], [1280, 286], [1280, WATERLINE_Y],
  ];
  for (const [px, py] of midPeaks) ctx.lineTo(px, py);
  ctx.closePath();
  ctx.fill();

  // Lapis 3: Siluet hutan & tepian dekat di kiri & kanan
  ctx.fillStyle = '#181129';
  ctx.beginPath();
  ctx.moveTo(0, WATERLINE_Y);
  ctx.lineTo(0, 292);
  ctx.quadraticCurveTo(115, 282, 235, 316);
  ctx.lineTo(310, WATERLINE_Y);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(1040, WATERLINE_Y);
  ctx.quadraticCurveTo(1155, 296, 1280, 280);
  ctx.lineTo(1280, WATERLINE_Y);
  ctx.closePath();
  ctx.fill();

  // Siluet pepohonan tepi danau
  const treeXs = [36, 78, 122, 168, 1138, 1188, 1236];
  treeXs.forEach((tx, idx) => {
    const h = 42 + (idx % 3) * 14;
    const baseY = tx < 300 ? 302 : 298;
    ctx.fillStyle = '#120d22';
    ctx.beginPath();
    ctx.moveTo(tx, baseY - h);
    ctx.lineTo(tx - 16, baseY + 6);
    ctx.lineTo(tx + 16, baseY + 6);
    ctx.closePath();
    ctx.fill();
  });
}

function drawDistantBirds(ctx, world) {
  ctx.save();
  ctx.strokeStyle = 'rgba(32, 18, 42, 0.72)';
  ctx.lineWidth = 2;
  for (const b of world.birds) {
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

function drawLakeWater(ctx, world, phase, dayProgress, spot) {
  // Gradasi badan air dari permukaan reflektif hingga palung dalam
  const waterGrad = ctx.createLinearGradient(0, WATERLINE_Y, 0, VIEW_HEIGHT);
  waterGrad.addColorStop(0, phase.waterSurface);
  waterGrad.addColorStop(0.14, '#1b475e');
  waterGrad.addColorStop(0.55, '#0e2d44');
  waterGrad.addColorStop(1, phase.waterDeep);
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, WATERLINE_Y, VIEW_WIDTH, VIEW_HEIGHT - WATERLINE_Y);

  // Overlay warna khas spot
  ctx.fillStyle = spot.waterTint;
  ctx.fillRect(0, WATERLINE_Y + 26, VIEW_WIDTH, VIEW_HEIGHT - WATERLINE_Y - 26);

  // Jalur refleksi matahari senja di atas air (Danau Kaca)
  const sunX = 835 - dayProgress * 45;
  const reflGrad = ctx.createLinearGradient(0, WATERLINE_Y, 0, WATERLINE_Y + 95);
  reflGrad.addColorStop(0, 'rgba(255, 206, 114, 0.52)');
  reflGrad.addColorStop(0.45, 'rgba(255, 134, 78, 0.24)');
  reflGrad.addColorStop(1, 'rgba(255, 134, 78, 0)');
  ctx.fillStyle = reflGrad;
  ctx.fillRect(sunX - 180, WATERLINE_Y, 360, 95);

  // Garis-garis riak kilau cahaya matahari
  ctx.save();
  for (let i = 0; i < 16; i++) {
    const ry = WATERLINE_Y + 4 + i * 5.2;
    const width = Math.max(18, 128 - i * 6 + Math.sin(world.time * 2.5 + i) * 14);
    const offset = Math.sin(world.time * 1.9 + i * 0.9) * 16;
    ctx.fillStyle = `rgba(255, 228, 152, ${(0.58 - i * 0.032).toFixed(3)})`;
    ctx.fillRect(sunX - width / 2 + offset, ry, width, 2.2);
  }

  // Garis cakrawala permukaan air berkilau
  const surfLine = ctx.createLinearGradient(0, WATERLINE_Y - 2, 0, WATERLINE_Y + 8);
  surfLine.addColorStop(0, 'rgba(255, 224, 166, 0.85)');
  surfLine.addColorStop(1, 'rgba(255, 224, 166, 0)');
  ctx.fillStyle = surfLine;
  ctx.fillRect(0, WATERLINE_Y - 1, VIEW_WIDTH, 9);

  // Riak horizontal halus sepanjang danau
  ctx.strokeStyle = 'rgba(255, 224, 178, 0.16)';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 12; i++) {
    const rx = ((i * 157 + world.time * 14) % (VIEW_WIDTH - 120)) + 40;
    const ry = WATERLINE_Y + 10 + (i % 5) * 14;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 42 + (i % 3) * 18, ry);
    ctx.stroke();
  }
  ctx.restore();
}

function drawUnderwaterEnvironment(ctx, world, spot, dayProgress) {
  ctx.save();
  // Sinar matahari miring menembus Danau Kaca (god rays)
  const rayAlpha = Math.max(0.03, 0.11 - dayProgress * 0.05);
  for (let i = 0; i < 5; i++) {
    const rx = 440 + i * 165;
    const grad = ctx.createLinearGradient(rx, WATERLINE_Y, rx - 90, LAKEBED_Y);
    grad.addColorStop(0, `rgba(255, 214, 138, ${rayAlpha.toFixed(3)})`);
    grad.addColorStop(1, 'rgba(255, 214, 138, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(rx, WATERLINE_Y + 4);
    ctx.lineTo(rx + 62, WATERLINE_Y + 4);
    ctx.lineTo(rx - 40, LAKEBED_Y);
    ctx.lineTo(rx - 125, LAKEBED_Y);
    ctx.closePath();
    ctx.fill();
  }

  // Dasar danau & bebatuan
  const bedGrad = ctx.createLinearGradient(0, LAKEBED_Y - 18, 0, VIEW_HEIGHT);
  bedGrad.addColorStop(0, spot.crystalBed ? '#14263d' : '#182b33');
  bedGrad.addColorStop(1, '#09121a');
  ctx.fillStyle = bedGrad;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_HEIGHT);
  ctx.lineTo(0, LAKEBED_Y);
  for (let x = 0; x <= VIEW_WIDTH; x += 80) {
    const bump = Math.sin(x * 0.015) * 10 + Math.cos(x * 0.031) * 5;
    ctx.lineTo(x, LAKEBED_Y + bump);
  }
  ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Kristal kaca di Palung Kaca
  if (spot.crystalBed) {
    const crystals = [410, 620, 880, 1090];
    crystals.forEach((cx, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(116, 216, 255, 0.25)' : 'rgba(176, 146, 255, 0.22)';
      ctx.beginPath();
      ctx.moveTo(cx - 18, LAKEBED_Y + 12);
      ctx.lineTo(cx - 4, LAKEBED_Y - 42 - (idx % 2) * 16);
      ctx.lineTo(cx + 16, LAKEBED_Y + 12);
      ctx.closePath();
      ctx.fill();
    });
  }

  // Rumput air bergoyang lembut di dasar danau
  const weeds = [320, 355, 510, 540, 740, 768, 960, 1002, 1170, 1205];
  weeds.forEach((wx, idx) => {
    const h = 48 + (idx % 4) * 20;
    const sway = Math.sin(world.time * 1.8 + idx) * 10;
    ctx.strokeStyle = spot.lilyPads ? 'rgba(48, 124, 92, 0.65)' : 'rgba(34, 98, 96, 0.52)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(wx, LAKEBED_Y + 10);
    ctx.quadraticCurveTo(wx + sway * 0.6, LAKEBED_Y - h * 0.5, wx + sway, LAKEBED_Y - h);
    ctx.stroke();
  });

  // Daun & bunga teratai di Spot Teluk Teratai
  if (spot.lilyPads) {
    const pads = [450, 520, 770, 835, 1060, 1125];
    pads.forEach((px, idx) => {
      const bob = Math.sin(world.time * 2 + idx) * 1.8;
      // Tangkai bawah air
      ctx.strokeStyle = 'rgba(34, 96, 70, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, WATERLINE_Y + 4 + bob);
      ctx.quadraticCurveTo(px + 12, WATERLINE_Y + 150, px - 8, LAKEBED_Y);
      ctx.stroke();

      // Daun teratai
      ctx.fillStyle = '#2d7d57';
      ctx.beginPath();
      ctx.ellipse(px, WATERLINE_Y + 3 + bob, 26, 6.5, 0, 0.2, Math.PI * 1.9);
      ctx.fill();

      // Bunga teratai merah muda-krem pada beberapa daun
      if (idx % 2 === 0) {
        ctx.fillStyle = '#f8a5c2';
        ctx.beginPath();
        ctx.moveTo(px - 10, WATERLINE_Y + 2 + bob);
        ctx.lineTo(px, WATERLINE_Y - 12 + bob);
        ctx.lineTo(px + 10, WATERLINE_Y + 2 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffd972';
        ctx.beginPath();
        ctx.arc(px, WATERLINE_Y - 2 + bob, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }
  ctx.restore();
}

function drawSwimmingFishes(ctx, world) {
  for (const fish of world.fishes) {
    const isHooked = world.activeFish === fish;
    const depthAlpha = isHooked ? 1 : 0.86;
    const struggle = isHooked && world.fishMood === 'thrash' ? 1 : 0;
    const tilt = isHooked
      ? Math.sin(world.time * 16) * (world.fishMood === 'thrash' ? 0.24 : 0.08) - 0.14
      : 0;

    drawSpeciesFish(ctx, fish.species, {
      x: fish.x,
      y: fish.y,
      scale: isHooked ? fish.scale * 1.24 : fish.scale,
      facing: fish.facing,
      angle: tilt,
      swimPhase: fish.swimPhase,
      underwaterAlpha: depthAlpha,
      highlightGlow: isHooked || fish.species.rarity === 'legendaris',
      struggleIntensity: struggle,
    });
  }
}

function drawPierOrBoatAndAngler(ctx, world, spot, dayProgress) {
  const tip = getAnglerRodTip(world);
  const boatBob = spot.id === 'dermaga' ? 0 : Math.sin(world.time * 1.8) * 3;

  ctx.save();
  if (spot.id === 'dermaga') {
    // Tiang pancang dermaga + bayangan di air
    const pilings = [42, 118, 194, 256];
    for (const px of pilings) {
      ctx.fillStyle = '#2d1c17';
      ctx.fillRect(px - 8, 326, 16, 86);
      ctx.fillStyle = 'rgba(10, 14, 24, 0.35)';
      ctx.fillRect(px - 7, 412, 14, 52);
    }

    // Dek papan kayu dermaga
    ctx.fillStyle = '#4e3123';
    ctx.fillRect(0, 316, 272, 18);
    ctx.fillStyle = '#6c4430';
    for (let x = 8; x < 264; x += 24) {
      ctx.fillRect(x, 316, 19, 10);
    }
    ctx.fillStyle = '#291711';
    ctx.fillRect(0, 332, 272, 6);

    // Tiang & Lentera hangat di ujung dermaga
    ctx.fillStyle = '#382218';
    ctx.fillRect(244, 248, 8, 72);
    ctx.fillRect(244, 248, 22, 5);
    const lx = 263;
    const ly = 264;
    const glow = ctx.createRadialGradient(lx, ly, 3, lx, ly, 62);
    glow.addColorStop(0, 'rgba(255, 228, 130, 0.92)');
    glow.addColorStop(0.35, 'rgba(255, 166, 66, 0.38)');
    glow.addColorStop(1, 'rgba(255, 166, 66, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe58f';
    ctx.fillRect(lx - 5, ly - 7, 10, 14);
    ctx.strokeStyle = '#26140c';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(lx - 5, ly - 7, 10, 14);

    // Keranjang tangkapan kayu di dermaga (menampilkan ikan kecil saat terisi)
    ctx.fillStyle = '#6e472b';
    drawRoundedBox(ctx, 148, 294, 42, 24, 5);
    ctx.fill();
    ctx.strokeStyle = '#331d10';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (world.basket.length > 0) {
      ctx.fillStyle = '#e8c47a';
      ctx.beginPath();
      ctx.ellipse(164, 294, 11, 5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#78b5cc';
      ctx.beginPath();
      ctx.ellipse(177, 295, 9, 4.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Perahu sampan kecil tertambat di tepi kiri-bawah dermaga
    drawWoodenBoat(ctx, 88, WATERLINE_Y + 6 + Math.sin(world.time * 1.9) * 2.2, 0.72, world.boatLevel);
  } else {
    // Di Spot 2 & 3, pemancing berada langsung di atas perahu kayu!
    drawWoodenBoat(ctx, spot.anglerX - 18, WATERLINE_Y + 4 + boatBob, 1.05, world.boatLevel);
  }

  // Siluet Pemancing bertopi caping khas Nusantara
  const ax = spot.anglerX;
  const ay = spot.anglerY + boatBob;
  ctx.fillStyle = '#151024';

  // Tubuh & bahu
  ctx.beginPath();
  ctx.moveTo(ax - 15, ay);
  ctx.lineTo(ax - 12, ay - 34);
  ctx.quadraticCurveTo(ax, ay - 46, ax + 14, ay - 34);
  ctx.lineTo(ax + 15, ay);
  ctx.closePath();
  ctx.fill();

  // Lengan memegang joran
  ctx.strokeStyle = '#151024';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 6, ay - 28);
  ctx.lineTo(tip.baseX, tip.baseY);
  ctx.stroke();

  // Kepala & topi caping Nusantara
  ctx.beginPath();
  ctx.arc(ax, ay - 47, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(ax - 24, ay - 51);
  ctx.lineTo(ax, ay - 66);
  ctx.lineTo(ax + 24, ay - 51);
  ctx.quadraticCurveTo(ax, ay - 47, ax - 24, ay - 51);
  ctx.closePath();
  ctx.fill();

  // Rim cahaya senja pada topi & bahu pemancing
  ctx.strokeStyle = `rgba(255, 198, 118, ${(0.55 - dayProgress * 0.15).toFixed(2)})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(ax, ay - 65);
  ctx.lineTo(ax + 23, ay - 51);
  ctx.stroke();

  // Joran melengkung elastis (quadratic bezier)
  const rod = getActiveRod(world);
  const ctrlX = (tip.baseX + tip.tipX) * 0.5 - world.rodBend * 14;
  const ctrlY = (tip.baseY + tip.tipY) * 0.5 - 32 - world.rodBend * 22;

  ctx.strokeStyle = rod.rodColor;
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tip.baseX - 10, tip.baseY + 8);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tip.tipX, tip.tipY);
  ctx.stroke();

  // Reel kecil pada gagang joran
  ctx.fillStyle = '#e8c47a';
  ctx.beginPath();
  ctx.arc(tip.baseX + 6, tip.baseY + 2, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawWoodenBoat(ctx, cx, cy, scale, boatLevel) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Bayangan perahu di air
  ctx.fillStyle = 'rgba(8, 14, 24, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 86, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lambung perahu
  ctx.fillStyle = boatLevel >= 3 ? '#3b2540' : '#4a2b1d';
  ctx.beginPath();
  ctx.moveTo(-88, -14);
  ctx.quadraticCurveTo(-68, 14, -44, 14);
  ctx.lineTo(48, 14);
  ctx.quadraticCurveTo(78, 12, 92, -16);
  ctx.lineTo(74, -8);
  ctx.lineTo(-72, -8);
  ctx.closePath();
  ctx.fill();

  // Garis aksen kayu emas/biru
  ctx.strokeStyle = boatLevel >= 3 ? '#6ce8ff' : '#d89b52';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-80, -8);
  ctx.lineTo(82, -8);
  ctx.stroke();

  // Lentera haluan untuk Perahu Lentera Kaca (Lv 3) atau Sampan (Lv 2)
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
  }

  ctx.restore();
}

function drawFishingLineAndRig(ctx, world) {
  const tip = getAnglerRodTip(world);
  const hx = world.hookPos.x;
  const hy = world.hookPos.y;
  const bait = getActiveBait(world);

  ctx.save();
  const isFight = world.castState === 'fighting';
  const isBite = world.castState === 'bite';

  // Warna tali berubah hangat/menyala saat tegangan tinggi!
  if (isFight && world.lineTension > 0.72) {
    ctx.strokeStyle = 'rgba(255, 112, 82, 0.96)';
    ctx.lineWidth = 2.6;
  } else if (isFight || isBite) {
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.92)';
    ctx.lineWidth = 2.2;
  } else {
    ctx.strokeStyle = 'rgba(244, 242, 234, 0.78)';
    ctx.lineWidth = 1.6;
  }

  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);

  if (world.castState === 'waiting' || world.castState === 'bite') {
    // Dari ujung joran ke pelampung di permukaan air, lalu lurus ke umpan bawah air
    const bx = hx;
    const by = world.bobberY;
    const sagX = (tip.tipX + bx) * 0.5;
    const sagY = Math.max(tip.tipY, by) - 18 + (isBite ? 18 : 26);
    ctx.quadraticCurveTo(sagX, sagY, bx, by);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    // Pelampung merah-putih
    ctx.fillStyle = '#e8483c';
    ctx.beginPath();
    ctx.ellipse(bx, by - 3, 5.5, 7, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5e4';
    ctx.beginPath();
    ctx.ellipse(bx, by + 2, 5.5, 6, 0, 0, Math.PI);
    ctx.fill();
  } else if (isFight) {
    // Tali tegang lurus/sedikit bergetar langsung ke mulut ikan
    const midX = (tip.tipX + hx) * 0.5;
    const vibrate = world.fishMood === 'thrash' ? Math.sin(world.time * 42) * 4 : 0;
    const midY = (tip.tipY + hy) * 0.5 + (1 - world.lineTension) * 28 + vibrate;
    ctx.quadraticCurveTo(midX, midY, hx, hy);
    ctx.stroke();
  } else {
    const midX = (tip.tipX + hx) * 0.5;
    const midY = (tip.tipY + hy) * 0.5 + 16;
    ctx.quadraticCurveTo(midX, midY, hx, hy);
    ctx.stroke();
  }

  // Kail & umpan bercahaya halus bila tidak sedang di mulut ikan
  if (world.castState === 'waiting' || world.castState === 'casting') {
    ctx.fillStyle = bait.color;
    ctx.beginPath();
    ctx.arc(hx, hy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#dfe8f0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(hx, hy + 4, 4.5, 0, Math.PI * 1.1);
    ctx.stroke();
  }

  ctx.restore();
}

function drawWaterEffects(ctx, world) {
  ctx.save();
  // Riak melingkar di permukaan air
  for (const r of world.ripples) {
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = Math.max(0, r.alpha);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Gelembung bawah air
  for (const b of world.bubbles) {
    ctx.strokeStyle = `rgba(214, 244, 255, ${b.alpha.toFixed(2)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Cipratan air
  ctx.globalAlpha = 1;
  for (const p of world.splashes) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = `rgba(255, 245, 226, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFireflies(ctx, world, dayProgress) {
  const visibility = 0.35 + dayProgress * 0.65;
  ctx.save();
  for (const ff of world.fireflies) {
    const pulse = (0.35 + Math.sin(ff.phase * 1.8) * 0.65) * visibility;
    if (pulse <= 0.05) continue;
    const g = ctx.createRadialGradient(ff.x, ff.y, 0.5, ff.x, ff.y, ff.radius * 5.2);
    g.addColorStop(0, `rgba(255, 246, 150, ${(pulse * 0.95).toFixed(2)})`);
    g.addColorStop(0.45, `rgba(218, 255, 118, ${(pulse * 0.42).toFixed(2)})`);
    g.addColorStop(1, 'rgba(218, 255, 118, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ff.x, ff.y, ff.radius * 5.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawChargeMeter(ctx, world) {
  if (world.castState !== 'charging') return;
  const spot = getCurrentSpot(world);
  const bx = spot.anglerX - 60;
  const by = spot.anglerY - 120;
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
  ctx.fillText(`DAYA LEMPAR: ${Math.round(world.chargePower * 100)}%`, bx + bw / 2, by - 9);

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
  const x = world.hookPos.x;
  const y = WATERLINE_Y - 58;
  const ratio = Math.max(0, world.biteTimer / world.biteMaxTime);

  ctx.save();
  // Lingkaran timing menyusut di atas pelampung
  ctx.strokeStyle = 'rgba(255, 210, 76, 0.92)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, WATERLINE_Y, 18 + ratio * 42, 0, Math.PI * 2);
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
  ctx.fillText('STRIKE! SENTAK!', x, y - 2);
  ctx.fillStyle = '#ffe58f';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText('KLIK / TEKAN [SPASI]', x, y + 13);
  ctx.restore();
}

function drawTensionHud(ctx, world) {
  if (world.castState !== 'fighting' || !world.activeFish) return;

  const fish = world.activeFish;
  const sp = fish.species;
  const rod = getActiveRod(world);
  const rarity = RARITY_META[sp.rarity] || RARITY_META.umum;
  const isThrash = world.fishMood === 'thrash';

  // Panel Tension ditempatkan rapi di kanan atas (di langit, TIDAK menutupi ikan di air!)
  const w = 392;
  const h = 158;
  const x = VIEW_WIDTH - w - 22;
  const y = 84;

  ctx.save();
  drawRoundedBox(ctx, x, y, w, h, 16);
  ctx.fillStyle = 'rgba(13, 17, 32, 0.90)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = isThrash ? '#ff6247' : '#58df9b';
  ctx.stroke();

  // Header spesies & status baca ikan
  ctx.textAlign = 'left';
  ctx.fillStyle = rarity.color;
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  ctx.fillText(`${rarity.label.toUpperCase()} • ${fish.weightKg.toFixed(1)} kg`, x + 16, y + 23);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillText(sp.name, x + 16, y + 48, w - 16 - 196);

  // Badge instruksi baca ikan
  drawRoundedBox(ctx, x + w - 186, y + 12, 170, 36, 10);
  ctx.fillStyle = isThrash ? 'rgba(255, 86, 64, 0.92)' : 'rgba(46, 196, 118, 0.92)';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillText(isThrash ? 'BERONTAK! LEPAS!' : 'TENANG • GULUNG!', x + w - 101, y + 35);

  // Bar Tension Meter
  const barX = x + 16;
  const barY = y + 66;
  const barW = w - 32;
  const barH = 26;

  drawRoundedBox(ctx, barX, barY, barW, barH, 8);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fill();

  // Zona Kendur (kiri), Zona Aman Hijau (tengah), Zona Putus Merah (kanan)
  const safeStart = 0.5 - rod.safeZoneWidth * 0.5;
  const safeEnd = 0.5 + rod.safeZoneWidth * 0.5;
  ctx.fillStyle = 'rgba(86, 178, 255, 0.34)';
  ctx.fillRect(barX + 2, barY + 2, barW * safeStart - 2, barH - 4);
  ctx.fillStyle = 'rgba(66, 218, 134, 0.65)';
  ctx.fillRect(barX + barW * safeStart, barY + 2, barW * rod.safeZoneWidth, barH - 4);
  ctx.fillStyle = 'rgba(255, 82, 66, 0.62)';
  ctx.fillRect(barX + barW * safeEnd, barY + 2, barW * (1 - safeEnd) - 2, barH - 4);

  // Label kecil di dalam bar
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#eaf6ff';
  ctx.textAlign = 'center';
  ctx.fillText('ZONA AMAN', barX + barW * 0.5, barY + 17);

  // Jarum penunjuk tegangan aktif
  const needleX = barX + Math.max(0, Math.min(1, world.lineTension)) * barW;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(needleX - 3, barY - 4, 6, barH + 8);
  ctx.strokeStyle = '#121826';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(needleX - 3, barY - 4, 6, barH + 8);

  // Bar Progres Tarikan (Landing)
  const progY = y + 114;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cde0f5';
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  ctx.fillText('TARIKAN IKAN', barX, progY - 5);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd24c';
  ctx.fillText(`${Math.round(world.reelProgress * 100)}%`, barX + barW, progY - 5);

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

  ctx.save();
  // Bar HUD atas ramping di langit (0..66px), jauh dari permukaan air (344px)
  ctx.fillStyle = 'rgba(13, 15, 30, 0.84)';
  ctx.fillRect(0, 0, VIEW_WIDTH, 66);
  ctx.fillStyle = 'rgba(255, 198, 108, 0.42)';
  ctx.fillRect(0, 65, VIEW_WIDTH, 2);

  // Kiri: Hari, Jam & Fase Senja
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd573';
  ctx.font = 'bold 21px "Trebuchet MS", sans-serif';
  ctx.fillText(`HARI ${world.day}  •  ${formatClock(world.clockMinutes)}`, 20, 29);
  ctx.fillStyle = '#c8d6ea';
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  ctx.fillText(`${phase.label.toUpperCase()}  •  ${spot.name}`, 20, 51);

  // Tombol ganti spot (panah kiri/kanan)
  drawHudPill(ctx, world, input, 'btn_prev_spot', 252, 14, 34, 38, '◀', 'prev_spot');
  drawHudPill(ctx, world, input, 'btn_next_spot', 292, 14, 34, 38, '▶', 'next_spot');

  // Tengah-Kiri: Progress Target Harian
  const tx = 346;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#dce6f5';
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  const met = totalDayWorth >= world.targetCoins;
  ctx.fillText(
    met ? `TARGET HARI TERCAPAI ✓ (${totalDayWorth} Koin)` : `TARGET HARI: ${totalDayWorth} / ${world.targetCoins} Koin`,
    tx,
    25,
  );
  drawRoundedBox(ctx, tx, 34, 240, 18, 7);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fill();
  drawRoundedBox(ctx, tx + 2, 36, Math.max(8, 236 * targetRatio), 14, 5);
  ctx.fillStyle = met ? '#54de94' : '#f5b342';
  ctx.fill();

  // Tengah-Kanan: Koin & Keranjang Terhitung
  drawRoundedBox(ctx, 610, 10, 152, 46, 11);
  ctx.fillStyle = 'rgba(255, 210, 76, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 76, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#ffe59c';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.fillText('KOIN ANDA', 624, 26);
  ctx.fillStyle = '#ffd24c';
  ctx.font = 'bold 23px "Trebuchet MS", sans-serif';
  ctx.fillText(`${world.coins}`, 624, 49);

  drawRoundedBox(ctx, 774, 10, 218, 46, 11);
  ctx.fillStyle = 'rgba(110, 216, 255, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(110, 216, 255, 0.48)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#bce9ff';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.fillText('KERANJANG TANGKAPAN', 788, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillText(`${world.basket.length}/${boat.basketCap} Ikan • ${basketVal} K`, 788, 49);

  // Kanan: Tombol Log [L], Toko [S], Bantuan [H], Suara [M]
  drawHudPill(ctx, world, input, 'btn_hud_log', 1008, 12, 84, 42, 'Log [L]', 'toggle_log', world.activePanel === 'log');
  drawHudPill(ctx, world, input, 'btn_hud_shop', 1100, 12, 92, 42, 'Toko [S]', 'toggle_shop', world.activePanel === 'shop');
  drawHudPill(ctx, world, input, 'btn_hud_help', 1200, 12, 32, 42, '?', 'toggle_tutorial', world.activePanel === 'tutorial');
  drawHudPill(ctx, world, input, 'btn_hud_mute', 1238, 12, 30, 42, audio && audio.isMuted() ? '✕' : '♪', 'toggle_mute');

  ctx.restore();
}

function drawHudPill(ctx, world, input, id, x, y, w, h, label, action, active = false) {
  const hovered = input.hoverRegionId === id;
  drawRoundedBox(ctx, x, y, w, h, 9);
  ctx.fillStyle = active
    ? '#f2a838'
    : hovered
      ? 'rgba(255, 206, 118, 0.34)'
      : 'rgba(255, 255, 255, 0.12)';
  ctx.fill();
  ctx.strokeStyle = active ? '#ffe59c' : 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = active ? '#181020' : '#ffffff';
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  ctx.fillText(label, x + w / 2, y + h / 2 + 6);
  registerButton(world, id, x, y, w, h, action);
}

function drawBottomDock(ctx, world, input) {
  const rod = getActiveRod(world);
  const y = VIEW_HEIGHT - 56;

  ctx.save();
  // Pemilih umpan [1-3] kompak di pojok kiri bawah
  BAITS.forEach((bait, idx) => {
    const x = 18 + idx * 186;
    const w = 176;
    const h = 42;
    const selected = world.selectedBaitId === bait.id;
    const stockText = bait.infinite ? '∞' : `x${world.baitStock[bait.id] || 0}`;

    drawRoundedBox(ctx, x, y, w, h, 10);
    ctx.fillStyle = selected ? 'rgba(245, 178, 72, 0.92)' : 'rgba(13, 18, 34, 0.84)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#fff1c2' : 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = bait.color;
    ctx.beginPath();
    ctx.arc(x + 16, y + 21, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = selected ? '#1c1222' : '#eef5ff';
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillText(`[${bait.key}] ${bait.shortName}`, x + 28, y + 26);

    ctx.textAlign = 'right';
    ctx.fillStyle = selected ? '#2c1c0b' : '#ffd24c';
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.fillText(stockText, x + w - 10, y + 26);

    registerButton(world, `btn_bait_${bait.id}`, x, y, w, h, 'select_bait', bait.id);
  });

  // Pemilih Spot cepat & info joran di kanan bawah
  const spotStartX = VIEW_WIDTH - 492;
  SPOTS.forEach((sp, idx) => {
    const sx = spotStartX + idx * 158;
    const sw = 150;
    const sh = 42;
    const active = world.spotIndex === idx;
    const unlocked = isSpotUnlocked(world, sp.id);

    drawRoundedBox(ctx, sx, y, sw, sh, 10);
    ctx.fillStyle = active
      ? 'rgba(84, 198, 232, 0.90)'
      : unlocked
        ? 'rgba(13, 18, 34, 0.82)'
        : 'rgba(13, 18, 34, 0.56)';
    ctx.fill();
    ctx.strokeStyle = active ? '#e2f9ff' : 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = active ? '#0b1b26' : unlocked ? '#e4effa' : '#8ea0b5';
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.fillText(unlocked ? sp.name : `🔒 ${sp.name}`, sx + sw / 2, y + 26);
    registerButton(world, `btn_spot_${sp.id}`, sx, y, sw, sh, 'select_spot', idx);
  });

  // Petunjuk singkat di tengah bawah saat idle
  if (world.castState === 'idle') {
    const hint = `Tahan Klik / [Spasi] untuk Lempar  •  ${rod.name}`;
    drawRoundedBox(ctx, 530, y + 4, 240, 34, 9);
    ctx.fillStyle = 'rgba(13, 18, 34, 0.72)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe4a8';
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.fillText(hint, 650, y + 25);
  }
  ctx.restore();
}

function drawStatusBanner(ctx, world) {
  if (!world.statusBanner || world.statusBannerTimer <= 0) return;
  ctx.save();
  const alpha = Math.min(1, world.statusBannerTimer * 1.4);
  ctx.globalAlpha = alpha;
  const w = 480;
  const x = (VIEW_WIDTH - w) / 2;
  const y = 84;
  drawRoundedBox(ctx, x, y, w, 40, 12);
  ctx.fillStyle = 'rgba(18, 22, 42, 0.90)';
  ctx.fill();
  ctx.strokeStyle = '#ffd24c';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff5d6';
  ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
  ctx.fillText(world.statusBanner, x + w / 2, y + 26);
  ctx.restore();
}
