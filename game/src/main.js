// Titik masuk utama game Senja di Danau Kaca: inisialisasi canvas responsif, audio, input, dan loop animasi.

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
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.max(320, window.innerWidth);
    const height = Math.max(240, window.innerHeight);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(
      (width * dpr) / VIEW_WIDTH,
      0,
      0,
      (height * dpr) / VIEW_HEIGHT,
      0,
      0,
    );
  }
  resize();
  window.addEventListener('resize', resize);
  return resize;
}

function bootGame() {
  const canvas = document.getElementById('lake-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  setupResponsiveCanvas(canvas, ctx);

  const { shot, seed } = readQueryConfig();
  const audio = createAudioEngine();
  const world = shot ? createShotWorld(shot, seed) : createWorld(seed);
  const input = createInputController(canvas, world, audio);

  // Render awal langsung agar mode screenshot deterministik siap pada frame pertama
  renderGame(ctx, world, input, audio);

  if (world.frozenShot) {
    return;
  }

  let lastTimestamp = performance.now();

  function frame(now) {
    const dt = (now - lastTimestamp) / 1000;
    lastTimestamp = now;
    updateWorld(world, dt, input, audio);
    renderGame(ctx, world, input, audio);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

bootGame();
