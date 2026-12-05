// Courier ship physics: thrust, drift, gravity wells and the slingshot
// boost earned by skimming a planet's gravity ring.
import { CFG } from './config.js';

export function createShip(x, y) {
  return { x, y, vx: 0, vy: 0, angle: 0, fuel: CFG.fuelMax, hull: CFG.hullMax, thrusting: false, turning: 0, dead: false, boosted: false, boostTime: 0 };
}

export function updateShip(ship, input, dt, world, onEvent) {
  if (ship.dead) return;
  const turn = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  ship.turning = turn;
  ship.angle += turn * CFG.shipTurn * dt;
  ship.thrusting = false;
  if (input.thrust && ship.fuel > 0) {
    ship.thrusting = true;
    ship.fuel = Math.max(0, ship.fuel - CFG.fuelBurn * dt);
    ship.vx += Math.cos(ship.angle) * CFG.shipThrust * dt;
    ship.vy += Math.sin(ship.angle) * CFG.shipThrust * dt;
  }
  if (input.brake) {
    ship.vx *= Math.max(0, 1 - 2.4 * dt);
    ship.vy *= Math.max(0, 1 - 2.4 * dt);
  }
  ship.boosted = false;
  for (const p of world.planets) {
    const dx = p.x - ship.x, dy = p.y - ship.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > p.r + 26) {
      const pull = CFG.planetGravity / Math.max(d * d, 90000);
      ship.vx += (dx / d) * pull * dt * 60;
      ship.vy += (dy / d) * pull * dt * 60;
      if (d < p.r + CFG.slingRadius && Math.hypot(ship.vx, ship.vy) > 120) {
        ship.boosted = true;
        ship.boostTime = 0.6;
      }
    } else if (d < p.r + 14) {
      const nx = -dx / d, ny = -dy / d;
      const dot = ship.vx * nx + ship.vy * ny;
      if (dot < 0) {
        ship.vx -= 1.6 * dot * nx; ship.vy -= 1.6 * dot * ny;
        ship.hull = Math.max(0, ship.hull - 10);
        if (onEvent) onEvent('crash', p);
      }
      ship.x = p.x + nx * (p.r + 14); ship.y = p.y + ny * (p.r + 14);
    }
  }
  if (ship.boostTime > 0) {
    ship.boostTime -= dt;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 40) {
      ship.vx *= 1 + (CFG.slingBoost - 1) * dt * 2.2;
      ship.vy *= 1 + (CFG.slingBoost - 1) * dt * 2.2;
    }
  }
  const damp = Math.max(0, 1 - CFG.shipDrag * dt);
  ship.vx *= damp; ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CFG.shipMaxSpeed) { ship.vx *= CFG.shipMaxSpeed / speed; ship.vy *= CFG.shipMaxSpeed / speed; }
  ship.x += ship.vx * dt; ship.y += ship.vy * dt;
  ship.x = Math.max(20, Math.min(CFG.sectorW - 20, ship.x));
  ship.y = Math.max(20, Math.min(CFG.sectorH - 20, ship.y));
  if (ship.hull <= 0) ship.dead = true;
}
