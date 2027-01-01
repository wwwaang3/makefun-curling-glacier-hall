import * as THREE from '../vendor/three.module.min.js';
import { MATCH, PHYSICS, SHEET, WEIGHT_PRESETS, weightToSpeed } from './config.js';
import {
  createStoneState, enforcePostShotRules, isInFreeGuardZone,
  predictTrajectory, stepCurlingPhysics, stoneSpeed,
} from './physics.js';
import { MatchState, computeHouseScores } from './matchState.js';
import { planAiShot } from './aiPlanner.js';
import { getDrillById } from './drills.js';
import { IceWearField } from './iceWear.js';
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
const iceWear = new IceWearField(scene);
const arena = buildArenaScene(scene);
const broomFX = new BroomFXSystem(scene);
const audio = new CurlingAudio();
const match = new MatchState();

const deliveryCurlers = {
  crimson: createCurlerRig({ team: 'crimson', skinHex: 0xffdbac, hatHex: 0x991b1b, broomHeadHex: 0x38bdf8, hairHex: 0x2c1b12 }),
  gold: createCurlerRig({ team: 'gold', skinHex: 0xe0ac69, hatHex: 0x1e293b, broomHeadHex: 0xf8fafc, hairHex: 0x3b2618 }),
};
const skipCurlers = {
  crimson: createCurlerRig({ team: 'crimson', skinHex: 0xc68642, hatHex: 0x0f172a, broomHeadHex: 0xfacc15, hairHex: 0x1c1917 }),
  gold: createCurlerRig({ team: 'gold', skinHex: 0xf1c27d, hatHex: 0x1e3a8a, broomHeadHex: 0x38bdf8, hairHex: 0x451a03 }),
};
for (const c of [...Object.values(deliveryCurlers), ...Object.values(skipCurlers)]) { c.root.visible = false; scene.add(c.root); }

let stones = [], nextStoneSeq = 1;
const stoneMeshes = new Map();
let aimAngle = PHYSICS.defaultAimAngle, weight = PHYSICS.defaultWeight, turn = 1;
let activeShotStoneId = null, aiPlan = null, aiTimer = 0, sweepButtonHeld = false;
let lockedCamera = false, staticSweepVisual = false, staticSteer = 0;
let preShotFgzSnapshot = new Map(), shotAccumulator = 0, lastFrameTime = performance.now();
let simTime = 0, previewDirty = true, lastPreview = null, toastText = '', toastTimer = 0;

function showToast(msg, dur = 2.8) { toastText = msg; toastTimer = dur; }
const isHumanTurn = () => match.phase === 'aim' && (match.currentTeam === 'crimson' || match.opponentMode === '2p');

function ensureStoneMesh(s) {
  let e = stoneMeshes.get(s.id);
  if (!e) { e = createStoneMesh(s.team); stoneMeshes.set(s.id, e); scene.add(e.root); }
  return e;
}

function syncStoneMeshes() {
  const liveIds = new Set();
  const scoringSet = new Set(computeHouseScores(stones).scoringStoneIds);
  const fgzOn = match.isFreeGuardZoneActive;
  for (const s of stones) {
    if (!s.active) continue;
    liveIds.add(s.id);
    const m = ensureStoneMesh(s);
    m.root.visible = true;
    m.root.position.set(s.x, 0, s.z);
    m.spinGroup.rotation.y = -s.angle;
    m.haloMat.opacity = scoringSet.has(s.id) ? 0.52 + 0.24 * Math.sin(simTime * 5) : 0;
    const isProtected = fgzOn && s.id !== '__hack__' && isInFreeGuardZone(s);
    m.fgzMat.opacity = isProtected ? 0.68 + 0.20 * Math.sin(simTime * 4) : 0;
    if (isProtected) m.fgzRing.rotation.z = simTime * 0.45;
  }
  for (const [id, m] of stoneMeshes.entries()) if (!liveIds.has(id)) m.root.visible = false;
}

