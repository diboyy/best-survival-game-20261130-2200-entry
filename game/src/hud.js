// hud.js — the parchment-and-wood HUD, drawn in the same art as the world:
// four vital bars, the day dial with the weather and its forecast, a live
// minimap, the inventory row, the objective chain, the craft menu, and the
// title / pause / sleep / dead / win screens.
import { CONFIG } from './config.js';
import { RECIPES, TIERS, canCraft } from './craft.js';
import { phaseProgress } from './world.js';
import { nearFire } from './player.js';

const PANEL = 'rgba(24,18,10,0.82)';
const PANEL_EDGE = '#8a6a3a';
const INK = '#ffe9c9';
const DIM = '#c9b183';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function bar(ctx, x, y, w, h, frac, color, label, value) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${label} ${Math.round(value)}`, x + 5, y + h - 4);
}

const WEATHER_LABEL = {
  clear: '☀ Clear', rain: '☂ Rain', fog: '≈ Fog', storm: '⚡ Storm',
};

const WEATHER_NOTE = {
  clear: 'Warm sun. Fires burn slow.',
  rain: 'Fires burn ×2. Collectors fill.',
  fog: 'Short sight. Wisps drift in.',
  storm: 'Lightning! Warmth drains fast.',
};

function weatherIcon(w) {
  return w === 'clear' ? '☀' : w === 'rain' ? '☂' : w === 'fog' ? '≈' : '⚡';
}

function drawVitals(ctx, state) {
  const p = state.player;
  panel(ctx, 12, 12, 300, 118);
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('THORNWOOD HOLLOW', 22, 30);
  bar(ctx, 22, 38, 280, 15, p.health / 100, '#c94f5e', '♥ HP', p.health);
  bar(ctx, 22, 56, 280, 15, p.hunger / 100, '#e08a3a', '🍖 Food', p.hunger);
  bar(ctx, 22, 74, 280, 15, p.thirst / 100, '#3d8fb0', '💧 Water', p.thirst);
  const warmColor = p.warmth < 25 ? '#5a8aff' : '#e0c23a';
  bar(ctx, 22, 92, 280, 15, p.warmth / 100, warmColor, '🔥 Warmth', p.warmth);
  if (p.sickT > 0) {
    ctx.fillStyle = '#c98aff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`🤢 SICK ${Math.ceil(p.sickT)}s — brew a Herbal Tonic`, 22, 124);
  }
}

function drawDayDial(ctx, state) {
  const world = state.world;
  const cx = CONFIG.viewWidth / 2;
  panel(ctx, cx - 190, 12, 380, 62);
  // Day dial: a sun/moon arc with a countdown, tucked below the title line.
  const prog = phaseProgress(world);
  ctx.strokeStyle = DIM;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, 60, 14, Math.PI, 0);
  ctx.stroke();
  const ang = Math.PI + prog * Math.PI;
  const dx = cx + Math.cos(ang) * 14;
  const dy = 60 + Math.sin(ang) * 14;
  ctx.fillStyle = world.phase === 'night' ? '#d8d8ff' : '#ffd94a';
  ctx.beginPath();
  ctx.arc(dx, dy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  const phaseName = world.phase === 'day' ? 'DAY' : world.phase === 'dusk' ? 'DUSK'
    : world.phase === 'night' ? 'NIGHT' : 'DAWN';
  ctx.fillText(`Day ${world.day} — ${phaseName}`, cx, 32);
  const left = Math.max(0, Math.ceil(world.phaseLen - world.phaseT));
  ctx.fillStyle = DIM;
  ctx.font = '12px monospace';
  ctx.fillText(`${left}s left · survive ${CONFIG.daysToWin} nights`, cx, 68);
  // Weather now + forecast.
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`${weatherIcon(world.weather)} ${WEATHER_LABEL[world.weather]}`, cx - 178, 32);
  ctx.fillStyle = DIM;
  ctx.font = '11px monospace';
  ctx.fillText(WEATHER_NOTE[world.weather], cx - 178, 50);
  ctx.textAlign = 'right';
  ctx.fillText(`next: ${weatherIcon(world.nextWeather)}`, cx + 178, 32);
  ctx.fillText(world.phase === 'night' ? 'wolves hunt' : 'gather now', cx + 178, 50);
  ctx.textAlign = 'left';
}

function drawMinimap(ctx, state) {
  const w = 190;
  const h = 136;
  const x = CONFIG.viewWidth - w - 12;
  const y = 12;
  panel(ctx, x, y, w, h);
  const sx = w / CONFIG.worldWidth;
  const sy = h / CONFIG.worldHeight;
  ctx.fillStyle = '#2e4a26';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  const pond = state.world.pond;
  ctx.fillStyle = '#2b6d8a';
  ctx.beginPath();
  ctx.ellipse(x + pond.x * sx, y + pond.y * sy, pond.r * sx, pond.r * sy * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  for (const f of state.world.fires) ctx.fillRect(x + f.x * sx - 2, y + f.y * sy - 2, 4, 4);
  ctx.fillStyle = '#8a6a3a';
  for (const s of state.world.shelters) ctx.fillRect(x + s.x * sx - 2, y + s.y * sy - 2, 4, 4);
  ctx.fillStyle = '#7a5a30';
  for (const p of state.world.palisades) ctx.fillRect(x + p.x * sx - 1, y + p.y * sy - 1, 3, 3);
  const colors = { wolf: '#8be0ff', wisp: '#c98aff', boar: '#ffb347', bat: '#b48ae0', croaker: '#8affc9', hare: '#ffd94a', stag: '#ff5a4a' };
  for (const c of state.creatures) {
    ctx.fillStyle = colors[c.kind] || '#fff';
    ctx.beginPath();
    ctx.arc(x + c.x * sx, y + c.y * sy, c.kind === 'stag' ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + state.player.x * sx, y + state.player.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x + state.player.x * sx, y + state.player.y * sy, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = DIM;
  ctx.font = '11px monospace';
  ctx.fillText('MAP — pond, fires, threats', x + 6, y + h - 6);
}

const INV_ORDER = ['wood', 'stone', 'fiber', 'flint', 'berry', 'mushroom', 'herb', 'meat', 'meal', 'stew', 'bandage', 'tonic', 'rope', 'waterskin', 'heartwood'];
const INV_ICON = {
  wood: '🪵', stone: '🪨', fiber: '🌾', flint: '🔶', berry: '🫐', mushroom: '🍄',
  herb: '🌿', meat: '🥩', meal: '🍲', stew: '🍲', bandage: '🩹', tonic: '🧪',
  rope: '🪢', waterskin: '💧', heartwood: '🫀',
};

function drawInventory(ctx, state) {
  const p = state.player;
  const slot = 52;
  const shown = INV_ORDER.filter((k) => (p.inv[k] || 0) > 0 || k === 'wood' || k === 'stone');
  const w = Math.max(8, shown.length) * (slot + 4) + 12;
  const x = (CONFIG.viewWidth - w) / 2;
  const y = CONFIG.viewHeight - 68;
  panel(ctx, x, y, w, 58);
  shown.slice(0, 14).forEach((k, i) => {
    const sx = x + 8 + i * (slot + 4);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(sx, y + 6, slot, 46);
    ctx.strokeStyle = PANEL_EDGE;
    ctx.strokeRect(sx + 0.5, y + 6.5, slot - 1, 45);
    ctx.font = '15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(INV_ICON[k] || '•', sx + slot / 2, y + 23);
    ctx.fillStyle = INK;
    ctx.font = '9px monospace';
    ctx.fillText(k, sx + slot / 2, y + 36);
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`×${p.inv[k] || 0}`, sx + slot / 2, y + 49);
  });
  ctx.fillStyle = DIM;
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`kills ${p.kills} · gathered ${p.gathered} · crafted ${p.crafted} · built ${p.built}`, 12, CONFIG.viewHeight - 76);
  ctx.textAlign = 'right';
  ctx.fillText('E gather · Space swing · Tab craft · F berry · C meal · X drink · G feed fire · Z sleep', CONFIG.viewWidth - 12, CONFIG.viewHeight - 76);
  ctx.textAlign = 'left';
}

function drawObjective(ctx, state) {
  const text = state.lastObjective || '';
  ctx.font = 'bold 13px monospace';
  const w = ctx.measureText(text).width + 24;
  panel(ctx, 12, 140, w, 30);
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'left';
  ctx.fillText(`➤ ${text}`, 22, 160);
  if (state.world.messageT > 0 && state.world.message) {
    ctx.font = '13px monospace';
    const mw = ctx.measureText(state.world.message).width + 24;
    panel(ctx, 12, 176, mw, 30);
    ctx.fillStyle = INK;
    ctx.fillText(state.world.message, 22, 196);
  }
}

function drawCraftMenu(ctx, state) {
  const p = state.player;
  const fire = nearFire(state, 170);
  const w = 560;
  const h = 600;
  const x = (CONFIG.viewWidth - w) / 2;
  const y = (CONFIG.viewHeight - h) / 2;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CRAFT — spend one resource to save another', x + 18, y + 28);
  ctx.fillStyle = DIM;
  ctx.font = '12px monospace';
  ctx.fillText('Wood feeds the fire, builds the wall, or becomes the spear — never all three.', x + 18, y + 48);
  ctx.fillText(fire ? '🔥 Campfire near — cooking works.' : 'No campfire near — cooking recipes are locked.', x + 18, y + 66);
  let cy = y + 88;
  for (const tier of TIERS) {
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(tier.name, x + 18, cy);
    cy += 18;
    for (const recipe of RECIPES.filter((r) => r.tier === tier.id)) {
      const ok = canCraft(p, recipe, !!fire);
      const cost = Object.entries(recipe.cost)
        .filter(([k]) => k !== 'spear')
        .map(([k, n]) => `${n} ${k}`).join(', ') || '—';
      ctx.fillStyle = ok ? INK : '#7a6a4a';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(`[${recipe.key}] ${recipe.name}`, x + 18, cy);
      ctx.font = '12px monospace';
      ctx.fillText(cost, x + 240, cy);
      ctx.fillStyle = DIM;
      ctx.font = '11px monospace';
      ctx.fillText(recipe.desc, x + 18, cy + 12);
      cy += 27;
    }
    cy += 6;
  }
  ctx.fillStyle = DIM;
  ctx.font = '12px monospace';
  ctx.fillText('[8] use bandage / tonic · Tab or Esc to close', x + 18, y + h - 16);
  ctx.textAlign = 'left';
}

function drawScreen(ctx, state, title, lines, hint) {
  ctx.fillStyle = 'rgba(10,8,4,0.72)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  panel(ctx, CONFIG.viewWidth / 2 - 330, 150, 660, 340);
  ctx.fillStyle = INK;
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, CONFIG.viewWidth / 2, 210);
  ctx.font = '15px monospace';
  let ly = 252;
  for (const line of lines) {
    ctx.fillStyle = DIM;
    ctx.fillText(line, CONFIG.viewWidth / 2, ly);
    ly += 26;
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(hint, CONFIG.viewWidth / 2, 452);
  ctx.textAlign = 'left';
}

export function drawHUD(state) {
  const ctx = state.ctx;
  drawVitals(ctx, state);
  drawDayDial(ctx, state);
  drawMinimap(ctx, state);
  drawInventory(ctx, state);
  if (!state.showCraft) drawObjective(ctx, state);
  if (state.showCraft && state.mode === 'play') drawCraftMenu(ctx, state);
  if (state.mode === 'title') {
    drawScreen(ctx, state, 'THORNWOOD HOLLOW', [
      'A lone forager. Four nights. One Hollow that wants you gone.',
      'Gather by day. Build by dusk. Hold the light through the night.',
      'Four pressures: hunger, thirst, warmth, health — all of them fall.',
      'Rain drowns fires and fills collectors. Fog hides the hunt.',
      'Storms throw lightning. The Hollow Stag comes on night 3.',
      'WASD move · Shift sprint · E gather · Space swing · Tab craft',
      'F eat berry · C eat meal · X drink · G feed fire · Z sleep by shelter',
    ], 'Press Enter to enter the Hollow');
  } else if (state.mode === 'pause') {
    drawScreen(ctx, state, 'PAUSED', [
      'The Hollow waits. It is patient. It has four nights.',
      `Day ${state.world.day} · ${state.player.kills} kills · ${state.player.crafted} crafted · ${state.player.built} built`,
    ], 'Press P to keep surviving');
  } else if (state.mode === 'sleep') {
    drawScreen(ctx, state, 'SLEEPING…', [
      'Beneath the lean-to, the night passes in dreams of rain.',
      '−28 hunger · −22 thirst · +28 health',
    ], '…');
  } else if (state.mode === 'dead') {
    drawScreen(ctx, state, 'THE HOLLOW KEEPS YOU', [
      `You fell on day ${state.world.day}, ${state.world.phase}.`,
      `${state.player.kills} kills · ${state.player.gathered} gathered · ${state.player.crafted} crafted`,
      'The wolves will remember the taste. The Hollow forgets nothing.',
    ], 'Press Enter to try again');
  } else if (state.mode === 'win') {
    drawScreen(ctx, state, 'DAWN OF DAY 5 — YOU HELD THE HOLLOW', [
      'Four nights. Storm, fog, wolves, wisps — and the Stag.',
      `${state.player.kills} kills · ${state.player.gathered} gathered · ${state.player.crafted} crafted · ${state.player.built} built`,
      'The Hollow lets you walk out. It does not let many.',
    ], 'Press Enter to play again');
  }
}
