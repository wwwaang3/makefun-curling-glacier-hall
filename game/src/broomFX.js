import * as THREE from '../vendor/three.module.min.js';
import { SHEET, STONE } from './config.js';
import { createBrushTrailTexture } from './textures.js';

const MAX_TRAIL_POINTS = 140;

class BrushRibbon {
  constructor(scene, texture) {
    this.points = [];
    this.geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(MAX_TRAIL_POINTS * 2 * 3);
    const uvs = new Float32Array(MAX_TRAIL_POINTS * 2 * 2);
    const indices = [];
    for (let i = 0; i < MAX_TRAIL_POINTS - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    this.geometry.setIndex(indices);
    this.geometry.setDrawRange(0, 0);

    this.material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.renderOrder = 2;
    scene.add(this.mesh);
  }

  clear() {
    this.points.length = 0;
    this.geometry.setDrawRange(0, 0);
  }

  setPoints(pts, halfWidth = 0.25) {
    this.points = pts.slice(0, MAX_TRAIL_POINTS);
    this.rebuild(halfWidth);
  }

  append(x, z, halfWidth = 0.26) {
    const prev = this.points[this.points.length - 1];
    if (prev && Math.hypot(x - prev.x, z - prev.z) < 0.14) return;
    if (this.points.length >= MAX_TRAIL_POINTS) this.points.shift();
    this.points.push({ x, z, w: halfWidth });
    this.rebuild(halfWidth);
  }

  rebuild(defaultHalfWidth = 0.26) {
    const n = this.points.length;
    if (n < 2) {
      this.geometry.setDrawRange(0, 0);
      return;
    }

    const pos = this.geometry.attributes.position.array;
    const uv = this.geometry.attributes.uv.array;
    let totalLen = 0;

    for (let i = 0; i < n; i++) {
      const p = this.points[i];
      const prev = this.points[Math.max(0, i - 1)];
      const next = this.points[Math.min(n - 1, i + 1)];
      if (i > 0) totalLen += Math.hypot(p.x - prev.x, p.z - prev.z);

      let tx = next.x - prev.x;
      let tz = next.z - prev.z;
      const tLen = Math.hypot(tx, tz) || 1;
      tx /= tLen;
      tz /= tLen;
      const nx = -tz;
      const nz = tx;

      const hw = p.w ?? defaultHalfWidth;
      const idx = i * 6;
      pos[idx] = p.x - nx * hw;
      pos[idx + 1] = 0.011;
      pos[idx + 2] = p.z - nz * hw;

      pos[idx + 3] = p.x + nx * hw;
      pos[idx + 4] = 0.011;
      pos[idx + 5] = p.z + nz * hw;

      const uIdx = i * 4;
      const vCoord = totalLen * 1.1;
      uv[uIdx] = 0;
      uv[uIdx + 1] = vCoord;
      uv[uIdx + 2] = 1;
      uv[uIdx + 3] = vCoord;
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.uv.needsUpdate = true;
    this.geometry.setDrawRange(0, (n - 1) * 6);
  }
}

function createSingleBroom(headHex, leanSide) {
  const broom = new THREE.Group();

  // Tilted Olympic sweeping stance so twin brooms lean naturally across the sliding stone's path.
  const pivot = new THREE.Group();
  pivot.rotation.z = leanSide * 0.42;
  pivot.rotation.x = 0.52;
  broom.add(pivot);

  const shaftMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.25,
    metalness: 0.78,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.023, 1.38, 12), shaftMat);
  shaft.position.set(0, 0.72, 0);
  shaft.castShadow = true;
  pivot.add(shaft);

  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.30, 12),
    new THREE.MeshStandardMaterial({ color: headHex, roughness: 0.42 })
  );
  grip.position.set(0, 1.24, 0);
  pivot.add(grip);

  const ferrule = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.036, 0.11, 14),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.85 })
  );
  ferrule.position.set(0, 0.075, 0);
  pivot.add(ferrule);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.068, 0.13),
    new THREE.MeshStandardMaterial({
      color: headHex,
      emissive: headHex,
      emissiveIntensity: 0.38,
      roughness: 0.28,
      metalness: 0.22,
    })
  );
  head.position.set(0, 0.042, 0);
  head.castShadow = true;
  broom.add(head);

  const foam = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.026, 0.145),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 })
  );
  foam.position.set(0, 0.013, 0);
  broom.add(foam);

  return broom;
}

