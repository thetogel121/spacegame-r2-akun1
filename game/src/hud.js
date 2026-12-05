// Heads-up display for RELAY RUN: relay leg, packet integrity, speed,
// resource totals, and the courier's log beside the sector chart.
import { CFG } from './config.js';
import { logKindColor } from './log.js';
import { routeTarget } from './route.js';

export function drawHud(ctx, game, time) {
  const ship = game.ship;
  const route = game.route;
  const phase = game.phase;
  ctx.fillStyle = 'rgba(4,7,14,0.72)';
  ctx.fillRect(0, 0, CFG.viewW, 64);
  ctx.fillStyle = '#e8f0ff'; ctx.font = 'bold 22px monospace'; ctx.textAlign = 'left';
  ctx.fillText('RELAY RUN', 18, 28);
  ctx.fillStyle = '#8aa4c4'; ctx.font = '14px monospace';
  ctx.fillText('KESTREL BELT COURIER · ' + (route.done ? 'ROUTE COMPLETE' : 'NEXT: ' + (route.leg + 1) + '/8 RELAYS'), 18, 50);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd75e'; ctx.font = 'bold 20px monospace';
  ctx.fillText('◆ ' + game.cores + ' DATA', CFG.viewW - 18, 28);
  ctx.fillStyle = '#8aa4c4'; ctx.font = '14px monospace';
  ctx.fillText('SPEED ' + Math.round(Math.hypot(ship.vx, ship.vy)) + ' · DELIVERED ' + route.delivered + '/8', CFG.viewW - 18, 50);
  ctx.textAlign = 'left';
  drawBar(ctx, 18, 72, 210, 'FUEL', ship.fuel, CFG.fuelMax, '#2dd4bf');
  drawBar(ctx, 248, 72, 210, 'HULL', ship.hull, CFG.hullMax, '#f2994a');
  const legColor = route.signal > 0.35 ? '#ffd75e' : '#ff7a6e';
  drawBar(ctx, 478, 72, 210, 'PACKET SIGNAL', route.legTime, CFG.legTime, legColor, Math.ceil(route.legTime) + 's');
  drawLog(ctx, game, time);
  drawMinimap(ctx, game);
  if (game.banner) {
    ctx.fillStyle = 'rgba(4,7,14,0.8)';
    const w = ctx.measureText(game.banner).width + 36;
    ctx.fillRect(CFG.viewW / 2 - w / 2, CFG.viewH - 58, w, 34);
    ctx.fillStyle = '#ffd75e'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center';
    ctx.fillText(game.banner, CFG.viewW / 2, CFG.viewH - 35);
  }
  ctx.textAlign = 'left';
  if (phase === 'title') {
    ctx.fillStyle = 'rgba(4,7,14,0.78)';
    ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
    ctx.fillStyle = '#ffd75e'; ctx.font = 'bold 54px monospace'; ctx.textAlign = 'center';
    ctx.fillText('RELAY RUN', CFG.viewW / 2, 210);
    ctx.fillStyle = '#e8f0ff'; ctx.font = '20px monospace';
    ctx.fillText('Eight relays. One packet. A signal that decays every 48 seconds.', CFG.viewW / 2, 256);
    ctx.fillText('Skim planet rings for slingshot speed. Skim wisps for fuel.', CFG.viewW / 2, 286);
    ctx.font = 'bold 18px monospace'; ctx.fillStyle = '#7ee0c8';
    ctx.fillText('W / ↑ thrust · A D turn · S brake · SPACE or CLICK to fly · P pause · R restart · M mute', CFG.viewW / 2, 350);
    ctx.fillText('Press SPACE to start', CFG.viewW / 2, 396);
  } else if (phase === 'paused') {
    ctx.fillStyle = 'rgba(4,7,14,0.72)';
    ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
    ctx.fillStyle = '#e8f0ff'; ctx.font = 'bold 40px monospace'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P to resume', CFG.viewW / 2, CFG.viewH / 2);
  } else if (phase === 'won') {
    ctx.fillStyle = 'rgba(4,7,14,0.6)';
    ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
    ctx.fillStyle = '#ffd75e'; ctx.font = 'bold 52px monospace'; ctx.textAlign = 'center';
    ctx.fillText('ROUTE COMPLETE', CFG.viewW / 2, CFG.viewH / 2 - 18);
    ctx.fillStyle = '#e8f0ff'; ctx.font = '22px monospace';
    ctx.fillText('All 8 relays delivered. ' + game.cores + ' data · ' + Math.round(game.time) + 's · Press R to fly again', CFG.viewW / 2, CFG.viewH / 2 + 24);
  } else if (phase === 'lost') {
    ctx.fillStyle = 'rgba(4,7,14,0.72)';
    ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
    ctx.fillStyle = '#ff7a6e'; ctx.font = 'bold 52px monospace'; ctx.textAlign = 'center';
    ctx.fillText('SHIP LOST', CFG.viewW / 2, CFG.viewH / 2 - 18);
    ctx.fillStyle = '#e8f0ff'; ctx.font = '22px monospace';
    ctx.fillText(game.lostReason + ' · Press R to fly again', CFG.viewW / 2, CFG.viewH / 2 + 24);
  }
  if (phase === 'playing' || phase === 'paused') {
    ctx.fillStyle = '#8aa4c4'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center';
    const target = routeTarget(game.world, route);
    const label = route.done ? 'ROUTE COMPLETE — FLY HOME' : 'DELIVER TO ' + (route.leg + 1) + '/8 · ' + Math.round(Math.hypot(target.x - ship.x, target.y - ship.y)) + 'm';
    ctx.fillText(label, CFG.viewW / 2, CFG.viewH - 20);
  }
  ctx.textAlign = 'left';
}

