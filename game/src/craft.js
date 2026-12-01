// craft.js — the recipe book, in three tiers. Every recipe answers a
// threat, and the good ones force a choice: wood can feed the fire, become
// a palisade, or become a spear — never all three at once.
export const TIERS = [
  { id: 1, name: 'Tier I — Fieldcraft' },
  { id: 2, name: 'Tier II — Hearthcraft' },
  { id: 3, name: 'Tier III — Hollowcraft' },
];

// cost: {resource: amount}. requires: an item the player must already own.
// place: a structure this recipe builds at the player's feet / aim.
// effect: applied by player.js when the recipe is used (not crafted).
export const RECIPES = [
  {
    id: 'axe', name: 'Stone Axe', tier: 1, key: '1',
    cost: { wood: 2, stone: 2 },
    desc: 'Gather twice as fast. The first tool; everything else follows.',
  },
  {
    id: 'torch', name: 'Pine Torch', tier: 1, key: '2',
    cost: { wood: 1, fiber: 2 },
    desc: 'Portable light. Wisps keep their distance; warmth creeps back.',
  },
  {
    id: 'bandage', name: 'Moss Bandage', tier: 1, key: '3',
    cost: { fiber: 2, mushroom: 1 },
    desc: 'Use (8): +30 health. Mushrooms are medicine, not just food.',
    usable: true, heal: 30,
  },
  {
    id: 'rope', name: 'Fiber Rope', tier: 1, key: '4',
    cost: { fiber: 3 },
    desc: 'Snares and palisades both need it. Rope is the Hollow’s currency.',
  },
  {
    id: 'fire', name: 'Campfire', tier: 2, key: '5',
    cost: { wood: 4, stone: 2 },
    place: 'fire',
    desc: 'Light and warmth. Wolves will not cross its glow. Feed it (Q).',
  },
  {
    id: 'shelter', name: 'Lean-to Shelter', tier: 2, key: '6',
    cost: { wood: 5, fiber: 3 },
    place: 'shelter',
    desc: 'Sleep (Z) beside it to skip the night: −hunger, −thirst, +health.',
  },
  {
    id: 'spear', name: 'Ember Spear', tier: 2, key: '7',
    cost: { wood: 3, flint: 1 },
    desc: 'Swing (Space/click). One flint, one spear — the night’s answer.',
  },
  {
    id: 'snare', name: 'Snare Trap', tier: 2, key: '8',
    cost: { rope: 1, wood: 1 },
    place: 'snare',
    desc: 'Catches the next wolf or boar that steps in. One use.',
  },
  {
    id: 'collector', name: 'Rain Collector', tier: 2, key: '9',
    cost: { wood: 3, fiber: 2 },
    place: 'collector',
    desc: 'Catches rain as clean water. Drink (X) beside it — no sickness.',
  },
  {
    id: 'meal', name: 'Roast Meal', tier: 2, key: '0',
    cost: { mushroom: 1, berry: 2 },
    requires: 'fire',
    desc: 'Cooked at a fire (C to eat): +38 hunger. Raw food is a poor meal.',
    usable: true, hunger: 38,
  },
  {
    id: 'lance', name: 'Thorn Lance', tier: 3, key: 'Q',
    cost: { spear: 0, wood: 2, flint: 2, fiber: 2 },
    requires: 'spear',
    desc: 'Upgrades the Ember Spear: longer reach, double damage. Boss-hunter.',
  },
  {
    id: 'palisade', name: 'Palisade Wall', tier: 3, key: 'W',
    cost: { wood: 4, rope: 1 },
    place: 'palisade',
    desc: 'A staked wall. Wolves and boars cannot cross it; the Stag can break it.',
  },
  {
    id: 'spikes', name: 'Spike Trap', tier: 3, key: 'E',
    cost: { wood: 3, flint: 1 },
    place: 'spikes',
    desc: 'Hidden stakes. Chargers impale themselves — boars, wolves, the Stag.',
  },
  {
    id: 'stew', name: 'Boar Stew', tier: 3, key: 'R',
    cost: { meat: 1, mushroom: 1, herb: 1 },
    requires: 'fire',
    desc: 'Cooked at a fire (C to eat): +55 hunger, +15 health. A feast.',
    usable: true, hunger: 55, heal: 15,
  },
  {
    id: 'tonic', name: 'Herbal Tonic', tier: 3, key: 'T',
    cost: { herb: 2, mushroom: 1 },
    desc: 'Use (8): cures sickness, +20 health. The pond’s price, repaid.',
    usable: true, heal: 20, curesSick: true,
  },
  {
    id: 'waterskin', name: 'Waterskin', tier: 3, key: 'Y',
    cost: { fiber: 2, rope: 1 },
    desc: 'Carry clean water. Drink (X) anywhere: +40 thirst, no sickness.',
    usable: true, thirst: 40,
  },
];

export function recipeById(id) {
  return RECIPES.find((r) => r.id === id);
}

export function recipeByKey(key) {
  return RECIPES.find((r) => r.key.toLowerCase() === key.toLowerCase());
}

// True when the player can afford the recipe right now (and meets any
// requirement). Fire-required recipes need a lit campfire within reach.
export function canCraft(player, recipe, nearFire) {
  if (recipe.requires === 'fire' && !nearFire) return false;
  if (recipe.requires === 'spear' && !player.hasSpear) return false;
  for (const [res, n] of Object.entries(recipe.cost)) {
    if (res === 'spear') continue;
    if ((player.inv[res] || 0) < n) return false;
  }
  return true;
}

export function payCost(player, recipe) {
  for (const [res, n] of Object.entries(recipe.cost)) {
    if (res === 'spear') continue;
    player.inv[res] = (player.inv[res] || 0) - n;
  }
}
