// main.js — boot and the 60fps loop for Thornwood Hollow. The state object
// is the one thing every module shares: world, player, creatures, camera,
// input, audio, particles and floating text.
import { CONFIG } from './config.js';
import { createWorld, updateWorld } from './world.js';
import { createPlayer, updatePlayer } from './player.js';
import { updateSpawns, updateCreatures, updateBolts, applySwing } from './creatures.js';
import { render, updateCamera } from './render.js';
import { drawHUD } from './hud.js';
import { createAudio, sfx } from './audio.js';
import { createInput, bindInput, wasPressed, endFrame } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.viewWidth;
canvas.height = CONFIG.viewHeight;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '20261130');
const shotName = params.get('shot');

function newState() {
  const world = createWorld(seed);
  const player = createPlayer(CONFIG.worldWidth / 2, CONFIG.worldHeight / 2);
  return {
    ctx,
    time: 0,
    world,
    player,
    creatures: [],
    bolts: [],
    particles: [],
    floats: [],
    camera: { x: player.x - CONFIG.viewWidth / 2, y: player.y - CONFIG.viewHeight / 2 },
    input: createInput(),
    audio: createAudio(),
    mode: 'title', // title | play | pause | sleep | dead | win
    showCraft: false,
    lastObjective: null,
    sleepT: 0,
    shot: null,
    audioThunder: false,
  };
}

let state = newState();
bindInput(state.input, canvas);

if (shotName) {
  applyShot(state, shotName);
  state.time = 12.5;
}

let last = performance.now();
let shotReadySent = false;

function updatePlaying(dt) {
  updateWorld(state.world, dt, state);
  if (state.audioThunder) {
    state.audioThunder = false;
    sfx.thunder(state.audio);
  }
  updatePlayer(state, dt);
  if (state.mode !== 'play') return;
  // The swing lands once, the moment it starts.
  const p = state.player;
  if (p.swingT > 0 && !p.swung) {
    p.swung = true;
    applySwing(state);
  }
  if (p.swingT <= 0) p.swung = false;
  updateSpawns(state, dt);
  updateCreatures(state, dt);
  updateBolts(state, dt);
  // Win: dawn of day 5 means four nights survived.
  if (state.world.day > CONFIG.daysToWin) {
    state.mode = 'win';
    sfx.win(state.audio);
  }
}

function updateFx(dt) {
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.t -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.t > 0);
  for (const f of state.floats) {
    f.y -= 26 * dt;
    f.t -= dt;
  }
  state.floats = state.floats.filter((f) => f.t > 0);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const input = state.input;

  if (!shotName) state.time += dt;

  if (wasPressed(input, 'KeyM')) {
    state.audio.muted = !state.audio.muted;
  }

  if (state.mode === 'title') {
    if (wasPressed(input, 'Enter') || input.mouse.clicked) {
      state.mode = 'play';
      sfx.ensure(state.audio);
      sfx.click(state.audio);
    }
  } else if (state.mode === 'play') {
    if (wasPressed(input, 'KeyP') || wasPressed(input, 'Escape')) {
      state.mode = 'pause';
    } else {
      updatePlaying(dt);
    }
  } else if (state.mode === 'pause') {
    if (wasPressed(input, 'KeyP') || wasPressed(input, 'Escape') || wasPressed(input, 'Enter')) {
      state.mode = 'play';
    }
  } else if (state.mode === 'sleep') {
    // Sleeping fast-forwards the night: the world clock runs 25× while the
    // player rests. Dawn (or the fire going out) ends it.
    state.sleepT += dt;
    updateWorld(state.world, dt * 25, state);
    if (state.world.phase === 'day' || state.sleepT > 6) {
      state.mode = 'play';
      state.sleepT = 0;
    }
  } else if (state.mode === 'dead' || state.mode === 'win') {
    if (wasPressed(input, 'Enter')) {
      state = newState();
      bindInput(state.input, canvas);
      state.mode = 'play';
    }
  }

  updateFx(dt);
  updateCamera(state);
  render(state);
  drawHUD(state);
  const status = document.getElementById('status');
  if (status) {
    status.textContent = `Thornwood Hollow — day ${state.world.day} ${state.world.phase} · ${state.world.weather} · HP ${Math.round(state.player.health)} · ${state.mode}`;
  }
  if (shotName && !shotReadySent) {
    shotReadySent = true;
    window.__shotReady = true;
  }
  endFrame(input);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