function clearStones() {
  stones = [];
  for (const m of stoneMeshes.values()) scene.remove(m.root);
  stoneMeshes.clear();
}
function setStones(next) { clearStones(); stones = next; syncStoneMeshes(); previewDirty = true; }

function updateActiveCurlers(tracked) {
  const activeTeam = tracked?.team ?? match.currentTeam;
  const other = activeTeam === 'crimson' ? 'gold' : 'crimson';
  deliveryCurlers[other].root.visible = false;
  const del = deliveryCurlers[activeTeam];
  const showDel = match.phase === 'aim' || match.phase === 'ai_thinking' ||
    (match.phase === 'sliding' && !staticSweepVisual && tracked && tracked.z > SHEET.nearHogZ - 0.6);
  del.root.visible = Boolean(showDel);
  if (showDel) {
    const z = match.phase === 'sliding' && tracked ? Math.max(SHEET.nearHogZ - 0.6, tracked.z) : SHEET.releaseZ;
    del.root.position.set(0, 0, z);
    del.setDeliveryPose(aimAngle, match.phase === 'sliding' ? Math.min(1, Math.max(0, (SHEET.releaseZ - z) / 1.8)) : 0);
  }
  skipCurlers[other].root.visible = false;
  const skip = skipCurlers[activeTeam];
  const showSkip = match.phase !== 'end_over' && match.phase !== 'match_over';
  skip.root.visible = showSkip;
  if (showSkip) {
    let tx = 0.28;
    if (match.phase === 'aim' && lastPreview) tx = Math.max(-1.45, Math.min(1.45, lastPreview.endX * 0.65 - 0.28));
    else if (match.phase === 'sliding' && tracked) tx = Math.max(-1.35, Math.min(1.35, tracked.x * 0.5 + 0.35));
    skip.root.position.set(tx, 0, -13.18);
    skip.setSkipPose(simTime);
  }
}

function createPreviewStoneIfNeeded() {
  const existing = stones.find((s) => s.id === '__hack__');
  if (isHumanTurn() || match.phase === 'ai_thinking') {
    const team = match.currentTeam;
    if (!existing || existing.team !== team) {
      stones = stones.filter((s) => s.id !== '__hack__');
      const h = createStoneState('__hack__', team, 0, SHEET.releaseZ, 0, 0, turn);
      h.isDelivered = false; h.crossedFarHog = false; stones.push(h);
    } else {
      existing.x = 0; existing.z = SHEET.releaseZ; existing.angle = turn > 0 ? -0.35 : 0.35;
    }
  } else if (existing) stones = stones.filter((s) => s.id !== '__hack__');
}

function launchStone(team, shotAngle, shotSpeed, shotTurn) {
  stones = stones.filter((s) => s.id !== '__hack__');
  preShotFgzSnapshot = new Map();
  for (const s of stones) if (s.active && isInFreeGuardZone(s)) preShotFgzSnapshot.set(s.id, { x: s.x, z: s.z, angle: s.angle });
  broomFX.rotateTrailHistory(); broomFX.hideAimPreview(); iceWear.beginTrack(team, false);

  const id = `s_${nextStoneSeq++}`;
  const st = createStoneState(id, team, 0, SHEET.releaseZ, Math.sin(shotAngle) * shotSpeed, -Math.cos(shotAngle) * shotSpeed, shotTurn);
  st.isDelivered = true; st.crossedFarHog = false; stones.push(st);
  activeShotStoneId = id; match.recordDelivery(team); match.phase = 'sliding';
  audio.playRelease();
  if (!lockedCamera && cameraRig.mode === 'delivery') cameraRig.setMode('sweep');
  previewDirty = true;
}

function playerDeliver() {
  if (!isHumanTurn()) return;
  audio.unlock();
  launchStone(match.currentTeam, aimAngle, weightToSpeed(weight), turn);
}

