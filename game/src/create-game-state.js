/**
 * Pure game state factory for matches, ends, stones, melt grid, and overlays.
 */

import { MATCH_RULES, SHEET, TEAM_AI, TEAM_PLAYER } from './define-constants.js';
import { getRinkByIndex } from './define-rinks.js';
import { createMeltGrid } from './pebble-melt-grid.js';
import { createRng } from './seed-random.js';

export function createStone({ id, team, x, y, vx = 0, vy = 0, spin = 1, active = true }) {
  return {
    id,
    team,
    x,
    y,
    vx,
    vy,
    spin, // +1 In-Turn, -1 Out-Turn
    angle: spin > 0 ? 0.25 : -0.25,
    omega: 0,
    active,
    inPlay: x >= SHEET.nearHogX,
    wasGuard: false,
    sweptDistance: 0,
    meltBoostPct: 0,
    curlDeltaDeg: 0,
    trail: [],
  };
}

export function createGameState({ rinkIndex = 0, seed = 1, mode = 'play' } = {}) {
  const rink = getRinkByIndex(rinkIndex);
  return {
    mode, // 'play' | 'tactic' | 'bonspiel' | 'debrief' | 'end-summary'
    seed,
    rng: createRng(seed),
    rinkIndex,
    rink,
    end: 1,
    totalEnds: MATCH_RULES.endsPerMatch,
    extraEnd: false,
    hammer: TEAM_AI,
    scores: [0, 0],
    endHistory: [],
    turn: TEAM_PLAYER,
    phase: 'aim', // 'aim' | 'slide' | 'settle' | 'tactic' | 'end' | 'match'
    stonesThrown: [0, 0],
    stonesInEnd: 0,
    stones: [],
    nextStoneId: 1,
    movingStoneId: null,
    aimAngle: 0, // radians
    aimWeight: 0.66, // 0.35 .. 1.0
    aimSpin: MATCH_RULES.defaultSpin,
    sweepLevel: 0, // 0..1 active broom pressure
    sweepKeyDown: false,
    mouseScrubEnergy: 0,
    powerPlayActive: false,
    powerPlayUsed: [false, false],
    meltGrid: createMeltGrid(),
    choices: [],
    selectedChoice: 0,
    particles: [],
    callouts: [],
    shotLog: [],
    lastCollisionSpeed: 0,
    lastShotHighlights: [],
    fgzViolationText: '',
    aiTimer: 0,
    endTimer: 0,
    clock: 0,
    hoverRink: rinkIndex,
    muted: false,
    bonspielProgress: [
      { rinkId: 'morning-club', status: 'won', score: '5–2', medal: 'GOLD' },
      { rinkId: 'alpine-tarn', status: 'won', score: '4–2', medal: 'SILVER' },
      { rinkId: 'fresh-heavy', status: 'next', score: 'LIVE', medal: '—' },
      { rinkId: 'afternoon-frost', status: 'open', score: '—', medal: '—' },
      { rinkId: 'championship-glass', status: 'open', score: '—', medal: '—' },
      { rinkId: 'blizzard-draft', status: 'open', score: '—', medal: '—' },
    ],
    unlockedFinishes: ['aberdeen', 'amber', 'moss'],
    activeFinishId: 'aberdeen',
    snapshotBeforeShot: null,
    shotMetrics: {
      peakMeltBoost: 0,
      peakCurlDelta: 0,
      hitCount: 0,
      removedEnemyCount: 0,
      sweptFrames: 0,
    },
  };
}

export function resetEndStones(state) {
  state.stones = [];
  state.stonesThrown = [0, 0];
  state.stonesInEnd = 0;
  state.movingStoneId = null;
  state.powerPlayActive = false;
  state.fgzViolationText = '';
  state.phase = state.turn === TEAM_PLAYER ? 'aim' : 'ai-think';
  state.aiTimer = 0.55;
}

export function spawnCallout(state, x, y, text, color = '#1b2836', life = 1.6) {
  state.callouts.push({ x, y, text, color, life, maxLife: life });
}

export function spawnIceSparks(state, x, y, count, color = '#6cdfff') {
  for (let i = 0; i < count; i += 1) {
    const a = state.rng() * Math.PI * 2;
    const sp = 28 + state.rng() * 95;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.35 + state.rng() * 0.35,
      maxLife: 0.7,
      size: 1.8 + state.rng() * 2.8,
      color,
    });
  }
}

export { TEAM_AI, TEAM_PLAYER };
