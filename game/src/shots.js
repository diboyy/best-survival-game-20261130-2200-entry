// shots.js — deterministic screenshot scenes. Each shot builds a real game
// state (real world, real HUD, real creatures, real weather) and freezes it,
// so the four screenshots are renders of the game's own code, never composites.
import { CONFIG } from './config.js';
import { createCreature } from './creatures.js';
import { addItem } from './player.js';

function stockPlayer(player, items) {
  for (const [k, n] of Object.entries(items)) addItem(player, k, n);
}

function placePlayer(state, x, y) {
  state.player.x = x;
  state.player.y = y;
  state.camera.x = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, x - CONFIG.viewWidth / 2));
  state.camera.y = Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.viewHeight, y - CONFIG.viewHeight / 2));
}

// Keep the staged clearing free of nodes so the player, the fire and the
// base are never hidden behind a tree in a screenshot.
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
    world.weather = 'clear';
    world.nextWeather = 'rain';
    world.fires.push({ x: 1290, y: 940, fuel: 160, flicker: 0 });
    placePlayer(state, 1240, 990);
    clearNodesNear(state, 1240, 990, 150);
    clearNodesNear(state, 1290, 940, 90);
    player.hasAxe = true;
    player.hasSpear = true;
    player.torchLit = true;
    player.torchFuel = 80;
    state.creatures.push(createCreature('wolf', 1560, 900));
    state.creatures.push(createCreature('wisp', 980, 860));
    state.creatures.push(createCreature('hare', 1450, 1080));
    state.mode = 'title';
    return;
  }
  if (name === 'day') {
    world.phase = 'day';
    world.phaseT = 22;
    world.day = 1;
    world.weather = 'clear';
    world.nextWeather = 'fog';
    placePlayer(state, 1300, 900);
    player.hasAxe = true;
    player.gathered = 9;
    clearNodesNear(state, 1300, 900, 60);
    const tree = world.nodes.find((n) => n.kind === 'tree');
    if (tree) {
      player.x = tree.x + 42;
      player.y = tree.y + 30;
      player.gatherTarget = tree;
      player.gatherT = 0.35;
      placePlayer(state, player.x, player.y);
    }
    stockPlayer(player, { wood: 8, stone: 5, fiber: 6, berry: 4, mushroom: 2, flint: 1, herb: 1 });
    world.fires.push({ x: player.x - 170, y: player.y + 120, fuel: 150, flicker: 0 });
    clearNodesNear(state, player.x - 170, player.y + 120, 90);
    const boar = createCreature('boar', player.x + 260, player.y - 70);
    boar.state = 'charge';
    boar.chargeT = 1.2;
    boar.chargeX = player.x;
    boar.chargeY = player.y;
    state.creatures.push(boar);
    const croaker = createCreature('croaker', world.pond.x - 60, world.pond.y - 40);
    state.creatures.push(croaker);
    const hare = createCreature('hare', player.x - 300, player.y + 140);
    state.creatures.push(hare);
    world.message = 'Gather wood, stone and fiber — and find the pond before you thirst!';
    world.messageT = 99;
    state.mode = 'play';
    return;
  }
  if (name === 'storm') {
    world.phase = 'night';
    world.phaseT = 25;
    world.day = 3;
    world.weather = 'storm';
    world.nextWeather = 'clear';
    world.flash = 0.7;
    world.lightningX = 1500;
    world.lightningY = 700;
    world.rainDrops = [];
    for (let i = 0; i < 60; i += 1) {
      world.rainDrops.push({ x: (i * 173) % 1280, y: (i * 97) % 720, s: 600, drift: 260 });
    }
    placePlayer(state, 1300, 900);
    clearNodesNear(state, 1300, 900, 170);
    player.hasAxe = true;
    player.hasSpear = true;
    player.hasLance = true;
    player.gathered = 26;
    player.crafted = 9;
    player.built = 5;
    player.kills = 11;
    player.torchLit = true;
    player.torchFuel = 74;
    player.health = 72;
    player.hunger = 58;
    player.thirst = 44;
    player.warmth = 61;
    player.swingT = 0.2;
    player.swingAngle = -0.5;
    stockPlayer(player, { wood: 12, stone: 6, fiber: 4, berry: 5, mushroom: 3, flint: 2, meat: 2, meal: 1, herb: 2, rope: 1 });
    world.fires.push({ x: player.x - 40, y: player.y + 90, fuel: 140, flicker: 0 });
    clearNodesNear(state, player.x - 40, player.y + 90, 90);
    world.shelters.push({ x: player.x + 220, y: player.y + 110 });
    clearNodesNear(state, player.x + 220, player.y + 110, 90);
    world.palisades.push({ x: player.x - 190, y: player.y - 60, hp: 4 });
    world.palisades.push({ x: player.x - 190, y: player.y + 30, hp: 6 });
    world.spikes.push({ x: player.x + 150, y: player.y - 140, armed: true });
    world.collectors.push({ x: player.x + 260, y: player.y - 40, water: 5 });
    clearNodesNear(state, player.x + 260, player.y - 40, 80);
    world.snares.push({ x: player.x - 240, y: player.y + 80, armed: true });
    const stag = createCreature('stag', player.x + 330, player.y - 130);
    stag.face = -1;
    stag.state = 'charge';
    stag.chargeT = 1.4;
    stag.chargeX = player.x;
    stag.chargeY = player.y;
    const wolf1 = createCreature('wolf', player.x + 300, player.y + 160);
    const wolf2 = createCreature('wolf', player.x - 320, player.y - 120);
    const wisp1 = createCreature('wisp', player.x + 380, player.y + 60);
    state.creatures.push(stag, wolf1, wolf2, wisp1);
    state.bolts.push({ x: player.x + 200, y: player.y - 60, tx: player.x, ty: player.y, t: 0.4, from: 'wisp' });
    world.message = 'STORM — lightning, cold wind, and the Hollow Stag charges!';
    world.messageT = 99;
    state.mode = 'play';
    return;
  }
  if (name === 'base') {
    world.phase = 'dusk';
    world.phaseT = 6;
    world.day = 2;
    world.weather = 'fog';
    world.nextWeather = 'storm';
    placePlayer(state, 1300, 900);
    clearNodesNear(state, 1300, 900, 170);
    player.hasAxe = true;
    player.hasSpear = true;
    player.gathered = 18;
    player.crafted = 7;
    player.built = 4;
    player.kills = 5;
    player.torchLit = true;
    player.torchFuel = 60;
    player.health = 88;
    player.hunger = 71;
    player.thirst = 66;
    player.warmth = 74;
    stockPlayer(player, { wood: 14, stone: 8, fiber: 9, berry: 7, mushroom: 4, flint: 2, meat: 2, meal: 2, herb: 3, rope: 2 });
    world.fires.push({ x: player.x - 60, y: player.y + 100, fuel: 180, flicker: 0 });
    clearNodesNear(state, player.x - 60, player.y + 100, 90);
    world.shelters.push({ x: player.x + 200, y: player.y + 120 });
    clearNodesNear(state, player.x + 200, player.y + 120, 90);
    world.palisades.push({ x: player.x - 200, y: player.y - 80, hp: 6 });
    world.palisades.push({ x: player.x - 200, y: player.y + 20, hp: 6 });
    world.collectors.push({ x: player.x + 250, y: player.y - 60, water: 3 });
    clearNodesNear(state, player.x + 250, player.y - 60, 80);
    world.snares.push({ x: player.x - 250, y: player.y - 60, armed: true });
    const wolf = createCreature('wolf', player.x + 340, player.y - 140);
    wolf.face = -1;
    const wisp = createCreature('wisp', player.x - 300, player.y + 180);
    const bat = createCreature('bat', player.x + 120, player.y - 260);
    state.creatures.push(wolf, wisp, bat);
    state.showCraft = true;
    world.message = 'Dusk, fog rolling in — build what the night will demand.';
    world.messageT = 99;
    state.mode = 'play';
    return;
  }
  // Unknown shot name: fall back to the title scene.
  applyShot(state, 'title');
}
