import { MATCH, PHYSICS, SHEET, STONE } from './config.js';

export function createStoneState(id, team, x, z, vx = 0, vz = 0, turn = 1) {
  return {
    id, team, x, z, vx, vz, turn: turn >= 0 ? 1 : -1, angle: 0, omega: 0,
    active: true, inPlay: true, crossedFarHog: z < SHEET.farHogZ,
    sweepHeat: 0, steerBias: 0, isDelivered: false, removedReason: null,
  };
}

export const stoneSpeed = (s) => Math.hypot(s.vx, s.vz);
export const distanceToButton = (s) => Math.hypot(s.x, s.z - SHEET.teeZ);
export const isInsideHouse = (x, z) => Math.hypot(x, z - SHEET.teeZ) <= SHEET.houseOuterR + STONE.radius;

export function isInFreeGuardZone(s) {
  return s.inPlay && s.active && s.z < SHEET.farHogZ && s.z > SHEET.teeZ && !isInsideHouse(s.x, s.z);
}

export function resolveStoneCollisions(stones, onCollision) {
  const minDist = STONE.radius * 2;
  const minDistSq = minDist * minDist;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.active) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.active) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const distSq = dx * dx + dz * dz;
      if (distSq >= minDistSq || distSq < 1e-8) continue;

      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const nz = dz / dist;
      const push = (minDist - dist) * 0.5 + 0.0002;
      a.x -= nx * push; a.z -= nz * push;
      b.x += nx * push; b.z += nz * push;

      const rvx = b.vx - a.vx;
      const rvz = b.vz - a.vz;
      const relNormal = rvx * nx + rvz * nz;
      if (relNormal >= 0) continue;

      const impulse = (-(1 + STONE.restitution) * relNormal) * 0.5;
      a.vx -= impulse * nx; a.vz -= impulse * nz;
      b.vx += impulse * nx; b.vz += impulse * nz;

      const tx = -nz;
      const tz = nx;
      const relTan = rvx * tx + rvz * tz;
      const tanTransfer = relTan * STONE.collisionSpinTransfer * 0.25;
      a.vx += tanTransfer * tx; a.vz += tanTransfer * tz;
      b.vx -= tanTransfer * tx; b.vz -= tanTransfer * tz;

      const spinKick = relTan * 0.65;
      a.omega -= spinKick; b.omega += spinKick;
      if (Math.abs(a.omega) > 0.25) a.turn = a.omega >= 0 ? 1 : -1;
      if (Math.abs(b.omega) > 0.25) b.turn = b.omega >= 0 ? 1 : -1;

      onCollision?.({ a, b, x: (a.x + b.x) * 0.5, z: (a.z + b.z) * 0.5, impact: Math.abs(relNormal) });
    }
  }
}

export function stepCurlingPhysics(stones, dt, sweepState, callbacks = {}, iceWear = null, recordWear = false) {
  let anyMoving = false;
  const activeSweepId = sweepState?.stoneId ?? null;
  const sweepingNow = Boolean(sweepState?.active);
  const steer = Math.max(-1, Math.min(1, sweepState?.steer ?? 0));

  for (const s of stones) {
    if (!s.active) continue;
    const isSwept = s.id === activeSweepId && sweepingNow && stoneSpeed(s) > PHYSICS.stopSpeed * 2 && s.z < SHEET.nearHogZ && s.z > SHEET.backZ;
    if (isSwept) {
      s.sweepHeat = Math.min(1, s.sweepHeat + PHYSICS.heatRiseRate * dt);
      s.steerBias = steer;
    } else {
      s.sweepHeat = Math.max(0, s.sweepHeat - PHYSICS.heatDecayRate * dt);
      s.steerBias = Math.abs(s.steerBias) > 0.01 ? s.steerBias * Math.pow(0.05, dt) : 0;
    }

    const speed = stoneSpeed(s);
    if (speed <= PHYSICS.stopSpeed) {
      if (speed > 0) { s.vx = 0; s.vz = 0; s.omega = 0; }
      continue;
    }

    anyMoving = true;
    const hx = s.vx / speed;
    const hz = s.vz / speed;
    const rx = -hz;
    const rz = hx;

    const wearSample = iceWear ? iceWear.sample(s.x, s.z) : null;
    const wearVal = wearSample ? wearSample.wear : 0;
    const wearDragScale = 1 - wearVal * PHYSICS.wearDragReduction;
    const wearCurlScale = 1 + wearVal * PHYSICS.wearCurlBoost;
    const trackPull = wearSample ? -wearSample.gradX * PHYSICS.wearTrackPull * wearVal : 0;

    // Directional sweep biases drag slightly vs dual-sweeping and subtly carves left/right.
    const dualSweep = Math.abs(s.steerBias) < 0.25;
    const sweepDragRed = dualSweep ? PHYSICS.sweepDragReduction : PHYSICS.steerBiasDrag;
    const dragFactor = (1 - s.sweepHeat * sweepDragRed) * wearDragScale;
    const dragDecel = (PHYSICS.baseDrag + PHYSICS.viscousDrag * speed) * dragFactor;
    const nextSpeed = Math.max(0, speed - dragDecel * dt);

    const curlFactor = 1 - s.sweepHeat * (dualSweep ? PHYSICS.sweepCurlReduction : PHYSICS.sweepCurlReduction * 0.65);
    const curlAccel =
      s.turn * PHYSICS.curlBase * curlFactor * wearCurlScale *
      (1 / (PHYSICS.curlSpeedBias + speed * PHYSICS.curlSpeedSlope)) +
      s.steerBias * PHYSICS.steerLateralAccel * s.sweepHeat +
      trackPull;

    let nvx = hx * nextSpeed + rx * curlAccel * dt;
    let nvz = hz * nextSpeed + rz * curlAccel * dt;
    const reNorm = Math.hypot(nvx, nvz);
    if (reNorm > 0.001 && reNorm > nextSpeed) {
      const cap = nextSpeed / reNorm;
      nvx *= cap; nvz *= cap;
    }

    s.vx = nvx; s.vz = nvz;
    s.x += s.vx * dt; s.z += s.vz * dt;
    s.omega = s.turn * PHYSICS.spinVisualScale * (0.45 + 0.55 * (nextSpeed / PHYSICS.maxLaunchSpeed));
    s.angle += s.omega * dt;

    if (recordWear && iceWear && s.z < SHEET.releaseZ && s.z > SHEET.backZ - 0.5) {
      const wearRate = (0.25 + s.sweepHeat * 0.55) * dt * Math.min(1.5, speed * 0.25);
      iceWear.deposit(s.x, s.z, wearRate, s.turn, s.steerBias, s.id === activeSweepId);
    }

    if (s.z <= SHEET.farHogZ - STONE.radius) s.crossedFarHog = true;
    if (Math.abs(s.x) > SHEET.halfWidth - STONE.radius * 0.92) {
      s.active = false; s.inPlay = false; s.vx = 0; s.vz = 0; s.removedReason = 'side-board';
      callbacks.onOutOfPlay?.(s);
      continue;
    }
    if (s.z < SHEET.backZ - STONE.radius) {
      s.active = false; s.inPlay = false; s.vx = 0; s.vz = 0; s.removedReason = 'back-line';
      callbacks.onOutOfPlay?.(s);
    }
  }

  resolveStoneCollisions(stones, callbacks.onCollision);
  for (const s of stones) {
    if (s.active && stoneSpeed(s) > PHYSICS.stopSpeed) anyMoving = true;
  }
  return anyMoving;
}

