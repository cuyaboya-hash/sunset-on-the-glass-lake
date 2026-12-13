// Mouse and keyboard input handling for Sunset on the Glass Lake.

import { BAITS, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import {
  purchaseBaitPack,
  purchaseBoatUpgrade,
  purchaseRodUpgrade,
  selectBait,
  sellAllBasketFish,
} from './shop.js';
import {
  beginActionPress,
  finishDay,
  releaseActionPress,
  setSpotByIndex,
  startNextDay,
  switchSpot,
} from './world.js';

export function createInputController(canvas, world, audio) {
  const input = {
    isActionHeld: false,
    pointerX: 0,
    pointerY: 0,
    hoverRegionId: null,
  };

  function toLogicalCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = VIEW_WIDTH / Math.max(1, rect.width);
    const scaleY = VIEW_HEIGHT / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function findHitRegion(x, y) {
    for (let i = world.uiRegions.length - 1; i >= 0; i--) {
      const r = world.uiRegions[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return r;
      }
    }
    return null;
  }

  function executeRegionAction(region) {
    switch (region.action) {
      case 'toggle_log':
        if (world.activePanel === 'summary') return true;
        world.activePanel = world.activePanel === 'log' ? null : 'log';
        return true;
      case 'toggle_shop':
        if (world.activePanel === 'summary') return true;
        world.activePanel = world.activePanel === 'shop' ? null : 'shop';
        return true;
      case 'toggle_tutorial':
        if (world.activePanel === 'summary') return true;
        world.activePanel = world.activePanel === 'tutorial' ? null : 'tutorial';
        return true;
      case 'close_panel':
        if (world.activePanel !== 'summary') {
          world.activePanel = null;
        }
        return true;
      case 'toggle_mute':
        audio.toggleMute();
        return true;
      case 'prev_spot':
        if (world.activePanel === 'summary') return true;
        switchSpot(world, -1);
        return true;
      case 'next_spot':
        if (world.activePanel === 'summary') return true;
        switchSpot(world, 1);
        return true;
      case 'select_spot':
        setSpotByIndex(world, region.payload);
        return true;
      case 'select_bait':
        selectBait(world, region.payload);
        return true;
      case 'sell_all':
        sellAllBasketFish(world, audio);
        return true;
      case 'buy_rod':
        purchaseRodUpgrade(world, audio);
        return true;
      case 'buy_boat':
        purchaseBoatUpgrade(world, audio);
        return true;
      case 'buy_bait':
        purchaseBaitPack(world, region.payload, audio);
        return true;
      case 'end_day':
        finishDay(world);
        return true;
      case 'next_day':
        startNextDay(world);
        return true;
      default:
        return false;
    }
  }

  function onPointerDown(event) {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    audio.unlock();
    const pos = toLogicalCoords(event.clientX, event.clientY);
    input.pointerX = pos.x;
    input.pointerY = pos.y;

    const hit = findHitRegion(pos.x, pos.y);
    if (hit) {
      executeRegionAction(hit);
      return;
    }

    if (world.activePanel === 'tutorial') {
      world.activePanel = null;
      return;
    }
    if (world.activePanel) return;

    input.isActionHeld = true;
    beginActionPress(world, audio);
  }

  function onPointerUp() {
    if (!input.isActionHeld) return;
    input.isActionHeld = false;
    releaseActionPress(world, audio);
  }

  function onPointerMove(event) {
    const pos = toLogicalCoords(event.clientX, event.clientY);
    input.pointerX = pos.x;
    input.pointerY = pos.y;
    const hit = findHitRegion(pos.x, pos.y);
    input.hoverRegionId = hit ? hit.id : null;
    canvas.style.cursor = hit ? 'pointer' : world.activePanel ? 'default' : 'crosshair';
  }

  function onKeyDown(event) {
    audio.unlock();
    const key = event.key.toLowerCase();

    if (key === ' ') {
      event.preventDefault();
      if (event.repeat) return;
      if (world.activePanel === 'summary') {
        startNextDay(world);
        return;
      }
      if (world.activePanel === 'tutorial') {
        world.activePanel = null;
        return;
      }
      if (!world.activePanel) {
        input.isActionHeld = true;
        beginActionPress(world, audio);
      }
      return;
    }

    if (key === 'escape') {
      if (world.activePanel && world.activePanel !== 'summary') {
        world.activePanel = null;
      }
      return;
    }

    if (key === 's') {
      if (world.activePanel !== 'summary') {
        world.activePanel = world.activePanel === 'shop' ? null : 'shop';
      }
      return;
    }

    if (key === 'l') {
      if (world.activePanel !== 'summary') {
        world.activePanel = world.activePanel === 'log' ? null : 'log';
      }
      return;
    }

    if (key === 'h') {
      if (world.activePanel !== 'summary') {
        world.activePanel = world.activePanel === 'tutorial' ? null : 'tutorial';
      }
      return;
    }

    if (key === 'm') {
      audio.toggleMute();
      return;
    }

    if (key === '1' || key === '2' || key === '3') {
      if (world.activePanel === 'summary') return;
      const bait = BAITS[Number(key) - 1];
      if (bait) selectBait(world, bait.id);
      return;
    }

    if (key === 'arrowleft' || key === 'a') {
      if (!world.activePanel) switchSpot(world, -1);
      return;
    }

    if (key === 'arrowright' || key === 'd') {
      if (!world.activePanel) switchSpot(world, 1);
    }
  }

  function onKeyUp(event) {
    if (event.key === ' ') {
      event.preventDefault();
      if (!input.isActionHeld) return;
      input.isActionHeld = false;
      releaseActionPress(world, audio);
    }
  }

  function onWindowBlur() {
    if (!input.isActionHeld) return;
    input.isActionHeld = false;
    releaseActionPress(world, audio);
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onWindowBlur);

  return input;
}
