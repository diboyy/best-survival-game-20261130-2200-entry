// main.js — boot and the 60fps loop for Ashen Vale. The state object is the
// one thing every module shares: world, player, creatures, camera, input,
// audio, particles and floating text.
import { CONFIG } from './config.js';
import { createWorld, updateWorld } from './world.js';
import { createPlayer, updatePlayer } from './player.js';
import { updateSpawns, updateCreatures, updateBolts } from './creatures.js';
import { render, updateCamera } from './render.js';
import { drawHUD } from './hud.js';
import { createAudio } from './audio.js';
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
    feedAcc: 0,
    shot: null,
  };
}

let state = newState();
bindInput(state.input, canvas);

if (shotName) {
  applyShot(state, shotName);
  state.time = 12.5;
  window.__gameReady = true;
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const input = state.input;

  // Global keys, in every mode.
  if (wasPressed(input, 'm')) {
    state.audio.muted = !state.audio.muted;
  }

  if (state.mode === 'title') {
    if (wasPressed(input, 'enter') || input.mouse.clicked) {
      state.mode = 'play';
      state.audio.ensure();
      state.audio.click();
    }
  } else if (state.mode === 'play') {
    if (wasPressed(input, 'p') || wasPressed(input, 'escape')) {
      state.mode = 'pause';
    } else if (wasPressed(input, 'tab')) {
      state.showCraft = !state.showCraft;
      state.audio.click();
    } else {
      updatePlaying(state, dt);
    }
  } else if (state.mode === 'pause') {
    if (wasPressed(input, 'p') || wasPressed(input, 'escape') || wasPressed(input, 'enter')) {
      state.mode = 'play';
    }
  } else if (state.mode === 'sleep') {
    // Sleeping fast-forwards the night: the clock runs 20x until dawn.
    updateWorld(state.world, dt * 20, state);
    if (state.world.phase === 'dawn' || state.world.phase === 'day') {
      state.player.sleeping = false;
      state.mode = 'play';
      state.world.message = 'Dawn — you slept through the night. The Vale is yours again.';
      state.world.messageT = 4;
    }
  } else if (state.mode === 'dead' || state.mode === 'win') {
    if (wasPressed(input, 'r')) {
      state = newState();
      bindInput(state.input, canvas);
    }
  }

  // Sleeping is entered from updatePlayer; surface it as a mode here.
  if (state.mode === 'play' && state.player.sleeping) state.mode = 'sleep';

  if (!state.shot) state.time += dt;
  updateCamera(state, dt);
  render(state);
  drawHUD(state);
  endFrame(input);
  if (!window.__gameReady) window.__gameReady = true;
  requestAnimationFrame(frame);
}

function updatePlaying(state, dt) {
  const { world, player } = state;
  updateWorld(world, dt, state);
  updatePlayer(state, dt);
  if (state.mode !== 'play') return; // died while updating
  updateSpawns(state, dt);
  updateCreatures(state, dt);
  updateBolts(state, dt);
  updateParticles(state, dt);
  updateFloats(state, dt);
}

function updateParticles(state, dt) {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  // Fire embers drift up from every lit campfire.
  for (const f of state.world.fires) {
    if (f.fuel > 0 && Math.random() < dt * 6) {
      state.particles.push({
        x: f.x + (Math.random() - 0.5) * 16,
        y: f.y - 8,
        vx: (Math.random() - 0.5) * 20,
        vy: -30 - Math.random() * 30,
        life: 0.9, maxLife: 0.9,
        color: Math.random() < 0.5 ? '#ffb347' : '#ff7a2a',
        size: 2 + Math.random() * 2,
      });
    }
  }
}

function updateFloats(state, dt) {
  for (let i = state.floats.length - 1; i >= 0; i--) {
    state.floats[i].t -= dt;
    if (state.floats[i].t <= 0) state.floats.splice(i, 1);
  }
}

requestAnimationFrame(frame);
