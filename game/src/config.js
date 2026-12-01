// Emberfall tuning: every number the rules use lives here, so a balance pass
// touches one file and nothing else.
export const WORLD_W = 2400;
export const WORLD_H = 1800;
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const STEP = 1 / 60;
export const PLAYER_SPEED = 215;
export const PLAYER_RADIUS = 16;
export const GATHER_RANGE = 64;
export const GATHER_COOLDOWN = 0.35;

// One full day is 150 s: 90 s of daylight to gather and build, 60 s of night
// when the Gloomwolves come out. Night is when the fire matters.
export const DAY_LENGTH = 150;
export const DAY_FRACTION = 0.6; // first 60% of the cycle is day
export const DAYS_TO_WIN = 3;

export const HUNGER_DRAIN = 0.28; // per second while playing
export const STARVE_DAMAGE = 1.6; // hp per second at 0 hunger
export const WOLF_DAMAGE = 9;
export const WOLF_HP = 100;
export const SPEAR_DAMAGE = 34;
export const SPEAR_RANGE = 86;
export const SWING_TIME = 0.32;
export const SWING_COOLDOWN = 0.45;
export const FIRE_LIGHT_RADIUS = 190;
export const PLAYER_LIGHT_RADIUS = 120;
export const FIRE_FUEL_DRAIN = 0.55; // per second
export const FIRE_FUEL_MAX = 100;

export const RECIPES = {
  campfire: { wood: 5, stone: 3, label: 'Campfire', key: '1', hint: 'light that holds the wolves back' },
  spear: { wood: 3, fiber: 2, label: 'Ember Spear', key: '2', hint: '34 damage, 3 hits fells a wolf' },
  meal: { berry: 3, label: 'Roast Berry Meal', key: '3', hint: 'needs a lit campfire nearby · +60 hunger, +10 health' },
};

export const BEST_KEY = 'emberfall-best-days';