function startAiTurn() {
  if (match.phase !== 'aim' || match.currentTeam !== 'gold' || match.opponentMode === '2p' || match.drillId) return;
  match.phase = 'ai_thinking'; aiTimer = 0.65;
  aiPlan = planAiShot(stones.filter((s) => s.id !== '__hack__'), 'gold', match, iceWear);
  aimAngle = aiPlan.aimAngle; weight = aiPlan.weight; turn = aiPlan.turn;
  previewDirty = true;
}

function finalizeSettledShot() {
  iceWear.endTrack();
  const throwingTeam = stones.find((s) => s.id === activeShotStoneId)?.team;
  const { fgzRestored } = enforcePostShotRules(stones, preShotFgzSnapshot, match.shotsInEnd, throwingTeam);
  if (fgzRestored && !match.drillId) {
    showToast('FGZ VIOLATION · GUARD RESTORED', 3.4);
    audio.playFgzAlert();
  }
  activeShotStoneId = null; aiPlan = null; staticSweepVisual = false; staticSteer = 0;
  broomFX.updateSweeper(null, false, simTime, 0.016, 0);

  if (match.drillId) {
    const drill = getDrillById(match.drillId);
    const res = drill.check(stones);
    match.drillResult = { ...res, name: drill.name, goal: drill.goal };
    match.phase = 'end_over';
    audio.playEndChime();
    if (!lockedCamera) cameraRig.setMode('score');
  } else if (match.isEndComplete) {
    const summary = match.completeEnd(stones);
    broomFX.showMeasurementLines(summary.ordered, summary.scoringTeam);
    audio.playEndChime();
    if (!lockedCamera) cameraRig.setMode('score');
  } else {
    match.phase = 'aim';
    if (!lockedCamera) cameraRig.setMode('delivery');
    if (match.currentTeam === 'gold' && match.opponentMode === 'ai') startAiTurn();
  }
  previewDirty = true;
}

function startFreshMatch(maxEnds = match.configuredEnds) {
  lockedCamera = false; staticSweepVisual = false; staticSteer = 0;
  broomFX.clearMeasurementLines(); broomFX.clearTrails(); iceWear.reset();
  match.reset(maxEnds); clearStones();
  aimAngle = PHYSICS.defaultAimAngle; weight = PHYSICS.defaultWeight; turn = 1;
  cameraRig.setMode('delivery');
  if (match.currentTeam === 'gold' && match.opponentMode === 'ai') startAiTurn();
  previewDirty = true;
}

function startDrill(id) {
  const drill = getDrillById(id);
  if (!drill) return;
  lockedCamera = false; staticSweepVisual = false; staticSteer = 0;
  broomFX.clearMeasurementLines(); broomFX.clearTrails(); iceWear.reset();
  const prevEnds = match.configuredEnds;
  match.reset(1); match.configuredEnds = prevEnds; match.drillId = drill.id; match.drillResult = null;
  setStones(drill.stones());
  aimAngle = drill.aim; weight = drill.weight; turn = drill.turn;
  cameraRig.setMode('delivery');
  showToast(`DRILL: ${drill.name.toUpperCase()}`, 2.6);
  previewDirty = true;
}

function startNextOrReset() {
  if (match.phase !== 'end_over' && match.phase !== 'match_over') return;
  if (match.drillId) { startDrill(match.drillId); return; }
  lockedCamera = false; staticSweepVisual = false; staticSteer = 0;
  broomFX.clearMeasurementLines(); broomFX.clearTrails(); iceWear.reset();
  match.startNextEnd(); clearStones(); cameraRig.setMode('delivery');
  if (match.currentTeam === 'gold' && match.opponentMode === 'ai') startAiTurn();
  previewDirty = true;
}

function currentWeightPresetLabel() {
  let best = WEIGHT_PRESETS[1], bestDiff = Infinity;
  for (const p of WEIGHT_PRESETS) { const d = Math.abs(p.weight - weight); if (d < bestDiff) { bestDiff = d; best = p; } }
  return best.label;
}

