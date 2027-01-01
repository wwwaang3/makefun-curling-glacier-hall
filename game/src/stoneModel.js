import * as THREE from '../vendor/three.module.min.js';
import { MATCH, STONE } from './config.js';
import { createGraniteTextures } from './textures.js';

let sharedAssets = null;

function getSharedStoneAssets() {
  if (sharedAssets) return sharedAssets;
  const granite = createGraniteTextures();
  const r = STONE.radius;
  const h = STONE.bodyHeight;
  const profile = [
    new THREE.Vector2(0, 0), new THREE.Vector2(r * 0.56, 0), new THREE.Vector2(r * 0.72, 0.016),
    new THREE.Vector2(r * 0.90, 0.044), new THREE.Vector2(r * 0.99, 0.072), new THREE.Vector2(r, h * 0.46),
    new THREE.Vector2(r * 0.99, h * 0.62), new THREE.Vector2(r * 0.90, h * 0.80), new THREE.Vector2(r * 0.70, h * 0.95),
    new THREE.Vector2(r * 0.44, h), new THREE.Vector2(0, h),
  ];
  const bodyGeo = new THREE.LatheGeometry(profile, 36);
  const bodyMat = new THREE.MeshStandardMaterial({ map: granite.map, bumpMap: granite.bumpMap, bumpScale: 0.009, roughness: 0.42, metalness: 0.14 });
  const collarGeo = new THREE.CylinderGeometry(r * 0.49, r * 0.54, 0.022, 32);
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.22, metalness: 0.85 });
  const capGeo = new THREE.CylinderGeometry(r * 0.45, r * 0.47, 0.032, 32);
  const boltGeo = new THREE.CylinderGeometry(r * 0.13, r * 0.15, 0.018, 20);
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, h + 0.016, r * 0.22), new THREE.Vector3(0, h + 0.095, r * 0.16),
    new THREE.Vector3(0, h + 0.102, -r * 0.08), new THREE.Vector3(0, h + 0.090, -r * 0.42),
  ]);
  const handleGeo = new THREE.TubeGeometry(handleCurve, 22, 0.027, 12, false);
  const knobGeo = new THREE.SphereGeometry(0.032, 14, 10);

  const sc = document.createElement('canvas');
  sc.width = 128; sc.height = 128;
  const sCtx = sc.getContext('2d');
  const g = sCtx.createRadialGradient(64, 64, 14, 64, 64, 62);
  g.addColorStop(0, 'rgba(8,24,42,0.56)'); g.addColorStop(0.55, 'rgba(12,34,56,0.28)'); g.addColorStop(1, 'rgba(12,34,56,0)');
  sCtx.fillStyle = g; sCtx.fillRect(0, 0, 128, 128);
  const shadowGeo = new THREE.PlaneGeometry(r * 2.6, r * 2.6);
  const shadowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false });
  const haloGeo = new THREE.RingGeometry(r * 1.12, r * 1.38, 40);
  const fgzGeo = new THREE.RingGeometry(r * 1.30, r * 1.56, 6);
  const pointerGeo = new THREE.BoxGeometry(0.024, 0.012, r * 0.34);
  const pointerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe2e8f0, emissiveIntensity: 0.28, roughness: 0.3 });
  sharedAssets = { bodyGeo, bodyMat, collarGeo, collarMat, capGeo, boltGeo, handleGeo, knobGeo, shadowGeo, shadowMat, haloGeo, fgzGeo, pointerGeo, pointerMat };
  return sharedAssets;
}

export function createStoneMesh(team) {
  const a = getSharedStoneAssets();
  const cfg = MATCH.teams[team];
  const root = new THREE.Group();
  const spinGroup = new THREE.Group();
  root.add(spinGroup);

  const body = new THREE.Mesh(a.bodyGeo, a.bodyMat);
  body.castShadow = true; body.receiveShadow = true;
  spinGroup.add(body);
  const collar = new THREE.Mesh(a.collarGeo, a.collarMat);
  collar.position.y = STONE.bodyHeight - 0.004;
  spinGroup.add(collar);

  const handleMat = new THREE.MeshStandardMaterial({ color: cfg.handleHex, roughness: 0.24, metalness: 0.18, emissive: cfg.handleHex, emissiveIntensity: 0.16 });
  const cap = new THREE.Mesh(a.capGeo, handleMat);
  cap.position.y = STONE.bodyHeight + 0.012; cap.castShadow = true;
  spinGroup.add(cap);
  const bolt = new THREE.Mesh(a.boltGeo, a.collarMat);
  bolt.position.y = STONE.bodyHeight + 0.028;
  spinGroup.add(bolt);
  const handle = new THREE.Mesh(a.handleGeo, handleMat);
  handle.castShadow = true;
  spinGroup.add(handle);
  const knob = new THREE.Mesh(a.knobGeo, handleMat);
  knob.position.set(0, STONE.bodyHeight + 0.090, -STONE.radius * 0.42);
  spinGroup.add(knob);
  const pointer = new THREE.Mesh(a.pointerGeo, a.pointerMat);
  pointer.position.set(0, STONE.bodyHeight + 0.026, -STONE.radius * 0.18);
  spinGroup.add(pointer);

  const stripe = new THREE.Mesh(
    new THREE.TorusGeometry(STONE.radius * 0.992, 0.016, 10, 36),
    new THREE.MeshStandardMaterial({ color: cfg.handleHex, emissive: cfg.handleHex, emissiveIntensity: 0.22, roughness: 0.35 })
  );
  stripe.rotation.x = Math.PI / 2; stripe.position.y = STONE.bodyHeight * 0.56;
  spinGroup.add(stripe);

  const shadow = new THREE.Mesh(a.shadowGeo, a.shadowMat);
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.005;
  root.add(shadow);

  const haloMat = new THREE.MeshBasicMaterial({ color: cfg.ringHex, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false });
  const halo = new THREE.Mesh(a.haloGeo, haloMat);
  halo.rotation.x = -Math.PI / 2; halo.position.y = 0.012;
  root.add(halo);

  // Subtle glowing hexagonal shield ring shown on protected guards during 5-rock FGZ.
  const fgzMat = new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false });
  const fgzRing = new THREE.Mesh(a.fgzGeo, fgzMat);
  fgzRing.rotation.x = -Math.PI / 2; fgzRing.position.y = 0.016;
  root.add(fgzRing);

  return { root, spinGroup, halo, haloMat, fgzRing, fgzMat };
}
