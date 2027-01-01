import * as THREE from '../vendor/three.module.min.js';
import { PALETTE, SHEET } from './config.js';

function createCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}
const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123; return s - Math.floor(s); };
const zToY = (z, h) => ((z - SHEET.farBoardZ) / (SHEET.nearBoardZ - SHEET.farBoardZ)) * h;
const xToX = (x, w) => ((x + SHEET.halfWidth) / SHEET.width) * w;

export function createIceSheetTextures() {
  const w = 1024, h = 2048;
  const pxX = w / SHEET.width, pxZ = h / (SHEET.nearBoardZ - SHEET.farBoardZ);
  const { canvas: aC, ctx } = createCanvas(w, h);
  const { canvas: bC, ctx: bCtx } = createCanvas(w, h);
  const { canvas: rC, ctx: rCtx } = createCanvas(w, h);

  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0, '#c0d8ea'); bg.addColorStop(0.08, '#dfeef9'); bg.addColorStop(0.5, '#f6fbff'); bg.addColorStop(0.92, '#dfeef9'); bg.addColorStop(1, '#c0d8ea');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

  for (const lx of [w * 0.24, w * 0.5, w * 0.76]) {
    const sh = ctx.createLinearGradient(lx - 95, 0, lx + 95, 0);
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.22)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sh; ctx.fillRect(lx - 95, 0, 190, h);
  }
  for (let i = 0; i < 64; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(170,205,232,0.09)';
    ctx.fillRect(hash2(i, 1.3) * w, 0, 6 + hash2(i, 2.7) * 28, h);
  }

  const midX = w * 0.5, midY = zToY(1.2, h);
  ctx.save(); ctx.translate(midX, midY);
  ctx.strokeStyle = 'rgba(24,95,165,0.24)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 152, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(24,95,165,0.10)'; ctx.beginPath();
  ctx.moveTo(-110, 48); ctx.lineTo(-42, -56); ctx.lineTo(10, 12); ctx.lineTo(52, -40); ctx.lineTo(110, 48); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(18,63,112,0.34)'; ctx.font = '800 38px system-ui,sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('GLACIER HALL', 0, -90); ctx.font = '700 22px system-ui,sans-serif'; ctx.fillText('SHEET A · CHAMPIONSHIP ICE', 0, 108);
  ctx.restore();

  ctx.strokeStyle = 'rgba(24,95,165,0.35)'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(8, h); ctx.moveTo(w - 8, 0); ctx.lineTo(w - 8, h); ctx.stroke();

  const cx = xToX(0, w), cy = zToY(SHEET.teeZ, h);
  const ring = (rad, fill, stroke, lw) => {
    ctx.beginPath(); ctx.ellipse(cx, cy, rad * pxX, rad * pxZ, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
  };
  ring(SHEET.houseOuterR, PALETTE.ringBlue, 'rgba(10,39,71,0.45)', 4);
  ring(SHEET.houseEightR, PALETTE.ringWhite, 'rgba(15,45,80,0.16)', 3);
  ring(SHEET.houseFourR, PALETTE.ringRed, 'rgba(100,15,15,0.32)', 3);
  ring(SHEET.houseButtonR, PALETTE.ringWhite, 'rgba(20,30,45,0.55)', 3);
  ctx.beginPath(); ctx.ellipse(cx, cy, SHEET.pinR * 0.72 * pxX, SHEET.pinR * 0.72 * pxZ, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#0f172a'; ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(15,45,80,0.82)'; ctx.font = '800 19px system-ui,sans-serif'; ctx.fillText('12 FT', cx, cy + SHEET.houseOuterR * pxZ + 28);
  ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.font = '800 16px system-ui,sans-serif'; ctx.fillText('8 FT', cx, cy + SHEET.houseEightR * pxZ + 22);
  ctx.fillStyle = 'rgba(15,45,80,0.80)'; ctx.fillText('4 FT', cx, cy + SHEET.houseFourR * pxZ + 20);

  const hLine = (z, col, lw) => {
    const y = zToY(z, h); ctx.strokeStyle = col; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  };
  ctx.strokeStyle = 'rgba(16,42,67,0.45)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(midX, zToY(SHEET.backZ, h)); ctx.lineTo(midX, zToY(SHEET.hackZ + 0.6, h)); ctx.stroke();
  hLine(SHEET.teeZ, 'rgba(16,42,67,0.65)', 5);
  hLine(SHEET.backZ, 'rgba(16,42,67,0.75)', 7);
  hLine(SHEET.farHogZ, PALETTE.lineRed, 18);
  hLine(SHEET.nearHogZ, PALETTE.lineRed, 18);

  ctx.fillStyle = 'rgba(145,32,32,0.68)'; ctx.font = '800 24px system-ui,sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('HOG LINE', 28, zToY(SHEET.farHogZ, h) - 18); ctx.fillText('BACK LINE', 28, zToY(SHEET.backZ, h) - 16);
  ctx.textAlign = 'right';
  ctx.fillText('TEE LINE', w - 28, zToY(SHEET.teeZ, h) - 14); ctx.fillText('HOG LINE', w - 28, zToY(SHEET.nearHogZ, h) + 34);

  bCtx.fillStyle = '#808080'; bCtx.fillRect(0, 0, w, h);
  const rg = rCtx.createLinearGradient(0, 0, w, 0);
  rg.addColorStop(0, '#888'); rg.addColorStop(0.14, '#363636'); rg.addColorStop(0.5, '#2b2b2b'); rg.addColorStop(0.86, '#363636'); rg.addColorStop(1, '#888');
  rCtx.fillStyle = rg; rCtx.fillRect(0, 0, w, h);

  for (let i = 0; i < 6500; i++) {
    const px = hash2(i * 1.13, 4.7) * w, py = hash2(i * 2.17, 9.1) * h;
    const rad = 1.2 + hash2(i, 7.3) * 2.2, bright = hash2(i, 3.2) > 0.5;
    bCtx.fillStyle = bright ? 'rgba(210,210,210,0.45)' : 'rgba(65,65,65,0.28)';
    bCtx.beginPath(); bCtx.arc(px, py, rad, 0, Math.PI * 2); bCtx.fill();
    rCtx.fillStyle = bright ? 'rgba(130,130,130,0.28)' : 'rgba(35,35,35,0.28)';
    rCtx.beginPath(); rCtx.arc(px, py, rad * 1.15, 0, Math.PI * 2); rCtx.fill();
    if (i < 1800) { ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.arc(px, py, rad * 0.9, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.fillStyle = 'rgba(16,42,67,0.25)'; ctx.fillRect(midX - 58, zToY(SHEET.hackZ, h) - 10, 116, 20);

  const albedo = new THREE.CanvasTexture(aC); albedo.colorSpace = THREE.SRGBColorSpace; albedo.anisotropy = 8;
  const bump = new THREE.CanvasTexture(bC); bump.anisotropy = 4;
  const roughness = new THREE.CanvasTexture(rC); roughness.anisotropy = 4;
  return { albedo, bump, roughness };
}

export function createGraniteTextures() {
  const s = 512;
  const { canvas: c, ctx } = createCanvas(s, s);
  const { canvas: b, ctx: bCtx } = createCanvas(s, s);
  ctx.fillStyle = '#474c54'; ctx.fillRect(0, 0, s, s);
  bCtx.fillStyle = '#808080'; bCtx.fillRect(0, 0, s, s);
  const bg = ctx.createLinearGradient(0, s * 0.34, 0, s * 0.66);
  bg.addColorStop(0, 'rgba(180,190,202,0)'); bg.addColorStop(0.2, 'rgba(195,204,214,0.52)');
  bg.addColorStop(0.5, 'rgba(218,224,232,0.68)'); bg.addColorStop(0.8, 'rgba(195,204,214,0.52)'); bg.addColorStop(1, 'rgba(180,190,202,0)');
  ctx.fillStyle = bg; ctx.fillRect(0, s * 0.32, s, s * 0.36);

  for (let i = 0; i < 4800; i++) {
    const x = hash2(i, 12.1) * s, y = hash2(i, 29.3) * s, r = 1 + hash2(i, 41.7) * 3.1, t = hash2(i, 53.9);
    ctx.fillStyle = t < 0.28 ? 'rgba(24,27,32,0.58)' : t < 0.62 ? 'rgba(112,118,128,0.48)' : t < 0.88 ? 'rgba(196,202,210,0.42)' : 'rgba(215,190,175,0.34)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    const bv = Math.floor(80 + t * 110); bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
    bCtx.beginPath(); bCtx.arc(x, y, r * 0.85, 0, Math.PI * 2); bCtx.fill();
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.ClampToEdgeWrapping;
  const bumpMap = new THREE.CanvasTexture(b); bumpMap.wrapS = THREE.RepeatWrapping; bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  return { map, bumpMap };
}

export function createTimberTexture() {
  const { canvas, ctx } = createCanvas(512, 512);
  ctx.fillStyle = '#996436'; ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 3) {
    const sh = Math.floor(132 + Math.sin(y * 0.09) * 14 + Math.cos(y * 0.023) * 10 + (hash2(y, 3.1) - 0.5) * 16);
    ctx.fillStyle = `rgba(${sh},${Math.floor(sh * 0.63)},${Math.floor(sh * 0.34)},0.55)`; ctx.fillRect(0, y, 512, 3);
  }
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createAlpineBackdropTexture() {
  const w = 1536, h = 512;
  const { canvas, ctx } = createCanvas(w, h);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0b1e36'); sky.addColorStop(0.45, '#1b3b60'); sky.addColorStop(0.76, '#4d7c9e'); sky.addColorStop(1, '#c9dde9');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

  const aur = ctx.createLinearGradient(0, 50, w, 190);
  aur.addColorStop(0, 'rgba(56,189,248,0)'); aur.addColorStop(0.32, 'rgba(56,189,248,0.16)');
  aur.addColorStop(0.58, 'rgba(125,211,252,0.22)'); aur.addColorStop(0.84, 'rgba(52,211,153,0.12)'); aur.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = aur; ctx.beginPath(); ctx.moveTo(0, 120);
  ctx.bezierCurveTo(w * 0.28, 30, w * 0.62, 165, w, 75); ctx.lineTo(w, 180);
  ctx.bezierCurveTo(w * 0.62, 240, w * 0.30, 130, 0, 210); ctx.closePath(); ctx.fill();

  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.35 + hash2(i, 2.3) * 0.5})`;
    ctx.beginPath(); ctx.arc(hash2(i, 5.1) * w, hash2(i, 9.7) * h * 0.48, 0.8 + hash2(i, 1.9) * 1.4, 0, Math.PI * 2); ctx.fill();
  }
  const drawRange = (baseY, amp, color, snow, seed) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, h);
    const pts = [];
    for (let x = 0; x <= w; x += 48) {
      const py = baseY - (Math.sin(x * 0.008 + seed) * amp * 0.5 + Math.abs(Math.cos(x * 0.017 + seed * 1.9)) * amp * 0.72 + hash2(x, seed) * 20);
      pts.push({ x, y: py }); ctx.lineTo(x, py);
    }
    ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = snow;
    for (let i = 1; i < pts.length - 1; i++) {
      if (pts[i].y < pts[i - 1].y && pts[i].y < pts[i + 1].y) {
        ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[i].x - 34, pts[i].y + 44);
        ctx.lineTo(pts[i].x - 6, pts[i].y + 30); ctx.lineTo(pts[i].x + 28, pts[i].y + 48); ctx.closePath(); ctx.fill();
      }
    }
  };
  drawRange(370, 145, '#2b4764', 'rgba(220,238,250,0.65)', 1.2);
  drawRange(420, 108, '#1b3149', 'rgba(200,224,242,0.45)', 4.6);
  ctx.fillStyle = '#0f1f30'; ctx.beginPath(); ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 18) ctx.lineTo(x, 438 - hash2(x, 8.2) * 32);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFrostSpriteTexture() {
  const { canvas, ctx } = createCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.32, 'rgba(224,242,254,0.85)');
  g.addColorStop(0.68, 'rgba(125,211,252,0.32)'); g.addColorStop(1, 'rgba(125,211,252,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export function createLightGlowTexture() {
  const { canvas, ctx } = createCanvas(128, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(224,242,254,0.42)'); g.addColorStop(0.35, 'rgba(186,230,253,0.14)'); g.addColorStop(1, 'rgba(186,230,253,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 256);
  return new THREE.CanvasTexture(canvas);
}

export function createBrushTrailTexture() {
  const w = 256, h = 256;
  const { canvas, ctx } = createCanvas(w, h);
  ctx.clearRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, 'rgba(56,189,248,0)'); g.addColorStop(0.18, 'rgba(56,189,248,0.22)');
  g.addColorStop(0.36, 'rgba(186,230,253,0.46)'); g.addColorStop(0.5, 'rgba(255,255,255,0.68)');
  g.addColorStop(0.64, 'rgba(186,230,253,0.46)'); g.addColorStop(0.82, 'rgba(56,189,248,0.22)'); g.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.20)'; ctx.fillRect(w * 0.31, 0, 7, h); ctx.fillRect(w * 0.66, 0, 7, h);
  ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let y = -28; y < h + 40; y += 18) {
    const j = (hash2(y, 4.3) - 0.5) * 14;
    ctx.strokeStyle = 'rgba(255,255,255,0.34)'; ctx.beginPath(); ctx.moveTo(30 + j, y); ctx.lineTo(w - 30 - j, y + 14); ctx.stroke();
    ctx.strokeStyle = 'rgba(125,211,252,0.22)'; ctx.beginPath(); ctx.moveTo(w - 34 + j, y + 7); ctx.lineTo(34 - j, y + 21); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createJumbotronCanvas() {
  const { canvas, ctx } = createCanvas(1024, 256);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  const update = (snap) => {
    ctx.fillStyle = '#071423'; ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 8; ctx.strokeRect(10, 10, 1004, 236);
    ctx.fillStyle = '#0d2540'; ctx.fillRect(14, 14, 996, 56);
    ctx.fillStyle = '#bae6fd'; ctx.font = '800 30px system-ui,sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`GLACIER HALL  ·  END ${snap.end} OF ${snap.maxEnds}`, 512, 52);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(42, 92, 18, 126);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 44px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.fillText('CRIMSON', 80, 146);
    ctx.fillStyle = snap.hammer === 'crimson' ? '#facc15' : '#64748b'; ctx.font = '700 22px system-ui,sans-serif'; ctx.fillText(snap.hammer === 'crimson' ? 'HAMMER' : 'LEAD', 80, 188);
    ctx.fillStyle = '#fff'; ctx.font = '900 108px system-ui,sans-serif'; ctx.textAlign = 'right'; ctx.fillText(String(snap.totals.crimson), 460, 198);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(509, 92, 6, 128);
    ctx.fillStyle = '#facc15'; ctx.fillRect(964, 92, 18, 126);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 44px system-ui,sans-serif'; ctx.textAlign = 'right'; ctx.fillText('GOLD', 944, 146);
    ctx.fillStyle = snap.hammer === 'gold' ? '#facc15' : '#64748b'; ctx.font = '700 22px system-ui,sans-serif'; ctx.fillText(snap.hammer === 'gold' ? 'HAMMER' : 'LEAD', 944, 188);
    ctx.fillStyle = '#fff'; ctx.font = '900 108px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.fillText(String(snap.totals.gold), 564, 198);
    texture.needsUpdate = true;
  };
  return { texture, update };
}

export function createBannerTexture(text, subText, accentHex) {
  const { canvas, ctx } = createCanvas(512, 128);
  ctx.fillStyle = '#091b30'; ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = 'rgba(56,189,248,0.22)'; ctx.fillRect(16, 0, 480, 6); ctx.fillRect(16, 122, 480, 6);
  ctx.fillStyle = accentHex; ctx.fillRect(0, 0, 16, 128); ctx.fillRect(496, 0, 16, 128);
  ctx.fillStyle = '#f8fafc'; ctx.font = '800 42px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(text, 256, 63);
  ctx.fillStyle = '#bae6fd'; ctx.font = '700 20px system-ui,sans-serif'; ctx.fillText(subText, 256, 98);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
