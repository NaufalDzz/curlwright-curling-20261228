/**
 * Procedural Web Audio foley for granite slide, broom sweeping, clacks, and horns.
 * Safely gated so headless Chromium without audio output never throws.
 */

export function createAudioEngine() {
  let ctx = null;
  let muted = false;
  let slideGain = null;
  let slideFilter = null;
  let sweepGain = null;
  let sweepFilter = null;
  let noiseBuffer = null;

  function ensureContext() {
    if (muted) return null;
    if (ctx) {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      const len = Math.floor(ctx.sampleRate * 1.5);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;

      const slideSrc = ctx.createBufferSource();
      slideSrc.buffer = noiseBuffer;
      slideSrc.loop = true;
      slideFilter = ctx.createBiquadFilter();
      slideFilter.type = 'bandpass';
      slideFilter.frequency.value = 340;
      slideFilter.Q.value = 2.4;
      slideGain = ctx.createGain();
      slideGain.gain.value = 0;
      slideSrc.connect(slideFilter).connect(slideGain).connect(ctx.destination);
      slideSrc.start();

      const sweepSrc = ctx.createBufferSource();
      sweepSrc.buffer = noiseBuffer;
      sweepSrc.loop = true;
      sweepFilter = ctx.createBiquadFilter();
      sweepFilter.type = 'bandpass';
      sweepFilter.frequency.value = 1450;
      sweepFilter.Q.value = 1.6;
      sweepGain = ctx.createGain();
      sweepGain.gain.value = 0;
      sweepSrc.connect(sweepFilter).connect(sweepGain).connect(ctx.destination);
      sweepSrc.start();
      return ctx;
    } catch {
      ctx = null;
      return null;
    }
  }

  function unlock() {
    ensureContext();
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    if (ctx && slideGain && sweepGain) {
      const t = ctx.currentTime;
      slideGain.gain.setTargetAtTime(0, t, 0.04);
      sweepGain.gain.setTargetAtTime(0, t, 0.04);
    }
    return muted;
  }

  function updateContinuous(stoneSpeed, sweepIntensity) {
    if (!ctx || muted || !slideGain || !sweepGain) return;
    try {
      const t = ctx.currentTime;
      const sNorm = Math.max(0, Math.min(1, stoneSpeed / 480));
      slideGain.gain.setTargetAtTime(sNorm * 0.055, t, 0.04);
      slideFilter.frequency.setTargetAtTime(220 + sNorm * 420, t, 0.05);
      const bNorm = Math.max(0, Math.min(1, sweepIntensity));
      sweepGain.gain.setTargetAtTime(bNorm * 0.075, t, 0.03);
      sweepFilter.frequency.setTargetAtTime(1150 + Math.sin(t * 24) * 320, t, 0.03);
    } catch {
      // ignore audio runtime quirks
    }
  }

  function playClack(impactSpeed) {
    if (muted || !ctx) return;
    try {
      const t = ctx.currentTime;
      const power = Math.max(0.15, Math.min(1, impactSpeed / 420));
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1650 + power * 450, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.065);
      gain.gain.setValueAtTime(0.24 * power, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.09);

      if (noiseBuffer) {
        const click = ctx.createBufferSource();
        click.buffer = noiseBuffer;
        const filt = ctx.createBiquadFilter();
        filt.type = 'highpass';
        filt.frequency.value = 1800;
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.12 * power, t);
        cg.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
        click.connect(filt).connect(cg).connect(ctx.destination);
        click.start(t);
        click.stop(t + 0.05);
      }
    } catch {
      // ignore
    }
  }

  function playEndHorn(won) {
    if (muted || !ctx) return;
    try {
      const t = ctx.currentTime;
      const freqs = won ? [261.63, 329.63, 392.0] : [220.0, 261.63, 311.13];
      for (const f of freqs) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const filt = ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.value = 900;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.045, t + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
        osc.connect(filt).connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.75);
      }
    } catch {
      // ignore
    }
  }

  return {
    unlock,
    setMuted,
    isMuted: () => muted,
    updateContinuous,
    playClack,
    playEndHorn,
  };
}
