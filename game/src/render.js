// All drawing for RELAY RUN: layered starfield, nebulae, ringed planets
// with atmosphere glow, the courier route, and the ship with its trail.
import { CFG } from './config.js';
import { routeTarget } from './route.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return { ctx, trail: [] };
}

export function drawGame(r, game, time) {
  const { ctx } = r;
  const world = game.world, ship = game.ship;
  const camX = clamp(ship.x - CFG.viewW / 2, 0, CFG.sectorW - CFG.viewW);
  const camY = clamp(ship.y - CFG.viewH / 2, 0, CFG.sectorH - CFG.viewH);
  drawBackdrop(ctx, world, camX, camY, time);
  drawRouteLine(ctx, game, camX, camY);
  drawStations(ctx, world, camX, camY, time, game);
  for (const p of world.planets) drawPlanet(ctx, p, camX, camY);
  drawMeteors(ctx, world, camX, camY);
  drawWisps(ctx, world, camX, camY, time);
  drawPrediction(ctx, game, camX, camY);
  drawParticles(ctx, game, camX, camY);
  drawShip(ctx, ship, camX, camY, time);
  drawTrail(ctx, r, game, camX, camY);
  drawDust(ctx, game);
  drawVignette(ctx);
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function drawBackdrop(ctx, world, camX, camY, time) {
  const bg = ctx.createLinearGradient(0, 0, 0, CFG.viewH);
  bg.addColorStop(0, '#070a16'); bg.addColorStop(0.55, '#0c1424'); bg.addColorStop(1, '#120b1c');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
  for (const n of world.nebulae) {
    const x = n.x - camX, y = n.y - camY;
    if (x < -n.r || x > CFG.viewW + n.r || y < -n.r || y > CFG.viewH + n.r) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, n.r);
    g.addColorStop(0, n.color + Math.round(n.a * 255).toString(16).padStart(2, '0'));
    g.addColorStop(1, n.color + '00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, n.r, 0, 6.2832); ctx.fill();
  }
  for (const s of world.stars) {
    const sx = s.x - camX * s.z, sy = s.y - camY * s.z;
    if (sx < 0 || sx > CFG.viewW || sy < 0 || sy > CFG.viewH) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + s.tw);
    ctx.globalAlpha = tw * (0.35 + s.z * 0.65);
    ctx.fillStyle = '#e8f0ff';
    ctx.fillRect(sx, sy, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}

function drawRouteLine(ctx, game, camX, camY) {
  const pts = [game.world.home, ...game.world.relays];
  ctx.strokeStyle = 'rgba(126,224,200,0.4)';
  ctx.lineWidth = 2; ctx.setLineDash([10, 10]);
  ctx.beginPath();
  pts.forEach((p, i) => {
    const x = p.x - camX, y = p.y - camY;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  const target = routeTarget(game.world, game.route);
  const tx = target.x - camX, ty = target.y - camY;
  ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(game.ship.x - camX, game.ship.y - camY); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.fillStyle = '#ffd75e';
  ctx.beginPath(); ctx.arc(tx, ty, 5, 0, 6.2832); ctx.fill();
}

function drawStations(ctx, world, camX, camY, time, game) {
  const hx = world.home.x - camX, hy = world.home.y - camY;
  ctx.fillStyle = '#7ee0c8';
  ctx.fillRect(hx - 12, hy - 12, 24, 24);
  ctx.fillStyle = '#0c1424';
  ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center';
  ctx.fillText('H', hx, hy + 6);
  ctx.fillStyle = '#e8f0ff'; ctx.font = 'bold 13px monospace';
  ctx.fillText('HOME · KESTREL PORT', hx, hy + 44);
  world.relays.forEach((relay, i) => {
    const x = relay.x - camX, y = relay.y - camY;
    if (x < -80 || x > CFG.viewW + 80 || y < -80 || y > CFG.viewH + 80) return;
    const delivered = i < game.route.delivered;
    const active = i === game.route.leg && game.phase === 'playing';
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.6 + i);
    ctx.strokeStyle = active ? '#ffd75e' : (delivered ? '#7ee0c8' : '#8aa4c4');
    ctx.lineWidth = active ? 3 : 2;
    ctx.beginPath(); ctx.arc(x, y, relay.r + (active ? pulse * 6 : 0), 0, 6.2832); ctx.stroke();
    ctx.fillStyle = delivered ? '#7ee0c8' : (active ? '#ffd75e' : '#c4d4e8');
    ctx.save(); ctx.translate(x, y); ctx.rotate(0.785);
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
    ctx.fillStyle = '#e8f0ff'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
    ctx.fillText((delivered ? '✓ ' : '') + 'RELAY ' + (i + 1) + (active ? ' ◀ NEXT' : ''), x, y + relay.r + 20);
  });
}

function drawPlanet(ctx, p, camX, camY) {
  const x = p.x - camX, y = p.y - camY;
  if (x < -p.r * 2 || x > CFG.viewW + p.r * 2 || y < -p.r * 2 || y > CFG.viewH + p.r * 2) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(x, y, p.r * 0.8, x, y, p.r * 1.45);
  glow.addColorStop(0, p.colors.base + '44'); glow.addColorStop(1, p.colors.base + '00');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, p.r * 1.45, 0, 6.2832); ctx.fill();
  ctx.restore();
  const g = ctx.createRadialGradient(x - p.r * 0.35, y - p.r * 0.4, p.r * 0.1, x, y, p.r);
  g.addColorStop(0, p.colors.light); g.addColorStop(0.45, p.colors.base); g.addColorStop(1, p.colors.dark);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.2832); ctx.fill();
  ctx.fillStyle = 'rgba(3,5,12,0.5)';
  ctx.beginPath(); ctx.arc(x + p.r * 0.3, y + p.r * 0.25, p.r * 0.92, 0, 6.2832); ctx.fill();
  for (const c of p.craters) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.arc(x + Math.cos(c.a) * p.r * c.d, y + Math.sin(c.a) * p.r * c.d, c.r, 0, 6.2832); ctx.fill();
  }
  if (p.ring) {
    ctx.strokeStyle = 'rgba(220,210,190,0.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y, p.r * 1.5, p.r * 0.42, -0.4, 0, 6.2832); ctx.stroke();
  }
  ctx.setLineDash([6, 8]); ctx.strokeStyle = 'rgba(255,215,94,0.65)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, p.r + CFG.slingRadius, 0, 6.2832); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#e8f0ff'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center';
  ctx.fillText(p.name.toUpperCase(), x, y + p.r + 24);
  ctx.fillStyle = '#ffd75e'; ctx.font = '13px monospace';
  ctx.fillText('SLINGSHOT RING — SKIM IT FOR SPEED', x, y + p.r + 44);
}

