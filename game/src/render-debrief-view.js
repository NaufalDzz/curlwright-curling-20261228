/**
 * Post-End Debrief & Ice-Melt Telemetry view with real line chart & melt heatmap.
 */

import { computeTelemetry } from './compute-telemetry.js';
import { SHEET } from './define-constants.js';

function syncCanvasResolution(canvas) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(200, Math.round(rect.width));
  const h = Math.max(100, Math.round(rect.height));
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function drawAccuracyChart(canvas, shots) {
  const { ctx, w, h } = syncCanvasResolution(canvas);
  ctx.clearRect(0, 0, w, h);

  const pad = { l: 44, r: 22, t: 30, b: 30 };
  const plotW = w - pad.l - pad.r;
  const plotH = h - pad.t - pad.b;

  // Grid lines
  ctx.strokeStyle = 'rgba(47, 33, 24, 0.12)';
  ctx.lineWidth = 1;
  ctx.font = '700 11px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#657280';
  for (let pct = 60; pct <= 100; pct += 10) {
    const y = pad.t + plotH * (1 - (pct - 55) / 48);
    ctx.beginPath();
    ctx.moveTo(pad.l, y);
    ctx.lineTo(w - pad.r, y);
    ctx.stroke();
    ctx.fillText(`${pct}%`, 8, y + 4);
  }

  if (!shots.length) return;

  // Soft translucent area under weight accuracy
  ctx.beginPath();
  shots.forEach((s, i) => {
    const x = pad.l + (i / Math.max(1, shots.length - 1)) * plotW;
    const y = pad.t + plotH * (1 - (s.accuracyPct - 55) / 48);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.lineTo(pad.l + plotW, pad.t + plotH);
  ctx.lineTo(pad.l, pad.t + plotH);
  ctx.closePath();
  const areaGrad = ctx.createLinearGradient(0, pad.t, 0, pad.t + plotH);
  areaGrad.addColorStop(0, 'rgba(184, 50, 42, 0.16)');
  areaGrad.addColorStop(1, 'rgba(184, 50, 42, 0.01)');
  ctx.fillStyle = areaGrad;
  ctx.fill();

  // Weight accuracy line (Crimson)
  ctx.strokeStyle = '#b8322a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  shots.forEach((s, i) => {
    const x = pad.l + (i / Math.max(1, shots.length - 1)) * plotW;
    const y = pad.t + plotH * (1 - (s.accuracyPct - 55) / 48);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // Melt speed boost line (Cyan)
  ctx.strokeStyle = '#149ad0';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  shots.forEach((s, i) => {
    const x = pad.l + (i / Math.max(1, shots.length - 1)) * plotW;
    const val = 58 + s.meltPct * 1.5;
    const y = pad.t + plotH * (1 - (val - 55) / 48);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp circular data nodes & shot labels
  shots.forEach((s, i) => {
    const x = pad.l + (i / Math.max(1, shots.length - 1)) * plotW;
    const y = pad.t + plotH * (1 - (s.accuracyPct - 55) / 48);
    ctx.fillStyle = s.team === 0 ? '#b8322a' : '#1d4469';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#47525c';
    ctx.textAlign = 'center';
    ctx.fillText(`S${s.n}`, x, h - 10);
  });

  // Compact legend
  ctx.textAlign = 'left';
  ctx.fillStyle = '#b8322a';
  ctx.fillText('● WEIGHT ACCURACY %', pad.l, 16);
  ctx.fillStyle = '#149ad0';
  ctx.fillText('--- MELT BOOST IMPACT', pad.l + 175, 16);
}

function drawMeltHeatmap(canvas, grid) {
  const { ctx, w, h } = syncCanvasResolution(canvas);
  ctx.fillStyle = '#eaf2f6';
  ctx.fillRect(0, 0, w, h);

  // Smooth blurred heatmap from live grid
  const off = document.createElement('canvas');
  off.width = grid.cols;
  off.height = grid.rows;
  const og = off.getContext('2d');
  const img = og.createImageData(grid.cols, grid.rows);
  for (let i = 0; i < grid.cols * grid.rows; i += 1) {
    const m = grid.melt[i];
    const p = i * 4;
    if (m < 0.05) continue;
    const hot = m > 0.6;
    img.data[p] = hot ? 242 : 20;
    img.data[p + 1] = hot ? 142 : 158;
    img.data[p + 2] = hot ? 36 : 214;
    img.data[p + 3] = Math.round(Math.min(235, m * 230));
  }
  og.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.filter = 'blur(1.6px)';
  ctx.drawImage(off, 0, 0, w, h);
  ctx.restore();

  // Crisp sheet lines & concentric house overlay
  const hx = (SHEET.teeX / SHEET.length) * w;
  const hy = h * 0.5;
  ctx.strokeStyle = 'rgba(184, 50, 42, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo((SHEET.farHogX / SHEET.length) * w, 0);
  ctx.lineTo((SHEET.farHogX / SHEET.length) * w, h);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(29, 68, 105, 0.36)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(hx, hy, (SHEET.ring12 / (SHEET.halfWidth * 2)) * h, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(184, 50, 42, 0.48)';
  ctx.beginPath();
  ctx.arc(hx, hy, (SHEET.ring4 / (SHEET.halfWidth * 2)) * h, 0, Math.PI * 2);
  ctx.stroke();
}

export function renderDebriefView(state, container) {
  if (state.mode !== 'debrief') {
    container.classList.add('hidden');
    return;
  }
  container.classList.remove('hidden');

  const tel = computeTelemetry(state);
  const cols = state.endHistory.length > 0 ? state.endHistory : [
    { end: 1, red: 2, blue: 0 },
    { end: 2, red: 0, blue: 2 },
    { end: 3, red: 3, blue: 0 },
    { end: 4, red: 2, blue: 2 },
  ];

  container.innerHTML = `
    <div class="sheet-panel">
      <div class="panel-header">
        <div>
          <div class="panel-kicker">MATCH TELEMETRY &amp; ICE-MELT REPORT &middot; ${state.rink.name.toUpperCase()}</div>
          <h2 class="panel-title">Post-End Debrief &amp; Track Analytics</h2>
        </div>
        <div class="panel-stats">
          <span>FINAL <strong>RED ${tel.redTotal} &ndash; ${tel.blueTotal} NAVY</strong></span>
          <span>SHOTS <strong>${tel.shotCount}</strong></span>
        </div>
      </div>
      <div class="debrief-grid">
        <div class="debrief-col">
          <div class="report-card">
            <div class="card-title"><span>END-BY-END SCOREBOARD</span><span>HAMMER EFFICIENCY ${tel.hammerEffPct}%</span></div>
            <table class="end-table">
              <thead>
                <tr><th>TEAM</th>${cols.map((e) => `<th>END ${e.end}</th>`).join('')}<th>TOTAL</th></tr>
              </thead>
              <tbody>
                <tr><td class="team-col" style="color:#b8322a">CRIMSON</td>${cols.map((e) => `<td>${e.red}</td>`).join('')}<td class="total">${tel.redTotal}</td></tr>
                <tr><td class="team-col" style="color:#1d4469">NAVY</td>${cols.map((e) => `<td>${e.blue}</td>`).join('')}<td class="total">${tel.blueTotal}</td></tr>
              </tbody>
            </table>
          </div>
          <div class="report-card grow">
            <div class="card-title"><span>SHOT-BY-SHOT WEIGHT ACCURACY &amp; MELT BOOST</span><span>AVG ${tel.avgAccuracy}%</span></div>
            <canvas id="debrief-chart" class="chart-canvas" width="640" height="220"></canvas>
          </div>
        </div>
        <div class="debrief-col">
          <div class="kpi-row">
            <div class="kpi-box"><div class="kpi-label">Melt Coverage</div><div class="kpi-num">${tel.meltCoveragePct}%</div></div>
            <div class="kpi-box"><div class="kpi-label">Peak Groove</div><div class="kpi-num">${tel.peakMeltPct}%</div></div>
            <div class="kpi-box"><div class="kpi-label">Avg Curl Δ</div><div class="kpi-num">-${tel.avgCurlDelta}°</div></div>
            <div class="kpi-box"><div class="kpi-label">Max Boost</div><div class="kpi-num">+${tel.maxBoostPct}% V</div></div>
          </div>
          <div class="report-card">
            <div class="card-title"><span>CARVED MELT-TRACK HEATMAP</span><span>CYAN=GROOVE &middot; AMBER=HOT</span></div>
            <canvas id="debrief-heat" class="heat-canvas" width="460" height="145"></canvas>
          </div>
          <div class="report-card">
            <div class="card-title"><span>HIGHLIGHT SHOT OF THE MATCH</span><span>KEY MOMENT</span></div>
            <div style="font-family:var(--serif);font-size:16px;font-weight:700;color:#b8322a">${tel.bestShot.label || 'DOUBLE TAKE-OUT'}</div>
            <div style="font-family:var(--mono);font-size:11px;color:#3d4852">${tel.bestShot.detail || 'Carved lane · +24% V · +42% WIN'}</div>
          </div>
          <div class="medal-banner">
            <div class="medal-crest" aria-hidden="true">
              <svg viewBox="0 0 48 48" width="44" height="44">
                <circle cx="24" cy="24" r="19" fill="none" stroke="#5a3b0c" stroke-width="2" stroke-dasharray="3 2.5"/>
                <circle cx="24" cy="24" r="11" fill="#b8322a" stroke="#fff3c4" stroke-width="2"/>
                <rect x="18" y="21.5" width="12" height="5" rx="2.5" fill="#241a10"/>
                <circle cx="24" cy="24" r="1.8" fill="#f3cd70"/>
              </svg>
            </div>
            <div class="medal-copy">
              <h3>${tel.medal.grade} &middot; ${tel.medal.title}</h3>
              <p>${tel.medal.subtitle}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const chartEl = container.querySelector('#debrief-chart');
  if (chartEl) drawAccuracyChart(chartEl, tel.shots);
  const heatEl = container.querySelector('#debrief-heat');
  if (heatEl) drawMeltHeatmap(heatEl, state.meltGrid);
}
