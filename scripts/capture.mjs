import { createServer } from 'node:http';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const GAME_DIR = join(ROOT_DIR, 'game');
const SHOTS_DIR = join(ROOT_DIR, 'screenshots');
const SHOTS_CONFIG = JSON.parse(readFileSync(join(ROOT_DIR, 'shots.json'), 'utf8'));
const MAX_SHOT_BYTES = 262144;

const require = createRequire('/home/hatch/workspace/card-game/tools/package.json');
const puppeteer = require('puppeteer');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function startStaticServer() {
  return new Promise((resolveServer) => {
    const server = createServer((req, res) => {
      const pathname = (req.url || '/').split('?')[0] || '/';
      const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const fullPath = resolve(GAME_DIR, rel);
      if (!fullPath.startsWith(GAME_DIR)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      try {
        const st = statSync(fullPath);
        if (!st.isFile()) {
          res.writeHead(404);
          res.end('Not Found');
          return;
        }
        const mime = MIME_TYPES[extname(fullPath).toLowerCase()] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': mime });
        res.end(readFileSync(fullPath));
      } catch {
        res.writeHead(404);
        res.end('Not Found');
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolveServer({ server, port: addr.port });
    });
  });
}

async function main() {
  const { server, port } = await startStaticServer();
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });

    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(String(err)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') pageErrors.push(msg.text());
    });

    for (const shot of SHOTS_CONFIG) {
      const url = `http://127.0.0.1:${port}/${shot.query}`;
      await page.goto(url, { waitUntil: 'networkidle0' });
      await page.waitForFunction(() => window.__ECHO_ARENA_READY__ === true, { timeout: 10000 });

      let quality = 90;
      let buf = null;
      while (quality >= 50) {
        buf = await page.screenshot({ type: 'jpeg', quality });
        if (buf.length <= MAX_SHOT_BYTES) break;
        quality -= 6;
      }

      if (!buf || buf.length > MAX_SHOT_BYTES) {
        throw new Error(`Screenshot ${shot.name} exceeded ${MAX_SHOT_BYTES} bytes`);
      }
      const outPath = join(SHOTS_DIR, shot.name);
      writeFileSync(outPath, buf);
      console.log(`Captured ${shot.name}: ${buf.length} bytes (quality=${quality})`);
    }

    // Quick interactive smoke check on normal gameplay page (title -> select -> fight)
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle0' });
    await page.click('#btn-play');
    await page.click('#btn-start-match');
    await page.keyboard.down('KeyD');
    await page.keyboard.press('KeyF');
    await new Promise((r) => setTimeout(r, 250));
    await page.keyboard.up('KeyD');

    if (pageErrors.length > 0) {
      throw new Error(`Runtime console/page errors detected:\n${pageErrors.join('\n')}`);
    }
    console.log('Interactive smoke test passed with 0 console/page errors.');
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
