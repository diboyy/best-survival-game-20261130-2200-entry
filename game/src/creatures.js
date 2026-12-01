// Gloomwolves: the night threat. They spawn at the dark edges after dusk,
// hunt the player, but will not step into campfire light — the fire is the
// answer gathering and crafting built toward. A spear drives them off.
import { FIRE_LIGHT_RADIUS, PLAYER_RADIUS, WOLF_DAMAGE, WOLF_HP, WORLD_H, WORLD_W } from './config.js';

const WOLF_SPEED_DAY = 0; // wolves only hunt at night
const WOLF_SPEED_NIGHT = 132;
const WOLF_ATTACK_RANGE = 34;
const WOLF_ATTACK_COOLDOWN = 1.1;

export function createWolves(world, rng) {
  const list = [];
  let spawnTimer = 0;

  function spawnOne(player) {
    const edge = rng.int(0, 3);
    let x = 0;
    let y = 0;
    if (edge === 0) { x = rng.range(0, WORLD_W); y = 40; }
    if (edge === 1) { x = rng.range(0, WORLD_W); y = WORLD_H - 40; }
    if (edge === 2) { x = 40; y = rng.range(0, WORLD_H); }
    if (edge === 3) { x = WORLD_W - 40; y = rng.range(0, WORLD_H); }
    // Never spawn on top of the player.
    if (Math.hypot(x - player.x, y - player.y) < 420) {
      x = (x + WORLD_W / 2) % WORLD_W;
      y = (y + WORLD_H / 2) % WORLD_H;
    }
    list.push({
      x, y, hp: WOLF_HP, attackCooldown: 0, flash: 0,
      phase: rng.range(0, 6.28), circling: rng.pick([-1, 1]),
    });
  }

  function inFirelight(x, y) {
    for (const fire of world.state.fires) {
      if (fire.fuel > 0 && Math.hypot(fire.x - x, fire.y - y) < FIRE_LIGHT_RADIUS) return true;
    }
    return false;
  }

  // Returns true when a wolf lands a hit on the player.
  function step(dt, player, night) {
    let hitPlayer = false;
    if (night) {
      spawnTimer -= dt;
      const cap = world.state.day === 1 ? 2 : 3;
      if (spawnTimer <= 0 && list.length < cap) {
        spawnOne(player);
        spawnTimer = 9;
      }
    }
    for (const wolf of list) {
      if (wolf.hp <= 0) continue;
      if (wolf.flash > 0) wolf.flash -= dt;
      if (wolf.attackCooldown > 0) wolf.attackCooldown -= dt;
      const dx = player.x - wolf.x;
      const dy = player.y - wolf.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const speed = night ? WOLF_SPEED_NIGHT : WOLF_SPEED_DAY;
      if (speed > 0) {
        if (inFirelight(wolf.x, wolf.y)) {
          // Circle the firelight's edge, looking for a gap — never step in.
          const fire = world.state.fires[0];
          const fx = fire ? (wolf.x - fire.x) : dx;
          const fy = fire ? (wolf.y - fire.y) : dy;
          const fd = Math.max(1, Math.hypot(fx, fy));
          wolf.x += (-fy / fd) * wolf.circling * speed * 0.55 * dt + (fx / fd) * 12 * dt;
          wolf.y += (fx / fd) * wolf.circling * speed * 0.55 * dt + (fy / fd) * 12 * dt;
        } else {
          wolf.x += (dx / d) * speed * dt;
          wolf.y += (dy / d) * speed * dt;
        }
      }
      if (d < WOLF_ATTACK_RANGE + PLAYER_RADIUS && wolf.attackCooldown <= 0) {
        wolf.attackCooldown = WOLF_ATTACK_COOLDOWN;
        hitPlayer = true;
      }
    }
    // Remove the fallen; a dawn sweep clears stragglers when night ends.
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].hp <= 0) list.splice(i, 1);
    }
    if (!night && list.length > 0) list.length = 0;
    return hitPlayer;
  }

  function damagePlayer(player) {
    player.hp = Math.max(0, player.hp - WOLF_DAMAGE);
    player.hurtFlash = 0.35;
  }

  function reset() { list.length = 0; spawnTimer = 2; }

  return { list, step, damagePlayer, reset, inFirelight };
}
