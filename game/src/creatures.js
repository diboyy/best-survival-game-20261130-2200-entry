// creatures.js — six creatures, each with a behaviour you can read at a
// glance, plus the boss. Wolves circle the firelight looking for a gap;
// wisps drift and spit hunger-draining spores but flee torchlight; boars
// charge by day; dusk bats swoop in the half-light; croakers guard the
// pond with slowing slime; the golden hare flees and pays off if caught.
// On night 3 the Hollow Stag walks in — it charges, breaks palisades, and
// calls wolves to it.
import { CONFIG } from './config.js';
import { isNight, setMessage } from './world.js';
import { sfx } from './audio.js';

export function createCreature(kind, x, y) {
  const base = {
    kind, x, y, vx: 0, vy: 0, face: 1,
    hp: 1, t: Math.random() * 10, atkCd: 0, state: 'wander',
    wanderAngle: Math.random() * Math.PI * 2, chargeT: 0, boltCd: 2, summonT: 8,
  };
  switch (kind) {
    case 'wolf': base.hp = CONFIG.wolfHealth; base.speed = CONFIG.wolfSpeed; break;
    case 'wisp': base.hp = CONFIG.wispHealth; base.speed = CONFIG.wispSpeed; break;
    case 'boar': base.hp = CONFIG.boarHealth; base.speed = CONFIG.boarSpeed; break;
    case 'bat': base.hp = CONFIG.batHealth; base.speed = CONFIG.batSpeed; break;
    case 'croaker': base.hp = CONFIG.croakerHealth; base.speed = CONFIG.croakerSpeed; break;
    case 'hare': base.hp = CONFIG.hareHealth; base.speed = CONFIG.hareSpeed; break;
    case 'stag': base.hp = CONFIG.stagHealth; base.speed = CONFIG.stagSpeed; break;
    default: break;
  }
  return base;
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function nearFireLight(state, x, y) {
  for (const f of state.world.fires) {
    if (Math.hypot(f.x - x, f.y - y) < CONFIG.fireLightRadius) return true;
  }
  return false;
}

function blockedByPalisade(state, x, y) {
  for (const p of state.world.palisades) {
    if (Math.hypot(p.x - x, p.y - y) < 34) return p;
  }
  return null;
}

function moveToward(c, tx, ty, speed, dt) {
  const d = Math.hypot(tx - c.x, ty - c.y) || 1;
  c.x += ((tx - c.x) / d) * speed * dt;
  c.y += ((ty - c.y) / d) * speed * dt;
  c.face = tx > c.x ? 1 : -1;
}

function wander(c, dt, speed) {
  c.t += dt;
  if (Math.random() < 0.01) c.wanderAngle = Math.random() * Math.PI * 2;
  c.x += Math.cos(c.wanderAngle) * speed * 0.4 * dt;
  c.y += Math.sin(c.wanderAngle) * speed * 0.4 * dt;
  c.x = Math.max(30, Math.min(CONFIG.worldWidth - 30, c.x));
  c.y = Math.max(30, Math.min(CONFIG.worldHeight - 30, c.y));
}

function hurtPlayer(state, amount, kind) {
  const p = state.player;
  p.health -= amount;
  p.hurtT = 0.6;
  sfx.hurt(state.audio);
  state.floats.push({ x: p.x, y: p.y - 34, text: `-${amount} ${kind}`, color: '#ff7a6b', t: 1.1 });
}

function killCreature(state, c, index) {
  state.creatures.splice(index, 1);
  state.player.kills += 1;
  sfx.hit(state.audio);
  for (let i = 0; i < 10; i += 1) {
    state.particles.push({
      x: c.x, y: c.y,
      vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.5) * 200,
      t: 0.6, color: '#e8b4ff',
    });
  }
  if (c.kind === 'boar') {
    state.player.inv.meat = (state.player.inv.meat || 0) + 1;
    state.floats.push({ x: c.x, y: c.y - 24, text: '+1 meat', color: '#ffb347', t: 1.4 });
  } else if (c.kind === 'hare') {
    state.player.inv.berry = (state.player.inv.berry || 0) + 3;
    state.player.inv.flint = (state.player.inv.flint || 0) + 1;
    state.floats.push({ x: c.x, y: c.y - 24, text: '+3 berry, +1 flint!', color: '#ffd94a', t: 1.6 });
  } else if (c.kind === 'stag') {
    state.player.inv.heartwood = (state.player.inv.heartwood || 0) + 1;
    state.world.stagDead = true;
    setMessage(state.world, 'The Hollow Stag falls! Its heartwood is yours — the Hollow is yours.', 6);
    state.floats.push({ x: c.x, y: c.y - 30, text: 'THE STAG FALLS', color: '#ffd94a', t: 2 });
  } else {
    state.floats.push({ x: c.x, y: c.y - 24, text: 'slain', color: '#e8b4ff', t: 1.2 });
  }
}

