// player.js — Asha, the forager of Ashen Vale: movement, hunger and health,
// the inventory, gathering, crafting, eating and the spear swing. Every
// spend is a choice: wood that feeds the fire cannot become a spear.
import { CONFIG, INVENTORY_SLOTS } from './config.js';
import { RECIPES, recipeById, canAfford, payCost } from './craft.js';
import { nearestNode, nearestFire, nearestShelter, insideFirelight, clampToWorld, setMessage } from './world.js';
import { clamp, dist } from './random.js';

export function createPlayer(x, y) {
  const inv = {};
  for (const k of INVENTORY_SLOTS) inv[k] = 0;
  return {
    x, y,
    vx: 0, vy: 0,
    face: 1, // 1 right, -1 left
    moving: false,
    sprinting: false,
    health: CONFIG.playerMaxHealth,
    hunger: CONFIG.playerMaxHunger,
    inv,
    hasAxe: false,
    hasSpear: false,
    torchLit: false,
    torchFuel: 0,
    swingT: 0, // seconds since swing started (0 = not swinging)
    swingAngle: 0,
    gatherT: 0, // progress on current node
    gatherTarget: null,
    hurtT: 0,
    eatFlashT: 0,
    sleeping: false,
    kills: 0,
    gathered: 0,
    crafted: 0,
    steps: 0,
  };
}

export function addItem(player, kind, n) {
  player.inv[kind] = (player.inv[kind] || 0) + n;
}

export function updatePlayer(state, dt) {
  const { player, world, input } = state;
  if (player.sleeping) return; // sleeping skips the night in main.js

  // --- movement (WASD / arrows, Shift to sprint, sprint costs hunger) ---
  let mx = 0;
  let my = 0;
  if (input.keys['w'] || input.keys['arrowup']) my -= 1;
  if (input.keys['s'] || input.keys['arrowdown']) my += 1;
  if (input.keys['a'] || input.keys['arrowleft']) mx -= 1;
  if (input.keys['d'] || input.keys['arrowright']) mx += 1;
  const len = Math.hypot(mx, my) || 1;
  player.sprinting = !!input.keys['shift'] && (mx !== 0 || my !== 0) && player.hunger > 5;
  const speed = CONFIG.playerSpeed * (player.sprinting ? CONFIG.playerSprintMultiplier : 1);
  player.moving = mx !== 0 || my !== 0;
  if (player.moving) {
    player.x += (mx / len) * speed * dt;
    player.y += (my / len) * speed * dt;
    if (mx !== 0) player.face = mx > 0 ? 1 : -1;
    player.steps += dt;
  }
  // Mouse aim: the spear swings toward the cursor.
  const cam = state.camera;
  const wx = cam.x + input.mouse.x;
  const wy = cam.y + input.mouse.y;
  player.aimAngle = Math.atan2(wy - player.y, wx - player.x);

  const p = clampToWorld(player.x, player.y, CONFIG.playerRadius);
  player.x = p.x;
  player.y = p.y;

  // --- hunger / health ---
  let drain = CONFIG.hungerDrainPerSecond;
  if (world.phase === 'night') drain *= CONFIG.hungerDrainNightMultiplier;
  if (player.sprinting) drain *= CONFIG.hungerDrainSprintMultiplier;
  player.hunger = clamp(player.hunger - drain * dt, 0, CONFIG.playerMaxHunger);
  if (player.hunger <= 0) {
    player.health = clamp(player.health - CONFIG.starveDamagePerSecond * dt, 0, CONFIG.playerMaxHealth);
  }
  // Shelter shade heals a little while you rest beside it.
  if (nearestShelter(world, player.x, player.y, 90)) {
    player.health = clamp(player.health + CONFIG.healthRegenNearShelter * dt, 0, CONFIG.playerMaxHealth);
  }
  if (player.hurtT > 0) player.hurtT -= dt;
  if (player.eatFlashT > 0) player.eatFlashT -= dt;

  // Torch burns down; relight with fiber while it still smoulders.
  if (player.torchLit) {
    player.torchFuel -= dt;
    if (player.torchFuel <= 0) {
      player.torchLit = false;
      setMessage(world, 'Your torch burned out — craft another, or relight it with fiber.');
    }
  }

  // --- spear swing ---
  if (player.swingT > 0) player.swingT -= dt;
  if ((input.keys[' '] || input.mouse.down) && player.hasSpear && player.swingT <= 0) {
    player.swingT = CONFIG.spearCooldown;
    player.swingAngle = player.aimAngle;
    state.audio?.swing();
    swingHit(state);
  }

  // --- gathering (E, hold or tap) ---
  if (input.keys['e']) {
    gatherTick(state, dt);
  } else {
    player.gatherT = 0;
    player.gatherTarget = null;
  }

  // --- one-tap actions ---
  if (input.pressed['f']) eatBerry(state);
  if (input.pressed['c']) eatMeal(state);
  if (input.pressed['r']) relightTorch(state);
  for (const recipe of RECIPES) {
    if (input.pressed[recipe.key]) tryCraft(state, recipe.id);
  }
  // Feed the nearest fire with a wood (hold Q near a fire).
  if (input.keys['q']) feedFire(state, dt);

  // Thorn bushes bite anyone who brushes through them.
  for (const n of world.nodes) {
    if (n.kind === 'thorn' && dist(n.x, n.y, player.x, player.y) < 34 && player.hurtT <= 0) {
      hurtPlayer(state, 4, 'Thorns scratch you (-4 health).');
    }
  }

  // Sleep in a shelter (Z beside it): skip the night for hunger + a heal.
  if (input.pressed['z']) trySleep(state);

  if (player.health <= 0) state.mode = 'dead';
}

