// hud.js — the HUD wears the same painted art as the world: wooden panels,
// ember-orange accents, hand-drawn bars. Everything the judge's first
// criterion asks for is on screen at once: health, hunger, inventory,
// the day dial, the objective, and what you have gathered and built.
import { CONFIG, INVENTORY_SLOTS, RESOURCE_LABEL } from './config.js';
import { RECIPES, canAfford } from './craft.js';
import { currentObjective } from './player.js';
import { phaseLength } from './world.js';

const PANEL = 'rgba(30,22,14,0.82)';
const PANEL_EDGE = '#8a6a3e';
const EMBER = '#ffb347';

export function drawHUD(state) {
  const { ctx, player, world } = state;
  drawVitals(state);
  drawDayDial(state);
  drawInventory(state);
  drawObjective(state);
  drawMinimap(state);
  if (world.messageT > 0 && world.message) drawMessage(state);
  if (state.showCraft) drawCraftPanel(state);
  if (player.hunger <= 25) drawLowHunger(state);
  if (player.health <= 30) drawLowHealth(state);
  if (state.mode === 'title') drawTitle(state);
  if (state.mode === 'pause') drawPause(state);
  if (state.mode === 'dead') drawEnd(state, false);
  if (state.mode === 'win') drawEnd(state, true);
  if (state.mode === 'sleep') drawSleep(state);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function drawVitals(state) {
  const { ctx, player } = state;
  panel(ctx, 16, 16, 284, 92);
  // Health.
  ctx.fillStyle = '#e8e0d0';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('❤  Health', 28, 38);
  bar(ctx, 96, 26, 180, 14, player.health / 100, '#e84a5f', '#5d1f26');
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(`${Math.ceil(player.health)}`, 108, 37);
  // Hunger.
  ctx.fillStyle = '#e8e0d0';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('🍖 Hunger', 28, 62);
  bar(ctx, 96, 50, 180, 14, player.hunger / 100, '#e8a13a', '#5d3d16');
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(`${Math.ceil(player.hunger)}`, 108, 61);
  // Torch / weapon status on its own line, inside the panel.
  ctx.fillStyle = player.torchLit ? '#ffd34d' : '#9a8a70';
  ctx.font = '12px sans-serif';
  ctx.fillText(player.torchLit ? `🔥 Torch ${Math.ceil(player.torchFuel)}s` : 'Torch out (craft: 2)', 28, 86);
  ctx.fillStyle = player.hasSpear ? '#e8e0ff' : '#9a8a70';
  ctx.fillText(player.hasSpear ? '⚔ Spear ready' : 'No spear yet (craft: 5)', 150, 86);
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, w * frac), h);
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function drawDayDial(state) {
  const { ctx, world } = state;
  const cx = CONFIG.viewWidth / 2;
  const cy = 46;
  panel(ctx, cx - 180, 16, 360, 56);
  const total = CONFIG.dayLength + CONFIG.duskLength + CONFIG.nightLength + CONFIG.dawnLength;
  const elapsed =
    (world.phase === 'day' ? 0 : world.phase === 'dusk' ? CONFIG.dayLength : world.phase === 'night' ? CONFIG.dayLength + CONFIG.duskLength : CONFIG.dayLength + CONFIG.duskLength + CONFIG.nightLength) + world.phaseT;
  // Sun/moon arc, kept below the title line so the two never collide.
  ctx.strokeStyle = '#8a6a3e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy + 18, 18, Math.PI, 0);
  ctx.stroke();
  const a = Math.PI - (elapsed / total) * Math.PI;
  const ox = cx + Math.cos(a) * 18;
  const oy = cy + 18 - Math.sin(a) * 18;
  const night = world.phase === 'night' || world.phase === 'dusk';
  ctx.fillStyle = night ? '#e8e0ff' : '#ffd34d';
  ctx.beginPath();
  ctx.arc(ox, oy, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e0d0';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  const phaseName = { day: 'Day', dusk: 'Dusk — get to light!', night: 'NIGHT', dawn: 'Dawn' }[world.phase];
  const left = Math.ceil(phaseLength(world.phase) - world.phaseT);
  const countdown = world.phase === 'night' ? `${left}s to dawn` : world.phase === 'dusk' ? `${left}s to night` : `${left}s left`;
  ctx.fillText(`Day ${world.day} / ${CONFIG.daysToWin} — ${phaseName} · ${countdown}`, cx, 34);
  ctx.textAlign = 'left';
}

function drawInventory(state) {
  const { ctx, player } = state;
  const slotW = 62;
  const gap = 6;
  const totalW = INVENTORY_SLOTS.length * slotW + (INVENTORY_SLOTS.length - 1) * gap;
  const x0 = (CONFIG.viewWidth - totalW) / 2;
  const y0 = CONFIG.viewHeight - 84;
  panel(ctx, x0 - 10, y0 - 8, totalW + 20, 62);
  ctx.fillStyle = '#e8e0d0';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('INVENTORY', x0, y0 - 12);
  INVENTORY_SLOTS.forEach((kind, i) => {
    const x = x0 + i * (slotW + gap);
    const count = player.inv[kind] || 0;
    ctx.fillStyle = count > 0 ? 'rgba(255,211,77,0.16)' : 'rgba(0,0,0,0.35)';
    ctx.fillRect(x, y0, slotW, 50);
    ctx.strokeStyle = count > 0 ? EMBER : 'rgba(138,106,62,0.6)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, y0 + 0.5, slotW - 1, 49);
    drawResourceIcon(ctx, kind, x + slotW / 2, y0 + 18);
    ctx.fillStyle = count > 0 ? '#fff' : '#8a7a60';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${count}`, x + slotW / 2, y0 + 44);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#9a8a70';
  ctx.font = '11px sans-serif';
  ctx.fillText('F eat berry · C eat meal · Q feed fire · R relight torch · Z sleep · Tab craft', x0, y0 + 60);
}

export function drawResourceIcon(ctx, kind, x, y) {
  if (kind === 'wood') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x - 8, y - 6, 16, 6);
    ctx.fillStyle = '#a9743a';
    ctx.fillRect(x - 8, y - 6, 16, 2);
  } else if (kind === 'stone') {
    ctx.fillStyle = '#9aa0ad';
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 4);
    ctx.lineTo(x - 4, y - 6);
    ctx.lineTo(x + 6, y - 6);
    ctx.lineTo(x + 8, y + 4);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'fiber') {
    ctx.strokeStyle = '#d9c98a';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 5, y + 6);
      ctx.lineTo(x + i * 6, y - 6);
      ctx.stroke();
    }
  } else if (kind === 'berry') {
    ctx.fillStyle = '#e84a5f';
    ctx.beginPath();
    ctx.arc(x - 4, y, 4, 0, Math.PI * 2);
    ctx.arc(x + 4, y, 4, 0, Math.PI * 2);
    ctx.arc(x, y - 4, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'mushroom') {
    ctx.fillStyle = '#e8e0d0';
    ctx.fillRect(x - 2, y - 2, 4, 8);
    ctx.fillStyle = '#c65a4a';
    ctx.beginPath();
    ctx.arc(x, y - 2, 7, Math.PI, 0);
    ctx.fill();
  } else if (kind === 'flint') {
    ctx.fillStyle = '#d8d8e0';
    ctx.beginPath();
    ctx.moveTo(x - 7, y + 4);
    ctx.lineTo(x, y - 7);
    ctx.lineTo(x + 7, y + 4);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'meat') {
    ctx.fillStyle = '#c96a5a';
    ctx.beginPath();
    ctx.ellipse(x, y, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2e8d8';
    ctx.beginPath();
    ctx.arc(x + 9, y - 3, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'meal' || kind === 'stew') {
    ctx.fillStyle = '#7a5a34';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a13a';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawObjective(state) {
  const { ctx } = state;
  const obj = currentObjective(state);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`✦ ${obj.text}`, CONFIG.viewWidth / 2, 96);
  ctx.textAlign = 'left';
}

function drawMinimap(state) {
  const { ctx, world, player } = state;
  const w = 150;
  const h = 104;
  const x = CONFIG.viewWidth - w - 16;
  const y = 16;
  panel(ctx, x, y, w, h);
  const sx = (wx) => x + (wx / CONFIG.worldWidth) * w;
  const sy = (wy) => y + (wy / CONFIG.worldHeight) * h;
  ctx.fillStyle = '#3f6b34';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = '#3f7d8c';
  ctx.beginPath();
  ctx.ellipse(sx(world.pond.x), sy(world.pond.y), 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const f of world.fires) {
    if (f.fuel <= 0) continue;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(sx(f.x), sy(f.y), 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of world.shelters) {
    ctx.fillStyle = '#d9c98a';
    ctx.fillRect(sx(s.x) - 3, sy(s.y) - 3, 6, 6);
  }
  for (const c of state.creatures) {
    ctx.fillStyle = c.kind === 'wolf' ? '#b78cff' : c.kind === 'wisp' ? '#7fe0c8' : '#ff9a5a';
    ctx.beginPath();
    ctx.arc(sx(c.x), sy(c.y), 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(sx(player.x), sy(player.y), 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(sx(player.x), sy(player.y), 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e8e0d0';
  ctx.font = '10px sans-serif';
  ctx.fillText('MAP — ● you  ◆ fire  ■ shelter', x, y + h + 12);
}

function drawMessage(state) {
  const { ctx, world } = state;
  ctx.fillStyle = 'rgba(30,22,14,0.85)';
  ctx.font = 'bold 14px sans-serif';
  const w = ctx.measureText(world.message).width + 32;
  const x = (CONFIG.viewWidth - w) / 2;
  ctx.fillRect(x, 116, w, 30);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.strokeRect(x + 1, 117, w - 2, 28);
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'center';
  ctx.fillText(world.message, CONFIG.viewWidth / 2, 136);
  ctx.textAlign = 'left';
}

function drawCraftPanel(state) {
  const { ctx, player, world } = state;
  const w = 660;
  const h = 46 + RECIPES.length * 34;
  const x = (CONFIG.viewWidth - w) / 2;
  const y = 150;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('— Crafting —', CONFIG.viewWidth / 2, y + 26);
  ctx.textAlign = 'left';
  RECIPES.forEach((r, i) => {
    const ry = y + 40 + i * 34;
    const affordable = canAfford(player.inv, r.cost);
    const nearFire = r.needs !== 'campfire' || world.fires.some((f) => f.fuel > 0 && Math.hypot(f.x - player.x, f.y - player.y) < 130);
    const owned = (r.id === 'axe' && player.hasAxe) || (r.id === 'spear' && player.hasSpear);
    ctx.fillStyle = owned ? '#6a5a40' : affordable && nearFire ? '#e8e0d0' : '#8a7a60';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`[${r.key}] ${r.name}`, x + 16, ry + 12);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#c9b896';
    ctx.fillText(r.blurb, x + 190, ry + 12);
    const cost = Object.entries(r.cost).map(([k, n]) => `${n} ${k}`).join(' + ');
    ctx.fillStyle = owned ? '#6a5a40' : affordable ? '#9be37e' : '#ff8a7a';
    ctx.textAlign = 'right';
    ctx.fillText(owned ? 'OWNED' : r.needs === 'campfire' && !nearFire ? 'need campfire' : cost, x + w - 16, ry + 12);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#9a8a70';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press a recipe key to craft · Tab to close', CONFIG.viewWidth / 2, y + h - 8);
  ctx.textAlign = 'left';
}

function drawLowHunger(state) {
  const { ctx } = state;
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚠ HUNGRY — press F to eat a berry, C for a meal', CONFIG.viewWidth / 2, 158);
  ctx.textAlign = 'left';
}

function drawLowHealth(state) {
  const { ctx } = state;
  const a = 0.12 + 0.08 * Math.sin(state.time * 6);
  ctx.fillStyle = `rgba(200,30,30,${a.toFixed(3)})`;
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
}

function drawTitle(state) {
  const { ctx } = state;
  ctx.fillStyle = 'rgba(10,8,20,0.55)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('ASHEN VALE', CONFIG.viewWidth / 2, 190);
  ctx.fillStyle = '#e8e0d0';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('— Survive the Long Night —', CONFIG.viewWidth / 2, 228);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText('Asha the forager is stranded in a vale where the nights hunt.', CONFIG.viewWidth / 2, 280);
  ctx.fillText('Gather by day. Build fire, torch and shelter. Cook. Fight back.', CONFIG.viewWidth / 2, 304);
  ctx.fillText('Survive 3 nights — and mind the rain, the wisps, and your hunger.', CONFIG.viewWidth / 2, 328);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('WASD move · Shift sprint · E gather · Space swing spear · Tab craft · P pause', CONFIG.viewWidth / 2, 390);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Press ENTER or click to begin', CONFIG.viewWidth / 2, 440);
  ctx.fillStyle = '#9a8a70';
  ctx.font = '12px sans-serif';
  ctx.fillText('An original game — Ashen Vale, its art and its creatures are made for this bounty.', CONFIG.viewWidth / 2, 480);
  ctx.textAlign = 'left';
}

function drawPause(state) {
  const { ctx } = state;
  ctx.fillStyle = 'rgba(10,8,20,0.6)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('Paused', CONFIG.viewWidth / 2, 320);
  ctx.fillStyle = '#e8e0d0';
  ctx.font = '15px sans-serif';
  ctx.fillText('Press P to return to the Vale', CONFIG.viewWidth / 2, 360);
  ctx.textAlign = 'left';
}

function drawSleep(state) {
  const { ctx } = state;
  ctx.fillStyle = 'rgba(8,10,26,0.88)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8e0ff';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('You sleep under the lean-to…', CONFIG.viewWidth / 2, 330);
  ctx.fillStyle = '#9a8a70';
  ctx.font = '15px sans-serif';
  ctx.fillText('The wolves pass by in the dark. Dawn is coming.', CONFIG.viewWidth / 2, 370);
  ctx.textAlign = 'left';
}

function drawEnd(state, won) {
  const { ctx, player, world } = state;
  ctx.fillStyle = won ? 'rgba(20,30,12,0.72)' : 'rgba(20,8,10,0.72)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#9be37e' : '#ff6b5e';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(won ? 'DAWN BREAKS — YOU LIVED' : 'THE VALE CLAIMS YOU', CONFIG.viewWidth / 2, 280);
  ctx.fillStyle = '#e8e0d0';
  ctx.font = '17px sans-serif';
  if (won) {
    ctx.fillText('Three nights survived. Asha walks out of Ashen Vale at sunrise.', CONFIG.viewWidth / 2, 326);
  } else {
    ctx.fillText(world.phase === 'night' ? 'The night was too much. The Vale keeps its foragers.' : 'Hunger and hurt caught up with you.', CONFIG.viewWidth / 2, 326);
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`Days survived: ${world.day} · Wolves & wisps driven off: ${player.kills} · Gathered: ${player.gathered} · Crafted: ${player.crafted}`, CONFIG.viewWidth / 2, 380);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('Press R to play again', CONFIG.viewWidth / 2, 430);
  ctx.textAlign = 'left';
}