// The spear/lance arc: anything inside reach and inside the swing arc
// takes damage. Called from main.js while the swing is live.
export function applySwing(state) {
  const p = state.player;
  const reach = p.hasLance ? CONFIG.lanceReach : CONFIG.spearReach;
  const arc = p.hasLance ? CONFIG.lanceArc : CONFIG.spearArc;
  const dmg = p.hasLance ? CONFIG.lanceDamage : CONFIG.spearDamage;
  for (let i = state.creatures.length - 1; i >= 0; i -= 1) {
    const c = state.creatures[i];
    const d = dist(p, c);
    if (d > reach + 18) continue;
    let diff = Math.atan2(c.y - p.y, c.x - p.x) - p.swingAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > arc) continue;
    c.hp -= dmg;
    c.x += Math.cos(Math.atan2(c.y - p.y, c.x - p.x)) * 26;
    c.y += Math.sin(Math.atan2(c.y - p.y, c.x - p.x)) * 26;
    state.floats.push({ x: c.x, y: c.y - 22, text: `-${dmg}`, color: '#ffe9a8', t: 0.8 });
    if (c.hp <= 0) killCreature(state, c, i);
  }
}

export function updateSpawns(state, dt) {
  const world = state.world;
  const p = state.player;
  const night = isNight(world);
  const counts = {};
  for (const c of state.creatures) counts[c.kind] = (counts[c.kind] || 0) + 1;

  function spawn(kind) {
    const a = Math.random() * Math.PI * 2;
    const r = 560 + Math.random() * 260;
    const x = Math.max(50, Math.min(CONFIG.worldWidth - 50, p.x + Math.cos(a) * r));
    const y = Math.max(50, Math.min(CONFIG.worldHeight - 50, p.y + Math.sin(a) * r));
    state.creatures.push(createCreature(kind, x, y));
  }

  if (night) {
    world.spawnT = (world.spawnT || 0) - dt;
    if (world.spawnT <= 0) {
      world.spawnT = CONFIG.wolfNightSpawnInterval;
      if ((counts.wolf || 0) < CONFIG.wolfMaxNight) {
        spawn('wolf');
        if (Math.random() < 0.4) sfx.wolf(state.audio);
      }
      if ((counts.wisp || 0) < 3 && Math.random() < 0.6) spawn('wisp');
    }
    // The boss: night 3 and night 4, once each.
    if ((world.day === 3 || world.day === 4) && !world.stagSpawned
      && world.phaseT > 8 && !world.stagDead) {
      world.stagSpawned = true;
      spawn('stag');
      setMessage(world, 'Something huge moves in the dark — THE HOLLOW STAG.', 6);
      sfx.wolf(state.audio);
    }
    if (world.day === 4) world.stagSpawned = world.stagSpawned; // night 4 re-uses the flag only if it died
    if (world.day === 4 && world.stagDead && !world.stagSpawned4) {
      world.stagSpawned4 = true;
      // A second, angrier stag on the final night if the first fell.
      spawn('stag');
      setMessage(world, 'Another Stag answers the first one’s fall!', 5);
    }
  } else if (world.phase === 'day') {
    world.spawnT = (world.spawnT || 0) - dt;
    if (world.spawnT <= 0) {
      world.spawnT = CONFIG.boarDaySpawnInterval;
      if ((counts.boar || 0) < CONFIG.boarMaxDay && Math.random() < 0.7) spawn('boar');
      if ((counts.hare || 0) < 1 && Math.random() < 0.25) spawn('hare');
    }
    // Croakers live by the pond, day and night.
    world.croakT = (world.croakT || 0) - dt;
    if (world.croakT <= 0) {
      world.croakT = CONFIG.croakerPondSpawnInterval;
      if ((counts.croaker || 0) < CONFIG.croakerMax) {
        const a = Math.random() * Math.PI * 2;
        state.creatures.push(createCreature('croaker',
          world.pond.x + Math.cos(a) * (world.pond.r + 40),
          world.pond.y + Math.sin(a) * (world.pond.r + 40)));
      }
    }
  } else if (world.phase === 'dusk') {
    world.spawnT = (world.spawnT || 0) - dt;
    if (world.spawnT <= 0) {
      world.spawnT = CONFIG.batDuskSpawnInterval;
      if ((counts.bat || 0) < CONFIG.batMaxDusk) spawn('bat');
    }
  }
  if (world.weather === 'fog') {
    world.fogT = (world.fogT || 0) - dt;
    if (world.fogT <= 0) {
      world.fogT = CONFIG.wispFogSpawnInterval;
      if ((counts.wisp || 0) < CONFIG.wispMax) spawn('wisp');
    }
  }
  // A fresh day resets the stag flags so night 4 can bring its own.
  if (world.phase === 'dawn' && world.day >= 3) {
    world.stagSpawned = false;
  }
}

