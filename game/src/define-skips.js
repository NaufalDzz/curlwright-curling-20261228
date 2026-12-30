/**
 * Three distinct AI Skip personalities and unlockable granite stone finishes.
 */

export const SKIPS = Object.freeze({
  guarder: {
    id: 'guarder',
    name: 'Astrid Lind',
    archetype: 'Guarder',
    motto: 'Clutters the front door and freezes behind cover.',
    accuracy: 0.72,
    takeoutBias: 0.25,
    guardBias: 0.85,
    sweepSkill: 0.78,
  },
  hitter: {
    id: 'hitter',
    name: 'Callum Reid',
    archetype: 'Hitter',
    motto: 'Clears the rings with heavy peel-weight double take-outs.',
    accuracy: 0.8,
    takeoutBias: 0.9,
    guardBias: 0.2,
    sweepSkill: 0.72,
  },
  drawer: {
    id: 'drawer',
    name: 'Henrik Sol',
    archetype: 'Precision Drawer',
    motto: 'Rides your melted grooves straight to the pin.',
    accuracy: 0.88,
    takeoutBias: 0.45,
    guardBias: 0.45,
    sweepSkill: 0.92,
  },
});

export const STONE_FINISHES = Object.freeze([
  { id: 'aberdeen', name: 'Aberdeen Speckle', outer: '#7a7570', band: '#b8322a', speck: '#c8c2b6', unlocked: true },
  { id: 'amber', name: 'Nordic Amber', outer: '#7d6852', band: '#c45b28', speck: '#e0c69a', unlocked: true },
  { id: 'moss', name: 'Highland Moss', outer: '#5e6b62', band: '#287a56', speck: '#bcc7bd', unlocked: true },
  { id: 'basalt', name: 'Midnight Basalt', outer: '#434b54', band: '#1d3c5c', speck: '#8998a8', unlocked: false },
  { id: 'ochre', name: 'Royal Ochre', outer: '#6f5f42', band: '#c9973b', speck: '#ead5a2', unlocked: false },
  { id: 'aurora', name: 'Aurora Silver', outer: '#6c7c88', band: '#1884b0', speck: '#d4e9f2', unlocked: false },
]);

export function getSkip(skipId) {
  return SKIPS[skipId] || SKIPS.drawer;
}
