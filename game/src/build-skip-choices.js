/**
 * Mid-end Skip's Call decision card generator (PICK 1 OF 3) using live
 * curling physics previews and win-probability math.
 */

import { SHEET, TEAM_AI } from './define-constants.js';
import { evaluateHouse, estimateWinProbability } from './evaluate-house.js';
import { simulateShotPreview } from './simulate-trajectory.js';

export function buildSkipChoices(state) {
  const enemies = state.stones
    .filter((s) => s.active && s.team === TEAM_AI)
    .sort((a, b) => Math.hypot(a.x - SHEET.teeX, a.y) - Math.hypot(b.x - SHEET.teeX, b.y));
  const targetEnemy = enemies[0] || { x: SHEET.teeX - 18, y: -12 };

  const specs = [
    {
      key: '1',
      id: 'guard',
      name: 'CONSERVATIVE GUARD',
      accent: 'accent-blue',
      color: '#1d7fb8',
      angle: -0.14,
      weight: 0.56,
      spin: 1,
      sweep: 0.35,
      summary: 'Tucks a protective granite shield across the center line to lock out take-outs.',
      tag: 'LOW RISK · SHIELD',
    },
    {
      key: '2',
      id: 'hit-roll',
      name: 'AGGRESSIVE HIT & ROLL',
      accent: 'accent-red',
      color: '#b8322a',
      angle: 0.038,
      weight: 0.77,
      spin: -1,
      sweep: 0.65,
      summary: 'Rides the carved melt groove to tap out Navy shot rock and settle inside the 4-foot ring.',
      tag: 'POWER LINE · HIGH REWARD',
    },
    {
      key: '3',
      id: 'freeze',
      name: 'FREEZE TO BUTTON',
      accent: 'accent-gold',
      color: '#c9973b',
      angle: -0.055,
      weight: 0.65,
      spin: 1,
      sweep: 0.88,
      summary: 'Feather-soft late curl that slides down the heated lane and kisses the pin.',
      tag: 'MELT SYNERGY · PIN SHOT',
    },
  ];

  const baseWin = estimateWinProbability(state);
  return specs.map((spec, idx) => {
    const preview = simulateShotPreview(state, {
      angle: spec.angle,
      weight: spec.weight,
      spin: spec.spin,
      sweep: spec.sweep,
      maxSteps: 460,
    });
    const simWin = estimateWinProbability(state, preview.stonesAfter);
    const houseAfter = evaluateHouse(preview.stonesAfter);
    const deltaV = preview.meltBoostPct;
    const hitCount = preview.firstHit ? 1 : 0;
    const dBtn = preview.active
      ? Math.hypot(preview.finalX - SHEET.teeX, preview.finalY)
      : 220;
    const meltTag = idx === 0
      ? (deltaV > 4 ? `LOCKOUT +${deltaV}% V` : 'FRESH ICE · GUARD')
      : idx === 1
        ? (hitCount > 0 ? `HIT & ROLL · +${deltaV}% V` : `PEEL LINE · +${deltaV}% V`)
        : `MELT FREEZE · +${Math.max(12, deltaV)}% V`;
    const honestProb = Math.max(
      0.18,
      Math.min(0.92, simWin + (hitCount > 0 ? 0.09 : 0) + (dBtn < 42 ? 0.14 : (dBtn < 110 ? 0.05 : -0.04)) + (idx === 0 ? 0.04 : 0)),
    );
    const winPct = Math.round(honestProb * 100);
    const deltaPct = Math.round((honestProb - baseWin) * 100);
    return {
      ...spec,
      winPct,
      deltaPct,
      hammerEdge: state.hammer === state.turn ? 'HAMMER' : 'STEAL TRY',
      meltTag,
      pointsProj: houseAfter.scoringTeam === state.turn ? `+${houseAfter.points}` : (hitCount > 0 ? 'CLEAR' : 'HOLD'),
      previewPoints: preview.points,
      finalX: Math.max(180, Math.min(SHEET.backX - 18, preview.finalX)),
      finalY: Math.max(-SHEET.halfWidth + 46, Math.min(SHEET.halfWidth - 46, preview.finalY)),
    };
  });
}
