// player.js — movement, the four vitals, gathering, crafting, eating and
// drinking, the spear swing, and building. The vitals are the game: hunger
// and thirst always fall, warmth falls at night and in bad weather, and
// health is what all three failures spend.
import { CONFIG } from './config.js';
import { RECIPES, canCraft, payCost, recipeByKey } from './craft.js';
import { isNight, setMessage } from './world.js';
import { isDown, wasPressed } from './input.js';
import { sfx } from './audio.js';

export function createPlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, face: 1, angle: 0,
    health: 100, hunger: 100, thirst: 100, warmth: 100,
    inv: {},
    hasAxe: false, hasSpear: false, hasLance: false,
    torchLit: false, torchFuel: 0,
    sickT: 0, hurtT: 0, swingT: 0, swingAngle: 0, swingCd: 0,
    gatherTarget: null, gatherT: 0, gatherNeed: 1,
    gathered: 0, crafted: 0, built: 0, kills: 0,
    speedMul: 1, slowT: 0,
  };
}

export function addItem(player, kind, n) {
  player.inv[kind] = (player.inv[kind] || 0) + (n || 1);
  if (player.inv[kind] <= 0) delete player.inv[kind];
}

export function nearFire(state, radius) {
  const r = radius || 150;
  for (const f of state.world.fires) {
    const dx = f.x - state.player.x;
    const dy = f.y - state.player.y;
    if (dx * dx + dy * dy < r * r) return f;
  }
  return null;
}

function nearShelter(state) {
  for (const s of state.world.shelters) {
    const dx = s.x - state.player.x;
    const dy = s.y - state.player.y;
    if (dx * dx + dy * dy < 130 * 130) return s;
  }
  return null;
}

function nearCollector(state) {
  for (const c of state.world.collectors) {
    const dx = c.x - state.player.x;
    const dy = c.y - state.player.y;
    if (dx * dx + dy * dy < 110 * 110) return c;
  }
  return null;
}

function nearestNode(state) {
  let best = null;
  let bestD = CONFIG.gatherRange * CONFIG.gatherRange;
  for (const n of state.world.nodes) {
    const dx = n.x - state.player.x;
    const dy = n.y - state.player.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

function nodeYield(node) {
  switch (node.kind) {
    case 'tree': return { wood: 2 };
    case 'rock': return node.flint ? { stone: 2, flint: 1 } : { stone: 2 };
    case 'bush': return { berry: 2 };
    case 'fiber': return { fiber: 2 };
    case 'mushroom': return { mushroom: 1 };
    case 'herb': return { herb: 1 };
    default: return {};
  }
}

function nodeLabel(node) {
  return node.kind === 'tree' ? 'pine' : node.kind === 'rock' ? 'rock'
    : node.kind === 'bush' ? 'berry bush' : node.kind === 'fiber' ? 'fiber grass'
    : node.kind === 'mushroom' ? 'mushroom' : 'herb';
}

function floatText(state, x, y, text, color) {
  state.floats.push({ x, y, text, color: color || '#ffe9a8', t: 1.2 });
}

function burst(state, x, y, color, n) {
  for (let i = 0; i < (n || 8); i += 1) {
    state.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160,
      t: 0.5 + Math.random() * 0.4, color: color || '#ffd27a',
    });
  }
}

