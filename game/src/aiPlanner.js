import { PHYSICS, SHEET, STONE, speedToWeight } from './config.js';
import { computeHouseScores } from './matchState.js';
import { distanceToButton, isInsideHouse, predictTrajectory } from './physics.js';

function evaluateBoard(stonesAfter, aiTeam) {
  const oppTeam = aiTeam === 'crimson' ? 'gold' : 'crimson';
  const result = computeHouseScores(stonesAfter);
  let score = 0;

  if (result.scoringTeam === aiTeam) {
    score += 4.5 + result.points * 2.8;
  } else if (result.scoringTeam === oppTeam) {
    score -= 4.5 + result.points * 2.8;
  }

  for (const s of stonesAfter) {
    if (!s.active) continue;
    const d = distanceToButton(s);
    const value = Math.max(0, 2.4 - d) * 0.75;
    if (s.team === aiTeam) score += value;
    else score -= value * 0.9;

    // Slight reward for center guards when protecting our button stone.
    if (s.z > SHEET.teeZ + SHEET.houseOuterR && s.z < SHEET.farHogZ - 0.3 && Math.abs(s.x) < 0.95) {
      if (s.team === aiTeam && result.scoringTeam === aiTeam) score += 0.95;
    }
  }

  return score;
}

function buildCandidates(stones, aiTeam, matchState) {
  const oppTeam = aiTeam === 'crimson' ? 'gold' : 'crimson';
  const candidates = [];
  const oppInHouse = stones
    .filter((s) => s.active && s.team === oppTeam && isInsideHouse(s.x, s.z))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));

  const ownInHouse = stones
    .filter((s) => s.active && s.team === aiTeam && isInsideHouse(s.x, s.z))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));

  // Center draw variations with both turns.
  const drawAngles = [-0.085, -0.062, -0.044, -0.024, 0.024, 0.044, 0.062, 0.085];
  for (const angle of drawAngles) {
    const turn = angle < 0 ? 1 : -1;
    candidates.push({ type: 'DRAW', aimAngle: angle, speed: 4.96, turn, sweepPlan: 0.0 });
    candidates.push({ type: 'DRAW', aimAngle: angle * 0.72, speed: 4.72, turn, sweepPlan: 0.6 });
  }

  // Early guard placement when holding hammer or sitting shot.
  if (matchState.shotsInEnd < 4 || ownInHouse.length > 0) {
    candidates.push({ type: 'GUARD', aimAngle: -0.058, speed: 4.35, turn: 1, sweepPlan: 0.0 });
    candidates.push({ type: 'GUARD', aimAngle: 0.058, speed: 4.35, turn: -1, sweepPlan: 0.0 });
  }

  // Direct takeout angles aiming toward each opponent stone inside the house.
  for (const target of oppInHouse.slice(0, 2)) {
    const dz = SHEET.releaseZ - target.z;
    const baseAngle = Math.atan2(target.x, dz);
    for (const turn of [1, -1]) {
      const offset = -turn * 0.015;
      candidates.push({
        type: 'TAKEOUT',
        aimAngle: Math.max(-PHYSICS.aimMaxAngle, Math.min(PHYSICS.aimMaxAngle, baseAngle + offset)),
        speed: 6.95,
        turn,
        sweepPlan: 0.0,
      });
      candidates.push({
        type: 'HIT & ROLL',
        aimAngle: Math.max(-PHYSICS.aimMaxAngle, Math.min(PHYSICS.aimMaxAngle, baseAngle + offset * 1.15)),
        speed: 5.95,
        turn,
        sweepPlan: 0.0,
      });
    }
  }

  return candidates;
}

export function planAiShot(stones, aiTeam, matchState, rng = Math.random) {
  const candidates = buildCandidates(stones, aiTeam, matchState);
  let best = null;
  let bestScore = -Infinity;

  for (const cand of candidates) {
    const sim = predictTrajectory(stones, cand.aimAngle, cand.speed, cand.turn, cand.sweepPlan, 8);
    let score = evaluateBoard(sim.stonesAfter, aiTeam);

    // Avoid wasting early guards or dumping stones short of far hog line.
    if (!sim.activeAtEnd && !sim.hitStoneId) {
      score -= 6.5;
    }

    // Encourage exciting takeout play when opponent sits closer to the pin.
    const live = computeHouseScores(stones);
    if (live.scoringTeam && live.scoringTeam !== aiTeam && (cand.type === 'TAKEOUT' || cand.type === 'HIT & ROLL')) {
      score += 0.55;
    }

    // Tiny tie-break jitter keeps games varied without making poor decisions.
    score += (rng() - 0.5) * 0.14;

    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  const fallback = best ?? {
    type: 'DRAW',
    aimAngle: -0.055,
    speed: 4.86,
    turn: 1,
    sweepPlan: 0,
  };

  // Very mild human-like execution jitter scaled down for skilled play.
  const aimJitter = (rng() - 0.5) * 0.004;
  const speedJitter = (rng() - 0.5) * 0.04;
  const finalSpeed = Math.max(PHYSICS.minLaunchSpeed, Math.min(PHYSICS.maxLaunchSpeed, fallback.speed + speedJitter));
  const finalAngle = Math.max(-PHYSICS.aimMaxAngle, Math.min(PHYSICS.aimMaxAngle, fallback.aimAngle + aimJitter));

  return {
    type: fallback.type,
    aimAngle: finalAngle,
    speed: finalSpeed,
    weight: speedToWeight(finalSpeed),
    turn: fallback.turn,
    shouldSweep: fallback.sweepPlan > 0.25,
    stoneMargin: STONE.radius * 0.5,
  };
}
