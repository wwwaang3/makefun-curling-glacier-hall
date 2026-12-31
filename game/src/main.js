import * as THREE from '../vendor/three.module.min.js';
import { MATCH, PHYSICS, SHEET, WEIGHT_PRESETS, weightToSpeed } from './config.js';
import {
  createStoneState,
  enforcePostShotRules,
  isInFreeGuardZone,
  predictTrajectory,
  stepCurlingPhysics,
  stoneSpeed,
} from './physics.js';
import { MatchState, computeHouseScores } from './matchState.js';
import { planAiShot } from './aiPlanner.js';
import { buildIceSheet } from './iceSheet.js';
import { buildArenaScene } from './arenaScene.js';
import { createCurlerRig } from './curlerModel.js';
import { createStoneMesh } from './stoneModel.js';
import { BroomFXSystem } from './broomFX.js';
import { CameraRig } from './cameraRig.js';
import { CurlingAudio } from './audio.js';
import { InputController } from './input.js';
import { BroadcastHUD } from './hud.js';
import { applyShotPreset } from './shotPresets.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1e36);
scene.fog = new THREE.Fog(0x162f4e, 24, 58);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.2, 90);
const cameraRig = new CameraRig(camera);

buildIceSheet(scene);
const arena = buildArenaScene(scene);
const broomFX = new BroomFXSystem(scene);
const audio = new CurlingAudio();
const match = new MatchState();

// Team-matched delivering curlers (crouched sliding out of hack) & standing skips behind back line.
const deliveryCurlers = {
  crimson: createCurlerRig({ team: 'crimson', skinHex: 0xffdbac, hatHex: 0x991b1b, broomHeadHex: 0x38bdf8, hairHex: 0x2c1b12 }),
  gold: createCurlerRig({ team: 'gold', skinHex: 0xe0ac69, hatHex: 0x1e293b, broomHeadHex: 0xf8fafc, hairHex: 0x3b2618 }),
};
const skipCurlers = {
  crimson: createCurlerRig({ team: 'crimson', skinHex: 0xc68642, hatHex: 0x0f172a, broomHeadHex: 0xfacc15, hairHex: 0x1c1917 }),
  gold: createCurlerRig({ team: 'gold', skinHex: 0xf1c27d, hatHex: 0x1e3a8a, broomHeadHex: 0x38bdf8, hairHex: 0x451a03 }),
};
for (const c of [...Object.values(deliveryCurlers), ...Object.values(skipCurlers)]) {
  c.root.visible = false;
  scene.add(c.root);
}

function updateActiveCurlers(trackedStone) {
  const activeTeam = trackedStone?.team ?? match.currentTeam;
  const otherTeam = activeTeam === 'crimson' ? 'gold' : 'crimson';

  // Delivering curler crouched at the hack during aim/AI prep and gliding briefly through release.
  deliveryCurlers[otherTeam].root.visible = false;
  const deliver = deliveryCurlers[activeTeam];
  const showDelivery =
    match.phase === 'aim' ||
    match.phase === 'ai_thinking' ||
    (match.phase === 'sliding' && !staticSweepVisual && trackedStone && trackedStone.z > SHEET.nearHogZ - 0.6);
  deliver.root.visible = Boolean(showDelivery);
  if (showDelivery) {
    const slideZ = match.phase === 'sliding' && trackedStone ? Math.max(SHEET.nearHogZ - 0.6, trackedStone.z) : SHEET.releaseZ;
    const reach = match.phase === 'sliding' ? Math.min(1, Math.max(0, (SHEET.releaseZ - slideZ) / 1.8)) : 0;
    deliver.root.position.set(0, 0, slideZ);
    deliver.setDeliveryPose(aimAngle, reach);
  }

  // Standing skip stationed safely behind the back line calling the line with a grounded broom.
  skipCurlers[otherTeam].root.visible = false;
  const skip = skipCurlers[activeTeam];
  const showSkip = match.phase !== 'end_over' && match.phase !== 'match_over';
  skip.root.visible = showSkip;
  if (showSkip) {
    let targetX = 0.28;
    if (match.phase === 'aim' && lastPreview) {
      targetX = Math.max(-1.45, Math.min(1.45, lastPreview.endX * 0.65 - 0.28));
    } else if (match.phase === 'sliding' && trackedStone) {
      targetX = Math.max(-1.35, Math.min(1.35, trackedStone.x * 0.5 + 0.35));
    }
    skip.root.position.set(targetX, 0, -13.18);
    skip.setSkipPose(simTime);
  }
}

