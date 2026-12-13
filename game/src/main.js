// Main entry point of Sunset on the Glass Lake: DPR-capped opaque canvas setup, audio, input, and clamped frame loop.

import { createAudioEngine } from './audio.js';
import { VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { createInputController } from './input.js';
import { renderGame } from './render.js';
import { createShotWorld } from './shots.js';
import { createWorld, updateWorld } from './world.js';

function readQueryConfig() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const rawSeed = Number(params.get('seed'));
  const seed = Number.isFinite(rawSeed) && rawSeed > 0 ? Math.floor(rawSeed) : 1;
  return { shot, seed };
}

function setupResponsiveCanvas(canvas, ctx) {
  let lastPixelW = 0;
  let lastPixelH = 0;

  function resize() {
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const width = Math.max(320, window.innerWidth);
    const height = Math.max(240, window.innerHeight);
    const pixelW = Math.round(width * dpr);
    const pixelH = Math.round(height * dpr);
    if (pixelW === lastPixelW && pixelH === lastPixelH) return;
    lastPixelW = pixelW;
    lastPixelH = pixelH;
    canvas.width = pixelW;
    canvas.height = pixelH;
    ctx.setTransform(pixelW / VIEW_WIDTH, 0, 0, pixelH / VIEW_HEIGHT, 0, 0);
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  return resize;
}

function bootGame() {
  const canvas = document.getElementById('lake-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  setupResponsiveCanvas(canvas, ctx);

  const { shot, seed } = readQueryConfig();
  const audio = createAudioEngine();
  const world = shot ? createShotWorld(shot, seed) : createWorld(seed);
  const input = createInputController(canvas, world, audio);

  // Render immediately so deterministic screenshot mode is ready on the very first paint
  renderGame(ctx, world, input, audio);

  if (world.frozenShot) {
    return;
  }

  let lastTimestamp = performance.now();

  function frame(now) {
    const rawDt = (now - lastTimestamp) / 1000;
    lastTimestamp = now;
    const dt = rawDt > 0 ? Math.min(0.05, rawDt) : 0;
    updateWorld(world, dt, input, audio);
    renderGame(ctx, world, input, audio);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

bootGame();
