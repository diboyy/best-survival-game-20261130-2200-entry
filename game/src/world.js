// world.js — the Vale of Ashen: terrain, gatherable nodes, built structures,
// the day/night clock and the weather. The clock is the game's spine: the
// same clearing is safe at noon and hunted at midnight.
import { CONFIG } from './config.js';
import { makeRng, range, intRange, clamp, dist } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    nodes: [],
    fires: [],
    shelters: [],
    snares: [],
    decorations: [],
    // Clock
    day: 1,
    phase: 'day',
    phaseT: 0,
    // Weather: clear | rain | fog
    weather: 'clear',
    weatherT: 0,
    weatherLength: 0,
    rainedToday: false,
    // Spawn timers
    wolfTimer: 4,
    wispTimer: 8,
    boarTimer: 2,
    message: '',
    messageT: 0,
  };
  scatterNodes(world, rng);
  scatterDecor(world, rng);
  return world;
}

function farEnough(world, x, y, min) {
  return world.nodes.every((n) => dist(n.x, n.y, x, y) > min);
}

function scatterNodes(world, rng) {
  const W = CONFIG.worldWidth;
  const H = CONFIG.worldHeight;
  const place = (kind, count, minGap) => {
    let placed = 0;
    let tries = 0;
    while (placed < count && tries < count * 40) {
      tries++;
      const x = range(rng, 90, W - 90);
      const y = range(rng, 90, H - 90);
      if (!farEnough(world, x, y, minGap)) continue;
      world.nodes.push(makeNode(kind, x, y, rng));
      placed++;
    }
  };
  place('tree', 46, 70);
  place('rock', 30, 80);
  place('bush', 26, 70);
  place('fiber', 30, 60);
  place('mushroom', 22, 70);
  place('thorn', 14, 110);
}

function makeNode(kind, x, y, rng) {
  const base = { kind, x, y, hp: 1, maxHp: 1, sway: rng() * Math.PI * 2, size: range(rng, 0.85, 1.2) };
  if (kind === 'tree') { base.hp = CONFIG.gatherHitsTree; base.maxHp = CONFIG.gatherHitsTree; }
  if (kind === 'rock') { base.hp = CONFIG.gatherHitsRock; base.maxHp = CONFIG.gatherHitsRock; }
  return base;
}

function scatterDecor(world, rng) {
  const W = CONFIG.worldWidth;
  const H = CONFIG.worldHeight;
  for (let i = 0; i < 90; i++) {
    world.decorations.push({
      kind: i % 3 === 0 ? 'flower' : i % 3 === 1 ? 'grass' : 'pebble',
      x: range(rng, 40, W - 40),
      y: range(rng, 40, H - 40),
      s: range(rng, 0.7, 1.4),
      tone: intRange(rng, 0, 2),
    });
  }
  // A still pond in the north-east, a landmark the player can navigate by.
  world.pond = { x: W - 420, y: 300, rx: 220, ry: 130 };
}

export function phaseLength(phase) {
  if (phase === 'day') return CONFIG.dayLength;
  if (phase === 'dusk') return CONFIG.duskLength;
  if (phase === 'night') return CONFIG.nightLength;
  return CONFIG.dawnLength;
}

export function isNight(world) {
  return world.phase === 'night' || world.phase === 'dusk';
}

export function isDay(world) {
  return world.phase === 'day' || world.phase === 'dawn';
}

// Daylight 0..1: 1 at noon, ~0.12 at deep night. Drives the lighting pass.
export function daylight(world) {
  const f = world.phaseT / phaseLength(world.phase);
  if (world.phase === 'day') return 1 - 0.15 * f;
  if (world.phase === 'dusk') return 0.85 - 0.68 * f;
  if (world.phase === 'night') return 0.17 + 0.05 * Math.sin(f * Math.PI);
  return 0.22 + 0.75 * f; // dawn
}

export function setMessage(world, text) {
  world.message = text;
  world.messageT = 4;
}

