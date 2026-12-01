// The island of Cinderwild: terrain, gatherables, campfires, the day/night
// clock, and the objective chain. Everything the player gathers or builds
// lives here; creatures and the player read it, never mutate it directly.
import {
  DAY_FRACTION, DAY_LENGTH, FIRE_FUEL_DRAIN, FIRE_FUEL_MAX, GATHER_RANGE,
  WORLD_H, WORLD_W,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_OBJECTIVE = 1;

const TREE_HP = 3;
const ROCK_HP = 3;
const BUSH_HP = 2;

export function createWorld(rng) {
  const state = {
    day: 1,
    time: 0.08, // 0..1 through the day; 0 is dawn
    trees: [],
    rocks: [],
    bushes: [],
    grass: [],
    patches: [],
    pond: { x: WORLD_W * 0.72, y: WORLD_H * 0.68, rx: 190, ry: 120 },
    fires: [],
    texts: [], // floating "+1 Wood" popups: {x, y, text, life, color}
    objective: 0, // 0 gather wood · 1 build campfire · 2 craft spear · 3 survive night · 4 survive 3 days
    wolvesRepelled: 0,
    gathered: 0,
    built: 0,
  };

  function scatter(count, minEdge, make) {
    for (let i = 0; i < count; i++) {
      const x = rng.range(minEdge, WORLD_W - minEdge);
      const y = rng.range(minEdge, WORLD_H - minEdge);
      // Keep the pond clear of gatherables.
      const dx = (x - state.pond.x) / (state.pond.rx + 40);
      const dy = (y - state.pond.y) / (state.pond.ry + 40);
      if (dx * dx + dy * dy < 1) continue;
      make(x, y);
    }
  }

  scatter(46, 60, (x, y) => state.trees.push({ x, y, hp: TREE_HP, maxHp: TREE_HP, sway: rng.range(0, 6.28) }));
  scatter(30, 60, (x, y) => state.rocks.push({ x, y, hp: ROCK_HP, maxHp: ROCK_HP, r: rng.range(14, 22), rot: rng.range(0, 6.28) }));
  scatter(26, 60, (x, y) => state.bushes.push({ x, y, hp: BUSH_HP, maxHp: BUSH_HP }));
  scatter(220, 40, (x, y) => state.grass.push({ x, y, kind: rng.int(0, 2) }));
  scatter(26, 80, (x, y) => state.patches.push({ x, y, rx: rng.range(50, 130), ry: rng.range(30, 80), tone: rng.int(0, 2) }));

  function isNight() { return state.time >= DAY_FRACTION; }
  function daylight() {
    // 1 at noon, 0 at deep night; smooth at the edges so dusk reads on screen.
    if (state.time < DAY_FRACTION) {
      const t = state.time / DAY_FRACTION;
      return 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.15));
    }
    const t = (state.time - DAY_FRACTION) / (1 - DAY_FRACTION);
    return Math.max(0, 0.45 * Math.cos(Math.PI * Math.min(1, t * 1.1)));
  }

  function addText(x, y, text, color) {
    state.texts.push({ x, y, text, life: 1.1, color });
    if (state.texts.length > 24) state.texts.shift();
  }

  function nearestNode(x, y) {
    let best = null;
    let bestD = GATHER_RANGE + 26;
    const consider = (list, kind) => {
      for (const node of list) {
        const d = Math.hypot(node.x - x, node.y - y);
        if (d < bestD) { bestD = d; best = { node, kind }; }
      }
    };
    consider(state.trees, 'wood');
    consider(state.rocks, 'stone');
    consider(state.bushes, 'berry');
    return best;
  }

  // Harvest the nearest gatherable (or refuel a fire). Returns what happened.
  function gather(x, y, inv) {
    for (const fire of state.fires) {
      if (Math.hypot(fire.x - x, fire.y - y) < 70 && inv.wood > 0) {
        inv.wood -= 1;
        fire.fuel = Math.min(FIRE_FUEL_MAX, fire.fuel + 35);
        addText(fire.x, fire.y - 30, '+firewood', '#ffb347');
        return { kind: 'fuel' };
      }
    }
    const hit = nearestNode(x, y);
    if (!hit) return null;
    hit.node.hp -= 1;
    const yieldName = hit.kind === 'wood' ? 'wood' : hit.kind === 'stone' ? 'stone' : 'berry';
    inv[yieldName] += 1;
    state.gathered += 1;
    addText(hit.node.x, hit.node.y - 24, `+1 ${yieldName === 'berry' ? 'Berries' : yieldName[0].toUpperCase() + yieldName.slice(1)}`, '#ffe9a8');
    if (hit.node.hp <= 0) {
      const list = hit.kind === 'wood' ? state.trees : hit.kind === 'stone' ? state.rocks : state.bushes;
      const idx = list.indexOf(hit.node);
      if (idx >= 0) list.splice(idx, 1);
    }
    if (state.objective === 0 && inv.wood >= 5 && inv.stone >= 3) state.objective = 1;
    return { kind: yieldName };
  }

  function addFire(x, y) {
    const fire = { x, y, fuel: FIRE_FUEL_MAX, flicker: 0 };
    state.fires.push(fire);
    state.built += 1;
    if (state.objective === 1) state.objective = 2;
    addText(x, y - 34, 'Campfire built!', '#ffb347');
    return fire;
  }

  function nearestFire(x, y, range) {
    let best = null;
    let bestD = range;
    for (const fire of state.fires) {
      if (fire.fuel <= 0) continue;
      const d = Math.hypot(fire.x - x, fire.y - y);
      if (d < bestD) { bestD = d; best = fire; }
    }
    return best;
  }

  function step(dt) {
    state.time += dt / DAY_LENGTH;
    if (state.time >= 1) {
      state.time -= 1;
      state.day += 1;
      // Dawn regrows a little of the island so day 2 and 3 stay playable.
      for (let i = 0; i < 6; i++) {
        state.trees.push({ x: rng.range(60, WORLD_W - 60), y: rng.range(60, WORLD_H - 60), hp: TREE_HP, maxHp: TREE_HP, sway: rng.range(0, 6.28) });
        state.bushes.push({ x: rng.range(60, WORLD_W - 60), y: rng.range(60, WORLD_H - 60), hp: BUSH_HP, maxHp: BUSH_HP });
      }
      if (state.objective === 3) state.objective = 4;
    }
    for (const fire of state.fires) {
      fire.fuel = Math.max(0, fire.fuel - FIRE_FUEL_DRAIN * dt);
      fire.flicker = Math.sin(performance.now() / 90 + fire.x) * 0.5 + 0.5;
    }
    for (const text of state.texts) { text.y -= 22 * dt; text.life -= dt; }
    state.texts = state.texts.filter((t) => t.life > 0);
    if (isNight() && state.objective === 2) state.objective = 3;
  }

  function reset() {
    state.day = 1;
    state.time = 0.08;
    state.fires = [];
    state.texts = [];
    state.objective = 0;
    state.wolvesRepelled = 0;
    state.gathered = 0;
    state.built = 0;
  }

  return { state, isNight, daylight, nearestNode, gather, addFire, nearestFire, addText, step, reset };
}

export const OBJECTIVES = [
  'Gather 5 Wood and 3 Stone  (walk to a tree or rock, press E)',
  'Build a campfire before dark  (press 1: 5 Wood + 3 Stone)',
  'Craft an Ember Spear  (press 2: 3 Wood + 2 Fiber)',
  'Night falls — stay in the firelight, drive the wolves off!',
  'Survive 3 days to win — gather, eat, keep the fire alive',
];
