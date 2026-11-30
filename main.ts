// ECHO ARENA v2 entry bundler (Node 22, standard library only).
// Copies game/ and screenshots/ into MAKEFUN_OUTPUT_DIR (default /output) and emits dossier.json.

import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const ROOT_DIR = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function copyTreeDeterministic(srcDir: string, destDir: string): number {
  mkdirSync(destDir, { recursive: true });
  const entries = readdirSync(srcDir).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  let count = 0;

  for (const name of entries) {
    if (name.startsWith('.')) continue;
    const srcPath = join(srcDir, name);
    const destPath = join(destDir, name);
    const stat = lstatSync(srcPath);

    if (stat.isDirectory()) {
      count += copyTreeDeterministic(srcPath, destPath);
    } else if (stat.isFile()) {
      copyFileSync(srcPath, destPath);
      count += 1;
    } else {
      throw new Error(`Refusing non-regular entry: ${srcPath}`);
    }
  }
  return count;
}

function resetTargetDir(dir: string): void {
  if (existsSync(dir)) {
    rmSync(dir, { recursive: true, force: true });
  }
  mkdirSync(dir, { recursive: true });
}

function run(): void {
  const gameSrc = join(ROOT_DIR, 'game');
  const shotsSrc = join(ROOT_DIR, 'screenshots');

  mkdirSync(OUT_DIR, { recursive: true });
  const gameDest = join(OUT_DIR, 'game');
  const shotsDest = join(OUT_DIR, 'screenshots');
  const dossierDest = join(OUT_DIR, 'dossier.json');

  resetTargetDir(gameDest);
  resetTargetDir(shotsDest);

  const gameFileCount = copyTreeDeterministic(gameSrc, gameDest);
  const shotFileCount = copyTreeDeterministic(shotsSrc, shotsDest);

  const dossierBytes = buildDossier(OUT_DIR, DOSSIER_CAPS);
  writeFileSync(dossierDest, dossierBytes);

  process.stdout.write(
    `ECHO ARENA v2 packaged -> ${OUT_DIR} (${gameFileCount} game files, ${shotFileCount} screenshots, dossier ${dossierBytes.length} bytes)\n`
  );
}

run();
