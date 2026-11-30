// Real-browser screenshot capture script for ECHO ARENA v2.
// Serves game/ locally on an ephemeral port and captures the 4 shots listed in shots.json
// at 1280x720 JPEG (<= 256 KiB each) using headless Chromium.

import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const puppeteer = require('/home/hatch/workspace/card-game/tools/node_modules/puppeteer');

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = dirname(SCRIPT_DIR);
const GAME_DIR = join(ROOT_DIR, 'game');
const SHOTS_DIR = join(ROOT_DIR, 'screenshots');
const SHOTS_MAP = JSON.parse(readFileSync(join(ROOT_DIR, 'shots.json'), 'utf8'));

const MAX_BYTES = 262144;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function startStaticServer() {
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
      const addr = srv.address();
      resolve({ server: srv, port: addr.port });
    });
  });
}

async function main() {
  mkdirSync(SHOTS_DIR, { recursive: true });
  const { server, port } = await startStaticServer();
  const baseUrl = `http://127.0.0.1:${port}/`;

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });

    const errors = [];
    page.on('pageerror', (err) => errors.push(String(err)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    for (const [filename, query] of Object.entries(SHOTS_MAP)) {
      const targetUrl = `${baseUrl}${query}`;
      await page.goto(targetUrl, { waitUntil: 'networkidle0' });
      await page.waitForFunction(() => document.documentElement.dataset.shotReady === '1', {
        timeout: 10000,
      });
      await new Promise((r) => setTimeout(r, 120));

      const outPath = join(SHOTS_DIR, filename);
      let quality = 88;
      let buf;
      while (quality >= 55) {
        buf = await page.screenshot({ type: 'jpeg', quality });
        if (buf.length <= MAX_BYTES) break;
        quality -= 6;
      }
      writeFileSync(outPath, buf);
      process.stdout.write(`Captured ${filename}: ${buf.length} bytes (q=${quality})\n`);
    }

    if (errors.length > 0) {
      throw new Error(`Console/page errors during capture:\n${errors.join('\n')}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  process.stderr.write(`${err.stack || err}\n`);
  process.exit(1);
});
