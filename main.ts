// POLLEN PANIC — Bee Rush. Entry program for make.fun's
// "Make the best arcade game" bounty (program/v1). The game is a bright
// low-poly three.js meadow; three.js is vendored under game/vendor/.
//
// It hands the game in: copies game/ and screenshots/ from this repository
// into the output directory and writes /output/dossier.json with
// buildDossier from vendor/makefun-game.ts (the kit's copy, unchanged).
// Paths resolve from this file's own location, never from the working
// directory: the grader runs it from a different folder.
//
// Run it:  MAKEFUN_OUTPUT_DIR=out node main.ts
// It runs twice in the grader and both runs must write the same bytes:
// nothing here reads the clock, the network or a random source.

import {
  chmodSync,
  cpSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function main(): void {
  // In the grader /output is a mount point: the program may write inside
  // it but must never remove, rename, recreate or chmod the directory
  // itself (rmSync('/output') fails with EACCES and exits 1). Clear only
  // the entries inside it; the directory starts empty there anyway.
  mkdirSync(OUTPUT_DIR, { recursive: true });
  for (const entry of readdirSync(OUTPUT_DIR)) {
    rmSync(join(OUTPUT_DIR, entry), { recursive: true, force: true });
  }
  cpSync(join(REPO_ROOT, "game"), join(OUTPUT_DIR, "game"), { recursive: true });
  cpSync(join(REPO_ROOT, "screenshots"), join(OUTPUT_DIR, "screenshots"), {
    recursive: true,
  });
  const dossier = buildDossier(OUTPUT_DIR, CAPS);
  if (dossier.length === 0) {
    throw new Error("buildDossier wrote an empty dossier");
  }
  writeFileSync(join(OUTPUT_DIR, "dossier.json"), dossier);
  // The grader reads /output as another user: make the dossier
  // world-readable regardless of the process umask.
  chmodSync(join(OUTPUT_DIR, "dossier.json"), 0o644);
}

main();