function gatherTick(state, dt) {
  const { player, world } = state;
  const node = nearestNode(world, player.x, player.y, CONFIG.gatherRange + 26);
  if (!node) {
    // Nothing to gather — maybe a fire to feed or a node just out of reach.
    player.gatherT = 0;
    player.gatherTarget = null;
    return;
  }
  if (player.gatherTarget !== node) {
    player.gatherTarget = node;
    player.gatherT = 0;
  }
  const speed = player.hasAxe ? CONFIG.axeSpeedMultiplier : 1;
  player.gatherT += dt * speed;
  const need = 0.55; // seconds of work per hit
  if (player.gatherT >= need) {
    player.gatherT = 0;
    node.hp -= 1;
    player.gathered += 1;
    state.audio?.chop();
    const yieldFor = { tree: 'wood', rock: 'stone', bush: 'berry', fiber: 'fiber', mushroom: 'mushroom' };
    const kind = yieldFor[node.kind];
    let n = node.kind === 'tree' ? 2 : 1;
    if (node.kind === 'rock' && world.rng() < 0.35) {
      addItem(player, 'flint', 1);
      state.floats.push({ x: node.x, y: node.y - 30, text: '+1 Flint', color: '#d8d8e0', t: 1 });
    }
    addItem(player, kind, n);
    state.floats.push({ x: node.x, y: node.y - 14, text: `+${n} ${kind}`, color: '#ffe9a8', t: 1 });
    spawnChips(state, node);
    if (node.hp <= 0) {
      world.nodes.splice(world.nodes.indexOf(node), 1);
      state.floats.push({ x: node.x, y: node.y - 44, text: node.kind === 'tree' ? 'Tree felled!' : 'Depleted', color: '#cfe8ff', t: 1.2 });
    }
  }
}

function spawnChips(state, node) {
  for (let i = 0; i < 6; i++) {
    state.particles.push({
      x: node.x, y: node.y - 10,
      vx: (state.world.rng() - 0.5) * 120, vy: -state.world.rng() * 90,
      life: 0.5, maxLife: 0.5,
      color: node.kind === 'tree' ? '#8a5a2b' : node.kind === 'rock' ? '#9aa0ad' : '#7ec850',
      size: 3 + state.world.rng() * 3,
    });
  }
}

function swingHit(state) {
  const { player } = state;
  let hitAny = false;
  for (const c of state.creatures) {
    const d = dist(player.x, player.y, c.x, c.y);
    if (d > CONFIG.spearRange + c.radius) continue;
    const ang = Math.atan2(c.y - player.y, c.x - player.x);
    let diff = Math.abs(ang - player.swingAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > CONFIG.spearArc) continue;
    c.hp -= CONFIG.spearDamage;
    c.flashT = 0.18;
    c.kx = Math.cos(ang) * 260;
    c.ky = Math.sin(ang) * 260;
    state.floats.push({ x: c.x, y: c.y - 24, text: 'Hit!', color: '#ffd34d', t: 0.8 });
    state.audio?.hit();
    hitAny = true;
    if (c.hp <= 0) killCreature(state, c);
  }
  if (!hitAny) state.audio?.whoosh();
}

