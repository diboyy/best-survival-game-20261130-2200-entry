// render.js — draws the Vale: painted terrain, the player, creatures, fire
// and torch glow, rain and fog, and the day/night lighting pass. The camera
// looks ahead toward the mouse so danger arrives on screen before it arrives
// on the player, and edge arrows point at threats still off screen.
import { CONFIG } from './config.js';
import { daylight } from './world.js';
import { dist } from './random.js';

export function updateCamera(state, dt) {
  const { player, input, camera } = state;
  // Look ahead toward the mouse: danger shows before it arrives.
  const lookX = (input.mouse.x - CONFIG.viewWidth / 2) * 0.28;
  const lookY = (input.mouse.y - CONFIG.viewHeight / 2) * 0.28;
  const tx = player.x + lookX - CONFIG.viewWidth / 2;
  const ty = player.y + lookY - CONFIG.viewHeight / 2;
  const k = 1 - Math.pow(0.001, dt);
  camera.x += (tx - camera.x) * k;
  camera.y += (ty - camera.y) * k;
  camera.x = Math.max(-80, Math.min(CONFIG.worldWidth - CONFIG.viewWidth + 80, camera.x));
  camera.y = Math.max(-80, Math.min(CONFIG.worldHeight - CONFIG.viewHeight + 80, camera.y));
}

export function render(state) {
  const { ctx, camera, world } = state;
  const light = daylight(world);
  ctx.clearRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  drawTerrain(state, light);
  drawNodes(state);
  drawStructures(state);
  drawSnares(state);
  drawBolts(state);
  drawCreatures(state);
  drawPlayer(state);
  drawParticles(state);
  drawFloats(state);
  drawLighting(state, light);
  drawWeather(state, light);
  drawThreatArrows(state);
}

