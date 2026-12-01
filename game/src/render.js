// The painter: terrain, gatherables, campfires, wolves and the survivor, all
// procedural canvas art in one palette, plus the day/night lighting pass that
// makes the fire the brightest thing on screen after dark.
import { FIRE_LIGHT_RADIUS, PLAYER_LIGHT_RADIUS, VIEW_H, VIEW_W, WORLD_H, WORLD_W } from './config.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = VIEW_W;
  lightCanvas.height = VIEW_H;
  const lctx = lightCanvas.getContext('2d');

  function camera(player) {
    return {
      x: Math.max(0, Math.min(WORLD_W - VIEW_W, player.x - VIEW_W / 2)),
      y: Math.max(0, Math.min(WORLD_H - VIEW_H, player.y - VIEW_H / 2)),
    };
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function mixColor(c1, c2, t) {
    return `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
  }

  function drawGround(world, daylight, cam) {
    const grassDay = [106, 168, 92];
    const grassNight = [38, 62, 52];
    ctx.fillStyle = mixColor(grassNight, grassDay, daylight);
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Meadow patches.
    for (const p of world.state.patches) {
      const sx = p.x - cam.x;
      const sy = p.y - cam.y;
      if (sx < -160 || sx > VIEW_W + 160 || sy < -120 || sy > VIEW_H + 120) continue;
      ctx.fillStyle = p.tone === 0 ? 'rgba(88,142,74,0.5)' : p.tone === 1 ? 'rgba(140,168,84,0.45)' : 'rgba(74,122,66,0.5)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // The pond.
    const pond = world.state.pond;
    ctx.fillStyle = mixColor([24, 48, 88], [64, 138, 178], daylight);
    ctx.beginPath();
    ctx.ellipse(pond.x - cam.x, pond.y - cam.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,240,220,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(pond.x - cam.x, pond.y - cam.y, pond.rx - 8, pond.ry - 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Grass tufts.
    ctx.strokeStyle = 'rgba(52,96,48,0.8)';
    ctx.lineWidth = 2;
    for (const g of world.state.grass) {
      const sx = g.x - cam.x;
      const sy = g.y - cam.y;
      if (sx < -10 || sx > VIEW_W + 10 || sy < -10 || sy > VIEW_H + 10) continue;
      ctx.beginPath();
      ctx.moveTo(sx - 4, sy);
      ctx.lineTo(sx - 5, sy - 8);
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy - 10);
      ctx.moveTo(sx + 4, sy);
      ctx.lineTo(sx + 5, sy - 8);
      ctx.stroke();
    }
  }

  function drawTree(node, cam, t) {
    const sx = node.x - cam.x;
    const sy = node.y - cam.y;
    const sway = Math.sin(t / 900 + node.sway) * 3;
    ctx.fillStyle = '#6b4a2b';
    ctx.fillRect(sx - 5, sy - 6, 10, 26);
    ctx.fillStyle = node.hp < node.maxHp ? '#3f7d3a' : '#4c8a44';
    ctx.beginPath();
    ctx.arc(sx + sway, sy - 26, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5da054';
    ctx.beginPath();
    ctx.arc(sx + sway - 10, sy - 16, 15, 0, Math.PI * 2);
    ctx.arc(sx + sway + 11, sy - 18, 14, 0, Math.PI * 2);
    ctx.fill();
    if (node.hp < node.maxHp) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${node.hp}/${node.maxHp}`, sx, sy - 58);
    }
  }

  function drawRock(node, cam) {
    const sx = node.x - cam.x;
    const sy = node.y - cam.y;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(node.rot);
    ctx.fillStyle = '#8d9299';
    ctx.beginPath();
    ctx.ellipse(0, 0, node.r, node.r * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a9adb3';
    ctx.beginPath();
    ctx.ellipse(-4, -4, node.r * 0.55, node.r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (node.hp < node.maxHp) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${node.hp}/${node.maxHp}`, sx, sy - node.r - 10);
    }
  }

  function drawBush(node, cam) {
    const sx = node.x - cam.x;
    const sy = node.y - cam.y;
    ctx.fillStyle = '#2f6b2f';
    ctx.beginPath();
    ctx.arc(sx - 10, sy, 13, 0, Math.PI * 2);
    ctx.arc(sx + 10, sy, 13, 0, Math.PI * 2);
    ctx.arc(sx, sy - 8, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e5484d';
    for (const [ox, oy] of [[-8, -4], [6, -10], [10, 2], [-2, 4]]) {
      ctx.beginPath();
      ctx.arc(sx + ox, sy + oy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (node.hp < node.maxHp) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${node.hp}/${node.maxHp}`, sx, sy - 28);
    }
  }

  function drawFire(fire, cam, t) {
    const sx = fire.x - cam.x;
    const sy = fire.y - cam.y;
    const lit = fire.fuel > 0;
    ctx.fillStyle = '#7a7f85';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * 16, sy + Math.sin(a) * 12, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sx - 12, sy + 4);
    ctx.lineTo(sx + 12, sy - 4);
    ctx.moveTo(sx + 12, sy + 4);
    ctx.lineTo(sx - 12, sy - 4);
    ctx.stroke();
    if (lit) {
      const fl = 1 + Math.sin(t / 110 + fire.x) * 0.18 + fire.flicker * 0.12;
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 14, 11 * fl, 20 * fl, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 10, 6 * fl, 12 * fl, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (fire.fuel > 0 && fire.fuel < 30) {
      ctx.fillStyle = '#ffb347';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('low — press E with wood to feed', sx, sy + 34);
    }
  }

  function drawWolf(wolf, cam, night) {
    const sx = wolf.x - cam.x;
    const sy = wolf.y - cam.y;
    const bob = Math.sin(wolf.phase + performance.now() / 240) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 12, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Slate-grey body with a pale rim so the threat reads even in the dark.
    ctx.fillStyle = wolf.flash > 0 ? '#9aa0ab' : '#5b6272';
    ctx.strokeStyle = 'rgba(230,235,255,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(sx, sy + bob, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Head, ears, tail.
    ctx.beginPath();
    ctx.arc(sx + 20, sy - 4 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sx + 14, sy - 12 + bob);
    ctx.lineTo(sx + 16, sy - 22 + bob);
    ctx.lineTo(sx + 21, sy - 12 + bob);
    ctx.moveTo(sx + 22, sy - 12 + bob);
    ctx.lineTo(sx + 25, sy - 22 + bob);
    ctx.lineTo(sx + 29, sy - 12 + bob);
    ctx.fill();
    ctx.strokeStyle = '#3a3f4a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sx - 20, sy + bob);
    ctx.quadraticCurveTo(sx - 34, sy - 8 + bob, sx - 28, sy - 16 + bob);
    ctx.stroke();
    // Glowing eyes — the warning you see before the wolf arrives.
    ctx.fillStyle = 'rgba(255,223,62,0.28)';
    ctx.beginPath();
    ctx.arc(sx + 22, sy - 7 + bob, 7, 0, Math.PI * 2);
    ctx.arc(sx + 26, sy - 7 + bob, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = night ? '#ffdf3e' : '#ffd23e';
    ctx.beginPath();
    ctx.arc(sx + 22, sy - 7 + bob, 3.2, 0, Math.PI * 2);
    ctx.arc(sx + 26, sy - 7 + bob, 3.2, 0, Math.PI * 2);
    ctx.fill();
    if (wolf.hp < 100) {
      ctx.fillStyle = '#222';
      ctx.fillRect(sx - 20, sy - 30, 40, 5);
      ctx.fillStyle = '#e5484d';
      ctx.fillRect(sx - 20, sy - 30, 40 * (wolf.hp / 100), 5);
    }
  }

  function drawPlayer(player, cam, t) {
    const sx = player.p.x - cam.x;
    const sy = player.p.y - cam.y;
    const bob = player.p.moving ? Math.sin(player.p.walkPhase) * 2 : Math.sin(t / 700) * 1.2;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 14, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Hooded cloak.
    ctx.fillStyle = player.p.hurtFlash > 0 ? '#c96a5a' : '#7a5a34';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 26 + bob);
    ctx.quadraticCurveTo(sx - 15, sy - 6 + bob, sx - 12, sy + 12);
    ctx.lineTo(sx + 12, sy + 12);
    ctx.quadraticCurveTo(sx + 15, sy - 6 + bob, sx, sy - 26 + bob);
    ctx.fill();
    // Hood + face.
    ctx.fillStyle = '#8a6a42';
    ctx.beginPath();
    ctx.arc(sx, sy - 20 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(sx, sy - 18 + bob, 6, 0, Math.PI * 2);
    ctx.fill();
    // Spear in hand, swinging in an arc while attacking.
    if (player.p.spear) {
      const base = Math.atan2(player.p.facing.dy, player.p.facing.dx);
      const swingArc = player.p.swing > 0 ? (1 - player.p.swing / 0.32) * 1.9 - 0.95 : 0;
      const a = base + swingArc;
      const hx = sx + Math.cos(a) * 14;
      const hy = sy - 6 + bob + Math.sin(a) * 14;
      ctx.strokeStyle = '#8a6a42';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(hx - Math.cos(a) * 16, hy - Math.sin(a) * 16);
      ctx.lineTo(hx + Math.cos(a) * 30, hy + Math.sin(a) * 30);
      ctx.stroke();
      ctx.fillStyle = '#d7dde3';
      ctx.beginPath();
      ctx.moveTo(hx + Math.cos(a) * 38, hy + Math.sin(a) * 38);
      ctx.lineTo(hx + Math.cos(a + 2.6) * 8, hy + Math.sin(a + 2.6) * 8);
      ctx.lineTo(hx + Math.cos(a - 2.6) * 8, hy + Math.sin(a - 2.6) * 8);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawLighting(world, player, cam, daylight) {
    const dark = (1 - daylight) * 0.84;
    if (dark <= 0.02) return;
    lctx.clearRect(0, 0, VIEW_W, VIEW_H);
    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = `rgba(6,10,34,${dark.toFixed(3)})`;
    lctx.fillRect(0, 0, VIEW_W, VIEW_H);
    lctx.globalCompositeOperation = 'destination-out';
    const punch = (wx, wy, radius) => {
      const sx = wx - cam.x;
      const sy = wy - cam.y;
      const g = lctx.createRadialGradient(sx, sy, 8, sx, sy, radius);
      g.addColorStop(0, 'rgba(0,0,0,0.95)');
      g.addColorStop(0.6, 'rgba(0,0,0,0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(sx, sy, radius, 0, Math.PI * 2);
      lctx.fill();
    };
    punch(player.p.x, player.p.y, PLAYER_LIGHT_RADIUS);
    for (const fire of world.state.fires) {
      if (fire.fuel > 0) punch(fire.x, fire.y, FIRE_LIGHT_RADIUS);
    }
    ctx.drawImage(lightCanvas, 0, 0);
  }

  function drawTexts(world, cam) {
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    for (const text of world.state.texts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, text.life));
      ctx.fillStyle = text.color;
      ctx.fillText(text.text, text.x - cam.x, text.y - cam.y);
    }
    ctx.globalAlpha = 1;
  }

  function draw(game, screen) {
    const { world, player, wolves } = game;
    const daylight = world.daylight();
    const night = world.isNight();
    const cam = camera(player.p);
    const t = performance.now();
    drawGround(world, daylight, cam);

    // One depth-sorted pass: trees, rocks, bushes, fires, wolves, player.
    const drawables = [];
    for (const node of world.state.trees) drawables.push({ y: node.y, fn: () => drawTree(node, cam, t) });
    for (const node of world.state.rocks) drawables.push({ y: node.y, fn: () => drawRock(node, cam) });
    for (const node of world.state.bushes) drawables.push({ y: node.y, fn: () => drawBush(node, cam) });
    for (const fire of world.state.fires) drawables.push({ y: fire.y, fn: () => drawFire(fire, cam, t) });
    for (const wolf of wolves.list) drawables.push({ y: wolf.y, fn: () => drawWolf(wolf, cam, night) });
    drawables.push({ y: player.p.y, fn: () => drawPlayer(player, cam, t) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.fn();

    drawLighting(world, player, cam, daylight);
    drawTexts(world, cam);

    // Nearest gatherable hint: a ring so the player always knows what E does.
    if (screen === 'play') {
      const hit = world.nearestNode(player.p.x, player.p.y);
      if (hit) {
        ctx.strokeStyle = 'rgba(255,233,168,0.9)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(hit.node.x - cam.x, hit.node.y - cam.y, 30, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#ffe9a8';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(hit.kind === 'wood' ? 'E — Chop wood' : hit.kind === 'stone' ? 'E — Mine stone' : 'E — Pick berries', hit.node.x - cam.x, hit.node.y - cam.y - 34);
      }
    }

    if (player.p.hurtFlash > 0) {
      ctx.fillStyle = `rgba(229,72,77,${(player.p.hurtFlash * 0.5).toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    return cam;
  }

  return { draw, camera };
}
