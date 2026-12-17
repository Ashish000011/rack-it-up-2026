// Check real public Indian bank, payment and government pages the way a judge would through the
// app's "Check a web address" box: Pahunch's AI service fetches each page's HTML (the page's own
// scripts never run), then the same checks and auto-fix the app runs. Writes only totals to
// eval/real-pages.md and eval/real-pages.json: no single site's score is published. Each site's
// own result goes to .local/real-pages-detail.json, outside git, for checking by hand.
// Usage: node scripts/real-pages.js
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { auditHtml, fixHtml } from '../lib/node.js';
import { RULES } from '../web/js/engine/rules.js';
import { aiCandidates, kindOf } from '../web/js/engine/ai-names.js';

const root = resolve(import.meta.dirname, '..');
const SERVICE = process.env.PAHUNCH_AI_URL || 'https://pahunch-ai.pahunch.workers.dev';
const ORIGIN = 'https://ashish000011.github.io';
const PAUSE_MS = 7000; // the service fetches at most 10 pages a minute for one address
const INDIA = new Set(RULES.map(r => r.id));
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Public entry pages people use for identity, KYC, payments and government services.
const SITES = [
  ['government', 'https://uidai.gov.in/'],
  ['government', 'https://myaadhaar.uidai.gov.in/'],
  ['government', 'https://www.digilocker.gov.in/'],
  ['government', 'https://scholarships.gov.in/'],
  ['government', 'https://www.incometax.gov.in/iec/foportal/'],
  ['government', 'https://www.india.gov.in/'],
  ['government', 'https://www.passportindia.gov.in/'],
  ['government', 'https://www.epfindia.gov.in/'],
  ['government', 'https://web.umang.gov.in/'],
  ['government', 'https://pmkisan.gov.in/'],
  ['government', 'https://parivahan.gov.in/parivahan/'],
  ['government', 'https://voters.eci.gov.in/'],
  ['government', 'https://www.gst.gov.in/'],
  ['government', 'https://www.onlineservices.nsdl.com/paam/endUserRegisterContact.html'],
  ['government', 'https://www.pan.utiitsl.com/'],
  ['government', 'https://abha.abdm.gov.in/'],
  ['government', 'https://www.mygov.in/'],
  ['government', 'https://eshram.gov.in/'],
  ['government', 'https://www.mca.gov.in/'],
  ['government', 'https://www.ncs.gov.in/'],
  ['government', 'https://services.india.gov.in/'],
  ['bank', 'https://www.onlinesbi.sbi/'],
  ['bank', 'https://www.hdfcbank.com/'],
  ['bank', 'https://www.icicibank.com/'],
  ['bank', 'https://www.axisbank.com/'],
  ['bank', 'https://www.kotak.com/'],
  ['bank', 'https://www.pnbindia.in/'],
  ['bank', 'https://www.bankofbaroda.in/'],
  ['bank', 'https://www.ippbonline.com/'],
  ['bank', 'https://www.unionbankofindia.co.in/'],
  ['bank', 'https://www.canarabank.com/'],
  ['bank', 'https://www.idfcfirstbank.com/'],
  ['bank', 'https://www.yesbank.in/'],
  ['bank', 'https://www.indusind.com/'],
  ['bank', 'https://www.federalbank.co.in/'],
  ['bank', 'https://www.aubank.in/'],
  ['bank', 'https://bandhanbank.com/'],
  ['payments', 'https://www.npci.org.in/'],
  ['payments', 'https://www.irctc.co.in/'],
  ['payments', 'https://paytm.com/'],
  ['payments', 'https://www.phonepe.com/'],
  ['finance', 'https://www.cvlkra.com/'],
  ['finance', 'https://www.camsonline.com/'],
  ['finance', 'https://www.licindia.in/'],
  ['finance', 'https://www.cdslindia.com/'],
];

