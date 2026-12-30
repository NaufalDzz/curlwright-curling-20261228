/**
 * House scoring, hammer advantage, win-probability estimate, and end transitions.
 */

import { MATCH_RULES, SHEET, TEAM_AI, TEAM_PLAYER } from './define-constants.js';

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.teeX, stone.y);
}

export function isStoneInHouse(stone) {
  if (!stone || !stone.active) return false;
  return distanceToButton(stone) <= SHEET.ring12 + SHEET.stoneRadius;
}

export function evaluateHouse(stones) {
  const inHouse = stones
    .filter(isStoneInHouse)
    .map((s) => ({ stone: s, dist: distanceToButton(s) }))
    .sort((a, b) => a.dist - b.dist);

  if (inHouse.length === 0) {
    return { scoringTeam: null, points: 0, ranked: [], closestDist: null };
  }

  const scoringTeam = inHouse[0].stone.team;
  let points = 0;
  for (const entry of inHouse) {
    if (entry.stone.team === scoringTeam) points += 1;
    else break;
  }
  return {
    scoringTeam,
    points,
    ranked: inHouse,
    closestDist: inHouse[0].dist,
  };
}

export function estimateWinProbability(state, stonesOverride = null, team = TEAM_PLAYER) {
  const stones = stonesOverride || state.stones;
  const house = evaluateHouse(stones);
  const scoreDiff = (state.scores[team] - state.scores[1 - team]);
  const houseDiff = house.scoringTeam === team
    ? house.points
    : (house.scoringTeam === null ? 0 : -house.points);
  const hammerBonus = state.hammer === team ? 0.65 : -0.65;
  const remainingWeight = Math.max(0.15, (state.totalEnds - state.end + 1) / state.totalEnds);
  const logit = scoreDiff * 0.55 + houseDiff * 0.48 + hammerBonus * remainingWeight;
  const prob = 1 / (1 + Math.exp(-logit));
  return Math.max(0.06, Math.min(0.95, prob));
}

export function countStonesRemaining(state, team) {
  return Math.max(0, MATCH_RULES.stonesPerTeam - state.stonesThrown[team]);
}

export function commitEndScore(state) {
  const house = evaluateHouse(state.stones);
  const endPts = [0, 0];
  if (house.scoringTeam !== null) {
    endPts[house.scoringTeam] = house.points;
    state.scores[house.scoringTeam] += house.points;
    state.hammer = 1 - house.scoringTeam;
  }
  state.endHistory.push({
    end: state.extraEnd ? 'EE' : state.end,
    red: endPts[TEAM_PLAYER],
    blue: endPts[TEAM_AI],
    hammerBefore: state.hammer === TEAM_PLAYER ? TEAM_AI : TEAM_PLAYER,
    scoringTeam: house.scoringTeam,
    points: house.points,
  });

  const finishedRegulation = state.end >= state.totalEnds;
  if (finishedRegulation && state.scores[TEAM_PLAYER] === state.scores[TEAM_AI]) {
    state.extraEnd = true;
    state.end += 1;
    state.phase = 'end';
    return { matchOver: false, extraEnd: true, house };
  }
  if (finishedRegulation || state.extraEnd) {
    state.phase = 'match';
    return { matchOver: true, extraEnd: false, house };
  }
  state.end += 1;
  state.phase = 'end';
  return { matchOver: false, extraEnd: false, house };
}
