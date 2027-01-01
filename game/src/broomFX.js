import * as THREE from '../vendor/three.module.min.js';
import { PHYSICS, SHEET, STONE } from './config.js';
import { createCurlerRig } from './curlerModel.js';
import { createBrushTrailTexture, createFrostSpriteTexture } from './textures.js';

const MAX_TRAIL_POINTS = 140;

class BrushRibbon {
  constructor(scene, texture) {
    this.points = [];
    this.geometry = new THREE.BufferGeometry();
    const pos = new Float32Array(MAX_TRAIL_POINTS * 6);
    const uv = new Float32Array(MAX_TRAIL_POINTS * 4);
    const idx = [];
    for (let i = 0; i < MAX_TRAIL_POINTS - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    this.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    this.geometry.setIndex(idx);
    this.geometry.setDrawRange(0, 0);
    this.material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0.78, depthWrite: false, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.renderOrder = 2;
    scene.add(this.mesh);
  }
  clear() { this.points.length = 0; this.geometry.setDrawRange(0, 0); }
  setPoints(pts, hw = 0.25) { this.points = pts.slice(0, MAX_TRAIL_POINTS); this.rebuild(hw); }
  append(x, z, hw = 0.26, bias = 0) {
    const prev = this.points[this.points.length - 1];
    if (prev && Math.hypot(x - prev.x, z - prev.z) < 0.14) return;
    if (this.points.length >= MAX_TRAIL_POINTS) this.points.shift();
    this.points.push({ x, z, w: hw, b: bias });
    this.rebuild(hw);
  }
  rebuild(defaultHw = 0.26) {
    const n = this.points.length;
    if (n < 2) { this.geometry.setDrawRange(0, 0); return; }
    const pos = this.geometry.attributes.position.array;
    const uv = this.geometry.attributes.uv.array;
    let totalLen = 0;
    for (let i = 0; i < n; i++) {
      const p = this.points[i];
      const prev = this.points[Math.max(0, i - 1)];
      const next = this.points[Math.min(n - 1, i + 1)];
      if (i > 0) totalLen += Math.hypot(p.x - prev.x, p.z - prev.z);
      let tx = next.x - prev.x; let tz = next.z - prev.z;
      const len = Math.hypot(tx, tz) || 1; tx /= len; tz /= len;
      const nx = -tz; const nz = tx;
      const hw = p.w ?? defaultHw;
      const shift = (p.b ?? 0) * 0.08;
      const o = i * 6;
      pos[o] = p.x - nx * (hw - shift); pos[o + 1] = 0.011; pos[o + 2] = p.z - nz * (hw - shift);
      pos[o + 3] = p.x + nx * (hw + shift); pos[o + 4] = 0.011; pos[o + 5] = p.z + nz * (hw + shift);
      const u = i * 4; const v = totalLen * 1.1;
      uv[u] = 0; uv[u + 1] = v; uv[u + 2] = 1; uv[u + 3] = v;
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.uv.needsUpdate = true;
    this.geometry.setDrawRange(0, (n - 1) * 6);
  }
}

export class BroomFXSystem {
  constructor(scene) {
    this.scene = scene;
    this.activeTrail = new BrushRibbon(scene, createBrushTrailTexture());
    this.prevTrail = new BrushRibbon(scene, this.activeTrail.material.map);
    this.prevTrail.material.opacity = 0.30;

    this.broomGroup = new THREE.Group();
    this.sweeperPairs = {
      crimson: [
        createCurlerRig({ team: 'crimson', skinHex: 0xf1c27d, hatHex: 0x0f172a, broomHeadHex: 0x38bdf8, hairHex: 0x3b2618, numberTag: '1' }),
        createCurlerRig({ team: 'crimson', skinHex: 0xc68642, hatHex: 0x991b1b, broomHeadHex: 0xf8fafc, hairHex: 0x1c1917, numberTag: '2' }),
      ],
      gold: [
        createCurlerRig({ team: 'gold', skinHex: 0xe0ac69, hatHex: 0x1e3a8a, broomHeadHex: 0x38bdf8, hairHex: 0x451a03, numberTag: '1' }),
        createCurlerRig({ team: 'gold', skinHex: 0xffdbac, hatHex: 0x1e293b, broomHeadHex: 0xf8fafc, hairHex: 0x713f12, numberTag: '2' }),
      ],
    };
    for (const pair of Object.values(this.sweeperPairs)) this.broomGroup.add(pair[0].root, pair[1].root);
    this.broomGroup.visible = false;
    scene.add(this.broomGroup);

    this.heatDisc = new THREE.Mesh(
      new THREE.RingGeometry(0.08, 0.48, 32),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
    );
    this.heatDisc.rotation.x = -Math.PI / 2; this.heatDisc.position.y = 0.015;
    scene.add(this.heatDisc);

    this.aimBeads = [];
    const beadGeo = new THREE.PlaneGeometry(0.095, 0.25);
    beadGeo.rotateX(-Math.PI / 2);
    this.aimGrooveMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.94, side: THREE.DoubleSide, depthWrite: false });
    this.aimBeadMat = new THREE.MeshBasicMaterial({ color: 0xff5a5a, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false });
    for (let i = 0; i < 64; i++) {
      const m = new THREE.Mesh(beadGeo, this.aimBeadMat);
      m.visible = false; m.renderOrder = 3; scene.add(m); this.aimBeads.push(m);
    }

    this.aimTargetRing = new THREE.Mesh(
      new THREE.RingGeometry(STONE.radius * 0.90, STONE.radius * 1.24, 36),
      new THREE.MeshBasicMaterial({ color: 0xff5a5a, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })
    );
    this.aimTargetRing.rotation.x = -Math.PI / 2; this.aimTargetRing.position.y = 0.019; this.aimTargetRing.visible = false;
    scene.add(this.aimTargetRing);

    this.hitIndicator = new THREE.Mesh(
      new THREE.RingGeometry(STONE.radius * 1.22, STONE.radius * 1.54, 32),
      new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })
    );
    this.hitIndicator.rotation.x = -Math.PI / 2; this.hitIndicator.position.y = 0.020; this.hitIndicator.visible = false;
    scene.add(this.hitIndicator);

    this.maxParticles = 280;
    this.particlePos = new Float32Array(this.maxParticles * 3);
    this.particleVel = Array.from({ length: this.maxParticles }, () => ({ x: 0, y: 0, z: 0, life: 0 }));
    this.particleGeo = new THREE.BufferGeometry();
    this.particleGeo.setAttribute('position', new THREE.BufferAttribute(this.particlePos, 3));
    this.particles = new THREE.Points(this.particleGeo, new THREE.PointsMaterial({
      color: 0xeaf6ff, map: createFrostSpriteTexture(), size: 0.17,
      transparent: true, opacity: 0.92, alphaTest: 0.04, depthWrite: false,
    }));
    scene.add(this.particles);
    this.particleCursor = 0;

    this.measureGroup = new THREE.Group();
    scene.add(this.measureGroup);
  }

  rotateTrailHistory() {
    if (this.activeTrail.points.length > 3) this.prevTrail.setPoints(this.activeTrail.points, 0.22);
    this.activeTrail.clear();
  }
  clearTrails() { this.activeTrail.clear(); this.prevTrail.clear(); this.heatDisc.material.opacity = 0; }
  setStaticTrail(points, width = 0.29) { this.activeTrail.setPoints(points, width); this.activeTrail.material.opacity = 0.88; }

  spawnFrostBurst(x, z, count = 12, speed = 1.6, lift = 1.2) {
    for (let i = 0; i < count; i++) {
      const idx = this.particleCursor;
      this.particleCursor = (this.particleCursor + 1) % this.maxParticles;
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const mag = speed * (0.45 + Math.random() * 0.85);
      this.particlePos[idx * 3] = x + Math.cos(a) * 0.08;
      this.particlePos[idx * 3 + 1] = 0.05 + Math.random() * 0.08;
      this.particlePos[idx * 3 + 2] = z + Math.sin(a) * 0.08;
      this.particleVel[idx] = { x: Math.cos(a) * mag, y: lift * (0.4 + Math.random() * 0.7), z: Math.sin(a) * mag, life: 0.42 + Math.random() * 0.32 };
    }
    this.particleGeo.attributes.position.needsUpdate = true;
  }

  updateParticles(dt) {
    let dirty = false;
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particleVel[i];
      if (p.life <= 0) { this.particlePos[i * 3 + 1] = -5; continue; }
      dirty = true; p.life -= dt; p.y -= 3.8 * dt;
      this.particlePos[i * 3] += p.x * dt;
      this.particlePos[i * 3 + 1] = Math.max(0.02, this.particlePos[i * 3 + 1] + p.y * dt);
      this.particlePos[i * 3 + 2] += p.z * dt;
    }
    if (dirty) this.particleGeo.attributes.position.needsUpdate = true;
  }

  updateSweeper(stone, active, timeSec, dt, steer = 0) {
    if (!stone || !active) {
      this.broomGroup.visible = false;
      this.heatDisc.material.opacity = Math.max(0, this.heatDisc.material.opacity - dt * 3.5);
      return;
    }
    const speed = Math.hypot(stone.vx, stone.vz);
    const hx = speed > 0.05 ? stone.vx / speed : 0;
    const hz = speed > 0.05 ? stone.vz / speed : -1;
    const rx = -hz; const rz = hx;
    const lead = STONE.radius + 0.34;
    const bx = stone.x + hx * lead; const bz = stone.z + hz * lead;
    this.broomGroup.visible = true;
    this.broomGroup.position.set(bx, 0, bz);
    this.broomGroup.rotation.y = -Math.atan2(hx, -hz);

    const activeTeam = stone.team === 'gold' ? 'gold' : 'crimson';
    const otherTeam = activeTeam === 'crimson' ? 'gold' : 'crimson';
    this.sweeperPairs[otherTeam][0].root.visible = false;
    this.sweeperPairs[otherTeam][1].root.visible = false;
    const [leftS, rightS] = this.sweeperPairs[activeTeam];
    leftS.root.visible = true; rightS.root.visible = true;

    // Asymmetric dual-sweeper steering effort (left vs right scrub faster/deeper).
    const lEff = steer < -0.2 ? PHYSICS.steerOnWeight : steer > 0.2 ? PHYSICS.steerOffWeight : 1.0;
    const rEff = steer > 0.2 ? PHYSICS.steerOnWeight : steer < -0.2 ? PHYSICS.steerOffWeight : 1.0;
    const osc = Math.sin(timeSec * 22);
    const stride = timeSec * 11;
    leftS.setSweeperPose(-1, osc * (steer < -0.2 ? 1.25 : steer > 0.2 ? 0.55 : 1), stride, lEff);
    rightS.setSweeperPose(1, -osc * (steer > 0.2 ? 1.25 : steer < -0.2 ? 0.55 : 1), stride + Math.PI, rEff);

    const discShift = steer * 0.16;
    this.heatDisc.position.set(bx + rx * discShift, 0.015, bz + rz * discShift);
    this.heatDisc.material.opacity = 0.44 + Math.sin(timeSec * 16) * 0.14;
    this.heatDisc.material.color.setHex(Math.abs(steer) > 0.2 ? 0xfde047 : 0x7dd3fc);

    this.activeTrail.append(stone.x, stone.z, 0.27, steer);
    if (Math.random() < 0.80) {
      const sprayOff = steer * 0.22 + osc * 0.12;
      this.spawnFrostBurst(bx + rx * sprayOff, bz + rz * sprayOff, Math.abs(steer) > 0.2 ? 6 : 4, 1.15, 0.8);
    }
  }

  updateAimPreview(prediction, teamColorHex) {
    if (!prediction || prediction.points.length < 2) { this.hideAimPreview(); return; }
    const pts = prediction.points;
    this.aimBeadMat.color.setHex(teamColorHex);
    const n = Math.min(this.aimBeads.length, pts.length - 1);
    let used = 0;
    for (let k = 0; k < n; k++) {
      const i = n === 1 ? pts.length - 1 : 1 + Math.round((k / (n - 1)) * (pts.length - 2));
      const p = pts[i]; const prev = pts[i - 1];
      const m = this.aimBeads[used++];
      m.position.set(p.x, 0.022, p.z);
      m.rotation.y = Math.atan2(p.x - prev.x, p.z - prev.z);
      // Tint segments shimmering cyan when preview curves across worn ice grooves!
      m.material = (p.wear ?? 0) > 0.08 ? this.aimGrooveMat : this.aimBeadMat;
      m.visible = true;
    }
    for (let i = used; i < this.aimBeads.length; i++) this.aimBeads[i].visible = false;
    this.aimTargetRing.material.color.setHex(teamColorHex);
    this.aimTargetRing.position.set(prediction.endX, 0.019, prediction.endZ);
    this.aimTargetRing.visible = prediction.activeAtEnd || Boolean(prediction.hitPoint);
    if (prediction.hitPoint) {
      this.hitIndicator.position.set(prediction.hitPoint.x, 0.020, prediction.hitPoint.z);
      this.hitIndicator.visible = true;
    } else this.hitIndicator.visible = false;
  }

  hideAimPreview() {
    for (const m of this.aimBeads) m.visible = false;
    this.aimTargetRing.visible = false;
    this.hitIndicator.visible = false;
  }

  showMeasurementLines(ordered, scoringTeam) {
    this.clearMeasurementLines();
    if (!ordered?.length) return;
    for (const entry of ordered.slice(0, 4)) {
      const isWin = entry.team === scoringTeam;
      const color = entry.team === 'crimson' ? 0xef4444 : 0xfacc15;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(Math.max(0.06, entry.distance - 0.017), entry.distance + 0.017, 64),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: isWin ? 0.92 : 0.56, side: THREE.DoubleSide, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.014, SHEET.teeZ);
      this.measureGroup.add(ring);
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.026, SHEET.teeZ), new THREE.Vector3(entry.x, 0.026, entry.z),
      ]);
      this.measureGroup.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: isWin ? 0.95 : 0.60 })));
    }
  }

  clearMeasurementLines() {
    while (this.measureGroup.children.length) {
      const c = this.measureGroup.children.pop();
      c.geometry?.dispose?.(); c.material?.dispose?.();
    }
  }
}
