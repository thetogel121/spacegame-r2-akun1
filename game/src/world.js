// Sector generation for RELAY RUN: a zigzag relay chain, heavy planets for
// slingshots, signal wisps to skim, and meteor drifts to dodge.
import { CFG } from './config.js';

const PLANET_NAMES = ['Gallow', 'Pell', 'Noria', 'Kestrel Prime', 'Brume', 'Sable'];
const WISP_NAMES = ['wisp', 'ember', 'mote', 'spark'];

export function generateSector(rng) {
  const stars = [];
  for (let i = 0; i < 460; i++) {
    stars.push({ x: rng.range(0, CFG.sectorW), y: rng.range(0, CFG.sectorH), z: rng.pick([0.15, 0.4, 0.75]), r: rng.range(0.6, 2.2), tw: rng.range(0, 6.28) });
  }
  const nebulae = [];
  const nebColors = ['#1d3a5e', '#2c1d4e', '#143c3a', '#40202e', '#1d2b52'];
  for (let i = 0; i < 9; i++) {
    nebulae.push({ x: rng.range(200, CFG.sectorW - 200), y: rng.range(200, CFG.sectorH - 200), r: rng.range(280, 540), color: nebColors[i % nebColors.length], a: rng.range(0.35, 0.6) });
  }
  const planets = [];
  const spots = [
    { x: 950, y: 2400 }, { x: 1750, y: 900 }, { x: 2450, y: 2600 },
    { x: 3150, y: 1000 }, { x: 3900, y: 2500 }, { x: 4550, y: 1100 },
  ];
  const palette = [
    { base: '#a83a4a', dark: '#6e222e', light: '#d35f6e' },
    { base: '#3f7d8c', dark: '#24505c', light: '#6fb3c2' },
    { base: '#b4622d', dark: '#7a3a18', light: '#e08a4c' },
    { base: '#5e4a8c', dark: '#3a2c5c', light: '#8a74b8' },
    { base: '#2d7a52', dark: '#1a4a30', light: '#4aa877' },
    { base: '#8c8a7a', dark: '#5c5a4e', light: '#b5b3a6' },
  ];
  spots.forEach((s, i) => {
    planets.push({
      x: s.x + rng.range(-80, 80), y: s.y + rng.range(-80, 80),
      r: rng.range(110, 175), name: PLANET_NAMES[i], colors: palette[i],
      ring: rng.chance(0.5), craters: Array.from({ length: 7 }, () => ({ a: rng.range(0, 6.28), d: rng.range(0.2, 0.8), r: rng.range(6, 20) })),
    });
  });
  const home = { x: 300, y: 1700, r: 60 };
  const relays = [
    { x: 900, y: 900, r: 36 }, { x: 1600, y: 2100, r: 36 },
    { x: 2300, y: 900, r: 36 }, { x: 3000, y: 2200, r: 36 },
    { x: 3650, y: 1000, r: 36 }, { x: 4250, y: 2300, r: 36 },
    { x: 4700, y: 1400, r: 36 }, { x: 4950, y: 2200, r: 36 },
  ];
  const wisps = [];
  for (let i = 0; i < 26; i++) {
    wisps.push({
      x: rng.range(500, CFG.sectorW - 300), y: rng.range(300, CFG.sectorH - 300),
      taken: false, phase: rng.range(0, 6.28), kind: rng.pick(WISP_NAMES),
    });
  }
  const meteors = [];
  const zones = [
    { x: 1250, y: 1500, r: 260 }, { x: 2650, y: 1550, r: 280 }, { x: 3950, y: 1650, r: 260 },
  ];
  for (const z of zones) {
    for (let i = 0; i < 16; i++) {
      const a = rng.range(0, 6.2832), d = rng.range(0, z.r);
      meteors.push({
        x: z.x + Math.cos(a) * d, y: z.y + Math.sin(a) * d,
        vx: rng.range(-26, 26), vy: rng.range(-26, 26),
        r: rng.range(7, 17), rot: rng.range(0, 6.28), spin: rng.range(-1.2, 1.2),
        verts: Array.from({ length: 6 }, () => rng.range(0.7, 1.3)),
        zone: z,
      });
    }
  }
  return { stars, nebulae, planets, home, relays, wisps, meteors, bounds: { w: CFG.sectorW, h: CFG.sectorH } };
}

export function relayLabel(i, total) {
  return `RELAY ${i + 1}/${total}`;
}
