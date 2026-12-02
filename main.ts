// Letter Ladder hand-in: this program copies the word game and its screenshots
// out of the repository and asks the vendored make.fun library to write the
// dossier the judge reads. It runs on Node 22 with the standard library only.
// The grader runs it with /output as the destination. Anywhere else, point
// MAKEFUN_OUTPUT_DIR at the folder that should receive the hand-in, then run
// node main.ts from this directory with that variable set, for example:
//   mkdir -p handin && MAKEFUN_OUTPUT_DIR=handin node main.ts

import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

// Folder this file lives in, and the folder the hand-in goes to.
const repoRoot = fileURLToPath(new URL("./", import.meta.url));
const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Caps the scorer enforces, written in kibibytes and mebibytes so the numbers
// stay readable: 160 KiB of dossier text, at most 4 screenshots of 256 KiB
// each, at most 993 game files totalling 48 MiB, paths under 1000 bytes.
const KIB = 1024;
const MIB = 1024 * KIB;
const MAX_GAME_FILES = 993;
const MAX_PATH_BYTES = 1000;
const limits: DossierCaps = {
  game_path_max_bytes: MAX_PATH_BYTES,
  game_max_bytes: 48 * MIB,
  game_max_files: MAX_GAME_FILES,
  screenshots: { max_bytes: 256 * KIB, max: 4 },
  text_max_bytes: 160 * KIB,
};

// Copy a folder tree file by file, creating directories as needed. Plain
// files only: the game folder holds no links, and anything that is neither a
// file nor a directory stops the run instead of being silently skipped.
function mirrorTree(sourceDir: string, destDir: string): void {
  mkdirSync(destDir, { recursive: true });
  for (const child of readdirSync(sourceDir, { withFileTypes: true })) {
    const from = join(sourceDir, child.name);
    const to = join(destDir, child.name);
    if (child.isDirectory()) {
      mirrorTree(from, to);
    } else if (child.isFile()) {
      copyFileSync(from, to);
    } else {
      throw new Error(`cannot hand in ${from}: not a plain file or directory`);
    }
  }
}

mirrorTree(join(repoRoot, "game"), join(targetDir, "game"));

const shotsDir = join(repoRoot, "screenshots");
if (existsSync(shotsDir)) {
  mirrorTree(shotsDir, join(targetDir, "screenshots"));
}

try { writeFileSync(join(targetDir, "dossier.json"), buildDossier(targetDir, limits)); } catch (failure) {
  if (failure instanceof DossierError) {
    console.error(`hand-in refused: ${failure.message}`);
    process.exit(1);
  }
  throw failure;
}
