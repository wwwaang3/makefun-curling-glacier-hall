import * as THREE from '../vendor/three.module.min.js';
import { PALETTE, SHEET } from './config.js';
import {
  createAlpineBackdropTexture,
  createBannerTexture,
  createJumbotronCanvas,
  createTimberTexture,
} from './textures.js';

export function buildArenaScene(scene) {
  const group = new THREE.Group();
  const timberTex = createTimberTexture();
  timberTex.repeat.set(1, 3);

  const timberMat = new THREE.MeshStandardMaterial({
    map: timberTex,
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.06,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x162436,
    roughness: 0.48,
    metalness: 0.65,
  });

  const lightStripMat = new THREE.MeshStandardMaterial({
    color: 0xf0f9ff,
    emissive: 0xbae6fd,
    emissiveIntensity: 1.5,
    roughness: 0.15,
  });

  // Dramatic Nordic alpine twilight panoramic window behind the far house.
  const backdropTex = createAlpineBackdropTexture();
  const backdropGeo = new THREE.PlaneGeometry(34, 12.2);
  const backdropMat = new THREE.MeshBasicMaterial({ map: backdropTex });
  const backdrop = new THREE.Mesh(backdropGeo, backdropMat);
  backdrop.position.set(0, 5.4, -20.5);
  group.add(backdrop);

  // Far end architectural timber window mullions framing the glacier peaks.
  const endFrameZ = -16.8;
  for (const x of [-9.2, -5.8, -2.9, 0, 2.9, 5.8, 9.2]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 11.2, 0.42), timberMat);
    col.position.set(x, 5.6, endFrameZ);
    group.add(col);
  }
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.42, 0.48), timberMat);
  crossBeam.position.set(0, 8.9, endFrameZ);
  group.add(crossBeam);

  // Lower arena banner wall right behind the far end boards.
  const leftBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 1.15),
    new THREE.MeshBasicMaterial({ map: createBannerTexture('GLACIER HALL', 'NORDIC CLASSIC', '#dc2626') })
  );
  leftBanner.position.set(-4.9, 1.15, -15.3);
  group.add(leftBanner);

  const rightBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 1.15),
    new THREE.MeshBasicMaterial({ map: createBannerTexture('SHEET A · ICE', 'CHAMPIONSHIP FINALS', '#eab308') })
  );
  rightBanner.position.set(4.9, 1.15, -15.3);
  group.add(rightBanner);

  const centerBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 1.15),
    new THREE.MeshBasicMaterial({ map: createBannerTexture('CURLING OPEN', '4 ENDS · HAMMER PLAY', '#38bdf8') })
  );
  centerBanner.position.set(0, 1.15, -15.3);
  group.add(centerBanner);

  // Suspended arena jumbotron visible cleanly from Delivery Cam and Sweep Cam (stays behind far house!).
  const jumbotron = createJumbotronCanvas();
  const jumboHousing = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.72, 0.46), darkSteelMat);
  jumboHousing.position.set(0, 4.35, -15.6);
  group.add(jumboHousing);

  const jumboScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(5.85, 1.46),
    new THREE.MeshBasicMaterial({ map: jumbotron.texture })
  );
  jumboScreen.position.set(0, 4.35, -15.35);
  group.add(jumboScreen);

  // Side timber glulam wing columns rising high outside the overhead camera frustum (zero camera occlusion!).
  for (const side of [-1, 1]) {
    for (let z = -14.2; z <= 13.8; z += 5.6) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.46, 10.6, 0.56), timberMat);
      post.position.set(side * 8.4, 5.2, z);
      group.add(post);

      // Angled timber haunch curving inward toward the skylight eaves (stops wide of sheet center!).
      const haunch = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, 0.46), timberMat);
      haunch.position.set(side * 7.1, 10.3, z);
      haunch.rotation.z = side * 0.34;
      group.add(haunch);
    }

    // Flanking truss LED light banks producing crisp icy specular reflections along the pebbled ice.
    const truss = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 28.5), darkSteelMat);
    truss.position.set(side * 5.2, 7.6, 0);
    group.add(truss);

    for (let z = -11.5; z <= 11.5; z += 5.75) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 2.8), lightStripMat);
      lamp.position.set(side * 5.15, 7.46, z);
      group.add(lamp);
    }

    // Side advertising fascia boards along the lower stands.
    const fascia = new THREE.Mesh(
      new THREE.PlaneGeometry(28.0, 0.68),
      new THREE.MeshBasicMaterial({ map: createBannerTexture('GLACIER HALL', 'OLYMPIC PEBBLED ICE', side < 0 ? '#dc2626' : '#eab308') })
    );
    fascia.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    fascia.position.set(side * 4.45, 0.96, 0);
    group.add(fascia);
  }

  // Tiered spectator bleachers along left and right sides with head-and-shoulder silhouettes and warm aisle lighting.
  const riserMat = new THREE.MeshStandardMaterial({ color: 0x162940, roughness: 0.78, metalness: 0.1 });
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x243b55, roughness: 0.68, metalness: 0.18 });
  const stepLedMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.72,
    roughness: 0.25,
  });
  const tiers = 4;
  const torsoMatrices = [];
  const headMatrices = [];
  const torsoColors = [];
  const skinColors = [];
  const skinTones = [0xf1c27d, 0xe0ac69, 0xffdbac, 0xc68642, 0x8d5524];
  const dummy = new THREE.Object3D();

  for (const side of [-1, 1]) {
    for (let t = 0; t < tiers; t++) {
      const x = side * (4.7 + t * 0.92);
      const y = 0.6 + t * 0.56;
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.56, 29.6), t % 2 === 0 ? riserMat : benchMat);
      step.position.set(x, y * 0.5 + 0.18, 0);
      step.receiveShadow = true;
      group.add(step);

      // Warm subtle step edge strip lighting along each seating tier.
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 29.2), stepLedMat);
      strip.position.set(x - side * 0.43, y + 0.02, 0);
      group.add(strip);

      // Low seat-back rail framing every row.
      const backRail = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.34, 29.4),
        new THREE.MeshStandardMaterial({ color: 0x0e1f33, roughness: 0.75 })
      );
      backRail.position.set(x + side * 0.38, y + 0.25, 0);
      group.add(backRail);

      for (let z = -13.2; z <= 12.8; z += 1.05) {
        const seed = Math.abs(Math.sin(z * 12.9898 + t * 78.233 + side * 43.1));
        if (seed < 0.22) continue;
        const jz = (seed - 0.5) * 0.22;
        const baseX = x - side * 0.05;
        const torsoH = 0.48 + (seed % 0.10);

        dummy.position.set(baseX, y + 0.26 + torsoH * 0.42, z + jz);
        dummy.scale.set(0.32, torsoH, 0.48);
        dummy.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
        dummy.updateMatrix();
        torsoMatrices.push(dummy.matrix.clone());
        torsoColors.push(new THREE.Color(PALETTE.crowdColors[Math.floor(seed * PALETTE.crowdColors.length) % PALETTE.crowdColors.length]));

        dummy.position.set(baseX, y + 0.26 + torsoH * 0.92 + 0.14, z + jz);
        dummy.scale.set(0.15, 0.16, 0.15);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        headMatrices.push(dummy.matrix.clone());
        skinColors.push(new THREE.Color(skinTones[Math.floor(seed * 19) % skinTones.length]));
      }
    }
  }

  const torsoGeo = new THREE.BoxGeometry(1, 1, 1);
  const torsoMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.04 });
  const torsoMesh = new THREE.InstancedMesh(torsoGeo, torsoMat, torsoMatrices.length);
  torsoMatrices.forEach((mat, i) => {
    torsoMesh.setMatrixAt(i, mat);
    torsoMesh.setColorAt(i, torsoColors[i]);
  });
  torsoMesh.instanceMatrix.needsUpdate = true;
  if (torsoMesh.instanceColor) torsoMesh.instanceColor.needsUpdate = true;
  group.add(torsoMesh);

  const headGeo = new THREE.SphereGeometry(1, 10, 8);
  const headMat = new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.02 });
  const headMesh = new THREE.InstancedMesh(headGeo, headMat, headMatrices.length);
  headMatrices.forEach((mat, i) => {
    headMesh.setMatrixAt(i, mat);
    headMesh.setColorAt(i, skinColors[i]);
  });
  headMesh.instanceMatrix.needsUpdate = true;
  if (headMesh.instanceColor) headMesh.instanceColor.needsUpdate = true;
  group.add(headMesh);

  // Subtle decorative painted sheet lane stripes on the side walkways.
  for (const side of [-1, 1]) {
    const laneTrim = new THREE.Mesh(
      new THREE.PlaneGeometry(0.12, 29.0),
      new THREE.MeshBasicMaterial({ color: side < 0 ? 0x38bdf8 : 0xfacc15, transparent: true, opacity: 0.5 })
    );
    laneTrim.rotation.x = -Math.PI / 2;
    laneTrim.position.set(side * (SHEET.halfWidth + 0.65), 0.005, 0);
    group.add(laneTrim);
  }
  const floorWing = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 48),
    new THREE.MeshStandardMaterial({ color: 0x0d2137, roughness: 0.85 })
  );
  floorWing.rotation.x = -Math.PI / 2;
  floorWing.position.y = -0.09;
  group.add(floorWing);

  // Warm-cool architectural lighting balance: bright crisp overhead key + gentle warm alpine rim.
  const hemi = new THREE.HemisphereLight(0xdff0ff, 0x25405c, 0.92);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.38);
  keyLight.position.set(5.5, 16.5, 6.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 42;
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.camera.top = 18;
  keyLight.shadow.camera.bottom = -18;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x9bd6ff, 0.65);
  rimLight.position.set(-7.5, 9.0, -14.0);
  scene.add(rimLight);

  const warmFill = new THREE.PointLight(0xffcf99, 0.65, 26);
  warmFill.position.set(0, 5.5, -14.0);
  scene.add(warmFill);

  const midSpot = new THREE.PointLight(0xe0f2fe, 0.55, 24);
  midSpot.position.set(0, 7.2, -3.5);
  scene.add(midSpot);

  scene.add(group);
  return {
    group,
    updateScoreboard: jumbotron.update,
  };
}
