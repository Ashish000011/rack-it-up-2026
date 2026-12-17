// Record the demo video: headless Chrome plays the live site, timed to docs/demo-video-script.md,
// with a visible pointer. The DevTools screencast captures 1920x1080 frames and ffmpeg makes the MP4.
// Waits for the AI are cut to about two seconds. The two Listen lines are
// voiced with this PC's Windows voices (TTS_JSON from .local/video/tts.ps1), where they play.
// The voiceover is added afterwards.
//   node scripts/record-demo.js   ->   .local/video/pahunch-demo.mp4, cues.md, spoken.json
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.BASE_URL || 'https://ashish000011.github.io/rack-it-up-2026/';
const OUT = process.env.OUT_DIR || fileURLToPath(new URL('../.local/video/', import.meta.url));
const FRAMES = join(OUT, 'frames');
const TTS = process.env.TTS_JSON && existsSync(process.env.TTS_JSON) ? JSON.parse(readFileSync(process.env.TTS_JSON, 'utf8')) : [];
const PORT = 9334;
const W = 1440, H = 810, DSF = 4 / 3; // 1920 x 1080 frames, with the preview beside the results
const CHROME = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(p => p && existsSync(p));
// Where each part of the script starts, in seconds of video.
const PARTS = [
  ['Intro', 0], ['On real pages', 17], ['A KYC page, scored', 31], ['Get it fixed', 47],
  ['What a screen-reader user hears', 62], ['See it as', 74], ['Fix it in one click, with AI', 82],
  ['AI labels form fields', 99], ['The whole journey', 115], ['Five test sets invented by Adaption', 139],
  ['For developers, and close', 157],
];
const END = 176;

// Runs in the page before its own scripts: a pointer, highlights, smooth scrolling, a caption, and
// speech that only pretends to play (the real voices are mixed into the video afterwards).
const DUR = Object.fromEntries(TTS.map(t => [t.text, t.seconds]));
const STUB = `(() => {
  const DUR = ${JSON.stringify(DUR)};
  const voices = [
    { name: 'Microsoft Heera - English (India)', lang: 'en-IN', localService: true, default: true, voiceURI: 'Microsoft Heera - English (India)' },
    { name: 'Microsoft Kalpana - Hindi (India)', lang: 'hi-IN', localService: true, default: false, voiceURI: 'Microsoft Kalpana - Hindi (India)' },
  ];
  let timer = 0;
  const synth = {
    speaking: false, pending: false, paused: false,
    getVoices: () => voices, addEventListener() {}, removeEventListener() {}, pause() {}, resume() {},
    speak(u) {
      window.__spoken.push({ text: u.text, lang: u.lang, voice: u.voice && u.voice.name, at: Date.now() / 1000 });
      const s = DUR[u.text] !== undefined ? Math.max(DUR[u.text], 1.4) : Math.max(1.4, u.text.split(/\\s+/).length * 0.42);
      synth.speaking = true;
      if (u.onstart) u.onstart();
      timer = setTimeout(() => { synth.speaking = false; if (u.onend) u.onend(); }, s * 1000);
    },
    cancel() { clearTimeout(timer); synth.speaking = false; },
  };
  window.__spoken = [];
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; this.lang = ''; this.voice = null; } };

  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  window.__scrollTo = (y, ms) => new Promise(done => {
    const y0 = scrollY, dy = Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight)) - y0, t0 = performance.now();
    (function step(now) {
      const p = Math.min(1, (now - t0) / ms);
      scrollTo(0, y0 + dy * ease(p));
      if (p < 1) requestAnimationFrame(step); else done();
    })(t0);
  });
  window.__pick = fn => { window.__el = fn() || null; return !!window.__el; };
  window.__scrollToEl = (el, at, ms) => window.__scrollTo(scrollY + el.getBoundingClientRect().top - innerHeight * at, ms);
  window.__box = el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  window.__hl = el => { el.style.setProperty('outline', '4px solid #d6336c', 'important'); el.style.setProperty('outline-offset', '4px', 'important'); window.__lit = el; };
  window.__unhl = () => { if (window.__lit) { window.__lit.style.removeProperty('outline'); window.__lit.style.removeProperty('outline-offset'); window.__lit = null; } };
  window.__caption = text => {
    let c = document.getElementById('__cap');
    if (!text) { if (c) c.style.opacity = '0'; return; }
    if (!c) {
      c = document.createElement('div');
      c.id = '__cap';
      c.style.cssText = 'position:fixed;left:24px;bottom:24px;z-index:2147483646;padding:10px 18px;border-radius:8px;background:#141414;color:#fff;font:600 20px/1.3 "Atkinson Hyperlegible Next",system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.3);transition:opacity .4s;opacity:0';
      document.documentElement.appendChild(c);
    }
    c.textContent = text;
    requestAnimationFrame(() => { c.style.opacity = '1'; });
  };
  const add = () => {
    if (document.getElementById('__cur')) return;
    const c = document.createElement('div');
    c.id = '__cur';
    c.innerHTML = '<svg width="28" height="36" viewBox="0 0 28 36" aria-hidden="true"><path d="M3 3 L3 29 L10 22.5 L14.5 33 L19.5 31 L15 20.5 L24.5 20.5 Z" fill="#111" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg>';
    c.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(1000px,560px);filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))';
    document.documentElement.appendChild(c);
  };
  window.__move = (x, y, ms) => { const c = document.getElementById('__cur'); c.style.transition = 'transform ' + ms + 'ms cubic-bezier(.4,0,.2,1)'; c.style.transform = 'translate(' + (x - 3) + 'px,' + (y - 3) + 'px)'; };
  window.__ripple = (x, y) => {
    const r = document.createElement('div');
    r.style.cssText = 'position:fixed;z-index:2147483646;pointer-events:none;left:' + (x - 22) + 'px;top:' + (y - 22) + 'px;width:44px;height:44px;border-radius:50%;background:rgba(214,51,108,.35);border:3px solid #d6336c;transform:scale(.3);opacity:1;transition:transform .45s ease-out,opacity .6s ease-out';
    document.documentElement.appendChild(r);
    requestAnimationFrame(() => { r.style.transform = 'scale(1.2)'; r.style.opacity = '0'; });
    setTimeout(() => r.remove(), 700);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();`;

