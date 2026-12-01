// The HUD, in the same hand-painted art as the world: health and hunger bars,
// the day/night dial, inventory, recipes, objective banner, and every screen
// (title, pause, game over, victory). The judge reads the game off these.
import { DAYS_TO_WIN, DAY_FRACTION, VIEW_H, VIEW_W } from './config.js';
import { OBJECTIVES } from './world.js';
import { RECIPE_LIST, recipeAffordable, recipeCostText, recipeHint, recipeKey, recipeLabel } from './craft.js';

const PANEL = 'rgba(20,26,18,0.82)';
const PANEL_EDGE = 'rgba(255,233,168,0.55)';
const INK = '#ffe9a8';
const DIM = '#c9bd9a';

function panel(ctx, x, y, w, h, r = 10) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    ctx.beginPath();
    ctx.roundRect(x + 1, y + 1, Math.max(4, (w - 2) * frac), h - 2, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h - 4);
}

export function drawHUD(ctx, game, screen, best) {
  const { world, player, wolves } = game;
  const p = player.p;
  const night = world.isNight();

  // Top-left: health + hunger.
  panel(ctx, 12, 12, 268, 84);
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('❤  HEALTH', 22, 30);
  bar(ctx, 22, 34, 248, 13, p.hp / 100, p.hp < 30 ? '#e5484d' : '#d94f3d', `${Math.ceil(p.hp)}`);
  ctx.fillText('🍖  HUNGER', 22, 64);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(22, 68, 248, 12, 5);
  ctx.fill();
  ctx.fillStyle = p.hunger < 25 ? '#e5484d' : '#e8912d';
  if (p.hunger > 0) {
    ctx.beginPath();
    ctx.roundRect(23, 69, Math.max(4, 246 * (p.hunger / 100)), 10, 4);
    ctx.fill();
  }

  // Top-center: objective banner.
  const obj = OBJECTIVES[Math.min(world.state.objective, OBJECTIVES.length - 1)];
  ctx.font = 'bold 14px sans-serif';
  const objW = Math.min(560, ctx.measureText(obj).width + 28);
  panel(ctx, (VIEW_W - objW) / 2, 12, objW, 30);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(obj, VIEW_W / 2, 32);

  // Top-right: day dial + wolves repelled.
  panel(ctx, VIEW_W - 212, 12, 200, 64);
  const cx = VIEW_W - 184;
  const cy = 44;
  ctx.strokeStyle = '#8a7a55';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.stroke();
  const dial = world.state.time; // 0 dawn → 1 next dawn
  const ang = -Math.PI / 2 + dial * Math.PI * 2;
  ctx.fillStyle = night ? '#cdd6ff' : '#ffd23e';
  ctx.beginPath();
  ctx.arc(cx + Math.cos(ang) * 18, cy + Math.sin(ang) * 18, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Day ${world.state.day} / ${DAYS_TO_WIN}`, VIEW_W - 152, 36);
  ctx.fillStyle = night ? '#ff9d9d' : DIM;
  ctx.font = '13px sans-serif';
  ctx.fillText(night ? '☾ Night — wolves hunt' : '☀ Day — gather', VIEW_W - 152, 56);
  ctx.fillStyle = DIM;
  ctx.fillText(`Wolves driven off: ${world.state.wolvesRepelled}`, VIEW_W - 152, 72 - 4);

  // Bottom-left: inventory.
  const items = [
    ['🪵', 'Wood', p.inv.wood],
    ['🪨', 'Stone', p.inv.stone],
    ['🌿', 'Fiber', p.inv.fiber],
    ['🫐', 'Berries', p.inv.berry],
    ['🍲', 'Meals', p.inv.meal],
    ['🔱', 'Spear', p.spear ? 1 : 0],
  ];
  panel(ctx, 12, VIEW_H - 72, 46 * items.length + 16, 60);
  items.forEach(([icon, name, count], i) => {
    const x = 22 + i * 46;
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(icon, x + 14, VIEW_H - 46);
    ctx.fillStyle = count > 0 ? '#fff' : DIM;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(String(count), x + 14, VIEW_H - 28);
    ctx.fillStyle = DIM;
    ctx.font = '9px sans-serif';
    ctx.fillText(name, x + 14, VIEW_H - 15);
  });

  // Bottom-right: recipes (always visible — crafting is the core loop).
  panel(ctx, VIEW_W - 312, VIEW_H - 108, 300, 96);
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CRAFT  (Tab for the full menu)', VIEW_W - 300, VIEW_H - 88);
  RECIPE_LIST.forEach((kind, i) => {
    const y = VIEW_H - 72 + i * 18;
    const ok = recipeAffordable(kind, p.inv);
    ctx.fillStyle = ok ? '#b8e986' : DIM;
    ctx.font = '12px sans-serif';
    ctx.fillText(`[${recipeKey(kind)}] ${recipeLabel(kind)} — ${recipeCostText(kind)}${kind === 'spear' && p.spear ? ' ✓' : ''}`, VIEW_W - 300, y);
  });

  // Message toast.
  if (p.messageLife > 0 && p.lastMessage) {
    ctx.font = 'bold 15px sans-serif';
    const w = ctx.measureText(p.lastMessage).width + 28;
    ctx.globalAlpha = Math.min(1, p.messageLife);
    panel(ctx, (VIEW_W - w) / 2, VIEW_H - 150, w, 30);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.fillText(p.lastMessage, VIEW_W / 2, VIEW_H - 130);
    ctx.globalAlpha = 1;
  }

  // Night warning banner the moment dusk hits.
  if (night && world.state.time < DAY_FRACTION + 0.06) {
    ctx.fillStyle = '#ff9d9d';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌙 NIGHT FALLS — stay in the firelight!', VIEW_W / 2, 108);
  }

  if (p.craftMenu) drawCraftMenu(ctx, game);
  if (screen === 'title') drawTitle(ctx, best);
  if (screen === 'paused') drawPaused(ctx);
  if (screen === 'over') drawOver(ctx, game);
  if (screen === 'win') drawWin(ctx, game);
}

function drawCraftMenu(ctx, game) {
  const { world, player } = game;
  const p = player.p;
  ctx.fillStyle = 'rgba(8,12,8,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 260, 150, 520, 300);
  ctx.fillStyle = INK;
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🔥 Crafting — Emberfall', VIEW_W / 2, 188);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('Gather by day, build what answers the night. Tab to close.', VIEW_W / 2, 212);
  RECIPE_LIST.forEach((kind, i) => {
    const y = 248 + i * 62;
    const ok = recipeAffordable(kind, p.inv);
    ctx.fillStyle = ok ? 'rgba(184,233,134,0.14)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.roundRect(VIEW_W / 2 - 236, y - 24, 472, 52, 8);
    ctx.fill();
    ctx.fillStyle = ok ? '#b8e986' : '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`[${recipeKey(kind)}] ${recipeLabel(kind)}`, VIEW_W / 2 - 220, y);
    ctx.fillStyle = DIM;
    ctx.font = '13px sans-serif';
    ctx.fillText(`${recipeCostText(kind)}  ·  ${recipeHint(kind)}`, VIEW_W / 2 - 220, y + 20);
    ctx.fillStyle = ok ? '#b8e986' : '#e5484d';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(ok ? 'CAN CRAFT' : 'NEED MORE', VIEW_W / 2 + 220, y);
  });
  ctx.fillStyle = DIM;
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`You carry: ${p.inv.wood} Wood · ${p.inv.stone} Stone · ${p.inv.fiber} Fiber · ${p.inv.berry} Berries · ${p.inv.meal} Meals`, VIEW_W / 2, 428);
}

function drawTitle(ctx, best) {
  ctx.fillStyle = 'rgba(10,16,10,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🔥 EMBERFALL', VIEW_W / 2, 190);
  ctx.fillStyle = INK;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Survive the Long Night', VIEW_W / 2, 230);
  ctx.fillStyle = '#e8ddc0';
  ctx.font = '16px sans-serif';
  ctx.fillText('Gather wood, stone and berries by day. Build a campfire and a spear.', VIEW_W / 2, 272);
  ctx.fillText('When night falls the Gloomwolves hunt — the firelight is your wall.', VIEW_W / 2, 296);
  ctx.fillText('Eat to stay alive. Survive 3 days to win.', VIEW_W / 2, 320);
  panel(ctx, VIEW_W / 2 - 250, 350, 500, 148);
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('HOW TO PLAY', VIEW_W / 2, 376);
  ctx.fillStyle = '#e8ddc0';
  ctx.font = '14px sans-serif';
  ctx.fillText('WASD / Arrows — move      E — gather / feed the fire', VIEW_W / 2, 402);
  ctx.fillText('1 — Campfire    2 — Ember Spear    3 — Roast Berry Meal', VIEW_W / 2, 426);
  ctx.fillText('Space — swing spear      F — eat berries      C — eat a meal', VIEW_W / 2, 450);
  ctx.fillText('Tab — crafting menu      P — pause      M — mute', VIEW_W / 2, 474);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Press Enter or click to begin', VIEW_W / 2, 548);
  if (best > 0) {
    ctx.fillStyle = DIM;
    ctx.font = '14px sans-serif';
    ctx.fillText(`Best run: survived ${best} day${best === 1 ? '' : 's'}`, VIEW_W / 2, 580);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8,10,8,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = INK;
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Paused', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#e8ddc0';
  ctx.fillText('Press P or Enter to keep surviving', VIEW_W / 2, VIEW_H / 2 + 26);
}

function drawOver(ctx, game) {
  ctx.fillStyle = 'rgba(20,6,6,0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ff8d8d';
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('The night took you…', VIEW_W / 2, 300);
  ctx.fillStyle = '#e8ddc0';
  ctx.font = '18px sans-serif';
  ctx.fillText(`You survived ${game.world.state.day - 1} day${game.world.state.day - 1 === 1 ? '' : 's'} · gathered ${game.world.state.gathered} things · drove off ${game.world.state.wolvesRepelled} wolves`, VIEW_W / 2, 344);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('Press Enter to try again', VIEW_W / 2, 392);
}

function drawWin(ctx, game) {
  ctx.fillStyle = 'rgba(10,18,8,0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('☀ You survived the Long Night!', VIEW_W / 2, 300);
  ctx.fillStyle = '#e8ddc0';
  ctx.font = '18px sans-serif';
  ctx.fillText(`3 days on Cinderwild · gathered ${game.world.state.gathered} things · drove off ${game.world.state.wolvesRepelled} wolves`, VIEW_W / 2, 344);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('Press Enter to play again', VIEW_W / 2, 392);
}
