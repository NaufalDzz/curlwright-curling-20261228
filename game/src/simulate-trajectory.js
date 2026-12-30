/**
 * Fast deterministic rollout preview using the real melt grid & curl physics.
 */

import { MATCH_RULES, SHEET } from './define-constants.js';
import { stepStones, weightToSpeed } from './step-physics.js';
import { resolveStoneCollisions } from './resolve-collisions.js';
import { createStone } from './create-game-state.js';

export function simulateShotPreview(state, { angle, weight, spin, sweep = 0.25, maxSteps = 520 }) {
  const startX = SHEET.releaseX;
  const startY = state.powerPlayActive ? (spin > 0 ? -52 : 52) : 0;
  const speed = weightToSpeed(weight);

  const cloneStones = state.stones
    .filter((s) => s.active)
    .map((s) => ({ ...s, vx: 0, vy: 0, trail: [] }));

  const probe = createStone({
    id: 9999,
    team: state.turn,
    x: startX,
    y: startY,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    spin,
  });
  cloneStones.push(probe);

  const ghost = {
    rink: state.rink,
    meltGrid: state.meltGrid,
    stones: cloneStones,
    movingStoneId: 9999,
    sweepLevel: sweep,
    particles: [],
    callouts: [],
    rng: () => 0.5,
    shotMetrics: { peakMeltBoost: 0, peakCurlDelta: 0, hitCount: 0, sweptFrames: 0 },
  };

  const points = [{ x: probe.x, y: probe.y }];
  const dt = MATCH_RULES.fixedDt * 2;
  let firstHit = null;

  for (let i = 0; i < maxSteps; i += 1) {
    const res = stepStones(ghost, dt, { carve: false, recordTrail: false });
    const hits = resolveStoneCollisions(ghost);
    if (hits > 0 && !firstHit) firstHit = { x: probe.x, y: probe.y };
    if (i % 3 === 0) points.push({ x: probe.x, y: probe.y });
    if (!res.anyMoving || !probe.active) break;
  }

  points.push({ x: probe.x, y: probe.y });
  return {
    points,
    finalX: probe.x,
    finalY: probe.y,
    active: probe.active,
    meltBoostPct: ghost.shotMetrics.peakMeltBoost,
    curlDeltaDeg: Math.round(ghost.shotMetrics.peakCurlDelta * 0.24 * 10) / 10,
    firstHit,
    stonesAfter: cloneStones,
  };
}
