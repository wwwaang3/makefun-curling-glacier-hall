import * as THREE from '../vendor/three.module.min.js';
import { PALETTE, SHEET } from './config.js';
import { createIceSheetTextures } from './textures.js';

export function buildIceSheet(scene) {
  const group = new THREE.Group();
  const textures = createIceSheetTextures();
  const sheetLength = SHEET.nearBoardZ - SHEET.farBoardZ;

  const iceMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(SHEET.width, sheetLength, 1, 1),
    new THREE.MeshPhysicalMaterial({
      map: textures.albedo, bumpMap: textures.bump, bumpScale: 0.009,
      roughnessMap: textures.roughness, roughness: 0.21, metalness: 0.05,
      clearcoat: 0.45, clearcoatRoughness: 0.16,
    })
  );
  iceMesh.rotation.x = -Math.PI / 2; iceMesh.receiveShadow = true;
  group.add(iceMesh);

  const reflMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.055, depthWrite: false });
  for (const side of [-1, 1]) {
    const refl = new THREE.Mesh(new THREE.PlaneGeometry(0.42, sheetLength - 2), reflMat);
    refl.rotation.x = -Math.PI / 2; refl.position.set(side * 1.92, 0.004, 0); group.add(refl);
  }

  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 42),
    new THREE.MeshStandardMaterial({ color: PALETTE.apronHex, roughness: 0.72, metalness: 0.12 })
  );
  apron.rotation.x = -Math.PI / 2; apron.position.y = -0.055; apron.receiveShadow = true;
  group.add(apron);

  const walkwayMat = new THREE.MeshStandardMaterial({ color: 0x20476c, roughness: 0.48, metalness: 0.15 });
  const boardMat = new THREE.MeshStandardMaterial({ color: 0x0f2740, roughness: 0.42, metalness: 0.3 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.72 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: PALETTE.glassTint, roughness: 0.1, metalness: 0.05, transparent: true, opacity: 0.22 });
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.75, roughness: 0.2 });
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.9, roughness: 0.25 });

  for (const side of [-1, 1]) {
    const lane = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, sheetLength + 0.8), walkwayMat);
    lane.position.set(side * (SHEET.halfWidth + 0.92), -0.03, 0); lane.receiveShadow = true; group.add(lane);

    const xPos = side * (SHEET.halfWidth + 0.12);
    const kick = new THREE.Mesh(new THREE.BoxGeometry(0.24, SHEET.boardHeight, sheetLength + 0.48), boardMat);
    kick.position.set(xPos, SHEET.boardHeight * 0.5 - 0.02, 0); kick.castShadow = true; kick.receiveShadow = true; group.add(kick);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, sheetLength + 0.52), trimMat);
    rail.position.set(xPos, SHEET.boardHeight, 0); group.add(rail);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, sheetLength), ledMat);
    led.position.set(side * (SHEET.halfWidth + 0.01), SHEET.boardHeight * 0.85, 0); group.add(led);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.65, sheetLength), glassMat);
    glass.position.set(xPos, SHEET.boardHeight + 0.34, 0); group.add(glass);

    for (let z = SHEET.farBoardZ; z <= SHEET.nearBoardZ; z += 4.9) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), trimMat);
      post.position.set(xPos, SHEET.boardHeight + 0.36, z); group.add(post);
    }
    for (const hogZ of [SHEET.farHogZ, SHEET.nearHogZ]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.14), beaconMat);
      b.position.set(xPos, SHEET.boardHeight + 0.14, hogZ); group.add(b);
    }
  }

  for (const endZ of [SHEET.farBoardZ - 0.12, SHEET.nearBoardZ + 0.12]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(SHEET.width + 0.48, SHEET.boardHeight + 0.08, 0.28), boardMat);
    wall.position.set(0, SHEET.boardHeight * 0.5, endZ); wall.receiveShadow = true; group.add(wall);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(SHEET.width + 0.52, 0.06, 0.32), trimMat);
    rail.position.set(0, SHEET.boardHeight + 0.05, endZ); group.add(rail);
  }

  const hackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.1 });
  for (const side of [-0.14, 0.14]) {
    const hack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.22), hackMat);
    hack.position.set(side, 0.032, SHEET.hackZ); hack.rotation.x = 0.22; hack.castShadow = true; group.add(hack);
  }
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.01, 20), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.6 }));
  pin.position.set(0, 0.005, SHEET.teeZ); group.add(pin);

  scene.add(group);
  return { group, iceMesh, textures };
}
