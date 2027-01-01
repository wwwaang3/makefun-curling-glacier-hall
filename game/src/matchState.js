import { MATCH, SHEET } from './config.js';
import { distanceToButton, isInsideHouse } from './physics.js';

export function computeHouseScores(stones) {
  const inHouse = stones
    .filter((s) => s.active && isInsideHouse(s.x, s.z))
    .map((s) => ({ id: s.id, team: s.team, x: s.x, z: s.z, distance: distanceToButton(s) }))
    .sort((a, b) => a.distance - b.distance);
  if (!inHouse.length) {
    return { scoringTeam: null, points: 0, scoringStoneIds: [], ordered: [], opponentCutDistance: null };
  }
  const winningTeam = inHouse[0].team;
  let points = 0;
  const scoringStoneIds = [];
  let opponentCutDistance = null;
  for (const entry of inHouse) {
    if (entry.team === winningTeam) {
      points += 1;
      scoringStoneIds.push(entry.id);
    } else {
      opponentCutDistance = entry.distance;
      break;
    }
  }
  return { scoringTeam: winningTeam, points, scoringStoneIds, ordered: inHouse, opponentCutDistance };
}

export class MatchState {
  constructor() {
    this.opponentMode = 'ai';
    this.aiProfileId = 'tactician';
    this.configuredEnds = MATCH.totalEnds;
    this.drillId = null;
    this.drillResult = null;
    this.reset();
  }

  reset(maxEnds = this.configuredEnds) {
    this.configuredEnds = maxEnds;
    this.end = 1;
    this.maxEnds = maxEnds;
    this.hammer = 'crimson';
    this.totals = { crimson: 0, gold: 0 };
    this.linescore = { crimson: [], gold: [] };
    this.delivered = { crimson: 0, gold: 0 };
    this.shotsInEnd = 0;
    this.phase = 'aim';
    this.winner = null;
    this.lastEndSummary = null;
    this.freeGuardWarning = false;
    this.drillId = null;
    this.drillResult = null;
  }

  get currentTeam() {
    if (this.drillId) return 'crimson';
    const firstTeam = this.hammer === 'crimson' ? 'gold' : 'crimson';
    return this.shotsInEnd % 2 === 0 ? firstTeam : this.hammer;
  }

  get stonesLeft() {
    return {
      crimson: MATCH.stonesPerTeam - this.delivered.crimson,
      gold: MATCH.stonesPerTeam - this.delivered.gold,
    };
  }

  get isFreeGuardZoneActive() {
    return !this.drillId && this.shotsInEnd < MATCH.freeGuardLimit;
  }

  get isEndComplete() {
    if (this.drillId) return this.shotsInEnd >= 1;
    return this.delivered.crimson >= MATCH.stonesPerTeam && this.delivered.gold >= MATCH.stonesPerTeam;
  }

  recordDelivery(team) {
    this.delivered[team] += 1;
    this.shotsInEnd += 1;
  }

  completeEnd(stones) {
    const result = computeHouseScores(stones);
    if (result.scoringTeam) {
      this.totals[result.scoringTeam] += result.points;
      this.linescore.crimson.push(result.scoringTeam === 'crimson' ? result.points : 0);
      this.linescore.gold.push(result.scoringTeam === 'gold' ? result.points : 0);
      this.hammer = result.scoringTeam === 'crimson' ? 'gold' : 'crimson';
    } else {
      this.linescore.crimson.push(0);
      this.linescore.gold.push(0);
    }
    this.lastEndSummary = {
      endNumber: this.end, scoringTeam: result.scoringTeam, points: result.points,
      scoringStoneIds: result.scoringStoneIds, ordered: result.ordered, nextHammer: this.hammer,
    };
    const finished = this.end >= this.maxEnds;
    const tied = this.totals.crimson === this.totals.gold;
    if (finished && !tied) {
      this.phase = 'match_over';
      this.winner = this.totals.crimson > this.totals.gold ? 'crimson' : 'gold';
    } else {
      this.phase = 'end_over';
    }
    return this.lastEndSummary;
  }

  startNextEnd() {
    if (this.phase === 'match_over') {
      this.reset(this.configuredEnds);
      return;
    }
    this.end += 1;
    if (this.end > this.maxEnds) this.maxEnds = this.end;
    this.delivered = { crimson: 0, gold: 0 };
    this.shotsInEnd = 0;
    this.phase = 'aim';
    this.lastEndSummary = null;
    this.freeGuardWarning = false;
  }

  getSnapshot(stones) {
    return {
      end: this.end, maxEnds: this.maxEnds, configuredEnds: this.configuredEnds,
      opponentMode: this.opponentMode, aiProfileId: this.aiProfileId,
      drillId: this.drillId, drillResult: this.drillResult,
      hammer: this.hammer, currentTeam: this.currentTeam,
      totals: { ...this.totals },
      linescore: { crimson: [...this.linescore.crimson], gold: [...this.linescore.gold] },
      stonesLeft: this.stonesLeft, shotsInEnd: this.shotsInEnd,
      phase: this.phase, winner: this.winner, fgzActive: this.isFreeGuardZoneActive,
      lastEndSummary: this.lastEndSummary, liveHouse: computeHouseScores(stones),
      houseTeeZ: SHEET.teeZ,
    };
  }
}