let stones = [];
const stoneMeshes = new Map();
let nextStoneSeq = 1;

let aimAngle = PHYSICS.defaultAimAngle;
let weight = PHYSICS.defaultWeight;
let turn = 1;
let activeShotStoneId = null;
let aiPlan = null;
let aiTimer = 0;
let sweepButtonHeld = false;
let lockedCamera = false;
let staticSweepVisual = false;
let preShotFgzSnapshot = new Map();
let shotAccumulator = 0;
let lastFrameTime = performance.now();
let simTime = 0;
let previewDirty = true;
let lastPreview = null;

function ensureStoneMesh(stone) {
  let entry = stoneMeshes.get(stone.id);
  if (!entry) {
    entry = createStoneMesh(stone.team);
    stoneMeshes.set(stone.id, entry);
    scene.add(entry.root);
  }
  return entry;
}

function syncStoneMeshes() {
  const liveIds = new Set();
  const house = computeHouseScores(stones);
  const scoringSet = new Set(house.scoringStoneIds);

  for (const s of stones) {
    if (!s.active) continue;
    liveIds.add(s.id);
    const mesh = ensureStoneMesh(s);
    mesh.root.visible = true;
    mesh.root.position.set(s.x, 0, s.z);
    mesh.spinGroup.rotation.y = -s.angle;

    const showHalo = scoringSet.has(s.id);
    const pulse = showHalo ? 0.52 + 0.24 * Math.sin(simTime * 5) : 0;
    mesh.haloMat.opacity = pulse;
  }

  for (const [id, mesh] of stoneMeshes.entries()) {
    if (!liveIds.has(id)) {
      mesh.root.visible = false;
    }
  }
}

function clearStones() {
  stones = [];
  for (const mesh of stoneMeshes.values()) {
    scene.remove(mesh.root);
  }
  stoneMeshes.clear();
}

function setStones(nextStones) {
  clearStones();
  stones = nextStones;
  syncStoneMeshes();
  previewDirty = true;
}

function createPreviewStoneIfNeeded() {
  const existing = stones.find((s) => s.id === '__hack__');
  if (match.phase === 'aim' && match.currentTeam === 'crimson') {
    if (!existing || existing.team !== 'crimson') {
      stones = stones.filter((s) => s.id !== '__hack__');
      const hack = createStoneState('__hack__', 'crimson', 0, SHEET.releaseZ, 0, 0, turn);
      hack.isDelivered = false;
      hack.crossedFarHog = false;
      stones.push(hack);
    } else {
      existing.x = 0;
      existing.z = SHEET.releaseZ;
      existing.angle = turn > 0 ? -0.35 : 0.35;
    }
  } else if (existing) {
    stones = stones.filter((s) => s.id !== '__hack__');
  }
}

function captureFgzSnapshot() {
  preShotFgzSnapshot = new Map();
  for (const s of stones) {
    if (s.active && isInFreeGuardZone(s)) {
      preShotFgzSnapshot.set(s.id, { x: s.x, z: s.z, angle: s.angle });
    }
  }
}

function launchStone(team, shotAngle, shotSpeed, shotTurn) {
  stones = stones.filter((s) => s.id !== '__hack__');
  captureFgzSnapshot();
  broomFX.rotateTrailHistory();
  broomFX.hideAimPreview();

  const id = `s_${nextStoneSeq++}`;
  const vx = Math.sin(shotAngle) * shotSpeed;
  const vz = -Math.cos(shotAngle) * shotSpeed;
  const stone = createStoneState(id, team, 0, SHEET.releaseZ, vx, vz, shotTurn);
  stone.isDelivered = true;
  stone.crossedFarHog = false;
  stones.push(stone);

  activeShotStoneId = id;
  match.recordDelivery(team);
  match.phase = 'sliding';
  audio.playRelease();

  if (!lockedCamera && cameraRig.mode === 'delivery') {
    cameraRig.setMode('sweep');
  }
  previewDirty = true;
}

function playerDeliver() {
  if (match.phase !== 'aim' || match.currentTeam !== 'crimson') return;
  audio.unlock();
  launchStone('crimson', aimAngle, weightToSpeed(weight), turn);
}

function startAiTurn() {
  if (match.phase !== 'aim' || match.currentTeam !== 'gold') return;
  match.phase = 'ai_thinking';
  aiTimer = 0.65;
  aiPlan = planAiShot(stones.filter((s) => s.id !== '__hack__'), 'gold', match);
  aimAngle = aiPlan.aimAngle;
  weight = aiPlan.weight;
  turn = aiPlan.turn;
  previewDirty = true;
}

