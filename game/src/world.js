// world.js — the Hollow itself: terrain, gatherable nodes, the pond, the
// day/night clock, and the weather system. Weather is rolled once per phase
// from the seeded RNG, and it changes what is safe: rain drowns fires and
// fills collectors, fog hides the hunt, a storm drains warmth and throws
// lightning that can set a tree alight — or strike the open ground.
import { CONFIG } from './config.js';
import { mulberry32 } from './random.js';

export const PHASE_DAY = 'day';
export const PHASE_DUSK = 'dusk';
export const PHASE_NIGHT = 'night';
export const PHASE_DAWN = 'dawn';

export const WEATHER_CLEAR = 'clear';
export const WEATHER_RAIN = 'rain';
export const WEATHER_FOG = 'fog';
export const WEATHER_STORM = 'storm';

const NODE_KINDS = [
  ['tree', 46], ['rock', 30], ['bush', 26], ['fiber', 24],
  ['mushroom', 14], ['herb', 12],
];

function scatter(rng, count, margin) {
  const out = [];
  for (let i = 0; i < count; i += 1) {
    out.push({
      x: margin + rng() * (CONFIG.worldWidth - margin * 2),
      y: margin + rng() * (CONFIG.worldHeight - margin * 2),
    });
  }
  return out;
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const nodes = [];
  for (const [kind, count] of NODE_KINDS) {
    for (const p of scatter(rng, count, 90)) {
      const hits = kind === 'tree' ? CONFIG.gatherHitsTree
        : kind === 'rock' ? CONFIG.gatherHitsRock
        : 1;
      nodes.push({ kind, x: p.x, y: p.y, hits, maxHits: hits, sway: rng() * Math.PI * 2, id: nodes.length });
    }
  }
  // The pond: the only free water in the Hollow. Croakers live by it.
  const pond = { x: CONFIG.worldWidth * 0.72, y: CONFIG.worldHeight * 0.62, r: 150 };
  // A few flint-bearing rocks are marked at spawn; flint arms the lance.
  for (let i = 0; i < 6; i += 1) {
    const rock = nodes.filter((n) => n.kind === 'rock')[i * 4];
    if (rock) rock.flint = true;
  }
  return {
    seed,
    rng,
    nodes,
    pond,
    fires: [],
    shelters: [],
    palisades: [],
    spikes: [],
    collectors: [],
    snares: [],
    day: 1,
    phase: PHASE_DAY,
    phaseT: 0,
    phaseLen: CONFIG.dayLength,
    weather: WEATHER_CLEAR,
    weatherT: 0,
    nextWeather: WEATHER_CLEAR,
    rainDrops: [],
    lightningT: 0,
    lightningX: 0,
    lightningY: 0,
    flash: 0,
    message: '',
    messageT: 0,
    rain: 0,
  };
}

function rollWeather(world) {
  const rng = world.rng;
  const stormW = world.day >= 2 ? CONFIG.weatherStormWeightDay2 : 0;
  const total = CONFIG.weatherClearWeight + CONFIG.weatherRainWeight
    + CONFIG.weatherFogWeight + stormW;
  let roll = rng() * total;
  if ((roll -= CONFIG.weatherClearWeight) < 0) return WEATHER_CLEAR;
  if ((roll -= CONFIG.weatherRainWeight) < 0) return WEATHER_RAIN;
  if ((roll -= CONFIG.weatherFogWeight) < 0) return WEATHER_FOG;
  return WEATHER_STORM;
}

export function setMessage(world, text, seconds) {
  world.message = text;
  world.messageT = seconds || 5;
}

function advancePhase(world) {
  if (world.phase === PHASE_DAY) {
    world.phase = PHASE_DUSK;
    world.phaseLen = CONFIG.duskLength;
    setMessage(world, 'Dusk — the Hollow stirs. Get to your fire.', 6);
  } else if (world.phase === PHASE_DUSK) {
    world.phase = PHASE_NIGHT;
    world.phaseLen = CONFIG.nightLength;
    setMessage(world, 'Night falls — wolves hunt, wisps drift. Stay in the light!', 6);
  } else if (world.phase === PHASE_NIGHT) {
    world.phase = PHASE_DAWN;
    world.phaseLen = CONFIG.dawnLength;
    setMessage(world, `Dawn of day ${world.day + 1} — you survived the night.`, 6);
  } else {
    world.day += 1;
    world.phase = PHASE_DAY;
    world.phaseLen = CONFIG.dayLength;
    setMessage(world, `Day ${world.day} — gather, build, and be ready for dark.`, 6);
  }
  world.phaseT = 0;
  world.weather = world.nextWeather;
  world.nextWeather = rollWeather(world);
  world.weatherT = 0;
  if (world.weather === WEATHER_RAIN || world.weather === WEATHER_STORM) {
    for (const c of world.collectors) {
      c.water = Math.min(CONFIG.collectorMax, c.water + CONFIG.collectorRainFill);
    }
    if (world.weather === WEATHER_RAIN) setMessage(world, 'Rain — fires burn twice as fast, but the collector is filling.', 5);
    if (world.weather === WEATHER_STORM) setMessage(world, 'STORM — lightning, cold wind. Shelter or fire, now.', 6);
  }
  if (world.weather === WEATHER_FOG) setMessage(world, 'Fog rolls in — you will not see them coming.', 5);
}

