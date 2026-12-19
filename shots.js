// Screenshot runner: serves game/, renders each ?shot= state in headless
// Chromium at 1280x800, converts PNG stills to JPEGs under 256 KiB.
// Real renders of the game's own code, never composited. Usage: node shots.js
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));
const PORT = 8923;
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForServer(url) {
  for (let i = 0; i < 40; i += 1) {
    try { const res = await fetch(url); if (res.ok) return; } catch { /* not up yet */ }
    await sleep(250);
  }
  throw new Error('server did not come up');
}

function toJpeg(pngPath, jpgPath) {
  const py = `
from PIL import Image
import os, sys
im = Image.open(sys.argv[1]).convert('RGB')
for q in (90, 84, 76, 68, 60):
    im.save(sys.argv[2], 'JPEG', quality=q, optimize=True)
    if os.path.getsize(sys.argv[2]) <= 262144:
        print(f"saved {sys.argv[2]} quality={q} bytes={os.path.getsize(sys.argv[2])}")
        break
else:
    print(f"WARNING over cap: {sys.argv[2]} bytes={os.path.getsize(sys.argv[2])}")
`;
  execFileSync('python3', ['-c', py, pngPath, jpgPath], { stdio: 'inherit' });
}

const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: here, stdio: 'inherit' });
try {
  await waitForServer(`http://127.0.0.1:${PORT}/`);
  mkdirSync(join(here, 'screenshots'), { recursive: true });
  for (const shot of shots) {
    const tmp = `/tmp/aurelia-${shot.name}.png`;
    execFileSync(CHROME, [
      '--headless', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
      '--force-device-scale-factor=1', '--window-size=1280,800',
      '--virtual-time-budget=5000', `--screenshot=${tmp}`,
      `http://127.0.0.1:${PORT}/${shot.query}`,
    ], { stdio: 'inherit' });
    if (!existsSync(tmp)) throw new Error(`no screenshot for ${shot.name}`);
    const out = join(here, 'screenshots', shot.name);
    toJpeg(tmp, out);
    if (statSync(out).size > 262144) throw new Error(`${shot.name} over the 256 KiB cap`);
  }
  console.log('all shots done');
} finally {
  server.kill('SIGTERM');
}