function drawMeteors(ctx, world, camX, camY) {
  for (const m of world.meteors) {
    const x = m.x - camX, y = m.y - camY;
    if (x < -30 || x > CFG.viewW + 30 || y < -30 || y > CFG.viewH + 30) continue;
    ctx.save(); ctx.translate(x, y); ctx.rotate(m.rot);
    ctx.fillStyle = '#8a7a68';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.2832, rr = m.r * m.verts[i];
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawWisps(ctx, world, camX, camY, time) {
  for (const w of world.wisps) {
    if (w.taken) continue;
    const x = w.x - camX, y = w.y - camY;
    if (x < -30 || x > CFG.viewW + 30 || y < -30 || y > CFG.viewH + 30) continue;
    const pulse = 0.6 + 0.4 * Math.sin(time * 3 + w.phase);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(x, y, 0, x, y, 26);
    halo.addColorStop(0, 'rgba(126,224,200,0.5)'); halo.addColorStop(1, 'rgba(126,224,200,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(x, y, 26, 0, 6.2832); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#7ee0c8';
    ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawPrediction(ctx, game, camX, camY) {
  const ship = game.ship;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed < 60 || game.phase !== 'playing') return;
  let px = ship.x, py = ship.y, vx = ship.vx, vy = ship.vy;
  ctx.fillStyle = 'rgba(232,240,255,0.75)';
  for (let i = 1; i <= 10; i++) {
    for (const p of game.world.planets) {
      const dx = p.x - px, dy = p.y - py;
      const d = Math.hypot(dx, dy) || 1;
      if (d > p.r + 26) {
        const pull = CFG.planetGravity / Math.max(d * d, 90000);
        vx += (dx / d) * pull * (1 / 6) * 60 / 10;
        vy += (dy / d) * pull * (1 / 6) * 60 / 10;
      }
    }
    px += vx * 0.12; py += vy * 0.12;
    ctx.beginPath(); ctx.arc(px - camX, py - camY, 2.5, 0, 6.2832); ctx.fill();
  }
}

function drawParticles(ctx, game, camX, camY) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - camX - 2, p.y - camY - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, ship, camX, camY, time) {
  const x = ship.x - camX, y = ship.y - camY;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + 8 * Math.sin(time * 30);
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath(); ctx.moveTo(-13, 5); ctx.lineTo(-13 - flick, 0); ctx.lineTo(-13, -5); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#eaf6ff';
  ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(-11, 9); ctx.lineTo(-6, 0); ctx.lineTo(-11, -9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7ee0c8';
  ctx.beginPath(); ctx.arc(2, 0, 3.5, 0, 6.2832); ctx.fill();
  ctx.restore();
  if (ship.boosted || ship.boostTime > 0) {
    ctx.strokeStyle = 'rgba(255,215,94,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 26, 0, 6.2832); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,215,94,0.4)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, 36 + 4 * Math.sin(time * 6), 0, 6.2832); ctx.stroke();
  }
  ctx.fillStyle = '#e8f0ff'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
  ctx.fillText('RV SWIFT', x, y + 30);
}

function drawTrail(ctx, r, game, camX, camY) {
  if (game.ship.thrusting && game.phase === 'playing') {
    r.trail.push({ x: game.ship.x, y: game.ship.y });
    if (r.trail.length > 30) r.trail.shift();
  } else if (r.trail.length) r.trail.shift();
  for (let i = 0; i < r.trail.length; i++) {
    const p = r.trail[i];
    ctx.globalAlpha = (i / r.trail.length) * 0.35;
    ctx.fillStyle = '#8cdcff';
    ctx.beginPath(); ctx.arc(p.x - camX, p.y - camY, 3.5, 0, 6.2832); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawDust(ctx, game) {
  ctx.fillStyle = 'rgba(180,200,230,0.16)';
  for (let i = 0; i < 26; i++) {
    const px = ((i * 397 + game.time * 6) % (CFG.viewW + 60)) - 30;
    const py = (i * 211) % CFG.viewH;
    ctx.beginPath(); ctx.arc(px, py, 1.6 + (i % 3), 0, 6.2832); ctx.fill();
  }
}

function drawVignette(ctx) {
  const g = ctx.createRadialGradient(CFG.viewW / 2, CFG.viewH / 2, CFG.viewH * 0.42, CFG.viewW / 2, CFG.viewH / 2, CFG.viewH * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
}
