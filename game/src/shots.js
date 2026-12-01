// shots.js — deterministic screenshot scenes. Each shot builds a real game
// state (real world, real HUD, real creatures) and freezes it, so the four
// screenshots are renders of the game's own code, never composites.
import { CONFIG } from './config.js';
import { createCreature } from './creatures.js';
import { addItem } from './player.js';

function stockPlayer(player, items) {
  for (const [k, n] of Object.entries(items)) addItem(player, k, n);
}

function placePlayer(state, x, y) {
  state.player.x = x;
  state.player.y = y;
  state.camera.x = x - CONFIG.viewWidth / 2;
  state.camera.y = y - CONFIG.viewHeight / 2;
}

// Keep the staged clearing free of trees and rocks so the player, the fire
// and the shelter are never hidden behind a node in a screenshot.
function clearNodesNear(state, x, y, r) {
  state.world.nodes = state.world.nodes.filter(
    (n) => (n.x - x) * (n.x - x) + (n.y - y) * (n.y - y) > r * r,
  );
}

export function applyShot(state, name) {
  const { world, player } = state;
  state.shot = name;
  state.time = 12.5; // frozen clock: swaying trees and flames hold still
  if (name === 'title') {
    world.phase = 'day';
    world.phaseT = 30;
    world.fires.push({ x: 1290, y: 940, fuel: 120, flicker: 0 });
    placePlayer(state, 1240, 980);
    clearNodesNear(state, 1240, 980, 150);
    clearNodesNear(state, 1290, 940, 90);
    player.hasAxe = true;
    player.hasSpear = true;
    player.torchLit = true;
    player.torchFuel = 80;
    state.creatures.push(createCreature('wolf', 1560, 900));
    state.creatures.push(createCreature('wisp', 980, 860));
    state.mode = 'title';
    return;
  }
  if (name === 'day') {
    world.phase = 'day';
    world.phaseT = 22;
    world.day = 1;
    placePlayer(state, 1300, 900);
    player.hasAxe = true;
    player.gathered = 8;
    clearNodesNear(state, 1300, 900, 60);
    player.gatherTarget = world.nodes.find((n) => n.kind === 'tree');
    if (player.gatherTarget) {
      player.x = player.gatherTarget.x + 40;
      player.y = player.gatherTarget.y + 30;
      player.gatherT = 0.3;
      placePlayer(state, player.x, player.y);
    }
    stockPlayer(player, { wood: 8, stone: 5, fiber: 6, berry: 4, mushroom: 2, flint: 1, meal: 1 });
    world.fires.push({ x: player.x - 160, y: player.y + 120, fuel: 150, flicker: 0 });
    clearNodesNear(state, player.x - 160, player.y + 120, 90);
    const boar = createCreature('boar', player.x + 260, player.y - 60);
    boar.wanderAngle = 0.5;
    state.creatures.push(boar);
    world.message = 'Gather wood, stone and fiber — craft before dark!';
    world.messageT = 99;
    state.mode = 'play';
    return;
  }
  if (name === 'night') {
    world.phase = 'night';
    world.phaseT = 25;
    world.day = 1;
    placePlayer(state, 1300, 900);
    clearNodesNear(state, 1300, 900, 160);
    player.hasAxe = true;
    player.hasSpear = true;
    player.gathered = 10;
    player.crafted = 3;
    player.torchLit = true;
    player.torchFuel = 74;
    player.health = 78;
    player.hunger = 62;
    player.swingT = 0.2;
    player.swingAngle = -0.5;
    stockPlayer(player, { wood: 12, stone: 6, fiber: 4, berry: 5, mushroom: 3, flint: 2, meat: 2, meal: 1 });
    world.fires.push({ x: player.x - 40, y: player.y + 90, fuel: 140, flicker: 0 });
    clearNodesNear(state, player.x - 40, player.y + 90, 90);
    world.shelters.push({ x: player.x + 220, y: player.y + 110 });
    clearNodesNear(state, player.x + 220, player.y + 110, 90);
    world.snares.push({ x: player.x - 220, y: player.y - 40, armed: true });
    const wolf1 = createCreature('wolf', player.x + 300, player.y - 120);
    wolf1.face = -1;
    const wolf2 = createCreature('wolf', player.x - 320, player.y + 60);
    wolf2.face = 1;
    const wolf3 = createCreature('wolf', player.x + 120, player.y + 300);
    wolf3.face = -1;
    const wisp1 = createCreature('wisp', player.x + 380, player.y + 40);
    const wisp2 = createCreature('wisp', player.x - 260, player.y - 200);
    state.creatures.push(wolf1, wolf2, wolf3, wisp1, wisp2);
    world.message = 'Night falls — the Gloomwolves are hunting. Stay in the light!';
    world.messageT = 99;
    state.mode = 'play';
    return;
  }
  if (name === 'craft') {
    world.phase = 'dusk';
    world.phaseT = 6;
    world.day = 2;
    placePlayer(state, 1300, 900);
    clearNodesNear(state, 1300, 900, 160);
    player.hasAxe = true;
    player.hasSpear = true;
    player.gathered = 12;
    player.crafted = 5;
    player.torchLit = true;
    player.torchFuel = 60;
    player.health = 88;
    player.hunger = 71;
    stockPlayer(player, { wood: 14, stone: 8, fiber: 9, berry: 7, mushroom: 4, flint: 2, meat: 2, meal: 2 });
    world.fires.push({ x: player.x - 60, y: player.y + 100, fuel: 180, flicker: 0 });
    clearNodesNear(state, player.x - 60, player.y + 100, 90);
    world.shelters.push({ x: player.x + 200, y: player.y + 120 });
    clearNodesNear(state, player.x + 200, player.y + 120, 90);
    world.snares.push({ x: player.x - 240, y: player.y - 60, armed: true });
    const wolf = createCreature('wolf', player.x + 340, player.y - 140);
    wolf.face = -1;
    const wisp = createCreature('wisp', player.x - 300, player.y + 180);
    state.creatures.push(wolf, wisp);
    state.showCraft = true;
    world.message = 'Dusk — craft what the night will demand.';
    world.messageT = 99;
    state.mode = 'play';
    return;
  }
  // Unknown shot name: fall back to the title scene.
  applyShot(state, 'title');
}
