// Take the README and deck screenshots with headless Chrome over the DevTools protocol.
// Start the local server first (node scripts/serve.js), then: node scripts/screenshots.js
// Set CHROME to the browser's path if it isn't found. For a quick look somewhere else:
// OUT_DIR=<folder> SCHEME=dark SCALE=1 ONLY=home,results node scripts/screenshots.js
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.BASE_URL || 'http://localhost:8080/';
const OUT = process.env.OUT_DIR ? new URL(`file:///${process.env.OUT_DIR.replace(/\\/g, '/').replace(/\/?$/, '/')}`) : new URL('../docs/screenshots/', import.meta.url);
const SCHEME = process.env.SCHEME === 'dark' ? 'dark' : 'light';
const SCALE = Number(process.env.SCALE) || 0;
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const PORT = 9333;
const CHROME = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(p => p && existsSync(p));

const desktop = { width: 1440, height: 960, scale: 2, mobile: false };
const phone = { width: 390, height: 844, scale: 3, mobile: true };
const toResults = "document.querySelector('#results').scrollIntoView()";
const SHOTS = [
  { name: 'home', hash: '', view: desktop },
  { name: 'results', hash: '#sample=bank-kyc', view: desktop, ready: '.score-main', prep: toResults },
  { name: 'auto-fix', hash: '#sample=card-otp+fix', view: desktop, ready: '.after-score', prep: toResults },
  // A real public page through the address box, and one of the pages Adaption invented.
  { name: 'web-address', hash: '#url=https%3A%2F%2Fscholarships.gov.in%2F', view: desktop, ready: '.score-main', prep: toResults },
  { name: 'adaption', hash: '#sample=adaption-17', view: desktop, ready: '.adaption-note', prep: toResults },
  // The same note at phone width, where its words are big enough for the deck.
  { name: 'phone-adaption', hash: '#sample=adaption-17', view: phone, ready: '.adaption-note', prep: toResults },
  {
    name: 'issue-detail', hash: '#sample=bank-kyc', view: desktop, ready: '.issue-toggle',
    prep: "document.querySelector('.issue-toggle').click(); document.querySelector('.issue-list').scrollIntoView()",
  },
  {
    // The Hindi form after auto-fix: open the first issue with an AI-written name and show that name.
    name: 'ai-names', hash: '#sample=gov-scholarship+fix', view: desktop, ready: '.ai-made',
    // The image button, picked by its type: the form fields' card comes first on this page.
    prep: "const m = [...document.querySelectorAll('.ai-made')].find(e => e.parentElement.textContent.includes('type=\"image\"')); const card = m.closest('.issue'); const t = card.querySelector('.issue-toggle'); if (t.getAttribute('aria-expanded') !== 'true') t.click(); card.scrollIntoView()",
  },
  {
    // The same form after auto-fix: the date-of-birth day box, labelled by the AI in Hindi.
    name: 'ai-field', hash: '#sample=gov-scholarship+fix', view: desktop, ready: '.ai-made',
    prep: "const m = [...document.querySelectorAll('.ai-made')].find(e => e.parentElement.textContent.includes('dob_d')); const card = m.closest('.issue'); const t = card.querySelector('.issue-toggle'); if (t.getAttribute('aria-expanded') !== 'true') t.click(); m.parentElement.scrollIntoView(); window.scrollBy(0, -24)",
  },
  {
    name: 'listen', hash: '#sample=gov-scholarship+listen', view: desktop, ready: '.transcript',
    prep: "document.querySelector('.tabs').scrollIntoView()",
  },
  // The totals from 45 real bank, payment and government pages, on the home page.
  { name: 'real-pages', hash: '', view: desktop, ready: '#real-pages', prep: "document.querySelector('#real-pages').scrollIntoView()" },
  // The 4-step journey after auto-fix: who was stopped where, and that everyone finishes now.
  { name: 'journey', hash: '#journey=savings+fix', view: desktop, ready: '.j-after', prep: "document.querySelector('#journey').scrollIntoView()" },
  // The complaint letter for the bank KYC sample, open.
  {
    name: 'letter', hash: '#sample=bank-kyc', view: desktop, ready: '#letter-box',
    prep: "const b = document.querySelector('#letter-box'); b.open = true; b.scrollIntoView()",
  },
  { name: 'phone-home', hash: '', view: phone },
  { name: 'phone-results', hash: '#sample=bank-kyc', view: phone, ready: '.score-main', prep: toResults },
];

if (!CHROME) {
  console.error('Chrome not found: set CHROME to its path.');
  process.exit(2);
}
mkdirSync(OUT, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'pahunch-shots-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function target() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find(t => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* not up yet */ }
    await sleep(200);
  }
  throw new Error('Chrome did not start');
}

function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.addEventListener('message', e => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method) listeners.forEach(l => l(msg));
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    pending.set(++id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const once = method => new Promise(resolve => {
    const l = msg => {
      if (msg.method !== method) return;
      listeners.splice(listeners.indexOf(l), 1);
      resolve(msg.params);
    };
    listeners.push(l);
  });
  return new Promise((resolve, reject) => {
    ws.addEventListener('open', () => resolve({ send, once, close: () => ws.close() }));
    ws.addEventListener('error', reject);
  });
}

const evaluate = async (cdp, expression) => (await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;

try {
  const cdp = await connect(await target());
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: SCHEME }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
  for (const shot of SHOTS.filter(s => !ONLY || ONLY.includes(s.name))) {
    const v = shot.view;
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: v.width, height: v.height, deviceScaleFactor: SCALE || v.scale, mobile: v.mobile });
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: v.mobile });
    await cdp.send('Page.navigate', { url: 'about:blank' });
    await sleep(200);
    const loaded = cdp.once('Page.loadEventFired');
    await cdp.send('Page.navigate', { url: `${BASE}${shot.hash}` });
    await loaded;
    if (shot.ready) {
      const ok = await evaluate(cdp, `new Promise(r => { const t0 = Date.now(); (function poll() {
        if (document.querySelector(${JSON.stringify(shot.ready)}) && !document.querySelector('[aria-busy="true"]')) r(true);
        else if (Date.now() - t0 > 20000) r(false); else setTimeout(poll, 200); })(); })`);
      if (!ok) throw new Error(`${shot.name}: ${shot.ready} never appeared`);
    }
    await sleep(600);
    await evaluate(cdp, shot.prep ? `${shot.prep}; true` : 'window.scrollTo(0, 0); true');
    await sleep(700);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(new URL(`${shot.name}.png`, OUT), Buffer.from(data, 'base64'));
    console.log(process.env.OUT_DIR ? fileURLToPath(new URL(`${shot.name}.png`, OUT)) : `docs/screenshots/${shot.name}.png`);
  }
  cdp.close();
} finally {
  chrome.kill();
  await sleep(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* Chrome may still hold files */ }
}
