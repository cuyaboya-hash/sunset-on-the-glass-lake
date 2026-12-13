// Entrypoint penyerahan "Senja di Danau Kaca" untuk kompetisi make.fun.
// Berjalan di Node 22+ tanpa dependensi eksternal; menyalin berkas game/ dan screenshots/
// lalu menyusun dossier.json secara deterministik menggunakan pustaka vendor.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const BOUNTY_LIMITS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function syncFolder(sourceDir: string, targetDir: string): void {
  if (existsSync(targetDir)) {
    rmSync(targetDir, { recursive: true, force: true });
  }
  mkdirSync(targetDir, { recursive: true });
  if (existsSync(sourceDir)) {
    cpSync(sourceDir, targetDir, { recursive: true });
  }
}

function packageEntry(): void {
  const repoRoot = dirname(fileURLToPath(import.meta.url));
  const targetRoot = process.env.MAKEFUN_OUTPUT_DIR || '/output';

  mkdirSync(targetRoot, { recursive: true });
  syncFolder(join(repoRoot, 'game'), join(targetRoot, 'game'));
  syncFolder(join(repoRoot, 'screenshots'), join(targetRoot, 'screenshots'));

  try {
    const dossierPayload = buildDossier(targetRoot, BOUNTY_LIMITS);
    writeFileSync(join(targetRoot, 'dossier.json'), dossierPayload);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`[senja-danau-kaca] Gagal menyusun dossier.json: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

packageEntry();
