/**
 * Updates the top editorial scoreboard and bottom control rail HUD.
 */

import { MATCH_RULES, TEAM_AI, TEAM_PLAYER } from './define-constants.js';
import { countStonesRemaining } from './evaluate-house.js';
import { computeMeltStats } from './pebble-melt-grid.js';

function renderPips(count, cls) {
  let html = '';
  for (let i = 0; i < MATCH_RULES.stonesPerTeam; i += 1) {
    html += `<span class="sb-pip ${i < count ? cls : ''}"></span>`;
  }
  return html;
}

export function renderHud(state, els, handlers) {
  const redRem = countStonesRemaining(state, TEAM_PLAYER);
  const blueRem = countStonesRemaining(state, TEAM_AI);
  const meltStats = computeMeltStats(state.meltGrid);
  const totalRem = redRem + blueRem;
  const endLabel = state.extraEnd ? 'EXTRA END' : `END ${Math.min(state.end, state.totalEnds)}/${state.totalEnds}`;

  const hideScoreboard = state.mode === 'bonspiel' || state.mode === 'debrief';
  els.scoreboard.classList.toggle('hidden', hideScoreboard);

  els.scoreboard.innerHTML = `
    <div class="sb-team ${state.turn === TEAM_PLAYER ? 'active' : ''}">
      <span class="sb-swatch red"></span>
      <span>RED</span>
      <span class="sb-score">${state.scores[TEAM_PLAYER]}</span>
      ${state.hammer === TEAM_PLAYER ? '<span class="sb-hammer">HAMMER</span>' : ''}
      <span class="sb-stones">${renderPips(redRem, 'red')}</span>
    </div>
    <span class="sb-sep"></span>
    <div class="sb-meta">
      <strong>${endLabel}</strong>
      <span>&middot;</span>
      <span>${totalRem} LEFT</span>
    </div>
    <span class="sb-sep"></span>
    <div class="sb-team ${state.turn === TEAM_AI ? 'active' : ''}">
      <span class="sb-stones">${renderPips(blueRem, 'blue')}</span>
      ${state.hammer === TEAM_AI ? '<span class="sb-hammer">HAMMER</span>' : ''}
      <span class="sb-score">${state.scores[TEAM_AI]}</span>
      <span>NAVY</span>
      <span class="sb-swatch blue"></span>
    </div>
    <span class="sb-sep"></span>
    <div class="sb-meta">
      <span class="sb-rink">${state.rink.name}</span>
      <span>&middot;</span>
      <span>${state.rink.condition}</span>
    </div>
  `;

  const wPct = Math.round(((state.aimWeight - MATCH_RULES.minWeight) / (MATCH_RULES.maxWeight - MATCH_RULES.minWeight)) * 100);
  const sPct = Math.round(state.sweepLevel * 100);
  const spinLabel = state.aimSpin > 0 ? 'IN-TURN ↻' : 'OUT-TURN ↺';
  const boostText = state.shotMetrics.peakMeltBoost > 0
    ? `+${state.shotMetrics.peakMeltBoost}% V · -${(state.shotMetrics.peakCurlDelta * 0.24).toFixed(1)}°`
    : `${meltStats.coveragePct.toFixed(1)}% MELT`;

  els.bottom.innerHTML = `
    <div class="ctrl-bar">
      <div class="ctrl-group">
        <span class="ctrl-label">Weight</span>
        <div class="meter-wrap"><div class="meter-fill" style="width:${wPct}%"></div></div>
        <span class="meter-val">${Math.round(state.aimWeight * 100)}%</span>
      </div>
      <div class="ctrl-group">
        <span class="ctrl-label">Sweep</span>
        <div class="meter-wrap" style="width:82px"><div class="meter-fill sweep" style="width:${sPct}%"></div></div>
      </div>
      <button class="pill-btn ${state.aimSpin > 0 ? 'active' : ''}" data-action="spin">${spinLabel} [Q/E]</button>
      <button class="pill-btn ${state.powerPlayActive ? 'power' : ''}" data-action="power">
        ${state.powerPlayActive ? 'POWER PLAY ON' : 'POWER PLAY [P]'}
      </button>
      <button class="pill-btn throw" data-action="throw">
        ${state.phase === 'slide' ? 'HOLD SPACE: SWEEP' : 'THROW [SPACE]'}
      </button>
      <span class="melt-pill">${boostText}</span>
      <button class="pill-btn ${state.mode === 'bonspiel' ? 'active' : ''}" data-action="atlas">ATLAS [B]</button>
      <button class="pill-btn ${state.mode === 'debrief' ? 'active' : ''}" data-action="debrief">DEBRIEF [D]</button>
      <button class="pill-btn" data-action="mute">${state.muted ? 'UNMUTE' : 'SFX [M]'}</button>
    </div>
  `;

  els.bottom.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      handlers.onAction(btn.getAttribute('data-action'));
    });
  });
}
