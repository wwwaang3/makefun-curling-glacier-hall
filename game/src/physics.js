import { PHYSICS, SHEET, STONE } from './config.js';

export function createStoneState(id, team, x, z, vx = 0, vz = 0, turn = 1) {
  return {
    id,
    team,
    x,
    z,
    vx,
    vz,
    turn: turn >= 0 ? 1 : -1,
    angle: 0,
    omega: 0,
    active: true,
    inPlay: true,
    crossedFarHog: z < SHEET.farHogZ,
    sweepHeat: 0,
    isDelivered: false,
    removedReason: null,
  };
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vz);
}

export function isInsideHouse(x, z) {
  return Math.hypot(x, z - SHEET.teeZ) <= SHEET.houseOuterR + STONE.radius;
}

export function isInFreeGuardZone(stone) {
  if (!stone.inPlay || !stone.active) return false;
  if (stone.z >= SHEET.farHogZ || stone.z <= SHEET.teeZ) return false;
  return !isInsideHouse(stone.x, stone.z);
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x, stone.z - SHEET.teeZ);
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
      const overlap = minDist - dist;

      // Separate equally for identical granite stones.
      const push = overlap * 0.5 + 0.0002;
      a.x -= nx * push;
      a.z -= nz * push;
      b.x += nx * push;
      b.z += nz * push;

      const rvx = b.vx - a.vx;
      const rvz = b.vz - a.vz;
      const relNormal = rvx * nx + rvz * nz;
      if (relNormal >= 0) continue;

      const impulse = (-(1 + STONE.restitution) * relNormal) * 0.5;
      a.vx -= impulse * nx;
      a.vz -= impulse * nz;
      b.vx += impulse * nx;
      b.vz += impulse * nz;

      // Tangential rub imparts minor angular kick and natural hit-and-roll feel.
      const tx = -nz;
      const tz = nx;
      const relTan = rvx * tx + rvz * tz;
      const tanTransfer = relTan * STONE.collisionSpinTransfer * 0.25;
      a.vx += tanTransfer * tx;
      a.vz += tanTransfer * tz;
      b.vx -= tanTransfer * tx;
      b.vz -= tanTransfer * tz;

      const spinKick = relTan * 0.65;
      a.omega -= spinKick;
      b.omega += spinKick;
      if (Math.abs(a.omega) > 0.25) a.turn = a.omega >= 0 ? 1 : -1;
      if (Math.abs(b.omega) > 0.25) b.turn = b.omega >= 0 ? 1 : -1;

      if (onCollision) {
        onCollision({
          a,
          b,
          x: (a.x + b.x) * 0.5,
          z: (a.z + b.z) * 0.5,
          impact: Math.abs(relNormal),
        });
      }
    }
  }
}

export function stepCurlingPhysics(stones, dt, sweepState, callbacks = {}) {
  let anyMoving = false;
  const activeSweepId = sweepState?.stoneId ?? null;
  const sweepingNow = Boolean(sweepState?.active);

  for (const s of stones) {
    if (!s.active) continue;

    if (s.id === activeSweepId && sweepingNow && stoneSpeed(s) > PHYSICS.stopSpeed * 2 && s.z < SHEET.nearHogZ && s.z > SHEET.backZ) {
      s.sweepHeat = Math.min(1, s.sweepHeat + PHYSICS.heatRiseRate * dt);
    } else {
      s.sweepHeat = Math.max(0, s.sweepHeat - PHYSICS.heatDecayRate * dt);
    }

    const speed = stoneSpeed(s);
    if (speed <= PHYSICS.stopSpeed) {
      if (speed > 0) {
        s.vx = 0;
        s.vz = 0;
        s.omega = 0;
      }
      continue;
    }

    anyMoving = true;
    const hx = s.vx / speed;
    const hz = s.vz / speed;
    // Right-hand lateral vector perpendicular to travel direction (when going toward -Z, this is +X).
    const rx = -hz;
    const rz = hx;

    const dragFactor = 1 - s.sweepHeat * PHYSICS.sweepDragReduction;
    const dragDecel = (PHYSICS.baseDrag + PHYSICS.viscousDrag * speed) * dragFactor;
    const nextSpeed = Math.max(0, speed - dragDecel * dt);

    const curlFactor = 1 - s.sweepHeat * PHYSICS.sweepCurlReduction;
    const curlAccel =
      s.turn *
      PHYSICS.curlBase *
      curlFactor *
      (1 / (PHYSICS.curlSpeedBias + speed * PHYSICS.curlSpeedSlope));

    let nvx = hx * nextSpeed + rx * curlAccel * dt;
    let nvz = hz * nextSpeed + rz * curlAccel * dt;
    const reNorm = Math.hypot(nvx, nvz);
    if (reNorm > 0.001 && reNorm > nextSpeed) {
      const cap = nextSpeed / reNorm;
      nvx *= cap;
      nvz *= cap;
    }

    s.vx = nvx;
    s.vz = nvz;
    s.x += s.vx * dt;
    s.z += s.vz * dt;

    s.omega = s.turn * PHYSICS.spinVisualScale * (0.45 + 0.55 * (nextSpeed / PHYSICS.maxLaunchSpeed));
    s.angle += s.omega * dt;

    if (s.z <= SHEET.farHogZ - STONE.radius) {
      s.crossedFarHog = true;
    }

    if (Math.abs(s.x) > SHEET.halfWidth - STONE.radius * 0.92) {
      s.active = false;
      s.inPlay = false;
      s.vx = 0;
      s.vz = 0;
      s.removedReason = 'side-board';
      callbacks.onOutOfPlay?.(s);
      continue;
    }

    if (s.z < SHEET.backZ - STONE.radius) {
      s.active = false;
      s.inPlay = false;
      s.vx = 0;
      s.vz = 0;
      s.removedReason = 'back-line';
      callbacks.onOutOfPlay?.(s);
    }
  }

  resolveStoneCollisions(stones, callbacks.onCollision);

  // Post-collision velocity check keeps simulation crisp and responsive.
  for (const s of stones) {
    if (s.active && stoneSpeed(s) > PHYSICS.stopSpeed) {
      anyMoving = true;
    }
  }

  return anyMoving;
}

