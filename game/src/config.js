// config.js — every tuning number for Ashen Vale in one place.
// Day/night lengths, costs, damage, speeds and spawn rates live here so the
// balance can be read (and changed) without touching the game logic.
export const CONFIG = {
  worldWidth: 2600,
  worldHeight: 1800,
  viewWidth: 1280,
  viewHeight: 720,

  // A full day: daylight to gather, dusk as a warning, night when the hunt
  // begins, dawn as the reward for surviving.
  dayLength: 75,
  duskLength: 12,
  nightLength: 60,
  dawnLength: 10,
  daysToWin: 3,

  playerSpeed: 210,
  playerSprintMultiplier: 1.45,
  playerRadius: 16,
  playerMaxHealth: 100,
  playerMaxHunger: 100,
  hungerDrainPerSecond: 0.55,
  hungerDrainNightMultiplier: 1.6,
  hungerDrainSprintMultiplier: 1.8,
  starveDamagePerSecond: 3,
  healthRegenNearShelter: 1.2,

  // Gathering: base hits per node, axe halves the work.
  gatherHitsTree: 3,
  gatherHitsRock: 3,
  gatherHitsBush: 1,
  gatherHitsFiber: 1,
  gatherHitsMushroom: 1,
  gatherRange: 64,
  axeSpeedMultiplier: 2,

  // Campfire: light radius, fuel seconds per wood, wolves will not cross in.
  fireLightRadius: 280,
  fireFuelPerWood: 25,
  fireStartFuel: 60,
  fireMaxFuel: 240,
  torchLightRadius: 190,
  torchBurnSeconds: 100,

  // Shelter: sleeping skips the night but costs hunger; standing near it heals.
  sleepHungerCost: 30,
  sleepHeal: 25,

  // Creatures.
  wolfHealth: 3,
  wolfSpeed: 150,
  wolfDamage: 9,
  wolfAttackCooldown: 1.1,
  wolfNightSpawnInterval: 7,
  wolfMaxNight: 7,
  wispHealth: 1,
  wispSpeed: 120,
  wispBoltDamage: 4,
  wispBoltHungerDrain: 6,
  wispNightSpawnInterval: 11,
  wispMaxNight: 4,
  boarHealth: 2,
  boarSpeed: 95,
  boarChargeSpeed: 260,
  boarDamage: 12,
  boarDayMax: 3,

  // Combat.
  spearRange: 78,
  spearArc: 1.15,
  spearCooldown: 0.42,
  spearDamage: 1,
  snareTriggerRadius: 46,

  // Weather: rain starts on day 2+, fog rolls in at dawn.
  rainChancePerDay: 0.55,
  rainMinLength: 18,
  rainMaxLength: 34,
  rainFireDrainMultiplier: 2,
};

// Resource kinds the player can carry.
export const RESOURCES = ['wood', 'stone', 'fiber', 'berry', 'mushroom', 'flint', 'meat'];

export const RESOURCE_LABEL = {
  wood: 'Wood',
  stone: 'Stone',
  fiber: 'Fiber',
  berry: 'Berry',
  mushroom: 'Mushroom',
  flint: 'Flint',
  meat: 'Meat',
};

// Inventory slots shown in the HUD, in order.
export const INVENTORY_SLOTS = ['wood', 'stone', 'fiber', 'berry', 'mushroom', 'flint', 'meat', 'meal'];
