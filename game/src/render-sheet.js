/**
 * Sunlit Nordic curling sheet renderer: pebbled ice texture, concentric house
 * rings, painted lines, delivery hack, and Power Play guide.
 */

import { SHEET } from './define-constants.js';
import { drawEnvironmentFrame } from './render-surround.js';

let pebbleCanvas = null;

function ensurePebblePattern() {
  if (pebbleCanvas) return pebbleCanvas;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const g = c.getContext('2d');
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 620; i += 1) {
    const x = rand() * 160;
    const y = rand() * 160;
    const r = 0.7 + rand() * 1.3;
    g.fillStyle = rand() > 0.45 ? 'rgba(255,255,255,0.42)' : 'rgba(130,162,182,0.16)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  pebbleCanvas = c;
  return c;
}

function drawHouse(ctx, state) {
  const rink = state.rink;
  const cx = SHEET.teeX;
  const cy = 0;

  const rings = [
    { r: SHEET.ring12, fill: rink.outerRing, stroke: 'rgba(255,255,255,0.65)' },
    { r: SHEET.ring8, fill: rink.iceBase, stroke: 'rgba(25,45,65,0.18)' },
    { r: SHEET.ring4, fill: rink.innerRing, stroke: 'rgba(255,255,255,0.7)' },
    { r: SHEET.button, fill: rink.buttonRing, stroke: 'rgba(25,45,65,0.28)' },
  ];

  for (const ring of rings) {
    ctx.beginPath();
    ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
    ctx.fillStyle = ring.fill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ring.stroke;
    ctx.stroke();
  }

  ctx.save();
  ctx.font = '800 10px ui-monospace, Menlo, monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.textAlign = 'center';
  ctx.fillText('12 FT', cx, -SHEET.ring12 + 16);
  ctx.fillText('4 FT', cx, SHEET.ring4 - 8);
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, SHEET.pin, 0, Math.PI * 2);
  ctx.fillStyle = '#2d241c';
  ctx.fill();

  if (state.powerPlayActive) {
    const laneY = state.aimSpin > 0 ? -74 : 74;
    ctx.save();
    ctx.fillStyle = 'rgba(240, 184, 62, 0.13)';
    ctx.strokeStyle = 'rgba(209, 138, 22, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.roundRect(SHEET.farHogX - 18, laneY - 30, SHEET.backX - SHEET.farHogX + 18, 60, 14);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(SHEET.teeX, laneY, 34, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(218, 134, 18, 0.92)';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.fillStyle = '#8b4e05';
    ctx.textAlign = 'left';
    ctx.fillText('POWER PLAY LANE', SHEET.farHogX - 4, laneY - 14);
    ctx.restore();
  }
}

export function renderSheet(ctx, state) {
  const rink = state.rink;
  const hw = SHEET.halfWidth;

  drawEnvironmentFrame(ctx, state);

  const iceGrad = ctx.createLinearGradient(0, -hw, 0, hw);
  iceGrad.addColorStop(0, rink.iceAlt);
  iceGrad.addColorStop(0.24, rink.iceBase);
  iceGrad.addColorStop(0.76, rink.iceBase);
  iceGrad.addColorStop(1, rink.iceAlt);
  ctx.fillStyle = iceGrad;
  ctx.fillRect(0, -hw, SHEET.length, hw * 2);

  const pattern = ctx.createPattern(ensurePebblePattern(), 'repeat');
  if (pattern) {
    ctx.save();
    ctx.fillStyle = pattern;
    ctx.fillRect(0, -hw, SHEET.length, hw * 2);
    ctx.restore();
  }

  ctx.save();
  ctx.strokeStyle = 'rgba(26, 62, 92, 0.25)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(SHEET.hackX - 24, 0);
  ctx.lineTo(SHEET.backX + 20, 0);
  ctx.stroke();

  ctx.lineWidth = 5;
  ctx.strokeStyle = rink.lineColor;
  for (const hx of [SHEET.nearHogX, SHEET.farHogX]) {
    ctx.beginPath();
    ctx.moveTo(hx, -hw);
    ctx.lineTo(hx, hw);
    ctx.stroke();
  }

  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(28, 48, 68, 0.34)';
  ctx.beginPath();
  ctx.moveTo(SHEET.teeX, -hw);
  ctx.lineTo(SHEET.teeX, hw);
  ctx.moveTo(SHEET.backX, -hw);
  ctx.lineTo(SHEET.backX, hw);
  ctx.stroke();

  ctx.font = '800 10px ui-monospace, Menlo, monospace';
  ctx.fillStyle = 'rgba(30, 56, 78, 0.36)';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', SHEET.nearHogX + 34, -hw + 18);
  ctx.fillText('FREE GUARD ZONE', (SHEET.farHogX + SHEET.teeX - 110) * 0.5, -hw + 18);
  ctx.fillText('TEE', SHEET.teeX, -hw + 18);
  ctx.fillText('BACK', SHEET.backX - 18, -hw + 18);
  ctx.restore();

  drawHouse(ctx, state);

  ctx.save();
  ctx.fillStyle = '#2d241c';
  ctx.beginPath();
  ctx.roundRect(SHEET.hackX - 18, -32, 14, 22, 4);
  ctx.roundRect(SHEET.hackX - 18, 10, 14, 22, 4);
  ctx.fill();
  ctx.strokeStyle = '#d9b56a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = rink.sunTint;
  for (let x = 140; x < 1050; x += 290) {
    ctx.beginPath();
    ctx.moveTo(x, -hw);
    ctx.lineTo(x + 145, -hw);
    ctx.lineTo(x + 65, hw);
    ctx.lineTo(x - 80, hw);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const topSh = ctx.createLinearGradient(0, -hw, 0, -hw + 20);
  topSh.addColorStop(0, 'rgba(20, 32, 44, 0.16)');
  topSh.addColorStop(1, 'rgba(20, 32, 44, 0)');
  ctx.fillStyle = topSh;
  ctx.fillRect(0, -hw, SHEET.length, 20);

  const botSh = ctx.createLinearGradient(0, hw, 0, hw - 20);
  botSh.addColorStop(0, 'rgba(20, 32, 44, 0.14)');
  botSh.addColorStop(1, 'rgba(20, 32, 44, 0)');
  ctx.fillStyle = botSh;
  ctx.fillRect(0, hw - 20, SHEET.length, 20);
}
