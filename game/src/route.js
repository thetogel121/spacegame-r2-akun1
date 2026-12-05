// The relay route: one packet, one leg timer, deliveries that refuel and
// pay, and a signal that decays if the courier dawdles.
import { CFG } from './config.js';

export function createRoute(world) {
  return { leg: 0, legTime: CFG.legTime, delivered: 0, signal: 1, done: false };
}

export function routeTarget(world, route) {
  if (route.leg >= world.relays.length) return world.home;
  return world.relays[route.leg];
}

export function updateRoute(route, dt, ship, world, onDeliver, onDecay) {
  if (route.done) return;
  route.legTime -= dt;
  route.signal = Math.max(0, route.legTime / CFG.legTime);
  if (route.legTime <= 0) {
    route.legTime = CFG.legTime;
    if (onDecay) onDecay(route);
  }
  const target = routeTarget(world, route);
  if (Math.hypot(target.x - ship.x, target.y - ship.y) < target.r + 30) {
    route.delivered++;
    route.leg++;
    route.legTime = CFG.legTime;
    ship.fuel = Math.min(CFG.fuelMax, ship.fuel + 34);
    if (route.leg >= world.relays.length) route.done = true;
    if (onDeliver) onDeliver(route, target);
  }
}

export function updateMeteors(world, dt, ship, onHit) {
  for (const m of world.meteors) {
    m.x += m.vx * dt; m.y += m.vy * dt; m.rot += m.spin * dt;
    const dx = m.x - m.zone.x, dy = m.y - m.zone.y;
    const d = Math.hypot(dx, dy);
    if (d > m.zone.r) { m.x = m.zone.x + (dx / d) * m.zone.r; m.y = m.zone.y + (dy / d) * m.zone.r; m.vx *= -1; m.vy *= -1; }
    if (Math.hypot(m.x - ship.x, m.y - ship.y) < m.r + 12) {
      if (onHit) onHit(m);
      m.x += (ship.x - m.x) * -2; m.y += (ship.y - m.y) * -2;
    }
  }
}

export function collectWisps(world, ship, onCollect) {
  for (const w of world.wisps) {
    if (w.taken) continue;
    if (Math.hypot(w.x - ship.x, w.y - ship.y) < 34) {
      w.taken = true;
      ship.fuel = Math.min(CFG.fuelMax, ship.fuel + CFG.wispFuel);
      if (onCollect) onCollect(w);
    }
  }
}