function killCreature(state, c) {
  const { player, world } = state;
  state.creatures.splice(state.creatures.indexOf(c), 1);
  player.kills += 1;
  state.audio?.kill();
  for (let i = 0; i < 10; i++) {
    state.particles.push({
      x: c.x, y: c.y,
      vx: (world.rng() - 0.5) * 200, vy: (world.rng() - 0.5) * 200,
      life: 0.6, maxLife: 0.6,
      color: c.kind === 'wolf' ? '#8d7bd8' : c.kind === 'wisp' ? '#7fe0c8' : '#c98a5a',
      size: 3 + world.rng() * 4,
    });
  }
  if (c.kind === 'boar') {
    addItem(player, 'meat', 2);
    state.floats.push({ x: c.x, y: c.y - 30, text: '+2 Meat', color: '#ffb08a', t: 1.2 });
    setMessage(world, 'Boar down! +2 Meat — cook a stew at a campfire.');
  } else {
    state.floats.push({ x: c.x, y: c.y - 30, text: c.kind === 'wolf' ? 'Wolf driven off!' : 'Wisp scattered!', color: '#e8e0ff', t: 1.2 });
  }
  checkObjectives(state);
}

export function hurtPlayer(state, dmg, msg) {
  const { player, world } = state;
  if (player.hurtT > 0) return;
  player.health = clamp(player.health - dmg, 0, CONFIG.playerMaxHealth);
  player.hurtT = 0.7;
  state.audio?.hurt();
  state.floats.push({ x: player.x, y: player.y - 30, text: `-${dmg}`, color: '#ff6b5e', t: 1 });
  if (msg) setMessage(world, msg);
  if (player.health <= 0) state.mode = 'dead';
}

function eatBerry(state) {
  const { player } = state;
  if ((player.inv.berry || 0) <= 0) return;
  player.inv.berry -= 1;
  player.hunger = clamp(player.hunger + 20, 0, CONFIG.playerMaxHunger);
  player.eatFlashT = 0.5;
  state.audio?.eat();
  state.floats.push({ x: player.x, y: player.y - 30, text: '+20 hunger', color: '#9be37e', t: 1 });
}

function eatMeal(state) {
  const { player } = state;
  if ((player.inv.meal || 0) > 0) {
    player.inv.meal -= 1;
    player.hunger = clamp(player.hunger + 70, 0, CONFIG.playerMaxHunger);
    player.health = clamp(player.health + 15, 0, CONFIG.playerMaxHealth);
    player.eatFlashT = 0.5;
    state.audio?.eat();
    state.floats.push({ x: player.x, y: player.y - 30, text: '+70 hunger  +15 health', color: '#9be37e', t: 1.2 });
  } else if ((player.inv.stew || 0) > 0) {
    player.inv.stew -= 1;
    player.hunger = clamp(player.hunger + 90, 0, CONFIG.playerMaxHunger);
    player.health = clamp(player.health + 25, 0, CONFIG.playerMaxHealth);
    player.eatFlashT = 0.5;
    state.audio?.eat();
    state.floats.push({ x: player.x, y: player.y - 30, text: '+90 hunger  +25 health', color: '#ffb08a', t: 1.2 });
  }
}

function relightTorch(state) {
  const { player, world } = state;
  if (player.torchLit) return;
  if ((player.inv.fiber || 0) <= 0) {
    setMessage(world, 'No fiber — gather pale grass tufts to relight a torch.');
    return;
  }
  player.inv.fiber -= 1;
  player.torchLit = true;
  player.torchFuel = CONFIG.torchBurnSeconds;
  state.audio?.craft();
  setMessage(world, 'Torch relit. Its glow keeps the wisps back.');
}

function feedFire(state, dt) {
  const { player, world } = state;
  const fire = nearestFire(world, player.x, player.y, 110);
  if (!fire) return;
  state.feedAcc = (state.feedAcc || 0) + dt;
  if (state.feedAcc >= 0.8) {
    state.feedAcc = 0;
    if ((player.inv.wood || 0) <= 0) {
      setMessage(world, 'No wood left to feed the fire.');
      return;
    }
    player.inv.wood -= 1;
    fire.fuel = Math.min(CONFIG.fireMaxFuel, fire.fuel + CONFIG.fireFuelPerWood);
    state.audio?.feed();
    state.floats.push({ x: fire.x, y: fire.y - 34, text: '+25s fire', color: '#ffb347', t: 1 });
  }
}

export function tryCraft(state, id) {
  const { player, world } = state;
  const recipe = recipeById(id);
  if (!recipe) return false;
  if (recipe.once && ((id === 'axe' && player.hasAxe) || (id === 'spear' && player.hasSpear))) {
    setMessage(world, `You already carry a ${recipe.name}.`);
    return false;
  }
  if (recipe.needs === 'campfire' && !nearestFire(world, player.x, player.y, 130)) {
    setMessage(world, `${recipe.name} must be cooked at a lit campfire — stand close to one.`);
    return false;
  }
  if (!canAfford(player.inv, recipe.cost)) {
    setMessage(world, `Need more: ${Object.entries(recipe.cost).filter(([k, n]) => (player.inv[k] || 0) < n).map(([k, n]) => `${n - (player.inv[k] || 0)} ${k}`).join(', ')}.`);
    return false;
  }
  payCost(player.inv, recipe.cost);
  player.crafted += 1;
  state.audio?.craft();
  applyCraft(state, recipe);
  checkObjectives(state);
  return true;
}

