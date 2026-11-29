import {
  copyFileSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function sortByCodeUnit(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function copyTreeDeterministic(srcDir: string, dstDir: string, skipHidden = false): void {
  mkdirSync(dstDir, { recursive: true });
  const entries = readdirSync(srcDir, { withFileTypes: true })
    .map((entry) => entry.name)
    .sort(sortByCodeUnit);

  for (const name of entries) {
    if (skipHidden && name.startsWith('.')) continue;
    const srcPath = join(srcDir, name);
    const dstPath = join(dstDir, name);
    const stat = lstatSync(srcPath);
    if (stat.isSymbolicLink()) {
      throw new Error(`Refusing symbolic link in package tree: ${srcPath}`);
    }
    if (stat.isDirectory()) {
      copyTreeDeterministic(srcPath, dstPath, skipHidden);
    } else if (stat.isFile()) {
      copyFileSync(srcPath, dstPath);
    }
  }
}

function packageEntry(): void {
  const gameSrc = join(REPO_ROOT, 'game');
  const shotsSrc = join(REPO_ROOT, 'screenshots');
  const gameDst = join(OUTPUT_DIR, 'game');
  const shotsDst = join(OUTPUT_DIR, 'screenshots');
  const dossierDst = join(OUTPUT_DIR, 'dossier.json');

  mkdirSync(OUTPUT_DIR, { recursive: true });
  rmSync(gameDst, { recursive: true, force: true });
  rmSync(shotsDst, { recursive: true, force: true });
  rmSync(dossierDst, { force: true });

  copyTreeDeterministic(gameSrc, gameDst, false);
  copyTreeDeterministic(shotsSrc, shotsDst, true);

  const dossierBytes = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  writeFileSync(dossierDst, dossierBytes);
}

packageEntry();
