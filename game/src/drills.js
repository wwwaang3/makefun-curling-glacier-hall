import { SHEET } from './config.js';
import { computeHouseScores } from './matchState.js';
import { createStoneState, distanceToButton } from './physics.js';

export const DRILLS = [
  {
    id: 'freeze', name: 'Button Freeze', goal: 'Draw within 0.42m behind guard',
    aim: -0.058, weight: 0.365, turn: 1,
    stones: () => [
      createStoneState('dg1', 'gold', -0.22, -6.15, 0, 0, 1),
      createStoneState('dg2', 'gold', 0.04, -10.75, 0, 0, -1),
    ],
    check: (stones) => {
      const mine = stones.find((s) => s.active && s.team === 'crimson');
      const d = mine ? distanceToButton(mine) : 99;
      return { pass: Boolean(mine && d <= 0.45), note: mine ? `Pin ${d.toFixed(2)}m (need ≤0.45m)` : 'Short or long' };
    },
  },
  {
    id: 'double', name: 'Double Takeout', goal: 'Remove both gold rocks from play',
    aim: -0.015, weight: 0.78, turn: 1,
    stones: () => [
      createStoneState('dg1', 'gold', -0.22, -9.95, 0, 0, 1),
      createStoneState('dg2', 'gold', 0.36, -10.22, 0, 0, -1),
    ],
    check: (stones) => {
      const left = stones.filter((s) => s.active && s.team === 'gold').length;
      return { pass: left === 0, note: left === 0 ? 'Clean double!' : `${left} gold remaining` };
    },
  },
  {
    id: 'around', name: 'Around Guard', goal: 'Curl around center guard & sit shot',
    aim: -0.095, weight: 0.38, turn: 1,
    stones: () => [
      createStoneState('dg1', 'gold', -0.05, -5.85, 0, 0, 1),
      createStoneState('dg2', 'gold', 0.48, -10.55, 0, 0, -1),
    ],
    check: (stones) => {
      const sc = computeHouseScores(stones);
      return { pass: sc.scoringTeam === 'crimson', note: sc.scoringTeam === 'crimson' ? 'Shot rock behind cover!' : 'Gold still holds shot' };
    },
  },
  {
    id: 'raise', name: 'Angle Raise', goal: 'Raise your guard into the 4 FT ring',
    aim: 0.008, weight: 0.56, turn: -1,
    stones: () => [
      createStoneState('dc1', 'crimson', 0.05, -6.55, 0, 0, 1),
      createStoneState('dg1', 'gold', 0.14, -10.45, 0, 0, -1),
    ],
    check: (stones) => {
      const sc = computeHouseScores(stones);
      const best = sc.ordered.find((s) => s.team === 'crimson');
      return { pass: Boolean(best && best.distance <= SHEET.houseFourR + 0.18), note: best ? `Raised to ${best.distance.toFixed(2)}m` : 'Missed house' };
    },
  },
  {
    id: 'inoff', name: 'In-Off Tap', goal: 'Carom off wing rock to score',
    aim: 0.048, weight: 0.58, turn: -1,
    stones: () => [
      createStoneState('dg1', 'gold', 0.88, -8.55, 0, 0, -1),
      createStoneState('dg2', 'gold', -0.45, -10.72, 0, 0, 1),
    ],
    check: (stones) => {
      const sc = computeHouseScores(stones);
      return { pass: sc.scoringTeam === 'crimson', note: sc.scoringTeam === 'crimson' ? 'Brilliant in-off!' : 'Gold holds shot' };
    },
  },
  {
    id: 'hammer', name: 'Last-Rock Hammer', goal: 'Out-count two gold rocks for +1',
    aim: -0.068, weight: 0.37, turn: 1,
    stones: () => [
      createStoneState('dg1', 'gold', 0.02, -5.95, 0, 0, 1),
      createStoneState('dg2', 'gold', -0.32, -10.12, 0, 0, 1),
      createStoneState('dg3', 'gold', 0.42, -10.68, 0, 0, -1),
    ],
    check: (stones) => {
      const sc = computeHouseScores(stones);
      return { pass: sc.scoringTeam === 'crimson', note: sc.scoringTeam === 'crimson' ? 'Clutch hammer win!' : 'Need closer than 0.32m' };
    },
  },
];

export function getDrillById(id) {
  return DRILLS.find((d) => d.id === id) || null;
}
