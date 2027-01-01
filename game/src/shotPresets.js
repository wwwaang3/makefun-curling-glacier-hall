import { SHEET } from './config.js';
import { createStoneState, stepCurlingPhysics } from './physics.js';

function simCurve(id, team, startX, startZ, aimAngle, speed, turn, targetZ, sweepMode = 'none', steer = 0) {
  const stone = createStoneState(id, team, startX, startZ, Math.sin(aimAngle) * speed, -Math.cos(aimAngle) * speed, turn);
  stone.isDelivered = true;
  stone.crossedFarHog = false;
  const pts = [];
  const dt = 1 / 120;
  for (let i = 0; i < 720; i++) {
    const sweeping = sweepMode === 'all' || (sweepMode === 'late' && stone.z < SHEET.nearHogZ - 0.5);
    stepCurlingPhysics([stone], dt, sweeping ? { stoneId: id, active: true, steer } : null);
    if (i % 4 === 0 && (sweepMode !== 'late' || sweeping)) pts.push({ x: stone.x, z: stone.z, w: 0.28, b: steer, st: steer });
    if (stone.z <= targetZ) break;
  }
  stone.sweepHeat = sweepMode === 'none' ? 0 : 0.88;
  stone.steerBias = steer;
  return { stone, pts };
}

function seedEndGrooves(iceWear, extra = []) {
  const base = [
    { team: 'gold', turn: 1, swept: true, intensity: 0.052, pts: simCurve('p1', 'gold', 0, SHEET.releaseZ, -0.056, 4.92, 1, -10.2, 'all').pts },
    { team: 'crimson', turn: -1, swept: true, intensity: 0.044, pts: simCurve('p2', 'crimson', 0, SHEET.releaseZ, 0.068, 5.02, -1, -10.8, 'all').pts },
    { team: 'gold', turn: 1, swept: false, intensity: 0.036, pts: simCurve('p3', 'gold', 0, SHEET.releaseZ, -0.040, 4.40, 1, -5.8, 'none').pts },
    ...extra,
  ];
  iceWear.seedTracks(base);
}

