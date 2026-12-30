/**
 * Deterministic live scenarios for `?shot=cover`, `?shot=tactic`, `?shot=bonspiel`,
 * and `?shot=debrief`. Every scene uses real stones, physics, and carved melt tracks.
 */

import { SHEET, TEAM_AI, TEAM_PLAYER } from './define-constants.js';
import { createStone, spawnCallout, spawnIceSparks } from './create-game-state.js';
import { clearMeltGrid, stampMeltStroke } from './pebble-melt-grid.js';
import { buildSkipChoices } from './build-skip-choices.js';

function curvePoints(x0, y0, x1, y1, bend, steps = 28) {
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const mx = x0 + (x1 - x0) * t;
    const my = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * bend + (t * t) * bend * 0.25;
    pts.push({ x: mx, y: my });
  }
  return pts;
}

export function loadShotScenario(state, shotName) {
  if (!shotName) return false;
  clearMeltGrid(state.meltGrid);
  state.particles = [];
  state.callouts = [];

  if (shotName === 'cover') {
    state.mode = 'play';
    state.rinkIndex = 0;
    state.end = 4;
    state.hammer = TEAM_PLAYER;
    state.scores = [4, 3];
    state.endHistory = [
      { end: 1, red: 2, blue: 0, hammerBefore: TEAM_PLAYER, scoringTeam: TEAM_PLAYER, points: 2 },
      { end: 2, red: 0, blue: 3, hammerBefore: TEAM_AI, scoringTeam: TEAM_AI, points: 3 },
      { end: 3, red: 2, blue: 0, hammerBefore: TEAM_PLAYER, scoringTeam: TEAM_PLAYER, points: 2 },
    ];
    state.stonesThrown = [2, 1];
    state.stonesInEnd = 3;
    state.turn = TEAM_PLAYER;
    state.phase = 'slide';
    state.aimWeight = 0.72;
    state.aimSpin = 1;
    state.sweepLevel = 0.92;
    state.powerPlayActive = false;

    // Two pre-existing cooled melt grooves from earlier stones in this end
    stampMeltStroke(state.meltGrid, curvePoints(220, 82, 915, 76, 20), 0.7, 0.2);
    stampMeltStroke(state.meltGrid, curvePoints(235, -72, 895, -92, -18), 0.65, 0.18);

    // Hot fresh glowing track carved right behind the live sliding stone
    const liveArc = curvePoints(190, -18, 705, -24, -68, 36);
    stampMeltStroke(state.meltGrid, liveArc, 1.0, 0.98);

    const guardRed = createStone({ id: 1, team: TEAM_PLAYER, x: 755, y: 58, spin: 1 });
    const navyBtn = createStone({ id: 2, team: TEAM_AI, x: 962, y: 12, spin: -1 });
    const navyWing = createStone({ id: 3, team: TEAM_AI, x: 924, y: -76, spin: -1 });
    const redWing = createStone({ id: 4, team: TEAM_PLAYER, x: 998, y: 74, spin: 1 });
    const navyBack = createStone({ id: 5, team: TEAM_AI, x: 1054, y: -22, spin: -1 });

    // Hero sliding Crimson stone riding the carved molten groove around the guard!
    const hero = createStone({ id: 6, team: TEAM_PLAYER, x: 706, y: -24, vx: 215, vy: 58, spin: 1 });
    hero.meltBoostPct = 24;
    hero.curlDeltaDeg = 5.4;
    hero.trail = liveArc.map((p, i) => ({ x: p.x, y: p.y, melt: 0.4 + (i / liveArc.length) * 0.6, sweep: i > 18 ? 0.92 : 0.4 }));

    state.stones = [guardRed, navyBtn, navyWing, redWing, navyBack, hero];
    state.nextStoneId = 7;
    state.movingStoneId = hero.id;
    state.shotMetrics.peakMeltBoost = 24;
    state.shotMetrics.peakCurlDelta = 22.5;
    spawnIceSparks(state, 738, -14, 14, '#79e7ff');
    spawnCallout(state, 520, -134, 'MELT GROOVE  +24% V · -5.4° CURL', '#0a5e80', 99);
    spawnCallout(state, 962, -172, 'BENDING PAST GUARD → PIN', '#a62a22', 99);
    return true;
  }

  if (shotName === 'tactic') {
    state.mode = 'tactic';
    state.end = 4;
    state.hammer = TEAM_PLAYER;
    state.scores = [3, 4];
    state.endHistory = [
      { end: 1, red: 3, blue: 0, hammerBefore: TEAM_PLAYER, scoringTeam: TEAM_PLAYER, points: 3 },
      { end: 2, red: 0, blue: 2, hammerBefore: TEAM_AI, scoringTeam: TEAM_AI, points: 2 },
      { end: 3, red: 0, blue: 2, hammerBefore: TEAM_PLAYER, scoringTeam: TEAM_AI, points: 2 },
    ];
    state.stonesThrown = [2, 2];
    state.stonesInEnd = 4;
    state.turn = TEAM_PLAYER;
    state.phase = 'tactic';
    state.powerPlayActive = true;
    state.aimSpin = 1;
    state.aimWeight = 0.67;
    state.sweepLevel = 0.55;

    stampMeltStroke(state.meltGrid, curvePoints(220, -45, 910, 12, 34), 0.78, 0.35);
    stampMeltStroke(state.meltGrid, curvePoints(240, 48, 880, 68, -28), 0.65, 0.25);

    state.stones = [
      createStone({ id: 1, team: TEAM_AI, x: SHEET.teeX - 10, y: -14, spin: -1 }),
      createStone({ id: 2, team: TEAM_PLAYER, x: SHEET.teeX + 36, y: 42, spin: 1 }),
      createStone({ id: 3, team: TEAM_AI, x: 816, y: -62, spin: -1 }),
      createStone({ id: 4, team: TEAM_PLAYER, x: 862, y: 78, spin: 1 }),
      createStone({ id: 5, team: TEAM_AI, x: 1032, y: -48, spin: 1 }),
    ];
    state.nextStoneId = 6;
    state.choices = buildSkipChoices(state);
    state.selectedChoice = state.choices.reduce((best, c, i, arr) => (c.winPct > arr[best].winPct ? i : best), 0);
    return true;
  }

  if (shotName === 'bonspiel') {
    state.mode = 'bonspiel';
    state.rinkIndex = 2;
    state.end = 3;
    state.scores = [5, 2];
    return true;
  }

  if (shotName === 'debrief') {
    state.mode = 'debrief';
    state.rinkIndex = 0;
    state.end = 4;
    state.hammer = TEAM_PLAYER;
    state.scores = [7, 3];
    state.endHistory = [
      { end: 1, red: 2, blue: 0, hammerBefore: TEAM_PLAYER, scoringTeam: TEAM_PLAYER, points: 2 },
      { end: 2, red: 0, blue: 3, hammerBefore: TEAM_AI, scoringTeam: TEAM_AI, points: 3 },
      { end: 3, red: 3, blue: 0, hammerBefore: TEAM_PLAYER, scoringTeam: TEAM_PLAYER, points: 3 },
      { end: 4, red: 2, blue: 0, hammerBefore: TEAM_PLAYER, scoringTeam: TEAM_PLAYER, points: 2 },
    ];
    // Real accumulated melt tracks across the sheet for the mini heatmap
    stampMeltStroke(state.meltGrid, curvePoints(180, 10, 960, -8, -42), 0.92, 0.45);
    stampMeltStroke(state.meltGrid, curvePoints(200, -18, 910, 56, 36), 0.85, 0.35);
    stampMeltStroke(state.meltGrid, curvePoints(240, 32, 995, -52, -32), 0.78, 0.3);
    stampMeltStroke(state.meltGrid, curvePoints(210, -40, 860, -88, -18), 0.72, 0.25);

    state.shotLog = [
      { n: 1, team: TEAM_PLAYER, end: 1, label: 'Draw', accuracyPct: 78, curlDeltaDeg: 2.1, meltPct: 9, impactScore: 42 },
      { n: 2, team: TEAM_AI, end: 1, label: 'Guard', accuracyPct: 72, curlDeltaDeg: 1.4, meltPct: 6, impactScore: 30 },
      { n: 3, team: TEAM_PLAYER, end: 1, label: 'Freeze', accuracyPct: 86, curlDeltaDeg: 3.8, meltPct: 16, impactScore: 68 },
      { n: 4, team: TEAM_AI, end: 2, label: 'Take-out', accuracyPct: 81, curlDeltaDeg: 2.5, meltPct: 11, impactScore: 52 },
      { n: 5, team: TEAM_PLAYER, end: 2, label: 'Wick', accuracyPct: 74, curlDeltaDeg: 4.1, meltPct: 18, impactScore: 55 },
      { n: 6, team: TEAM_PLAYER, end: 3, label: 'End 3 · Shot 6 — Double Take-Out', accuracyPct: 95, curlDeltaDeg: 5.6, meltPct: 24, impactScore: 98, detail: 'Rode carved melt lane · +24% V · +42% Win Prob' },
      { n: 7, team: TEAM_AI, end: 3, label: 'Draw', accuracyPct: 77, curlDeltaDeg: 2.8, meltPct: 13, impactScore: 46 },
      { n: 8, team: TEAM_PLAYER, end: 4, label: 'Raise', accuracyPct: 88, curlDeltaDeg: 4.7, meltPct: 20, impactScore: 79 },
      { n: 9, team: TEAM_AI, end: 4, label: 'Freeze', accuracyPct: 84, curlDeltaDeg: 3.1, meltPct: 15, impactScore: 60 },
      { n: 10, team: TEAM_PLAYER, end: 4, label: 'Pin Draw', accuracyPct: 93, curlDeltaDeg: 5.2, meltPct: 22, impactScore: 91 },
    ];
    return true;
  }

  return false;
}