const hud = new BroadcastHUD({
  onWeightChange: (w) => { weight = Math.max(0, Math.min(1, w)); previewDirty = true; },
  onSetTurn: (t) => { turn = t; previewDirty = true; },
  onDeliver: () => playerDeliver(),
  onSweepButton: (held) => { sweepButtonHeld = held; },
  onNextEnd: () => startNextOrReset(),
  onCameraMode: (m) => { lockedCamera = false; cameraRig.setMode(m); },
  onToggleMute: () => audio.setMuted(!audio.muted),
  onSetEnds: (n) => startFreshMatch(n),
  onSetOpponent: (opp) => { match.opponentMode = opp; if (opp === '2p' && match.phase === 'ai_thinking') match.phase = 'aim'; else if (opp === 'ai' && match.currentTeam === 'gold' && match.phase === 'aim') startAiTurn(); },
  onSetAiProfile: (id) => { match.aiProfileId = id; showToast(`AI: ${id.toUpperCase()}`, 1.8); },
  onStartDrill: (id) => startDrill(id),
  onStartMatch: () => startFreshMatch(match.configuredEnds),
});

const input = new InputController(canvas, {
  onUserInteract: () => audio.unlock(),
  isSliding: () => match.phase === 'sliding',
  onAdjustAim: (d) => { if (!isHumanTurn()) return; aimAngle = Math.max(-PHYSICS.aimMaxAngle, Math.min(PHYSICS.aimMaxAngle, aimAngle + d)); previewDirty = true; },
  onAdjustWeight: (d) => { if (!isHumanTurn()) return; weight = Math.max(0, Math.min(1, weight + d)); previewDirty = true; },
  onSetTurn: (t) => { if (!isHumanTurn()) return; turn = t; previewDirty = true; },
  onPrimaryAction: () => { if (isHumanTurn()) playerDeliver(); else if (match.phase === 'end_over' || match.phase === 'match_over') startNextOrReset(); },
  onCameraMode: (m) => { lockedCamera = false; cameraRig.setMode(m); },
  onToggleMute: () => audio.setMuted(!audio.muted),
  onNextOrReset: () => startNextOrReset(),
});

function updateAimPreviewIfNeeded() {
  if (!isHumanTurn()) { broomFX.hideAimPreview(); return; }
  if (!previewDirty) return;
  previewDirty = false;
  const solid = stones.filter((s) => s.active && s.id !== '__hack__');
  lastPreview = predictTrajectory(solid, aimAngle, weightToSpeed(weight), turn, 0, 5, iceWear, 0);
  broomFX.updateAimPreview(lastPreview, MATCH.teams[match.currentTeam].ringHex);
}

function getActiveSweepControl(tracked) {
  if (!tracked || match.phase !== 'sliding') return { active: false, steer: 0 };
  if (staticSweepVisual) return { active: true, steer: staticSteer };
  if (tracked.team === 'crimson' || match.opponentMode === '2p') {
    const active = input.isSweepingHeld || sweepButtonHeld;
    return { active, steer: active ? input.getSteerInput() : 0 };
  }
  const active = Boolean(aiPlan?.shouldSweep) && tracked.z < SHEET.nearHogZ && tracked.z > SHEET.teeZ + 1.0;
  return { active, steer: 0 };
}

