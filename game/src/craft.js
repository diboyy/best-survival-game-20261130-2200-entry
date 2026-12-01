// craft.js — every recipe in Ashen Vale. Each craftable answers a specific
// threat, so the choice is never cosmetic: axe beats the clock, torch beats
// the dark, fire beats the wolves, shelter beats the night, spear beats the
// teeth, food beats hunger, bandage beats wounds, snare beats the hunt.
// Recipes are shared by the rules (player.js) and the HUD (hud.js).
export const RECIPES = [
  {
    id: 'axe',
    name: 'Stone Axe',
    key: '1',
    cost: { wood: 2, stone: 1 },
    needs: null,
    blurb: 'Gather 2x faster. Beats the clock.',
    once: true,
  },
  {
    id: 'torch',
    name: 'Pine Torch',
    key: '2',
    cost: { wood: 1, fiber: 1 },
    needs: null,
    blurb: 'Portable light. Wisps keep their distance.',
    once: false,
  },
  {
    id: 'campfire',
    name: 'Campfire',
    key: '3',
    cost: { wood: 5, stone: 3 },
    needs: null,
    blurb: 'Light + warmth. Wolves will not cross its glow.',
    once: false,
  },
  {
    id: 'shelter',
    name: 'Lean-to Shelter',
    key: '4',
    cost: { wood: 6, fiber: 4 },
    needs: null,
    blurb: 'Sleep through the night (-30 hunger, +25 health).',
    once: false,
  },
  {
    id: 'spear',
    name: 'Ember Spear',
    key: '5',
    cost: { wood: 3, fiber: 2, flint: 1 },
    needs: null,
    blurb: 'Reach + power. 3 hits drive a wolf off.',
    once: true,
  },
  {
    id: 'meal',
    name: 'Roast Meal',
    key: '6',
    cost: { berry: 3, mushroom: 1 },
    needs: 'campfire',
    blurb: 'Cooked at a fire. +70 hunger, +15 health.',
    once: false,
  },
  {
    id: 'stew',
    name: 'Boar Stew',
    key: '7',
    cost: { meat: 2, mushroom: 1 },
    needs: 'campfire',
    blurb: 'Cooked at a fire. +90 hunger, +25 health.',
    once: false,
  },
  {
    id: 'bandage',
    name: 'Moss Bandage',
    key: '8',
    cost: { fiber: 2, mushroom: 1 },
    needs: null,
    blurb: 'Field dressing. +30 health right now.',
    once: false,
  },
  {
    id: 'snare',
    name: 'Snare Trap',
    key: '9',
    cost: { wood: 2, fiber: 2 },
    needs: null,
    blurb: 'Set it and step back. Catches the next wolf.',
    once: false,
  },
];

export function recipeById(id) {
  return RECIPES.find((r) => r.id === id);
}

export function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, n]) => (inv[k] || 0) >= n);
}

export function payCost(inv, cost) {
  for (const [k, n] of Object.entries(cost)) inv[k] = (inv[k] || 0) - n;
}

export function missingCost(inv, cost) {
  return Object.entries(cost)
    .filter(([k, n]) => (inv[k] || 0) < n)
    .map(([k, n]) => `${n - (inv[k] || 0)} ${k}`);
}
