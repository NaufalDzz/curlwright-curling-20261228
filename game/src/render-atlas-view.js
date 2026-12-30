/**
 * Editorial 6-Rink Bonspiel Career & Ice Atlas with live procedural mini-sheets.
 */

import { RINKS } from './define-rinks.js';
import { getSkip, STONE_FINISHES } from './define-skips.js';

function paintMiniSheet(canvas, rink) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = rink.apronTop;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = rink.wallColor;
  ctx.fillRect(8, 8, w - 16, h - 16);

  const g = ctx.createLinearGradient(0, 11, 0, h - 11);
  g.addColorStop(0, rink.iceAlt);
  g.addColorStop(0.5, rink.iceBase);
  g.addColorStop(1, rink.iceAlt);
  ctx.fillStyle = g;
  ctx.fillRect(10, 11, w - 20, h - 22);

  // Hog line & tee line
  ctx.strokeStyle = rink.lineColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.48, 11);
  ctx.lineTo(w * 0.48, h - 11);
  ctx.stroke();

  // Concentric house rings
  const hx = w * 0.77;
  const hy = h * 0.5;
  const rings = [
    [34, rink.outerRing],
    [23, rink.iceBase],
    [13, rink.innerRing],
    [5, rink.buttonRing],
  ];
  for (const [r, col] of rings) {
    ctx.beginPath();
    ctx.arc(hx, hy, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }

  // Carved melt curve accent (unique curvature per rink!)
  const bend = (rink.curlIndex - 0.9) * 56;
  ctx.strokeStyle = rink.meltColor;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(28, hy + 10);
  ctx.quadraticCurveTo(w * 0.44, hy - bend, hx - 6, hy - 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Unique mini granite stone layout per rink palette
  const idxSeed = rink.name.length * 3 + Math.round(rink.curlIndex * 10);
  const layouts = [
    [[hx - 16, hy - 12, '#be322a'], [hx + 8, hy + 6, '#1d4469'], [w * 0.56, hy + 12, '#be322a']],
    [[hx - 6, hy + 4, '#1d4469'], [hx - 24, hy - 18, '#be322a'], [w * 0.62, hy - 12, '#1d4469']],
    [[hx + 12, hy - 14, '#be322a'], [hx - 12, hy + 16, '#1d4469'], [w * 0.58, hy + 4, '#be322a']],
  ];
  const stones = layouts[idxSeed % layouts.length];
  for (const [sx, sy, col] of stones) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.arc(sx + 2, sy + 2, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f0cf7b';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

export function renderAtlasView(state, container, onSelectRink) {
  if (state.mode !== 'bonspiel') {
    container.classList.add('hidden');
    return;
  }
  container.classList.remove('hidden');

  const wonCount = state.bonspielProgress.filter((p) => p.status === 'won').length;
  const tips = [
    'Balanced club speed; carve an early in-turn channel.',
    'Crosswind pushes left-to-right near the far hog line.',
    'Heavy curl bites hard — sweep straight to hold line.',
    'Thawed fast lanes amplify every melt groove by 1.5x.',
    'Razor arena glass runs deep; use feather-soft weight.',
    'Strongest crosswind drift; freeze tight behind cover.',
  ];
  const cards = RINKS.map((rink, idx) => {
    const skip = getSkip(rink.skipId);
    const prog = state.bonspielProgress[idx] || { status: 'open', score: '—' };
    const tagCls = prog.status === 'won' ? 'won' : (prog.status === 'next' ? 'next' : '');
    const tagText = prog.status === 'won' ? `WON ${prog.score}` : (prog.status === 'next' ? 'CURRENT STAGE' : 'OPEN');
    const bitePct = Math.round((rink.pebbleBite / 1.35) * 100);
    const curlPct = Math.round((rink.curlIndex / 1.45) * 100);
    const driftPct = Math.round((Math.abs(rink.windDrift) / 15) * 100);

    return `
      <article class="rink-card ${idx === state.rinkIndex ? 'selected' : ''}" data-rink="${idx}">
        <canvas class="rink-thumb" width="380" height="122" data-mini="${idx}"></canvas>
        <div class="rink-row">
          <span class="rink-name">${idx + 1}. ${rink.name}</span>
          <span class="rink-tag ${tagCls}">${tagText}</span>
        </div>
        <div style="font-size:11px;color:#52606d;font-weight:600;">${rink.location} &middot; ${rink.condition}</div>
        <div style="font-size:10.5px;color:#3d4852;font-style:italic;line-height:1.28;">&ldquo;${tips[idx]}&rdquo;</div>
        <div class="rink-spec">
          <div class="spec-cell"><span>BITE ${rink.pebbleBite.toFixed(2)}</span><div class="spec-bar"><i style="width:${bitePct}%"></i></div></div>
          <div class="spec-cell"><span>CURL ${rink.curlIndex.toFixed(2)}</span><div class="spec-bar"><i style="width:${curlPct}%;background:#b8322a"></i></div></div>
          <div class="spec-cell"><span>DRIFT ${Math.abs(rink.windDrift).toFixed(0)}</span><div class="spec-bar"><i style="width:${driftPct}%;background:#c9973b"></i></div></div>
        </div>
        <div class="rink-foot">
          <span>VS ${skip.name} (${skip.archetype})</span>
          <span>&#9733; ${rink.trophy}</span>
        </div>
      </article>
    `;
  }).join('');

  const finishesHtml = STONE_FINISHES.map((f) => `
    <span class="finish-chip" style="opacity:${f.unlocked ? 1 : 0.45}">
      <span class="finish-dot" style="background:${f.band}"></span>
      <span>${f.name}</span>
    </span>
  `).join('');

  container.innerHTML = `
    <div class="sheet-panel">
      <div class="panel-header">
        <div>
          <div class="panel-kicker">NORDIC GRAND BONSPIEL &middot; 6-STAGE CAREER &amp; ICE ATLAS</div>
          <h2 class="panel-title">Choose a Club Sheet &amp; Read Its Pebble</h2>
        </div>
        <div class="panel-stats">
          <span>STAGES WON <strong>${wonCount}/6</strong></span>
          <span>TROPHIES <strong>${wonCount}</strong></span>
          <span>CLICK ANY RINK TO PLAY</span>
        </div>
      </div>
      <div class="atlas-grid">${cards}</div>
      <div class="finish-strip">
        <span>GRANITE STONE FINISHES</span>
        <div class="finish-items">${finishesHtml}</div>
      </div>
    </div>
  `;

  container.querySelectorAll('canvas[data-mini]').forEach((c) => {
    const idx = Number(c.getAttribute('data-mini'));
    paintMiniSheet(c, RINKS[idx]);
  });
  container.querySelectorAll('[data-rink]').forEach((card) => {
    card.addEventListener('click', (e) => {
      e.stopPropagation();
      onSelectRink(Number(card.getAttribute('data-rink')));
    });
  });
}
