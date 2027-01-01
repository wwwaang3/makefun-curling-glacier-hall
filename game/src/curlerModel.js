import * as THREE from '../vendor/three.module.min.js';
import { MATCH, STONE } from './config.js';

const UP = new THREE.Vector3(0, 1, 0);
const _tmpA = new THREE.Vector3();
const _tmpB = new THREE.Vector3();
const _tmpDir = new THREE.Vector3();
const _tmpPole = new THREE.Vector3();
const _tmpMid = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();

function solveTwoBoneIK(root, target, l1, l2, poleDir, outJoint, outEnd) {
  _tmpDir.subVectors(target, root);
  const rawDist = _tmpDir.length();
  const d = Math.max(Math.abs(l1 - l2) + 0.02, Math.min(l1 + l2 - 0.015, rawDist || 0.001));
  _tmpDir.multiplyScalar(1 / (rawDist || 1));
  if (outEnd) outEnd.copy(root).addScaledVector(_tmpDir, d);
  _tmpPole.copy(poleDir).addScaledVector(_tmpDir, -poleDir.dot(_tmpDir));
  if (_tmpPole.lengthSq() < 1e-6) _tmpPole.set(0, 0, -1);
  _tmpPole.normalize();
  const cosA = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  return outJoint.copy(root).addScaledVector(_tmpDir, cosA * l1).addScaledVector(_tmpPole, sinA * l1);
}

function orientSegment(mesh, a, b, rTop, rBot) {
  _tmpMid.addVectors(a, b).multiplyScalar(0.5);
  _tmpDir.subVectors(b, a);
  const len = _tmpDir.length();
  mesh.position.copy(_tmpMid);
  if (len > 1e-4) {
    _tmpDir.multiplyScalar(1 / len);
    _tmpQuat.setFromUnitVectors(UP, _tmpDir);
    mesh.quaternion.copy(_tmpQuat);
  }
  mesh.scale.set(rBot, len, rTop);
}

function makeCapsuleLimb(mat, segs = 10) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, segs), mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function makeJoint(r, mat) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
  m.castShadow = true;
  return m;
}

function createBroomRig(headHex, gripHex) {
  const root = new THREE.Group();
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.056, 0.125),
    new THREE.MeshStandardMaterial({ color: headHex, emissive: headHex, emissiveIntensity: 0.24, roughness: 0.30, metalness: 0.22 })
  );
  head.castShadow = true; root.add(head);
  const foam = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.024, 0.14), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 }));
  foam.position.y = -0.026; root.add(foam);
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.036, 0.095, 10), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.85 }));
  ferrule.castShadow = true; root.add(ferrule);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.023, 1.24, 10), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.24, metalness: 0.82 }));
  shaft.castShadow = true; root.add(shaft);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.26, 10), new THREE.MeshStandardMaterial({ color: gripHex, roughness: 0.42 }));
  root.add(grip);
  return { root, head, foam, ferrule, shaft, grip };
}

function alignBroomShaft(broom, headPos, topTarget, headYaw = 0) {
  broom.head.position.copy(headPos); broom.head.rotation.set(0, headYaw, 0);
  broom.foam.position.set(headPos.x, headPos.y - 0.024, headPos.z); broom.foam.rotation.set(0, headYaw, 0);
  _tmpDir.subVectors(topTarget, headPos).normalize();
  _tmpQuat.setFromUnitVectors(UP, _tmpDir);
  broom.ferrule.position.copy(headPos).addScaledVector(_tmpDir, 0.055); broom.ferrule.quaternion.copy(_tmpQuat);
  broom.shaft.position.copy(headPos).addScaledVector(_tmpDir, 0.65); broom.shaft.quaternion.copy(_tmpQuat);
  broom.grip.position.copy(headPos).addScaledVector(_tmpDir, 1.12); broom.grip.quaternion.copy(_tmpQuat);
}

const SHARED_MATS = {
  pants: new THREE.MeshStandardMaterial({ color: 0x142130, roughness: 0.80, metalness: 0.05 }),
  boot: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.48, metalness: 0.12 }),
  slider: new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.18, metalness: 0.55 }),
  glove: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62, metalness: 0.08 }),
  trimWhite: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.48, metalness: 0.06 }),
};

