// The survivor: movement, hunger and health, the inventory, crafting, eating,
// and the spear swing. One trade-off drives the game: wood either feeds the
// fire, becomes a spear, or is spent — never all three at once.
import {
  FIRE_LIGHT_RADIUS, GATHER_COOLDOWN, HUNGER_DRAIN, PLAYER_RADIUS, PLAYER_SPEED,
  RECIPES, SPEAR_DAMAGE, SPEAR_RANGE, STARVE_DAMAGE, SWING_COOLDOWN, SWING_TIME,
  WORLD_H, WORLD_W,
} from './config.js';

export function createPlayer(world) {
  const p = {
    x: WORLD_W / 2,
    y: WORLD_H / 2 - 120,
    hp: 100,
    hunger: 100,
    inv: { wood: 0, stone: 0, fiber: 0, berry: 0, meal: 0 },
    spear: false,
    swing: 0, // swing animation timer
    swingCooldown: 0,
    gatherCooldown: 0,
    hurtFlash: 0,
    facing: { dx: 0, dy: 1 },
    walkPhase: 0,
    moving: false,
    craftMenu: false,
    lastMessage: '',
    messageLife: 0,
  };

  function say(text) { p.lastMessage = text; p.messageLife = 3.2; }

  function canAfford(recipe) {
    return Object.entries(recipe).every(([key, cost]) => {
      if (key === 'label' || key === 'key' || key === 'hint') return true;
      return (p.inv[key] ?? 0) >= cost;
    });
  }

  function pay(recipe) {
    for (const [key, cost] of Object.entries(recipe)) {
      if (key === 'label' || key === 'key' || key === 'hint') continue;
      p.inv[key] -= cost;
    }
  }

  function craft(kind) {
    const recipe = RECIPES[kind];
    if (!recipe) return false;
    if (kind === 'campfire') {
      if (!canAfford(recipe)) { say('Need 5 Wood + 3 Stone for a campfire'); return false; }
      pay(recipe);
      world.addFire(p.x + p.facing.dx * 34, p.y + p.facing.dy * 34);
      say('Campfire lit — its light holds the wolves back');
      return true;
    }
    if (kind === 'spear') {
      if (p.spear) { say('You already carry the Ember Spear'); return false; }
      if (!canAfford(recipe)) { say('Need 3 Wood + 2 Fiber for a spear'); return false; }
      pay(recipe);
      p.spear = true;
      if (world.state.objective === 2) world.state.objective = 3;
      say('Ember Spear crafted — press Space to swing');
      return true;
    }
    if (kind === 'meal') {
      if (!canAfford(recipe)) { say('Need 3 Berries for a meal'); return false; }
      if (!world.nearestFire(p.x, p.y, 150)) { say('Cook by a lit campfire'); return false; }
      pay(recipe);
      p.inv.meal += 1;
      say('Roast Berry Meal cooked (+60 hunger, +10 health)');
      return true;
    }
    return false;
  }

  function eat(kind) {
    if (kind === 'berry') {
      if (p.inv.berry <= 0) { say('No berries — gather from a bush (E)'); return false; }
      p.inv.berry -= 1;
      p.hunger = Math.min(100, p.hunger + 25);
      say('Ate berries (+25 hunger)');
      return true;
    }
    if (p.inv.meal <= 0) { say('No meals — cook one by the fire (3)'); return false; }
    p.inv.meal -= 1;
    p.hunger = Math.min(100, p.hunger + 60);
    p.hp = Math.min(100, p.hp + 10);
    say('Ate a Roast Berry Meal (+60 hunger, +10 health)');
    return true;
  }

  function gatherFiber() {
    // Fiber grass is everywhere: E in open ground pulls a strand.
    p.inv.fiber += 1;
    world.state.gathered += 1;
    world.addText(p.x, p.y - 26, '+1 Fiber', '#cfe8a8');
    if (world.state.objective === 0 && p.inv.wood >= 5 && p.inv.stone >= 3) world.state.objective = 1;
  }

  function tryGather() {
    if (p.gatherCooldown > 0) return;
    p.gatherCooldown = GATHER_COOLDOWN;
    const hit = world.gather(p.x, p.y, p.inv);
    if (!hit) gatherFiber();
  }

  function swing() {
    if (p.swingCooldown > 0 || !p.spear) return false;
    p.swing = SWING_TIME;
    p.swingCooldown = SWING_COOLDOWN;
    return true;
  }

  // Resolve one swing against the wolves: arc in front of the player.
  function resolveSwing(wolves) {
    let hits = 0;
    for (const wolf of wolves.list) {
      if (wolf.hp <= 0) continue;
      const dx = wolf.x - p.x;
      const dy = wolf.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > SPEAR_RANGE + 14) continue;
      const dot = (dx * p.facing.dx + dy * p.facing.dy) / Math.max(1, d);
      if (dot < 0.1) continue;
      wolf.hp -= SPEAR_DAMAGE;
      wolf.x += (dx / Math.max(1, d)) * 46;
      wolf.y += (dy / Math.max(1, d)) * 46;
      wolf.flash = 0.25;
      hits += 1;
      if (wolf.hp <= 0) {
        world.state.wolvesRepelled += 1;
        world.addText(wolf.x, wolf.y - 20, 'Wolf driven off!', '#ffd27a');
      }
    }
    return hits;
  }

  function step(dt, dir) {
    p.moving = dir.dx !== 0 || dir.dy !== 0;
    if (p.moving) {
      p.facing = { dx: dir.dx, dy: dir.dy };
      p.walkPhase += dt * 11;
      p.x += dir.dx * PLAYER_SPEED * dt;
      p.y += dir.dy * PLAYER_SPEED * dt;
    }
    // Keep the player on the island and out of the pond.
    p.x = Math.max(PLAYER_RADIUS, Math.min(WORLD_W - PLAYER_RADIUS, p.x));
    p.y = Math.max(PLAYER_RADIUS, Math.min(WORLD_H - PLAYER_RADIUS, p.y));
    const pond = world.state.pond;
    const pdx = (p.x - pond.x) / pond.rx;
    const pdy = (p.y - pond.y) / pond.ry;
    if (pdx * pdx + pdy * pdy < 1) {
      const push = 1 / Math.max(0.01, Math.hypot(pdx, pdy));
      p.x = pond.x + pdx * push * pond.rx;
      p.y = pond.y + pdy * push * pond.ry;
    }
    p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN * dt);
    if (p.hunger <= 0) p.hp = Math.max(0, p.hp - STARVE_DAMAGE * dt);
    if (p.swing > 0) p.swing -= dt;
    if (p.swingCooldown > 0) p.swingCooldown -= dt;
    if (p.gatherCooldown > 0) p.gatherCooldown -= dt;
    if (p.hurtFlash > 0) p.hurtFlash -= dt;
    if (p.messageLife > 0) p.messageLife -= dt;
  }

  function reset() {
    p.x = WORLD_W / 2;
    p.y = WORLD_H / 2 - 120;
    p.hp = 100;
    p.hunger = 100;
    p.inv = { wood: 0, stone: 0, fiber: 0, berry: 0, meal: 0 };
    p.spear = false;
    p.swing = 0;
    p.swingCooldown = 0;
    p.gatherCooldown = 0;
    p.hurtFlash = 0;
    p.facing = { dx: 0, dy: 1 };
    p.craftMenu = false;
    p.lastMessage = '';
    p.messageLife = 0;
  }

  return { p, say, canAfford, craft, eat, tryGather, swing, resolveSwing, step, reset };
}

export { FIRE_LIGHT_RADIUS };
