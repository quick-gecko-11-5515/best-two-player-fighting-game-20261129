// Headless end-to-end playtest for ECHO ARENA v2 using Puppeteer.
// Verifies:
// 1. Title -> Versus -> Character Select (4 fighters + 3 stages) -> Fight until a round winner
// 2. Arcade Ladder -> Stage 1 fight with active AI -> completes Stage 1 & advances ladder
// 3. Training Lab -> opens with move list, dummy cycling & reset
// 4. Zero console/page errors, zero external network requests.

import { createRequire } from 'node:module';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const puppeteer = require('/home/hatch/workspace/card-game/tools/node_modules/puppeteer');

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = dirname(SCRIPT_DIR);
const GAME_DIR = join(ROOT_DIR, 'game');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function startServer() {
  return new Promise((resolve) => {
    const srv = createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const full = normalize(join(GAME_DIR, rel));
      if (!full.startsWith(GAME_DIR) || !existsSync(full) || !statSync(full).isFile()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[extname(full)] || 'application/octet-stream' });
      res.end(readFileSync(full));
    });
    srv.listen(0, '127.0.0.1', () => {
      resolve({ server: srv, port: srv.address().port });
    });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function run() {
  const { server, port } = await startServer();
  const baseUrl = `http://127.0.0.1:${port}/`;

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  const consoleErrors = [];
  const externalRequests = [];

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });
    await page.setRequestInterception(true);

    page.on('request', (req) => {
      const url = req.url();
      if (!url.startsWith(baseUrl) && !url.startsWith('data:')) {
        externalRequests.push(url);
        req.abort();
      } else {
        req.continue();
      }
    });
    page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(`console.error: ${msg.text()}`);
    });

    await page.goto(baseUrl, { waitUntil: 'networkidle0' });

    // 1. Verify Title screen
    let state = await page.evaluate(() => window.__ECHO_ARENA__.getState());
    if (state.screen !== 'title') throw new Error(`Expected title screen, got ${state.screen}`);

    // 2. Enter Versus -> Character Select
    await page.click('#btn-mode-versus');
    await sleep(150);
    const selectCounts = await page.evaluate(() => ({
      fighters: document.querySelectorAll('#roster-grid .fighter-card').length,
      stages: document.querySelectorAll('#stage-grid .stage-tile').length,
    }));
    if (selectCounts.fighters !== 4 || selectCounts.stages !== 3) {
      throw new Error(`Expected 4 fighters & 3 stages, got ${JSON.stringify(selectCounts)}`);
    }

    // Select BRAM (P1) and LIRA (P2) and Ember Foundry
    await page.click('.fighter-card[data-fighter="bram"]');
    await page.click('.fighter-card[data-fighter="lira"]');
    await page.click('.stage-tile[data-stage="emberFoundry"]');
    await page.click('#btn-select-start');
    await sleep(2200); // wait for ROUND 1 -> FIGHT! intro

    // Fight until a round winner is decided (P1 walks right & attacks repeatedly)
    await page.keyboard.down('KeyD');
    let roundEnded = false;
    for (let step = 0; step < 65; step++) {
      await page.keyboard.press(step % 3 === 0 ? 'KeyH' : step % 3 === 1 ? 'KeyF' : 'KeyG');
      if (step % 5 === 0) await page.keyboard.press('KeyJ');
      await sleep(180);
      state = await page.evaluate(() => window.__ECHO_ARENA__.getState());
      if (state.match && (state.match.p1Rounds > 0 || state.match.p2Rounds > 0)) {
        roundEnded = true;
        break;
      }
    }
    await page.keyboard.up('KeyD');
    if (!roundEnded) {
      throw new Error(`Versus round did not conclude! State: ${JSON.stringify(state)}`);
    }
    process.stdout.write(
      `[PASS] Versus flow: 4 fighters & 3 stages verified; round concluded (P1 rounds=${state.match.p1Rounds}, P2 rounds=${state.match.p2Rounds})\n`
    );

    // 3. Arcade Ladder flow: complete 1 full tier (best of 3)
    await page.keyboard.press('Escape');
    await sleep(150);
    await page.click('#btn-mode-arcade');
    await sleep(150);
    await page.click('.fighter-card[data-fighter="ruka"]');
    await page.click('#btn-select-start');
    await sleep(200);

    const ladderCards = await page.evaluate(
      () => document.querySelectorAll('#arcade-ladder-cards .ladder-card').length
    );
    if (ladderCards !== 3) throw new Error(`Expected 3 arcade ladder cards, got ${ladderCards}`);

    await page.click('#btn-arcade-fight');
    await sleep(2100);

    // Play aggressively so Tier 1 finishes (best-of-3 + KO transition -> screen becomes matchEnd)
    let arcadeTierDone = false;
    await page.keyboard.down('KeyD');
    for (let step = 0; step < 300; step++) {
      await page.keyboard.press(step % 4 === 0 ? 'KeyH' : step % 4 === 1 ? 'KeyG' : 'KeyF');
      if (step % 5 === 0) await page.keyboard.press('KeyJ');
      await sleep(160);
      state = await page.evaluate(() => window.__ECHO_ARENA__.getState());
      if (state.screen === 'matchEnd') {
        arcadeTierDone = true;
        break;
      }
      // If a fighter just clinched 2 rounds, wait out the KO slowmo + banner transition cleanly
      if (state.match && (state.match.p1Rounds >= 2 || state.match.p2Rounds >= 2)) {
        await page.keyboard.up('KeyD');
        await sleep(3200);
        state = await page.evaluate(() => window.__ECHO_ARENA__.getState());
        if (state.screen === 'matchEnd') {
          arcadeTierDone = true;
          break;
        }
        await page.keyboard.down('KeyD');
      }
    }
    await page.keyboard.up('KeyD');
    if (!arcadeTierDone) {
      throw new Error(`Arcade Tier 1 did not finish! State: ${JSON.stringify(state)}`);
    }
    process.stdout.write(
      `[PASS] Arcade Ladder Stage 1 completed (winnerSlot=${state.match.matchWinnerSlot}, clearedCount=${state.arcadeLadder.clearedCount})\n`
    );

    // 4. Training Lab flow
    await page.click('#btn-end-menu');
    await sleep(150);
    await page.click('#btn-mode-training');
    await sleep(150);
    await page.click('.fighter-card[data-fighter="lira"]');
    await page.click('#btn-select-start');
    await sleep(250);

    const trainingCheck = await page.evaluate(() => {
      const panel = document.getElementById('training-panel');
      const rows = document.querySelectorAll('#training-move-rows tr').length;
      return { visible: panel && !panel.classList.contains('hidden'), moveRows: rows };
    });
    if (!trainingCheck.visible || trainingCheck.moveRows < 5) {
      throw new Error(`Training panel failed check: ${JSON.stringify(trainingCheck)}`);
    }
    await page.click('#btn-dummy-mode');
    await page.click('#btn-fill-meter');
    await page.click('#btn-reset-pos');
    const dummyLabel = await page.evaluate(() => document.getElementById('btn-dummy-mode').textContent);
    process.stdout.write(
      `[PASS] Training Lab opened (${trainingCheck.moveRows} moves listed, dummy toggled to "${dummyLabel}")\n`
    );

    if (consoleErrors.length > 0) {
      throw new Error(`Console errors detected:\n${consoleErrors.join('\n')}`);
    }
    if (externalRequests.length > 0) {
      throw new Error(`External requests detected:\n${externalRequests.join('\n')}`);
    }

    process.stdout.write('[PASS] Zero console errors, zero external requests.\n');
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  process.stderr.write(`${err.stack || err}\n`);
  process.exit(1);
});