export function applyShotPreset(presetName, ctx) {
  const { match, setStones, broomFX, iceWear, cameraRig, setAimState, setSlidingState, setLockedCamera } = ctx;
  match.reset(4);
  broomFX.clearTrails();
  broomFX.clearMeasurementLines();
  broomFX.hideAimPreview();

  if (presetName === 'overhead') {
    Object.assign(match, {
      end: 3, maxEnds: 4, totals: { crimson: 2, gold: 2 },
      linescore: { crimson: [2, 0], gold: [0, 2] }, hammer: 'crimson',
      delivered: { crimson: 3, gold: 4 }, shotsInEnd: 7, phase: 'sliding',
    });
    seedEndGrooves(iceWear, [
      { team: 'crimson', turn: 1, swept: true, intensity: 0.045, pts: simCurve('p4', 'crimson', 0, SHEET.releaseZ, 0.042, 4.86, 1, -6.5, 'all').pts },
    ]);
    const stones = [
      createStoneState('g1', 'gold', -0.36, -5.65, 0, 0, 1),
      createStoneState('c1', 'crimson', 1.18, -6.55, 0, 0, -1),
      createStoneState('g2', 'gold', -0.58, -9.72, 0, 0, 1),
      createStoneState('c2', 'crimson', 0.24, -10.34, 0, 0, 1),
      createStoneState('g3', 'gold', 0.92, -11.35, 0, 0, -1),
      createStoneState('c3', 'crimson', -1.04, -10.95, 0, 0, 1),
    ];
    const live = simCurve('c_live', 'crimson', -0.45, 3.6, -0.025, 4.98, 1, -7.75, 'late', 0);
    stones.push(live.stone);
    setStones(stones);
    broomFX.setStaticTrail(live.pts, 0.30);
    broomFX.spawnFrostBurst(live.stone.x + 0.06, live.stone.z - 0.50, 28, 1.35, 0.85);
    setAimState({ aimAngle: -0.025, weight: 0.37, turn: 1 });
    setSlidingState({ stoneId: live.stone.id, sweeping: true, steer: 0 });
    setLockedCamera(true);
    cameraRig.setExactPose([0.0, 11.8, -1.55], [0.0, 0.0, -8.05], 45, 'overhead');
    return true;
  }

  if (presetName === 'delivery') {
    // 4th rock of End 3 keeps hammer=crimson, currentTeam=crimson, AND 5-Rock FGZ active!
    Object.assign(match, {
      end: 3, maxEnds: 4, totals: { crimson: 2, gold: 2 },
      linescore: { crimson: [2, 0], gold: [0, 2] }, hammer: 'crimson',
      delivered: { crimson: 1, gold: 2 }, shotsInEnd: 3, phase: 'aim',
    });
    seedEndGrooves(iceWear);
    const stones = [
      createStoneState('g1', 'gold', -0.24, -5.90, 0, 0, 1),
      createStoneState('g2', 'gold', -0.18, -10.25, 0, 0, 1),
      createStoneState('c1', 'crimson', 0.65, -10.92, 0, 0, 1),
    ];
    setStones(stones);
    setAimState({ aimAngle: -0.056, weight: 0.365, turn: 1 });
    setSlidingState({ stoneId: null, sweeping: false, steer: 0 });
    setLockedCamera(true);
    cameraRig.setExactPose([1.46, 2.94, 14.52], [-0.05, 0.10, 1.4], 50, 'delivery');
    return true;
  }

  if (presetName === 'sweep') {
    Object.assign(match, {
      end: 3, maxEnds: 4, totals: { crimson: 2, gold: 2 },
      linescore: { crimson: [2, 0], gold: [0, 2] }, hammer: 'crimson',
      delivered: { crimson: 3, gold: 4 }, shotsInEnd: 7, phase: 'sliding',
    });
    seedEndGrooves(iceWear);
    const stones = [
      createStoneState('g1', 'gold', -0.45, -5.95, 0, 0, 1),
      createStoneState('g2', 'gold', -0.15, -10.15, 0, 0, 1),
      createStoneState('c1', 'crimson', 0.72, -10.65, 0, 0, -1),
      createStoneState('c2', 'crimson', -0.96, -10.85, 0, 0, 1),
      createStoneState('g3', 'gold', 1.15, -11.42, 0, 0, -1),
    ];
    // Showcase directional LEFT STEER asymmetric scrubbing & carved track!
    const live = simCurve('c_sweep', 'crimson', -0.25, 3.0, 0.068, 5.05, 1, -6.95, 'late', -1);
    stones.push(live.stone);
    setStones(stones);
    broomFX.setStaticTrail(live.pts, 0.31);
    broomFX.spawnFrostBurst(live.stone.x - 0.14, live.stone.z - 0.50, 36, 1.55, 1.0);
    setAimState({ aimAngle: 0.068, weight: 0.38, turn: 1 });
    setSlidingState({ stoneId: live.stone.id, sweeping: true, steer: -1 });
    setLockedCamera(true);
    cameraRig.setExactPose([2.98, 3.22, -2.35], [-0.14, 0.62, -8.65], 46, 'sweep');
    return true;
  }

  if (presetName === 'score') {
    Object.assign(match, {
      end: 3, maxEnds: 4, totals: { crimson: 2, gold: 2 },
      linescore: { crimson: [2, 0], gold: [0, 2] }, hammer: 'crimson',
      delivered: { crimson: 5, gold: 5 }, shotsInEnd: 10,
    });
    seedEndGrooves(iceWear, [
      { team: 'crimson', turn: 1, swept: true, intensity: 0.048, pts: simCurve('p5', 'crimson', 0, SHEET.releaseZ, -0.025, 5.0, 1, -10.3, 'all').pts },
      { team: 'gold', turn: -1, swept: true, intensity: 0.042, pts: simCurve('p6', 'gold', 0, SHEET.releaseZ, 0.048, 4.95, -1, -9.8, 'all').pts },
      { team: 'crimson', turn: -1, swept: false, intensity: 0.036, pts: simCurve('p7', 'crimson', 0, SHEET.releaseZ, -0.072, 5.08, -1, -10.9, 'none').pts },
    ]);
    const stones = [
      createStoneState('c1', 'crimson', 0.16, -10.30, 0, 0, 1),
      createStoneState('c2', 'crimson', -0.46, -10.95, 0, 0, -1),
      createStoneState('g1', 'gold', 0.68, -9.85, 0, 0, 1),
      createStoneState('c3', 'crimson', -0.82, -9.55, 0, 0, 1),
      createStoneState('g2', 'gold', 1.18, -10.85, 0, 0, -1),
      createStoneState('g3', 'gold', -0.18, -11.90, 0, 0, 1),
      createStoneState('c4', 'crimson', 0.85, -8.85, 0, 0, -1),
      createStoneState('g4', 'gold', -1.45, -10.35, 0, 0, 1),
    ];
    for (const s of stones) s.crossedFarHog = true;
    setStones(stones);
    const summary = match.completeEnd(stones);
    broomFX.showMeasurementLines(summary.ordered, summary.scoringTeam);
    setSlidingState({ stoneId: null, sweeping: false, steer: 0 });
    setLockedCamera(true);
    cameraRig.setExactPose([0.0, 8.65, -7.25], [0.0, 0.0, -10.55], 40, 'score');
    return true;
  }
  return false;
}
