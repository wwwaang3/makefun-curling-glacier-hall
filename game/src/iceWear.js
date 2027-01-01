import * as THREE from '../vendor/three.module.min.js';
import { SHEET } from './config.js';

const COLS = 28;
const ROWS = 74;
const MIN_X = -SHEET.halfWidth;
const MAX_X = SHEET.halfWidth;
const MIN_Z = SHEET.farBoardZ + 0.5;
const MAX_Z = SHEET.nearBoardZ - 1.5;
const SPAN_X = MAX_X - MIN_X;
const SPAN_Z = MAX_Z - MIN_Z;
const CELL_X = SPAN_X / (COLS - 1);
const CELL_Z = SPAN_Z / (ROWS - 1);

// Deterministic 2D ice-wear / pebble-polish groove field rendered as pearlescent sheet tracks.
export class IceWearField {
  constructor(scene = null) {
    this.wear = new Float32Array(COLS * ROWS);
    this.bias = new Float32Array(COLS * ROWS);
    this.tracks = [];
    this.activeTrack = null;
    this.dirty = true;
    this.sampleOut = { wear: 0, gradX: 0, bias: 0 };

    this.canvas = null;
    this.ctx = null;
    this.texture = null;
    this.mesh = null;
    if (scene && typeof document !== 'undefined') {
      this.canvas = document.createElement('canvas');
      this.canvas.width = 512;
      this.canvas.height = 1024;
      this.ctx = this.canvas.getContext('2d');
      this.texture = new THREE.CanvasTexture(this.canvas);
      this.texture.colorSpace = THREE.SRGBColorSpace;
      this.texture.anisotropy = 4;
      const geo = new THREE.PlaneGeometry(SPAN_X, SPAN_Z);
      const mat = new THREE.MeshBasicMaterial({
        map: this.texture, transparent: true, opacity: 0.92,
        depthWrite: false, side: THREE.DoubleSide,
      });
      this.mesh = new THREE.Mesh(geo, mat);
      this.mesh.rotation.x = -Math.PI / 2;
      this.mesh.position.set(0, 0.006, (MIN_Z + MAX_Z) * 0.5);
      this.mesh.renderOrder = 1;
      scene.add(this.mesh);
    }
  }

  reset() {
    this.wear.fill(0);
    this.bias.fill(0);
    this.tracks.length = 0;
    this.activeTrack = null;
    this.dirty = true;
    this.redrawIfDirty();
  }

  beginTrack(team, swept = false) {
    this.activeTrack = { team, swept, pts: [] };
    this.tracks.push(this.activeTrack);
    if (this.tracks.length > 22) this.tracks.shift();
  }

  endTrack() {
    this.activeTrack = null;
    this.dirty = true;
  }