// WCF 5-Rock Free Guard Zone rule: opponent guards may not be removed on stones 1–5.
export function enforcePostShotRules(stones, preShotFgzIds, shotNumberInEnd, throwingTeam) {
  const removed = [];
  for (const s of stones) {
    if (s.active && s.isDelivered && !s.crossedFarHog) {
      s.active = false; s.inPlay = false; s.removedReason = 'hog-line';
      removed.push(s);
    }
  }

  let fgzRestored = false;
  if (shotNumberInEnd <= MATCH.freeGuardLimit && preShotFgzIds?.size) {
    for (const [id, snap] of preShotFgzIds.entries()) {
      const target = stones.find((st) => st.id === id);
      if (!target || (throwingTeam && target.team === throwingTeam)) continue;
      if (!target.active && target.removedReason !== 'hog-line') {
        target.active = true; target.inPlay = true;
        target.x = snap.x; target.z = snap.z;
        target.vx = 0; target.vz = 0;
        target.angle = snap.angle; target.removedReason = null;
        fgzRestored = true;
      }
    }
  }
  return { removed, fgzRestored };
}

export function cloneStonesForSim(stones) {
  return stones.map((s) => ({ ...s, vx: 0, vz: 0, omega: 0, sweepHeat: 0, steerBias: 0 }));
}

export function predictTrajectory(existingStones, aimAngle, speed, turn, sweepLevel = 0, sampleEvery = 4, iceWear = null, steer = 0, team = 'crimson', stopOnHit = true) {
  const ghostId = '__preview__';
  const simStones = cloneStonesForSim(existingStones.filter((s) => s.active));
  const ghost = createStoneState(ghostId, team, 0, SHEET.releaseZ, Math.sin(aimAngle) * speed, -Math.cos(aimAngle) * speed, turn);
  ghost.isDelivered = true;
  simStones.push(ghost);

  const points = [{ x: ghost.x, z: ghost.z, wear: iceWear ? iceWear.sample(ghost.x, ghost.z).wear : 0 }];
  let hitStoneId = null;
  let hitPoint = null;
  let maxWear = 0;
  const maxSteps = Math.round(PHYSICS.maxSimSeconds / PHYSICS.fixedDt);

  for (let step = 1; step <= maxSteps; step++) {
    const moving = stepCurlingPhysics(
      simStones, PHYSICS.fixedDt,
      sweepLevel > 0 ? { stoneId: ghostId, active: true, steer } : null,
      {
        onCollision: (ev) => {
          if (!hitStoneId && (ev.a.id === ghostId || ev.b.id === ghostId)) {
            hitStoneId = ev.a.id === ghostId ? ev.b.id : ev.a.id;
            hitPoint = { x: ev.x, z: ev.z };
          }
        },
      },
      iceWear,
      false
    );
    if (step % sampleEvery === 0) {
      const w = iceWear ? iceWear.sample(ghost.x, ghost.z).wear : 0;
      if (w > maxWear) maxWear = w;
      points.push({ x: ghost.x, z: ghost.z, wear: w });
    }
    if (stopOnHit && hitStoneId && step > 10) break;
    if (!moving || !ghost.active) break;
  }

  return {
    points, endX: ghost.x, endZ: ghost.z, maxWear,
    activeAtEnd: ghost.active && ghost.crossedFarHog,
    hitStoneId, hitPoint, stonesAfter: simStones,
  };
}
