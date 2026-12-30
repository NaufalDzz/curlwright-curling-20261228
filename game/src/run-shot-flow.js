/**
 * Shot lifecycle helpers: launching stones, resolving Free Guard Zone checks,
 * logging shot telemetry, advancing ends, and decaying particles/callouts.
 */

import { MATCH_RULES, SHEET, TEAM_AI, TEAM_PLAYER } from './define-constants.js';
import { createStone, resetEndStones } from './create-game-state.js';
import { clearMeltGrid } from './pebble-melt-grid.js';
import { weightToSpeed } from './step-physics.js';
import { checkFreeGuardZone, isInFreeGuardZone } from './resolve-collisions.js';
import { commitEndScore } from './evaluate-house.js';

export function snapshotGuards(state) {
  for (const s of state.stones) s.wasGuard = isInFreeGuardZone(s);
  state.snapshotBeforeShot = {
    stones: state.stones.filter((s) => s.active).map((s) => ({ ...s })),
  };
}

export function launchStone(state, team, angle, weight, spin, sweepInit = 0) {
  snapshotGuards(state);
  const speed = weightToSpeed(weight);
  const startY = state.powerPlayActive ? (spin > 0 ? -52 : 52) : 0;
  const stone = createStone({
    id: state.nextStoneId,
    team,
    x: SHEET.releaseX,
    y: startY,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    spin,
  });
  state.nextStoneId += 1;
  state.stones.push(stone);
  state.movingStoneId = stone.id;
  state.stonesThrown[team] += 1;
  state.stonesInEnd += 1;
  state.sweepLevel = sweepInit;
  state.phase = 'slide';
  state.shotMetrics = { peakMeltBoost: 0, peakCurlDelta: 0, hitCount: 0, removedEnemyCount: 0, sweptFrames: 0 };
}

export function finishShot(state, audio) {
  checkFreeGuardZone(state);
  const team = state.turn;
  const shotNum = state.shotLog.length + 1;
  const activeTeamRocks = state.stones.filter((s) => s.active && s.team === team);
  const distBest = Math.min(...activeTeamRocks.map((s) => Math.hypot(s.x - SHEET.teeX, s.y)), 180);
  const accuracyPct = Math.round(
    Math.max(58, Math.min(98, 98 - distBest * 0.22 + (state.shotMetrics.hitCount > 0 ? 8 : 0))),
  );
  state.shotLog.push({
    n: shotNum,
    team,
    end: state.end,
    label: state.shotMetrics.hitCount > 0 ? 'Take-out' : 'Draw',
    accuracyPct,
    curlDeltaDeg: Math.round(state.shotMetrics.peakCurlDelta * 0.24 * 10) / 10,
    meltPct: state.shotMetrics.peakMeltBoost,
    impactScore: accuracyPct + state.shotMetrics.hitCount * 10,
  });

  state.movingStoneId = null;
  state.sweepLevel = 0;

  if (state.stonesThrown[0] >= MATCH_RULES.stonesPerTeam && state.stonesThrown[1] >= MATCH_RULES.stonesPerTeam) {
    const res = commitEndScore(state);
    audio.playEndHorn(res.house.scoringTeam === TEAM_PLAYER);
    if (res.matchOver) {
      state.mode = 'debrief';
    } else {
      clearMeltGrid(state.meltGrid);
      state.turn = state.hammer === TEAM_PLAYER ? TEAM_AI : TEAM_PLAYER;
      resetEndStones(state);
    }
    return;
  }

  state.turn = 1 - state.turn;
  state.phase = state.turn === TEAM_PLAYER ? 'aim' : 'ai-think';
  state.aiTimer = 0.7;
}

export function updateEffects(state, dt) {
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.callouts.length - 1; i >= 0; i -= 1) {
    state.callouts[i].life -= dt;
    if (state.callouts[i].life <= 0) state.callouts.splice(i, 1);
  }
}