function drawBar(ctx, x, y, w, label, value, max, color, rightText) {
  ctx.fillStyle = '#8aa4c4'; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'left';
  ctx.fillText(label, x, y);
  ctx.textAlign = 'right';
  ctx.fillText(rightText || (Math.round((value / max) * 100) + '%'), x + w, y);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y + 6, w, 14);
  ctx.fillStyle = color;
  ctx.fillRect(x, y + 6, w * Math.max(0, Math.min(1, value / max)), 14);
}

function drawLog(ctx, game, time) {
  const x = CFG.viewW - 318, y = 80, w = 300, h = 208;
  ctx.fillStyle = 'rgba(4,7,14,0.6)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#8aa4c4'; ctx.font = 'bold 14px monospace';
  ctx.fillText("COURIER'S LOG", x + 14, y + 22);
  ctx.font = '13px monospace';
  game.log.entries.forEach((e, i) => {
    const ly = y + 46 + i * 21;
    ctx.fillStyle = logKindColor(e.kind);
    const shown = truncate(ctx, '• ' + e.text, w - 28);
    ctx.fillText(shown, x + 14, ly);
  });
}

function truncate(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  while (text.length > 4 && ctx.measureText(text + '…').width > maxW) text = text.slice(0, -1);
  return text + '…';
}

function drawMinimap(ctx, game) {
  const w = 210, h = 138, x = CFG.viewW - w - 18, y = CFG.viewH - h - 18;
  ctx.fillStyle = 'rgba(4,7,14,0.6)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#8aa4c4'; ctx.font = 'bold 12px monospace';
  ctx.fillText('ROUTE CHART', x, y - 6);
  const sx = w / CFG.sectorW, sy = h / CFG.sectorH;
  ctx.strokeStyle = 'rgba(126,224,200,0.7)'; ctx.lineWidth = 1;
  ctx.beginPath();
  const pts = [game.world.home, ...game.world.relays];
  pts.forEach((p, i) => { if (i === 0) ctx.moveTo(x + p.x * sx, y + p.y * sy); else ctx.lineTo(x + p.x * sx, y + p.y * sy); });
  ctx.stroke();
  for (const p of game.world.planets) {
    ctx.fillStyle = 'rgba(140,150,175,0.8)';
    ctx.beginPath(); ctx.arc(x + p.x * sx, y + p.y * sy, 3, 0, 6.2832); ctx.fill();
  }
  game.world.relays.forEach((r, i) => {
    ctx.fillStyle = i < game.route.delivered ? '#7ee0c8' : (i === game.route.leg ? '#ffd75e' : '#8aa4c4');
    ctx.beginPath(); ctx.arc(x + r.x * sx, y + r.y * sy, 3, 0, 6.2832); ctx.fill();
  });
  const ship = game.ship;
  ctx.fillStyle = '#ffffff';
  ctx.save(); ctx.translate(x + ship.x * sx, y + ship.y * sy); ctx.rotate(ship.angle);
  ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, 3.5); ctx.lineTo(-4, -3.5); ctx.closePath(); ctx.fill();
  ctx.restore();
}