  deposit(x, z, amount, turnBias = 0, steerBias = 0, recordPt = false) {
    if (x < MIN_X || x > MAX_X || z < MIN_Z || z > MAX_Z) return;
    const gx = ((x - MIN_X) / SPAN_X) * (COLS - 1);
    const gz = ((z - MIN_Z) / SPAN_Z) * (ROWS - 1);
    const c0 = Math.max(0, Math.floor(gx - 1.5));
    const c1 = Math.min(COLS - 1, Math.ceil(gx + 1.5));
    const r0 = Math.max(0, Math.floor(gz - 1.5));
    const r1 = Math.min(ROWS - 1, Math.ceil(gz + 1.5));

    for (let r = r0; r <= r1; r++) {
      const dz = (r - gz) * CELL_Z;
      for (let c = c0; c <= c1; c++) {
        const dx = (c - gx) * CELL_X;
        const d2 = dx * dx + dz * dz;
        if (d2 > 0.14) continue;
        const w = Math.exp(-d2 / 0.045) * amount;
        const idx = r * COLS + c;
        this.wear[idx] = Math.min(1, this.wear[idx] + w);
        const sideShift = dx > 0 ? 1 : -1;
        this.bias[idx] = Math.max(-1, Math.min(1, this.bias[idx] + w * (turnBias * 0.25 + steerBias * sideShift * 0.45)));
      }
    }

    if (recordPt && this.activeTrack) {
      const pts = this.activeTrack.pts;
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(x - last.x, z - last.z) >= 0.28) {
        pts.push({ x, z, h: Math.min(1, amount * 48), st: steerBias });
      }
    }
    this.dirty = true;
  }

  sample(x, z) {
    const out = this.sampleOut;
    if (x <= MIN_X || x >= MAX_X || z <= MIN_Z || z >= MAX_Z) {
      out.wear = 0; out.gradX = 0; out.bias = 0;
      return out;
    }
    const fx = ((x - MIN_X) / SPAN_X) * (COLS - 1);
    const fz = ((z - MIN_Z) / SPAN_Z) * (ROWS - 1);
    const c = Math.min(COLS - 2, Math.floor(fx));
    const r = Math.min(ROWS - 2, Math.floor(fz));
    const tx = fx - c;
    const tz = fz - r;
    const i00 = r * COLS + c;
    const i10 = i00 + 1;
    const i01 = i00 + COLS;
    const i11 = i01 + 1;
    const w0 = this.wear[i00] * (1 - tx) + this.wear[i10] * tx;
    const w1 = this.wear[i01] * (1 - tx) + this.wear[i11] * tx;
    out.wear = w0 * (1 - tz) + w1 * tz;
    out.gradX = ((this.wear[i10] - this.wear[i00]) * (1 - tz) + (this.wear[i11] - this.wear[i01]) * tz) / CELL_X;
    const b0 = this.bias[i00] * (1 - tx) + this.bias[i10] * tx;
    const b1 = this.bias[i01] * (1 - tx) + this.bias[i11] * tx;
    out.bias = b0 * (1 - tz) + b1 * tz;
    return out;
  }

  seedTracks(curves) {
    this.reset();
    for (const c of curves) {
      this.beginTrack(c.team || 'crimson', Boolean(c.swept));
      const pts = c.pts;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const amt = c.intensity ?? (c.swept ? 0.048 : 0.028);
        this.deposit(p.x, p.z, amt, c.turn ?? 1, p.st ?? c.steer ?? 0, true);
      }
      this.endTrack();
    }
    this.redrawIfDirty();
  }

  redrawIfDirty() {
    if (!this.dirty || !this.ctx) return;
    this.dirty = false;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle pearlescent sheen strokes following every prior stone's curved path.
    const toX = (x) => ((x - MIN_X) / SPAN_X) * w;
    const toY = (z) => ((z - MIN_Z) / SPAN_Z) * h;

    for (const tr of this.tracks) {
      const pts = tr.pts;
      if (pts.length < 2) continue;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Soft wide recessed polish shadow border (makes grooves read delicately on bright ice).
      ctx.beginPath();
      ctx.moveTo(toX(pts[0].x), toY(pts[0].z));
      for (let i = 1; i < pts.length; i++) ctx.lineTo(toX(pts[i].x), toY(pts[i].z));
      ctx.strokeStyle = tr.swept ? 'rgba(14, 116, 178, 0.15)' : 'rgba(56, 112, 162, 0.10)';
      ctx.lineWidth = tr.swept ? 26 : 18;
      ctx.stroke();

      // Inner pearlescent frost-glass track core.
      ctx.strokeStyle = tr.swept ? 'rgba(196, 240, 255, 0.26)' : 'rgba(224, 244, 255, 0.18)';
      ctx.lineWidth = tr.swept ? 14 : 9;
      ctx.stroke();

      // Twin delicate carved bevel edges along running band.
      for (const offset of [-0.11, 0.11]) {
        ctx.beginPath();
        ctx.moveTo(toX(pts[0].x + offset), toY(pts[0].z));
        for (let i = 1; i < pts.length; i++) ctx.lineTo(toX(pts[i].x + offset), toY(pts[i].z));
        ctx.strokeStyle = tr.swept ? 'rgba(255, 255, 255, 0.34)' : 'rgba(240, 250, 255, 0.22)';
        ctx.lineWidth = 2.0;
        ctx.stroke();
      }
      ctx.restore();
    }

    this.texture.needsUpdate = true;
  }
}