export function updateCreatures(state, dt) {
  const p = state.player;
  for (let i = state.creatures.length - 1; i >= 0; i -= 1) {
    const c = state.creatures[i];
    c.t += dt;
    if (c.atkCd > 0) c.atkCd -= dt;
    const d = dist(c, p);

    // Snares catch the next wolf or boar that steps in.
    for (const s of state.world.snares) {
      if (s.armed && (c.kind === 'wolf' || c.kind === 'boar')
        && Math.hypot(c.x - s.x, c.y - s.y) < CONFIG.snareCatchRadius) {
        s.armed = false;
        c.hp = 0;
        state.floats.push({ x: s.x, y: s.y - 24, text: 'snared!', color: '#9fe08a', t: 1.4 });
        if (c.kind === 'boar') {
          p.inv.meat = (p.inv.meat || 0) + 1;
          state.floats.push({ x: s.x, y: s.y - 44, text: '+1 meat', color: '#ffb347', t: 1.4 });
        }
        p.kills += 1;
        break;
      }
    }
    if (c.hp <= 0) { state.creatures.splice(i, 1); continue; }

    // Spike traps impale chargers.
    for (const s of state.world.spikes) {
      if (s.armed && Math.hypot(c.x - s.x, c.y - s.y) < 30) {
        s.armed = false;
        c.hp -= CONFIG.spikeDamage;
        state.floats.push({ x: c.x, y: c.y - 22, text: `spikes -${CONFIG.spikeDamage}`, color: '#ff9a6b', t: 1 });
        if (c.hp <= 0) { killCreature(state, c, i); }
        break;
      }
    }
    if (i >= state.creatures.length || state.creatures[i] !== c) continue;

    const wall = blockedByPalisade(state, c.x, c.y);
    const inLight = nearFireLight(state, c.x, c.y);

    switch (c.kind) {
      case 'wolf': {
        if (inLight && d > 120) {
          // Circles the firelight's edge, looking for a gap.
          const ang = Math.atan2(c.y - p.y, c.x - p.x) + dt * 0.7;
          const r = CONFIG.fireLightRadius + 30;
          c.x = p.x + Math.cos(ang) * r;
          c.y = p.y + Math.sin(ang) * r;
        } else if (wall) {
          // Gnaws the palisade instead of crossing it.
          wall.hp -= dt;
          if (wall.hp <= 0) {
            state.world.palisades = state.world.palisades.filter((w) => w !== wall);
            setMessage(state.world, 'A wolf tore through your palisade!', 4);
          }
        } else {
          moveToward(c, p.x, p.y, c.speed, dt);
        }
        if (d < 34 && c.atkCd <= 0) {
          c.atkCd = CONFIG.wolfAttackCooldown;
          hurtPlayer(state, CONFIG.wolfDamage, 'wolf bite');
        }
        break;
      }
      case 'wisp': {
        // Flees torchlight; otherwise drifts in and spits spores.
        if (p.torchLit && d < 260) {
          const a = Math.atan2(c.y - p.y, c.x - p.x);
          c.x += Math.cos(a) * c.speed * dt;
          c.y += Math.sin(a) * c.speed * dt;
        } else if (d < 420 && d > 130) {
          moveToward(c, p.x, p.y, c.speed * 0.8, dt);
        } else {
          wander(c, dt, c.speed);
        }
        c.boltCd -= dt;
        if (d < 380 && c.boltCd <= 0) {
          c.boltCd = 3.2;
          state.bolts.push({ x: c.x, y: c.y, tx: p.x, ty: p.y, t: 0, from: 'wisp' });
        }
        break;
      }
      case 'boar': {
        if (d < 260 && c.chargeT <= 0) {
          c.state = 'charge';
          c.chargeT = 1.6;
          c.chargeX = p.x;
          c.chargeY = p.y;
        }
        if (c.state === 'charge') {
          c.chargeT -= dt;
          moveToward(c, c.chargeX, c.chargeY, CONFIG.boarChargeSpeed, dt);
          if (wall) {
            wall.hp -= 2 * dt;
            if (wall.hp <= 0) {
              state.world.palisades = state.world.palisades.filter((w) => w !== wall);
              setMessage(state.world, 'A boar smashed through your palisade!', 4);
            }
          }
          if (c.chargeT <= 0) c.state = 'wander';
        } else {
          wander(c, dt, c.speed);
        }
        if (d < 36 && c.atkCd <= 0) {
          c.atkCd = 1.4;
          hurtPlayer(state, CONFIG.boarDamage, 'boar charge');
        }
        break;
      }
      case 'bat': {
        // Swoops: fast passes at the player, then veers away.
        if (c.state === 'swoop') {
          moveToward(c, p.x, p.y, c.speed, dt);
          if (d < 30) {
            c.state = 'flee';
            c.t = 0;
            if (c.atkCd <= 0) {
              c.atkCd = 1.2;
              hurtPlayer(state, CONFIG.batDamage, 'bat bite');
              p.warmth = Math.max(0, p.warmth - 6);
            }
          }
        } else if (c.state === 'flee') {
          const a = Math.atan2(c.y - p.y, c.x - p.x);
          c.x += Math.cos(a) * c.speed * dt;
          c.y += Math.sin(a) * c.speed * dt;
          if (c.t > 1.4) c.state = 'swoop';
        } else {
          c.state = 'swoop';
        }
        break;
      }
      case 'croaker': {
        // Guards the pond: hops toward the player and spits slowing slime.
        const pondD = Math.hypot(c.x - state.world.pond.x, c.y - state.world.pond.y);
        if (d < 300) moveToward(c, p.x, p.y, c.speed, dt);
        else if (pondD > state.world.pond.r + 120) moveToward(c, state.world.pond.x, state.world.pond.y, c.speed, dt);
        else wander(c, dt, c.speed);
        c.boltCd -= dt;
        if (d < 320 && c.boltCd <= 0) {
          c.boltCd = 4;
          state.bolts.push({ x: c.x, y: c.y, tx: p.x, ty: p.y, t: 0, from: 'croaker' });
        }
        break;
      }
      case 'hare': {
        if (d < CONFIG.hareFleeRadius) {
          const a = Math.atan2(c.y - p.y, c.x - p.x);
          c.x += Math.cos(a) * c.speed * dt;
          c.y += Math.sin(a) * c.speed * dt;
        } else {
          wander(c, dt, c.speed * 0.5);
        }
        break;
      }
      case 'stag': {
        c.summonT -= dt;
        if (c.summonT <= 0) {
          c.summonT = CONFIG.stagSummonInterval;
          if (state.creatures.filter((k) => k.kind === 'wolf').length < 4) {
            const a = Math.random() * Math.PI * 2;
            state.creatures.push(createCreature('wolf', c.x + Math.cos(a) * 120, c.y + Math.sin(a) * 120));
            setMessage(state.world, 'The Stag calls — wolves answer!', 4);
          }
        }
        if (d < 300 && c.chargeT <= 0) {
          c.state = 'charge';
          c.chargeT = 2;
          c.chargeX = p.x;
          c.chargeY = p.y;
        }
        if (c.state === 'charge') {
          c.chargeT -= dt;
          moveToward(c, c.chargeX, c.chargeY, CONFIG.stagChargeSpeed, dt);
          if (wall) {
            wall.hp -= 3 * dt;
            if (wall.hp <= 0) {
              state.world.palisades = state.world.palisades.filter((w) => w !== wall);
              setMessage(state.world, 'The Stag shattered your palisade!', 4);
            }
          }
          if (c.chargeT <= 0) c.state = 'walk';
        } else {
          moveToward(c, p.x, p.y, c.speed, dt);
        }
        if (d < 44 && c.atkCd <= 0) {
          c.atkCd = 1.6;
          hurtPlayer(state, CONFIG.stagDamage, 'stag antlers');
        }
        break;
      }
      default:
        wander(c, dt, c.speed);
        break;
    }
  }
}