export function createCurlerRig({ team = 'crimson', skinHex = 0xf1c27d, hatHex = null, broomHeadHex = null, hairHex = 0x3b2618, numberTag = '' } = {}) {
  const teamCfg = MATCH.teams[team];
  const jacketHex = team === 'crimson' ? 0xc8282f : 0xd49b0a;
  const accentHex = team === 'crimson' ? 0xfca5a5 : 0xfef08a;
  const toqueHex = hatHex ?? (team === 'crimson' ? 0x991b1b : 0x1e293b);
  const headHex = broomHeadHex ?? (team === 'crimson' ? 0x38bdf8 : 0xf8fafc);

  const jacketMat = new THREE.MeshStandardMaterial({ color: jacketHex, roughness: 0.58, metalness: 0.06 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.68, metalness: 0.02 });
  const toqueMat = new THREE.MeshStandardMaterial({ color: toqueHex, roughness: 0.86, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.82 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.45 });

  const root = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 20),
    new THREE.MeshBasicMaterial({ color: 0x0a1c30, transparent: true, opacity: 0.28, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.008;
  root.add(shadow);

  const torso = new THREE.Group();
  root.add(torso);
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.138, 0.15, 14), SHARED_MATS.pants);
  pelvis.scale.set(1.12, 1, 0.78); pelvis.position.y = 0.02; pelvis.castShadow = true;
  torso.add(pelvis);

  const chest = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0, 0), new THREE.Vector2(0.155, 0.02), new THREE.Vector2(0.175, 0.14),
    new THREE.Vector2(0.168, 0.30), new THREE.Vector2(0.195, 0.45), new THREE.Vector2(0.165, 0.54),
    new THREE.Vector2(0.075, 0.58), new THREE.Vector2(0, 0.58),
  ], 16), jacketMat);
  chest.scale.set(1.06, 1, 0.74); chest.position.y = 0.02; chest.castShadow = true; chest.receiveShadow = true;
  torso.add(chest);

  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.193, 0.184, 0.068, 16, 1, true), SHARED_MATS.trimWhite);
  stripe.scale.set(1.07, 1, 0.75); stripe.position.set(0, 0.405, 0); torso.add(stripe);
  const subStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.183, 0.176, 0.028, 16, 1, true), accentMat);
  subStripe.scale.set(1.072, 1, 0.752); subStripe.position.set(0, 0.352, 0); torso.add(subStripe);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.098, 0.075, 14), toqueMat);
  collar.position.set(0, 0.59, 0); torso.add(collar);
  if (numberTag) {
    const patch = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.015, 12), SHARED_MATS.trimWhite);
    patch.rotation.x = Math.PI / 2; patch.position.set(0, 0.40, 0.142); torso.add(patch);
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.67, -0.02); torso.add(headGroup);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.112, 16, 12), skinMat);
  head.scale.set(0.96, 1.08, 0.98); head.castShadow = true; headGroup.add(head);
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10, 0, Math.PI * 2, 0.5, 1.45), hairMat);
  hairBack.position.set(0, 0, 0.014); headGroup.add(hairBack);
  const toque = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), toqueMat);
  toque.position.set(0, 0.022, 0.004); toque.castShadow = true; headGroup.add(toque);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.024, 8, 18), SHARED_MATS.trimWhite);
  cuff.rotation.x = Math.PI / 2 - 0.15; cuff.position.set(0, 0.045, 0.005); headGroup.add(cuff);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), accentMat);
  pom.position.set(0, 0.145, 0.016); headGroup.add(pom);

  const buildLimb = (mat, jointMat, rU, rM, rL) => {
    const upper = makeCapsuleLimb(mat), lower = makeCapsuleLimb(mat);
    const j1 = makeJoint(rU, mat), j2 = makeJoint(rM, mat), end = makeJoint(rL, jointMat);
    root.add(upper, lower, j1, j2, end);
    return { upper, lower, j1, j2, end };
  };
  const leftArm = buildLimb(jacketMat, SHARED_MATS.glove, 0.056, 0.046, 0.046);
  const rightArm = buildLimb(jacketMat, SHARED_MATS.glove, 0.056, 0.046, 0.046);
  const leftLeg = buildLimb(SHARED_MATS.pants, SHARED_MATS.boot, 0.072, 0.064, 0.054);
  const rightLeg = buildLimb(SHARED_MATS.pants, SHARED_MATS.boot, 0.072, 0.064, 0.054);

  const makeBoot = (hasSlider) => {
    const bg = new THREE.Group();
    const u = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.088, 0.255), SHARED_MATS.boot);
    u.position.set(0, 0.044, -0.045); u.castShadow = true; bg.add(u);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.018, 0.262), hasSlider ? SHARED_MATS.slider : SHARED_MATS.trimWhite);
    sole.position.set(0, 0.009, -0.045); bg.add(sole);
    root.add(bg); return bg;
  };
  const leftBoot = makeBoot(true), rightBoot = makeBoot(false);
  const broom = createBroomRig(headHex, teamCfg.handleHex);
  root.add(broom.root);

  const jointBuf = new THREE.Vector3(), lSh = new THREE.Vector3(), rSh = new THREE.Vector3();
  const lHip = new THREE.Vector3(), rHip = new THREE.Vector3(), _hipPos = new THREE.Vector3();
  const _sDir = new THREE.Vector3(), _gripA = new THREE.Vector3(), _gripB = new THREE.Vector3();
  const _targetA = new THREE.Vector3(), _targetB = new THREE.Vector3(), _poleA = new THREE.Vector3(), _poleB = new THREE.Vector3();

  function applyBody(hipPos, pitchX, yawY, rollZ, headPitch, headYaw) {
    torso.position.copy(hipPos); torso.rotation.order = 'YXZ'; torso.rotation.set(pitchX, yawY, rollZ);
    torso.updateMatrixWorld(true);
    headGroup.rotation.order = 'YXZ'; headGroup.rotation.set(headPitch, headYaw, 0);
    lSh.set(-0.185, 0.49, 0).applyEuler(torso.rotation).add(hipPos);
    rSh.set(0.185, 0.49, 0).applyEuler(torso.rotation).add(hipPos);
    lHip.set(-0.10, -0.02, 0).applyEuler(torso.rotation).add(hipPos);
    rHip.set(0.10, -0.02, 0).applyEuler(torso.rotation).add(hipPos);
  }
  const _endPos = new THREE.Vector3();
  function applyArmIK(limb, sh, tgt, pole) {
    const el = solveTwoBoneIK(sh, tgt, 0.31, 0.29, pole, jointBuf, _endPos);
    limb.j1.position.copy(sh); limb.j2.position.copy(el); limb.end.position.copy(_endPos);
    orientSegment(limb.upper, sh, el, 0.050, 0.062); orientSegment(limb.lower, el, _endPos, 0.042, 0.050);
  }
  function applyLegIK(limb, boot, hip, ankle, pole, yaw = 0, pitch = 0) {
    const kn = solveTwoBoneIK(hip, ankle, 0.40, 0.39, pole, jointBuf, _endPos);
    limb.j1.position.copy(hip); limb.j2.position.copy(kn); limb.end.position.copy(_endPos);
    orientSegment(limb.upper, hip, kn, 0.062, 0.078); orientSegment(limb.lower, kn, _endPos, 0.048, 0.062);
    boot.position.set(_endPos.x, Math.max(0, _endPos.y - 0.045), _endPos.z);
    boot.rotation.order = 'YXZ'; boot.rotation.set(pitch, yaw, 0);
  }

  function setSweeperPose(side, scrubOffset, stridePhase = 0, effort = 1) {
    broom.root.visible = true;
    const eff = Math.max(0.35, Math.min(1.3, effort));
    const facingYaw = side < 0 ? -Math.PI * 0.46 : Math.PI * 0.46;
    const hipX = side * (0.68 - (eff - 1) * 0.14);
    const hipY = 0.67 - (eff - 0.85) * 0.11 + Math.abs(Math.sin(stridePhase)) * 0.022;
    const lean = -0.52 - eff * 0.15;
    applyBody(_hipPos.set(hipX, hipY, 0.06), lean, facingYaw, side * 0.06, 0.48, side * 0.10);

    // Broom rises visibly outside trailing hip so both sweepers' shafts read cleanly from rear & side cams!
    const headX = side * 0.10 + scrubOffset * (0.18 * eff);
    const headZ = -0.06 + (side < 0 ? 0.07 : -0.08);
    _tmpA.set(headX, 0.042, headZ);
    _tmpB.set(side * 0.82 + scrubOffset * 0.06, 0.94, 0.56);
    alignBroomShaft(broom, _tmpA, _tmpB, 0.08 * side);
    _sDir.subVectors(_tmpB, _tmpA).normalize();
    _gripA.copy(_tmpA).addScaledVector(_sDir, 0.48);
    _gripB.copy(_tmpA).addScaledVector(_sDir, 0.86);

    if (side < 0) {
      applyArmIK(leftArm, lSh, _gripA, _poleA.set(-0.65, -0.35, -0.55));
      applyArmIK(rightArm, rSh, _gripB, _poleB.set(-0.75, -0.15, 0.65));
      applyLegIK(leftLeg, leftBoot, lHip, _targetA.set(-0.78, 0.045, -0.22), _poleA.set(0.75, 0.3, -0.4), -1.1, 0);
      applyLegIK(rightLeg, rightBoot, rHip, _targetB.set(-0.56, 0.045, 0.34), _poleB.set(0.75, 0.3, -0.4), -0.38, 0);
    } else {
      applyArmIK(rightArm, rSh, _gripA, _poleA.set(0.65, -0.35, -0.55));
      applyArmIK(leftArm, lSh, _gripB, _poleB.set(0.75, -0.15, 0.65));
      applyLegIK(rightLeg, rightBoot, rHip, _targetA.set(0.78, 0.045, -0.22), _poleA.set(-0.75, 0.3, -0.4), 1.1, 0);
      applyLegIK(leftLeg, leftBoot, lHip, _targetB.set(0.56, 0.045, 0.34), _poleB.set(-0.75, 0.3, -0.4), 0.38, 0);
    }
    shadow.position.set(hipX * 0.85, 0.008, 0.04); shadow.scale.set(1.15, 0.92, 1);
  }

  function setDeliveryPose(aimAngle = 0, reach = 0) {
    broom.root.visible = true;
    const bodyYaw = -aimAngle * 0.65;
    applyBody(_hipPos.set(-0.12, 0.46, 0.66 - reach * 0.12), -0.82, bodyYaw, 0.05, 0.68, aimAngle * 0.4);
    applyLegIK(leftLeg, leftBoot, lHip, _targetA.set(-0.24, 0.045, 0.42), _poleA.set(-0.15, 0.35, -0.95), bodyYaw, 0);
    applyLegIK(rightLeg, rightBoot, rHip, _targetB.set(0.06, 0.055, 1.32), _poleB.set(0.08, -0.85, -0.35), bodyYaw, -0.34);
    applyArmIK(rightArm, rSh, _gripA.set(0.0, STONE.bodyHeight + 0.095, 0.08 - reach * 0.06), _poleA.set(0.78, 0.16, 0.45));
    _tmpA.set(-0.44, 0.042, 0.24); _tmpB.set(-0.52, 0.72, 1.06);
    alignBroomShaft(broom, _tmpA, _tmpB, 0.05);
    _sDir.subVectors(_tmpB, _tmpA).normalize();
    _gripB.copy(_tmpA).addScaledVector(_sDir, 0.54);
    applyArmIK(leftArm, lSh, _gripB, _poleB.set(-0.82, 0.38, 0.3));
    shadow.position.set(-0.16, 0.008, 0.74); shadow.scale.set(1.05, 1.55, 1);
  }

  function setSkipPose(waveTime = 0) {
    broom.root.visible = true;
    applyBody(_hipPos.set(0, 0.82, 0), -0.05, Math.PI, 0, 0.05, 0);
    applyLegIK(leftLeg, leftBoot, lHip, _targetA.set(0.16, 0.045, 0.02), _poleA.set(0, 0.15, 0.98), Math.PI - 0.1, 0);
    applyLegIK(rightLeg, rightBoot, rHip, _targetB.set(-0.16, 0.045, -0.02), _poleB.set(0, 0.15, 0.98), Math.PI + 0.1, 0);
    _tmpA.set(0.32, 0.042, 0.24); _tmpB.set(0.36, 1.38, 0.16);
    alignBroomShaft(broom, _tmpA, _tmpB, 0);
    _sDir.subVectors(_tmpB, _tmpA).normalize();
    _gripA.copy(_tmpA).addScaledVector(_sDir, 1.05);
    applyArmIK(leftArm, lSh, _gripA, _poleA.set(0.6, 0.2, 0.6));
    applyArmIK(rightArm, rSh, _gripB.set(-0.34, 1.34 + Math.sin(waveTime * 2.4) * 0.04, 0.28), _poleB.set(-0.85, -0.2, 0.3));
    shadow.position.set(0, 0.008, 0); shadow.scale.set(0.85, 0.78, 1);
  }

  return { root, broom, setSweeperPose, setDeliveryPose, setSkipPose };
}
