// main.ts — hands the entry in.
//
// The game is this directory's game/ folder: plain static files a desktop Chrome loads with no
// install and no network. This program copies game/ and screenshots/ to the output directory and
// writes dossier.json there with the vendored make.fun library, so the gate can rebuild the same
// dossier byte for byte from the same files.
//
//   node main.ts                          writes to /output, where the grader reads it
//   MAKEFUN_OUTPUT_DIR=out node main.ts   writes to ./out, to look at it here first

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the gate scorer holds this competition to, copied from reference/gate.json: 160 KiB of
// source text, four screenshots of at most 256 KiB each, 993 files or directories and 48 MiB of
// game files together, and every path under game/ at most 1000 UTF-8 bytes. Handing in something
// the scorer would refuse is worse than stopping here, so buildDossier is given the same numbers.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// The app itself, then the stills taken of it. Both are plain file trees; nothing is generated,
// so what the gate rebuilds is exactly what is in this repository.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });

const shotDir = join(out, 'screenshots');
mkdirSync(shotDir, { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), shotDir, { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dossier.json written to ${out} (${dossier.length} bytes)`);
} catch (err) {
  // buildDossier stops at its first refusal, naming the path and the cap it broke: print that and
  // fail, rather than hand in a directory the scorer would turn away.
  if (!(err instanceof DossierError)) throw err;
  console.error(`refused: ${err.message}`);
  process.exitCode = 1;
}
