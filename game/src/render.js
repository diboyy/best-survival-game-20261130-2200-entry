// render.js — everything the eye sees, drawn in the same wood-and-parchment
// art as the HUD: a mossy clearing, the pond, distinct creatures, firelight
// that genuinely cuts the night, fog that closes in, rain, and lightning.
import { CONFIG } from './config.js';

let lightCanvas = null;
let lightCtx = null;

function ensureLight() {
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = CONFIG.viewWidth;
    lightCanvas.height = CONFIG.viewHeight;
    lightCtx = lightCanvas.getContext('2d');
  }
  return lightCtx;
}

export function updateCamera(state) {
  const p = state.player;
  const cam = state.camera;
  // The camera looks ahead toward the mouse, so danger arrives on screen
  // before it arrives at the player.
  const lookX = (state.input.mouse.x - CONFIG.viewWidth / 2) * 0.16;
  const lookY = (state.input.mouse.y - CONFIG.viewHeight / 2) * 0.16;
  const tx = p.x + lookX - CONFIG.viewWidth / 2;
  const ty = p.y + lookY - CONFIG.viewHeight / 2;
  cam.x += (tx - cam.x) * 0.12;
  cam.y += (ty - cam.y) * 0.12;
  cam.x = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, cam.x));
  cam.y = Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.viewHeight, cam.y));
}

function phaseDarkness(world) {
  if (world.phase === 'day') return world.weather === 'fog' ? 0.12 : 0.05;
  if (world.phase === 'dawn') return 0.22;
  if (world.phase === 'dusk') return 0.45;
  return 0.78;
}

