// main.ts — the entry program for Thornwood Hollow (Node 22, stdlib only).
// It copies game/ and screenshots/ from beside this file to /output and
// writes /output/dossier.json with the kit's buildDossier library, so the
// judge reads exactly what the game ships. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program runs twice and both runs must write the same bytes: the copy
// is a plain file copy and buildDossier is deterministic, so they do. Before
// it copies anything it pre-flights the hand-in (index.html present and
// within its cap, 3–4 screenshots within theirs, no symlinks in game/), and
// after writing the dossier it rebuilds it once more in memory and compares
// bytes, so a broken or non-deterministic hand-in fails here, loudly,
// instead of at grade time.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: text_max_bytes shapes the dossier text; the rest
// refuse an entry the scorer would refuse (too many/large screenshots, too
// many game files or bytes, or a path over 1000 bytes).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Pre-flight: the checks the scorer would fail the entry on, run up front
// with a plain message each, before any file is copied.
function preflight(): string[] {
  const problems: string[] = [];
  const indexPath = join(here, 'game', 'index.html');
  if (!existsSync(indexPath)) problems.push('game/index.html is missing');
  else if (statSync(indexPath).size > 1048576) problems.push('game/index.html is over 1 MiB');
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
    if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
    for (const name of shots) {
      if (statSync(join(shotsDir, name)).size > 262144) problems.push(`screenshots/${name} is over 256 KiB`);
    }
  }
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isSymbolicLink()) problems.push(`${path} is a symbolic link (game/ holds plain files only)`);
      else if (entry.isDirectory()) walk(path);
    }
  };
  walk(join(here, 'game'));
  // The screenshots must be exactly the ones shots.json stages: a stray or
  // renamed shot would hand the judge a scene the game never staged.
  const shotsJson = join(here, 'shots.json');
  if (existsSync(shotsJson)) {
    try {
      const staged = JSON.parse(readFileSync(shotsJson, 'utf8')).map((s: { name: string }) => s.name);
      const onDisk = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
      for (const name of staged) {
        if (!onDisk.includes(name)) problems.push(`shots.json stages ${name} but screenshots/${name} is missing`);
      }
      for (const name of onDisk) {
        if (!staged.includes(name)) problems.push(`screenshots/${name} is not staged in shots.json`);
      }
    } catch {
      problems.push('shots.json is not valid JSON');
    }
  }
  return problems;
}

const problems = preflight();
if (problems.length > 0) {
  console.error(`main.ts: refusing to hand in a broken entry (${problems.length} problem${problems.length === 1 ? '' : 's'}):`);
  for (const p of problems) console.error(`  ${p}`);
  process.exitCode = 1;
} else {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }

  try {
    const dossier = buildDossier(out, caps);
    // Self-check: rebuild from the same tree (before dossier.json exists in
    // it) and compare bytes, so a non-deterministic dossier is caught here
    // instead of failing the grader's two-run comparison. (buildDossier
    // returns bytes, not a string, so compare with Buffer.equals, not !==.)
    const rebuilt = buildDossier(out, caps);
    if (!Buffer.from(rebuilt).equals(Buffer.from(dossier))) {
      console.error('main.ts: dossier.json is not deterministic (rebuild differs from the first build)');
      process.exitCode = 1;
    } else {
      writeFileSync(join(out, 'dossier.json'), dossier);
    }
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}