function drawTerrain(state, light) {
  const { ctx, camera, world } = state;
  const x0 = Math.max(0, Math.floor(camera.x / 160) * 160);
  const y0 = Math.max(0, Math.floor(camera.y / 160) * 160);
  const x1 = Math.min(CONFIG.worldWidth, camera.x + CONFIG.viewWidth + 160);
  const y1 = Math.min(CONFIG.worldHeight, camera.y + CONFIG.viewHeight + 160);
  // Painted meadow: two greens checkerboarded with a soft vignette of moss.
  for (let y = y0; y < y1; y += 160) {
    for (let x = x0; x < x1; x += 160) {
      const hash = ((x * 31 + y * 17) >> 4) % 3;
      ctx.fillStyle = hash === 0 ? '#5d8a46' : hash === 1 ? '#557f40' : '#648f4a';
      ctx.fillRect(x - camera.x, y - camera.y, 160, 160);
    }
  }
  // The pond, north-east.
  const p = world.pond;
  ctx.fillStyle = '#3f7d8c';
  ctx.beginPath();
  ctx.ellipse(p.x - camera.x, p.y - camera.y, p.rx, p.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5aa3b0';
  ctx.beginPath();
  ctx.ellipse(p.x - camera.x, p.y - camera.y, p.rx - 26, p.ry - 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // Decorations.
  for (const d of world.decorations) {
    const sx = d.x - camera.x;
    const sy = d.y - camera.y;
    if (sx < -20 || sx > CONFIG.viewWidth + 20 || sy < -20 || sy > CONFIG.viewHeight + 20) continue;
    if (d.kind === 'flower') {
      ctx.fillStyle = ['#e58bb1', '#f2d06b', '#c9a7f5'][d.tone];
      ctx.beginPath();
      ctx.arc(sx, sy, 3.5 * d.s, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'grass') {
      ctx.strokeStyle = '#4a7a38';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 3 * d.s, sy - 9 * d.s);
      ctx.moveTo(sx + 4, sy);
      ctx.lineTo(sx + 7 * d.s, sy - 7 * d.s);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#7d7a6e';
      ctx.beginPath();
      ctx.arc(sx, sy, 3 * d.s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // World edge: a ring of dark pines hems the Vale in.
  ctx.strokeStyle = '#2e4a26';
  ctx.lineWidth = 26;
  ctx.strokeRect(13 - camera.x, 13 - camera.y, CONFIG.worldWidth - 26, CONFIG.worldHeight - 26);
}

function drawNodes(state) {
  const { ctx, camera, world } = state;
  for (const n of world.nodes) {
    const sx = n.x - camera.x;
    const sy = n.y - camera.y;
    if (sx < -80 || sx > CONFIG.viewWidth + 80 || sy < -80 || sy > CONFIG.viewHeight + 80) continue;
    const sway = Math.sin(state.time * 1.2 + n.sway) * 2;
    const s = n.size;
    if (n.kind === 'tree') {
      // Ashen pine: dark trunk, layered green crown, ember-orange tip.
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(sx - 5 * s, sy - 8, 10 * s, 26);
      ctx.fillStyle = '#2f5d33';
      ctx.beginPath();
      ctx.moveTo(sx - 26 * s + sway, sy - 6);
      ctx.lineTo(sx + sway, sy - 58 * s);
      ctx.lineTo(sx + 26 * s + sway, sy - 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3c7340';
      ctx.beginPath();
      ctx.moveTo(sx - 20 * s + sway, sy - 30);
      ctx.lineTo(sx + sway, sy - 74 * s);
      ctx.lineTo(sx + 20 * s + sway, sy - 30);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e8823a';
      ctx.beginPath();
      ctx.arc(sx + sway, sy - 74 * s, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (n.kind === 'rock') {
      ctx.fillStyle = '#8b8f9a';
      ctx.beginPath();
      ctx.moveTo(sx - 22 * s, sy + 8);
      ctx.lineTo(sx - 12 * s, sy - 18 * s);
      ctx.lineTo(sx + 10 * s, sy - 22 * s);
      ctx.lineTo(sx + 22 * s, sy + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a9adb8';
      ctx.beginPath();
      ctx.moveTo(sx - 12 * s, sy - 18 * s);
      ctx.lineTo(sx + 10 * s, sy - 22 * s);
      ctx.lineTo(sx + 4 * s, sy - 8);
      ctx.closePath();
      ctx.fill();
      if (n.hp < n.maxHp) {
        ctx.fillStyle = '#e8e0ff';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('✦', sx - 4, sy - 28);
      }
    } else if (n.kind === 'bush') {
      ctx.fillStyle = '#2e6b34';
      ctx.beginPath();
      ctx.arc(sx - 10 * s, sy - 4, 12 * s, 0, Math.PI * 2);
      ctx.arc(sx + 10 * s, sy - 4, 12 * s, 0, Math.PI * 2);
      ctx.arc(sx, sy - 14 * s, 13 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e84a5f';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(sx - 12 * s + i * 8 * s, sy - 8 - (i % 2) * 8, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (n.kind === 'fiber') {
      ctx.strokeStyle = '#d9c98a';
      ctx.lineWidth = 2.5;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(sx + i * 5, sy + 6);
        ctx.quadraticCurveTo(sx + i * 6 + sway, sy - 12, sx + i * 8 + sway * 1.5, sy - 20 * s);
        ctx.stroke();
      }
    } else if (n.kind === 'mushroom') {
      ctx.fillStyle = '#e8e0d0';
      ctx.fillRect(sx - 3, sy - 10, 6, 12);
      ctx.fillStyle = '#c65a4a';
      ctx.beginPath();
      ctx.arc(sx, sy - 10, 10 * s, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(sx - 4, sy - 14, 2, 0, Math.PI * 2);
      ctx.arc(sx + 4, sy - 16, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (n.kind === 'thorn') {
      ctx.strokeStyle = '#4a2e4f';
      ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + n.sway;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(a) * 18 * s, sy + Math.sin(a) * 18 * s);
        ctx.stroke();
      }
      ctx.fillStyle = '#8a4a7a';
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Hit flashes + a thin wear bar on worked nodes.
    if (n.maxHp > 1 && n.hp < n.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(sx - 16, sy - 30, 32, 4);
      ctx.fillStyle = '#ffd34d';
      ctx.fillRect(sx - 16, sy - 30, 32 * (n.hp / n.maxHp), 4);
    }
  }
}

function drawStructures(state) {
  const { ctx, camera, world } = state;
  for (const f of world.fires) {
    const sx = f.x - camera.x;
    const sy = f.y - camera.y;
    if (sx < -300 || sx > CONFIG.viewWidth + 300 || sy < -300 || sy > CONFIG.viewHeight + 300) continue;
    // Stone ring.
    ctx.fillStyle = '#7d7a72';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * 20, sy + Math.sin(a) * 12, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (f.fuel > 0) {
      const fl = Math.sin(state.time * 9 + f.x) * 3;
      ctx.fillStyle = '#ff9a2a';
      ctx.beginPath();
      ctx.moveTo(sx - 12, sy);
      ctx.quadraticCurveTo(sx - 8 + fl, sy - 26, sx, sy - 34 - fl);
      ctx.quadraticCurveTo(sx + 8 + fl, sy - 26, sx + 12, sy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd34d';
      ctx.beginPath();
      ctx.moveTo(sx - 6, sy);
      ctx.quadraticCurveTo(sx - 3, sy - 16, sx, sy - 22);
      ctx.quadraticCurveTo(sx + 3, sy - 16, sx + 6, sy);
      ctx.closePath();
      ctx.fill();
      // Fuel bar.
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(sx - 20, sy + 16, 40, 5);
      ctx.fillStyle = f.fuel < 20 ? '#ff6b5e' : '#ffb347';
      ctx.fillRect(sx - 20, sy + 16, 40 * (f.fuel / CONFIG.fireMaxFuel), 5);
    } else {
      ctx.fillStyle = '#3a3a3a';
      ctx.beginPath();
      ctx.arc(sx, sy - 4, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cfcfcf';
      ctx.font = '11px sans-serif';
      ctx.fillText('cold — feed wood (Q)', sx - 52, sy + 30);
    }
  }
  for (const s of world.shelters) {
    const sx = s.x - camera.x;
    const sy = s.y - camera.y;
    ctx.fillStyle = '#7a5a34';
    ctx.beginPath();
    ctx.moveTo(sx - 34, sy + 14);
    ctx.lineTo(sx + 30, sy - 26);
    ctx.lineTo(sx + 34, sy + 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5d4426';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx - 34, sy + 14);
    ctx.lineTo(sx + 30, sy - 26);
    ctx.stroke();
    ctx.fillStyle = '#3a2a18';
    ctx.beginPath();
    ctx.moveTo(sx - 14, sy + 14);
    ctx.lineTo(sx + 6, sy - 8);
    ctx.lineTo(sx + 18, sy + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '11px sans-serif';
    ctx.fillText('Shelter — Z to sleep', sx - 44, sy + 30);
  }
}

function drawSnares(state) {
  const { ctx, camera, world } = state;
  for (const s of world.snares) {
    const sx = s.x - camera.x;
    const sy = s.y - camera.y;
    ctx.strokeStyle = s.armed ? '#d9c98a' : '#777';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx - 12, sy);
    ctx.lineTo(sx + 12, sy);
    ctx.moveTo(sx, sy - 12);
    ctx.lineTo(sx, sy + 12);
    ctx.stroke();
  }
}

function drawBolts(state) {
  const { ctx, camera } = state;
  for (const b of state.bolts) {
    const sx = b.x - camera.x;
    const sy = b.y - camera.y;
    ctx.fillStyle = '#7fe0c8';
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c8fff0';
    ctx.beginPath();
    ctx.arc(sx, sy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCreatures(state) {
  const { ctx, camera } = state;
  for (const c of state.creatures) {
    const sx = c.x - camera.x;
    const sy = c.y - camera.y;
    if (sx < -60 || sx > CONFIG.viewWidth + 60 || sy < -60 || sy > CONFIG.viewHeight + 60) continue;
    const flash = c.flashT > 0;
    if (c.kind === 'wolf') {
      // Gloomwolf: slate body, bristled back, two glowing violet eyes.
      ctx.fillStyle = flash ? '#fff' : '#4a4460';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 24, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx + (c.face === -1 ? -20 : 20), sy - 6, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx + (c.face === -1 ? -26 : 14), sy - 14);
      ctx.lineTo(sx + (c.face === -1 ? -24 : 16), sy - 24);
      ctx.lineTo(sx + (c.face === -1 ? -18 : 22), sy - 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3a3550';
      ctx.fillRect(sx - 22, sy + 8, 5, 12);
      ctx.fillRect(sx + 17, sy + 8, 5, 12);
      ctx.fillStyle = '#b78cff';
      ctx.beginPath();
      ctx.arc(sx + (c.face === -1 ? -23 : 17), sy - 8, 2.5, 0, Math.PI * 2);
      ctx.arc(sx + (c.face === -1 ? -17 : 23), sy - 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.kind === 'wisp') {
      // Mire Wisp: a floating teal flame with a hollow face.
      const bob = Math.sin(state.time * 3 + c.phase) * 4;
      const glow = ctx.createRadialGradient(sx, sy + bob, 2, sx, sy + bob, 26);
      glow.addColorStop(0, 'rgba(127,224,200,0.55)');
      glow.addColorStop(1, 'rgba(127,224,200,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy + bob, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flash ? '#fff' : '#5fd3b3';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 16 + bob);
      ctx.quadraticCurveTo(sx + 12, sy + bob, sx, sy + 12 + bob);
      ctx.quadraticCurveTo(sx - 12, sy + bob, sx, sy - 16 + bob);
      ctx.fill();
      ctx.fillStyle = '#0e2a22';
      ctx.beginPath();
      ctx.arc(sx - 4, sy - 4 + bob, 2.5, 0, Math.PI * 2);
      ctx.arc(sx + 4, sy - 4 + bob, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Thornback Boar: brown bulk, bristle ridge, tusks, red eyes when charging.
      ctx.fillStyle = flash ? '#fff' : '#7a5230';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 26, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d3d22';
      ctx.beginPath();
      ctx.arc(sx + 22, sy - 4, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3a2716';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx - 20, sy - 14);
      ctx.lineTo(sx + 14, sy - 16);
      ctx.stroke();
      ctx.fillStyle = '#f2e8d8';
      ctx.beginPath();
      ctx.moveTo(sx + 28, sy + 2);
      ctx.lineTo(sx + 36, sy - 4);
      ctx.lineTo(sx + 30, sy + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = c.charging ? '#ff3b30' : '#2a1a10';
      ctx.beginPath();
      ctx.arc(sx + 24, sy - 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
      if (c.charging) {
        ctx.fillStyle = '#ff6b5e';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('!', sx + 18, sy - 26);
      }
    }
    // Health pips over hurt creatures.
    if (c.hp < (c.kind === 'wolf' ? CONFIG.wolfHealth : c.kind === 'boar' ? CONFIG.boarHealth : 1)) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(sx - 14, sy - 34, 28, 4);
      ctx.fillStyle = '#ff6b5e';
      const max = c.kind === 'wolf' ? CONFIG.wolfHealth : c.kind === 'boar' ? CONFIG.boarHealth : 1;
      ctx.fillRect(sx - 14, sy - 34, 28 * (c.hp / max), 4);
    }
  }
}

function drawPlayer(state) {
  const { ctx, camera, player, world } = state;
  const sx = player.x - camera.x;
  const sy = player.y - camera.y;
  const bob = player.moving ? Math.sin(state.time * 12) * 2 : 0;
  const hurt = player.hurtT > 0 && Math.floor(state.time * 16) % 2 === 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Asha: ember-orange cloak, hood, satchel — readable at a glance.
  ctx.fillStyle = hurt ? '#fff' : '#c96a2e';
  ctx.beginPath();
  ctx.moveTo(sx - 12, sy + 12);
  ctx.quadraticCurveTo(sx - 14, sy - 8, sx, sy - 14 + bob);
  ctx.quadraticCurveTo(sx + 14, sy - 8, sx + 12, sy + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = hurt ? '#fff' : '#8a4a1e';
  ctx.beginPath();
  ctx.arc(sx, sy - 16 + bob, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(sx + player.face * 3, sy - 15 + bob, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d4426';
  ctx.fillRect(sx - 14, sy - 2, 7, 9);
  // Axe on the back, spear in hand.
  if (player.hasAxe) {
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx + 10, sy - 10);
    ctx.lineTo(sx + 16, sy + 4);
    ctx.stroke();
    ctx.fillStyle = '#a9adb8';
    ctx.beginPath();
    ctx.arc(sx + 16, sy + 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (player.hasSpear) {
    const swinging = player.swingT > 0;
    const ang = swinging ? player.swingAngle + Math.sin((CONFIG.spearCooldown - player.swingT) / CONFIG.spearCooldown * Math.PI) * 1.4 : player.aimAngle;
    const hx = sx + Math.cos(ang) * 20;
    const hy = sy + Math.sin(ang) * 20 - 4;
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx - Math.cos(ang) * 10, sy - 4 - Math.sin(ang) * 10);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.fillStyle = '#e8e0ff';
    ctx.beginPath();
    ctx.moveTo(hx + Math.cos(ang) * 12, hy + Math.sin(ang) * 12);
    ctx.lineTo(hx + Math.cos(ang + 2.6) * 7, hy + Math.sin(ang + 2.6) * 7);
    ctx.lineTo(hx + Math.cos(ang - 2.6) * 7, hy + Math.sin(ang - 2.6) * 7);
    ctx.closePath();
    ctx.fill();
    if (swinging) {
      ctx.strokeStyle = 'rgba(255,211,77,0.8)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx, sy - 4, 44, player.swingAngle - 1.1, player.swingAngle + 1.1);
      ctx.stroke();
    }
  }
  // Torch flame in the off hand.
  if (player.torchLit) {
    const tx = sx - player.face * 14;
    const ty = sy - 2 + bob;
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx, ty + 8);
    ctx.lineTo(tx, ty - 4);
    ctx.stroke();
    ctx.fillStyle = '#ff9a2a';
    ctx.beginPath();
    ctx.arc(tx, ty - 10, 5 + Math.sin(state.time * 11) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath();
    ctx.arc(tx, ty - 10, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Gathering progress ring.
  if (player.gatherTarget && player.gatherT > 0) {
    ctx.strokeStyle = 'rgba(255,233,168,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy - 26, 12, -Math.PI / 2, -Math.PI / 2 + (player.gatherT / 0.55) * Math.PI * 2);
    ctx.stroke();
  }
}

function drawParticles(state) {
  const { ctx, camera } = state;
  for (const p of state.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - camera.x, p.y - camera.y, p.size * a + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloats(state) {
  const { ctx, camera } = state;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    ctx.globalAlpha = Math.min(1, f.t);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - camera.x, f.y - camera.y - (1 - f.t) * 24);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawLighting(state, light) {
  const { ctx, camera, world, player } = state;
  // Night darkens the world; fire and torch carve pools of warm light back out.
  // The dark layer is built on an offscreen canvas so the punch-out holes
  // erase only the darkness, never the game underneath.
  const dark = 1 - light;
  if (dark <= 0.02) return;
  if (!state.lightCanvas) {
    state.lightCanvas = document.createElement('canvas');
    state.lightCanvas.width = CONFIG.viewWidth;
    state.lightCanvas.height = CONFIG.viewHeight;
  }
  const lc = state.lightCanvas.getContext('2d');
  lc.clearRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  lc.globalCompositeOperation = 'source-over';
  lc.fillStyle = `rgba(8,10,26,${(dark * 0.72).toFixed(3)})`;
  lc.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  lc.globalCompositeOperation = 'destination-out';
  const cut = (x, y, r) => {
    const g = lc.createRadialGradient(x, y, r * 0.15, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lc.fillStyle = g;
    lc.beginPath();
    lc.arc(x, y, r, 0, Math.PI * 2);
    lc.fill();
  };
  for (const f of world.fires) {
    if (f.fuel > 0) cut(f.x - camera.x, f.y - camera.y, CONFIG.fireLightRadius * (0.9 + Math.sin(state.time * 7 + f.x) * 0.06));
  }
  if (player.torchLit) cut(player.x - camera.x, player.y - camera.y, CONFIG.torchLightRadius);
  cut(player.x - camera.x, player.y - camera.y, 120); // the player is always faintly lit
  lc.globalCompositeOperation = 'source-over';
  ctx.drawImage(state.lightCanvas, 0, 0);
  // Warm tint over the lit pools.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const f of world.fires) {
    if (f.fuel <= 0) continue;
    const g = ctx.createRadialGradient(f.x - camera.x, f.y - camera.y, 4, f.x - camera.x, f.y - camera.y, CONFIG.fireLightRadius * 0.7);
    g.addColorStop(0, 'rgba(255,150,40,0.20)');
    g.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(f.x - camera.x, f.y - camera.y, CONFIG.fireLightRadius * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWeather(state, light) {
  const { ctx, world } = state;
  if (world.weather === 'rain') {
    ctx.strokeStyle = 'rgba(180,200,230,0.5)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 90; i++) {
      const x = ((i * 137 + state.time * 900) % 1400) - 60;
      const y = ((i * 211 + state.time * 1300) % 820) - 60;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 16);
      ctx.stroke();
    }
  } else if (world.weather === 'fog') {
    ctx.fillStyle = 'rgba(200,205,215,0.16)';
    ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
    ctx.fillStyle = 'rgba(200,205,215,0.10)';
    for (let i = 0; i < 5; i++) {
      const y = (i * 160 + state.time * 12) % 800;
      ctx.fillRect(0, y, CONFIG.viewWidth, 46);
    }
  }
}

// Red arrows at the screen edge point at wolves and wisps still off screen,
// so the camera shows the danger before it arrives.
function drawThreatArrows(state) {
  const { ctx, camera, player } = state;
  for (const c of state.creatures) {
    if (c.kind !== 'wolf' && c.kind !== 'wisp') continue;
    const sx = c.x - camera.x;
    const sy = c.y - camera.y;
    if (sx > -20 && sx < CONFIG.viewWidth + 20 && sy > -20 && sy < CONFIG.viewHeight + 20) continue;
    const d = dist(c.x, c.y, player.x, player.y);
    if (d > 700) continue;
    const cx = Math.max(24, Math.min(CONFIG.viewWidth - 24, sx));
    const cy = Math.max(24, Math.min(CONFIG.viewHeight - 44, sy));
    const ang = Math.atan2(sy - cy, sx - cx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = c.kind === 'wolf' ? '#b78cff' : '#7fe0c8';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = c.kind === 'wolf' ? '#e8e0ff' : '#c8fff0';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.kind === 'wolf' ? 'WOLF' : 'WISP', cx, cy + 22);
    ctx.textAlign = 'left';
  }
}