function craftRecipe(state, recipe) {
  const player = state.player;
  const fire = nearFire(state, 170);
  if (!canCraft(player, recipe, !!fire)) {
    if (recipe.requires === 'fire' && !fire) setMessage(state.world, 'That must be cooked at a lit campfire.', 3);
    else if (recipe.requires === 'spear' && !player.hasSpear) setMessage(state.world, 'You need an Ember Spear first.', 3);
    else setMessage(state.world, `Not enough for ${recipe.name}.`, 3);
    return;
  }
  payCost(player, recipe);
  player.crafted += 1;
  sfx.craft(state.audio);
  if (recipe.place) {
    const ax = player.x + Math.cos(player.angle) * 74;
    const ay = player.y + Math.sin(player.angle) * 74;
    if (recipe.place === 'fire') {
      state.world.fires.push({ x: ax, y: ay, fuel: CONFIG.fireStartFuel, flicker: 0 });
      floatText(state, ax, ay - 30, 'Campfire built!', '#ffb347');
    } else if (recipe.place === 'shelter') {
      state.world.shelters.push({ x: ax, y: ay });
      floatText(state, ax, ay - 30, 'Lean-to built!', '#ffb347');
    } else if (recipe.place === 'snare') {
      state.world.snares.push({ x: ax, y: ay, armed: true });
      floatText(state, ax, ay - 30, 'Snare set!', '#ffb347');
    } else if (recipe.place === 'collector') {
      state.world.collectors.push({ x: ax, y: ay, water: 0 });
      floatText(state, ax, ay - 30, 'Rain Collector built!', '#ffb347');
    } else if (recipe.place === 'palisade') {
      state.world.palisades.push({ x: ax, y: ay, hp: CONFIG.palisadeHealth });
      floatText(state, ax, ay - 30, 'Palisade raised!', '#ffb347');
    } else if (recipe.place === 'spikes') {
      state.world.spikes.push({ x: ax, y: ay, armed: true });
      floatText(state, ax, ay - 30, 'Spikes hidden!', '#ffb347');
    }
    player.built += 1;
    sfx.build(state.audio);
    setMessage(state.world, `${recipe.name} built — the Hollow is a little safer.`, 4);
    return;
  }
  if (recipe.id === 'axe') { player.hasAxe = true; setMessage(state.world, 'Stone Axe crafted — gathering is twice as fast.', 4); }
  else if (recipe.id === 'torch') { player.torchLit = true; player.torchFuel = CONFIG.torchBurnSeconds; setMessage(state.world, 'Pine Torch lit — wisps keep their distance.', 4); }
  else if (recipe.id === 'spear') { player.hasSpear = true; setMessage(state.world, 'Ember Spear crafted — swing with Space or click.', 4); }
  else if (recipe.id === 'lance') { player.hasLance = true; setMessage(state.world, 'Thorn Lance! Longer reach, double damage.', 4); }
  else if (recipe.usable) { addItem(player, recipe.id, 1); setMessage(state.world, `${recipe.name} ready — use it from the craft menu (8) or with C.`, 4); }
  else { addItem(player, recipe.id, 1); setMessage(state.world, `${recipe.name} crafted.`, 3); }
  floatText(state, player.x, player.y - 34, recipe.name, '#9fe08a');
}

function useUsable(state, id) {
  const player = state.player;
  const recipe = RECIPES.find((r) => r.id === id);
  if (!recipe || !recipe.usable) return false;
  if ((player.inv[id] || 0) < 1) return false;
  addItem(player, id, -1);
  if (recipe.heal) player.health = Math.min(100, player.health + recipe.heal);
  if (recipe.hunger) player.hunger = Math.min(100, player.hunger + recipe.hunger);
  if (recipe.thirst) player.thirst = Math.min(100, player.thirst + recipe.thirst);
  if (recipe.curesSick) player.sickT = 0;
  sfx.eat(state.audio);
  floatText(state, player.x, player.y - 34, recipe.name, '#9fe08a');
  return true;
}

function drinkWater(state) {
  const player = state.player;
  const collector = nearCollector(state);
  if (collector && collector.water > 0) {
    collector.water -= 1;
    player.thirst = Math.min(100, player.thirst + 40);
    sfx.drink(state.audio);
    floatText(state, player.x, player.y - 34, '+40 thirst (clean)', '#8ad4ff');
    return;
  }
  if ((player.inv.waterskin || 0) > 0) {
    addItem(player, 'waterskin', -1);
    player.thirst = Math.min(100, player.thirst + 40);
    sfx.drink(state.audio);
    floatText(state, player.x, player.y - 34, '+40 thirst (waterskin)', '#8ad4ff');
    return;
  }
  const pond = state.world.pond;
  const dx = pond.x - player.x;
  const dy = pond.y - player.y;
  if (dx * dx + dy * dy < (pond.r + 40) * (pond.r + 40)) {
    player.thirst = Math.min(100, player.thirst + 30);
    sfx.drink(state.audio);
    if (Math.random() < 0.3) {
      player.sickT = 20;
      setMessage(state.world, 'The pond water was murky — you feel sick. Brew a Herbal Tonic.', 5);
      floatText(state, player.x, player.y - 34, 'sick!', '#c98aff');
    } else {
      floatText(state, player.x, player.y - 34, '+30 thirst (murky)', '#8ad4ff');
    }
    return;
  }
  setMessage(state.world, 'No water here — find the pond, a collector, or a waterskin.', 3);
}