async function fetchPage(url) {
  for (let n = 1; ; n++) {
    try {
      const res = await fetch(`${SERVICE}/page`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: ORIGIN },
        body: JSON.stringify({ url }),
        signal: AbortSignal.timeout(60000),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 429 && n < 3) { await sleep(30000); continue; }
      if (!res.ok || typeof data.html !== 'string') return { error: data.error || `status ${res.status}`, status: data.status };
      return data;
    } catch (e) {
      if (n >= 3) return { error: e.name === 'TimeoutError' ? 'timeout' : 'network' };
      await sleep(5000);
    }
  }
}

const median = xs => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};

async function checkOne(kind, url) {
  const page = await fetchPage(url);
  if (page.error) return { kind, url, fetched: false, error: page.status ? `${page.error} (${page.status})` : page.error };
  const before = await auditHtml(page.html, { url: page.url });
  const row = {
    kind, url, finalUrl: page.url, fetched: true, bytes: page.html.length, empty: before.empty,
    score: before.score, grade: before.grade, blockers: before.blockers,
    issues: before.issues.map(i => ({ id: i.id, title: i.title, impact: i.impact, blocks: i.blocks, nodes: i.nodes.length })),
    axe: before.checks.axe,
  };
  if (before.empty) return row;
  const { html: fixed, applied } = fixHtml(page.html, before.issues);
  const ai = { img: 0, 'image-button': 0, button: 0, link: 0, field: 0 };
  for (const a of aiCandidates(applied)) ai[kindOf(a.el)] += 1;
  const after = await auditHtml(fixed, { url: page.url });
  return { ...row, ai, after: { score: after.score, blockers: after.blockers, grade: after.grade } };
}

function summarize(rows, when) {
  const fetched = rows.filter(r => r.fetched);
  const checked = fetched.filter(r => !r.empty);
  const byIssue = new Map();
  for (const r of checked) {
    for (const i of r.issues) {
      const e = byIssue.get(i.id) || { id: i.id, title: i.title, india: INDIA.has(i.id), blocks: i.blocks, pages: 0, elements: 0 };
      e.pages += 1;
      e.elements += i.nodes;
      e.blocks = e.blocks || i.blocks;
      byIssue.set(i.id, e);
    }
  }
  const issues = [...byIssue.values()].sort((a, b) => b.pages - a.pages || b.elements - a.elements);
  const kinds = ['government', 'bank', 'payments', 'finance'].map(kind => {
    const k = checked.filter(r => r.kind === kind);
    return { kind, checked: k.length, blocked: k.filter(r => r.blockers > 0).length, median: median(k.map(r => r.score)) };
  }).filter(k => k.checked);
  const ai = { img: 0, 'image-button': 0, button: 0, link: 0, field: 0 };
  for (const r of checked) for (const [k, v] of Object.entries(r.ai)) ai[k] += v;
  return {
    when,
    attempted: rows.length,
    fetched: fetched.length,
    notFetched: rows.filter(r => !r.fetched).map(r => r.error).sort(),
    empty: fetched.filter(r => r.empty).length,
    checked: checked.length,
    withBlocker: checked.filter(r => r.blockers > 0).length,
    withIndiaIssue: checked.filter(r => r.issues.some(i => INDIA.has(i.id))).length,
    medianScore: median(checked.map(r => r.score)),
    medianAfterFix: median(checked.map(r => r.after.score)),
    blockersBefore: checked.reduce((n, r) => n + r.blockers, 0),
    blockersAfter: checked.reduce((n, r) => n + r.after.blockers, 0),
    clearedByFix: checked.filter(r => r.blockers > 0 && r.after.blockers === 0).length,
    kinds,
    ai,
    issues,
  };
}

const pct = (n, d) => (d ? `${Math.round((100 * n) / d)}%` : '-');

