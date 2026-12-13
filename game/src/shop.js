// Logika Warung Pancing Dermaga: penjualan hasil tangkapan, pemilihan umpan, dan upgrade perlengkapan.

import { BAITS, BOAT_UPGRADES, ROD_UPGRADES, SPOTS } from './config.js';

export function getActiveRod(world) {
  return ROD_UPGRADES.find((item) => item.level === world.rodLevel) || ROD_UPGRADES[0];
}

export function getActiveBoat(world) {
  return BOAT_UPGRADES.find((item) => item.level === world.boatLevel) || BOAT_UPGRADES[0];
}

export function getNextRodUpgrade(world) {
  return ROD_UPGRADES.find((item) => item.level === world.rodLevel + 1) || null;
}

export function getNextBoatUpgrade(world) {
  return BOAT_UPGRADES.find((item) => item.level === world.boatLevel + 1) || null;
}

export function getActiveBait(world) {
  return BAITS.find((item) => item.id === world.selectedBaitId) || BAITS[0];
}

export function getBasketSellValue(world) {
  const boat = getActiveBoat(world);
  const raw = world.basket.reduce((sum, entry) => sum + entry.value, 0);
  return Math.round(raw * boat.sellBonus);
}

export function sellAllBasketFish(world, audio) {
  if (!world.basket.length) {
    world.shopFeedback = 'Keranjang masih kosong. Pancing ikan dulu!';
    return 0;
  }
  const earned = getBasketSellValue(world);
  const count = world.basket.length;
  world.coins += earned;
  world.dayEarnedCoins += earned;
  world.totalEarnedCoins += earned;
  world.basket = [];
  world.shopFeedback = `Terjual ${count} ikan seharga +${earned} Koin!`;
  if (audio) audio.playCoinChime();
  return earned;
}

export function purchaseRodUpgrade(world, audio) {
  const nextRod = getNextRodUpgrade(world);
  if (!nextRod) {
    world.shopFeedback = 'Joran sudah di tingkat tertinggi!';
    return false;
  }
  if (world.coins < nextRod.cost) {
    world.shopFeedback = `Koin belum cukup (butuh ${nextRod.cost} Koin).`;
    return false;
  }
  world.coins -= nextRod.cost;
  world.rodLevel = nextRod.level;
  world.shopFeedback = `Berhasil membeli ${nextRod.name}!`;
  if (audio) audio.playCoinChime();
  return true;
}

export function purchaseBoatUpgrade(world, audio) {
  const nextBoat = getNextBoatUpgrade(world);
  if (!nextBoat) {
    world.shopFeedback = 'Perahu sudah di tingkat tertinggi!';
    return false;
  }
  if (world.coins < nextBoat.cost) {
    world.shopFeedback = `Koin belum cukup (butuh ${nextBoat.cost} Koin).`;
    return false;
  }
  world.coins -= nextBoat.cost;
  world.boatLevel = nextBoat.level;
  world.shopFeedback = `Berhasil membuka ${nextBoat.name} & spot ${nextBoat.unlocksSpot}!`;
  if (audio) audio.playCoinChime();
  return true;
}

export function purchaseBaitPack(world, baitId, audio) {
  const bait = BAITS.find((item) => item.id === baitId);
  if (!bait || bait.infinite) return false;
  if (world.coins < bait.packCost) {
    world.shopFeedback = `Koin belum cukup untuk ${bait.name} (${bait.packCost} Koin).`;
    return false;
  }
  world.coins -= bait.packCost;
  world.baitStock[bait.id] = (world.baitStock[bait.id] || 0) + bait.packQty;
  world.selectedBaitId = bait.id;
  world.shopFeedback = `Membeli +${bait.packQty} ${bait.name}. Langsung terpasang!`;
  if (audio) audio.playCoinChime();
  return true;
}

export function selectBait(world, baitId) {
  const bait = BAITS.find((item) => item.id === baitId);
  if (!bait) return false;
  if (!bait.infinite && (world.baitStock[bait.id] || 0) <= 0) {
    world.statusBanner = `Stok ${bait.name} habis — beli di Toko [S]!`;
    world.statusBannerTimer = 2.6;
    return false;
  }
  world.selectedBaitId = bait.id;
  world.statusBanner = `Umpan aktif: ${bait.name}`;
  world.statusBannerTimer = 1.8;
  return true;
}

export function isSpotUnlocked(world, spotId) {
  const spot = SPOTS.find((item) => item.id === spotId);
  if (!spot) return false;
  return world.boatLevel >= spot.requiredBoatLevel;
}
