/**
 * In-canvas aiming arcs, Skip's Call trajectory previews, particles, and callouts.
 */

import { SHEET } from './define-constants.js';
import { simulateShotPreview } from './simulate-trajectory.js';

function drawDashedPath(ctx, points, color, width = 3, dash = [9, 6], alpha = 0.85) {
  if (!points || points.length < 2) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.stroke();

  const last = points[points.length - 1];
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(last.x, last.y, SHEET.stoneRadius * 0.92, 0, Math.PI * 2);
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();
}

export function renderOverlays(ctx, state) {
  // Cover-shot un-swept comparison line so the melt-track bend reads instantly
  if (state.mode === 'play' && state.phase === 'slide' && state.movingStoneId && state.sweepLevel > 0.7) {
    const hero = state.stones.find((s) => s.id === state.movingStoneId);
    if (hero && hero.trail.length > 10) {
      ctx.save();
      ctx.strokeStyle = 'rgba(72, 86, 102, 0.62)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(hero.x, hero.y);
      ctx.quadraticCurveTo(hero.x + 62, hero.y + 42, hero.x + 92, hero.y + 122);
      ctx.stroke();

      // Faint ghost stone where an un-swept shot stalls early clear of the 12 FT ring
      ctx.beginPath();
      ctx.arc(hero.x + 92, hero.y + 122, SHEET.stoneRadius * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(184, 50, 42, 0.92)';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(hero.x, hero.y);
      ctx.quadraticCurveTo(hero.x + 135, hero.y + 22, SHEET.teeX - 18, 4);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '800 10px ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#3f4c59';
      ctx.textAlign = 'center';
      ctx.fillText('UNSWEPT', hero.x + 92, hero.y + 150);
      ctx.restore();
    }
  }

  // Aiming trajectory preview during live aiming phase
  if (state.phase === 'aim' && state.mode === 'play') {
    const preview = simulateShotPreview(state, {
      angle: state.aimAngle,
      weight: state.aimWeight,
      spin: state.aimSpin,
      sweep: 0.25,
      maxSteps: 480,
    });
    const arcColor = state.aimSpin > 0 ? '#b8322a' : '#1d5687';
    drawDashedPath(ctx, preview.points, arcColor, 3.2, [10, 7], 0.82);

    // Ghost stone ready at hack
    const startY = state.powerPlayActive ? (state.aimSpin > 0 ? -52 : 52) : 0;
    ctx.save();
    ctx.strokeStyle = arcColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(SHEET.releaseX, startY, SHEET.stoneRadius + 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Three color-coded decision card trajectory arcs during Skip's Call
  if (state.mode === 'tactic' && state.choices.length > 0) {
    state.choices.forEach((choice, idx) => {
      const selected = idx === state.selectedChoice;
      drawDashedPath(
        ctx,
        choice.previewPoints,
        choice.color,
        selected ? 4.4 : 2.6,
        selected ? [12, 6] : [6, 8],
        selected ? 0.96 : 0.65,
      );
      // Key pill right at the landing zone
      ctx.save();
      ctx.fillStyle = choice.color;
      ctx.beginPath();
      ctx.arc(choice.finalX, choice.finalY - 28, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff9ec';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '800 12px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(choice.key, choice.finalX, choice.finalY - 28);
      ctx.restore();
    });
  }

  // Crisp ice chips / sparks particles
  ctx.save();
  for (const p of state.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Floating tactical telemetry badges (melt speed boost / guard alerts)
  ctx.save();
  ctx.font = '800 13px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const c of state.callouts) {
    const alpha = Math.min(1, c.life / 0.45);
    ctx.globalAlpha = alpha;
    const tw = ctx.measureText(c.text).width;
    const padX = 12;
    ctx.fillStyle = 'rgba(252, 247, 236, 0.94)';
    ctx.strokeStyle = c.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(c.x - tw * 0.5 - padX, c.y - 14, tw + padX * 2, 28, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y + 0.5);
  }
  ctx.restore();
}
