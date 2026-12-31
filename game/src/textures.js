import * as THREE from '../vendor/three.module.min.js';
import { PALETTE, SHEET } from './config.js';

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function worldZToCanvasY(z, height) {
  const minZ = SHEET.farBoardZ;
  const maxZ = SHEET.nearBoardZ;
  return ((z - minZ) / (maxZ - minZ)) * height;
}

function worldXToCanvasX(x, width) {
  return ((x + SHEET.halfWidth) / SHEET.width) * width;
}

export function createIceSheetTextures() {
  const width = 1024;
  const height = 2048;
  const pxPerMeterX = width / SHEET.width;
  const pxPerMeterZ = height / (SHEET.nearBoardZ - SHEET.farBoardZ);

  const { canvas: albedoCanvas, ctx } = createCanvas(width, height);
  const { canvas: bumpCanvas, ctx: bCtx } = createCanvas(width, height);
  const { canvas: roughCanvas, ctx: rCtx } = createCanvas(width, height);

  // Base glacial ice wash with subtle edge darkening and cool center specular pool.
  const baseGrad = ctx.createLinearGradient(0, 0, width, 0);
  baseGrad.addColorStop(0, '#c0d8ea');
  baseGrad.addColorStop(0.08, '#dfeef9');
  baseGrad.addColorStop(0.5, '#f6fbff');
  baseGrad.addColorStop(0.92, '#dfeef9');
  baseGrad.addColorStop(1, '#c0d8ea');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle longitudinal overhead LED light sheen reflections down the running lanes.
  for (const laneX of [width * 0.24, width * 0.5, width * 0.76]) {
    const sheen = ctx.createLinearGradient(laneX - 95, 0, laneX + 95, 0);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.22)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(laneX - 95, 0, 190, height);
  }

  // Subtle longitudinal ice-maker flood streaks and cool crystalline sheen.
  for (let i = 0; i < 64; i++) {
    const x = hash2(i, 1.3) * width;
    const w = 6 + hash2(i, 2.7) * 28;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(170,205,232,0.09)';
    ctx.fillRect(x, 0, w, height);
  }

  // Painted curling center emblem in the neutral mid-sheet area.
  const midX = width * 0.5;
  const midY = worldZToCanvasY(1.2, height);
  ctx.save();
  ctx.translate(midX, midY);
  ctx.strokeStyle = 'rgba(24, 95, 165, 0.24)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 152, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(24, 95, 165, 0.10)';
  ctx.beginPath();
  ctx.moveTo(-110, 48);
  ctx.lineTo(-42, -56);
  ctx.lineTo(10, 12);
  ctx.lineTo(52, -40);
  ctx.lineTo(110, 48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(18, 63, 112, 0.34)';
  ctx.font = '800 38px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GLACIER HALL', 0, -90);
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('SHEET A · CHAMPIONSHIP ICE', 0, 108);
  ctx.restore();

  // Sheet boundary guide lines along the side boards.
  ctx.strokeStyle = 'rgba(24, 95, 165, 0.35)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(8, height);
  ctx.moveTo(width - 8, 0);
  ctx.lineTo(width - 8, height);
  ctx.stroke();

  // Subtle corner side frost vignettes near boards.
  const drawHouseAt = (teeZ) => {
    const cx = worldXToCanvasX(0, width);
    const cy = worldZToCanvasY(teeZ, height);
    const rx = (r) => r * pxPerMeterX;
    const ry = (r) => r * pxPerMeterZ;

    const ring = (radius, fill) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx(radius), ry(radius), 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
    };

    // High-contrast crisp Olympic concentric rings.
    ring(SHEET.houseOuterR, PALETTE.ringBlue);
    ctx.strokeStyle = 'rgba(10, 39, 71, 0.45)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ring(SHEET.houseEightR, PALETTE.ringWhite);
    ctx.strokeStyle = 'rgba(15, 45, 80, 0.16)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ring(SHEET.houseFourR, PALETTE.ringRed);
    ctx.strokeStyle = 'rgba(100, 15, 15, 0.32)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ring(SHEET.houseButtonR, PALETTE.ringWhite);
    ctx.strokeStyle = 'rgba(20, 30, 45, 0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Small crisp button pin dot.
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx(SHEET.pinR * 0.72), ry(SHEET.pinR * 0.72), 0, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    // Subtle distance rings etched on outer ice for broadcast readability.
    ctx.fillStyle = 'rgba(15, 45, 80, 0.34)';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('12 FT', cx, cy + ry(SHEET.houseOuterR) + 28);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('8 FT', cx, cy + ry(SHEET.houseEightR) + 22);
    ctx.fillStyle = 'rgba(15, 45, 80, 0.36)';
    ctx.fillText('4 FT', cx, cy + ry(SHEET.houseFourR) + 20);
  };

  drawHouseAt(SHEET.teeZ);

  // Near-end faint mini-reference tee arc so delivery cam feels complete.
  const drawHorizontalLine = (z, color, thicknessPx, dashed = false) => {
    const y = worldZToCanvasY(z, height);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = thicknessPx;
    if (dashed) ctx.setLineDash([18, 14]);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
    ctx.restore();
  };

  // Center line down the entire sheet.
  ctx.strokeStyle = 'rgba(16, 42, 67, 0.45)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(midX, worldZToCanvasY(SHEET.backZ, height));
  ctx.lineTo(midX, worldZToCanvasY(SHEET.hackZ + 0.6, height));
  ctx.stroke();

  // Official horizontal curling lines.
  drawHorizontalLine(SHEET.teeZ, 'rgba(16, 42, 67, 0.65)', 5);
  drawHorizontalLine(SHEET.backZ, 'rgba(16, 42, 67, 0.75)', 7);
  drawHorizontalLine(SHEET.farHogZ, PALETTE.lineRed, 18);
  drawHorizontalLine(SHEET.nearHogZ, PALETTE.lineRed, 18);

  // Subtle line labels painted under the ice.
  ctx.fillStyle = 'rgba(145, 32, 32, 0.68)';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HOG LINE', 28, worldZToCanvasY(SHEET.farHogZ, height) - 18);
  ctx.fillText('BACK LINE', 28, worldZToCanvasY(SHEET.backZ, height) - 16);
  ctx.textAlign = 'right';
  ctx.fillText('TEE LINE', width - 28, worldZToCanvasY(SHEET.teeZ, height) - 14);
  ctx.fillText('HOG LINE', width - 28, worldZToCanvasY(SHEET.nearHogZ, height) + 34);

  // Subtle pebble micro-speckling on albedo + crisp bump & roughness maps.
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, width, height);
  rCtx.fillStyle = '#3b3b3b';
  rCtx.fillRect(0, 0, width, height);

  // Slightly rougher edges away from the running surface.
  const rGrad = rCtx.createLinearGradient(0, 0, width, 0);
  rGrad.addColorStop(0, '#888888');
  rGrad.addColorStop(0.14, '#363636');
  rGrad.addColorStop(0.5, '#2b2b2b');
  rGrad.addColorStop(0.86, '#363636');
  rGrad.addColorStop(1, '#888888');
  rCtx.fillStyle = rGrad;
  rCtx.fillRect(0, 0, width, height);

  for (let i = 0; i < 6500; i++) {
    const px = hash2(i * 1.13, 4.7) * width;
    const py = hash2(i * 2.17, 9.1) * height;
    const rad = 1.2 + hash2(i, 7.3) * 2.2;
    const bright = hash2(i, 3.2) > 0.5;
    bCtx.fillStyle = bright ? 'rgba(210,210,210,0.45)' : 'rgba(65,65,65,0.28)';
    bCtx.beginPath();
    bCtx.arc(px, py, rad, 0, Math.PI * 2);
    bCtx.fill();

    rCtx.fillStyle = bright ? 'rgba(130,130,130,0.28)' : 'rgba(35,35,35,0.28)';
    rCtx.beginPath();
    rCtx.arc(px, py, rad * 1.15, 0, Math.PI * 2);
    rCtx.fill();

    if (i < 1800) {
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.arc(px, py, rad * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Painted subtle hack zone chevron near delivery start.
  const hackY = worldZToCanvasY(SHEET.hackZ, height);
  ctx.fillStyle = 'rgba(16, 42, 67, 0.25)';
  ctx.fillRect(midX - 58, hackY - 10, 116, 20);

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = 8;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.anisotropy = 4;

  const roughness = new THREE.CanvasTexture(roughCanvas);
  roughness.anisotropy = 4;

  return { albedo, bump, roughness };
}

export function createGraniteTextures() {
  const size = 512;
  const { canvas: c, ctx } = createCanvas(size, size);
  const { canvas: b, ctx: bCtx } = createCanvas(size, size);

  ctx.fillStyle = '#474c54';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle horizontal striking band along the stone equator.
  const bandGrad = ctx.createLinearGradient(0, size * 0.34, 0, size * 0.66);
  bandGrad.addColorStop(0, 'rgba(180,190,202,0.0)');
  bandGrad.addColorStop(0.2, 'rgba(195,204,214,0.52)');
  bandGrad.addColorStop(0.5, 'rgba(218,224,232,0.68)');
  bandGrad.addColorStop(0.8, 'rgba(195,204,214,0.52)');
  bandGrad.addColorStop(1, 'rgba(180,190,202,0.0)');
  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, size * 0.32, size, size * 0.36);

  // Ailsa Craig speckled granite mineral grains.
  for (let i = 0; i < 4800; i++) {
    const x = hash2(i, 12.1) * size;
    const y = hash2(i, 29.3) * size;
    const r = 1 + hash2(i, 41.7) * 3.1;
    const tone = hash2(i, 53.9);
    if (tone < 0.28) ctx.fillStyle = 'rgba(24,27,32,0.58)';
    else if (tone < 0.62) ctx.fillStyle = 'rgba(112,118,128,0.48)';
    else if (tone < 0.88) ctx.fillStyle = 'rgba(196,202,210,0.42)';
    else ctx.fillStyle = 'rgba(215,190,175,0.34)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bv = Math.floor(80 + tone * 110);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  return { map, bumpMap };
}

export function createTimberTexture() {
  const { canvas, ctx } = createCanvas(512, 512);
  ctx.fillStyle = '#996436';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 3) {
    const wave = Math.sin(y * 0.09) * 14 + Math.cos(y * 0.023) * 10;
    const shade = Math.floor(132 + wave + (hash2(y, 3.1) - 0.5) * 16);
    ctx.fillStyle = `rgba(${shade}, ${Math.floor(shade * 0.63)}, ${Math.floor(shade * 0.34)}, 0.55)`;
    ctx.fillRect(0, y, 512, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createAlpineBackdropTexture() {
  const w = 1536;
  const h = 512;
  const { canvas, ctx } = createCanvas(w, h);

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0b1e36');
  sky.addColorStop(0.45, '#1b3b60');
  sky.addColorStop(0.76, '#4d7c9e');
  sky.addColorStop(1, '#c9dde9');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Faint Nordic twilight aurora ribbon high in the sky.
  const aur = ctx.createLinearGradient(0, 50, w, 190);
  aur.addColorStop(0, 'rgba(56, 189, 248, 0.0)');
  aur.addColorStop(0.32, 'rgba(56, 189, 248, 0.16)');
  aur.addColorStop(0.58, 'rgba(125, 211, 252, 0.22)');
  aur.addColorStop(0.84, 'rgba(52, 211, 153, 0.12)');
  aur.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
  ctx.fillStyle = aur;
  ctx.beginPath();
  ctx.moveTo(0, 120);
  ctx.bezierCurveTo(w * 0.28, 30, w * 0.62, 165, w, 75);
  ctx.lineTo(w, 180);
  ctx.bezierCurveTo(w * 0.62, 240, w * 0.30, 130, 0, 210);
  ctx.closePath();
  ctx.fill();

  // Soft winter stars.
  for (let i = 0; i < 120; i++) {
    const sx = hash2(i, 5.1) * w;
    const sy = hash2(i, 9.7) * h * 0.48;
    const sr = 0.8 + hash2(i, 1.9) * 1.4;
    ctx.fillStyle = `rgba(255,255,255,${0.35 + hash2(i, 2.3) * 0.5})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far mountain ridge.
  const drawRange = (baseY, amp, color, snowColor, seed) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    const pts = [];
    for (let x = 0; x <= w; x += 48) {
      const peak =
        Math.sin(x * 0.008 + seed) * amp * 0.5 +
        Math.abs(Math.cos(x * 0.017 + seed * 1.9)) * amp * 0.72 +
        hash2(x, seed) * 20;
      const py = baseY - peak;
      pts.push({ x, y: py });
      ctx.lineTo(x, py);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Sunlit snow caps on upper slopes.
    ctx.fillStyle = snowColor;
    for (let i = 1; i < pts.length - 1; i++) {
      if (pts[i].y < pts[i - 1].y && pts[i].y < pts[i + 1].y) {
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[i].x - 34, pts[i].y + 44);
        ctx.lineTo(pts[i].x - 6, pts[i].y + 30);
        ctx.lineTo(pts[i].x + 28, pts[i].y + 48);
        ctx.closePath();
        ctx.fill();
      }
    }
  };

  drawRange(370, 145, '#2b4764', 'rgba(220,238,250,0.65)', 1.2);
  drawRange(420, 108, '#1b3149', 'rgba(200,224,242,0.45)', 4.6);

  // Dark pine treeline along the lower horizon.
  ctx.fillStyle = '#0f1f30';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 18) {
    const ty = 438 - hash2(x, 8.2) * 32;
    ctx.lineTo(x, ty);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFrostSpriteTexture() {
  const { canvas, ctx } = createCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.32, 'rgba(224,242,254,0.85)');
  g.addColorStop(0.68, 'rgba(125,211,252,0.32)');
  g.addColorStop(1, 'rgba(125,211,252,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export function createLightGlowTexture() {
  const { canvas, ctx } = createCanvas(128, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(224,242,254,0.42)');
  g.addColorStop(0.35, 'rgba(186,230,253,0.14)');
  g.addColorStop(1, 'rgba(186,230,253,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);
  return new THREE.CanvasTexture(canvas);
}

export function createBrushTrailTexture() {
  const w = 256;
  const h = 256;
  const { canvas, ctx } = createCanvas(w, h);
  ctx.clearRect(0, 0, w, h);

  // Soft lateral cyan-white melt ribbon fading neatly toward the edges.
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0.0, 'rgba(56, 189, 248, 0.0)');
  grad.addColorStop(0.18, 'rgba(56, 189, 248, 0.42)');
  grad.addColorStop(0.36, 'rgba(186, 230, 253, 0.72)');
  grad.addColorStop(0.50, 'rgba(255, 255, 255, 0.88)');
  grad.addColorStop(0.64, 'rgba(186, 230, 253, 0.72)');
  grad.addColorStop(0.82, 'rgba(56, 189, 248, 0.42)');
  grad.addColorStop(1.0, 'rgba(56, 189, 248, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Diagonal criss-cross broom scrub bristles.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 6;
  for (let y = -32; y < h + 64; y += 26) {
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(w - 28, y + 18);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.48)';
    ctx.beginPath();
    ctx.moveTo(w - 28, y + 8);
    ctx.lineTo(28, y + 26);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createJumbotronCanvas() {
  const { canvas, ctx } = createCanvas(1024, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const update = (snapshot) => {
    ctx.fillStyle = '#071423';
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 1004, 236);

    // Header band.
    ctx.fillStyle = '#0d2540';
    ctx.fillRect(14, 14, 996, 56);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`GLACIER HALL  ·  END ${snapshot.end} OF ${snapshot.maxEnds}`, 512, 52);

    // Crimson side.
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(42, 92, 18, 126);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CRIMSON', 80, 146);
    ctx.fillStyle = snapshot.hammer === 'crimson' ? '#facc15' : '#64748b';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText(snapshot.hammer === 'crimson' ? 'HAMMER' : 'LEAD', 80, 188);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 108px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(String(snapshot.totals.crimson), 460, 198);

    // Divider.
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(509, 92, 6, 128);

    // Gold side.
    ctx.fillStyle = '#facc15';
    ctx.fillRect(964, 92, 18, 126);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('GOLD', 944, 146);
    ctx.fillStyle = snapshot.hammer === 'gold' ? '#facc15' : '#64748b';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText(snapshot.hammer === 'gold' ? 'HAMMER' : 'LEAD', 944, 188);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 108px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(snapshot.totals.gold), 564, 198);

    texture.needsUpdate = true;
  };

  return { texture, update };
}

export function createBannerTexture(text, subText, accentHex) {
  const { canvas, ctx } = createCanvas(512, 128);
  ctx.fillStyle = '#091b30';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.fillRect(16, 0, 480, 6);
  ctx.fillRect(16, 122, 480, 6);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 16, 128);
  ctx.fillRect(496, 0, 16, 128);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 42px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 256, 63);
  ctx.fillStyle = '#bae6fd';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(subText, 256, 98);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
