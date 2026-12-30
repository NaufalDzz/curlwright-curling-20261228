/**
 * Elastic granite-on-granite collisions, double take-out detection,
 * and Free Guard Zone protection for the first stones of an end.
 */

import { MATCH_RULES, SHEET } from './define-constants.js';
import { spawnCallout, spawnIceSparks } from './create-game-state.js';

export function isInFreeGuardZone(stone) {
  if (!stone || !stone.active) return false;
  if (stone.x < SHEET.fgzMinX || stone.x > SHEET.teeX) return false;
  const distToPin = Math.hypot(stone.x - SHEET.teeX, stone.y);
  return distToPin > SHEET.ring12 + SHEET.stoneRadius * 0.65;
}

export function resolveStoneCollisions(state, onImpact) {
  const stones = state.stones;
  const minDist = SHEET.stoneRadius * 2;
  let impacts = 0;

  for (let i = 0; i < stones.length; i += 1) {
    const a = stones[i];
    if (!a.active) continue;
    for (let j = i + 1; j < stones.length; j += 1) {
      const b = stones[j];
      if (!b.active) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 0 || dist >= minDist) continue;

      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = (minDist - dist) * 0.505;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;

      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const relNormal = rvx * nx + rvy * ny;
      if (relNormal >= 0) continue;

      const impulse = -(1 + MATCH_RULES.restitution) * relNormal * 0.5;
      a.vx -= impulse * nx;
      a.vy -= impulse * ny;
      b.vx += impulse * nx;
      b.vy += impulse * ny;

      // Subtle gear-effect spin transfer on hit-and-roll
      const tangX = -ny;
      const tangY = nx;
      const tangRel = rvx * tangX + rvy * tangY;
      a.omega += tangRel * 0.008;
      b.omega -= tangRel * 0.008;

      const impactSpeed = Math.abs(relNormal);
      impacts += 1;
      state.lastCollisionSpeed = impactSpeed;
      state.shotMetrics.hitCount += 1;

      const cx = (a.x + b.x) * 0.5;
      const cy = (a.y + b.y) * 0.5;
      spawnIceSparks(state, cx, cy, impactSpeed > 180 ? 12 : 6, '#f6e7c2');
      if (typeof onImpact === 'function') onImpact(impactSpeed);
    }
  }
  return impacts;
}

export function checkFreeGuardZone(state) {
  if (!state.snapshotBeforeShot) return false;
  if (state.stonesInEnd > MATCH_RULES.fgzProtectedStones) return false;

  const snap = state.snapshotBeforeShot;
  const shootingTeam = state.turn;
  let violated = false;

  for (const prev of snap.stones) {
    if (prev.team === shootingTeam || !prev.wasGuard) continue;
    const curr = state.stones.find((s) => s.id === prev.id);
    if (!curr || !curr.active) {
      violated = true;
      break;
    }
  }

  if (violated) {
    // Restore protected guards and remove the offending thrown stone.
    const shooterId = state.movingStoneId;
    state.stones = snap.stones.map((p) => ({
      ...p,
      trail: [],
      vx: 0,
      vy: 0,
      active: true,
    }));
    const thrown = state.stones.find((s) => s.id === shooterId);
    if (thrown) thrown.active = false;
    state.fgzViolationText = 'FREE GUARD ZONE — STONE RESTORED';
    spawnCallout(state, SHEET.teeX - 180, -120, 'FREE GUARD RESTORED!', '#b8322a', 2.0);
  }
  return violated;
}
