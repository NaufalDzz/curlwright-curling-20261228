/**
 * Application bootstrapper: DPR canvas sizing, fixed-timestep loop, scene switching,
 * shot verification hooks, and clean offline execution.
 */

import { CAMERA, MATCH_RULES, SHEET, TEAM_AI, TEAM_PLAYER } from './define-constants.js';
import { getRinkByIndex } from './define-rinks.js';
import { parseParams } from './seed-random.js';
import { createAudioEngine } from './build-audio.js';
import { createGameState, resetEndStones, spawnCallout } from './create-game-state.js';
import { clearMeltGrid } from './pebble-melt-grid.js';
import { stepStones } from './step-physics.js';
import { resolveStoneCollisions } from './resolve-collisions.js';
import { planAiShot } from './plan-ai-shot.js';
import { loadShotScenario } from './load-shot-scenario.js';
import { finishShot, launchStone, updateEffects } from './run-shot-flow.js';
import { renderSheet } from './render-sheet.js';
import { renderMeltLayer } from './render-melt-layer.js';
import { renderStones } from './render-stones.js';
import { renderOverlays } from './render-overlays.js';
import { renderHud } from './render-hud.js';
import { renderDecisionCard } from './render-decision-card.js';
import { renderAtlasView } from './render-atlas-view.js';
import { renderDebriefView } from './render-debrief-view.js';
import { bindInputs } from './bind-inputs.js';

const canvas = document.getElementById('sheet-canvas');
const ctx = canvas.getContext('2d');
const els = {
  scoreboard: document.getElementById('scoreboard'),
  bottom: document.getElementById('hud-bottom'),
  decision: document.getElementById('decision-overlay'),
  atlas: document.getElementById('atlas-overlay'),
  debrief: document.getElementById('debrief-overlay'),
};

const params = parseParams();
const initialRink = params.rinkIndex !== null
  ? params.rinkIndex
  : (params.shot === 'tactic' ? 1 : 0);

const state = createGameState({ rinkIndex: initialRink, seed: params.seed });
const audio = createAudioEngine();
const camera = { scale: 1, offsetX: 0, offsetY: 0 };
let freezeShot = Boolean(params.shot);
let lastTime = performance.now();
let accum = 0;

if (params.shot) {
  loadShotScenario(state, params.shot);
  state.rink = getRinkByIndex(state.rinkIndex);
}

function resizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.max(1, Math.floor(w * dpr));
  canvas.height = Math.max(1, Math.floor(h * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const worldW = CAMERA.worldRight - CAMERA.worldLeft;
  const worldH = CAMERA.worldBottom - CAMERA.worldTop;
  const usableTop = 76;
  const usableBot = 58;
  const availH = Math.max(200, h - usableTop - usableBot);
  camera.scale = Math.min(w / worldW, availH / worldH);
  camera.offsetX = (w - worldW * camera.scale) * 0.5 - CAMERA.worldLeft * camera.scale;
  camera.offsetY = usableTop + (availH - worldH * camera.scale) * 0.5 - CAMERA.worldTop * camera.scale;
}

function syncDom() {
  renderHud(state, els, { onAction: handleAction });
  renderDecisionCard(state, els.decision, (idx) => {
    const ch = state.choices[idx];
    if (!ch) return;
    freezeShot = false;
    state.selectedChoice = idx;
    state.mode = 'play';
    state.aimAngle = ch.angle;
    state.aimWeight = ch.weight;
    state.aimSpin = ch.spin;
    launchStone(state, TEAM_PLAYER, ch.angle, ch.weight, ch.spin, ch.sweep);
    syncDom();
  });
  renderAtlasView(state, els.atlas, (idx) => {
    freezeShot = false;
    state.rinkIndex = idx;
    state.rink = getRinkByIndex(idx);
    state.mode = 'play';
    state.scores = [0, 0];
    state.end = 1;
    state.endHistory = [];
    clearMeltGrid(state.meltGrid);
    resetEndStones(state);
    syncDom();
  });
  renderDebriefView(state, els.debrief);
}

function handleAction(action) {
  audio.unlock();
  freezeShot = false;
  if (action === 'spin') state.aimSpin *= -1;
  else if (action === 'power' && !state.powerPlayUsed[TEAM_PLAYER]) state.powerPlayActive = !state.powerPlayActive;
  else if (action === 'throw' && state.phase === 'aim') launchStone(state, TEAM_PLAYER, state.aimAngle, state.aimWeight, state.aimSpin, 0.2);
  else if (action === 'atlas') state.mode = state.mode === 'bonspiel' ? 'play' : 'bonspiel';
  else if (action === 'debrief') state.mode = state.mode === 'debrief' ? 'play' : 'debrief';
  else if (action === 'mute') state.muted = audio.setMuted(!state.muted);
  syncDom();
}

bindInputs(canvas, state, camera, {
  unlockAudio: () => audio.unlock(),
  onChange: syncDom,
  throwStone: () => {
    freezeShot = false;
    if (state.phase === 'aim') {
      launchStone(state, TEAM_PLAYER, state.aimAngle, state.aimWeight, state.aimSpin, 0.2);
      syncDom();
    }
  },
  pickChoice: (idx) => {
    const ch = state.choices[idx];
    if (!ch) return;
    freezeShot = false;
    state.selectedChoice = idx;
    state.mode = 'play';
    launchStone(state, TEAM_PLAYER, ch.angle, ch.weight, ch.spin, ch.sweep);
    syncDom();
  },
  togglePowerPlay: () => handleAction('power'),
  toggleMode: (target) => {
    freezeShot = false;
    state.mode = state.mode === target ? 'play' : target;
    syncDom();
  },
  toggleMute: () => handleAction('mute'),
  restartMatch: () => {
    freezeShot = false;
    state.scores = [0, 0];
    state.end = 1;
    state.endHistory = [];
    state.shotLog = [];
    state.mode = 'play';
    clearMeltGrid(state.meltGrid);
    resetEndStones(state);
    spawnCallout(state, SHEET.teeX - 180, -80, 'NEW MATCH', '#1d4469', 1.2);
    syncDom();
  },
});

function tick(dt) {
  state.clock += dt;
  if (freezeShot) return;
  if (state.mode === 'play' && state.phase === 'slide') {
    if (state.turn === TEAM_PLAYER) {
      const targetSweep = state.sweepKeyDown ? 1.0 : Math.min(1, state.mouseScrubEnergy);
      state.sweepLevel += (targetSweep - state.sweepLevel) * Math.min(1, dt * 12);
      state.mouseScrubEnergy *= Math.exp(-dt * 4.5);
    }
    const res = stepStones(state, dt, { carve: true, recordTrail: true });
    resolveStoneCollisions(state, (sp) => audio.playClack(sp));
    audio.updateContinuous(res.leadSpeed, state.sweepLevel);
    if (!res.anyMoving) {
      audio.updateContinuous(0, 0);
      finishShot(state, audio);
      syncDom();
    }
  } else if (state.mode === 'play' && state.phase === 'ai-think') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      const plan = planAiShot(state);
      launchStone(state, TEAM_AI, plan.angle, plan.weight, plan.spin, plan.sweep);
      syncDom();
    }
  }
  updateEffects(state, dt);
}

function drawFrame() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = state.rink.apronBottom;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(camera.offsetX, camera.offsetY);
  ctx.scale(camera.scale, camera.scale);
  renderSheet(ctx, state);
  renderMeltLayer(ctx, state);
  renderStones(ctx, state);
  renderOverlays(ctx, state);
  ctx.restore();
}

function loop(now) {
  const frameDt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  accum += frameDt;
  while (accum >= MATCH_RULES.fixedDt) {
    tick(MATCH_RULES.fixedDt);
    accum -= MATCH_RULES.fixedDt;
  }
  drawFrame();
  if (!freezeShot && Math.floor(state.clock * 10) !== Math.floor((state.clock - frameDt) * 10)) syncDom();
  requestAnimationFrame(loop);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
syncDom();
requestAnimationFrame(loop);