export function updateBolts(state, dt) {
  const p = state.player;
  for (let i = state.bolts.length - 1; i >= 0; i -= 1) {
    const b = state.bolts[i];
    b.t += dt;
    const total = Math.hypot(b.tx - b.x, b.ty - b.y) || 1;
    const speed = b.from === 'croaker' ? 170 : 210;
    b.x += ((b.tx - b.x) / total) * speed * dt;
    b.y += ((b.ty - b.y) / total) * speed * dt;
    if (Math.hypot(p.x - b.x, p.y - b.y) < 26) {
      if (b.from === 'wisp') {
        hurtPlayer(state, CONFIG.wispBoltDamage, 'spore');
        p.hunger = Math.max(0, p.hunger - CONFIG.wispBoltHungerDrain);
        state.floats.push({ x: p.x, y: p.y - 52, text: `-${CONFIG.wispBoltHungerDrain} hunger`, color: '#c98aff', t: 1.2 });
      } else {
        hurtPlayer(state, CONFIG.croakerDamage, 'slime');
        p.slowT = 2.5;
        state.floats.push({ x: p.x, y: p.y - 52, text: 'slowed!', color: '#8affc9', t: 1.2 });
      }
      state.bolts.splice(i, 1);
    } else if (b.t > 3) {
      state.bolts.splice(i, 1);
    }
  }
}
