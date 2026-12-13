// Procedural 2D fish anatomy renderer for the 10 freshwater species: in the water, on the line, and in UI panels.

const SHAPE_DIMS = {
  slender: { rx: 24, ry: 8.5 }, oval: { rx: 28, ry: 15 }, deep: { rx: 31, ry: 21 }, torpedo: { rx: 38, ry: 12.5 },
  catfish: { rx: 35, ry: 13 }, knife: { rx: 38, ry: 16.5 }, shark: { rx: 40, ry: 13.5 }, arowana: { rx: 46, ry: 14 },
};
const DEFAULT_DIMS = { rx: 28, ry: 14 };

export function getShapeDimensions(shape) {
  return SHAPE_DIMS[shape] || DEFAULT_DIMS;
}

export function getFishMouthPos(fish, angle = 0, renderScale = fish.scale) {
  const shape = fish.species.bodyShape || 'oval';
  const dims = getShapeDimensions(shape);
  const lx = dims.rx * 0.94 * fish.facing * renderScale;
  const ly = (shape === 'arowana' ? -dims.ry * 0.16 : dims.ry * 0.06) * renderScale;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: fish.x + lx * c - ly * s, y: fish.y + lx * s + ly * c };
}

export function drawSpeciesFish(ctx, species, options = {}) {
  const {
    x = 0, y = 0, scale = 1, facing = 1, angle = 0, swimPhase = 0,
    underwaterAlpha = 1, highlightGlow = false, struggleIntensity = 0,
  } = options;

  const shape = species.bodyShape || 'oval';
  const pal = species.palette;
  const dims = getShapeDimensions(shape);
  const tailWag = Math.sin(swimPhase) * (0.2 + struggleIntensity * 0.28);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(facing * scale, scale);
  ctx.globalAlpha = underwaterAlpha;

  if (highlightGlow) {
    ctx.save();
    ctx.fillStyle =
      species.rarity === 'legendary'
        ? 'rgba(255, 218, 102, 0.22)'
        : 'rgba(255, 196, 122, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 0, dims.rx * 1.18, dims.ry * 1.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Dynamically swaying tail
  ctx.save();
  ctx.translate(-dims.rx * 0.88, 0);
  ctx.rotate(tailWag);
  drawTailFin(ctx, shape, dims, pal);
  ctx.restore();

  // Dorsal & pelvic fins
  drawDorsalAndVentralFins(ctx, shape, dims, pal, tailWag);

  // Main body with a back-to-belly gradient
  const bodyGrad = ctx.createLinearGradient(0, -dims.ry, 0, dims.ry);
  bodyGrad.addColorStop(0, pal.body);
  bodyGrad.addColorStop(0.58, pal.body);
  bodyGrad.addColorStop(1, pal.belly);

  ctx.fillStyle = bodyGrad;
  traceBodyPath(ctx, shape, dims);
  ctx.fill();

  // Species-specific pattern bounded analytically inside the body (avoids costly per-fish ctx.clip()!)
  ctx.save();
  drawSpeciesPattern(ctx, species, dims, pal);
  ctx.globalAlpha = underwaterAlpha;
  ctx.fillStyle = 'rgba(255, 245, 214, 0.22)';
  ctx.beginPath();
  ctx.ellipse(dims.rx * 0.04, -dims.ry * 0.42, dims.rx * 0.68, dims.ry * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Thin outline so the silhouette reads sharply
  ctx.strokeStyle = 'rgba(12, 18, 28, 0.55)';
  ctx.lineWidth = 1.4;
  traceBodyPath(ctx, shape, dims);
  ctx.stroke();

  // Gill line
  ctx.strokeStyle = 'rgba(18, 24, 34, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(dims.rx * 0.42, 0, dims.ry * 0.62, Math.PI * 0.68, Math.PI * 1.32);
  ctx.stroke();

  // Pectoral fin
  ctx.save();
  ctx.translate(dims.rx * 0.22, dims.ry * 0.25);
  ctx.rotate(0.28 + Math.sin(swimPhase * 1.3) * 0.14);
  ctx.fillStyle = pal.fin;
  ctx.globalAlpha = underwaterAlpha * 0.85;
  ctx.beginPath();
  ctx.ellipse(-5, 3, dims.rx * 0.22, dims.ry * 0.28, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Barbels / whiskers for Whiskercat, Honeyfin, Catshark, Dragonfish
  if (species.whiskers) {
    drawWhiskers(ctx, shape, dims, pal);
  }

  // Shiny eye
  const eyeX = dims.rx * 0.66;
  const eyeY = -dims.ry * 0.18;
  const eyeR = Math.max(2.6, dims.ry * 0.18);
  ctx.fillStyle = pal.eye;
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#090c10';
  ctx.beginPath();
  ctx.arc(eyeX + eyeR * 0.16, eyeY, eyeR * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(eyeX + eyeR * 0.35, eyeY - eyeR * 0.32, eyeR * 0.28, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function traceBodyPath(ctx, shape, dims) {
  const { rx, ry } = dims;
  ctx.beginPath();
  if (shape === 'knife') {
    // Knifefish: high arched back, long sweeping belly
    ctx.moveTo(rx, 0);
    ctx.bezierCurveTo(rx * 0.72, -ry * 0.45, rx * 0.25, -ry * 1.25, -rx * 0.35, -ry * 0.85);
    ctx.quadraticCurveTo(-rx * 0.82, -ry * 0.45, -rx, 0);
    ctx.quadraticCurveTo(-rx * 0.35, ry * 0.95, rx * 0.45, ry * 0.78);
    ctx.quadraticCurveTo(rx * 0.85, ry * 0.52, rx, 0);
  } else if (shape === 'arowana') {
    // Dragonfish: long and regal with an upturned jaw
    ctx.moveTo(rx, -ry * 0.22);
    ctx.quadraticCurveTo(rx * 0.3, -ry * 1.02, -rx * 0.78, -ry * 0.62);
    ctx.lineTo(-rx, 0);
    ctx.quadraticCurveTo(-rx * 0.35, ry * 0.98, rx * 0.48, ry * 0.85);
    ctx.quadraticCurveTo(rx * 0.88, ry * 0.65, rx, -ry * 0.22);
  } else if (shape === 'deep') {
    // Honeyfin Bream: tall, broad, laterally compressed body
    ctx.moveTo(rx, 0);
    ctx.bezierCurveTo(rx * 0.72, -ry * 1.12, -rx * 0.45, -ry * 1.15, -rx, 0);
    ctx.bezierCurveTo(-rx * 0.45, ry * 1.18, rx * 0.72, ry * 1.1, rx, 0);
  } else {
    ctx.moveTo(rx, 0);
    ctx.bezierCurveTo(rx * 0.65, -ry * 1.06, -rx * 0.55, -ry * 1.0, -rx, 0);
    ctx.bezierCurveTo(-rx * 0.55, ry * 1.0, rx * 0.65, ry * 1.06, rx, 0);
  }
  ctx.closePath();
}

function drawTailFin(ctx, shape, dims, pal) {
  const { ry } = dims;
  ctx.fillStyle = pal.fin;
  ctx.beginPath();
  if (shape === 'arowana' || shape === 'torpedo') {
    ctx.moveTo(2, 0);
    ctx.quadraticCurveTo(-12, -ry * 1.1, -20, -ry * 0.55);
    ctx.quadraticCurveTo(-24, 0, -20, ry * 0.55);
    ctx.quadraticCurveTo(-12, ry * 1.1, 2, 0);
  } else if (shape === 'shark' || shape === 'catfish') {
    ctx.moveTo(3, 0);
    ctx.lineTo(-18, -ry * 1.2);
    ctx.lineTo(-9, 0);
    ctx.lineTo(-18, ry * 1.1);
    ctx.closePath();
  } else {
    ctx.moveTo(2, 0);
    ctx.lineTo(-15, -ry * 0.95);
    ctx.quadraticCurveTo(-9, 0, -15, ry * 0.95);
    ctx.closePath();
  }
  ctx.fill();
  ctx.strokeStyle = 'rgba(12, 16, 26, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawDorsalAndVentralFins(ctx, shape, dims, pal, tailWag) {
  const { rx, ry } = dims;
  ctx.fillStyle = pal.fin;

  ctx.beginPath();
  if (shape === 'shark') {
    ctx.moveTo(rx * 0.22, -ry * 0.84);
    ctx.lineTo(-rx * 0.05, -ry * 1.85);
    ctx.lineTo(-rx * 0.32, -ry * 0.78);
  } else if (shape === 'arowana') {
    ctx.moveTo(-rx * 0.12, -ry * 0.76);
    ctx.quadraticCurveTo(-rx * 0.55, -ry * 1.45, -rx * 0.88, -ry * 0.45);
    ctx.lineTo(-rx * 0.72, -ry * 0.45);
  } else if (shape === 'torpedo') {
    ctx.moveTo(rx * 0.28, -ry * 0.8);
    ctx.lineTo(-rx * 0.65, -ry * 1.25);
    ctx.lineTo(-rx * 0.75, -ry * 0.55);
  } else {
    ctx.moveTo(rx * 0.24, -ry * 0.82);
    ctx.quadraticCurveTo(-rx * 0.1, -ry * 1.52 + tailWag * 5, -rx * 0.54, -ry * 0.72);
  }
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  if (shape === 'knife') {
    ctx.moveTo(rx * 0.1, ry * 0.82);
    ctx.quadraticCurveTo(-rx * 0.45, ry * 1.35, -rx * 0.96, ry * 0.18);
    ctx.lineTo(-rx * 0.75, ry * 0.35);
  } else {
    ctx.moveTo(-rx * 0.08, ry * 0.78);
    ctx.quadraticCurveTo(-rx * 0.38, ry * 1.38, -rx * 0.72, ry * 0.55);
  }
  ctx.closePath();
  ctx.fill();
}

function drawSpeciesPattern(ctx, species, dims, pal) {
  const { rx, ry } = dims;
  const pattern = species.spotsPattern;

  if (pattern === 'stripe') {
    ctx.fillStyle = pal.stripe;
    ctx.globalAlpha = 0.6;
    ctx.fillRect(-rx * 0.85, -ry * 0.16, rx * 1.55, ry * 0.26);
  } else if (pattern === 'bars') {
    ctx.fillStyle = pal.stripe;
    ctx.globalAlpha = 0.42;
    const barW = rx * 0.09;
    for (let i = -3; i <= 2; i++) {
      const bx = i * (rx * 0.21);
      const normX = Math.min(0.92, Math.abs(bx + barW * 0.5) / rx);
      const halfChord = Math.sqrt(1 - normX * normX) * ry * 0.88;
      ctx.fillRect(bx, -halfChord, barW, halfChord * 1.45);
    }
  } else if (pattern === 'mottle' || pattern === 'ember') {
    ctx.fillStyle = pal.stripe;
    ctx.globalAlpha = pattern === 'ember' ? 0.58 : 0.45;
    for (let i = -3; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(i * (rx * 0.23), -ry * 0.18 + (i % 2) * 4, rx * 0.11, ry * 0.36, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (pattern === 'ember') {
      ctx.fillStyle = '#ff6b35';
      ctx.globalAlpha = 0.75;
      ctx.fillRect(-rx * 0.7, -ry * 0.04, rx * 1.25, ry * 0.22);
    }
  } else if (pattern === 'ocelli') {
    for (let i = 0; i < 4; i++) {
      const cx = -rx * 0.12 - i * (rx * 0.2);
      const cy = ry * 0.24 - i * 1.2;
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.stripe;
      ctx.beginPath();
      ctx.arc(cx, cy, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'scales') {
    ctx.strokeStyle = 'rgba(255, 240, 175, 0.72)';
    ctx.lineWidth = 1.2;
    for (let row = -1; row <= 1; row++) {
      for (let col = -4; col <= 2; col++) {
        ctx.beginPath();
        ctx.arc(col * 9 + (row % 2) * 4, row * 6, 4.5, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
      }
    }
  } else if (pattern === 'sheen') {
    ctx.fillStyle = pal.stripe;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-rx * 0.8, -ry * 0.22, rx * 1.55, ry * 0.22);
  }
}

function drawWhiskers(ctx, shape, dims, pal) {
  const { rx, ry } = dims;
  ctx.strokeStyle = shape === 'arowana' ? '#ffd24c' : pal.belly;
  ctx.lineWidth = shape === 'arowana' ? 2.1 : 1.4;
  ctx.beginPath();
  if (shape === 'deep') {
    ctx.moveTo(rx * 0.35, ry * 0.88);
    ctx.quadraticCurveTo(rx * 0.05, ry * 1.55, -rx * 0.35, ry * 1.48);
  } else if (shape === 'arowana') {
    ctx.moveTo(rx * 0.96, -ry * 0.05);
    ctx.quadraticCurveTo(rx * 1.18, -ry * 0.45, rx * 1.25, -ry * 0.25);
    ctx.moveTo(rx * 0.94, ry * 0.12);
    ctx.quadraticCurveTo(rx * 1.16, ry * 0.05, rx * 1.22, ry * 0.22);
  } else {
    ctx.moveTo(rx * 0.86, ry * 0.15);
    ctx.quadraticCurveTo(rx * 1.15, ry * 0.55, rx * 0.82, ry * 1.15);
    ctx.moveTo(rx * 0.88, -ry * 0.06);
    ctx.quadraticCurveTo(rx * 1.18, -ry * 0.1, rx * 1.05, ry * 0.55);
  }
  ctx.stroke();
}
