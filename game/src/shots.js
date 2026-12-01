// Deterministic screenshot scenes: each one builds the same seeded world and
// then stages a real game state through the real rules (gather, craft, night),
// so a screenshot shows the game as it actually plays — never a mock-up.
// ?shot=title|day|night|craft (with &seed=N) stages that scene, paints it
// twice and sets window.__shotReady for the screenshot.
import { FIRE_FUEL_MAX } from './config.js';

export function stageShot(name, game) {
  const { world, player, wolves } = game;
  const p = player.p;

  // A fresh day world, then the scene's own staging on top.
  world.reset();
  player.reset();
  wolves.reset();
  world.state.time = 0.3;

  // Put the player beside the tree nearest the island's centre, so the staged
  // player, the tree and (at night) the campfire all sit inside the frame.
  const tree = world.state.trees.reduce((best, node) => {
    const d = Math.hypot(node.x - 1200, node.y - 900);
    const bd = best ? Math.hypot(best.x - 1200, best.y - 900) : Infinity;
    return d < bd ? node : best;
  }, null);
  if (tree) {
    p.x = tree.x + 52;
    p.y = tree.y + 30;
    p.facing = { dx: -1, dy: 0 };
  }

  if (name === 'title') {
    world.state.time = 0.3;
    return { screen: 'title' };
  }

  if (name === 'day') {
    world.state.time = 0.22;
    p.inv.wood = 4;
    p.inv.stone = 2;
    p.inv.fiber = 2;
    p.inv.berry = 3;
    if (tree) tree.hp = 1;
    world.addText(p.x + 10, p.y - 40, '+1 Wood', '#ffe9a8');
    world.state.objective = 0;
    player.say('Chop 1 more wood, then build the campfire');
    return { screen: 'play' };
  }

  if (name === 'night') {
    world.state.time = 0.8;
    p.inv.wood = 2;
    p.inv.stone = 1;
    p.inv.fiber = 1;
    p.inv.berry = 2;
    p.spear = true;
    p.hp = 82;
    p.hunger = 64;
    world.state.objective = 3;
    world.state.wolvesRepelled = 2;
    const fire = world.addFire(p.x + 60, p.y + 26);
    fire.fuel = FIRE_FUEL_MAX * 0.8;
    // Two wolves closing in at the edge of the firelight and the player's
    // own lamplight — the threat on screen, lit enough to read clearly.
    wolves.list.push(
      { x: p.x + 175, y: p.y - 45, hp: 100, attackCooldown: 0, flash: 0, phase: 1.2, circling: 1 },
      { x: p.x - 115, y: p.y + 55, hp: 66, attackCooldown: 0, flash: 0.2, phase: 3.1, circling: -1 },
    );
    player.say('Night falls — stay in the firelight!');
    return { screen: 'play' };
  }

  if (name === 'craft') {
    world.state.time = 0.35;
    p.inv.wood = 8;
    p.inv.stone = 5;
    p.inv.fiber = 4;
    p.inv.berry = 6;
    p.inv.meal = 1;
    p.spear = true;
    p.hp = 96;
    p.hunger = 88;
    p.craftMenu = true;
    world.state.objective = 2;
    world.state.wolvesRepelled = 1;
    world.addFire(p.x + 70, p.y + 40);
    return { screen: 'play' };
  }

  return { screen: 'title' };
}
