/**
 * Authentic top-down curling physics: asymmetric drag, late angular curl,
 * persistent melt-track speed boost & groove pull, and outdoor crosswind.
 */

import { MATCH_RULES, SHEET } from './define-constants.js';
import { carveMeltTrack, coolMeltHeat, sampleMelt } from './pebble-melt-grid.js';

export function weightToSpeed(weight) {
  const w = Math.max(MATCH_RULES.minWeight, Math.min(MATCH_RULES.maxWeight, weight));
  return MATCH_RULES.minSpeed + (w - MATCH_RULES.minWeight) / (MATCH_RULES.maxWeight - MATCH_RULES.minWeight) * (MATCH_RULES.maxSpeed - MATCH_RULES.minSpeed);
}

export function stepStones(state, dt, { carve = true, recordTrail = true } = {}) {
  const rink = state.rink;
  const grid = state.meltGrid;
  let anyMoving = false;
  let leadSpeed = 0;

  for (const s of state.stones) {
    if (!s.active) continue;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed < MATCH_RULES.stopSpeed) {
      s.vx = 0;
      s.vy = 0;
      s.omega *= 0.8;
      continue;
    }
    anyMoving = true;

    const ux = s.vx / speed;
    const uy = s.vy / speed;
    const isSweptStone = s.id === state.movingStoneId;
    const activeSweep = isSweptStone && s.x >= SHEET.releaseX && s.x <= SHEET.teeX + 125
      ? state.sweepLevel
      : 0;

    if (carve && activeSweep > 0.04) {
      const aheadX = s.x + ux * (SHEET.stoneRadius + 16);
      const aheadY = s.y + uy * (SHEET.stoneRadius + 16);
      carveMeltTrack(grid, aheadX, aheadY, s.vx, s.vy, activeSweep, rink.meltSensitivity);
      s.sweptDistance += speed * dt * activeSweep;
    }

    const meltSample = sampleMelt(grid, s.x, s.y);
    const localMelt = Math.min(1, meltSample.melt + activeSweep * 0.22);

    // Melt grooves visibly cut friction and pull the stone slightly along the carved channel.
    const dragBase = 112 * rink.dragScale;
    const dragMeltCut = 1 - localMelt * 0.34 - activeSweep * 0.14;
    const speedLowBoost = 0.82 + 0.32 * (1 - Math.min(1, speed / 460));
    const decel = Math.max(42, dragBase * dragMeltCut * speedLowBoost);

    const nextSpeed = Math.max(0, speed - decel * dt);

    // Authentic late curl: lateral acceleration grows stronger as the stone slows down.
    const slowFactor = Math.max(0.28, 1.38 - speed / 410);
    const meltCurlScale = 1 - localMelt * 0.38 - activeSweep * 0.16;
    const curlAccel = s.spin * 64 * rink.curlIndex * rink.pebbleBite * slowFactor * meltCurlScale;

    // Channel pull toward deeper melted groove centerline.
    const channelPull = meltSample.gradY * 86 * meltSample.melt;
    const windAccel = s.x > SHEET.nearHogX ? rink.windDrift * 1.15 : 0;

    const perpX = -uy;
    const perpY = ux;
    s.vx = ux * nextSpeed + perpX * curlAccel * dt;
    s.vy = uy * nextSpeed + (perpY * curlAccel + channelPull + windAccel) * dt;

    // Re-normalize speed to keep energy purely governed by drag decel.
    const corrSpeed = Math.hypot(s.vx, s.vy) || 1;
    s.vx = (s.vx / corrSpeed) * nextSpeed;
    s.vy = (s.vy / corrSpeed) * nextSpeed;

    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += (s.spin * (1.2 + (speed / 500) * 2.1) + s.omega) * dt;
    s.omega *= Math.exp(-dt * 1.8);

    if (s.x >= SHEET.nearHogX) s.inPlay = true;

    const boostPct = Math.round((1 - dragMeltCut) * 100);
    const curlDelta = (localMelt * 0.38 + activeSweep * 0.16) * 100;
    s.meltBoostPct = Math.max(s.meltBoostPct, boostPct);
    if (isSweptStone && boostPct > state.shotMetrics.peakMeltBoost) {
      state.shotMetrics.peakMeltBoost = boostPct;
    }
    if (isSweptStone && curlDelta > state.shotMetrics.peakCurlDelta) {
      state.shotMetrics.peakCurlDelta = curlDelta;
      s.curlDeltaDeg = Math.round(curlDelta * 0.24 * 10) / 10;
    }
    if (isSweptStone && activeSweep > 0.1) state.shotMetrics.sweptFrames += 1;
    if (nextSpeed > leadSpeed) leadSpeed = nextSpeed;

    if (recordTrail && (s.trail.length === 0 || Math.hypot(s.x - s.trail[s.trail.length - 1].x, s.y - s.trail[s.trail.length - 1].y) > 7)) {
      s.trail.push({ x: s.x, y: s.y, melt: localMelt, sweep: activeSweep });
      if (s.trail.length > 90) s.trail.shift();
    }

    // Out-of-bounds removal (sideboards or past back line)
    if (
      Math.abs(s.y) > SHEET.halfWidth - SHEET.stoneRadius + 6 ||
      s.x > SHEET.backX + SHEET.stoneRadius + 8 ||
      (s.inPlay && s.x < SHEET.nearHogX - 40)
    ) {
      s.active = false;
      s.vx = 0;
      s.vy = 0;
    }
  }

  if (carve) coolMeltHeat(grid, dt);
  return { anyMoving, leadSpeed };
}

export function getTeamDisplayName(team) {
  return team === 0 ? 'CRIMSON' : 'NAVY';
}