export class BroomFXSystem {
  constructor(scene) {
    this.scene = scene;
    this.trailTex = createBrushTrailTexture();
    this.activeTrail = new BrushRibbon(scene, this.trailTex);
    this.prevTrail = new BrushRibbon(scene, this.trailTex);
    this.prevTrail.material.opacity = 0.32;

    // Twin articulated curling brooms positioned just ahead of the sliding stone.
    this.broomGroup = new THREE.Group();
    this.broomLeft = createSingleBroom(0x38bdf8, -1);
    this.broomRight = createSingleBroom(0xf8fafc, 1);
    this.broomLeft.rotation.y = 0.18;
    this.broomRight.rotation.y = -0.18;
    this.broomGroup.add(this.broomLeft, this.broomRight);
    this.broomGroup.visible = false;
    scene.add(this.broomGroup);

    // Thermal sweep glow ring pulsing beneath the brooms.
    this.heatDisc = new THREE.Mesh(
      new THREE.RingGeometry(0.08, 0.48, 32),
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.heatDisc.rotation.x = -Math.PI / 2;
    this.heatDisc.position.y = 0.015;
    scene.add(this.heatDisc);

    // Solid translucent curved trajectory ribbon + target landing ring for bold delivery readability.
    this.aimBeads = [];
    const beadGeo = new THREE.PlaneGeometry(0.085, 0.24);
    beadGeo.rotateX(-Math.PI / 2);
    this.aimBeadMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (let i = 0; i < 64; i++) {
      const m = new THREE.Mesh(beadGeo, this.aimBeadMat);
      m.visible = false;
      scene.add(m);
      this.aimBeads.push(m);
    }

    this.aimTargetRing = new THREE.Mesh(
      new THREE.RingGeometry(STONE.radius * 0.90, STONE.radius * 1.24, 36),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.aimTargetRing.rotation.x = -Math.PI / 2;
    this.aimTargetRing.position.y = 0.019;
    this.aimTargetRing.visible = false;
    scene.add(this.aimTargetRing);

    this.hitIndicator = new THREE.Mesh(
      new THREE.RingGeometry(STONE.radius * 1.22, STONE.radius * 1.54, 32),
      new THREE.MeshBasicMaterial({
        color: 0xfb7185,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.hitIndicator.rotation.x = -Math.PI / 2;
    this.hitIndicator.position.y = 0.020;
    this.hitIndicator.visible = false;
    scene.add(this.hitIndicator);

    // Frost dust / ice sparkle particle pool.
    this.maxParticles = 240;
    this.particlePos = new Float32Array(this.maxParticles * 3);
    this.particleVel = Array.from({ length: this.maxParticles }, () => ({ x: 0, y: 0, z: 0, life: 0, maxLife: 1 }));
    this.particleGeo = new THREE.BufferGeometry();
    this.particleGeo.setAttribute('position', new THREE.BufferAttribute(this.particlePos, 3));
    this.particleMat = new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.085,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    this.particles = new THREE.Points(this.particleGeo, this.particleMat);
    scene.add(this.particles);
    this.particleCursor = 0;

    // House scoring measurement caliper overlay.
    this.measureGroup = new THREE.Group();
    scene.add(this.measureGroup);
  }

  rotateTrailHistory() {
    if (this.activeTrail.points.length > 3) {
      this.prevTrail.setPoints(this.activeTrail.points, 0.22);
    }
    this.activeTrail.clear();
  }

  clearTrails() {
    this.activeTrail.clear();
    this.prevTrail.clear();
  }

  setStaticTrail(points, width = 0.29) {
    this.activeTrail.setPoints(points, width);
    this.activeTrail.material.opacity = 0.88;
  }

  spawnFrostBurst(x, z, count = 12, speed = 1.6, lift = 1.2) {
    for (let i = 0; i < count; i++) {
      const idx = this.particleCursor;
      this.particleCursor = (this.particleCursor + 1) % this.maxParticles;
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const mag = speed * (0.45 + Math.random() * 0.85);
      this.particlePos[idx * 3] = x + Math.cos(angle) * 0.08;
      this.particlePos[idx * 3 + 1] = 0.05 + Math.random() * 0.08;
      this.particlePos[idx * 3 + 2] = z + Math.sin(angle) * 0.08;
      this.particleVel[idx] = {
        x: Math.cos(angle) * mag,
        y: lift * (0.4 + Math.random() * 0.7),
        z: Math.sin(angle) * mag,
        life: 0.42 + Math.random() * 0.32,
        maxLife: 0.74,
      };
    }
    this.particleGeo.attributes.position.needsUpdate = true;
  }

  updateParticles(dt) {
    let anyActive = false;
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particleVel[i];
      if (p.life <= 0) {
        this.particlePos[i * 3 + 1] = -5;
        continue;
      }
      anyActive = true;
      p.life -= dt;
      p.y -= 3.8 * dt;
      this.particlePos[i * 3] += p.x * dt;
      this.particlePos[i * 3 + 1] = Math.max(0.02, this.particlePos[i * 3 + 1] + p.y * dt);
      this.particlePos[i * 3 + 2] += p.z * dt;
    }
    if (anyActive) this.particleGeo.attributes.position.needsUpdate = true;
  }

  updateSweeper(stone, active, timeSec, dt) {
    if (!stone || !active) {
      this.broomGroup.visible = false;
      this.heatDisc.material.opacity = Math.max(0, this.heatDisc.material.opacity - dt * 3.5);
      return;
    }

    const speed = Math.hypot(stone.vx, stone.vz);
    const hx = speed > 0.05 ? stone.vx / speed : 0;
    const hz = speed > 0.05 ? stone.vz / speed : -1;
    const rx = -hz;
    const rz = hx;

    const lead = STONE.radius + 0.30;
    const bx = stone.x + hx * lead;
    const bz = stone.z + hz * lead;
    const heading = Math.atan2(hx, -hz);

    this.broomGroup.visible = true;
    this.broomGroup.position.set(bx, 0, bz);
    this.broomGroup.rotation.y = -heading;

    const osc = Math.sin(timeSec * 24);
    this.broomLeft.position.set(-0.18 + osc * 0.14, 0, 0.05);
    this.broomRight.position.set(0.18 - osc * 0.14, 0, -0.08);

    this.heatDisc.position.set(bx, 0.015, bz);
    this.heatDisc.material.opacity = 0.42 + Math.sin(timeSec * 16) * 0.14;

    this.activeTrail.append(stone.x, stone.z, 0.27);
    if (Math.random() < 0.72) {
      this.spawnFrostBurst(bx + rx * osc * 0.14, bz + rz * osc * 0.14, 3, 0.95, 0.65);
    }
  }

  updateAimPreview(prediction, teamColorHex) {
    if (!prediction || prediction.points.length < 2) {
      this.hideAimPreview();
      return;
    }

    const pts = prediction.points;
    this.aimBeadMat.color.setHex(teamColorHex);
    const step = Math.max(1, Math.floor(pts.length / this.aimBeads.length));
    let used = 0;
    for (let i = 1; i < pts.length && used < this.aimBeads.length; i += step) {
      const p = pts[i];
      const prev = pts[i - 1];
      const dx = p.x - prev.x;
      const dz = p.z - prev.z;
      const m = this.aimBeads[used++];
      m.position.set(p.x, 0.022, p.z);
      m.rotation.y = Math.atan2(dx, dz);
      m.visible = true;
    }
    for (let i = used; i < this.aimBeads.length; i++) {
      this.aimBeads[i].visible = false;
    }

    this.aimTargetRing.material.color.setHex(teamColorHex);
    this.aimTargetRing.position.set(prediction.endX, 0.019, prediction.endZ);
    this.aimTargetRing.visible = prediction.activeAtEnd || Boolean(prediction.hitPoint);

    if (prediction.hitPoint) {
      this.hitIndicator.position.set(prediction.hitPoint.x, 0.020, prediction.hitPoint.z);
      this.hitIndicator.visible = true;
    } else {
      this.hitIndicator.visible = false;
    }
  }

  hideAimPreview() {
    for (const m of this.aimBeads) m.visible = false;
    this.aimTargetRing.visible = false;
    this.hitIndicator.visible = false;
  }

  showMeasurementLines(orderedHouseStones, scoringTeam) {
    this.clearMeasurementLines();
    if (!orderedHouseStones || orderedHouseStones.length === 0) return;

    const top = orderedHouseStones.slice(0, 4);
    for (const entry of top) {
      const isWinner = entry.team === scoringTeam;
      const color = entry.team === 'crimson' ? 0xef4444 : 0xfacc15;

      // Concentric caliper ring around the pin color-matched to each team.
      const ringGeo = new THREE.RingGeometry(Math.max(0.06, entry.distance - 0.017), entry.distance + 0.017, 64);
      const ringMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: isWinner ? 0.92 : 0.56,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, 0.014, SHEET.teeZ);
      this.measureGroup.add(ring);

      // Straight line from the pin to the stone center.
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.026, SHEET.teeZ),
        new THREE.Vector3(entry.x, 0.026, entry.z),
      ]);
      const line = new THREE.Line(
        lineGeo,
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: isWinner ? 0.95 : 0.60 })
      );
      this.measureGroup.add(line);
    }
  }

  clearMeasurementLines() {
    while (this.measureGroup.children.length > 0) {
      const child = this.measureGroup.children.pop();
      child.geometry?.dispose?.();
      child.material?.dispose?.();
    }
  }
}
