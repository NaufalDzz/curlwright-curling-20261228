/**
 * Renders architectural Nordic cedar club walls with sunlit sky clerestory windows
 * and spare granite stone racks, or golden-hour alpine snowbanks & conifers.
 */

import { SHEET } from './define-constants.js';

function drawSpareStoneRack(ctx, x, y, teamColor) {
  ctx.save();
  ctx.fillStyle = '#332116';
  ctx.strokeStyle = 'rgba(235, 198, 120, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, y, 114, 28, 6);
  ctx.fill();
  ctx.stroke();

  for (let i = 0; i < 3; i += 1) {
    const sx = x + 21 + i * 36;
    const sy = y + 14;
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.arc(sx + 2, sy + 2, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#736f6a';
    ctx.beginPath();
    ctx.arc(sx, sy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = teamColor;
    ctx.beginPath();
    ctx.arc(sx, sy, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0cf7b';
    ctx.fillRect(sx - 4, sy - 1.5, 8, 3);
  }
  ctx.restore();
}

function drawIndoorCedarHall(ctx, hw) {
  for (let y = -340; y <= 340; y += 22) {
    if (Math.abs(y) < hw + 10) continue;
    ctx.fillStyle = ((y / 22) & 1) ? 'rgba(255, 224, 180, 0.035)' : 'rgba(20, 12, 6, 0.06)';
    ctx.fillRect(-140, y, SHEET.length + 280, 22);
    ctx.strokeStyle = 'rgba(22, 13, 7, 0.24)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-140, y);
    ctx.lineTo(SHEET.length + 140, y);
    ctx.stroke();
  }

  // Sunlit morning-sky clerestory windows with diagonal glass glare
  for (let x = 70; x < 1120; x += 265) {
    const wy = -hw - 88;
    const ww = 162;
    const wh = 54;
    const sky = ctx.createLinearGradient(x, wy, x, wy + wh);
    sky.addColorStop(0, '#bfe0fa');
    sky.addColorStop(0.62, '#eef6fc');
    sky.addColorStop(1, '#fff2d0');
    ctx.fillStyle = sky;
    ctx.fillRect(x, wy, ww, wh);

    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.moveTo(x + 26, wy);
    ctx.lineTo(x + 56, wy);
    ctx.lineTo(x + 30, wy + wh);
    ctx.lineTo(x + 6, wy + wh);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#311f13';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, wy, ww, wh);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + ww * 0.33, wy);
    ctx.lineTo(x + ww * 0.33, wy + wh);
    ctx.moveTo(x + ww * 0.66, wy);
    ctx.lineTo(x + ww * 0.66, wy + wh);
    ctx.moveTo(x, wy + wh * 0.5);
    ctx.lineTo(x + ww, wy + wh * 0.5);
    ctx.stroke();

    // Subtle warm window reflection cast on apron below
    const pool = ctx.createLinearGradient(x, wy + wh, x, -hw - 16);
    pool.addColorStop(0, 'rgba(255, 236, 186, 0.22)');
    pool.addColorStop(1, 'rgba(255, 236, 186, 0)');
    ctx.fillStyle = pool;
    ctx.fillRect(x - 10, wy + wh, ww + 20, 20);
  }

  // Nordic club pennant bunting strung along top apron
  ctx.save();
  const flagCols = ['#b8322a', '#faf4e8', '#1d4469', '#d6a442'];
  for (let fx = 28; fx < SHEET.length - 40; fx += 54) {
    ctx.fillStyle = flagCols[(fx / 54) & 3];
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.moveTo(fx, -hw - 28);
    ctx.lineTo(fx + 22, -hw - 28);
    ctx.lineTo(fx + 11, -hw - 16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Authentic wooden side racks holding spare granite stones
  drawSpareStoneRack(ctx, 130, hw + 28, '#be322a');
  drawSpareStoneRack(ctx, 540, hw + 28, '#1d4469');
  drawSpareStoneRack(ctx, 955, hw + 28, '#be322a');
}

function drawPine(ctx, x, y, r, isAlpine) {
  ctx.save();
  // Soft elongated golden-hour shadow
  ctx.fillStyle = isAlpine ? 'rgba(42, 48, 62, 0.19)' : 'rgba(30, 44, 58, 0.17)';
  ctx.beginPath();
  ctx.ellipse(x + 12, y + 8, r * 1.12, r * 0.78, 0.14, 0, Math.PI * 2);
  ctx.fill();

  // Organic multi-bough top-down conifer silhouette (overlapping soft clusters)
  const darkCol = isAlpine ? '#274537' : '#2e485c';
  const midCol = isAlpine ? '#3c6851' : '#43637a';
  const snowCol = isAlpine ? '#f8f2e4' : '#dce8f0';
  const blobs = [
    [0, -0.35, 0.62], [0.42, -0.1, 0.56], [-0.42, -0.05, 0.56],
    [0.28, 0.36, 0.58], [-0.3, 0.34, 0.54], [0, 0.02, 0.65],
  ];
  ctx.fillStyle = darkCol;
  for (const [ox, oy, sr] of blobs) {
    ctx.beginPath();
    ctx.arc(x + ox * r, y + oy * r, r * sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = midCol;
  for (const [ox, oy, sr] of blobs.slice(0, 4)) {
    ctx.beginPath();
    ctx.arc(x + (ox - 0.12) * r, y + (oy - 0.14) * r, r * sr * 0.66, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle sunlit snow dusting on northwest side of crown
  ctx.fillStyle = snowCol;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.arc(x - r * 0.16, y - r * 0.18, r * 0.34, 0, Math.PI * 2);
  ctx.arc(x + r * 0.14, y - r * 0.24, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOutdoorTarn(ctx, hw, isAlpine) {
  ctx.fillStyle = isAlpine ? '#f4efe3' : '#e6eff4';
  ctx.beginPath();
  ctx.moveTo(-140, -hw - 16);
  for (let x = -140; x <= SHEET.length + 140; x += 120) {
    ctx.quadraticCurveTo(x + 60, -hw - 56 - Math.sin(x * 0.015) * 16, x + 120, -hw - 36);
  }
  ctx.lineTo(SHEET.length + 140, -380);
  ctx.lineTo(-140, -380);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = isAlpine ? '#e8e2d3' : '#d4e2ea';
  ctx.beginPath();
  ctx.moveTo(-140, hw + 16);
  for (let x = -140; x <= SHEET.length + 140; x += 140) {
    ctx.quadraticCurveTo(x + 70, hw + 58 + Math.cos(x * 0.012) * 14, x + 140, hw + 38);
  }
  ctx.lineTo(SHEET.length + 140, 380);
  ctx.lineTo(-140, 380);
  ctx.closePath();
  ctx.fill();

  const pines = [
    [48, -hw - 56, 26], [96, -hw - 49, 18], [342, -hw - 60, 24],
    [605, -hw - 64, 21], [860, -hw - 58, 26], [1124, -hw - 56, 25],
    [1168, -hw - 46, 18], [130, hw + 58, 22], [1045, hw + 60, 23],
  ];
  for (const [px, py, pr] of pines) drawPine(ctx, px, py, pr, isAlpine);

  ctx.strokeStyle = isAlpine ? 'rgba(112, 78, 46, 0.55)' : 'rgba(66, 86, 102, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -hw - 26);
  ctx.lineTo(SHEET.length, -hw - 26);
  ctx.stroke();
}

export function drawEnvironmentFrame(ctx, state) {
  const rink = state.rink;
  const hw = SHEET.halfWidth;

  const bg = ctx.createLinearGradient(0, -340, 0, 340);
  bg.addColorStop(0, rink.apronTop);
  bg.addColorStop(0.5, rink.apronBottom);
  bg.addColorStop(1, rink.apronTop);
  ctx.fillStyle = bg;
  ctx.fillRect(-140, -380, SHEET.length + 280, 760);

  if (rink.environment === 'alpine' || rink.environment === 'blizzard') {
    drawOutdoorTarn(ctx, hw, rink.environment === 'alpine');
  } else {
    drawIndoorCedarHall(ctx, hw);
  }

  ctx.fillStyle = rink.wallColor;
  ctx.fillRect(-12, -hw - 16, SHEET.length + 24, hw * 2 + 32);
  ctx.fillStyle = 'rgba(245, 212, 145, 0.36)';
  ctx.fillRect(-12, -hw - 14, SHEET.length + 24, 3);
  ctx.fillRect(-12, hw + 11, SHEET.length + 24, 3);

  ctx.fillStyle = '#d9b25e';
  const brackets = [[-8, -hw - 12], [SHEET.length + 4, -hw - 12], [-8, hw + 8], [SHEET.length + 4, hw + 8]];
  for (const [bx, by] of brackets) ctx.fillRect(bx, by, 5, 5);
}
