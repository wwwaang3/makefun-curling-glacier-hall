import * as THREE from '../vendor/three.module.min.js';
import { PALETTE, SHEET } from './config.js';
import {
  createAlpineBackdropTexture,
  createBannerTexture,
  createJumbotronCanvas,
  createLightGlowTexture,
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

  // Side timber glulam wing columns with steel gussets, upper curved rafters & volumetric LED truss rigs.
  const lightGlowTex = createLightGlowTexture();
  const glowConeMat = new THREE.MeshBasicMaterial({
    map: lightGlowTex,
    color: 0xdff2ff,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const gussetMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.78 });

  for (const side of [-1, 1]) {
    for (let z = -14.2; z <= 13.8; z += 5.6) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.48, 10.8, 0.56), timberMat);
      post.position.set(side * 8.45, 5.3, z);
      group.add(post);

      // Steel column base boot and bolted top gusset plate.
      const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.74), gussetMat);
      basePlate.position.set(side * 8.45, 0.21, z);
      group.add(basePlate);

      const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.50), gussetMat);
      gusset.position.set(side * 8.12, 9.6, z);
      gusset.rotation.z = side * 0.48;
      group.add(gusset);

      // Angled glulam timber rafter curving cleanly above the spectator stands (stays wide of overhead frustum!).
      const haunch = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.46, 0.44), timberMat);
      haunch.position.set(side * 6.85, 10.65, z);
      haunch.rotation.z = side * 0.32;
      group.add(haunch);

      // Secondary purlin brace for rich architectural Nordic hall rhythm.
      const brace = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.20, 0.20), timberMat);
      brace.position.set(side * 7.45, 9.15, z);
      brace.rotation.z = side * 0.78;
      group.add(brace);
    }

    // Horizontal upper timber eaves beam tying every portal frame together.
    const eaveBeam = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 31.0), timberMat);
    eaveBeam.position.set(side * 8.2, 9.95, 0);
    group.add(eaveBeam);

    // Flanking steel truss LED light banks with catwalk crossbars & soft downward glow cones.
    const truss = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 28.8), darkSteelMat);
    truss.position.set(side * 5.25, 7.65, 0);
    group.add(truss);

    const railUpper = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 28.8), gussetMat);
    railUpper.position.set(side * 5.25, 7.98, 0);
    group.add(railUpper);

    for (let z = -11.5; z <= 11.5; z += 5.75) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 2.85), lightStripMat);
      lamp.position.set(side * 5.18, 7.48, z);
      group.add(lamp);

      const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2), glowConeMat);
      glow.position.set(side * 4.55, 4.95, z);
      glow.rotation.y = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      glow.rotation.x = side * 0.24;
      group.add(glow);

      const trussStrut = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.40, 0.10), gussetMat);
      trussStrut.position.set(side * 5.25, 7.82, z);
      group.add(trussStrut);
    }

    // Refined repeating side advertising fascia boards along lower stands (crisp aspect ratio!).
    const fasciaTex = createBannerTexture('GLACIER HALL', 'OLYMPIC PEBBLED ICE', side < 0 ? '#dc2626' : '#eab308');
    fasciaTex.wrapS = THREE.RepeatWrapping;
    fasciaTex.repeat.set(7, 1);
    const fascia = new THREE.Mesh(
      new THREE.PlaneGeometry(28.4, 0.72),
      new THREE.MeshBasicMaterial({ map: fasciaTex })
    );
    fascia.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    fascia.position.set(side * 4.38, 0.94, 0);
    group.add(fascia);

    const fasciaCap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 28.6), gussetMat);
    fasciaCap.position.set(side * 4.41, 1.32, 0);
    group.add(fasciaCap);
  }

  // Sculpted tiered stadium seating with individual seat shells, aisles & diverse stylized spectators.
  const riserMat = new THREE.MeshStandardMaterial({ color: 0x132438, roughness: 0.78, metalness: 0.12 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x1d344e, roughness: 0.64, metalness: 0.16 });
  const aisleMat = new THREE.MeshStandardMaterial({ color: 0x334c69, roughness: 0.72, metalness: 0.10 });
  const seatShellMat = new THREE.MeshStandardMaterial({ color: 0x0f2d4c, roughness: 0.56, metalness: 0.14 });
  const stepLedMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.44,
    roughness: 0.25,
  });
  const railMetalMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.75 });

  const tiers = 4;
  const seatMatrices = [];
  const torsoMatrices = [];
  const legMatrices = [];
  const headMatrices = [];
  const scarfMatrices = [];
  const beanieMatrices = [];
  const torsoColors = [];
  const skinColors = [];
  const scarfColors = [];
  const beanieColors = [];
  const skinTones = [0xf1c27d, 0xe0ac69, 0xffdbac, 0xc68642, 0x8d5524];
  const knitPalette = [0xb91c1c, 0xd97706, 0x1d4ed8, 0x0f766e, 0xe2e8f0, 0x334155, 0x7c2d12, 0xfacc15];
  const dummy = new THREE.Object3D();

  for (const side of [-1, 1]) {
    for (let t = 0; t < tiers; t++) {
      const x = side * (4.85 + t * 0.90);
      const y = 0.68 + t * 0.58;
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.58, 29.8), t % 2 === 0 ? riserMat : deckMat);
      step.position.set(x, y * 0.5 + 0.18, 0);
      step.receiveShadow = true;
      group.add(step);

      // Warm subtle amber LED strip along every tier lip.
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 29.4), stepLedMat);
      strip.position.set(x - side * 0.44, y + 0.02, 0);
      group.add(strip);

      const backRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 29.6), gussetMat);
      backRail.position.set(x + side * 0.40, y + 0.28, 0);
      group.add(backRail);

      for (let z = -13.2; z <= 13.0; z += 0.88) {
        // Leave clean architectural spectator aisles at z = -7.0, 0.0, +7.0.
        if (Math.abs(z + 7.0) < 0.52 || Math.abs(z) < 0.52 || Math.abs(z - 7.0) < 0.52) continue;

        // Every seat bay gets a sculpted stadium seat shell.
        dummy.position.set(x + side * 0.08, y + 0.18, z);
        dummy.rotation.set(0, side < 0 ? Math.PI / 2 : -Math.PI / 2, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        seatMatrices.push(dummy.matrix.clone());

        const seed = Math.abs(Math.sin(z * 12.9898 + t * 78.233 + side * 43.1));
        if (seed < 0.20) continue;

        const seed2 = Math.abs(Math.sin(z * 31.7 + t * 17.3 + side * 11.9));
        const jz = (seed - 0.5) * 0.14;
        const leanFwd = -0.06 - (seed2 > 0.62 ? 0.16 : 0.04); // eager fans leaning toward the ice!
        const yawHouse = (side < 0 ? Math.PI / 2 : -Math.PI / 2) + (z > -4 ? side * -0.14 : 0);
        const hScale = 0.88 + (seed2 * 0.22);
        const baseX = x - side * 0.03;
        const baseZ = z + jz;

        // Seated bent lap/legs tucked forward on the bench.
        dummy.position.set(baseX - side * 0.17, y + 0.26, baseZ);
        dummy.rotation.set(0, yawHouse, 0);
        dummy.scale.set(0.32, 0.18, 0.26);
        dummy.updateMatrix();
        legMatrices.push(dummy.matrix.clone());

        // Sculpted rounded torso/jacket via LatheGeometry.
        dummy.position.set(baseX, y + 0.28, baseZ);
        dummy.rotation.set(leanFwd, yawHouse, 0);
        dummy.scale.set(1.0 + (seed - 0.5) * 0.16, hScale, 0.96);
        dummy.updateMatrix();
        torsoMatrices.push(dummy.matrix.clone());
        const jacketPalette = PALETTE.crowdColors;
        const coatHex = seed2 > 0.80 ? 0xb91c1c : seed2 > 0.64 ? 0xca8a04 : jacketPalette[Math.floor(seed * jacketPalette.length) % jacketPalette.length];
        torsoColors.push(new THREE.Color(coatHex));

        // Cozy neck scarf ring.
        const headBaseY = y + 0.28 + 0.48 * hScale;
        const leanShift = side * Math.sin(-leanFwd) * 0.24;
        if (seed2 > 0.30) {
          dummy.position.set(baseX - leanShift * 0.7, headBaseY - 0.02, baseZ);
          dummy.rotation.set(Math.PI / 2 + leanFwd * 0.5, yawHouse, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          scarfMatrices.push(dummy.matrix.clone());
          scarfColors.push(new THREE.Color(knitPalette[Math.floor((seed + seed2) * 11) % knitPalette.length]));
        }

        // Oval head tilted gently toward the sheet/house.
        dummy.position.set(baseX - leanShift, headBaseY + 0.12, baseZ);
        dummy.rotation.set(0, yawHouse, 0);
        dummy.scale.set(0.95, 1.08, 0.95);
        dummy.updateMatrix();
        headMatrices.push(dummy.matrix.clone());
        skinColors.push(new THREE.Color(skinTones[Math.floor(seed * 19) % skinTones.length]));

        // Knit winter beanie / toque dome on ~68% of crowd.
        if (seed > 0.32) {
          dummy.position.set(baseX - leanShift, headBaseY + 0.165, baseZ);
          dummy.rotation.set(0, yawHouse, 0);
          dummy.scale.set(1.06, 0.92, 1.06);
          dummy.updateMatrix();
          beanieMatrices.push(dummy.matrix.clone());
          beanieColors.push(new THREE.Color(knitPalette[Math.floor(seed2 * 23) % knitPalette.length]));
        }
      }
    }

    // Diagonal steel/concrete aisle staircases with subtle yellow handrails.
    for (const aisleZ of [-7.0, 0.0, 7.0]) {
      const stairX = side * 6.18;
      const stair = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.12, 0.88), aisleMat);
      stair.position.set(stairX, 1.48, aisleZ);
      stair.rotation.z = side * 0.55;
      group.add(stair);
      const handRail = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.05, 0.05), railMetalMat);
      handRail.position.set(stairX, 2.02, aisleZ);
      handRail.rotation.z = side * 0.55;
      group.add(handRail);
    }
  }

  // Build instanced sculpted stadium seats.
  const seatGeo = new THREE.BoxGeometry(0.56, 0.34, 0.12);
  const seatMesh = new THREE.InstancedMesh(seatGeo, seatShellMat, seatMatrices.length);
  seatMatrices.forEach((m, i) => seatMesh.setMatrixAt(i, m));
  seatMesh.instanceMatrix.needsUpdate = true;
  group.add(seatMesh);

  // Build instanced bent laps/legs.
  const legGeo = new THREE.BoxGeometry(1, 1, 1);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x0f1b2b, roughness: 0.85 });
  const legMesh = new THREE.InstancedMesh(legGeo, legMat, legMatrices.length);
  legMatrices.forEach((m, i) => legMesh.setMatrixAt(i, m));
  legMesh.instanceMatrix.needsUpdate = true;
  group.add(legMesh);

  // Sculpted rounded spectator torso (tapered hips -> wide rounded shoulders -> collar!).
  const specProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.16, 0.02),
    new THREE.Vector2(0.19, 0.16),
    new THREE.Vector2(0.22, 0.34),
    new THREE.Vector2(0.19, 0.44),
    new THREE.Vector2(0.09, 0.49),
    new THREE.Vector2(0.0, 0.49),
  ];
  const torsoGeo = new THREE.LatheGeometry(specProfile, 12);
  torsoGeo.scale(1.12, 1.0, 0.72);
  const torsoMat = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.04 });
  const torsoMesh = new THREE.InstancedMesh(torsoGeo, torsoMat, torsoMatrices.length);
  torsoMatrices.forEach((mat, i) => {
    torsoMesh.setMatrixAt(i, mat);
    torsoMesh.setColorAt(i, torsoColors[i]);
  });
  torsoMesh.instanceMatrix.needsUpdate = true;
  if (torsoMesh.instanceColor) torsoMesh.instanceColor.needsUpdate = true;
  group.add(torsoMesh);

  const scarfGeo = new THREE.TorusGeometry(0.115, 0.042, 6, 12);
  const scarfMat = new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.02 });
  const scarfMesh = new THREE.InstancedMesh(scarfGeo, scarfMat, scarfMatrices.length);
  scarfMatrices.forEach((m, i) => {
    scarfMesh.setMatrixAt(i, m);
    scarfMesh.setColorAt(i, scarfColors[i]);
  });
  scarfMesh.instanceMatrix.needsUpdate = true;
  if (scarfMesh.instanceColor) scarfMesh.instanceColor.needsUpdate = true;
  group.add(scarfMesh);

  const headGeo = new THREE.SphereGeometry(0.125, 10, 8);
  const headMat = new THREE.MeshStandardMaterial({ roughness: 0.70, metalness: 0.02 });
  const headMesh = new THREE.InstancedMesh(headGeo, headMat, headMatrices.length);
  headMatrices.forEach((mat, i) => {
    headMesh.setMatrixAt(i, mat);
    headMesh.setColorAt(i, skinColors[i]);
  });
  headMesh.instanceMatrix.needsUpdate = true;
  if (headMesh.instanceColor) headMesh.instanceColor.needsUpdate = true;
  group.add(headMesh);

  const beanieGeo = new THREE.SphereGeometry(0.128, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const beanieMat = new THREE.MeshStandardMaterial({ roughness: 0.90, metalness: 0.02 });
  const beanieMesh = new THREE.InstancedMesh(beanieGeo, beanieMat, beanieMatrices.length);
  beanieMatrices.forEach((m, i) => {
    beanieMesh.setMatrixAt(i, m);
    beanieMesh.setColorAt(i, beanieColors[i]);
  });
  beanieMesh.instanceMatrix.needsUpdate = true;
  if (beanieMesh.instanceColor) beanieMesh.instanceColor.needsUpdate = true;
  group.add(beanieMesh);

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
