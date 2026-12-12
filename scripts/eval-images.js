// Draw every AI test case's picture to eval/images/<id>.png with a headless Chromium browser
// (Edge or Chrome), the way Pahunch draws pictures before sending them to the AI.
// Usage: node scripts/eval-images.js   (set BROWSER=path\to\browser.exe if it isn't found)
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { CASES } from '../eval/cases.js';

const root = resolve(import.meta.dirname, '..');
const outDir = join(root, 'eval', 'images');
const BROWSERS = [
  process.env.BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
const browser = BROWSERS.find(p => existsSync(p));
if (!browser) {
  console.error('No Edge or Chrome found. Set BROWSER to its path.');
  process.exit(1);
}

export function svgOf(c) {
  if (c.svg) return c.svg;
  if (c.sample) return readFileSync(join(root, 'web', 'samples', 'img', c.sample), 'utf8');
  const [file, selector] = c.svgFrom;
  const doc = new JSDOM(readFileSync(join(root, 'web', 'samples', file), 'utf8')).window.document;
  const svg = doc.querySelector(selector).outerHTML;
  return /\sxmlns=/.test(svg) ? svg : svg.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
}

// Same rule as web/js/ai.js: the long side between 160 and 512 pixels.
function sizeOf(c, svg) {
  if (c.size) return c.size;
  const vb = /viewBox="[\d.]+ [\d.]+ ([\d.]+) ([\d.]+)"/.exec(svg);
  const [w, h] = vb ? [Number(vb[1]), Number(vb[2])] : [64, 64];
  const s = Math.min(512, Math.max(160, Math.max(w, h))) / Math.max(w, h);
  return [Math.round(w * s), Math.round(h * s)];
}

mkdirSync(outDir, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'pahunch-eval-'));
try {
  for (const c of CASES) {
    const svg = svgOf(c);
    const [w, h] = sizeOf(c, svg);
    const page = join(tmp, `${c.id}.html`);
    const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
    writeFileSync(page, `<!doctype html><html><body style="margin:0;background:#fff"><img src="${src}" style="display:block;width:${w}px;height:${h}px;object-fit:contain"></body></html>`);
    const png = join(outDir, `${c.id}.png`);
    execFileSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      `--user-data-dir=${join(tmp, 'profile')}`, `--window-size=${w},${h}`, `--screenshot=${png}`, pathToFileURL(page).href], { stdio: 'ignore', timeout: 60000 });
    console.log(`${c.id}.png  ${w}x${h}`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
