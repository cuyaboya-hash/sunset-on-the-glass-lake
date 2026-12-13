// Pier Tackle Shop logic: selling catches, choosing bait, and gear upgrades.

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
    world.shopFeedback = 'Your basket is empty. Catch some fish first!';
    return 0;
  }
  const earned = getBasketSellValue(world);
  const count = world.basket.length;
  world.coins += earned;
  world.dayEarnedCoins += earned;
  world.totalEarnedCoins += earned;
  world.basket = [];
  world.shopFeedback = `Sold ${count} fish for +${earned} Coins!`;
  if (audio) audio.playCoinChime();
  return earned;
}

export function purchaseRodUpgrade(world, audio) {
  const nextRod = getNextRodUpgrade(world);
  if (!nextRod) {
    world.shopFeedback = 'Your rod is already at the highest level!';
    return false;
  }
  if (world.coins < nextRod.cost) {
    world.shopFeedback = `Not enough coins (need ${nextRod.cost} Coins).`;
    return false;
  }
  world.coins -= nextRod.cost;
  world.rodLevel = nextRod.level;
  world.shopFeedback = `Purchased ${nextRod.name}!`;
  if (audio) audio.playCoinChime();
  return true;
}

export function purchaseBoatUpgrade(world, audio) {
  const nextBoat = getNextBoatUpgrade(world);
  if (!nextBoat) {
    world.shopFeedback = 'Your boat is already at the highest level!';
    return false;
  }
  if (world.coins < nextBoat.cost) {
    world.shopFeedback = `Not enough coins (need ${nextBoat.cost} Coins).`;
    return false;
  }
  world.coins -= nextBoat.cost;
  world.boatLevel = nextBoat.level;
  world.shopFeedback = `Unlocked ${nextBoat.name} & the ${nextBoat.unlocksSpot} spot!`;
  if (audio) audio.playCoinChime();
  return true;
}

export function purchaseBaitPack(world, baitId, audio) {
  const bait = BAITS.find((item) => item.id === baitId);
  if (!bait || bait.infinite) return false;
  if (world.coins < bait.packCost) {
    world.shopFeedback = `Not enough coins for ${bait.name} (${bait.packCost} Coins).`;
    return false;
  }
  world.coins -= bait.packCost;
  world.baitStock[bait.id] = (world.baitStock[bait.id] || 0) + bait.packQty;
  world.selectedBaitId = bait.id;
  world.shopFeedback = `Bought +${bait.packQty} ${bait.name}. Equipped right away!`;
  if (audio) audio.playCoinChime();
  return true;
}

export function selectBait(world, baitId) {
  const bait = BAITS.find((item) => item.id === baitId);
  if (!bait) return false;
  if (!bait.infinite && (world.baitStock[bait.id] || 0) <= 0) {
    world.statusBanner = `Out of ${bait.name} — buy more in Shop [S]!`;
    world.statusBannerTimer = 2.6;
    return false;
  }
  world.selectedBaitId = bait.id;
  world.statusBanner = `Active bait: ${bait.name}`;
  world.statusBannerTimer = 1.8;
  return true;
}

export function isSpotUnlocked(world, spotId) {
  const spot = SPOTS.find((item) => item.id === spotId);
  if (!spot) return false;
  return world.boatLevel >= spot.requiredBoatLevel;
}