// Advance the clock, roll weather, regrow a few nodes at dawn.
export function updateWorld(world, dt, state) {
  world.phaseT += dt;
  if (world.messageT > 0) world.messageT -= dt;
  const len = phaseLength(world.phase);
  if (world.phaseT >= len) {
    world.phaseT = 0;
    if (world.phase === 'day') world.phase = 'dusk';
    else if (world.phase === 'dusk') { world.phase = 'night'; onNightfall(world, state); }
    else if (world.phase === 'night') { world.phase = 'dawn'; onDawn(world, state); }
    else {
      world.phase = 'day';
      world.day += 1;
      world.rainedToday = false;
      if (world.day > CONFIG.daysToWin) state.mode = 'win';
    }
  }

  // Weather: rain can start on day 2+, fog rolls in at dawn.
  if (world.weatherT > 0) {
    world.weatherT -= dt;
    if (world.weatherT <= 0) world.weather = 'clear';
  } else if (world.phase === 'dawn') {
    world.weather = 'fog';
    world.weatherT = 8;
  } else if (world.day >= 2 && world.phase === 'day' && !world.rainedToday && world.rng() < 0.004 * dt * 60) {
    startRain(world);
  }

  // Campfire fuel burns; rain doubles the burn.
  const drain = world.weather === 'rain' ? CONFIG.rainFireDrainMultiplier : 1;
  for (const fire of world.fires) {
    if (fire.fuel > 0) fire.fuel = Math.max(0, fire.fuel - dt * drain);
  }
  // Regrow a little of the Vale each dawn so day 2 and 3 stay playable.
  if (world.phase === 'dawn' && world.phaseT < dt + 0.01) regrow(world);
}

function onNightfall(world, state) {
  setMessage(world, 'Night falls — the Gloomwolves are hunting. Stay in the light!');
  state.audio?.howl();
  world.wolfTimer = 3;
  world.wispTimer = 6;
  if (world.day >= 2 && !world.rainedToday && world.rng() < CONFIG.rainChancePerDay) {
    // Rain sometimes follows the night into the next day.
    world.rainedToday = true;
  }
}

function onDawn(world, state) {
  setMessage(world, `Dawn of day ${world.day + 1} — you survived the night.`);
  state.audio?.dawn();
}

function startRain(world) {
  world.weather = 'rain';
  world.weatherLength = range(world.rng, CONFIG.rainMinLength, CONFIG.rainMaxLength);
  world.weatherT = world.weatherLength;
  world.rainedToday = true;
  setMessage(world, 'Rain rolls in — fires burn twice as fast. Shelter helps.');
}

function regrow(world) {
  const rng = world.rng;
  const kinds = ['tree', 'bush', 'fiber', 'mushroom'];
  for (let i = 0; i < 8; i++) {
    const kind = kinds[Math.floor(rng() * kinds.length)];
    const x = range(rng, 90, CONFIG.worldWidth - 90);
    const y = range(rng, 90, CONFIG.worldHeight - 90);
    if (farEnough(world, x, y, 60)) world.nodes.push(makeNode(kind, x, y, rng));
  }
  // Worn nodes recover a hit so the island never runs dry.
  for (const n of world.nodes) {
    if (n.hp < n.maxHp && rng() < 0.5) n.hp += 1;
  }
}

// Nearest node of any gatherable kind within gather range of (x, y).
export function nearestNode(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const n of world.nodes) {
    if (n.kind === 'thorn') continue;
    const d = dist(n.x, n.y, x, y);
    if (d < bestD) { best = n; bestD = d; }
  }
  return best;
}

export function nearestFire(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const f of world.fires) {
    if (f.fuel <= 0) continue;
    const d = dist(f.x, f.y, x, y);
    if (d < bestD) { best = f; bestD = d; }
  }
  return best;
}

export function nearestShelter(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const s of world.shelters) {
    const d = dist(s.x, s.y, x, y);
    if (d < bestD) { best = s; bestD = d; }
  }
  return best;
}

// Is (x, y) inside any lit fire's glow? Wolves will not enter it.
export function insideFirelight(world, x, y) {
  for (const f of world.fires) {
    if (f.fuel > 0 && dist(f.x, f.y, x, y) < CONFIG.fireLightRadius * 0.82) return true;
  }
  return false;
}

export function clampToWorld(x, y, r) {
  return {
    x: clamp(x, r, CONFIG.worldWidth - r),
    y: clamp(y, r, CONFIG.worldHeight - r),
  };
}