export function updatePlayer(state, dt) {
  const player = state.player;
  const world = state.world;
  const input = state.input;

  if (player.hurtT > 0) player.hurtT -= dt;
  if (player.swingT > 0) player.swingT -= dt;
  if (player.swingCd > 0) player.swingCd -= dt;
  if (player.slowT > 0) player.slowT -= dt;
  if (player.sickT > 0) {
    player.sickT -= dt;
    player.health -= CONFIG.sickDamagePerSecond * dt;
  }

  // --- Movement ---
  let mx = 0;
  let my = 0;
  if (isDown(input, 'KeyA') || isDown(input, 'ArrowLeft')) mx -= 1;
  if (isDown(input, 'KeyD') || isDown(input, 'ArrowRight')) mx += 1;
  if (isDown(input, 'KeyW') || isDown(input, 'ArrowUp')) my -= 1;
  if (isDown(input, 'KeyS') || isDown(input, 'ArrowDown')) my += 1;
  const moving = mx !== 0 || my !== 0;
  if (moving) {
    const len = Math.hypot(mx, my);
    mx /= len;
    my /= len;
    const sprint = (isDown(input, 'ShiftLeft') || isDown(input, 'ShiftRight')) && player.hunger > 5;
    let speed = CONFIG.playerSpeed * (sprint ? CONFIG.playerSprintMultiplier : 1);
    if (player.slowT > 0) speed *= CONFIG.croakerSlimeSlow;
    player.x += mx * speed * dt;
    player.y += my * speed * dt;
    player.x = Math.max(40, Math.min(CONFIG.worldWidth - 40, player.x));
    player.y = Math.max(40, Math.min(CONFIG.worldHeight - 40, player.y));
    player.face = mx < 0 ? -1 : mx > 0 ? 1 : player.face;
    if (sprint) player.hunger -= CONFIG.hungerDrainPerSecond * 0.8 * dt;
    if (player.gatherTarget) { player.gatherTarget = null; player.gatherT = 0; }
  }
  // Aim follows the mouse (screen → world).
  player.angle = Math.atan2(
    input.mouse.y + state.camera.y - player.y,
    input.mouse.x + state.camera.x - player.x,
  );

  // --- Vitals ---
  const night = isNight(world);
  player.hunger -= CONFIG.hungerDrainPerSecond * (night ? CONFIG.hungerDrainNightMultiplier : 1) * dt;
  player.thirst -= CONFIG.thirstDrainPerSecond * (night ? CONFIG.thirstDrainNightMultiplier : 1) * dt;
  if (player.hunger <= 0) { player.hunger = 0; player.health -= CONFIG.starveDamagePerSecond * dt; }
  if (player.thirst <= 0) { player.thirst = 0; player.health -= CONFIG.dehydrateDamagePerSecond * dt; }
  // Warmth: night and weather drain it; fire, torch and shelter give it back.
  let warmthDelta = 0;
  if (night) warmthDelta -= CONFIG.warmthDrainNightPerSecond;
  if (world.weather === 'rain') warmthDelta -= CONFIG.warmthDrainRainPerSecond;
  if (world.weather === 'storm') warmthDelta -= CONFIG.warmthDrainStormPerSecond;
  if (world.weather === 'fog') warmthDelta -= CONFIG.warmthDrainFogPerSecond;
  if (nearFire(state, 200)) warmthDelta += CONFIG.warmthNearFirePerSecond;
  else if (player.torchLit) warmthDelta += CONFIG.warmthNearTorchPerSecond;
  if (nearShelter(state)) warmthDelta += CONFIG.warmthInShelterPerSecond;
  if (world.phase === 'day' && world.weather === 'clear') warmthDelta += 1.2;
  player.warmth = Math.max(0, Math.min(100, player.warmth + warmthDelta * dt));
  if (player.warmth <= 0) player.health -= CONFIG.coldDamagePerSecond * dt;
  if (player.hunger > 60 && player.thirst > 60 && player.health > 0 && player.health < 100) {
    player.health = Math.min(100, player.health + CONFIG.healthRegenFedPerSecond * dt);
  }
  if (nearShelter(state) && player.health < 100) {
    player.health = Math.min(100, player.health + CONFIG.healthRegenNearShelter * dt);
  }

  // --- Gathering (E, channelled) ---
  const node = nearestNode(state);
  if (wasPressed(input, 'KeyE') && !state.showCraft && node) {
    player.gatherTarget = node;
    player.gatherT = 0;
    player.gatherNeed = node.hits * (player.hasAxe ? 0.5 : 1) * 0.55;
  }
  if (player.gatherTarget && isDown(input, 'KeyE')) {
    const target = player.gatherTarget;
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    if (dx * dx + dy * dy > CONFIG.gatherRange * CONFIG.gatherRange * 1.6) {
      player.gatherTarget = null;
      player.gatherT = 0;
    } else {
      player.gatherT += dt;
      if (player.gatherT >= player.gatherNeed) {
        const yields = nodeYield(target);
        for (const [k, n] of Object.entries(yields)) addItem(player, k, n);
        player.gathered += 1;
        sfx.chop(state.audio);
        burst(state, target.x, target.y, '#c9a86a', 7);
        floatText(state, target.x, target.y - 26,
          Object.entries(yields).map(([k, n]) => `+${n} ${k}`).join(' '), '#ffe9a8');
        target.hits -= 1;
        if (target.hits <= 0) {
          world.nodes = world.nodes.filter((n) => n !== target);
        }
        player.gatherTarget = null;
        player.gatherT = 0;
      }
    }
  } else if (player.gatherTarget && !isDown(input, 'KeyE')) {
    player.gatherTarget = null;
    player.gatherT = 0;
  }

  // --- Spear / lance swing (Space or click) ---
  if ((wasPressed(input, 'Space') || input.mouse.clicked)
    && (player.hasSpear || player.hasLance) && player.swingCd <= 0 && !state.showCraft) {
    player.swingT = 0.28;
    player.swingAngle = player.angle;
    player.swingCd = player.hasLance ? CONFIG.lanceCooldown : CONFIG.spearCooldown;
    sfx.swing(state.audio);
  }

  // --- Craft menu ---
  if (wasPressed(input, 'Tab')) {
    state.showCraft = !state.showCraft;
    sfx.click(state.audio);
  }
  if (state.showCraft) {
    for (const recipe of RECIPES) {
      if (wasPressed(input, `Digit${recipe.key}`) || wasPressed(input, `Key${recipe.key}`)) {
        craftRecipe(state, recipe);
      }
    }
    if (wasPressed(input, 'Digit8')) {
      if (!useUsable(state, 'bandage') && !useUsable(state, 'tonic')) {
        setMessage(state.world, 'No bandage or tonic in your pack.', 3);
      }
    }
  }

  // --- Eat / drink / feed / sleep (outside the craft menu) ---
  if (!state.showCraft) {
    if (wasPressed(input, 'KeyF') && (player.inv.berry || 0) > 0) {
      addItem(player, 'berry', -1);
      player.hunger = Math.min(100, player.hunger + 12);
      player.thirst = Math.min(100, player.thirst + 6);
      sfx.eat(state.audio);
      floatText(state, player.x, player.y - 34, '+12 hunger', '#9fe08a');
    }
    if (wasPressed(input, 'KeyC')) {
      if (!useUsable(state, 'stew') && !useUsable(state, 'meal')) {
        setMessage(state.world, 'No cooked meal in your pack — cook at a campfire.', 3);
      }
    }
    if (wasPressed(input, 'KeyX')) drinkWater(state);
    if (wasPressed(input, 'KeyG')) {
      const fire = nearFire(state, 170);
      if (fire && (player.inv.wood || 0) > 0) {
        addItem(player, 'wood', -1);
        fire.fuel = Math.min(CONFIG.fireMaxFuel, fire.fuel + CONFIG.fireFuelPerWood);
        sfx.build(state.audio);
        floatText(state, fire.x, fire.y - 30, '+25 fuel', '#ffb347');
      } else if (!fire) {
        setMessage(state.world, 'No campfire near — build one first (craft menu, 5).', 3);
      } else {
        setMessage(state.world, 'No wood to feed the fire.', 3);
      }
    }
    if (wasPressed(input, 'KeyR') && !player.torchLit && (player.inv.fiber || 0) > 0 && player.crafted > 0) {
      addItem(player, 'fiber', -1);
      player.torchLit = true;
      player.torchFuel = CONFIG.torchBurnSeconds;
      setMessage(state.world, 'Torch relit.', 3);
    }
    if (wasPressed(input, 'KeyZ') && nearShelter(state)) {
      // Sleep: skip the rest of the night (or rest by day) at a price.
      player.hunger = Math.max(0, player.hunger - CONFIG.sleepHungerCost);
      player.thirst = Math.max(0, player.thirst - CONFIG.sleepThirstCost);
      player.health = Math.min(100, player.health + CONFIG.sleepHeal);
      state.mode = 'sleep';
      state.sleepT = 0;
      sfx.click(state.audio);
      setMessage(world, 'You sleep beneath the lean-to…', 3);
    }
  }

  // --- Objective chain (what the HUD teaches) ---
  if (player.gathered === 0) state.lastObjective = 'Gather wood, stone and fiber (E near a node)';
  else if (!player.hasAxe) state.lastObjective = 'Craft a Stone Axe (Tab, then 1)';
  else if (player.crafted < 3) state.lastObjective = 'Craft a torch and a campfire before dark (Tab)';
  else if (world.day < 2) state.lastObjective = 'Find the pond — thirst kills faster than hunger (X to drink)';
  else if (player.built < 3) state.lastObjective = 'Build up your camp: shelter, collector, palisade (Tab)';
  else if (!player.hasLance) state.lastObjective = 'Forge a Thorn Lance — the Hollow Stag comes on night 3';
  else state.lastObjective = `Survive to dawn of day ${CONFIG.daysToWin + 1} — hold the Hollow`;

  if (player.health <= 0) {
    player.health = 0;
    state.mode = 'dead';
    sfx.lose(state.audio);
  }
}
