// creatures.js — the Vale's hunters. Three creatures you can tell apart at a
// glance, each with its own answer: wolves fear firelight, wisps fear torch
// light, boars fear nothing but a spear.
import { CONFIG } from './config.js';
import { insideFirelight, setMessage } from './world.js';
import { hurtPlayer } from './player.js';
import { dist, angleTo, clamp } from './random.js';

export function createCreature(kind, x, y) {
  const base = {
    kind, x, y,
    vx: 0, vy: 0, kx: 0, ky: 0,
    hp: 1, radius: 16,
    flashT: 0, attackT: 0, boltT: 0, stateT: 0,
    wanderAngle: Math.random() * Math.PI * 2,
    phase: 0,
  };
  if (kind === 'wolf') { base.hp = CONFIG.wolfHealth; base.radius = 18; }
  if (kind === 'wisp') { base.hp = CONFIG.wispHealth; base.radius = 13; }
  if (kind === 'boar') { base.hp = CONFIG.boarHealth; base.radius = 20; }
  return base;
}

// Night spawns: wolves hunt in the dark, wisps drift in later. Day spawns
// boars that charge anyone who wanders too close.
export function updateSpawns(state, dt) {
  const { world, player } = state;
  if (world.phase === 'night') {
    world.wolfTimer -= dt;
    world.wispTimer -= dt;
    const wolves = state.creatures.filter((c) => c.kind === 'wolf').length;
    if (world.wolfTimer <= 0 && wolves < CONFIG.wolfMaxNight) {
      world.wolfTimer = CONFIG.wolfNightSpawnInterval * (0.8 + world.rng() * 0.5);
      spawnAtEdge(state, 'wolf');
    }
    const wisps = state.creatures.filter((c) => c.kind === 'wisp').length;
    if (world.wispTimer <= 0 && wisps < CONFIG.wispMaxNight) {
      world.wispTimer = CONFIG.wispNightSpawnInterval * (0.8 + world.rng() * 0.5);
      spawnAtEdge(state, 'wisp');
    }
  }
  if (world.phase === 'day') {
    world.boarTimer -= dt;
    const boars = state.creatures.filter((c) => c.kind === 'boar').length;
    if (world.boarTimer <= 0 && boars < CONFIG.boarDayMax) {
      world.boarTimer = 14 + world.rng() * 10;
      spawnAtEdge(state, 'boar');
    }
  }
}

function spawnAtEdge(state, kind) {
  const { player, world } = state;
  const ang = world.rng() * Math.PI * 2;
  const r = 520 + world.rng() * 160;
  let x = clamp(player.x + Math.cos(ang) * r, 60, CONFIG.worldWidth - 60);
  let y = clamp(player.y + Math.sin(ang) * r, 60, CONFIG.worldHeight - 60);
  state.creatures.push(createCreature(kind, x, y));
  if (kind === 'wolf') {
    state.audio?.growl();
    // Announce the direction the hunt comes from, so the player can turn
    // toward the danger before it arrives on screen.
    const dx = x - player.x;
    const dy = y - player.y;
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : (dy > 0 ? 'south' : 'north');
    setMessage(world, `A Gloomwolf approaches from the ${dir}!`);
  }
}

export function updateCreatures(state, dt) {
  const { player, world } = state;
  for (const c of state.creatures) {
    c.flashT = Math.max(0, c.flashT - dt);
    c.attackT = Math.max(0, c.attackT - dt);
    c.boltT = Math.max(0, c.boltT - dt);
    c.stateT += dt;
    // Knockback from the spear decays.
    c.x += c.kx * dt;
    c.y += c.ky * dt;
    c.kx *= 0.86;
    c.ky *= 0.86;

    if (c.kind === 'wolf') updateWolf(state, c, dt);
    else if (c.kind === 'wisp') updateWisp(state, c, dt);
    else updateBoar(state, c, dt);

    // Snares catch wolves (and boars) that blunder onto them.
    for (const s of world.snares) {
      if (s.armed && (c.kind === 'wolf' || c.kind === 'boar') && dist(c.x, c.y, s.x, s.y) < CONFIG.snareTriggerRadius) {
        s.armed = false;
        c.hp = 0;
        state.audio?.snare();
        state.floats.push({ x: s.x, y: s.y - 24, text: 'Snare caught it!', color: '#ffe9a8', t: 1.2 });
      }
    }
  }
  // Remove the dead (killed by spear or snare).
  for (let i = state.creatures.length - 1; i >= 0; i--) {
    const c = state.creatures[i];
    if (c.hp <= 0) {
      const wasBoar = c.kind === 'boar';
      state.creatures.splice(i, 1);
      player.kills += 1;
      if (wasBoar) {
        player.inv.meat = (player.inv.meat || 0) + 2;
        state.floats.push({ x: c.x, y: c.y - 30, text: '+2 Meat', color: '#ffb08a', t: 1.2 });
      } else {
        state.floats.push({ x: c.x, y: c.y - 30, text: c.kind === 'wolf' ? 'Wolf driven off!' : 'Wisp scattered!', color: '#e8e0ff', t: 1.2 });
      }
    }
  }
  // Dawn: the night's hunters melt back into the dark.
  if (world.phase === 'dawn' && world.phaseT < dt + 0.01) {
    state.creatures = state.creatures.filter((c) => c.kind === 'boar');
  }
}

