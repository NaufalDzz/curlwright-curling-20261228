/**
 * Persistent live ice-melt grid: sweeping heats and carves glassy grooves that
 * lower friction and bend the line of every subsequent stone in the end.
 */

import { MELT_GRID, SHEET } from './define-constants.js';

export function createMeltGrid() {
  const count = MELT_GRID.cols * MELT_GRID.rows;
  return {
    cols: MELT_GRID.cols,
    rows: MELT_GRID.rows,
    cellW: MELT_GRID.cellW,
    cellH: MELT_GRID.cellH,
    melt: new Float32Array(count),
    heat: new Float32Array(count),
    dirX: new Float32Array(count),
    dirY: new Float32Array(count),
    ribbonPoints: [], // recent strokes for silky ribbon rendering
  };
}

export function clearMeltGrid(grid) {
  grid.melt.fill(0);
  grid.heat.fill(0);
  grid.dirX.fill(0);
  grid.dirY.fill(0);
  grid.ribbonPoints = [];
}

function worldToCell(grid, wx, wy) {
  const col = Math.floor(wx / grid.cellW);
  const row = Math.floor((wy + SHEET.halfWidth) / grid.cellH);
  return { col, row };
}

export function carveMeltTrack(grid, wx, wy, vx, vy, intensity, sensitivity = 1.0) {
  const speed = Math.hypot(vx, vy);
  if (speed < 6 || intensity <= 0.01) return;
  const ux = vx / speed;
  const uy = vy / speed;
  const radius = 2;
  const { col: cc, row: cr } = worldToCell(grid, wx, wy);
  const strength = Math.min(1, intensity) * sensitivity * 0.145;

  for (let dr = -radius; dr <= radius; dr += 1) {
    const r = cr + dr;
    if (r < 0 || r >= grid.rows) continue;
    for (let dc = -radius; dc <= radius; dc += 1) {
      const c = cc + dc;
      if (c < 0 || c >= grid.cols) continue;
      const dist = Math.hypot(dc, dr);
      if (dist > radius + 0.35) continue;
      const falloff = Math.max(0, 1 - dist / (radius + 0.5));
      const idx = r * grid.cols + c;
      const delta = strength * falloff;
      const nextMelt = Math.min(1, grid.melt[idx] + delta);
      grid.melt[idx] = nextMelt;
      grid.heat[idx] = Math.min(1, grid.heat[idx] + delta * 1.9);
      const blend = 0.45 * falloff;
      const nx = grid.dirX[idx] * (1 - blend) + ux * blend;
      const ny = grid.dirY[idx] * (1 - blend) + uy * blend;
      const norm = Math.hypot(nx, ny) || 1;
      grid.dirX[idx] = nx / norm;
      grid.dirY[idx] = ny / norm;
    }
  }

  const pts = grid.ribbonPoints;
  const last = pts[pts.length - 1];
  if (!last || Math.hypot(wx - last.x, wy - last.y) > 9) {
    pts.push({ x: wx, y: wy, ux, uy, intensity: Math.min(1, intensity), age: 0 });
    if (pts.length > 520) pts.shift();
  }
}

export function stampMeltStroke(grid, points, widthScale = 1.0, heatPeak = 0.85) {
  if (!Array.isArray(points) || points.length < 2) return;
  const touched = [];
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(dist / 7));
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const px = a.x + dx * t;
      const py = a.y + dy * t;
      carveMeltTrack(grid, px, py, dx, dy, widthScale, 0.92);
      const { col, row } = worldToCell(grid, px, py);
      for (let dr = -2; dr <= 2; dr += 1) {
        const rr = row + dr;
        if (rr < 0 || rr >= grid.rows) continue;
        for (let dc = -2; dc <= 2; dc += 1) {
          const cc = col + dc;
          if (cc < 0 || cc >= grid.cols) continue;
          touched.push(rr * grid.cols + cc);
        }
      }
    }
  }
  // Cap thermal heat to requested heatPeak so cooled grooves stay crisp sapphire-cyan!
  for (const idx of touched) {
    grid.heat[idx] = Math.min(grid.heat[idx], heatPeak);
  }
}

export function coolMeltHeat(grid, dt) {
  const heatDecay = Math.exp(-dt * 0.42);
  const meltDecay = Math.exp(-dt * 0.008); // groove persists across entire end!
  const len = grid.heat.length;
  for (let i = 0; i < len; i += 1) {
    if (grid.heat[i] > 0.002) grid.heat[i] *= heatDecay;
    if (grid.melt[i] > 0.002) grid.melt[i] *= meltDecay;
  }
  for (const pt of grid.ribbonPoints) pt.age += dt;
}

export function sampleMelt(grid, wx, wy) {
  const { col, row } = worldToCell(grid, wx, wy);
  if (col < 0 || col >= grid.cols || row < 0 || row >= grid.rows) {
    return { melt: 0, heat: 0, dirX: 1, dirY: 0, gradY: 0 };
  }
  const idx = row * grid.cols + col;
  const rUp = Math.max(0, row - 1);
  const rDn = Math.min(grid.rows - 1, row + 1);
  const gradY = (grid.melt[rDn * grid.cols + col] - grid.melt[rUp * grid.cols + col]) * 0.5;
  return {
    melt: grid.melt[idx],
    heat: grid.heat[idx],
    dirX: grid.dirX[idx],
    dirY: grid.dirY[idx],
    gradY,
  };
}

export function computeMeltStats(grid) {
  const len = grid.melt.length;
  let active = 0;
  let sum = 0;
  let peak = 0;
  for (let i = 0; i < len; i += 1) {
    const v = grid.melt[i];
    if (v > 0.08) active += 1;
    sum += v;
    if (v > peak) peak = v;
  }
  return {
    coveragePct: Math.min(100, (active / len) * 100),
    avgDepth: active > 0 ? sum / active : 0,
    peakMelt: peak,
    activeCells: active,
  };
}
