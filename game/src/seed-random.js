/**
 * Deterministic seeded PRNG (Mulberry32) and URL query parameter parser.
 */

export function createRng(seedValue) {
  let state = (Number(seedValue) >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, min, max) {
  return min + (max - min) * rng();
}

export function parseParams() {
  const params = new URLSearchParams(window.location.search);
  const rawSeed = params.get('seed');
  const seed = rawSeed !== null && Number.isFinite(Number(rawSeed)) ? Math.floor(Number(rawSeed)) : 1;
  const shot = (params.get('shot') || '').trim().toLowerCase();
  const rinkParam = params.get('rink');
  const rinkIndex = rinkParam !== null && Number.isFinite(Number(rinkParam))
    ? Math.max(0, Math.min(5, Math.floor(Number(rinkParam))))
    : null;
  return { shot, seed, rinkIndex };
}