function applyCraft(state, recipe) {
  const { player, world } = state;
  const px = player.x + player.face * 44;
  const py = player.y + 30;
  switch (recipe.id) {
    case 'axe':
      player.hasAxe = true;
      setMessage(world, 'Stone Axe crafted — gathering is twice as fast now.');
      break;
    case 'torch':
      player.torchLit = true;
      player.torchFuel = CONFIG.torchBurnSeconds;
      setMessage(world, 'Pine Torch lit — wisps will not come near its glow.');
      break;
    case 'campfire':
      world.fires.push({ x: px, y: py, fuel: CONFIG.fireStartFuel, flicker: 0 });
      setMessage(world, 'Campfire built! Wolves will not cross its glow. Feed it with wood (Q).');
      break;
    case 'shelter':
      world.shelters.push({ x: px, y: py });
      setMessage(world, 'Lean-to Shelter built — press Z beside it to sleep through the night.');
      break;
    case 'spear':
      player.hasSpear = true;
      setMessage(world, 'Ember Spear crafted — Space (or click) to swing it.');
      break;
    case 'meal':
      addItem(player, 'meal', 1);
      setMessage(world, 'Roast Meal cooked! Press C to eat it (+70 hunger, +15 health).');
      break;
    case 'stew':
      addItem(player, 'stew', 1);
      setMessage(world, 'Boar Stew cooked! Press C to eat it (+90 hunger, +25 health).');
      break;
    case 'bandage':
      player.health = clamp(player.health + 30, 0, CONFIG.playerMaxHealth);
      setMessage(world, 'Moss Bandage applied. +30 health.');
      break;
    case 'snare':
      world.snares.push({ x: px, y: py, armed: true });
      setMessage(world, 'Snare set — the next wolf to step on it is caught.');
      break;
  }
  state.floats.push({ x: player.x, y: player.y - 34, text: recipe.name + '!', color: '#ffe9a8', t: 1.2 });
}

function trySleep(state) {
  const { player, world } = state;
  const shelter = nearestShelter(world, player.x, player.y, 110);
  if (!shelter) {
    setMessage(world, 'No shelter nearby — build a Lean-to (key 4) first.');
    return;
  }
  if (world.phase !== 'night' && world.phase !== 'dusk') {
    setMessage(world, 'You can only sleep away the night.');
    return;
  }
  player.sleeping = true;
  player.hunger = clamp(player.hunger - CONFIG.sleepHungerCost, 0, CONFIG.playerMaxHunger);
  player.health = clamp(player.health + CONFIG.sleepHeal, 0, CONFIG.playerMaxHealth);
  state.audio?.sleep();
  setMessage(world, 'You sleep through the night under the lean-to…');
}

// Objectives teach the loop and mark progress for the HUD.
export const OBJECTIVES = [
  { id: 'gather', text: 'Gather 6 resources (E near trees, rocks, bushes)' },
  { id: 'axe', text: 'Craft a Stone Axe (key 1)' },
  { id: 'fire', text: 'Build a Campfire (key 3) before dark' },
  { id: 'spear', text: 'Craft an Ember Spear (key 5)' },
  { id: 'night', text: 'Survive your first night' },
  { id: 'shelter', text: 'Build a Shelter (key 4) and sleep, or endure' },
  { id: 'win', text: 'Survive 3 nights to win' },
];

export function currentObjective(state) {
  const { player, world } = state;
  if (player.gathered < 6) return OBJECTIVES[0];
  if (!player.hasAxe) return OBJECTIVES[1];
  if (world.fires.length === 0) return OBJECTIVES[2];
  if (!player.hasSpear) return OBJECTIVES[3];
  if (world.day === 1 && world.phase !== 'dawn') return OBJECTIVES[4];
  if (world.shelters.length === 0 && world.day < 3) return OBJECTIVES[5];
  return OBJECTIVES[6];
}

function checkObjectives(state) {
  // Objectives are derived live in currentObjective; this hook exists so
  // kills/crafts can trigger a chime when a milestone passes.
  const obj = currentObjective(state);
  if (state.lastObjective !== obj.id) {
    if (state.lastObjective) state.audio?.objective();
    state.lastObjective = obj.id;
  }
}