function finalizeSettledShot() {
  const shotIndex = match.shotsInEnd;
  enforcePostShotRules(stones, preShotFgzSnapshot, shotIndex);
  activeShotStoneId = null;
  aiPlan = null;
  staticSweepVisual = false;
  broomFX.updateSweeper(null, false, simTime, 0.016);

  if (match.isEndComplete) {
    const summary = match.completeEnd(stones);
    broomFX.showMeasurementLines(summary.ordered, summary.scoringTeam);
    audio.playEndChime();
    if (!lockedCamera) cameraRig.setMode('score');
  } else {
    match.phase = 'aim';
    if (!lockedCamera) cameraRig.setMode('delivery');
    if (match.currentTeam === 'gold') {
      startAiTurn();
    }
  }
  previewDirty = true;
}

function startNextOrReset() {
  if (match.phase === 'end_over' || match.phase === 'match_over') {
    lockedCamera = false;
    staticSweepVisual = false;
    broomFX.clearMeasurementLines();
    broomFX.clearTrails();
    match.startNextEnd();
    clearStones();
    cameraRig.setMode('delivery');
    if (match.currentTeam === 'gold') {
      startAiTurn();
    }
    previewDirty = true;
  }
}

function currentWeightPresetLabel() {
  let best = WEIGHT_PRESETS[1];
  let bestDiff = Infinity;
  for (const p of WEIGHT_PRESETS) {
    const diff = Math.abs(p.weight - weight);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = p;
    }
  }
  return best.label;
}

const hud = new BroadcastHUD({
  onWeightChange: (nextW) => {
    weight = Math.max(0, Math.min(1, nextW));
    previewDirty = true;
  },
  onSetTurn: (nextTurn) => {
    turn = nextTurn;
    previewDirty = true;
  },
  onDeliver: () => playerDeliver(),
  onSweepButton: (held) => {
    sweepButtonHeld = held;
  },
  onNextEnd: () => startNextOrReset(),
  onCameraMode: (mode) => {
    lockedCamera = false;
    cameraRig.setMode(mode);
  },
  onToggleMute: () => {
    audio.setMuted(!audio.muted);
  },
});

const input = new InputController(canvas, {
  onUserInteract: () => audio.unlock(),
  isSliding: () => match.phase === 'sliding',
  onAdjustAim: (delta) => {
    if (match.phase !== 'aim' || match.currentTeam !== 'crimson') return;
    aimAngle = Math.max(-PHYSICS.aimMaxAngle, Math.min(PHYSICS.aimMaxAngle, aimAngle + delta));
    previewDirty = true;
  },
  onAdjustWeight: (delta) => {
    if (match.phase !== 'aim' || match.currentTeam !== 'crimson') return;
    weight = Math.max(0, Math.min(1, weight + delta));
    previewDirty = true;
  },
  onSetTurn: (nextTurn) => {
    if (match.phase !== 'aim' || match.currentTeam !== 'crimson') return;
    turn = nextTurn;
    previewDirty = true;
  },
  onPrimaryAction: () => {
    if (match.phase === 'aim' && match.currentTeam === 'crimson') playerDeliver();
    else if (match.phase === 'end_over' || match.phase === 'match_over') startNextOrReset();
  },
  onCameraMode: (mode) => {
    lockedCamera = false;
    cameraRig.setMode(mode);
  },
  onToggleMute: () => audio.setMuted(!audio.muted),
  onNextOrReset: () => startNextOrReset(),
});

function updateAimPreviewIfNeeded() {
  if (match.phase !== 'aim' || match.currentTeam !== 'crimson') {
    broomFX.hideAimPreview();
    return;
  }
  if (!previewDirty) return;
  previewDirty = false;
  const solidStones = stones.filter((s) => s.active && s.id !== '__hack__');
  lastPreview = predictTrajectory(solidStones, aimAngle, weightToSpeed(weight), turn, 0, 5);
  broomFX.updateAimPreview(lastPreview, MATCH.teams.crimson.ringHex);
}

function getActiveSweeping(trackedStone) {
  if (!trackedStone || match.phase !== 'sliding') return false;
  if (staticSweepVisual) return true;
  if (trackedStone.team === 'crimson') {
    return input.isSweepingHeld || sweepButtonHeld;
  }
  return Boolean(aiPlan?.shouldSweep) && trackedStone.z < SHEET.nearHogZ && trackedStone.z > SHEET.teeZ + 1.0;
}

