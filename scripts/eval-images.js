// Draw every AI test case's picture to eval/images/<id>.png with a headless Chromium browser
// (Edge or Chrome), the way Pahunch draws pictures before sending them to the AI. Cases with
// `words` (the ones invented with Adaption) are drawn as a button or notice showing them.
// Usage: node scripts/eval-images.js [--force]   (skips pictures already drawn unless --force;
// set BROWSER=path\to\browser.exe if it isn't found)
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { CASES } from '../eval/cases.js';
import { adaptionCases } from '../eval/adaption.js';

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

// Words drawn as a button (white on a strong colour) or a notice (dark on a pale colour),
// sized to fit them on one line, or two if they are long.
const BUTTONS = [['#0b5d4b', '#ffffff'], ['#1d4ed8', '#ffffff'], ['#b45309', '#ffffff'], ['#7f1d1d', '#ffffff'], ['#5b21b6', '#ffffff'], ['#0f766e', '#ffffff']];
const NOTICES = [['#fef3c7', '#78350f'], ['#e0f2fe', '#0c4a6e'], ['#fee2e2', '#7f1d1d'], ['#ecfccb', '#365314'], ['#f3f4f6', '#111827']];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function wordsPage(c, n) {
  const [bg, fg] = (c.look === 'button' ? BUTTONS : NOTICES)[n % (c.look === 'button' ? BUTTONS.length : NOTICES.length)];
  const est = 48 + 12 * [...c.words].length;
  const w = Math.min(512, Math.max(160, est));
  const h = est > 512 ? 96 : c.look === 'button' ? 60 : 72;
  const html = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#fff"><div style="box-sizing:border-box;width:${w}px;height:${h}px;display:flex;align-items:center;justify-content:center;text-align:center;padding:6px 16px;background:${bg};color:${fg};border-radius:${c.look === 'button' ? 10 : 4}px;font:700 ${c.look === 'button' ? 22 : 20}px/1.25 'Nirmala UI','Noto Sans','Segoe UI',sans-serif">${esc(c.words)}</div></body></html>`;
  return { html, w, h };
}

function svgPage(c) {
  const svg = svgOf(c);
  const [w, h] = sizeOf(c, svg);
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  return { html: `<!doctype html><html><body style="margin:0;background:#fff"><img src="${src}" style="display:block;width:${w}px;height:${h}px;object-fit:contain"></body></html>`, w, h };
}

const force = process.argv.includes('--force');
const all = [...CASES, ...adaptionCases(root).cases];
mkdirSync(outDir, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'pahunch-eval-'));
try {
  for (const [n, c] of all.entries()) {
    const png = join(outDir, `${c.id}.png`);
    if (!force && existsSync(png)) continue;
    const { html, w, h } = c.words ? wordsPage(c, n) : svgPage(c);
    const page = join(tmp, `${c.id}.html`);
    writeFileSync(page, html);
    execFileSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      `--user-data-dir=${join(tmp, 'profile')}`, `--window-size=${w},${h}`, `--screenshot=${png}`, pathToFileURL(page).href], { stdio: 'ignore', timeout: 60000 });
    console.log(`${c.id}.png  ${w}x${h}`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
