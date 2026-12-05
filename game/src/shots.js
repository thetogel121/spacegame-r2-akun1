// Staged setups for the four screenshots: title, mid-route, slingshot
// skim and the completed route. Same seed, same sector, no randomness.
import { CFG } from './config.js';

export function stageShot(game, name) {
  game.phase = 'playing';
  if (name === 'start') {
    game.phase = 'title';
    return;
  }
  if (name === 'route') {
    game.route.delivered = 2; game.route.leg = 2; game.route.legTime = 41;
    game.cores = 40;
    game.ship.x = 1200; game.ship.y = 1400; game.ship.vx = 120; game.ship.vy = 90; game.ship.angle = 0.6;
    game.ship.fuel = 92; game.ship.hull = 88;
    game.log.entries = [
      { text: 'Relay 2 delivered. +34 fuel, 20 data.', kind: 'good' },
      { text: 'Signal decays in 48s a leg. Do not dawdle.', kind: 'warn' },
      { text: 'Packet sealed. Eight relays. Go.', kind: 'info' },
    ];
    return;
  }
  if (name === 'sling') {
    game.route.delivered = 4; game.route.leg = 4; game.route.legTime = 22;
    game.cores = 85;
    const p = game.world.planets[3];
    game.ship.x = p.x + p.r + 180; game.ship.y = p.y - 90;
    game.ship.vx = 60; game.ship.vy = -20; game.ship.angle = -0.4;
    game.ship.boosted = true; game.ship.boostTime = 0.6;
    game.ship.fuel = 100; game.ship.hull = 100;
    game.log.entries = [
      { text: 'Meteor drift ahead — thread it.', kind: 'warn' },
      { text: 'Relay 4 delivered. +34 fuel, 20 data.', kind: 'good' },
      { text: 'SLINGSHOT off Kestrel Prime!', kind: 'find' },
      { text: 'Signal decays in 48s a leg. Do not dawdle.', kind: 'warn' },
      { text: 'Packet sealed. Eight relays. Go.', kind: 'info' },
    ];
    return;
  }
  if (name === 'end') {
    game.route.delivered = 8; game.route.leg = 8; game.route.legTime = 48; game.route.done = true;
    game.cores = 190; game.phase = 'won'; game.time = 296;
    game.ship.x = game.world.home.x + 170; game.ship.y = game.world.home.y - 60;
    game.ship.vx = 0; game.ship.vy = 0; game.ship.angle = 0.3;
    game.log.entries = [
      { text: 'Packet intact. Kestrel Port confirms.', kind: 'good' },
      { text: 'Relay 8 delivered. Route complete.', kind: 'good' },
      { text: 'Signal decays in 48s a leg. Do not dawdle.', kind: 'warn' },
      { text: 'Packet sealed. Eight relays. Go.', kind: 'info' },
    ];
    return;
  }
}
