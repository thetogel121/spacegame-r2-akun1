// RELAY RUN entrypoint (Node 22, standard library only): the game is this
// directory's game/ folder — plain static files a desktop browser loads
// offline (game/index.html and its ES modules, no library, no network
// request). The program copies game/ and screenshots/ beside this file to
// /output and writes /output/dossier.json, the summary the judge reads,
// with the vendored make.fun library. Screenshots are real renders of the
// game's own staged setups, captured with the local CDP harness.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, in
// all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- local pre-flight: every refusal buildDossier could make, listed ----

function walkTree(dir: string, rel: string, files: { path: string; bytes: number }[], dirs: string[]) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const path = rel === '' ? e.name : `${rel}/${e.name}`;
    if (e.isDirectory()) { dirs.push(path); walkTree(join(dir, e.name), path, files, dirs); }
    else if (e.isFile()) files.push({ path, bytes: lstatSync(join(dir, e.name)).size });
    else files.push({ path, bytes: -1 });
  }
}

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  const files: { path: string; bytes: number }[] = [];
  const dirs: string[] = [];
  try {
    walkTree(gameDir, '', files, dirs);
  } catch {
    found.push('dossier: game/ cannot be read');
  }
  if (files.length + dirs.length > (caps.game_max_files ?? Infinity)) {
    found.push(`dossier cap: game/ has ${n(files.length + dirs.length)} entries (max ${n(caps.game_max_files ?? 0)})`);
  }
  const total = files.reduce((s, f) => s + Math.max(0, f.bytes), 0);
  if (total > (caps.game_max_bytes ?? Infinity)) {
    found.push(`dossier cap: game/ files come to ${n(total)} bytes (max ${n(caps.game_max_bytes ?? 0)})`);
  }
  for (const f of files) {
    if (Buffer.byteLength(f.path) > GAME_PATH_MAX_BYTES) found.push(`dossier cap: game/${f.path} path over ${n(GAME_PATH_MAX_BYTES)} bytes`);
    if (f.bytes < 0) found.push(`dossier: game/${f.path} is a link or special file`);
  }
  const index = files.find((f) => f.path === 'index.html');
  if (!index) found.push('dossier: game/index.html is missing');
  else if (index.bytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: game/index.html is ${n(index.bytes)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
  const shotsDir = join(dir, 'screenshots');
  let shots: string[] = [];
  try {
    shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
  } catch {
    found.push('dossier: screenshots/ is missing');
  }
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
  if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(maxShots)})`);
  for (const name of shots) {
    const bytes = lstatSync(join(shotsDir, name)).size;
    if (bytes > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${n(bytes)} bytes (max ${n(maxShotBytes)})`);
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} reasons):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}

console.log('RELAY RUN entry built: game, screenshots and dossier written.');
