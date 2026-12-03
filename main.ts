// main.ts — Letterfall's hand-in program (Node 22, standard library only).
//
// It copies this repository's game/ and screenshots/ beside this file to
// /output and writes /output/dossier.json with the vendored make.fun
// library, the summary the judge reads. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse.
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
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(refusalHints(out));
  process.exitCode = 1;
}

// refusalHints lists the plain reasons buildDossier might have refused,
// so a local run shows what to fix before submitting.
function refusalHints(dir: string): string {
  const hints: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  try {
    let entries = 0;
    let bytes = 0;
    const walk = (d: string) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        entries++;
        const p = join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.isFile()) bytes += lstatSync(p).size;
        else hints.push(`dossier: game/${p} is not a plain file`);
      }
    };
    walk(gameDir);
    if (entries > 993) hints.push(`dossier cap: game/ has ${entries} files and directories (max 993)`);
    if (bytes > 50331648) hints.push(`dossier cap: game/ is ${bytes} bytes (max 50331648)`);
    const index = lstatSync(join(gameDir, 'index.html'));
    if (index.size > 1048576) hints.push(`dossier cap: game/index.html is ${index.size} bytes (max 1048576)`);
  } catch {
    hints.push('dossier: game/ cannot be read');
  }
  try {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
    if (shots.length === 0) hints.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) hints.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) hints.push(`dossier cap: screenshots/${name} is ${size} bytes (max 262144)`);
    }
  } catch {
    hints.push('dossier: screenshots/ cannot be read');
  }
  return hints.length > 0 ? hints.join('\n') : '(no further hint: see buildDossier above)';
}