export function enforcePostShotRules(stones, preShotFgzIds, shotNumberInEnd) {
  const removed = [];
  for (const s of stones) {
    if (!s.active) continue;
    if (s.isDelivered && !s.crossedFarHog) {
      s.active = false;
      s.inPlay = false;
      s.removedReason = 'hog-line';
      removed.push(s);
    }
  }

  // Free Guard Zone violation check: early stones outside house cannot be knocked out.
  let fgzRestored = false;
  if (shotNumberInEnd <= 4 && preShotFgzIds?.size) {
    for (const [id, snapshot] of preShotFgzIds.entries()) {
      const target = stones.find((st) => st.id === id);
      if (target && !target.active && target.removedReason !== 'hog-line') {
        target.active = true;
        target.inPlay = true;
        target.x = snapshot.x;
        target.z = snapshot.z;
        target.vx = 0;
        target.vz = 0;
        target.angle = snapshot.angle;
        target.removedReason = null;
        fgzRestored = true;
      }
    }
  }

  return { removed, fgzRestored };
}

export function cloneStonesForSim(stones) {
  return stones.map((s) => ({
    ...s,
    vx: 0,
    vz: 0,
    omega: 0,
    sweepHeat: 0,
  }));
}

export function predictTrajectory(existingStones, aimAngle, speed, turn, sweepLevel = 0, sampleEvery = 4) {
  const ghostId = '__preview__';
  const vx = Math.sin(aimAngle) * speed;
  const vz = -Math.cos(aimAngle) * speed;
  const simStones = cloneStonesForSim(existingStones.filter((s) => s.active));
  const ghost = createStoneState(ghostId, 'crimson', 0, SHEET.releaseZ, vx, vz, turn);
  ghost.isDelivered = true;
  simStones.push(ghost);

  const points = [{ x: ghost.x, z: ghost.z }];
  let hitStoneId = null;
  let hitPoint = null;
  const maxSteps = Math.round(PHYSICS.maxSimSeconds / PHYSICS.fixedDt);

  for (let step = 1; step <= maxSteps; step++) {
    const moving = stepCurlingPhysics(
      simStones,
      PHYSICS.fixedDt,
      sweepLevel > 0 ? { stoneId: ghostId, active: true } : null,
      {
        onCollision: (ev) => {
          if (!hitStoneId && (ev.a.id === ghostId || ev.b.id === ghostId)) {
            hitStoneId = ev.a.id === ghostId ? ev.b.id : ev.a.id;
            hitPoint = { x: ev.x, z: ev.z };
          }
        },
      }
    );

    if (step % sampleEvery === 0) {
      points.push({ x: ghost.x, z: ghost.z });
    }
    if (hitStoneId && step > 10) {
      // Stop preview slightly after impact so contact point reads cleanly.
      break;
    }
    if (!moving || !ghost.active) break;
  }

  return {
    points,
    endX: ghost.x,
    endZ: ghost.z,
    activeAtEnd: ghost.active && ghost.crossedFarHog,
    hitStoneId,
    hitPoint,
    stonesAfter: simStones,
  };
}
