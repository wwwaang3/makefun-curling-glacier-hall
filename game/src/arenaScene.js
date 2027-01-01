import * as THREE from '../vendor/three.module.min.js';
import { PALETTE, SHEET } from './config.js';
import {
  createAlpineBackdropTexture, createBannerTexture, createJumbotronCanvas,
  createLightGlowTexture, createTimberTexture,
} from './textures.js';

export function buildArenaScene(scene) {
  const group = new THREE.Group();
  const timberTex = createTimberTexture();
  timberTex.repeat.set(1, 3);
  const timberMat = new THREE.MeshStandardMaterial({ map: timberTex, color: 0xffffff, roughness: 0.62, metalness: 0.06 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x162436, roughness: 0.48, metalness: 0.65 });
  const lightStripMat = new THREE.MeshStandardMaterial({ color: 0xf0f9ff, emissive: 0xbae6fd, emissiveIntensity: 1.5, roughness: 0.15 });
  const gussetMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.78 });

  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(34, 12.2), new THREE.MeshBasicMaterial({ map: createAlpineBackdropTexture() }));
  backdrop.position.set(0, 5.4, -20.5);
  group.add(backdrop);

  for (const x of [-9.2, -5.8, -2.9, 0, 2.9, 5.8, 9.2]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 11.2, 0.42), timberMat);
    col.position.set(x, 5.6, -16.8); group.add(col);
  }
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.42, 0.48), timberMat);
  crossBeam.position.set(0, 8.9, -16.8); group.add(crossBeam);

  // Far banners raised above the standing skip's head so "CURLING OPEN" reads 100% unobstructed.
  const backBacking = new THREE.Mesh(new THREE.BoxGeometry(15.6, 1.38, 0.16), darkSteelMat);
  backBacking.position.set(0, 0.85, -15.42); group.add(backBacking);
  const addBanner = (x, w, title, sub, hex) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.15), new THREE.MeshBasicMaterial({ map: createBannerTexture(title, sub, hex) }));
    m.position.set(x, 2.18, -15.3); group.add(m);
  };
  addBanner(-4.9, 4.6, 'GLACIER HALL', 'NORDIC CLASSIC', '#dc2626');
  addBanner(0, 5.2, 'CURLING OPEN', 'GROOVE ICE · 5-ROCK FGZ', '#38bdf8');
  addBanner(4.9, 4.6, 'SHEET A · ICE', 'CHAMPIONSHIP FINALS', '#eab308');

  const jumbotron = createJumbotronCanvas();
  const jumboHousing = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.72, 0.46), darkSteelMat);
  jumboHousing.position.set(0, 4.82, -15.6); group.add(jumboHousing);
  const jumboScreen = new THREE.Mesh(new THREE.PlaneGeometry(5.85, 1.46), new THREE.MeshBasicMaterial({ map: jumbotron.texture }));
  jumboScreen.position.set(0, 4.82, -15.35); group.add(jumboScreen);

  const glowConeMat = new THREE.MeshBasicMaterial({
    map: createLightGlowTexture(), color: 0xdff2ff, transparent: true, opacity: 0.12,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });

  for (const side of [-1, 1]) {
    for (let z = -14.2; z <= 13.8; z += 5.6) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.48, 10.8, 0.56), timberMat);
      post.position.set(side * 8.45, 5.3, z); group.add(post);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.74), gussetMat);
      base.position.set(side * 8.45, 0.21, z); group.add(base);
      const gus = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.50), gussetMat);
      gus.position.set(side * 8.12, 9.6, z); gus.rotation.z = side * 0.48; group.add(gus);
      const haunch = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.46, 0.44), timberMat);
      haunch.position.set(side * 6.85, 10.65, z); haunch.rotation.z = side * 0.32; group.add(haunch);
      const brace = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.20, 0.20), timberMat);
      brace.position.set(side * 7.45, 9.15, z); brace.rotation.z = side * 0.78; group.add(brace);
    }
    const eave = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 31), timberMat);
    eave.position.set(side * 8.2, 9.95, 0); group.add(eave);
    const truss = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 28.8), darkSteelMat);
    truss.position.set(side * 5.25, 7.65, 0); group.add(truss);
    const railUpper = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 28.8), gussetMat);
    railUpper.position.set(side * 5.25, 7.98, 0); group.add(railUpper);

    for (let z = -11.5; z <= 11.5; z += 5.75) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 2.85), lightStripMat);
      lamp.position.set(side * 5.18, 7.48, z); group.add(lamp);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2), glowConeMat);
      glow.position.set(side * 4.55, 4.95, z);
      glow.rotation.y = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      glow.rotation.x = side * 0.24; group.add(glow);
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.40, 0.10), gussetMat);
      strut.position.set(side * 5.25, 7.82, z); group.add(strut);
    }

    const fasciaTex = createBannerTexture('GLACIER HALL', 'OLYMPIC PEBBLED ICE', side < 0 ? '#dc2626' : '#eab308');
    fasciaTex.wrapS = THREE.RepeatWrapping; fasciaTex.repeat.set(7, 1);
    const fascia = new THREE.Mesh(new THREE.PlaneGeometry(28.4, 0.72), new THREE.MeshBasicMaterial({ map: fasciaTex }));
    fascia.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; fascia.position.set(side * 4.38, 0.94, 0); group.add(fascia);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 28.6), gussetMat);
    cap.position.set(side * 4.41, 1.32, 0); group.add(cap);
  }

  const riserMat = new THREE.MeshStandardMaterial({ color: 0x132438, roughness: 0.78, metalness: 0.12 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x1d344e, roughness: 0.64, metalness: 0.16 });
  const aisleMat = new THREE.MeshStandardMaterial({ color: 0x334c69, roughness: 0.72, metalness: 0.10 });
  const seatShellMat = new THREE.MeshStandardMaterial({ color: 0x0f2d4c, roughness: 0.56, metalness: 0.14 });
  const stepLedMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.44, roughness: 0.25 });
  const railMetalMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.75 });

  const seatM = [], torsoM = [], legM = [], headM = [], scarfM = [], beanieM = [];
  const torsoC = [], skinC = [], scarfC = [], beanieC = [];
  const skins = [0xf1c27d, 0xe0ac69, 0xffdbac, 0xc68642, 0x8d5524];
  const knits = [0xb91c1c, 0xd97706, 0x1d4ed8, 0x0f766e, 0xe2e8f0, 0x334155, 0x7c2d12, 0xfacc15];
  const dummy = new THREE.Object3D();

  for (const side of [-1, 1]) {
    for (let t = 0; t < 4; t++) {
      const x = side * (4.85 + t * 0.90);
      const y = 0.68 + t * 0.58;
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.58, 29.8), t % 2 === 0 ? riserMat : deckMat);
      step.position.set(x, y * 0.5 + 0.18, 0); step.receiveShadow = true; group.add(step);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 29.4), stepLedMat);
      strip.position.set(x - side * 0.44, y + 0.02, 0); group.add(strip);
      const backRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 29.6), gussetMat);
      backRail.position.set(x + side * 0.40, y + 0.28, 0); group.add(backRail);

      for (let z = -13.2; z <= 13.0; z += 0.88) {
        if (Math.abs(z + 7) < 0.52 || Math.abs(z) < 0.52 || Math.abs(z - 7) < 0.52) continue;
        dummy.position.set(x + side * 0.08, y + 0.18, z);
        dummy.rotation.set(0, side < 0 ? Math.PI / 2 : -Math.PI / 2, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        seatM.push(dummy.matrix.clone());

        const s1 = Math.abs(Math.sin(z * 12.9898 + t * 78.233 + side * 43.1));
        if (s1 < 0.20) continue;
        const s2 = Math.abs(Math.sin(z * 31.7 + t * 17.3 + side * 11.9));
        const lean = -0.06 - (s2 > 0.62 ? 0.16 : 0.04);
        const yaw = (side < 0 ? Math.PI / 2 : -Math.PI / 2) + (z > -4 ? side * -0.14 : 0);
        const hS = 0.88 + s2 * 0.22;
        const bx = x - side * 0.03; const bz = z + (s1 - 0.5) * 0.14;

        dummy.position.set(bx - side * 0.17, y + 0.26, bz); dummy.rotation.set(0, yaw, 0); dummy.scale.set(0.32, 0.18, 0.26); dummy.updateMatrix();
        legM.push(dummy.matrix.clone());
        dummy.position.set(bx, y + 0.28, bz); dummy.rotation.set(lean, yaw, 0); dummy.scale.set(1 + (s1 - 0.5) * 0.16, hS, 0.96); dummy.updateMatrix();
        torsoM.push(dummy.matrix.clone());
        const cp = PALETTE.crowdColors;
        torsoC.push(new THREE.Color(s2 > 0.80 ? 0xb91c1c : s2 > 0.64 ? 0xca8a04 : cp[Math.floor(s1 * cp.length) % cp.length]));

        const hBase = y + 0.28 + 0.48 * hS;
        const lShift = side * Math.sin(-lean) * 0.24;
        if (s2 > 0.30) {
          dummy.position.set(bx - lShift * 0.7, hBase - 0.02, bz); dummy.rotation.set(Math.PI / 2 + lean * 0.5, yaw, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
          scarfM.push(dummy.matrix.clone()); scarfC.push(new THREE.Color(knits[Math.floor((s1 + s2) * 11) % knits.length]));
        }
        dummy.position.set(bx - lShift, hBase + 0.12, bz); dummy.rotation.set(0, yaw, 0); dummy.scale.set(0.95, 1.08, 0.95); dummy.updateMatrix();
        headM.push(dummy.matrix.clone()); skinC.push(new THREE.Color(skins[Math.floor(s1 * 19) % skins.length]));
        if (s1 > 0.32) {
          dummy.position.set(bx - lShift, hBase + 0.165, bz); dummy.rotation.set(0, yaw, 0); dummy.scale.set(1.06, 0.92, 1.06); dummy.updateMatrix();
          beanieM.push(dummy.matrix.clone()); beanieC.push(new THREE.Color(knits[Math.floor(s2 * 23) % knits.length]));
        }
      }
    }
    for (const aisleZ of [-7, 0, 7]) {
      const stair = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.12, 0.88), aisleMat);
      stair.position.set(side * 6.18, 1.48, aisleZ); stair.rotation.z = side * 0.55; group.add(stair);
      const hr = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.05, 0.05), railMetalMat);
      hr.position.set(side * 6.18, 2.02, aisleZ); hr.rotation.z = side * 0.55; group.add(hr);
    }
  }

  const addInstanced = (geo, mat, mats, colors = null) => {
    const im = new THREE.InstancedMesh(geo, mat, mats.length);
    mats.forEach((m, i) => { im.setMatrixAt(i, m); if (colors) im.setColorAt(i, colors[i]); });
    im.instanceMatrix.needsUpdate = true;
    if (colors && im.instanceColor) im.instanceColor.needsUpdate = true;
    group.add(im);
  };
  addInstanced(new THREE.BoxGeometry(0.56, 0.34, 0.12), seatShellMat, seatM);
  addInstanced(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x0f1b2b, roughness: 0.85 }), legM);
  const tGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0, 0), new THREE.Vector2(0.16, 0.02), new THREE.Vector2(0.19, 0.16),
    new THREE.Vector2(0.22, 0.34), new THREE.Vector2(0.19, 0.44), new THREE.Vector2(0.09, 0.49), new THREE.Vector2(0, 0.49),
  ], 12);
  tGeo.scale(1.12, 1, 0.72);
  addInstanced(tGeo, new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.04 }), torsoM, torsoC);
  addInstanced(new THREE.TorusGeometry(0.115, 0.042, 6, 12), new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.02 }), scarfM, scarfC);
  addInstanced(new THREE.SphereGeometry(0.125, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.70, metalness: 0.02 }), headM, skinC);
  addInstanced(new THREE.SphereGeometry(0.128, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56), new THREE.MeshStandardMaterial({ roughness: 0.90, metalness: 0.02 }), beanieM, beanieC);

  for (const side of [-1, 1]) {
    const lt = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 29), new THREE.MeshBasicMaterial({ color: side < 0 ? 0x38bdf8 : 0xfacc15, transparent: true, opacity: 0.5 }));
    lt.rotation.x = -Math.PI / 2; lt.position.set(side * (SHEET.halfWidth + 0.65), 0.005, 0); group.add(lt);
  }
  const floorWing = new THREE.Mesh(new THREE.PlaneGeometry(34, 48), new THREE.MeshStandardMaterial({ color: 0x0d2137, roughness: 0.85 }));
  floorWing.rotation.x = -Math.PI / 2; floorWing.position.y = -0.09; group.add(floorWing);

  scene.add(new THREE.HemisphereLight(0xdff0ff, 0x25405c, 0.92));
  const key = new THREE.DirectionalLight(0xffffff, 1.38);
  key.position.set(5.5, 16.5, 6.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { near: 2, far: 42, left: -8, right: 8, top: 18, bottom: -18 });
  key.shadow.bias = -0.0005; scene.add(key);
  const rim = new THREE.DirectionalLight(0x9bd6ff, 0.65); rim.position.set(-7.5, 9, -14); scene.add(rim);
  const warm = new THREE.PointLight(0xffcf99, 0.65, 26); warm.position.set(0, 5.5, -14); scene.add(warm);
  const mid = new THREE.PointLight(0xe0f2fe, 0.55, 24); mid.position.set(0, 7.2, -3.5); scene.add(mid);

  scene.add(group);
  return { group, updateScoreboard: jumbotron.update };
}