export function phaseProgress(world) {
  return Math.min(1, world.phaseT / world.phaseLen);
}

export function isNight(world) {
  return world.phase === PHASE_NIGHT;
}

export function fireBurnMultiplier(world) {
  if (world.weather === WEATHER_STORM) return 3;
  if (world.weather === WEATHER_RAIN) return 2;
  return 1;
}

export function updateWorld(world, dt, state) {
  world.phaseT += dt;
  world.weatherT += dt;
  if (world.messageT > 0) world.messageT -= dt;
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 2.2);
  if (world.phaseT >= world.phaseLen) advancePhase(world);

  // Rain / storm drops drift across the view for the renderer.
  if (world.weather === WEATHER_RAIN || world.weather === WEATHER_STORM) {
    world.rain = Math.min(1, world.rain + dt);
    if (world.rainDrops.length < 90 && Math.random() < 0.6) {
      world.rainDrops.push({
        x: Math.random() * CONFIG.viewWidth,
        y: -10,
        s: 520 + Math.random() * 260,
        drift: world.weather === WEATHER_STORM ? 260 : 60,
      });
    }
  } else {
    world.rain = Math.max(0, world.rain - dt);
  }
  for (const d of world.rainDrops) {
    d.y += d.s * dt;
    d.x += d.drift * dt;
  }
  world.rainDrops = world.rainDrops.filter((d) => d.y < CONFIG.viewHeight + 20 && d.x < CONFIG.viewWidth + 40);

  // Storm lightning: every few seconds a bolt hits somewhere near the
  // player. In the open it hurts; a tree it hits catches fire.
  if (world.weather === WEATHER_STORM) {
    world.lightningT -= dt;
    if (world.lightningT <= 0) {
      world.lightningT = 4 + Math.random() * 5;
      const px = state.player.x;
      const py = state.player.y;
      world.lightningX = px + (Math.random() - 0.5) * 900;
      world.lightningY = py + (Math.random() - 0.5) * 600;
      world.flash = 1;
      if (state.audio) state.audioThunder = true;
      const dx = world.lightningX - px;
      const dy = world.lightningY - py;
      if (dx * dx + dy * dy < 90 * 90) {
        state.player.health -= 14;
        state.player.hurtT = 0.6;
        setMessage(world, 'Lightning struck beside you!', 3);
      } else {
        // A tree near the strike catches fire and becomes a new campfire.
        let best = null;
        let bestD = 1e9;
        for (const n of world.nodes) {
          if (n.kind !== 'tree') continue;
          const ddx = n.x - world.lightningX;
          const ddy = n.y - world.lightningY;
          const d = ddx * ddx + ddy * ddy;
          if (d < bestD) { bestD = d; best = n; }
        }
        if (best && bestD < 160 * 160) {
          world.nodes = world.nodes.filter((n) => n !== best);
          world.fires.push({ x: best.x, y: best.y, fuel: 90, flicker: 0 });
          setMessage(world, 'Lightning set a tree ablaze — a new fire burns.', 4);
        }
      }
    }
  }

  // Fires burn down; rain and storm burn them faster. A dead fire is gone.
  const burn = fireBurnMultiplier(world);
  for (const f of world.fires) {
    f.fuel -= dt * burn;
    f.flicker += dt * 7;
  }
  world.fires = world.fires.filter((f) => f.fuel > 0);

  // A lit torch burns down faster in rain.
  const p = state.player;
  if (p.torchLit) {
    p.torchFuel -= dt * (world.weather === WEATHER_RAIN || world.weather === WEATHER_STORM
      ? CONFIG.torchRainBurnMultiplier : 1);
    if (p.torchFuel <= 0) {
      p.torchLit = false;
      p.torchFuel = 0;
      setMessage(world, 'Your torch guttered out.', 3);
    }
  }
}
