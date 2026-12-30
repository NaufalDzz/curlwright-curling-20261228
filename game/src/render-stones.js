/**
 * Tactile top-down granite stone renderer with speckled finishes, directional
 * shadows, rotating handle, brass screw, and live sweeping brooms.
 */

import { SHEET, TEAM_PLAYER } from './define-constants.js';
import { STONE_FINISHES } from './define-skips.js';

function drawSweeperBroom(ctx, stone, sweepLevel, clock) {
  if (sweepLevel <= 0.08) return;
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  const px = -uy;
  const py = ux;
  const osc = Math.sin(clock * 24) * 14 * sweepLevel;
  const bx = stone.x + ux * (SHEET.stoneRadius + 20) + px * osc;
  const by = stone.y + uy * (SHEET.stoneRadius + 20) + py * osc;
  const ang = Math.atan2(uy, ux) + Math.PI * 0.5;

  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(ang);
  // Heat friction pad glow under broom head
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
  glow.addColorStop(0, 'rgba(255, 198, 92, 0.85)');
  glow.addColorStop(0.55, 'rgba(42, 196, 245, 0.45)');
  glow.addColorStop(1, 'rgba(42, 196, 245, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();

  // Broom head pad
  ctx.fillStyle = '#2c221b';
  ctx.strokeStyle = '#f3cd70';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-14, -5, 28, 10, 4);
  ctx.fill();
  ctx.stroke();

  // Carbon handle extending away
  ctx.strokeStyle = '#b8322a';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(18, -36);
  ctx.stroke();
  ctx.restore();
}

export function renderStones(ctx, state) {
  const rink = state.rink;
  const finish = STONE_FINISHES.find((f) => f.id === state.activeFinishId) || STONE_FINISHES[0];
  const r = SHEET.stoneRadius;
  const shX = rink.environment === 'alpine' ? 8 : 5;
  const shY = rink.environment === 'alpine' ? 11 : 6;

  // Draw resting and moving stones
  for (const s of state.stones) {
    if (!s.active) continue;
    const isPlayer = s.team === TEAM_PLAYER;
    const bandColor = isPlayer ? '#be322a' : '#1d4469';
    const handleHighlight = isPlayer ? '#f16c63' : '#5f9ed6';

    ctx.save();
    ctx.translate(s.x, s.y);

    // Directional shadow
    ctx.fillStyle = rink.shadowColor;
    ctx.beginPath();
    ctx.ellipse(shX, shY, r * 1.03, r * 0.98, 0, 0, Math.PI * 2);
    ctx.fill();

    // Active stone shimmer ring if riding a melt track
    if (s.id === state.movingStoneId && s.meltBoostPct > 4) {
      ctx.strokeStyle = 'rgba(24, 178, 232, 0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Outer granite body
    const bodyGrad = ctx.createRadialGradient(-6, -6, 3, 0, 0, r);
    bodyGrad.addColorStop(0, '#9a968f');
    bodyGrad.addColorStop(0.55, isPlayer ? finish.outer : '#5f6873');
    bodyGrad.addColorStop(1, '#393d42');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Specular rim
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Granite speckle flecks
    ctx.fillStyle = finish.speck;
    for (let i = 0; i < 9; i += 1) {
      const a = i * 2.1 + s.id;
      const d = 7 + (i % 3) * 4;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Team color striking ring
    ctx.fillStyle = bandColor;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e7c677';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Rotating top handle showing exact spin orientation
    ctx.save();
    ctx.rotate(s.angle);
    ctx.fillStyle = '#241e1a';
    ctx.beginPath();
    ctx.roundRect(-8, -3.6, 16, 7.2, 3.2);
    ctx.fill();
    ctx.fillStyle = handleHighlight;
    ctx.beginPath();
    ctx.roundRect(-6, -2.1, 11, 3.8, 2);
    ctx.fill();
    // Brass pivot rivet
    ctx.fillStyle = '#f2cf7a';
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();

    if (s.id === state.movingStoneId) {
      drawSweeperBroom(ctx, s, state.sweepLevel, state.clock);
    }
  }
}
