// Emberfall boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the renderer paints what is there. The game moves between five
// screens: title, play, paused, game over and victory.
//
// ?seed=N fixes the island. ?shot=title|day|night|craft (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, DAYS_TO_WIN, STEP, VIEW_H, VIEW_W } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import {
  ACTION_CONFIRM, ACTION_CRAFT_FIRE, ACTION_CRAFT_MEAL, ACTION_CRAFT_MENU,
  ACTION_CRAFT_SPEAR, ACTION_EAT_BERRY, ACTION_EAT_MEAL, ACTION_GATHER,
  ACTION_MUTE, ACTION_PAUSE, ACTION_SWING, createInput,
} from './input.js';
import { createPlayer } from './player.js';
import { createWolves } from './creatures.js';
import { createRenderer } from './render.js';
import { drawHUD } from './hud.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const status = document.getElementById('status');

const rng = createRandom(seed);
const world = createWorld(rng);
const player = createPlayer(world);
const wolves = createWolves(world, rng);
const renderer = createRenderer(canvas);
const audio = createAudio();
const game = { world, player, wolves };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best run then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, scene.screen);
    drawHUD(canvas.getContext('2d'), game, scene.screen, readBest());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = 'title';
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let wasNight = false;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    player.reset();
    wolves.reset();
    accumulator = 0;
    screen = 'play';
    wasNight = false;
    audio.unlock();
    announce('Playing. Gather wood and stone before night falls.');
  }

  function endGame(win) {
    screen = win ? 'win' : 'over';
    const days = world.state.day - 1;
    if (days > best) {
      best = days;
      saveBest(best);
    }
    announce(win
      ? `You survived the Long Night! ${days} days, ${world.state.wolvesRepelled} wolves driven off.`
      : `Game over. You survived ${days} days. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      player.say(muted ? 'Sound off' : 'Sound on');
    }
    if (screen === 'title' || screen === 'over' || screen === 'win') {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === 'play') {
        screen = 'paused';
        announce('Paused.');
      } else if (screen === 'paused') {
        screen = 'play';
        announce('Playing.');
      }
      return;
    }
    if (screen !== 'play') return;
    if (actions & ACTION_CRAFT_MENU) player.p.craftMenu = !player.p.craftMenu;
    if (actions & ACTION_GATHER) {
      player.tryGather();
      audio.gather();
    }
    if (actions & ACTION_CRAFT_FIRE && player.craft('campfire')) audio.craft();
    if (actions & ACTION_CRAFT_SPEAR && player.craft('spear')) audio.craft();
    if (actions & ACTION_CRAFT_MEAL && player.craft('meal')) audio.craft();
    if (actions & ACTION_EAT_BERRY && player.eat('berry')) audio.eat();
    if (actions & ACTION_EAT_MEAL && player.eat('meal')) audio.eat();
    if (actions & ACTION_SWING && player.swing()) {
      const hits = player.resolveSwing(wolves);
      if (hits > 0) audio.hit();
    }
  }

  function step() {
    if (screen === 'title') {
      world.step(STEP);
      return;
    }
    const night = world.isNight();
    if (night && !wasNight) {
      audio.dusk();
      announce('Night falls. The Gloomwolves hunt — stay in the firelight!');
    }
    if (!night && wasNight) audio.dawn();
    wasNight = night;
    world.step(STEP);
    player.step(STEP, input.direction());
    if (wolves.step(STEP, player.p, world.isNight())) {
      wolves.damagePlayer(player.p);
      audio.hurt();
      announce(player.p.hp <= 20 ? 'A wolf bit you! Health is low — eat or get to the fire!' : 'A wolf bit you!');
    }
    if (player.p.hp <= 0) endGame(false);
    else if (world.state.day > DAYS_TO_WIN) endGame(true);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === 'title' || screen === 'play') {
      while (accumulator >= STEP && (screen === 'title' || screen === 'play')) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(game, screen);
    drawHUD(canvas.getContext('2d'), game, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting wolves hunt unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') {
      screen = 'paused';
      announce('Paused.');
    }
  });

  announce('Emberfall. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
