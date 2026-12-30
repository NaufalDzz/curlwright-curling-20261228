/**
 * Full keyboard, mouse aim/drag, and vigorous mouse-scrub sweeping input binder.
 */

import { MATCH_RULES, SHEET } from './define-constants.js';

export function bindInputs(canvas, state, camera, actions) {
  let lastMouseX = null;
  let lastMouseY = null;
  let isDraggingAim = false;

  function screenToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - camera.offsetX) / camera.scale,
      y: (sy - camera.offsetY) / camera.scale,
    };
  }

  function updateAimFromPoint(wx, wy) {
    const startY = state.powerPlayActive ? (state.aimSpin > 0 ? -52 : 52) : 0;
    const dx = Math.max(80, wx - SHEET.releaseX);
    const dy = wy - startY;
    state.aimAngle = Math.max(-0.42, Math.min(0.42, Math.atan2(dy, dx)));
    const distNorm = Math.max(0, Math.min(1, (wx - 320) / 820));
    state.aimWeight = MATCH_RULES.minWeight + distNorm * (MATCH_RULES.maxWeight - MATCH_RULES.minWeight);
  }

  canvas.addEventListener('pointerdown', (e) => {
    actions.unlockAudio();
    if (state.mode !== 'play') return;
    if (state.phase === 'aim') {
      isDraggingAim = true;
      const pt = screenToWorld(e.clientX, e.clientY);
      updateAimFromPoint(pt.x, pt.y);
      actions.onChange();
    } else if (state.phase === 'slide') {
      state.sweepKeyDown = true;
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (state.mode !== 'play') return;
    if (state.phase === 'slide') {
      if (lastMouseX !== null) {
        const move = Math.hypot(e.clientX - lastMouseX, e.clientY - lastMouseY);
        if (move > 2) state.mouseScrubEnergy = Math.min(1, state.mouseScrubEnergy + move * 0.032);
      }
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    } else if (isDraggingAim && state.phase === 'aim') {
      const pt = screenToWorld(e.clientX, e.clientY);
      updateAimFromPoint(pt.x, pt.y);
      actions.onChange();
    }
  });

  window.addEventListener('pointerup', () => {
    if (isDraggingAim && state.phase === 'aim') {
      isDraggingAim = false;
      actions.throwStone();
    }
    state.sweepKeyDown = false;
    lastMouseX = null;
    lastMouseY = null;
  });

  window.addEventListener('keydown', (e) => {
    actions.unlockAudio();
    const k = e.key.toLowerCase();

    if (k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright' || k === ' ') {
      e.preventDefault();
    }

    if (state.mode === 'tactic' && (k === '1' || k === '2' || k === '3')) {
      actions.pickChoice(Number(k) - 1);
      return;
    }

    if (k === 'q' || k === 'e') {
      state.aimSpin = k === 'q' ? -1 : 1;
      actions.onChange();
    } else if (k === 'p') {
      actions.togglePowerPlay();
    } else if (k === 'b') {
      actions.toggleMode('bonspiel');
    } else if (k === 'd') {
      actions.toggleMode('debrief');
    } else if (k === 'm') {
      actions.toggleMute();
    } else if (k === 'r') {
      actions.restartMatch();
    } else if (k === 'arrowleft' || k === 'a') {
      state.aimAngle = Math.max(-0.42, state.aimAngle - 0.022);
      actions.onChange();
    } else if (k === 'arrowright') {
      state.aimAngle = Math.min(0.42, state.aimAngle + 0.022);
      actions.onChange();
    } else if (k === 'w' || k === 'arrowup') {
      state.aimWeight = Math.min(MATCH_RULES.maxWeight, state.aimWeight + 0.03);
      actions.onChange();
    } else if (k === 's' || k === 'arrowdown') {
      state.aimWeight = Math.max(MATCH_RULES.minWeight, state.aimWeight - 0.03);
      actions.onChange();
    } else if (k === ' ') {
      if (state.mode === 'play' && state.phase === 'aim') {
        actions.throwStone();
      } else if (state.mode === 'play' && state.phase === 'slide') {
        state.sweepKeyDown = true;
      } else if (state.mode === 'bonspiel' || state.mode === 'debrief') {
        actions.toggleMode('play');
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === ' ') state.sweepKeyDown = false;
  });
}