if (!CHROME) {
  console.error('Chrome not found: set CHROME to its path.');
  process.exit(2);
}
rmSync(FRAMES, { recursive: true, force: true });
mkdirSync(FRAMES, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'pahunch-video-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run', '--mute-audio', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const now = () => Date.now() / 1000;

async function target() {
  for (let i = 0; i < 50; i++) {
    try {
      const page = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === 'page');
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
  const on = (method, fn) => listeners.push(msg => { if (msg.method === method) fn(msg.params); });
  const once = method => new Promise(resolve => {
    const l = msg => {
      if (msg.method !== method) return;
      listeners.splice(listeners.indexOf(l), 1);
      resolve(msg.params);
    };
    listeners.push(l);
  });
  return new Promise((resolve, reject) => {
    ws.addEventListener('open', () => resolve({ send, on, once, close: () => ws.close() }));
    ws.addEventListener('error', reject);
  });
}

// The video's clock: wall time since the recording started, minus the waits that were cut.
let t0 = 0;
const cuts = [];
const warp = t => t - t0 - cuts.reduce((s, [a, b]) => s + (t > a ? Math.min(b, t) - a : 0), 0);
const vt = () => warp(now());
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

let cdp;
const ev = async expression => {
  const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(`${expression.slice(0, 80)}: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
  return r.result.value;
};
async function waitFor(js, timeout = 30) {
  const end = now() + timeout;
  while (now() < end) {
    if (await ev(`!!(${js})`)) return true;
    await sleep(150);
  }
  return false;
}
// Wait for something slow, keeping its first and last moments in the video.
async function waitCut(js, timeout = 60) {
  const a = now();
  const ok = await waitFor(js, timeout);
  const b = now();
  if (b - a > 1.6) cuts.push([a + 0.9, b - 0.4]);
  if (!ok) throw new Error(`never happened: ${js}`);
}
async function holdUntil(sec) {
  if (vt() > sec + 0.3) console.warn(`  running ${(vt() - sec).toFixed(1)} s late for ${mmss(sec)}`);
  while (vt() < sec) await sleep(Math.max(10, Math.min(200, (sec - vt()) * 1000)));
}

let cursor = { x: 1000, y: 560 };
async function moveTo(x, y, ms = 650) {
  const dist = Math.hypot(x - cursor.x, y - cursor.y);
  const t = Math.round(Math.min(ms, 250 + dist * 0.9));
  await ev(`window.__move(${x}, ${y}, ${t})`);
  await sleep(t + 60);
  cursor = { x, y };
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
}
async function pick(js) {
  if (!(await ev(`window.__pick(() => (${js}))`))) throw new Error(`not found: ${js}`);
}
const box = () => ev('window.__box(window.__el)');
async function scrollTo(at = 0.3, ms = 900) {
  await ev(`window.__scrollToEl(window.__el, ${at}, ${ms})`);
  await sleep(120);
}
async function click(js) {
  if (js) await pick(js);
  const b = await box();
  const x = Math.round(b.x + b.w / 2), y = Math.round(b.y + b.h / 2);
  await moveTo(x, y);
  await ev(`window.__ripple(${x}, ${y})`);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await sleep(70);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(250);
}
// Rest the pointer just below the start of the picked element and outline it for `ms`.
async function point(ms, js) {
  if (js) await pick(js);
  const b = await box();
  await moveTo(Math.round(b.x + Math.min(36, b.w / 2)), Math.round(b.y + b.h - Math.min(6, b.h / 3)));
  await ev('window.__hl(window.__el)');
  await sleep(ms);
  await ev('window.__unhl()');
}
async function type(text) {
  for (const ch of text) {
    await cdp.send('Input.insertText', { text: ch });
    await sleep(75);
  }
}
const toggle = text => `[...document.querySelectorAll('.issue-toggle')].find(b => b.textContent.includes(${JSON.stringify(text)}))`;
const card = text => `${toggle(text)}.closest('.issue')`;
const ready = `document.querySelector('.score-main') && !document.querySelector('[aria-busy="true"]')`;

const frames = [];
const marks = [];
try {
  cdp = await connect(await target());
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DSF, mobile: false });
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: STUB });
  const loaded = cdp.once('Page.loadEventFired');
  await cdp.send('Page.navigate', { url: BASE });
  await loaded;
  await waitFor("document.fonts.status === 'loaded'", 15);
  await sleep(1500);

  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const file = join(FRAMES, `f${String(frames.length).padStart(5, '0')}.jpg`);
    writeFileSync(file, Buffer.from(data, 'base64'));
    const t = now();
    frames.push({ file, t: metadata.timestamp && Math.abs(metadata.timestamp - t) < 2 ? metadata.timestamp : t });
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080 });
  t0 = now();
  const part = async i => { await holdUntil(PARTS[i][1]); marks.push([PARTS[i][0], vt()]); console.log(`${mmss(vt())} ${PARTS[i][0]}`); };

  // 0:00 Intro
  await part(0);
  await ev("window.__caption('Pahunch · live at ashish000011.github.io/rack-it-up-2026')");
  await sleep(3000);
  await point(3500, "document.querySelector('.hero-word')");
  await sleep(2500);
  await point(4000, "document.querySelector('#hero-title')");
  await holdUntil(16.3);
  await ev('window.__caption()');

  // 0:17 On real pages: the totals from 45 real bank, payment and government front pages.
  await part(1);
  await pick("document.querySelector('#real-pages')");
  await scrollTo(0.04, 1800);
  await sleep(800);
  await point(5200, "document.querySelector('.real-stats')");
  await point(4500, "document.querySelector('.real-table')");

  // 0:31 A KYC page, scored, and one barrier explained
  await part(2);
  await ev('window.__scrollTo(0, 1000)');
  await sleep(1100);
  await click("document.querySelector('.hero-cta a[href=\"#sample=bank-kyc\"]')");
  await waitCut(ready, 30);
  await sleep(200);
  await pick("document.querySelector('#results')");
  await scrollTo(0.02, 800);
  await point(2100, "document.querySelector('.score-main')");
  await point(2100, "document.querySelector('.who')");
  await pick(toggle('blink'));
  await scrollTo(0.18, 700);
  await click(toggle('blink'));
  await sleep(400);
  await pick(`[...${card('blink')}.querySelectorAll('h4')].find(h => h.textContent.includes('How to fix'))`);
  await scrollTo(0.2, 800);
  await point(2300, `[...${card('blink')}.querySelectorAll('.refs li')].find(li => /Supreme Court|Pragya/.test(li.textContent)) || ${card('blink')}.querySelector('.refs')`);

  // 0:47 Get it fixed: the complaint letter, then the same letter in Hindi.
  await part(3);
  await pick("document.querySelector('#letter-box summary')");
  await scrollTo(0.12, 1200);
  await click("document.querySelector('#letter-box summary')");
  await sleep(900);
  await pick("document.querySelector('#letter-text')");
  await scrollTo(0.08, 1000);
  await point(1700, "document.querySelector('#letter-text')");
  await ev("(() => { const t = document.querySelector('#letter-text'); const a = t.scrollTop, b = Math.min(t.scrollHeight - t.clientHeight, 520), t0 = performance.now(); const step = n => { const k = Math.min(1, (n - t0) / 1800); t.scrollTop = a + (b - a) * (k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); })()");
  await sleep(2000);
  // The language buttons sit above the letter: bring them into view before clicking हिन्दी.
  await pick("document.querySelector('input[name=\"letter-lang\"][value=\"hi\"]')");
  await scrollTo(0.12, 600);
  await click("document.querySelector('input[name=\"letter-lang\"][value=\"hi\"]').closest('label')");
  await sleep(300);
  if (!(await ev("document.querySelector('#letter-text').lang === 'hi'"))) throw new Error('the letter did not switch to Hindi');
  await point(2500, "document.querySelector('#letter-text')");

  // 1:02 What a screen-reader user hears
  await part(4);
  await pick("document.querySelector('.tabs') || document.querySelector('#tab-listen')");
  await scrollTo(0.04, 900);
  await click("document.querySelector('#tab-listen')");
  await waitFor("document.querySelector('.transcript li')", 10);
  await sleep(500);
  const field = "[...document.querySelectorAll('.transcript li.has-problem')].find(li => /edit text|edit box|blank/i.test(li.querySelector('.t-say').textContent))";
  const hindi = "[...document.querySelectorAll('.transcript li.has-problem')].find(li => li.querySelector('.t-say [lang=\"hi\"]'))";
  await pick(field);
  await scrollTo(0.4, 700);
  await click(`${field}.querySelector('.t-play')`);
  await waitFor("!window.speechSynthesis.speaking", 12);
  await sleep(600);
  await pick(hindi);
  await scrollTo(0.45, 700);
  await click(`${hindi}.querySelector('.t-play')`);
  await waitFor("!window.speechSynthesis.speaking", 12);
  await point(1200, hindi);

  // 1:14 See it as: the preview blurred for low vision, then as someone green-blind sees it.
  await part(5);
  const seeAs = async v => {
    await click("document.querySelector('#see-as')");
    await ev(`(() => { const s = document.querySelector('#see-as'); s.value = '${v}'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  };
  await pick("document.querySelector('#see-as')");
  await scrollTo(0.1, 800);
  await seeAs('lowvision');
  await sleep(2000);
  await seeAs('deuteranopia');
  await sleep(2000);
  await seeAs('');
  await sleep(200);

  // 1:22 Fix it in one click, with AI
  await part(6);
  await pick("document.querySelector('#tab-issues')");
  await scrollTo(0.3, 500);
  await click("document.querySelector('#tab-issues')");
  await sleep(150);
  await pick("document.querySelector('#scorecard')");
  await scrollTo(0.02, 700);
  if (await ev("!!document.querySelector('#ai-on') && !document.querySelector('#ai-on').checked")) await click("document.querySelector('#ai-on')");
  await point(1300, "document.querySelector('.ai-choice')");
  await click("document.querySelector('#fix-btn')");
  await waitCut("document.querySelector('.after-score') && !document.querySelector('[aria-busy=\"true\"]')", 60);
  await sleep(300);
  await pick("document.querySelector('.after-score')");
  await scrollTo(0.05, 700);
  await point(2300, "document.querySelector('.after-score .pair')");
  await pick(toggle('Buttons have no name'));
  await scrollTo(0.15, 700);
  await click(toggle('Buttons have no name'));
  await sleep(400);
  await pick(`${card('Buttons have no name')}.querySelector('.ai-made')`);
  await scrollTo(0.5, 700);
  await point(2600, `[...${card('Buttons have no name')}.querySelectorAll('pre.ins')].find(p => /selfie/i.test(p.textContent)) || ${card('Buttons have no name')}.querySelector('pre.ins')`);

  // 1:39 AI labels form fields: the Hindi form, already fixed, and the date-of-birth day box.
  await part(7);
  await ev("location.hash = '#sample=gov-scholarship+fix'");
  await waitCut("document.querySelector('.after-score') && !document.querySelector('[aria-busy=\"true\"]') && /scholarship/i.test(document.querySelector('#results-source').textContent)", 60);
  await sleep(500);
  const dayBox = "[...document.querySelectorAll('.ai-made')].find(e => e.parentElement.textContent.includes('dob_d'))";
  const dayCard = `${dayBox}.closest('.issue')`;
  await pick(`${dayCard}.querySelector('.issue-toggle')`);
  await scrollTo(0.15, 1000);
  if (await ev(`${dayCard}.querySelector('.issue-toggle').getAttribute('aria-expanded') !== 'true'`)) await click(`${dayCard}.querySelector('.issue-toggle')`);
  await sleep(700);
  await pick(`${dayBox}.parentElement`);
  await scrollTo(0.42, 1100);
  await point(4200, `${dayBox}.parentElement.querySelector('pre.ins') || ${dayBox}.parentElement`);
  await point(3200, dayBox);

  // 1:55 The whole journey: four steps, who is stopped where, then the whole journey fixed.
  await part(8);
  await pick("document.querySelector('.sample-journey')");
  await scrollTo(0.35, 1300);
  await click("document.querySelector('.sample-journey')");
  await waitCut("document.querySelector('#journey:not([hidden]) .j-map') && !document.querySelector('[aria-busy=\"true\"]')", 60);
  await sleep(500);
  await pick("document.querySelector('#journey')");
  await scrollTo(0.0, 1100);
  await point(2400, "document.querySelector('.j-sum')");
  await point(1700, "document.querySelectorAll('.j-map td.j-stop')[0]");
  await point(1700, "[...document.querySelectorAll('.j-map td.j-stop')].find(td => td.cellIndex === 2)");
  await point(1700, "[...document.querySelectorAll('.j-map td.j-stop')].find(td => td.cellIndex === 3)");
  await pick("document.querySelector('#journey-fix')");
  await scrollTo(0.6, 900);
  await click("document.querySelector('#journey-fix')");
  await waitCut("document.querySelector('.j-after') && !document.querySelector('#journey-fix')", 90);
  await sleep(400);
  await pick("document.querySelector('#journey')");
  await scrollTo(0.0, 900);
  await point(3000, "document.querySelector('.j-sum')");
  await point(2500, "document.querySelector('.j-after')");

  // 2:19 Five test sets invented by Adaption: row 17 every time, picked through the button's own random choice.
  await part(9);
  await pick("document.querySelector('.sample-adaption')");
  await scrollTo(0.35, 1300);
  await ev(`fetch(new URL('samples/adaption-pages.json', location.href)).then(r => r.json()).then(d => {
    const i = d.pages.findIndex(p => p.n === 17);
    const rnd = Math.random;
    Math.random = () => { Math.random = rnd; return (i + 0.5) / d.pages.length; };
    return i;
  })`);
  await click("document.querySelector('.sample-adaption')");
  await waitCut(`${ready} && document.querySelector('.adaption-note')`, 30);
  await sleep(400);
  await pick("document.querySelector('#results')");
  await scrollTo(0.02, 1100);
  await sleep(1000);
  await point(8000, "document.querySelector('.adaption-note')");
  await point(2500, "document.querySelector('.score-main')");

  // 2:37 For developers, and close
  await part(10);
  await pick("document.querySelector('#developers')");
  await scrollTo(0.08, 2200);
  await sleep(800);
  await point(2500, "document.querySelector('#developers h2') || document.querySelector('#developers')");
  await point(3500, "[...document.querySelectorAll('#developers article')].find(a => /GitHub Action/.test(a.textContent))");
  await point(3000, "[...document.querySelectorAll('#developers article')].find(a => /MCP|coding assistant/i.test(a.textContent)) || document.querySelector('#developers')");
  await ev('window.__scrollTo(0, 2200)');
  await sleep(2300);
  await ev("window.__caption('Try it: ashish000011.github.io/rack-it-up-2026')");
  await holdUntil(END);
  await cdp.send('Page.stopScreencast');
  const tEnd = now();
  const spoken = await ev('window.__spoken');
  cdp.close();

  // Frames -> a constant 30 fps video, with the cut waits taken out.
  const lines = [];
  for (let i = 0; i < frames.length; i++) {
    const a = Math.max(0, warp(frames[i].t));
    const b = Math.max(0, i + 1 < frames.length ? warp(frames[i + 1].t) : warp(tEnd));
    if (b - a > 0.0005) lines.push(`file '${frames[i].file.replace(/\\/g, '/')}'`, `duration ${(b - a).toFixed(4)}`);
  }
  lines.push(`file '${frames[frames.length - 1].file.replace(/\\/g, '/')}'`);
  writeFileSync(join(OUT, 'frames.txt'), `${lines.join('\n')}\n`);
  const length = warp(tEnd);

  // The Listen lines, in the voices Chrome uses on this PC, where they played.
  const clips = spoken.map(s => ({ ...s, clip: TTS.find(t => t.text === s.text), v: warp(s.at) })).filter(s => s.clip && s.clip.seconds > 0.2);
  const args = ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(OUT, 'frames.txt'), '-f', 'lavfi', '-t', length.toFixed(3), '-i', 'anullsrc=r=48000:cl=stereo'];
  clips.forEach(c => args.push('-i', c.clip.out));
  const mix = clips.map((c, k) => `[${k + 2}:a]adelay=${Math.round(c.v * 1000)}:all=1,volume=1.6,aformat=sample_rates=48000:channel_layouts=stereo[s${k}]`);
  const graph = [
    '[0:v]fps=30,scale=1920:1080:flags=lanczos,format=yuv420p[v]',
    ...mix,
    `[1:a]${clips.map((_, k) => `[s${k}]`).join('')}amix=inputs=${clips.length + 1}:duration=first:normalize=0[a]`,
  ].join(';');
  const mp4 = join(OUT, 'pahunch-demo.mp4');
  args.push('-filter_complex', graph, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-t', length.toFixed(3), mp4);
  execFileSync('ffmpeg', args, { stdio: 'inherit' });

  writeFileSync(join(OUT, 'spoken.json'), JSON.stringify(spoken.map(s => ({ ...s, video: +warp(s.at).toFixed(2) })), null, 2));
  writeFileSync(join(OUT, 'cues.json'), JSON.stringify({ parts: marks.map(([name, s]) => ({ name, start: +s.toFixed(2) })), length: +length.toFixed(2), cuts: cuts.map(([a, b]) => +(b - a).toFixed(1)) }, null, 2));
  console.log(`${mp4}: ${mmss(length)} long, ${frames.length} frames, ${cuts.length} waits cut (${cuts.map(([a, b]) => (b - a).toFixed(1)).join(', ')} s), ${clips.length} voice clips`);
} finally {
  chrome.kill();
  await sleep(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* Chrome may still hold files */ }
}