function updateWolf(state, c, dt) {
  const { player, world } = state;
  const d = dist(c.x, c.y, player.x, player.y);
  const inLight = insideFirelight(world, c.x, c.y);
  const fire = world.fires.find((f) => f.fuel > 0 && dist(f.x, f.y, c.x, c.y) < CONFIG.fireLightRadius);
  // Wolves circle the firelight's edge, probing for a gap — they never cross it.
  if (fire && d > CONFIG.fireLightRadius * 0.7) {
    const ang = angleTo(fire.x, fire.y, c.x, c.y) + dt * 0.5;
    const target = CONFIG.fireLightRadius * 0.95;
    c.x += (Math.cos(ang) * target + fire.x - c.x) * dt * 0.8;
    c.y += (Math.sin(ang) * target + fire.y - c.y) * dt * 0.8;
    return;
  }
  if (inLight) {
    // Pushed out of the glow: back away from the fire.
    const f = world.fires[0];
    const ang = angleTo(f.x, f.y, c.x, c.y);
    c.x += Math.cos(ang) * CONFIG.wolfSpeed * dt;
    c.y += Math.sin(ang) * CONFIG.wolfSpeed * dt;
    return;
  }
  // Hunt the player.
  const ang = angleTo(c.x, c.y, player.x, player.y);
  const speed = d > 260 ? CONFIG.wolfSpeed * 1.15 : CONFIG.wolfSpeed;
  c.x += Math.cos(ang) * speed * dt;
  c.y += Math.sin(ang) * speed * dt;
  c.face = Math.cos(ang) > 0 ? 1 : -1;
  if (d < c.radius + CONFIG.playerRadius + 6 && c.attackT <= 0) {
    c.attackT = CONFIG.wolfAttackCooldown;
    hurtPlayer(state, CONFIG.wolfDamage, 'A Gloomwolf bit you!');
    state.audio?.bite();
  }
}

function updateWisp(state, c, dt) {
  const { player } = state;
  const d = dist(c.x, c.y, player.x, player.y);
  // Wisps keep their distance from torchlight and firelight alike.
  const torchNear = player.torchLit && d < CONFIG.torchLightRadius * 0.9;
  if (torchNear) {
    const ang = angleTo(player.x, player.y, c.x, c.y);
    c.x += Math.cos(ang) * CONFIG.wispSpeed * 1.3 * dt;
    c.y += Math.sin(ang) * CONFIG.wispSpeed * 1.3 * dt;
    return;
  }
  // Drift in a lazy sine, closing to bolt range, then fire a spore bolt.
  c.phase += dt * 2;
  const ang = angleTo(c.x, c.y, player.x, player.y);
  const want = 190;
  const radial = d > want + 20 ? 1 : d < want - 20 ? -0.6 : 0;
  c.x += (Math.cos(ang) * radial + Math.cos(ang + Math.PI / 2) * 0.6 * Math.sin(c.phase)) * CONFIG.wispSpeed * dt;
  c.y += (Math.sin(ang) * radial + Math.sin(ang + Math.PI / 2) * 0.6 * Math.sin(c.phase)) * CONFIG.wispSpeed * dt;
  if (d < 320 && c.boltT <= 0) {
    c.boltT = 2.4;
    state.bolts.push({
      x: c.x, y: c.y,
      vx: Math.cos(ang) * 230, vy: Math.sin(ang) * 230,
      life: 2.2, kind: 'spore',
    });
    state.audio?.spit();
  }
}

function updateBoar(state, c, dt) {
  const { player } = state;
  const d = dist(c.x, c.y, player.x, player.y);
  if (d < 130 && c.stateT > 0.6) {
    // Charge! Telegraphed by a pawing pause, then a rush.
    if (c.stateT < 1.1) {
      c.charging = true;
      const ang = angleTo(c.x, c.y, player.x, player.y);
      c.chargeAng = ang;
    } else if (c.charging) {
      c.x += Math.cos(c.chargeAng) * CONFIG.boarChargeSpeed * dt;
      c.y += Math.sin(c.chargeAng) * CONFIG.boarChargeSpeed * dt;
      if (d < c.radius + CONFIG.playerRadius + 4 && c.attackT <= 0) {
        c.attackT = 1.4;
        c.charging = false;
        c.stateT = 0;
        hurtPlayer(state, CONFIG.boarDamage, 'A Thornback Boar charged you!');
      }
      if (c.stateT > 1.9) { c.charging = false; c.stateT = 0; }
    }
  } else if (!c.charging) {
    // Wander the meadow, grazing.
    if (c.stateT > 2.5) {
      c.stateT = 0;
      c.wanderAngle = Math.random() * Math.PI * 2;
    }
    c.x += Math.cos(c.wanderAngle) * CONFIG.boarSpeed * 0.45 * dt;
    c.y += Math.sin(c.wanderAngle) * CONFIG.boarSpeed * 0.45 * dt;
  }
  c.x = clamp(c.x, 40, CONFIG.worldWidth - 40);
  c.y = clamp(c.y, 40, CONFIG.worldHeight - 40);
}

// Spore bolts fly, drain hunger on hit, and fizzle on the ground.
export function updateBolts(state, dt) {
  const { player } = state;
  for (let i = state.bolts.length - 1; i >= 0; i--) {
    const b = state.bolts[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0) { state.bolts.splice(i, 1); continue; }
    if (dist(b.x, b.y, player.x, player.y) < CONFIG.playerRadius + 8) {
      state.bolts.splice(i, 1);
      player.hunger = clamp(player.hunger - CONFIG.wispBoltHungerDrain, 0, CONFIG.playerMaxHunger);
      hurtPlayer(state, CONFIG.wispBoltDamage, 'A wisp spore burst — hunger drained!');
    }
  }
}
