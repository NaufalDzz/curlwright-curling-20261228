/**
 * Renders persistent carved melt grooves on the ice using a smooth offscreen
 * ImageData buffer (no grid stippling) plus crisp glassy specular ribbons.
 */

import { SHEET } from './define-constants.js';

let meltCanvas = null;
let meltCtx = null;
let meltImg = null;

function ensureMeltBuffer(cols, rows) {
  if (meltCanvas && meltCanvas.width === cols && meltCanvas.height === rows) return;
  meltCanvas = document.createElement('canvas');
  meltCanvas.width = cols;
  meltCanvas.height = rows;
  meltCtx = meltCanvas.getContext('2d');
  meltImg = meltCtx.createImageData(cols, rows);
}

export function renderMeltLayer(ctx, state) {
  const grid = state.meltGrid;
  const { cols, rows, melt, heat } = grid;
  ensureMeltBuffer(cols, rows);

  // Fill smooth offscreen RGBA buffer from the live physics Float32Arrays
  const data = meltImg.data;
  for (let i = 0; i < cols * rows; i += 1) {
    const m = melt[i];
    const p = i * 4;
    if (m < 0.03) {
      data[p] = 0;
      data[p + 1] = 0;
      data[p + 2] = 0;
      data[p + 3] = 0;
      continue;
    }
    const h = heat[i];
    // Cooled persistent grooves stay crisp glacier-cyan; only hot active sweeps glow amber.
    const t = Math.max(0, Math.min(1, (h - 0.44) / 0.52));
    // Cool sapphire/cyan (#0ea8e8) -> blazing thermal amber (#f59d2c)
    data[p] = Math.round(12 + t * 233);
    data[p + 1] = Math.round(166 - t * 9);
    data[p + 2] = Math.round(234 - t * 190);
    data[p + 3] = Math.round(Math.min(220, m * 205 + t * 55));
  }
  meltCtx.putImageData(meltImg, 0, 0);

  ctx.save();
  // Bilinearly smoothed live groove layer stretched smoothly over the sheet
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.filter = 'blur(2.4px)';
  ctx.drawImage(meltCanvas, 0, -SHEET.halfWidth, SHEET.length, SHEET.halfWidth * 2);
  ctx.filter = 'none';

  // Crisp subtle second pass to keep track edges defined like etched glass
  ctx.globalAlpha = 0.42;
  ctx.drawImage(meltCanvas, 0, -SHEET.halfWidth, SHEET.length, SHEET.halfWidth * 2);
  ctx.globalAlpha = 1;

  // Glossy specular highlight filaments for fresh stone trails
  for (const s of state.stones) {
    if (!s.trail || s.trail.length < 3) continue;
    ctx.beginPath();
    ctx.moveTo(s.trail[0].x, s.trail[0].y);
    for (let i = 1; i < s.trail.length; i += 1) {
      ctx.lineTo(s.trail[i].x, s.trail[i].y);
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = 'rgba(14, 174, 235, 0.36)';
    ctx.lineWidth = 24;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 168, 62, 0.72)';
    ctx.lineWidth = 11;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(248, 254, 255, 0.94)';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Subtle directional chevrons along the fresh melted lane
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    for (let i = 4; i < s.trail.length - 1; i += 5) {
      const a = s.trail[i - 1];
      const b = s.trail[i];
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(5.5, 0);
      ctx.lineTo(-3.2, -3.8);
      ctx.lineTo(-3.2, 3.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}
