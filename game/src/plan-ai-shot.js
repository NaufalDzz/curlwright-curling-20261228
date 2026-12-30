/**
 * AI Skip shot planner honoring Guarder, Hitter, and Precision Drawer personalities.
 */

import { MATCH_RULES, SHEET, TEAM_AI, TEAM_PLAYER } from './define-constants.js';
import { getSkip } from './define-skips.js';
import { evaluateHouse } from './evaluate-house.js';
import { simulateShotPreview } from './simulate-trajectory.js';

export function planAiShot(state) {
  const skip = getSkip(state.rink.skipId);
  const candidates = [];
  const fgzLocked = state.stonesInEnd < MATCH_RULES.fgzProtectedStones;

  const playerRocks = state.stones
    .filter((s) => s.active && s.team === TEAM_PLAYER && Math.hypot(s.x - SHEET.teeX, s.y) <= SHEET.ring12 + 24)
    .sort((a, b) => Math.hypot(a.x - SHEET.teeX, a.y) - Math.hypot(b.x - SHEET.teeX, b.y));

  // Draw options around the button
  const drawTargets = [
    { angle: -0.09, weight: 0.66, spin: 1, sweep: 0.4 },
    { angle: 0.09, weight: 0.66, spin: -1, sweep: 0.45 },
    { angle: -0.06, weight: 0.64, spin: 1, sweep: 0.65 },
    { angle: 0.05, weight: 0.69, spin: -1, sweep: 0.25 },
  ];
  for (const c of drawTargets) candidates.push({ ...c, kind: 'draw' });

  // Guard options
  if (skip.guardBias > 0.35 && state.stonesInEnd < 6) {
    candidates.push({ angle: -0.1, weight: 0.54, spin: 1, sweep: 0.2, kind: 'guard' });
    candidates.push({ angle: 0.1, weight: 0.55, spin: -1, sweep: 0.2, kind: 'guard' });
  }

  // Take-out options against player rocks inside house (respect FGZ!)
  if (playerRocks.length > 0 && !fgzLocked) {
    const t = playerRocks[0];
    const baseAngle = Math.atan2(t.y, t.x - SHEET.releaseX);
    candidates.push({ angle: baseAngle - 0.035, weight: 0.89, spin: 1, sweep: 0.55, kind: 'hit' });
    candidates.push({ angle: baseAngle + 0.035, weight: 0.91, spin: -1, sweep: 0.55, kind: 'hit' });
    candidates.push({ angle: baseAngle, weight: 0.95, spin: 1, sweep: 0.3, kind: 'hit' });
  }

  let best = candidates[0];
  let bestScore = -999;

  for (const cand of candidates) {
    const sim = simulateShotPreview(state, { ...cand, maxSteps: 400 });
    const house = evaluateHouse(sim.stonesAfter);
    let score = 0;
    if (house.scoringTeam === TEAM_AI) score += 2.2 * house.points;
    else if (house.scoringTeam === TEAM_PLAYER) score -= 2.0 * house.points;

    if (cand.kind === 'guard') score += skip.guardBias * 1.1;
    if (cand.kind === 'hit') score += skip.takeoutBias * 1.35;
    if (cand.kind === 'draw' && sim.active) {
      const d = Math.hypot(sim.finalX - SHEET.teeX, sim.finalY);
      score += Math.max(0, 1.5 - d / 110);
    }
    if (sim.meltBoostPct > 8) score += 0.35;

    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  // Deterministic seeded scatter based on skip accuracy
  const spread = (1 - skip.accuracy) * 0.045;
  const weightSpread = (1 - skip.accuracy) * 0.055;
  return {
    angle: best.angle + (state.rng() * 2 - 1) * spread,
    weight: Math.max(MATCH_RULES.minWeight, Math.min(MATCH_RULES.maxWeight, best.weight + (state.rng() * 2 - 1) * weightSpread)),
    spin: best.spin,
    sweep: Math.min(1, best.sweep * skip.sweepSkill),
    kind: best.kind,
  };
}