function markdown(s) {
  const L = [];
  L.push('# Pahunch on real public pages', '');
  L.push(`Checked on ${s.when} with \`node scripts/real-pages.js\`. Each page's HTML was fetched the way the app's "Check a web address" box fetches it, through Pahunch's AI service, without running the page's own scripts, then checked with the same India rules, axe-core checks and auto-fix as the app.`, '');
  L.push('Only totals are published here, never one site\'s score: an automated check finds some barriers, not all, and a page can change any day. The list of pages is in the script.', '');
  L.push('## Totals', '');
  L.push('| | Pages |', '|---|---|');
  L.push(`| Tried | ${s.attempted} |`);
  L.push(`| Fetched | ${s.fetched} |`);
  L.push(`| Built by JavaScript, so nothing to check in their HTML | ${s.empty} |`);
  L.push(`| **Checked** | **${s.checked}** |`);
  L.push(`| With at least one blocker (something that stops a disabled person) | **${s.withBlocker} of ${s.checked} (${pct(s.withBlocker, s.checked)})** |`);
  L.push(`| With at least one issue only Pahunch's India rules find | ${s.withIndiaIssue} of ${s.checked} |`);
  L.push('');
  L.push(`Median score: **${s.medianScore}** out of 100 before auto-fix, **${s.medianAfterFix}** after. Auto-fix cleared every blocker on ${s.clearedByFix} of the ${s.withBlocker} pages that had one (${s.blockersBefore} blockers before, ${s.blockersAfter} after; a blocker that stays needs a developer, such as a CAPTCHA with no other way through).`, '');
  if (s.notFetched.length) L.push(`Not fetched: ${s.notFetched.length} (${[...new Set(s.notFetched)].join(', ')}). Some sites turn away requests from cloud servers.`, '');
  L.push('| Kind of site | Checked | With a blocker | Median score |', '|---|---|---|---|');
  const KIND = { government: 'Government services', bank: 'Banks', payments: 'Payments', finance: 'KYC agencies, depositories and insurance' };
  for (const k of s.kinds) L.push(`| ${KIND[k.kind]} | ${k.checked} | ${k.blocked} | ${k.median} |`);
  L.push('', '## Most common issues', '');
  L.push('| Issue | Pages | Elements | Found by |', '|---|---|---|---|');
  for (const i of s.issues.slice(0, 12)) L.push(`| ${i.title || i.id}${i.blocks ? ' (blocker)' : ''} | ${i.pages} | ${i.elements} | ${i.india ? 'Pahunch India rule' : 'axe-core'} |`);
  L.push('', '## What would go to the AI', '');
  const a = s.ai;
  L.push(`Auto-fix could only guess a name for ${a.img + a['image-button']} images, ${a.button} icon buttons, ${a.link} icon links and ${a.field} form fields across the ${s.checked} pages. With "Let AI name…" on, the app sends those to the AI service, checks each answer and keeps the guess when an answer fails.`, '');
  return `${L.join('\n')}\n`;
}

async function main() {
  const rows = [];
  for (const [i, [kind, url]] of SITES.entries()) {
    if (i) await sleep(PAUSE_MS);
    process.stdout.write(`${String(i + 1).padStart(2)}. ${url} … `);
    try {
      const r = await checkOne(kind, url);
      rows.push(r);
      console.log(!r.fetched ? `not fetched: ${r.error}` : r.empty ? 'nothing to check' : `${r.score}, ${r.grade}, ${r.blockers} blockers → after fix ${r.after.score}, ${r.after.blockers}`);
    } catch (e) {
      rows.push({ kind, url, fetched: false, error: 'check_failed' });
      console.log(`check failed: ${e.message}`);
    }
  }
  const when = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' IST';
  const s = summarize(rows, when);
  writeFileSync(join(root, 'eval', 'real-pages.json'), `${JSON.stringify(s, null, 2)}\n`);
  writeFileSync(join(root, 'eval', 'real-pages.md'), markdown(s));
  mkdirSync(join(root, '.local'), { recursive: true });
  writeFileSync(join(root, '.local', 'real-pages-detail.json'), `${JSON.stringify(rows, null, 2)}\n`);
  console.log(`\n${s.checked} checked, ${s.withBlocker} with a blocker, median ${s.medianScore} → ${s.medianAfterFix}. Wrote eval/real-pages.md`);
}

await main();
