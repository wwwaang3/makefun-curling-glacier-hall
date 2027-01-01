import { AI_PROFILES, MATCH, PHYSICS, SHEET, STONE, speedToWeight } from './config.js';
import { computeHouseScores } from './matchState.js';
import { distanceToButton, enforcePostShotRules, isInFreeGuardZone, isInsideHouse, predictTrajectory } from './physics.js';

function evaluateBoard(stonesAfter, aiTeam, profile) {
  const oppTeam = aiTeam === 'crimson' ? 'gold' : 'crimson';
  const result = computeHouseScores(stonesAfter);
  let score = 0;
  if (result.scoringTeam === aiTeam) score += 4.5 + result.points * 2.8;
  else if (result.scoringTeam === oppTeam) score -= 4.5 + result.points * 2.8;

  for (const s of stonesAfter) {
    if (!s.active) continue;
    const d = distanceToButton(s);
    const val = Math.max(0, 2.4 - d) * 0.75;
    if (s.team === aiTeam) score += val;
    else score -= val * 0.9;
    if (s.z > SHEET.teeZ + SHEET.houseOuterR && s.z < SHEET.farHogZ - 0.3 && Math.abs(s.x) < 0.95) {
      if (s.team === aiTeam) score += (result.scoringTeam === aiTeam ? 1.0 : 0.35) + profile.guardBias * 0.55;
    }
  }
  return score;
}

function buildCandidates(stones, aiTeam, matchState) {
  const oppTeam = aiTeam === 'crimson' ? 'gold' : 'crimson';
  const out = [];
  const oppInHouse = stones
    .filter((s) => s.active && s.team === oppTeam && isInsideHouse(s.x, s.z))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const ownInHouse = stones.filter((s) => s.active && s.team === aiTeam && isInsideHouse(s.x, s.z));

  for (const angle of [-0.085, -0.062, -0.044, -0.024, 0.024, 0.044, 0.062, 0.085]) {
    const turn = angle < 0 ? 1 : -1;
    out.push({ type: 'DRAW', aimAngle: angle, speed: 4.96, turn, sweepPlan: 0.0 });
    out.push({ type: 'DRAW', aimAngle: angle * 0.72, speed: 4.72, turn, sweepPlan: 0.6 });
  }
  if (matchState.shotsInEnd < 5 || ownInHouse.length > 0) {
    out.push({ type: 'GUARD', aimAngle: -0.056, speed: 4.35, turn: 1, sweepPlan: 0.0 });
    out.push({ type: 'GUARD', aimAngle: 0.056, speed: 4.35, turn: -1, sweepPlan: 0.0 });
  }
  for (const target of oppInHouse.slice(0, 2)) {
    const baseAngle = Math.atan2(target.x, SHEET.releaseZ - target.z);
    for (const turn of [1, -1]) {
      const off = -turn * 0.015;
      out.push({ type: 'TAKEOUT', aimAngle: Math.max(-PHYSICS.aimMaxAngle, Math.min(PHYSICS.aimMaxAngle, baseAngle + off)), speed: 6.95, turn, sweepPlan: 0.0 });
      out.push({ type: 'HIT & ROLL', aimAngle: Math.max(-PHYSICS.aimMaxAngle, Math.min(PHYSICS.aimMaxAngle, baseAngle + off * 1.15)), speed: 5.95, turn, sweepPlan: 0.0 });
    }
  }
  return out;
}

export function planAiShot(stones, aiTeam, matchState, iceWear = null, rng = Math.random) {
  const profile = AI_PROFILES.find((p) => p.id === matchState.aiProfileId) || AI_PROFILES[0];
  const candidates = buildCandidates(stones, aiTeam, matchState);
  const live = computeHouseScores(stones);
  const fgzIds = new Map(matchState.shotsInEnd < MATCH.freeGuardLimit ? stones.filter((s) => s.active && s.team !== aiTeam && isInFreeGuardZone(s)).map((s) => [s.id, { x: s.x, z: s.z, angle: s.angle }]) : []);
  let best = null;
  let bestScore = -Infinity;

  for (const cand of candidates) {
    const sim = predictTrajectory(stones, cand.aimAngle, cand.speed, cand.turn, cand.sweepPlan, 8, iceWear, 0, aiTeam, false);
    const fgzHit = fgzIds.size > 0 && enforcePostShotRules(sim.stonesAfter, fgzIds, matchState.shotsInEnd + 1, aiTeam).fgzRestored;
    let score = evaluateBoard(sim.stonesAfter, aiTeam, profile);
    if (fgzHit) score -= 12;
    if (!sim.activeAtEnd && !sim.hitStoneId) score -= 6.5;
    if (!fgzHit && (cand.type === 'TAKEOUT' || cand.type === 'HIT & ROLL')) {
      score += (live.scoringTeam && live.scoringTeam !== aiTeam ? 1.0 : 0.35) * profile.takeBias;
    } else if (cand.type === 'GUARD') {
      score += profile.guardBias * 0.85;
    } else {
      score += profile.drawBias * 0.75;
    }
    score += (rng() - 0.5) * 0.14;
    if (score > bestScore) { bestScore = score; best = cand; }
  }

  const fb = best ?? { type: 'DRAW', aimAngle: -0.055, speed: 4.86, turn: 1, sweepPlan: 0 };
  const finalSpeed = Math.max(PHYSICS.minLaunchSpeed, Math.min(PHYSICS.maxLaunchSpeed, fb.speed + (rng() - 0.5) * profile.spdJit));
  const finalAngle = Math.max(-PHYSICS.aimMaxAngle, Math.min(PHYSICS.aimMaxAngle, fb.aimAngle + (rng() - 0.5) * profile.jitter));
  return {
    type: fb.type, profile: profile.label, aimAngle: finalAngle, speed: finalSpeed,
    weight: speedToWeight(finalSpeed), turn: fb.turn,
    shouldSweep: fb.sweepPlan > profile.sweepAgg, stoneMargin: STONE.radius * 0.5,
  };
}