function tick(now) {
  const rawDt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now; simTime += rawDt;
  if (toastTimer > 0) { toastTimer -= rawDt; if (toastTimer <= 0) toastText = ''; }
  input.pollContinuous(rawDt);

  if (match.phase === 'ai_thinking') {
    aiTimer -= rawDt;
    if (aiTimer <= 0 && aiPlan) launchStone('gold', aiPlan.aimAngle, aiPlan.speed, aiPlan.turn);
  }

  let tracked = stones.find((s) => s.id === activeShotStoneId) ?? null;
  let sw = getActiveSweepControl(tracked);
  if (match.phase === 'sliding' && !staticSweepVisual) {
    shotAccumulator += rawDt;
    let moving = false;
    while (shotAccumulator >= PHYSICS.fixedDt) {
      shotAccumulator -= PHYSICS.fixedDt;
      tracked = stones.find((s) => s.id === activeShotStoneId) ?? null;
      sw = getActiveSweepControl(tracked);
      if (sw.active && iceWear.activeTrack) iceWear.activeTrack.swept = true;
      moving = stepCurlingPhysics(
        stones.filter((s) => s.id !== '__hack__'), PHYSICS.fixedDt,
        { stoneId: activeShotStoneId, active: sw.active, steer: sw.steer },
        { onCollision: (ev) => { broomFX.spawnFrostBurst(ev.x, ev.z, 18, 2.2, 1.35); audio.playGraniteClack(ev.impact); cameraRig.addShake(Math.min(0.18, ev.impact * 0.032)); } },
        iceWear, true
      );
    }
    if (!moving) { finalizeSettledShot(); tracked = null; sw = { active: false, steer: 0 }; }
  }

  iceWear.redrawIfDirty();
  createPreviewStoneIfNeeded();
  updateAimPreviewIfNeeded();
  updateActiveCurlers(tracked);
  broomFX.updateSweeper(tracked, sw.active, simTime, rawDt, sw.steer);
  broomFX.updateParticles(rawDt);
  syncStoneMeshes();
  cameraRig.update(rawDt, tracked, lockedCamera);

  const curSpeed = tracked ? stoneSpeed(tracked) : 0;
  audio.updateSlide(staticSweepVisual ? 0 : curSpeed, !staticSweepVisual && sw.active);
  const snap = match.getSnapshot(stones.filter((s) => s.id !== '__hack__'));
  arena.updateScoreboard(snap);
  hud.update(snap, {
    activeTeam: tracked?.team ?? match.currentTeam,
    aimAngle, weight, turn, sliding: match.phase === 'sliding', sweeping: sw.active, steer: sw.steer,
    sweepHeat: tracked?.sweepHeat ?? 0, shotSpeed: curSpeed, weightPresetLabel: currentWeightPresetLabel(),
    cameraMode: cameraRig.mode, muted: audio.muted, groovePct: Math.round((lastPreview?.maxWear ?? 0) * 100), toastText,
  });
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const shotParam = new URLSearchParams(window.location.search).get('shot');
if (shotParam) {
  const applied = applyShotPreset(shotParam, {
    match, setStones, broomFX, iceWear, cameraRig,
    setAimState: (st) => { aimAngle = st.aimAngle; weight = st.weight; turn = st.turn; previewDirty = true; },
    setSlidingState: (st) => { activeShotStoneId = st.stoneId; staticSweepVisual = Boolean(st.sweeping); staticSteer = st.steer ?? 0; },
    setLockedCamera: (v) => { lockedCamera = v; },
  });
  if (!applied) setStones([createStoneState('d1', 'gold', -0.35, -5.8, 0, 0, 1), createStoneState('d2', 'crimson', 0.25, -10.3, 0, 0, 1)]);
} else {
  setStones([
    createStoneState('open_g1', 'gold', -0.28, -5.9, 0, 0, 1),
    createStoneState('open_g2', 'gold', -0.20, -10.35, 0, 0, 1),
    createStoneState('open_c1', 'crimson', 0.85, -10.95, 0, 0, -1),
  ]);
  match.delivered = { crimson: 1, gold: 2 }; match.shotsInEnd = 3; match.hammer = 'crimson';
  cameraRig.setMode('delivery', true);
}

window.__GLACIER_HALL__ = {
  getState: () => ({
    phase: match.phase, end: match.end, maxEnds: match.maxEnds, hammer: match.hammer,
    opponentMode: match.opponentMode, aiProfileId: match.aiProfileId, drillId: match.drillId,
    fgzActive: match.isFreeGuardZoneActive, totals: { ...match.totals },
    activeStones: stones.filter((s) => s.active && s.id !== '__hack__').length,
    grooveTracks: iceWear.tracks.length, cameraMode: cameraRig.mode, shotParam,
  }),
};
requestAnimationFrame(tick);
