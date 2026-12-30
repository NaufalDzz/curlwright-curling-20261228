/**
 * Regulation-inspired horizontal curling sheet constants and core rule copy.
 */

export const CORE_RULE_TEXT =
  "SWEEP MELTS A LIVE TRACK — EVERY BROOM STROKE BENDS THE NEXT STONE'S LINE";

export const SHEET = Object.freeze({
  length: 1200,
  halfWidth: 205,
  hackX: 88,
  releaseX: 122,
  nearHogX: 256,
  farHogX: 676,
  teeX: 970,
  backX: 1118,
  ring12: 148,
  ring8: 102,
  ring4: 58,
  button: 20,
  pin: 4,
  stoneRadius: 20,
  fgzMinX: 676,
  fgzMaxX: 1118,
});

export const MELT_GRID = Object.freeze({
  cols: 120,
  rows: 41,
  cellW: 10,
  cellH: 10,
});

export const MATCH_RULES = Object.freeze({
  endsPerMatch: 4,
  stonesPerTeam: 4,
  fgzProtectedStones: 3,
  minWeight: 0.35,
  maxWeight: 1.0,
  minSpeed: 290,
  maxSpeed: 545,
  defaultSpin: 1, // +1 In-Turn (clockwise / curves down +y), -1 Out-Turn (curves up -y)
  fixedDt: 1 / 120,
  stopSpeed: 3.6,
  restitution: 0.93,
});

export const CAMERA = Object.freeze({
  worldLeft: -16,
  worldRight: 1216,
  worldTop: -286,
  worldBottom: 286,
});

export const TEAM_PLAYER = 0; // Crimson Granite
export const TEAM_AI = 1; // Midnight Navy & Brass
