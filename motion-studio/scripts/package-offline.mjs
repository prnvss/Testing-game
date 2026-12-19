/**
 * Builds a portable, offline copy of Motion Studio:
 *   release/motion-studio-offline/   (+ release/motion-studio-offline.zip)
 * It holds the prebuilt app, the export server and double-click launchers.
 * Running it needs only Node.js (and ffmpeg for ProRes/DNxHR): no internet,
 * no `npm install`. The server uses Node built-ins only.
 *
 * Usage: npm run package
 */
import {spawnSync} from 'node:child_process';
import {chmodSync, cpSync, existsSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RELEASE = path.join(ROOT, 'release');
const NAME = 'motion-studio-offline';
const OUT = path.join(RELEASE, NAME);

if (!existsSync(path.join(ROOT, 'dist', 'index.html'))) {
  console.error('dist/ is missing: run `npm run build` first (or use `npm run package`).');
  process.exit(1);
}

rmSync(RELEASE, {recursive: true, force: true});
mkdirSync(path.join(OUT, 'server'), {recursive: true});
cpSync(path.join(ROOT, 'dist'), path.join(OUT, 'dist'), {recursive: true});
for (const f of ['export-server.mjs', 'analyze.mjs']) cpSync(path.join(ROOT, 'server', f), path.join(OUT, 'server', f));

const mac = `#!/bin/bash
# Double-click to start Motion Studio. Keep this window open while you work.
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Get it from https://nodejs.org (LTS), then double-click this file again."
  read -n 1 -s -r -p "Press any key to close."
  exit 1
fi
command -v ffmpeg >/dev/null 2>&1 || echo "Note: ffmpeg not found. MP4 export still works; for ProRes/DNxHR run: brew install ffmpeg"
node server/export-server.mjs --open
`;

const linux = mac.replace('Double-click to start', 'Run ./start-linux.sh to start').replace('brew install ffmpeg', 'sudo apt install ffmpeg');

const win = `@echo off
title Motion Studio
rem Double-click to start Motion Studio. Keep this window open while you work.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get it from https://nodejs.org ^(LTS^), then double-click this file again.
  pause
  exit /b 1
)
where ffmpeg >nul 2>nul
if errorlevel 1 echo Note: ffmpeg not found. MP4 export still works; for ProRes/DNxHR run: winget install ffmpeg
node server\\export-server.mjs --open
pause
`;

const readme = `MOTION STUDIO - OFFLINE

Everything runs on your computer. No internet connection is needed.

ONE-TIME SETUP
  1. Install Node.js (LTS) from https://nodejs.org
  2. For ProRes / DNxHR export, install ffmpeg:
       Mac:      brew install ffmpeg
       Windows:  winget install ffmpeg
       Linux:    sudo apt install ffmpeg
     (Without ffmpeg, H.264/HEVC MP4 export still works in the browser.)

START
  Mac:      double-click "Start Motion Studio (Mac).command"
            (first time: right-click it > Open, because it is not from the App Store)
  Windows:  double-click "Start Motion Studio (Windows).bat"
  Linux:    ./start-linux.sh

  Your browser opens http://localhost:5181. Keep the launcher window open while
  you work; close it to quit.

  Optional: in Chrome or Edge, click the install icon in the address bar to get
  Motion Studio as its own app window.

WHERE THINGS ARE
  exports/        finished renders (ProRes, DNxHR, MP4)
  .studio-data/   your imported original media (hidden folder)
`;

writeFileSync(path.join(OUT, 'Start Motion Studio (Mac).command'), mac);
writeFileSync(path.join(OUT, 'start-linux.sh'), linux);
writeFileSync(path.join(OUT, 'Start Motion Studio (Windows).bat'), win.replace(/\n/g, '\r\n'));
writeFileSync(path.join(OUT, 'README.txt'), readme);
chmodSync(path.join(OUT, 'Start Motion Studio (Mac).command'), 0o755);
chmodSync(path.join(OUT, 'start-linux.sh'), 0o755);

const zip = spawnSync('zip', ['-qr', `${NAME}.zip`, NAME], {cwd: RELEASE, stdio: 'inherit'});
console.log(`\nOffline package: ${OUT}`);
if (zip.status === 0) console.log(`Zip:             ${path.join(RELEASE, NAME + '.zip')}`);
else console.log('(zip not available - share the folder as is, or compress it yourself)');
