import * as THREE from '../vendor/three.module.min.js';
import { CAMERAS, SHEET } from './config.js';

export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.mode = 'delivery';
    this.targetPos = new THREE.Vector3(...CAMERAS.delivery.position);
    this.targetLook = new THREE.Vector3(...CAMERAS.delivery.target);
    this.currentLook = new THREE.Vector3(...CAMERAS.delivery.target);
    this.targetFov = CAMERAS.delivery.fov;
    this.shake = 0;
    this.camera.position.copy(this.targetPos);
    this.camera.lookAt(this.currentLook);
  }

  setMode(mode, snap = false) {
    const preset = CAMERAS[mode] ?? CAMERAS.delivery;
    this.mode = preset.id;
    this.targetPos.set(...preset.position);
    this.targetLook.set(...preset.target);
    this.targetFov = preset.fov;
    if (snap) {
      this.camera.position.copy(this.targetPos);
      this.currentLook.copy(this.targetLook);
      this.camera.fov = this.targetFov;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(this.currentLook);
    }
  }

  setExactPose(pos, look, fov = 42, mode = null) {
    if (mode) this.mode = mode;
    this.targetPos.set(pos[0], pos[1], pos[2]);
    this.targetLook.set(look[0], look[1], look[2]);
    this.targetFov = fov;
    this.camera.position.copy(this.targetPos);
    this.currentLook.copy(this.targetLook);
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(this.currentLook);
  }

  addShake(intensity) {
    this.shake = Math.min(0.28, this.shake + intensity);
  }

  update(dt, trackedStone, lockedPose = false) {
    if (lockedPose) return;

    if (this.mode === 'sweep' && trackedStone && trackedStone.active) {
      const followZ = Math.max(-6.2, Math.min(9.5, trackedStone.z + 5.8));
      this.targetPos.set(trackedStone.x * 0.5 + 2.35, 2.75, followZ);
      this.targetLook.set(trackedStone.x * 0.55, 0.12, Math.max(SHEET.teeZ - 0.8, trackedStone.z - 4.4));
    }

    const lerpRate = Math.min(1, dt * 4.8);
    this.camera.position.lerp(this.targetPos, lerpRate);
    this.currentLook.lerp(this.targetLook, lerpRate);

    if (Math.abs(this.camera.fov - this.targetFov) > 0.05) {
      this.camera.fov += (this.targetFov - this.camera.fov) * lerpRate;
      this.camera.updateProjectionMatrix();
    }

    let ox = 0;
    let oy = 0;
    if (this.shake > 0.002) {
      ox = (Math.random() - 0.5) * this.shake;
      oy = (Math.random() - 0.5) * this.shake;
      this.shake *= Math.pow(0.08, dt);
    } else {
      this.shake = 0;
    }

    this.camera.position.x += ox;
    this.camera.position.y += oy;
    this.camera.lookAt(this.currentLook);
    this.camera.position.x -= ox;
    this.camera.position.y -= oy;
  }
}
