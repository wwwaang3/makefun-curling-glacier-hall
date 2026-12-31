import { SHEET } from './config.js';
import { createStoneState, stepCurlingPhysics } from './physics.js';

function simulateSweptSlide(id, team, startX, startZ, aimAngle, speed, turn, targetZ) {
  const stone = createStoneState(
    id,
    team,
    startX,
    startZ,
    Math.sin(aimAngle) * speed,
    -Math.cos(aimAngle) * speed,
    turn
  );
  stone.isDelivered = true;
  stone.crossedFarHog = false;
  const trail = [];
  const dt = 1 / 120;

  for (let i = 0; i < 650; i++) {
    const sweeping = stone.z < SHEET.nearHogZ - 0.5;
    stepCurlingPhysics([stone], dt, { stoneId: id, active: sweeping });
    if (sweeping && i % 4 === 0) {
      trail.push({ x: stone.x, z: stone.z, w: 0.28 });
    }
    if (stone.z <= targetZ) break;
  }

  stone.sweepHeat = 0.86;
  return { stone, trail };
}

export function applyShotPreset(presetName, ctx) {
  const { match, setStones, broomFX, cameraRig, setAimState, setSlidingState, setLockedCamera } = ctx;

  match.reset();
  broomFX.clearTrails();
  broomFX.clearMeasurementLines();
  broomFX.hideAimPreview();

  if (presetName === 'overhead') {
    match.end = 3;
    match.maxEnds = 4;
    match.totals = { crimson: 2, gold: 2 };
    match.linescore = { crimson: [2, 0], gold: [0, 2] };
    match.hammer = 'crimson';
    match.delivered = { crimson: 3, gold: 4 };
    match.shotsInEnd = 7;
    match.phase = 'sliding';

    const stones = [
      createStoneState('g1', 'gold', -0.36, -5.65, 0, 0, 1),
      createStoneState('c1', 'crimson', 1.18, -6.55, 0, 0, -1),
      createStoneState('g2', 'gold', -0.58, -9.72, 0, 0, 1),
      createStoneState('c2', 'crimson', 0.24, -10.34, 0, 0, 1),
      createStoneState('g3', 'gold', 0.92, -11.35, 0, 0, -1),
      createStoneState('c3', 'crimson', -1.04, -10.95, 0, 0, 1),
    ];

    const live = simulateSweptSlide('c_live', 'crimson', -0.45, 3.6, -0.025, 4.98, 1, -7.75);
    stones.push(live.stone);
    setStones(stones);
    broomFX.setStaticTrail(live.trail, 0.30);
    broomFX.spawnFrostBurst(live.stone.x + 0.06, live.stone.z - 0.50, 28, 1.35, 0.85);

    setAimState({ aimAngle: -0.025, weight: 0.37, turn: 1 });
    setSlidingState({ stoneId: live.stone.id, sweeping: true });
    setLockedCamera(true);
    cameraRig.setExactPose([0.0, 11.8, -1.55], [0.0, 0.0, -8.05], 45, 'overhead');
    return true;
  }

  if (presetName === 'delivery') {
    match.end = 3;
    match.maxEnds = 4;
    match.totals = { crimson: 2, gold: 2 };
    match.linescore = { crimson: [2, 0], gold: [0, 2] };
    match.hammer = 'crimson';
    match.delivered = { crimson: 2, gold: 3 };
    match.shotsInEnd = 5;
    match.phase = 'aim';

    const stones = [
      createStoneState('g1', 'gold', -0.25, -5.85, 0, 0, 1),
      createStoneState('c1', 'crimson', 0.88, -6.95, 0, 0, -1),
      createStoneState('g2', 'gold', -0.18, -10.25, 0, 0, 1),
      createStoneState('c2', 'crimson', 0.65, -10.92, 0, 0, 1),
      createStoneState('g3', 'gold', -0.95, -10.65, 0, 0, -1),
    ];
    setStones(stones);
    setAimState({ aimAngle: -0.064, weight: 0.365, turn: 1 });
    setSlidingState({ stoneId: null, sweeping: false });
    setLockedCamera(true);
    cameraRig.setExactPose([1.14, 2.22, 13.88], [-0.08, 0.22, -2.4], 46, 'delivery');
    return true;
  }

  if (presetName === 'sweep') {
    match.end = 3;
    match.maxEnds = 4;
    match.totals = { crimson: 2, gold: 2 };
    match.linescore = { crimson: [2, 0], gold: [0, 2] };
    match.hammer = 'crimson';
    match.delivered = { crimson: 3, gold: 4 };
    match.shotsInEnd = 7;
    match.phase = 'sliding';

    const stones = [
      createStoneState('g1', 'gold', -0.45, -5.95, 0, 0, 1),
      createStoneState('g2', 'gold', -0.15, -10.15, 0, 0, 1),
      createStoneState('c1', 'crimson', 0.72, -10.65, 0, 0, -1),
      createStoneState('c2', 'crimson', -0.96, -10.85, 0, 0, 1),
      createStoneState('g3', 'gold', 1.15, -11.42, 0, 0, -1),
    ];

    const live = simulateSweptSlide('c_sweep', 'crimson', -0.25, 3.0, 0.068, 5.05, 1, -6.95);
    stones.push(live.stone);
    setStones(stones);
    broomFX.setStaticTrail(live.trail, 0.31);
    broomFX.spawnFrostBurst(live.stone.x + 0.05, live.stone.z - 0.52, 34, 1.55, 1.0);

    setAimState({ aimAngle: 0.068, weight: 0.38, turn: 1 });
    setSlidingState({ stoneId: live.stone.id, sweeping: true });
    setLockedCamera(true);
    cameraRig.setExactPose([2.85, 3.05, -2.55], [-0.15, 0.16, -8.55], 44, 'sweep');
    return true;
  }

  if (presetName === 'score') {
    match.end = 3;
    match.maxEnds = 4;
    match.totals = { crimson: 2, gold: 2 };
    match.linescore = { crimson: [2, 0], gold: [0, 2] };
    match.hammer = 'crimson';
    match.delivered = { crimson: 5, gold: 5 };
    match.shotsInEnd = 10;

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

    setSlidingState({ stoneId: null, sweeping: false });
    setLockedCamera(true);
    cameraRig.setExactPose([0.0, 8.65, -7.25], [0.0, 0.0, -10.55], 40, 'score');
    return true;
  }

  return false;
}
