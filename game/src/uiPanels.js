// Renderer panel antarmuka overlay: Log Harian, Warung Pancing (Toko), Ringkasan Hari, Tutorial, dan Kartu Tangkapan.

import {
  BAITS,
  RARITY_META,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  formatClock,
} from './config.js';
import { drawSpeciesFish } from './fishDraw.js';
import {
  getActiveBoat,
  getActiveRod,
  getBasketSellValue,
  getNextBoatUpgrade,
  getNextRodUpgrade,
} from './shop.js';
import { getSpeciesById } from './species.js';

export function drawRoundedBox(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function registerButton(world, id, x, y, w, h, action, payload = null) {
  world.uiRegions.push({ id, x, y, w, h, action, payload });
}

export function drawCatchPopup(ctx, world) {
  const item = world.lastCatch;
  if (!item || world.castState !== 'caught') return;

  const species = getSpeciesById(item.speciesId);
  const rarity = RARITY_META[item.rarity] || RARITY_META.umum;
  const w = 470;
  const h = 216;
  const x = (VIEW_WIDTH - w) / 2;
  const y = 134;

  ctx.save();
  drawRoundedBox(ctx, x, y, w, h, 18);
  ctx.fillStyle = 'rgba(14, 17, 34, 0.92)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = rarity.color;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe29a';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillText(item.isNewRecord ? 'TANGKAPAN BARU • REKOR TERBESAR!' : 'IKAN TERTANGKAP!', x + w / 2, y + 34);

  drawSpeciesFish(ctx, species, {
    x: x + w / 2,
    y: y + 96,
    scale: 1.55,
    facing: 1,
    swimPhase: world.time * 7,
    highlightGlow: true,
  });

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "Trebuchet MS", sans-serif';
  ctx.fillText(item.name, x + w / 2, y + 154);

  ctx.fillStyle = rarity.color;
  ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
  ctx.fillText(
    `${rarity.label.toUpperCase()}  •  ${item.lengthCm} cm  •  ${item.weightKg.toFixed(2)} kg  •  +${item.value} Koin`,
    x + w / 2,
    y + 184,
  );

  ctx.fillStyle = 'rgba(232, 224, 210, 0.72)';
  ctx.font = '14px "Trebuchet MS", sans-serif';
  ctx.fillText('Klik atau tekan Spasi untuk lanjut memancing', x + w / 2, y + 206);
  ctx.restore();
}

export function drawActiveOverlay(ctx, world, input) {
  if (!world.activePanel) return;

  // Gelapkan sedikit latar agar pemandangan danau senja tetap terasa di tepi layar
  ctx.save();
  ctx.fillStyle = 'rgba(9, 10, 22, 0.56)';
  ctx.fillRect(0, 68, VIEW_WIDTH, VIEW_HEIGHT - 68);
  ctx.restore();

  if (world.activePanel === 'tutorial') {
    drawTutorialPanel(ctx, world, input);
  } else if (world.activePanel === 'log') {
    drawLogPanel(ctx, world, input);
  } else if (world.activePanel === 'shop') {
    drawShopPanel(ctx, world, input);
  } else if (world.activePanel === 'summary') {
    drawDaySummaryPanel(ctx, world, input);
  }
}

function drawPanelFrame(ctx, world, input, x, y, w, h, title, subtitle, closable = true) {
  ctx.save();
  drawRoundedBox(ctx, x, y, w, h, 20);
  const bg = ctx.createLinearGradient(x, y, x, y + h);
  bg.addColorStop(0, 'rgba(18, 22, 42, 0.96)');
  bg.addColorStop(1, 'rgba(11, 16, 30, 0.96)');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(248, 192, 98, 0.72)';
  ctx.stroke();

  // Header panel
  drawRoundedBox(ctx, x + 2, y + 2, w - 4, 72, 18);
  ctx.fillStyle = 'rgba(248, 174, 82, 0.12)';
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe5a8';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillText(title, x + 28, y + 38);

  ctx.fillStyle = '#c8d4e6';
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillText(subtitle, x + 28, y + 62);

  if (closable) {
    const bx = x + w - 134;
    const by = y + 18;
    const bw = 110;
    const bh = 40;
    const hovered = input.hoverRegionId === 'btn_close_panel';
    drawRoundedBox(ctx, bx, by, bw, bh, 10);
    ctx.fillStyle = hovered ? '#d95d4b' : 'rgba(217, 93, 75, 0.85)';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    ctx.fillText('Tutup [Esc]', bx + bw / 2, by + 26);
    registerButton(world, 'btn_close_panel', bx, by, bw, bh, 'close_panel');
  }
  ctx.restore();
}

function drawTutorialPanel(ctx, world, input) {
  const w = 780;
  const h = 470;
  const x = (VIEW_WIDTH - w) / 2;
  const y = 122;

  drawPanelFrame(
    ctx,
    world,
    input,
    x,
    y,
    w,
    h,
    'SENJA DI DANAU KACA',
    'Mancing santai di bawah langit senja — baca gerak ikan, taklukkan sang legenda!',
    false,
  );

  const steps = [
    ['1. Lempar & Atur Kedalaman', 'Tahan klik kiri atau [Spasi] untuk mengisi tenaga lemparan, lalu lepas. Tahan sebentar saat umpan tenggelam untuk mengangkatnya ke ikan target.'],
    ['2. Sentak Saat Strike', 'Saat pelampung tenggelam dan tanda STRIKE muncul, klik atau tekan [Spasi] tepat waktu untuk mengaitkan ikan.'],
    ['3. Baca Ikan di Tension Meter', 'Saat ikan TENANG, tahan untuk menggulung di zona hijau. Saat ikan BERONTAK, LEPAS tombol agar tali tidak putus!'],
    ['4. Jual & Upgrade di Warung [S]', 'Capai target koin harian, jual hasil keranjang, lalu beli Joran, Umpan [1-3], dan Perahu untuk membuka Teluk Teratai & Palung Kaca.'],
  ];

  ctx.save();
  steps.forEach(([heading, body], idx) => {
    const sy = y + 96 + idx * 74;
    drawRoundedBox(ctx, x + 28, sy, w - 56, 66, 12);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd573';
    ctx.font = 'bold 19px "Trebuchet MS", sans-serif';
    ctx.fillText(heading, x + 44, sy + 22);
    ctx.fillStyle = '#dce6f2';
    ctx.font = '14px "Trebuchet MS", sans-serif';
    wrapShortText(ctx, body, x + 44, sy + 42, w - 88, 16);
  });

  const bx = x + w / 2 - 150;
  const by = y + h - 68;
  const bw = 300;
  const bh = 48;
  const hovered = input.hoverRegionId === 'btn_start_fishing';
  drawRoundedBox(ctx, bx, by, bw, bh, 12);
  ctx.fillStyle = hovered ? '#ffb845' : '#f29f2e';
  ctx.fill();
  ctx.fillStyle = '#1b1124';
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillText('MULAI MEMANCING [SPASI]', bx + bw / 2, by + 31, bw - 24);
  registerButton(world, 'btn_start_fishing', bx, by, bw, bh, 'close_panel');
  ctx.restore();
}

function drawLogPanel(ctx, world, input) {
  const w = 1040;
  const h = 574;
  const x = (VIEW_WIDTH - w) / 2;
  const y = 88;
  const pendingBasket = getBasketSellValue(world);
  const totalDayWorth = world.dayEarnedCoins + pendingBasket;
  const targetMet = totalDayWorth >= world.targetCoins;

  drawPanelFrame(
    ctx,
    world,
    input,
    x,
    y,
    w,
    h,
    `CATATAN TANGKAPAN • HARI ${world.day}`,
    `Total tangkapan hari ini: ${world.dayLog.length} ekor  |  Rekor spesies tercatat: ${Object.keys(world.allTimeRecords).length}/10`,
  );

  ctx.save();
  // Ringkasan 3 kartu angka besar di atas tabel (sangat terbaca saat screenshot dikecilkan!)
  const cards = [
    {
      label: 'TANGKAPAN HARI INI',
      val: `${world.dayLog.length} Ekor`,
      sub: `Keranjang aktif: ${world.basket.length} ikan`,
      accent: '#7cd4ff',
    },
    {
      label: 'NILAI HASIL HARI INI',
      val: `${totalDayWorth} Koin`,
      sub: `Terjual ${world.dayEarnedCoins} + Keranjang ${pendingBasket}`,
      accent: '#ffd24c',
    },
    {
      label: `TARGET HARI ${world.day}`,
      val: targetMet ? 'TERCAPAI ✓' : `${totalDayWorth} / ${world.targetCoins}`,
      sub: targetMet ? `Melampaui target ${world.targetCoins} Koin!` : `Kurang ${Math.max(0, world.targetCoins - totalDayWorth)} Koin lagi`,
      accent: targetMet ? '#63e29a' : '#ff9a5a',
    },
  ];

  const cardW = 314;
  const cardGap = 20;
  cards.forEach((c, idx) => {
    const cx = x + 28 + idx * (cardW + cardGap);
    const cy = y + 88;
    drawRoundedBox(ctx, cx, cy, cardW, 92, 14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#c5d3e6';
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.fillText(c.label, cx + 16, cy + 25);

    ctx.fillStyle = c.accent;
    ctx.font = 'bold 31px "Trebuchet MS", sans-serif';
    ctx.fillText(c.val, cx + 16, cy + 60);

    ctx.fillStyle = '#dbe5f2';
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.fillText(c.sub, cx + 16, cy + 81);
  });

  // Daftar tangkapan dengan gambar ikan asli dari fishDraw.js
  const listY = y + 196;
  const rowH = 58;
  const visibleRows = world.dayLog.slice(0, 6);

  if (visibleRows.length === 0) {
    drawRoundedBox(ctx, x + 28, listY, w - 56, 200, 14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c8d6e8';
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillText('Belum ada tangkapan hari ini. Lempar kailmu ke Danau Kaca!', x + w / 2, listY + 108);
  } else {
    visibleRows.forEach((entry, idx) => {
      const ry = listY + idx * (rowH + 4);
      const sp = getSpeciesById(entry.speciesId);
      const rarity = RARITY_META[entry.rarity] || RARITY_META.umum;

      drawRoundedBox(ctx, x + 28, ry, w - 56, rowH, 12);
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(255, 255, 255, 0.075)' : 'rgba(255, 255, 255, 0.045)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Gambar ikan orisinal di sebelah kiri baris
      drawSpeciesFish(ctx, sp, {
        x: x + 88,
        y: ry + rowH / 2,
        scale: 0.78,
        facing: 1,
        swimPhase: idx * 1.1,
      });

      // Nama & spot
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 21px "Trebuchet MS", sans-serif';
      ctx.fillText(entry.name, x + 150, ry + 27);

      ctx.fillStyle = '#b9c9de';
      ctx.font = '14px "Trebuchet MS", sans-serif';
      ctx.fillText(`${entry.spotName} • ${formatClock(entry.clock)}`, x + 150, ry + 48);

      // Badge raritas
      drawRoundedBox(ctx, x + 430, ry + 14, 134, 30, 8);
      ctx.fillStyle = rarity.bg;
      ctx.fill();
      ctx.strokeStyle = rarity.color;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = rarity.color;
      ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
      ctx.fillText(rarity.label.toUpperCase(), x + 497, ry + 34);

      // Ukuran & bobot
      ctx.textAlign = 'left';
      ctx.fillStyle = '#eaf2fc';
      ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
      ctx.fillText(`${entry.weightKg.toFixed(2)} kg`, x + 595, ry + 36);
      ctx.fillStyle = '#b9c9de';
      ctx.font = '16px "Trebuchet MS", sans-serif';
      ctx.fillText(`(${entry.lengthCm} cm)`, x + 695, ry + 36);

      // Rekor badge
      if (entry.isNewRecord) {
        drawRoundedBox(ctx, x + 782, ry + 15, 92, 28, 7);
        ctx.fillStyle = 'rgba(255, 210, 76, 0.24)';
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd24c';
        ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
        ctx.fillText('REKOR ★', x + 828, ry + 34);
      }

      // Nilai koin besar di kanan
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffd24c';
      ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
      ctx.fillText(`+${entry.value} Koin`, x + w - 44, ry + 38);
    });
  }
  ctx.restore();
}

function drawShopPanel(ctx, world, input) {
  const w = 1080;
  const h = 582;
  const x = (VIEW_WIDTH - w) / 2;
  const y = 84;
  const rod = getActiveRod(world);
  const boat = getActiveBoat(world);
  const nextRod = getNextRodUpgrade(world);
  const nextBoat = getNextBoatUpgrade(world);
  const basketVal = getBasketSellValue(world);

  drawPanelFrame(
    ctx,
    world,
    input,
    x,
    y,
    w,
    h,
    'WARUNG PANCING DERMAGA',
    `Koin Anda: ${world.coins} Koin   •   Bonus Harga Perahu: +${Math.round((boat.sellBonus - 1) * 100)}%   •   ${world.shopFeedback}`,
  );

  ctx.save();
  // KOLOM KIRI: Keranjang & Penjualan
  const leftX = x + 26;
  const leftY = y + 88;
  const leftW = 418;
  const leftH = h - 114;

  drawRoundedBox(ctx, leftX, leftY, leftW, leftH, 16);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 76, 0.32)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe29a';
  ctx.font = 'bold 23px "Trebuchet MS", sans-serif';
  ctx.fillText(`KERANJANG (${world.basket.length}/${boat.basketCap})`, leftX + 20, leftY + 34);

  ctx.fillStyle = '#ffd24c';
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.fillText(`${basketVal} Koin`, leftX + 20, leftY + 76);

  ctx.fillStyle = '#bdd0e6';
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillText(`Pendapatan terjual hari ini: ${world.dayEarnedCoins} Koin`, leftX + 20, leftY + 100);

  // Preview ikan di keranjang
  const preview = world.basket.slice(0, 5);
  if (preview.length === 0) {
    ctx.fillStyle = 'rgba(200, 215, 232, 0.65)';
    ctx.font = '16px "Trebuchet MS", sans-serif';
    ctx.fillText('Keranjang kosong — siap memancing lagi!', leftX + 20, leftY + 165);
  } else {
    preview.forEach((fish, idx) => {
      const fy = leftY + 118 + idx * 46;
      const sp = getSpeciesById(fish.speciesId);
      drawRoundedBox(ctx, leftX + 16, fy, leftW - 32, 40, 9);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fill();
      drawSpeciesFish(ctx, sp, { x: leftX + 52, y: fy + 20, scale: 0.56, facing: 1 });
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
      ctx.fillText(`${fish.name} (${fish.weightKg.toFixed(1)} kg)`, leftX + 90, fy + 26);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffd24c';
      ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
      ctx.fillText(`+${fish.value}`, leftX + leftW - 28, fy + 26);
      ctx.textAlign = 'left';
    });
  }

  // Tombol Jual Semua
  const sellX = leftX + 18;
  const sellY = leftY + leftH - 114;
  const sellW = leftW - 36;
  const sellH = 52;
  const canSell = world.basket.length > 0;
  drawRoundedBox(ctx, sellX, sellY, sellW, sellH, 12);
  ctx.fillStyle = canSell
    ? input.hoverRegionId === 'btn_sell_all'
      ? '#49db8a'
      : '#34bf74'
    : 'rgba(120, 134, 152, 0.35)';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = canSell ? '#0b2217' : '#96a5b8';
  ctx.font = 'bold 21px "Trebuchet MS", sans-serif';
  ctx.fillText(canSell ? `JUAL SEMUA (+${basketVal} KOIN)` : 'KERANJANG KOSONG', sellX + sellW / 2, sellY + 34);
  if (canSell) {
    registerButton(world, 'btn_sell_all', sellX, sellY, sellW, sellH, 'sell_all');
  }

  // Tombol Akhiri Hari
  const endY = leftY + leftH - 52;
  drawRoundedBox(ctx, sellX, endY, sellW, 40, 10);
  ctx.fillStyle = input.hoverRegionId === 'btn_end_day' ? 'rgba(248, 178, 86, 0.34)' : 'rgba(248, 178, 86, 0.18)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(248, 178, 86, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#ffe3a8';
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  ctx.fillText('Akhiri Hari & Lihat Ringkasan', sellX + sellW / 2, endY + 26);
  registerButton(world, 'btn_end_day', sellX, endY, sellW, 40, 'end_day');

  // KOLOM KANAN: Upgrade Joran, Perahu & Umpan Khusus
  const rightX = leftX + leftW + 22;
  const rightW = w - leftW - 74;

  // Kartu Upgrade Joran
  drawUpgradeCard(ctx, world, input, {
    id: 'btn_buy_rod',
    x: rightX,
    y: leftY,
    w: rightW,
    h: 126,
    category: `JORAN AKTIF: ${rod.name.toUpperCase()} (LV.${rod.level})`,
    title: nextRod ? `Upgrade: ${nextRod.name}` : 'Joran Maksimal Terpasang',
    desc: nextRod ? nextRod.desc : 'Jangkauan penuh & kontrol tegangan tertinggi sudah aktif.',
    cost: nextRod ? nextRod.cost : null,
    action: 'buy_rod',
    accent: '#56c2e6',
  });

  // Kartu Upgrade Perahu
  drawUpgradeCard(ctx, world, input, {
    id: 'btn_buy_boat',
    x: rightX,
    y: leftY + 140,
    w: rightW,
    h: 126,
    category: `PERAHU AKTIF: ${boat.name.toUpperCase()} (LV.${boat.level})`,
    title: nextBoat ? `Upgrade: ${nextBoat.name}` : 'Perahu Lentera Kaca Aktif',
    desc: nextBoat ? nextBoat.desc : 'Semua spot Danau Kaca terbuka dengan kapasitas 18 ikan.',
    cost: nextBoat ? nextBoat.cost : null,
    action: 'buy_boat',
    accent: '#63e29a',
  });

  // Bagian Umpan Khusus (2 kartu sejajar)
  const baitY = leftY + 282;
  const baitH = leftH - 282;
  const baitW = (rightW - 16) / 2;
  const specialBaits = BAITS.filter((b) => !b.infinite);

  specialBaits.forEach((bait, idx) => {
    const bx = rightX + idx * (baitW + 16);
    const stock = world.baitStock[bait.id] || 0;
    const canAfford = world.coins >= bait.packCost;
    drawRoundedBox(ctx, bx, baitY, baitW, baitH, 14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.strokeStyle = bait.color;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = bait.color;
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.fillText(`UMPAN [${bait.key}] • STOK: ${stock}`, bx + 16, baitY + 26);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillText(`${bait.name} (+${bait.packQty})`, bx + 16, baitY + 56);

    ctx.fillStyle = '#c8d6e8';
    ctx.font = '14px "Trebuchet MS", sans-serif';
    wrapShortText(ctx, bait.desc, bx + 16, baitY + 80, baitW - 32, 19);

    const btnId = `btn_buy_bait_${bait.id}`;
    const btnY = baitY + baitH - 52;
    drawRoundedBox(ctx, bx + 16, btnY, baitW - 32, 38, 10);
    ctx.fillStyle = canAfford
      ? input.hoverRegionId === btnId
        ? '#ffd24c'
        : '#f2b134'
      : 'rgba(120, 134, 152, 0.35)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = canAfford ? '#1a1120' : '#96a5b8';
    ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
    ctx.fillText(`Beli ${bait.packCost} Koin`, bx + baitW / 2, btnY + 25);
    if (canAfford) {
      registerButton(world, btnId, bx + 16, btnY, baitW - 32, 38, 'buy_bait', bait.id);
    }
  });
  ctx.restore();
}

function drawUpgradeCard(ctx, world, input, cfg) {
  const canAfford = cfg.cost !== null && world.coins >= cfg.cost;
  drawRoundedBox(ctx, cfg.x, cfg.y, cfg.w, cfg.h, 14);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.065)';
  ctx.fill();
  ctx.strokeStyle = cfg.accent;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = cfg.accent;
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  ctx.fillText(cfg.category, cfg.x + 18, cfg.y + 26);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillText(cfg.title, cfg.x + 18, cfg.y + 60);

  ctx.fillStyle = '#d0dced';
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillText(cfg.desc, cfg.x + 18, cfg.y + 92);

  const btnW = 166;
  const btnH = 48;
  const btnX = cfg.x + cfg.w - btnW - 18;
  const btnY = cfg.y + (cfg.h - btnH) / 2;

  drawRoundedBox(ctx, btnX, btnY, btnW, btnH, 11);
  if (cfg.cost === null) {
    ctx.fillStyle = 'rgba(99, 226, 154, 0.25)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8ef0b8';
    ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
    ctx.fillText('MAKSIMAL ✓', btnX + btnW / 2, btnY + 30);
  } else {
    ctx.fillStyle = canAfford
      ? input.hoverRegionId === cfg.id
        ? '#ffd24c'
        : '#f2b134'
      : 'rgba(120, 134, 152, 0.35)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = canAfford ? '#1a1120' : '#96a5b8';
    ctx.font = 'bold 19px "Trebuchet MS", sans-serif';
    ctx.fillText(`Beli ${cfg.cost} Koin`, btnX + btnW / 2, btnY + 31);
    if (canAfford) {
      registerButton(world, cfg.id, btnX, btnY, btnW, btnH, cfg.action);
    }
  }
}

function drawDaySummaryPanel(ctx, world, input) {
  const sum = world.daySummary;
  if (!sum) return;
  const w = 700;
  const h = 440;
  const x = (VIEW_WIDTH - w) / 2;
  const y = 136;

  drawPanelFrame(
    ctx,
    world,
    input,
    x,
    y,
    w,
    h,
    `RINGKASAN SENJA • HARI ${sum.day}`,
    sum.reached
      ? `Target harian tercapai! Bonus +${sum.bonus} Koin ditambahkan ke dompet.`
      : 'Matahari telah terbenam. Siapkan strategi terbaik untuk esok hari!',
    false,
  );

  ctx.save();
  const rows = [
    ['Jumlah Tangkapan', `${sum.catchCount} ekor`],
    ['Total Nilai Hari Ini', `${sum.totalValue} Koin`],
    ['Target Pendapatan Harian', `${sum.targetCoins} Koin (${sum.reached ? 'TERCAPAI ✓' : 'BELUM TERCAPAI'})`],
    ['Ikan Terbesar', sum.biggest ? `${sum.biggest.name} — ${sum.biggest.weightKg.toFixed(2)} kg (${sum.biggest.lengthCm} cm)` : 'Belum ada tangkapan'],
    ['Total Koin Sekarang', `${world.coins} Koin`],
  ];

  rows.forEach(([label, value], idx) => {
    const ry = y + 98 + idx * 48;
    drawRoundedBox(ctx, x + 32, ry, w - 64, 40, 10);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c4d3e6';
    ctx.font = '17px "Trebuchet MS", sans-serif';
    ctx.fillText(label, x + 48, ry + 26);

    ctx.textAlign = 'right';
    ctx.fillStyle = idx === 1 || idx === 4 ? '#ffd24c' : '#ffffff';
    ctx.font = 'bold 19px "Trebuchet MS", sans-serif';
    ctx.fillText(value, x + w - 48, ry + 26);
  });

  const bx = x + w / 2 - 150;
  const by = y + h - 72;
  const bw = 300;
  const bh = 48;
  drawRoundedBox(ctx, bx, by, bw, bh, 12);
  ctx.fillStyle = input.hoverRegionId === 'btn_next_day' ? '#ffb845' : '#f29f2e';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1b1124';
  ctx.font = 'bold 21px "Trebuchet MS", sans-serif';
  ctx.fillText(`LANJUT KE HARI ${sum.day + 1} [SPASI]`, bx + bw / 2, by + 31);
  registerButton(world, 'btn_next_day', bx, by, bw, bh, 'next_day');
  ctx.restore();
}

function wrapShortText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let offsetY = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + offsetY);
      line = word;
      offsetY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, y + offsetY);
  }
}
