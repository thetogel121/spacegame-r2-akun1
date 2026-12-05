// RELAY RUN: a packet courier route across the Kestrel Belt.
import { CFG } from './config.js';
import { makeRng } from './random.js';
import { generateSector } from './world.js';
import { createShip, updateShip } from './ship.js';
import { createRoute, updateRoute, updateMeteors, collectWisps } from './route.js';
import { createLog, addLog } from './log.js';
import { createInput, consumeEdges } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, drawGame } from './render.js';
import { drawHud } from './hud.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CFG.viewW;
canvas.height = CFG.viewH;
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || CFG.seedDefault;

function createGame(seedValue) {
  const rng = makeRng(seedValue);
  const world = generateSector(rng);
  const ship = createShip(world.home.x + 170, world.home.y);
  const game = {
    world, ship, route: createRoute(world), log: createLog(),
    particles: [], phase: 'title', time: 0, cores: 0,
    banner: '', bannerTime: 0, hitCooldown: 0, lostReason: '',
    seed: seedValue,
  };
  addLog(game.log, 'Packet sealed. Eight relays. Go.', 'info');
  addLog(game.log, 'Signal decays in 48s a leg. Do not dawdle.', 'warn');
  return game;
}

function spawnParticles(game, count, x, y, color, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.2832;
    const s = Math.random() * speed;
    game.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.5, maxLife: 1, color });
  }
}

function update(game, dt) {
  const edges = consumeEdges(input);
  if (edges.mute) {
    const muted = audio.toggleMute();
    addLog(game.log, muted ? 'Audio muted.' : 'Audio on.', 'info');
  }
  if (game.phase === 'title') {
    if (edges.start) { game.phase = 'playing'; audio.unlock(); }
    game.time += dt;
    return;
  }
  if (game.phase === 'won' || game.phase === 'lost') {
    if (edges.restart) {
      const fresh = createGame(seed);
      Object.assign(game, fresh);
    }
    game.time += dt;
    return;
  }
  if (edges.pause) game.phase = game.phase === 'playing' ? 'paused' : 'playing';
  if (game.phase !== 'playing') return;
  if (edges.restart) {
    const fresh = createGame(seed);
    Object.assign(game, fresh);
    return;
  }
  game.time += dt;
  game.hitCooldown = Math.max(0, game.hitCooldown - dt);
  if (game.bannerTime > 0) {
    game.bannerTime -= dt;
    if (game.bannerTime <= 0) game.banner = '';
  }
  const wasBoosted = game.ship.boosted;
  updateShip(game.ship, input, dt, game.world, (kind, planet) => {
    if (kind === 'crash') {
      addLog(game.log, 'Hull scraped on ' + planet.name + '. -10 hull.', 'warn');
      audio.warn();
      spawnParticles(game, 10, game.ship.x, game.ship.y, '#f2994a', 120);
    }
  });
  if (game.ship.boosted && !wasBoosted) {
    addLog(game.log, 'SLINGSHOT off ' + nearestPlanet(game) + '!', 'find');
    game.banner = 'SLINGSHOT! RIDE THE GRAVITY RING';
    game.bannerTime = 2.2;
    audio.boost();
    spawnParticles(game, 12, game.ship.x, game.ship.y, '#ffd75e', 140);
  }
  if (game.ship.thrusting) {
    const bx = game.ship.x - Math.cos(game.ship.angle) * 14;
    const by = game.ship.y - Math.sin(game.ship.angle) * 14;
    spawnParticles(game, 1, bx, by, '#8cdcff', 60);
  }
  updateRoute(game.route, dt, game.ship, game.world, (route) => {
    game.cores += 20;
    addLog(game.log, 'Relay ' + route.delivered + ' delivered. +34 fuel, 20 data.', 'good');
    audio.deliver();
    spawnParticles(game, 16, game.ship.x, game.ship.y, '#ffd75e', 160);
    if (route.done) {
      game.phase = 'won';
      audio.win();
      addLog(game.log, 'Route complete. Packet intact.', 'good');
    }
  }, () => {
    game.cores = Math.max(0, game.cores - 10);
    addLog(game.log, 'Signal decayed. -10 data cores.', 'warn');
    audio.warn();
  });
  collectWisps(game.world, game.ship, (w) => {
    game.cores += CFG.wispCores;
    addLog(game.log, 'Signal ' + w.kind + ' skimmed. +' + CFG.wispCores + ' data, +fuel.', 'good');
    audio.wisp();
    spawnParticles(game, 8, w.x, w.y, '#7ee0c8', 90);
  });
  updateMeteors(game.world, dt, game.ship, (m) => {
    if (game.hitCooldown > 0) return;
    game.hitCooldown = 0.8;
    game.ship.hull = Math.max(0, game.ship.hull - CFG.meteorDamage);
    addLog(game.log, 'Meteor strike. -' + CFG.meteorDamage + ' hull.', 'warn');
    audio.warn();
    spawnParticles(game, 12, game.ship.x, game.ship.y, '#c4b49a', 140);
  });
  if (game.ship.fuel <= 0 && Math.hypot(game.ship.vx, game.ship.vy) < 4 && !game.route.done) {
    game.phase = 'lost';
    game.lostReason = 'Out of fuel, drifting';
    addLog(game.log, 'Out of fuel. The packet never arrived.', 'warn');
  }
  if (game.ship.dead) {
    game.phase = 'lost';
    game.lostReason = 'Hull destroyed';
    addLog(game.log, 'Hull destroyed. The packet is lost.', 'warn');
  }
  for (const p of game.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
}

function nearestPlanet(game) {
  let best = null, bestD = 1e9;
  for (const p of game.world.planets) {
    const d = Math.hypot(p.x - game.ship.x, p.y - game.ship.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best ? best.name : 'a planet';
}

function frame(game, now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000);
  frame.last = now;
  update(game, dt);
  const ctx = renderer.ctx;
  if (game.phase === 'title' || game.phase === 'won' || game.phase === 'lost') {
    drawGame(renderer, game, game.time);
  } else {
    drawGame(renderer, game, game.time);
  }
  drawHud(ctx, game, game.time);
  requestAnimationFrame((t) => frame(game, t));
}

let game = createGame(seed);
const shotName = params.get('shot');
if (shotName) stageShot(game, shotName);
window.__gameDebug = { get game() { return game; } };
requestAnimationFrame((t) => frame(game, t));
window.__gameState = () => {
  return [game.phase, 'Fuel ' + Math.round(game.ship.fuel), 'Hull ' + Math.round(game.ship.hull), 'Delivered ' + game.route.delivered + ' of 8 relays', game.cores + ' data cores', 'Objective: deliver the packet to every relay before its signal decays.'].join('. ');
};
