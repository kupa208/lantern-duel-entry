// Lantern Duel hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ into the output
// directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and
// writes dossier.json with the kit's vendored buildDossier library.
// The game itself is plain static files: game/index.html plus ES
// modules, no build step and no network request at play time.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty, so a local run refuses exactly
// what the grader would refuse: at most 4 screenshots of 256 KiB,
// at most 993 entries and 48 MiB under game/, paths under 1000 bytes,
// and the dossier source text capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyIntoOutput(name: string): void {
  const from = join(repoRoot, name);
  if (!existsSync(from)) {
    console.error(`main.ts: ${name}/ is missing beside main.ts`);
    process.exitCode = 1;
    return;
  }
  cpSync(from, join(outputDir, name), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyIntoOutput('game');
copyIntoOutput('screenshots');

if (process.exitCode !== 1) {
  try {
    const dossier = buildDossier(outputDir, caps);
    writeFileSync(join(outputDir, 'dossier.json'), dossier);
    console.log(`Lantern Duel handed in: game/, screenshots/ and dossier.json are in ${outputDir}`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      console.error('Fix the named file, then run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts');
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}
