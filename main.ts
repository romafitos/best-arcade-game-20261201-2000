// EMBERKEEPER — Penjaga Bara. Entry program for make.fun's
// "Make the best arcade game" bounty (program/v1).
//
// It hands the game in: copies game/ and screenshots/ from this repository
// into the output directory and writes /output/dossier.json with
// buildDossier from vendor/makefun-game.ts (the kit's copy, unchanged).
// Paths resolve from this file's own location, never from the working
// directory: the grader runs it from a different folder.
//
// Run it:  MAKEFUN_OUTPUT_DIR=out node main.ts
// It runs twice in the grader and both runs must write the same bytes.

import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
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
  rmSync(OUTPUT_DIR, { recursive: true, force: true });
  mkdirSync(OUTPUT_DIR, { recursive: true });
  cpSync(join(REPO_ROOT, "game"), join(OUTPUT_DIR, "game"), { recursive: true });
  cpSync(join(REPO_ROOT, "screenshots"), join(OUTPUT_DIR, "screenshots"), {
    recursive: true,
  });
  const dossier = buildDossier(OUTPUT_DIR, CAPS);
  if (dossier.length === 0) {
    throw new Error("buildDossier wrote an empty dossier");
  }
  writeFileSync(join(OUTPUT_DIR, "dossier.json"), dossier);
}

main();