function tick(now) {
  const rawDt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;
  simTime += rawDt;

  input.pollContinuous(rawDt);

  if (match.phase === 'ai_thinking') {
    aiTimer -= rawDt;
    if (aiTimer <= 0 && aiPlan) {
      launchStone('gold', aiPlan.aimAngle, aiPlan.speed, aiPlan.turn);
    }
  }

  let trackedStone = stones.find((s) => s.id === activeShotStoneId) ?? null;
  let sweepingNow = getActiveSweeping(trackedStone);

  if (match.phase === 'sliding' && !staticSweepVisual) {
    shotAccumulator += rawDt;
    let moving = false;
    while (shotAccumulator >= PHYSICS.fixedDt) {
      shotAccumulator -= PHYSICS.fixedDt;
      trackedStone = stones.find((s) => s.id === activeShotStoneId) ?? null;
      sweepingNow = getActiveSweeping(trackedStone);
      moving = stepCurlingPhysics(
        stones.filter((s) => s.id !== '__hack__'),
        PHYSICS.fixedDt,
        { stoneId: activeShotStoneId, active: sweepingNow },
        {
          onCollision: (ev) => {
            broomFX.spawnFrostBurst(ev.x, ev.z, 18, 2.2, 1.35);
            audio.playGraniteClack(ev.impact);
            cameraRig.addShake(Math.min(0.18, ev.impact * 0.032));
          },
        }
      );
    }
    if (!moving) {
      finalizeSettledShot();
      trackedStone = null;
      sweepingNow = false;
    }
  }

  createPreviewStoneIfNeeded();
  updateAimPreviewIfNeeded();
  updateActiveCurlers(trackedStone);
  broomFX.updateSweeper(trackedStone, sweepingNow, simTime, rawDt);
  broomFX.updateParticles(rawDt);
  syncStoneMeshes();
  cameraRig.update(rawDt, trackedStone, lockedCamera);

  const curSpeed = trackedStone ? stoneSpeed(trackedStone) : 0;
  audio.updateSlide(staticSweepVisual ? 0 : curSpeed, !staticSweepVisual && sweepingNow);

  const snapshot = match.getSnapshot(stones.filter((s) => s.id !== '__hack__'));
  arena.updateScoreboard(snapshot);
  hud.update(snapshot, {
    aimAngle,
    weight,
    turn,
    sliding: match.phase === 'sliding',
    sweeping: sweepingNow,
    sweepHeat: trackedStone?.sweepHeat ?? 0,
    shotSpeed: curSpeed,
    weightPresetLabel: currentWeightPresetLabel(),
    cameraMode: cameraRig.mode,
    muted: audio.muted,
  });

  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Check URL query parameter for deterministic live-engine screenshot views.
const query = new URLSearchParams(window.location.search);
const shotParam = query.get('shot');
if (shotParam) {
  const applied = applyShotPreset(shotParam, {
    match,
    setStones,
    broomFX,
    cameraRig,
    setAimState: (st) => {
      aimAngle = st.aimAngle;
      weight = st.weight;
      turn = st.turn;
      previewDirty = true;
    },
    setSlidingState: (st) => {
      activeShotStoneId = st.stoneId;
      staticSweepVisual = Boolean(st.sweeping);
    },
    setLockedCamera: (val) => {
      lockedCamera = val;
    },
  });
  if (!applied) {
    setStones([
      createStoneState('demo_g1', 'gold', -0.35, -5.8, 0, 0, 1),
      createStoneState('demo_c1', 'crimson', 0.25, -10.3, 0, 0, 1),
    ]);
  }
} else {
  // Opening frame drops right into an inviting live Olympic end with stones in play!
  setStones([
    createStoneState('open_g1', 'gold', -0.28, -5.9, 0, 0, 1),
    createStoneState('open_g2', 'gold', -0.20, -10.35, 0, 0, 1),
    createStoneState('open_c1', 'crimson', 0.85, -10.95, 0, 0, -1),
  ]);
  match.delivered = { crimson: 1, gold: 2 };
  match.shotsInEnd = 3;
  match.hammer = 'crimson';
  cameraRig.setMode('delivery', true);
}

window.__GLACIER_HALL__ = {
  getState: () => ({
    phase: match.phase,
    end: match.end,
    hammer: match.hammer,
    totals: { ...match.totals },
    activeStones: stones.filter((s) => s.active && s.id !== '__hack__').length,
    cameraMode: cameraRig.mode,
    shotParam,
  }),
};

requestAnimationFrame(tick);