function drawGround(ctx, state) {
  const cam = state.camera;
  const w = CONFIG.viewWidth;
  const h = CONFIG.viewHeight;
  // Mossy ground with a subtle checker of darker patches, seeded by tile.
  ctx.fillStyle = '#2e4a26';
  ctx.fillRect(0, 0, w, h);
  const tile = 130;
  const x0 = Math.floor(cam.x / tile);
  const y0 = Math.floor(cam.y / tile);
  for (let ty = y0; ty <= y0 + h / tile + 1; ty += 1) {
    for (let tx = x0; tx <= x0 + w / tile + 1; tx += 1) {
      const hash = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
      const sx = tx * tile - cam.x;
      const sy = ty * tile - cam.y;
      if (hash % 5 === 0) {
        ctx.fillStyle = '#28421f';
        ctx.fillRect(sx, sy, tile, tile);
      } else if (hash % 7 === 0) {
        ctx.fillStyle = '#35582c';
        ctx.fillRect(sx, sy, tile, tile);
      }
      if (hash % 11 === 0) {
        ctx.fillStyle = '#3d6331';
        ctx.beginPath();
        ctx.ellipse(sx + 40, sy + 70, 26, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // The pond.
  const pond = state.world.pond;
  const px = pond.x - cam.x;
  const py = pond.y - cam.y;
  ctx.fillStyle = '#2b6d8a';
  ctx.beginPath();
  ctx.ellipse(px, py, pond.r, pond.r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d8fb0';
  ctx.beginPath();
  ctx.ellipse(px - 18, py - 10, pond.r * 0.72, pond.r * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9b183';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(px, py, pond.r + 4, pond.r * 0.72 + 4, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawNode(ctx, state, n) {
  const cam = state.camera;
  const x = n.x - cam.x;
  const y = n.y - cam.y;
  if (x < -80 || x > CONFIG.viewWidth + 80 || y < -80 || y > CONFIG.viewHeight + 80) return;
  const sway = Math.sin(state.time * 1.4 + n.sway) * 3;
  if (n.kind === 'tree') {
    ctx.fillStyle = '#5d3f22';
    ctx.fillRect(x - 5, y - 6, 10, 34);
    ctx.fillStyle = '#1f4d1e';
    ctx.beginPath();
    ctx.moveTo(x + sway - 26, y - 4);
    ctx.lineTo(x + sway, y - 62);
    ctx.lineTo(x + sway + 26, y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a6b26';
    ctx.beginPath();
    ctx.moveTo(x + sway - 19, y - 28);
    ctx.lineTo(x + sway, y - 78);
    ctx.lineTo(x + sway + 19, y - 28);
    ctx.closePath();
    ctx.fill();
  } else if (n.kind === 'rock') {
    ctx.fillStyle = '#7d7a72';
    ctx.beginPath();
    ctx.ellipse(x, y, 24, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9a968c';
    ctx.beginPath();
    ctx.ellipse(x - 6, y - 6, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    if (n.flint) {
      ctx.fillStyle = '#2b2b33';
      ctx.beginPath();
      ctx.moveTo(x + 8, y - 12);
      ctx.lineTo(x + 18, y - 2);
      ctx.lineTo(x + 8, y + 4);
      ctx.closePath();
      ctx.fill();
    }
  } else if (n.kind === 'bush') {
    ctx.fillStyle = '#3f7a2e';
    ctx.beginPath();
    ctx.arc(x - 10, y, 13, 0, Math.PI * 2);
    ctx.arc(x + 10, y, 13, 0, Math.PI * 2);
    ctx.arc(x, y - 9, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c94f5e';
    for (const [bx, by] of [[-10, -4], [8, -8], [2, 4]]) {
      ctx.beginPath();
      ctx.arc(x + bx, y + by, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (n.kind === 'fiber') {
    ctx.strokeStyle = '#c9b35e';
    ctx.lineWidth = 2.5;
    for (const dx of [-12, -4, 4, 12]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y + 8);
      ctx.quadraticCurveTo(x + dx + sway, y - 12, x + dx + sway * 1.6, y - 26);
      ctx.stroke();
    }
  } else if (n.kind === 'mushroom') {
    ctx.fillStyle = '#e8ddc2';
    ctx.fillRect(x - 2, y - 4, 4, 12);
    ctx.fillStyle = '#c94f5e';
    ctx.beginPath();
    ctx.arc(x, y - 4, 10, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x - 4, y - 9, 2, 0, Math.PI * 2);
    ctx.arc(x + 4, y - 7, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (n.kind === 'herb') {
    ctx.strokeStyle = '#7ac98a';
    ctx.lineWidth = 2.5;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y + 6);
      ctx.lineTo(x + dx + sway, y - 16);
      ctx.stroke();
    }
    ctx.fillStyle = '#b48ae0';
    ctx.beginPath();
    ctx.arc(x, y - 18, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStructures(ctx, state) {
  const cam = state.camera;
  const sx = (x) => x - cam.x;
  const sy = (y) => y - cam.y;
  for (const f of state.world.fires) {
    const x = sx(f.x);
    const y = sy(f.y);
    ctx.fillStyle = '#4a4a4a';
    ctx.beginPath();
    ctx.ellipse(x, y + 8, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    const fl = 1 + Math.sin(f.flicker) * 0.18;
    ctx.fillStyle = '#ff8c2e';
    ctx.beginPath();
    ctx.moveTo(x - 14 * fl, y + 6);
    ctx.quadraticCurveTo(x - 18 * fl, y - 26 * fl, x, y - 40 * fl);
    ctx.quadraticCurveTo(x + 18 * fl, y - 26 * fl, x + 14 * fl, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.moveTo(x - 7 * fl, y + 6);
    ctx.quadraticCurveTo(x - 9 * fl, y - 16 * fl, x, y - 26 * fl);
    ctx.quadraticCurveTo(x + 9 * fl, y - 16 * fl, x + 7 * fl, y + 6);
    ctx.closePath();
    ctx.fill();
    // Fuel bar, in-world, so the player reads the fire at a glance.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 22, y + 18, 44, 5);
    ctx.fillStyle = '#ff8c2e';
    ctx.fillRect(x - 22, y + 18, 44 * Math.max(0, f.fuel / CONFIG.fireMaxFuel), 5);
  }
  for (const s of state.world.shelters) {
    const x = sx(s.x);
    const y = sy(s.y);
    ctx.fillStyle = '#6b4a26';
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 14);
    ctx.lineTo(x, y - 30);
    ctx.lineTo(x + 34, y + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a6a3a';
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 14);
    ctx.lineTo(x, y - 20);
    ctx.lineTo(x + 26, y + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2e2113';
    ctx.fillRect(x - 12, y - 2, 24, 16);
  }
  for (const p of state.world.palisades) {
    const x = sx(p.x);
    const y = sy(p.y);
    ctx.fillStyle = '#7a5a30';
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 11 - 5, y + 16);
      ctx.lineTo(x + i * 11, y - 22);
      ctx.lineTo(x + i * 11 + 5, y + 16);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#5d4120';
    ctx.fillRect(x - 28, y - 4, 56, 5);
  }
  for (const s of state.world.spikes) {
    const x = sx(s.x);
    const y = sy(s.y);
    if (!s.armed) continue;
    ctx.fillStyle = '#8a8a8a';
    for (const [dx, dy] of [[-10, 4], [0, -4], [10, 4]]) {
      ctx.beginPath();
      ctx.moveTo(x + dx - 4, y + dy + 6);
      ctx.lineTo(x + dx, y + dy - 8);
      ctx.lineTo(x + dx + 4, y + dy + 6);
      ctx.closePath();
      ctx.fill();
    }
  }
  for (const c of state.world.collectors) {
    const x = sx(c.x);
    const y = sy(c.y);
    ctx.fillStyle = '#6b4a26';
    ctx.fillRect(x - 16, y - 6, 32, 22);
    ctx.fillStyle = '#2b6d8a';
    const level = 14 * (c.water / CONFIG.collectorMax);
    ctx.fillRect(x - 13, y + 13 - level, 26, level);
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 20, y - 6);
    ctx.lineTo(x + 20, y - 6);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${c.water}/${CONFIG.collectorMax}`, x, y + 30);
  }
  for (const s of state.world.snares) {
    const x = sx(s.x);
    const y = sy(s.y);
    if (!s.armed) continue;
    ctx.strokeStyle = '#c9b35e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, 16, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawCreature(ctx, state, c) {
  const cam = state.camera;
  const x = c.x - cam.x;
  const y = c.y - cam.y;
  if (x < -90 || x > CONFIG.viewWidth + 90 || y < -90 || y > CONFIG.viewHeight + 90) return;
  const bob = Math.sin(c.t * 6) * 2;
  ctx.save();
  ctx.translate(x, y + bob);
  if (c.kind === 'wolf') {
    ctx.fillStyle = '#3a3f4d';
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(18 * c.face, -8, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12 * c.face, -16);
    ctx.lineTo(16 * c.face, -26);
    ctx.lineTo(20 * c.face, -15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8be0ff';
    ctx.beginPath();
    ctx.arc(20 * c.face, -9, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a3f4d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(-30, -8);
    ctx.stroke();
  } else if (c.kind === 'wisp') {
    ctx.fillStyle = 'rgba(190,140,255,0.85)';
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8d4ff';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b1a3d';
    ctx.beginPath();
    ctx.arc(-3, -2, 1.8, 0, Math.PI * 2);
    ctx.arc(3, -2, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (c.kind === 'boar') {
    ctx.fillStyle = '#5d4030';
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(20 * c.face, -6, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2418';
    ctx.beginPath();
    ctx.moveTo(16 * c.face, -16);
    ctx.lineTo(20 * c.face, -26);
    ctx.lineTo(24 * c.face, -15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e8ddc2';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(26 * c.face, -2);
    ctx.quadraticCurveTo(34 * c.face, 2, 28 * c.face, 8);
    ctx.stroke();
  } else if (c.kind === 'bat') {
    ctx.fillStyle = '#4a2d5e';
    const flap = Math.sin(c.t * 18) * 10;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.quadraticCurveTo(-22, -14 - flap, -30, 2);
    ctx.quadraticCurveTo(-16, 4, -6, 0);
    ctx.moveTo(6, 0);
    ctx.quadraticCurveTo(22, -14 - flap, 30, 2);
    ctx.quadraticCurveTo(16, 4, 6, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath();
    ctx.arc(-2, -1, 1.6, 0, Math.PI * 2);
    ctx.arc(2, -1, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (c.kind === 'croaker') {
    ctx.fillStyle = '#4a7a3a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-8, -10, 6, 0, Math.PI * 2);
    ctx.arc(8, -10, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(-8, -11, 2.4, 0, Math.PI * 2);
    ctx.arc(8, -11, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (c.kind === 'hare') {
    ctx.fillStyle = '#d8b96a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-2, -22, 3, 14);
    ctx.fillRect(3, -22, 3, 14);
    ctx.fillStyle = '#fff2c9';
    ctx.beginPath();
    ctx.arc(10, -2, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (c.kind === 'stag') {
    ctx.fillStyle = '#2b1d12';
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(28 * c.face, -12, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8ddc2';
    ctx.lineWidth = 4;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(28 * c.face + s * 6, -24);
      ctx.quadraticCurveTo(28 * c.face + s * 16, -48, 28 * c.face + s * 10, -58);
      ctx.moveTo(28 * c.face + s * 10, -40);
      ctx.lineTo(28 * c.face + s * 20, -46);
      ctx.stroke();
    }
    ctx.fillStyle = '#ff5a4a';
    ctx.beginPath();
    ctx.arc(32 * c.face, -14, 3, 0, Math.PI * 2);
    ctx.fill();
    // Boss health bar.
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(-30, -72, 60, 7);
    ctx.fillStyle = '#ff5a4a';
    ctx.fillRect(-30, -72, 60 * Math.max(0, c.hp / CONFIG.stagHealth), 7);
  }
  ctx.restore();
  // Creature health pips for the small ones.
  if (c.kind !== 'stag' && c.hp > 1) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 12, y - 30, 24, 4);
    ctx.fillStyle = '#ff8c7a';
    ctx.fillRect(x - 12, y - 30, 24 * (c.hp / (c.kind === 'boar' ? CONFIG.boarHealth : c.kind === 'wolf' ? CONFIG.wolfHealth : 2)), 4);
  }
}

function drawPlayer(ctx, state) {
  const p = state.player;
  const cam = state.camera;
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  const hurt = p.hurtT > 0;
  ctx.save();
  ctx.translate(x, y);
  if (hurt) ctx.globalAlpha = 0.6 + Math.sin(state.time * 30) * 0.3;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: a hooded forager in a bright moss-green cloak with a red scarf,
  // ringed in cream so the character always reads against the grass.
  ctx.strokeStyle = '#ffe9c9';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 2, 17, 20, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#6fae3e';
  ctx.beginPath();
  ctx.ellipse(0, 2, 13, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c94f5e';
  ctx.fillRect(-13, -4, 26, 5);
  ctx.fillStyle = '#4a7a2e';
  ctx.beginPath();
  ctx.arc(0, -14, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6fae3e';
  ctx.beginPath();
  ctx.moveTo(-11, -14);
  ctx.lineTo(0, -28);
  ctx.lineTo(11, -14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe9c9';
  ctx.beginPath();
  ctx.arc(p.face * 4, -13, 4.5, 0, Math.PI * 2);
  ctx.fill();
  if (p.torchLit) {
    ctx.strokeStyle = '#6b4a26';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(12, 2);
    ctx.lineTo(20, -12);
    ctx.stroke();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(21, -16, 6 + Math.sin(state.time * 9) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.arc(21, -16, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.hasSpear || p.hasLance) {
    const len = p.hasLance ? 44 : 36;
    const ang = p.swingT > 0 ? p.swingAngle : p.angle;
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
    ctx.stroke();
    // Small spearhead: tip ahead of the shaft, base just behind the tip.
    const tx = Math.cos(ang) * (len + 11);
    const ty = Math.sin(ang) * (len + 11);
    const bx = Math.cos(ang) * (len - 2);
    const by = Math.sin(ang) * (len - 2);
    const px = Math.cos(ang + Math.PI / 2) * 6;
    const py = Math.sin(ang + Math.PI / 2) * 6;
    ctx.fillStyle = p.hasLance ? '#b48ae0' : '#d8d8d8';
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(bx + px, by + py);
    ctx.lineTo(bx - px, by - py);
    ctx.closePath();
    ctx.fill();
  }
  // The swing arc, so a hit reads instantly.
  if (p.swingT > 0) {
    const reach = p.hasLance ? CONFIG.lanceReach : CONFIG.spearReach;
    const arc = p.hasLance ? CONFIG.lanceArc : CONFIG.spearArc;
    ctx.strokeStyle = 'rgba(255,233,168,0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, reach * 0.7, p.swingAngle - arc, p.swingAngle + arc);
    ctx.stroke();
  }
  // Gathering progress ring.
  if (p.gatherTarget) {
    const frac = Math.min(1, p.gatherT / p.gatherNeed);
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -34, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(0, -34, 12, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLighting(ctx, state) {
  const world = state.world;
  const lctx = ensureLight();
  const w = CONFIG.viewWidth;
  const h = CONFIG.viewHeight;
  const dark = phaseDarkness(world);
  const foggy = world.weather === 'fog';
  const alpha = foggy ? Math.min(0.85, dark + 0.1) : dark;
  lctx.clearRect(0, 0, w, h);
  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = `rgba(6,10,26,${alpha})`;
  lctx.fillRect(0, 0, w, h);
  if (world.flash > 0) {
    lctx.fillStyle = `rgba(220,230,255,${world.flash * 0.35})`;
    lctx.fillRect(0, 0, w, h);
  }
  // Cut holes of light around the player, fires and the torch.
  lctx.globalCompositeOperation = 'destination-out';
  const cam = state.camera;
  function hole(x, y, r) {
    const g = lctx.createRadialGradient(x, y, r * 0.15, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath();
    lctx.arc(x, y, r, 0, Math.PI * 2);
    lctx.fill();
  }
  const viewR = foggy ? 150 : 230;
  hole(state.player.x - cam.x, state.player.y - cam.y, viewR);
  for (const f of world.fires) {
    hole(f.x - cam.x, f.y - cam.y, CONFIG.fireLightRadius * (0.8 + Math.sin(f.flicker) * 0.06));
  }
  if (state.player.torchLit) {
    hole(state.player.x - cam.x, state.player.y - cam.y, CONFIG.torchLightRadius);
  }
  lctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCanvas, 0, 0);
  // Fog: a slow grey drift on top.
  if (foggy) {
    ctx.fillStyle = `rgba(180,190,190,${0.10 + Math.sin(state.time * 0.4) * 0.03})`;
    ctx.fillRect(0, 0, w, h);
  }
  // Rain streaks.
  if (world.rain > 0) {
    ctx.strokeStyle = `rgba(170,200,230,${0.35 * world.rain})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const d of world.rainDrops) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 6, d.y + 16);
    }
    ctx.stroke();
  }
  // Lightning bolt.
  if (world.flash > 0.55) {
    const lx = world.lightningX - cam.x;
    const ly = world.lightningY - cam.y;
    ctx.strokeStyle = `rgba(255,250,200,${world.flash})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, -10);
    ctx.lineTo(lx + 14, ly * 0.4);
    ctx.lineTo(lx - 10, ly * 0.7);
    ctx.lineTo(lx + 6, ly);
    ctx.stroke();
  }
}

function drawThreatArrows(ctx, state) {
  const cam = state.camera;
  const p = state.player;
  const cx = p.x - cam.x;
  const cy = p.y - cam.y;
  for (const c of state.creatures) {
    const x = c.x - cam.x;
    const y = c.y - cam.y;
    if (x > -40 && x < CONFIG.viewWidth + 40 && y > -40 && y < CONFIG.viewHeight + 40) continue;
    const dx = x - cx;
    const dy = y - cy;
    const d = Math.hypot(dx, dy) || 1;
    const ex = cx + (dx / d) * 300;
    const ey = cy + (dy / d) * 210;
    const ang = Math.atan2(dy, dx);
    const color = c.kind === 'stag' ? '#ff5a4a' : c.kind === 'wolf' ? '#8be0ff'
      : c.kind === 'wisp' ? '#c98aff' : c.kind === 'boar' ? '#ffb347'
      : c.kind === 'bat' ? '#b48ae0' : '#8affc9';
    ctx.save();
    ctx.translate(Math.max(30, Math.min(CONFIG.viewWidth - 30, ex)), Math.max(30, Math.min(CONFIG.viewHeight - 30, ey)));
    ctx.rotate(ang);
    ctx.fillStyle = color;
    ctx.globalAlpha = state.world.weather === 'fog' ? 0.45 : 0.9;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, -9);
    ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function render(state) {
  const ctx = state.ctx;
  drawGround(ctx, state);
  for (const n of state.world.nodes) drawNode(ctx, state, n);
  drawStructures(ctx, state);
  // Creatures sorted by y so nearer ones overlap farther ones.
  const sorted = [...state.creatures].sort((a, b) => a.y - b.y);
  for (const c of sorted) drawCreature(ctx, state, c);
  for (const b of state.bolts) {
    const x = b.x - state.camera.x;
    const y = b.y - state.camera.y;
    ctx.fillStyle = b.from === 'croaker' ? '#8affc9' : '#c98aff';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  drawPlayer(ctx, state);
  // Particles and floating text.
  for (const pt of state.particles) {
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = Math.max(0, pt.t);
    ctx.fillRect(pt.x - state.camera.x - 2, pt.y - state.camera.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    ctx.globalAlpha = Math.min(1, f.t);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - state.camera.x, f.y - state.camera.y);
  }
  ctx.globalAlpha = 1;
  drawLighting(ctx, state);
  drawThreatArrows(ctx, state);
}
