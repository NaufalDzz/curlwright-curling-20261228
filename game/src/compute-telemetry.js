/**
 * Computes post-end telemetry: weight accuracy, melt coverage, hammer efficiency,
 * highlights, and match medal crest.
 */

import { TEAM_PLAYER } from './define-constants.js';
import { computeMeltStats } from './pebble-melt-grid.js';

export function computeTelemetry(state) {
  const meltStats = computeMeltStats(state.meltGrid);
  const shots = state.shotLog.length > 0 ? state.shotLog : [];
  const playerShots = shots.filter((s) => s.team === TEAM_PLAYER);

  const avgAccuracy = playerShots.length > 0
    ? Math.round(playerShots.reduce((acc, s) => acc + s.accuracyPct, 0) / playerShots.length)
    : 84;

  const avgCurlDelta = playerShots.length > 0
    ? (playerShots.reduce((acc, s) => acc + s.curlDeltaDeg, 0) / playerShots.length).toFixed(1)
    : '4.2';

  const hammerEnds = state.endHistory.filter((e) => e.hammerBefore === TEAM_PLAYER);
  const hammerConverted = hammerEnds.filter((e) => e.red >= 1).length;
  const hammerEffPct = hammerEnds.length > 0
    ? Math.round((hammerConverted / hammerEnds.length) * 100)
    : 100;

  const bestShot = shots.reduce(
    (best, curr) => (!best || curr.impactScore > best.impactScore ? curr : best),
    null,
  );
  const maxBoostPct = shots.reduce((mx, s) => Math.max(mx, s.meltPct || 0), 0);

  const redTotal = state.scores[0];
  const blueTotal = state.scores[1];
  let medal = { grade: 'BRONZE', title: 'CLUB FINALIST', subtitle: 'Solid line reading across pebbled ice.' };
  if (redTotal > blueTotal + 2) {
    medal = { grade: 'GOLD', title: 'BONSPIEL CHAMPION', subtitle: 'Dominated late curl & live melt-track speed.' };
  } else if (redTotal >= blueTotal) {
    medal = { grade: 'SILVER', title: 'SHEET MASTER', subtitle: 'Clutch hammer conversion in the closing end.' };
  }

  return {
    meltCoveragePct: Math.max(meltStats.coveragePct, 0.1).toFixed(1),
    peakMeltPct: Math.round(meltStats.peakMelt * 100),
    maxBoostPct,
    avgAccuracy,
    avgCurlDelta,
    hammerEffPct,
    shotCount: shots.length,
    shots,
    bestShot: bestShot || {
      label: 'END 3 · FREEZE TO BUTTON',
      detail: 'Carved melt lane · +18% V · +31% WIN',
    },
    medal,
    redTotal,
    blueTotal,
  };
}
