// Pahunch: load a page, render it in a sandboxed preview, run the checks, and show who gets
// stopped, what a screen reader says, and what auto-fix can repair. Checks run in the browser;
// only AI naming, when it's on, sends anything out (unnamed images and the text near them).
import { audit, IMPACTS } from './engine/audit.js';
import { sanitizeDocument, resolvePath, INJECTED } from './engine/dom.js';
import { applyFixes, fixStatus } from './engine/fixes.js';
import { aiCandidates, buildTask, checkName, applyName, pageLangOf, kindOf, AI_MAX } from './engine/ai-names.js';
import { imageFor, describeAll, PROVIDER_LABEL, fetchPage, pageError, withScheme, addressFromHash } from './ai.js';
import { readPage, LANG_NAMES } from './engine/reader.js';
import { RULES } from './engine/rules.js';
import { WHO, lawRefs } from './engine/refs.js';
import { dominantScript } from './engine/scripts.js';
import { journeyMap, finishLine } from './engine/journey.js';
import { complaintLetter } from './engine/letter.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// "2 images or icons and 1 form field": what the AI is asked to name.
function aiWhat(entries) {
  const fields = entries.filter(e => kindOf(e.el) === 'field').length;
  const pictures = entries.length - fields;
  return [pictures ? plural(pictures, 'image or icon', 'images and icons') : '', fields ? plural(fields, 'form field') : '']
    .filter(Boolean).join(' and ');
}
const wide = () => matchMedia('(min-width: 1100px)').matches;

const APP_URL = new URL('.', location.href).href;
const AXE_URL = new URL('vendor/axe.min.js', APP_URL).href;
const IMPACT_LABEL = { critical: 'Critical', serious: 'Serious', moderate: 'Moderate', minor: 'Minor' };
const FIX_LABEL = { auto: 'Auto-fix', ai: 'Auto-fix with AI', input: 'Auto-fix, then check it', manual: 'Needs a developer' };
const FIXED_LABEL = { auto: 'Fixed', ai: 'Named by AI: check it', input: 'Fixed: check the wording', manual: 'Needs a developer' };
const GRADE_CLASS = { Blocked: 'grade-blocked', 'Hard to use': 'grade-hard', 'Needs work': 'grade-needs', Good: 'grade-good' };
const PROBLEM_LABEL = { unlabelled: 'No label', 'wrong-voice': 'Wrong voice', 'no-keyboard': 'Not really a button', silent: 'Silent' };
const SAMPLES = {
  'bank-kyc': 'Asha Bank account opening (fictional sample)',
  'card-otp': 'Card payment OTP (fictional sample)',
  'gov-scholarship': 'Scholarship form in Hindi (fictional sample)',
  adaption: 'A page invented by Adaption (fictional)',
};
// Built-in journeys: several fictional pages a person has to get through in order.
const JOURNEYS = {
  savings: {
    label: 'Opening a savings account at the fictional Asha Bank, in 4 steps',
    steps: [
      ['1-mobile', 'Mobile number'],
      ['2-pan-aadhaar', 'PAN and Aadhaar'],
      ['3-selfie', 'Live selfie'],
      ['4-esign', 'e-Sign'],
    ],
  },
};
const JOURNEY_MAX = 8;
const HIGHLIGHT_CSS = '[data-ph-hl]{outline:4px solid #e11d48!important;outline-offset:3px!important;box-shadow:0 0 0 9px rgba(225,29,72,.28)!important}';

const ui = {
  status: $('#status'),
  error: $('#error'),
  results: $('#results'),
  title: $('#results-title'),
  source: $('#results-source'),
  scorecard: $('#scorecard'),
  issues: $('#panel-issues'),
  listen: $('#panel-listen'),
  pagePanel: $('#panel-page'),
  frames: { before: $('#frame-before'), after: $('#frame-after') },
  html: $('#html-input'),
  file: $('#file-input'),
  url: $('#url-input'),
  urlForm: $('#url-form'),
  urlBtn: $('#url-check'),
  journey: $('#journey'),
  letter: $('#letter'),
  journeyTitle: $('#journey-title'),
  journeySource: $('#journey-source'),
  journeyBody: $('#journey-body'),
  journeyFrame: $('#frame-journey'),
};

const state = {
  run: 0, label: '', name: 'page', base: '', html: '',
  before: null, after: null, fixDoc: null, fixedHtml: '', applied: [], fixes: {},
  aiOn: false, aiCount: 0, ai: null,
  filter: 'all', open: new Set(), tab: 'issues', version: 'before', listenVersion: 'before', speech: null,
};

/* ---------- Messages ---------- */

function say(msg) { ui.status.textContent = msg; }
function fail(msg) {
  ui.error.textContent = msg;
  ui.error.hidden = false;
  say('');
}
function clearError() {
  ui.error.hidden = true;
  ui.error.textContent = '';
}

/* ---------- Rendering a page in the sandboxed preview ---------- */

// The page as the preview loads it: its scripts and handlers switched off, a policy that only
// lets axe-core run, a <base> so its images and styles load, and a style for highlighting.
function prepare(html, base) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  sanitizeDocument(doc);
  const mark = el => { el.setAttribute(INJECTED, ''); return el; };
  const csp = mark(doc.createElement('meta'));
  csp.setAttribute('http-equiv', 'Content-Security-Policy');
  csp.setAttribute('content', `script-src ${location.origin}; object-src 'none'; form-action 'none'`);
  doc.head.prepend(csp);
  const own = doc.querySelector('base[data-ph-href]');
  const ownHref = own ? own.getAttribute('data-ph-href') : '';
  const href = base || (/^https?:/i.test(ownHref) ? ownHref : '');
  if (href) {
    const b = mark(doc.createElement('base'));
    b.setAttribute('href', href);
    csp.after(b);
  }
  const style = mark(doc.createElement('style'));
  style.textContent = HIGHLIGHT_CSS;
  doc.head.append(style);
  const script = mark(doc.createElement('script'));
  script.setAttribute('src', AXE_URL);
  doc.head.append(script);
  return `${doc.doctype ? '<!doctype html>\n' : ''}${doc.documentElement.outerHTML}`;
}

// Load into the frame. Waits for the load event, or carries on once axe-core is ready if
// slow images hold the load event up.
function render(frame, src) {
  return new Promise((resolve, reject) => {
    let poll = 0;
    const started = Date.now();
    const done = ok => {
      clearInterval(poll);
      frame.removeEventListener('load', onLoad);
      if (ok) resolve();
      else reject(new Error('the page took too long to load in the preview'));
    };
    const onLoad = () => done(true);
    frame.addEventListener('load', onLoad);
    frame.srcdoc = src;
    poll = setInterval(() => {
      const win = frame.contentWindow;
      const waited = Date.now() - started;
      if (waited > 6000 && win && win.axe && win.document.readyState !== 'loading') done(true);
      else if (waited > 25000) done(false);
    }, 400);
  });
}

function guardFrame(doc) {
  // Links and forms in the preview go nowhere.
  doc.addEventListener('click', e => {
    if (e.target.closest && e.target.closest('a[href], area[href]')) e.preventDefault();
  }, true);
  doc.addEventListener('submit', e => e.preventDefault(), true);
}

async function auditFrame(frame, html, url) {
  const doc = frame.contentDocument;
  guardFrame(doc);
  const result = await audit({ doc, source: html, axe: frame.contentWindow.axe || null, url });
  return { result, doc, items: readPage(doc, result.issues) };
}

/* ---------- Checking ---------- */

async function check({ html, label, name = 'page', base = '', fromJourney = false }) {
  const run = ++state.run;
  stopSpeech();
  clearError();
  if (!fromJourney) {
    ui.journey.hidden = true;
    journey.open = -1;
  }
  if (!html || !/<[a-z!]/i.test(html)) {
    fail('That doesn\'t look like HTML. Paste the page\'s source code, which starts with <!doctype html> or <html>.');
    return;
  }
  Object.assign(state, {
    label, name, base, html, before: null, after: null, fixDoc: null, fixedHtml: '', applied: [], fixes: {},
    aiOn: aiDefault(name), aiCount: 0, ai: null,
    filter: 'all', open: new Set(), listenVersion: 'before',
  });
  say(`Checking ${label}…`);
  ui.results.hidden = false;
  ui.results.setAttribute('aria-busy', 'true');
  ui.source.textContent = label;
  ui.scorecard.innerHTML = '<p>Checking the page…</p>';
  ui.letter.hidden = true;
  ui.letter.innerHTML = '';
  ui.issues.innerHTML = '';
  ui.listen.innerHTML = '';
  setVersion('before');
  try {
    await render(ui.frames.before, prepare(html, base));
    if (run !== state.run) return;
    state.before = await auditFrame(ui.frames.before, html, base);
    if (run !== state.run) return;
    const fixDoc = new DOMParser().parseFromString(html, 'text/html');
    state.applied = applyFixes(fixDoc, state.before.result.issues);
    state.fixes = fixStatus(state.before.result.issues, state.applied);
    state.fixDoc = fixDoc;
    state.fixedHtml = serialize(fixDoc);
    const aiEntries = aiCandidates(state.applied).slice(0, AI_MAX);
    state.aiCount = aiEntries.length;
    state.aiWhat = aiWhat(aiEntries);
  } catch (err) {
    if (run !== state.run) return;
    ui.results.removeAttribute('aria-busy');
    ui.results.hidden = true;
    fail(`Pahunch couldn't check this page: ${(err && err.message) || err}.`);
    return;
  }
  ui.results.removeAttribute('aria-busy');
  renderScorecard();
  renderLetter();
  renderIssues();
  renderListen();
  selectTab('issues');
  const r = state.before.result;
  say(r.empty ? `Checked ${label}. Nothing to check: the page has no text or controls.`
    : `Checked ${label}. Score ${r.score} out of 100, ${r.grade}. ${plural(r.issues.length, 'issue')}${r.blockers ? `, ${plural(r.blockers, 'blocker')}` : ''}.`);
  ui.title.focus();
}

async function autoFix() {
  if (!state.before || state.after || !state.fixedHtml) return;
  const run = state.run;
  const btn = $('#fix-btn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Fixing…';
  }
  if (state.aiOn && state.aiCount && !state.ai) {
    try {
      await runAi(run);
    } catch (err) {
      state.ai = { asked: state.aiCount, named: 0, providers: [], error: (err && err.message) || String(err) };
    }
    if (run !== state.run) return;
  }
  say('Applying fixes and checking the page again…');
  try {
    await render(ui.frames.after, prepare(state.fixedHtml, state.base));
    if (run !== state.run) return;
    state.after = await auditFrame(ui.frames.after, state.fixedHtml, state.base);
  } catch (err) {
    if (run !== state.run) return;
    fail(`Auto-fix couldn't finish: ${(err && err.message) || err}.`);
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Fix automatically';
    }
    return;
  }
  if (run !== state.run) return;
  stopSpeech();
  state.listenVersion = 'after';
  renderScorecard();
  renderIssues();
  renderListen();
  setVersion('after');
  const a = state.after.result;
  const toCheck = state.applied.filter(x => x.needsInput).length;
  const aiSaid = state.ai ? (state.ai.error ? ' AI naming wasn\'t available, so Pahunch used its own guesses.' : ` AI wrote ${plural(state.ai.named, 'name')}.`) : '';
  say(`Auto-fix made ${plural(state.applied.length, 'change')}. The score went from ${state.before.result.score} to ${a.score}.${aiSaid}${toCheck ? (toCheck === 1 ? ' 1 of the changes needs you to check or finish it.' : ` ${toCheck} of the changes need you to check or finish them.`) : ''}`);
  const next = $('#download-fixed');
  if (next) next.focus();
}

/* ---------- Journeys: several pages in order ---------- */

// One blocked step stops the whole journey, so each step is checked in turn in an offstage
// preview, and the map shows, for each group of people, the first step that stops them.
// `pages` is [{ name, html, base }].
const journey = { label: '', name: '', steps: [], fixed: false, open: -1 };

async function checkJourney({ label, name, pages }) {
  const run = ++state.run;
  stopSpeech();
  clearError();
  Object.assign(journey, { label, name, steps: pages.map(p => ({ ...p, before: null, after: null, fixedHtml: '' })), fixed: false, open: -1 });
  ui.results.hidden = true;
  ui.journey.hidden = false;
  ui.journey.setAttribute('aria-busy', 'true');
  ui.journeySource.textContent = label;
  ui.journeyBody.innerHTML = '<p>Checking the journey…</p>';
  try {
    for (const [i, step] of journey.steps.entries()) {
      say(`Checking step ${i + 1} of ${journey.steps.length}: ${step.name}…`);
      await render(ui.journeyFrame, prepare(step.html, step.base));
      if (run !== state.run) return;
      step.before = (await auditFrame(ui.journeyFrame, step.html, step.base)).result;
      if (run !== state.run) return;
      const fixDoc = new DOMParser().parseFromString(step.html, 'text/html');
      applyFixes(fixDoc, step.before.issues);
      step.fixedHtml = serialize(fixDoc);
    }
  } catch (err) {
    if (run !== state.run) return;
    ui.journey.removeAttribute('aria-busy');
    ui.journey.hidden = true;
    fail(`Pahunch couldn't check this journey: ${(err && err.message) || err}.`);
    return;
  }
  ui.journey.removeAttribute('aria-busy');
  renderJourney();
  const map = journeyMap(journey.steps.map(s => ({ name: s.name, result: s.before })));
  say(`Checked ${plural(journey.steps.length, 'step')}. ${finishLine(map)}`);
  ui.journeyTitle.focus();
}

async function fixJourney() {
  if (journey.fixed || !journey.steps.length) return;
  const run = state.run;
  const btn = $('#journey-fix');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Fixing…';
  }
  try {
    for (const [i, step] of journey.steps.entries()) {
      say(`Fixing step ${i + 1} of ${journey.steps.length} and checking it again…`);
      await render(ui.journeyFrame, prepare(step.fixedHtml, step.base));
      if (run !== state.run) return;
      step.after = (await auditFrame(ui.journeyFrame, step.fixedHtml, step.base)).result;
    }
  } catch (err) {
    if (run !== state.run) return;
    fail(`Auto-fix couldn't finish: ${(err && err.message) || err}.`);
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Fix the whole journey';
    }
    return;
  }
  if (run !== state.run) return;
  journey.fixed = true;
  renderJourney();
  const after = journeyMap(journey.steps.map(s => ({ name: s.name, result: s.after })));
  say(`Auto-fix done. ${finishLine(after)}`);
  const next = $('#journey-report');
  if (next) next.focus();
}

const stopText = g => (g.stoppedAt < 0 ? 'Finishes' : `Stopped at step ${g.stoppedAt + 1}`);

function renderJourney() {
  const before = journeyMap(journey.steps.map(s => ({ name: s.name, result: s.before })));
  const after = journey.fixed ? journeyMap(journey.steps.map(s => ({ name: s.name, result: s.after }))) : null;
  const head = journey.steps.map((s, i) => {
    const b = before.steps[i];
    const a = after && after.steps[i];
    const cls = b.empty ? '' : (GRADE_CLASS[b.grade] || '');
    const score = b.empty ? 'Nothing to check' : `${b.score}, ${b.grade}${a ? ` → ${a.score}, ${a.grade}` : ''}`;
    return `<th scope="col"><button type="button" class="j-step" data-step="${i}"${journey.open === i ? ' aria-current="true"' : ''}><span class="j-n">Step ${i + 1}</span> ${esc(s.name)}</button><span class="j-score ${cls}">${esc(score)}</span></th>`;
  }).join('');
  const rows = before.groups.map((g, gi) => {
    const cells = journey.steps.map((s, i) => {
      if (g.stoppedAt === i) return `<td class="j-stop"><span class="j-mark" aria-hidden="true">✕</span> <strong>Stopped</strong> <span class="j-why">${esc(g.by)}</span></td>`;
      if (g.stoppedAt >= 0 && i > g.stoppedAt) return '<td class="j-none">Never gets here</td>';
      return '<td class="j-ok"><span class="j-mark" aria-hidden="true">✓</span> Gets through</td>';
    }).join('');
    const ag = after && after.groups[gi];
    return `<tr><th scope="row">${esc(g.label)}</th>${cells}<td class="j-result ${g.stoppedAt < 0 ? 'ok' : 'stop'}">${stopText(g)}${ag ? `<span class="j-after ${ag.stoppedAt < 0 ? 'ok' : 'stop'}">After auto-fix: ${stopText(ag)}</span>` : ''}</td></tr>`;
  }).join('');
  const empty = before.steps.filter(s => s.empty).length;
  ui.journeyBody.innerHTML = `
    <p class="j-sum"><strong>${esc(finishLine(before))}</strong>${after ? ` <strong>After auto-fix: ${after.finish} of ${after.groups.length}.</strong>` : ''} One blocked step stops the whole journey, however good the other steps are.</p>
    ${empty ? `<p class="note">${plural(empty, 'step')} had nothing to check: ${empty === 1 ? 'it probably builds' : 'they probably build'} itself with JavaScript, which Pahunch never runs.</p>` : ''}
    <div class="j-wrap" role="region" aria-labelledby="journey-title" tabindex="0">
      <table class="j-map">
        <caption class="visually-hidden">Where each group of people gets stopped, step by step</caption>
        <thead><tr><th scope="col">People</th>${head}<th scope="col">Whole journey</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <p class="hint">Open a step to see its issues, hear it with a screen reader, let AI name its images, icons and form fields, and download its fixed page.</p>
    <div class="actions">
      ${after ? '' : '<button type="button" class="btn primary" id="journey-fix">Fix the whole journey</button>'}
      <button type="button" class="btn${after ? ' primary' : ''}" id="journey-report">Download journey report</button>
    </div>`;
}

async function openJourneyStep(i) {
  const step = journey.steps[i];
  if (!step) return;
  journey.open = i;
  renderJourney();
  await check({ html: step.html, label: `Step ${i + 1} of ${journey.steps.length}: ${step.name}`, name: `${journey.name}-step-${i + 1}`, base: step.base, fromJourney: true });
}

function journeyMarkdown() {
  const before = journeyMap(journey.steps.map(s => ({ name: s.name, result: s.before })));
  const after = journey.fixed ? journeyMap(journey.steps.map(s => ({ name: s.name, result: s.after }))) : null;
  const lines = ['# Pahunch journey report', '', `${journey.label}. Checked ${new Date().toISOString().slice(0, 10)}.`, '',
    `**${finishLine(before)}**${after ? ` After auto-fix: ${after.finish} of ${after.groups.length}.` : ''}`, '',
    '| Step | Score | Blockers |' + (after ? ' After auto-fix |' : ''), '|---|---|---|' + (after ? '---|' : '')];
  before.steps.forEach((s, i) => {
    const a = after && after.steps[i];
    lines.push(`| ${i + 1}. ${s.name} | ${s.empty ? 'Nothing to check' : `${s.score}, ${s.grade}`} | ${s.blockers} |${a ? ` ${a.score}, ${a.grade} |` : ''}`);
  });
  lines.push('', '## Who gets stopped where', '');
  for (const g of before.groups) {
    lines.push(g.stoppedAt < 0 ? `- **${g.label}:** can finish.` : `- **${g.label}:** stopped at step ${g.stoppedAt + 1} (${before.steps[g.stoppedAt].name}): ${g.by}.`);
  }
  lines.push('', 'Automated checks can\'t find everything: test the journey with disabled people too.', '');
  return lines.join('\n');
}

async function runJourney(key, btn, { fix = false } = {}) {
  const j = JOURNEYS[key];
  if (!j) return;
  if (btn) btn.setAttribute('aria-busy', 'true');
  try {
    const pages = await Promise.all(j.steps.map(async ([file, name]) => {
      const url = new URL(`samples/journey/${file}.html`, APP_URL).href;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`the server answered ${res.status}`);
      return { name, html: await res.text(), base: url };
    }));
    await checkJourney({ label: j.label, name: key, pages });
    if (fix && journey.name === key && !ui.journey.hidden) await fixJourney();
  } catch (err) {
    fail(`Couldn't load the journey: ${(err && err.message) || err}.`);
  } finally {
    if (btn) btn.removeAttribute('aria-busy');
  }
}

/* ---------- AI naming ---------- */

const serialize = doc => `${doc.doctype ? '<!doctype html>\n' : ''}${doc.documentElement.outerHTML}`;

// On for the built-in samples. For your own pages it stays off until you turn it on,
// because it sends images from the page.
function aiDefault(name) {
  if (SAMPLES[name]) return true;
  try {
    return localStorage.getItem('pahunch-ai') === 'on';
  } catch {
    return false;
  }
}

/* ---------- A page invented by Adaption ---------- */

// The "page invented by Adaption" sample: one of the barrier pages Adaption invented for
// Pahunch's own evaluation (eval/barriers.js, built into samples/adaption-pages.json), picked
// at random, never the same one twice in a row. After the check it says which barrier
// Adaption planted and whether Pahunch found it.
let adaptionData = null;
let lastAdaptionRow = 0;

function adaptionVerdict(row, issues) {
  const ignore = new Set(adaptionData.ignore || []);
  if (row.barrier === 'none') {
    const alarms = issues.filter(i => !ignore.has(i.id) && (i.blocks || i.impact === 'critical' || i.impact === 'serious'));
    return alarms.length
      ? { ok: false, text: `Adaption planted no barrier here, but Pahunch reported ${plural(alarms.length, 'serious issue')}.` }
      : { ok: true, text: 'Adaption planted no barrier here, and Pahunch found nothing serious.' };
  }
  const hit = issues.find(i => row.expect.includes(i.id));
  return hit
    ? { ok: true, text: `Adaption planted: ${row.label}. Pahunch found it: "${hit.title}".` }
    : { ok: false, text: `Adaption planted: ${row.label}. Pahunch missed it.` };
}

async function runAdaptionSample(btn, { fix = false, tab = '', row: wanted = 0 } = {}) {
  if (btn) btn.setAttribute('aria-busy', 'true');
  try {
    const url = new URL('samples/adaption-pages.json', APP_URL).href;
    if (!adaptionData) {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`the server answered ${res.status}`);
      adaptionData = await res.json();
    }
    const pages = adaptionData.pages.filter(p => p.n !== lastAdaptionRow);
    const row = adaptionData.pages.find(p => p.n === wanted) || pages[Math.floor(Math.random() * pages.length)];
    lastAdaptionRow = row.n;
    await check({ html: row.html, label: `Invented by Adaption: ${row.page}`, name: 'adaption', base: url });
    if (state.name !== 'adaption' || state.html !== row.html || !state.before) return;
    const verdict = adaptionVerdict(row, state.before.result.issues);
    const note = document.createElement('span');
    note.className = `adaption-note ${verdict.ok ? 'adaption-ok' : 'adaption-miss'}`;
    note.textContent = verdict.text;
    ui.source.textContent = `Invented by Adaption: ${row.page}. `;
    ui.source.append(note);
    say(`${verdict.text} This page is row ${row.n} of the test pages Adaption invented for Pahunch.`);
    if (fix && state.name === 'adaption') await autoFix();
    if (tab && state.name === 'adaption') selectTab(tab);
  } catch (err) {
    fail(`Couldn't load a page invented by Adaption: ${(err && err.message) || err}.`);
  } finally {
    if (btn) btn.removeAttribute('aria-busy');
  }
}

// Ask the AI service to name the images, icons and form fields auto-fix could only guess at, check each
// answer with Pahunch's rules, and put the names that pass into the fixed page.
async function runAi(run) {
  const entries = aiCandidates(state.applied).slice(0, AI_MAX);
  if (!entries.length) return;
  say(`Asking AI to name ${aiWhat(entries)}…`);
  const doc = state.fixDoc;
  const pageLang = pageLangOf(doc);
  const tasks = await Promise.all(entries.map(async (entry, i) => {
    const { source, ...task } = buildTask(entry, doc);
    return { ...task, id: String(i), image: await imageFor(source, state.base) };
  }));
  if (run !== state.run) return;
  const results = await describeAll(tasks);
  if (run !== state.run) return;
  const byId = new Map(results.map(r => [r.id, r]));
  const providers = new Set();
  let named = 0;
  entries.forEach((entry, i) => {
    const answer = byId.get(String(i));
    const checked = checkName(answer, tasks[i]);
    if (!checked.ok) {
      entry.aiRejected = checked.reason;
      return;
    }
    const { after, langNote } = applyName(entry.el, tasks[i], checked, pageLang);
    const by = PROVIDER_LABEL[answer.provider] || 'AI';
    providers.add(by);
    Object.assign(entry, {
      after,
      needsInput: false,
      note: '',
      ai: { by, text: checked.text, image: Boolean(tasks[i].image), fixes: [...checked.fixes, ...(langNote ? [langNote] : [])] },
    });
    named++;
  });
  state.fixedHtml = serialize(doc);
  state.fixes = fixStatus(state.before.result.issues, state.applied);
  state.ai = { asked: entries.length, named, providers: [...providers] };
}

/* ---------- Score card ---------- */

function summaryLine(r) {
  const others = r.issues.length - r.blockers;
  if (r.blockers) {
    return `${plural(r.blockers, 'barrier')} ${r.blockers === 1 ? 'stops' : 'stop'} people from finishing this page${others ? `, and ${plural(others, 'more issue')} ${others === 1 ? 'makes' : 'make'} it harder` : ''}.`;
  }
  if (r.issues.length) return `Nothing stops people outright, but ${plural(r.issues.length, 'issue')} ${r.issues.length === 1 ? 'makes' : 'make'} the page harder to use.`;
  return 'The automated checks found no problems. Test with disabled users too: tools can\'t find everything.';
}

function ring(score, grade, label) {
  const cls = GRADE_CLASS[grade] || 'grade-hard';
  return `<div class="ring ${cls}" style="--p:${score}" role="img" aria-label="${esc(label)}: ${score} out of 100">
      <div class="ring-inner"><div><span class="ring-num">${score}</span><span class="ring-of">out of 100</span></div></div>
    </div>`;
}

function renderScorecard() {
  const r = state.before.result;
  const a = state.after && state.after.result;
  const cls = GRADE_CLASS[r.grade] || 'grade-hard';
  const fixable = Object.values(state.fixes).filter(s => s !== 'manual').length;
  const needInput = state.applied.filter(x => x.needsInput).length;
  const counts = IMPACTS.filter(k => r.counts[k]).map(k => `<li class="badge ${k}">${r.counts[k]} ${IMPACT_LABEL[k].toLowerCase()}</li>`).join('');
  const who = r.who.length
    ? `<ul class="who-list">${r.who.map(w => `<li class="${w.blockers ? 'stopped' : ''}">${esc(w.label)}${w.blockers ? ' <span class="visually-hidden">(</span>· blocked<span class="visually-hidden">)</span>' : ''}</li>`).join('')}</ul>`
    : '<p>No one, as far as automated checks can tell.</p>';
  const axeNote = r.checks.axe ? '' : '<p class="note">The WCAG checks couldn\'t run here, so only the India rules ran.</p>';
  // A page built by JavaScript arrives as an empty shell: a score of 100 would mean nothing.
  const emptyNote = r.empty ? '<p class="note">The page has no text or controls. It probably builds itself with JavaScript, which Pahunch never runs, so a score would mean nothing. Open the page in your browser and check it with the bookmarklet instead.</p>' : '';
  const ai = state.ai;
  const aiSum = !a || !ai ? ''
    : ai.error ? `<p class="note">AI naming didn't work this time (${esc(ai.error)}), so these names are Pahunch's own guesses.</p>`
      : `<p class="ai-sum"><span class="badge fix-ai">AI</span> ${esc(ai.providers.join(' and ') || 'AI')} wrote ${ai.named} of ${plural(ai.asked, 'name')}, and Pahunch's rules checked each one${ai.named < ai.asked ? `. The other ${ai.asked - ai.named} kept Pahunch's own guess` : ''}. Check that each name matches what it names.</p>`;
  const aiChoice = a || !state.aiCount ? ''
    : `<label class="ai-choice"><input type="checkbox" id="ai-on"${state.aiOn ? ' checked' : ''}>
        <span>Let AI name the ${esc(state.aiWhat)} that auto-fix can only guess at
        <span class="hint">It reads each picture, the text around it and a form field's own code. This sends those images and that text to Pahunch's AI service.</span></span>
      </label>`;
  ui.scorecard.innerHTML = `
    <div class="score-main">
      ${r.empty ? '' : ring(r.score, r.grade, 'Score')}
      <div class="score-text">
        <p class="grade ${r.empty ? '' : cls}">${r.empty ? 'Nothing to check' : esc(r.grade)}</p>
        ${r.empty ? emptyNote : `<p class="score-sum">${esc(summaryLine(r))}</p>`}
        ${counts ? `<ul class="counts" aria-label="Issues by impact">${counts}</ul>` : ''}
        ${axeNote}
      </div>
    </div>
    ${r.empty ? '' : `<div class="who"><h3>Who gets stopped</h3>${who}</div>`}
    ${a ? `<div class="after-score">
      <div class="pair">
        <div>${ring(r.score, r.grade, 'Before')}<span class="cap" aria-hidden="true">Before</span></div>
        <span class="arrow" aria-hidden="true">→</span>
        <div>${ring(a.score, a.grade, 'After auto-fix')}<span class="cap" aria-hidden="true">After</span></div>
      </div>
      <p><strong>Auto-fix: ${esc(a.grade)}${a.blockers ? `, ${plural(a.blockers, 'blocker')} left` : ', no blockers left'}.</strong> ${plural(state.applied.length, 'change')} made${needInput ? `; ${needInput === 1 ? '1 needs you to check or finish it' : `${needInput} need you to check or finish them`}, marked "check the wording" below` : ''}. Download the fixed page to see every change.</p>
      ${aiSum}
    </div>` : ''}
    ${aiChoice}
    <div class="actions">
      ${a ? '<button type="button" class="btn primary" id="download-fixed">Download the fixed page</button>'
    : r.empty ? ''
      : `<button type="button" class="btn primary" id="fix-btn"${fixable ? '' : ' disabled'}>Fix automatically${fixable ? ` (${plural(fixable, 'issue')})` : ''}</button>`}
      <button type="button" class="btn" id="download-report">Download report</button>
      <button type="button" class="btn" id="copy-report">Copy report as Markdown</button>
    </div>`;
}

/* ---------- Get it fixed: a complaint letter ---------- */

// For someone the page stops: a letter to the company listing what Pahunch found, the Supreme
// Court judgment, and where they go next if nobody replies. It lives outside the scorecard,
// so auto-fix doesn't wipe the person's edits.
const letterOpts = { lang: 'en', reg: 'rbi' };

function letterPage() {
  return /^https?:\/\//.test(state.base) && !state.base.startsWith(APP_URL) ? state.base : state.label;
}

function renderLetter() {
  const r = state.before && state.before.result;
  if (!r || r.empty || !r.issues.length) {
    ui.letter.hidden = true;
    ui.letter.innerHTML = '';
    return;
  }
  const opt = (v, text) => `<option value="${v}"${letterOpts.reg === v ? ' selected' : ''}>${text}</option>`;
  ui.letter.hidden = false;
  ui.letter.innerHTML = `
    <details id="letter-box">
      <summary><span class="letter-q">${r.blockers ? 'Blocked by this page?' : 'Hard to use this page?'}</span> Write a complaint to get it fixed</summary>
      <div class="letter-body">
        <p>Pahunch writes a letter to whoever runs the page: what it found, who it stops, the Supreme Court judgment and where you'll go next if nobody replies. Fill in the parts in [square brackets] and check the list before you send it.</p>
        <div class="letter-opts">
          <fieldset>
            <legend>Language</legend>
            <label><input type="radio" name="letter-lang" value="en"${letterOpts.lang === 'en' ? ' checked' : ''}> English</label>
            <label lang="hi"><input type="radio" name="letter-lang" value="hi"${letterOpts.lang === 'hi' ? ' checked' : ''}> हिन्दी</label>
          </fieldset>
          <label class="letter-reg">Who runs this page?
            <select id="letter-reg">
              ${opt('rbi', 'A bank, NBFC or payment app (RBI)')}
              ${opt('sebi', 'A broker, mutual fund or other SEBI-regulated firm')}
              ${opt('gov', 'A government department')}
            </select>
          </label>
        </div>
        <label for="letter-text" class="letter-label">Your letter</label>
        <textarea id="letter-text" rows="22" spellcheck="true"></textarea>
        <div class="actions">
          <button type="button" class="btn primary" id="letter-copy">Copy the letter</button>
          <button type="button" class="btn" id="letter-download">Download as a text file</button>
        </div>
        <p class="note">Send it to the grievance officer named on the company's website, or through its complaints page, and keep a copy: you'll need it if you go to the regulator. Changing the language or who runs the page writes the letter again.</p>
      </div>
    </details>`;
  fillLetter();
}

function fillLetter() {
  const ta = $('#letter-text');
  if (!ta || !state.before) return;
  ta.value = complaintLetter({ issues: state.before.result.issues, page: letterPage(), lang: letterOpts.lang, reg: letterOpts.reg }).text;
  ta.lang = letterOpts.lang;
}

/* ---------- Issues ---------- */

const FILTERS = [
  ['all', 'All', () => true],
  ['blockers', 'Blockers', i => i.blocks],
  ['india', 'India rules', i => i.source === 'pahunch'],
  ['fixable', 'Auto-fixable', i => state.fixes[i.id] !== 'manual'],
];

function renderIssues() {
  const r = state.before.result;
  if (!r.issues.length) {
    ui.issues.innerHTML = r.empty ? '<p>Nothing to check: the page has no text or controls.</p>' : '<p>The automated checks found no issues on this page.</p>';
    return;
  }
  const [, , test] = FILTERS.find(f => f[0] === state.filter) || FILTERS[0];
  const shown = r.issues.filter(test);
  ui.issues.innerHTML = `
    <div class="filters" role="group" aria-label="Show issues">
      ${FILTERS.map(([key, label, t]) => `<button type="button" data-filter="${key}" aria-pressed="${state.filter === key}">${label} (${r.issues.filter(t).length})</button>`).join('')}
    </div>
    ${shown.length ? `<ol class="issue-list">${shown.map(i => issueCard(i, r.issues.indexOf(i))).join('')}</ol>` : '<p>No issues of this kind.</p>'}`;
}

function fixBadge(issue) {
  const st = state.fixes[issue.id] || 'manual';
  if (!state.after) return `<span class="badge fix-${st}">${FIX_LABEL[st]}</span>`;
  if (st === 'manual') return `<span class="badge">${FIXED_LABEL.manual}</span>`;
  const still = state.after.result.issues.some(i => i.id === issue.id);
  if (still) return '<span class="badge fix-input">Partly fixed</span>';
  return `<span class="badge fix-${st}">${FIXED_LABEL[st]}</span>`;
}

function issueCard(issue, idx) {
  const id = `issue-${idx}`;
  const open = state.open.has(id);
  const nodes = issue.nodes.slice(0, 6);
  const places = nodes.map(n => `<li>
      <pre><code>${esc(n.snippet)}</code></pre>
      ${n.note ? `<p class="note">${esc(n.note)}</p>` : ''}
      ${n.path && !/^html$|^html > head/.test(n.path) ? `<p class="place-actions"><button type="button" class="btn small show-on-page" data-path="${esc(n.path)}">Show on page</button></p>` : ''}
    </li>`).join('');
  const mine = state.applied.filter(a => a.issue === issue.id);
  const diffs = mine.slice(0, 3).map(a => `<div class="diff">
      ${a.before ? `<p class="diff-label">Before</p><pre class="del"><code>${esc(a.before)}</code></pre>` : ''}
      ${a.after ? `<p class="diff-label">After</p><pre class="ins"><code>${esc(a.after)}</code></pre>` : '<p class="diff-label">Removed</p>'}
      ${a.ai ? `<p class="ai-made"><span class="badge fix-ai">AI</span> ${esc(a.ai.by)} wrote this name from ${a.ai.image ? 'the picture and ' : ''}the text near it, and Pahunch's rules checked it${a.ai.fixes.length ? ` (${esc(a.ai.fixes.join('; '))})` : ''}. Check that it's right.</p>` : ''}
      ${a.aiRejected ? `<p class="note">Pahunch's rules turned down the AI's name: ${esc(a.aiRejected)}. This is Pahunch's own guess.</p>` : ''}
      ${a.note ? `<p class="note">${esc(a.note)}</p>` : ''}
    </div>`).join('');
  const refs = [
    ...issue.wcag.map(w => `<li><a href="${esc(w.url)}">WCAG ${esc(w.sc)} ${esc(w.title)}</a>${w.level ? ` (Level ${esc(w.level)})` : ''}</li>`),
    ...issue.law.map(l => `<li>${l.url ? `<a href="${esc(l.url)}">${esc(l.label)}</a>` : esc(l.label)}: ${esc(l.text)}</li>`),
    ...(issue.helpUrl ? [`<li><a href="${esc(issue.helpUrl)}">axe-core rule ${esc(issue.id)}</a></li>`] : []),
  ].join('');
  return `<li class="issue impact-${issue.impact}${issue.blocks ? ' is-blocker' : ''}">
    <h3 class="issue-title"><button type="button" class="issue-toggle" aria-expanded="${open}" aria-controls="${id}-body" data-id="${id}">${esc(issue.title)}</button></h3>
    <p class="badges">
      <span class="badge impact">${IMPACT_LABEL[issue.impact] || issue.impact}</span>
      ${issue.blocks ? '<span class="badge blocker">Blocks the journey</span>' : ''}
      <span class="badge">${plural(issue.nodes.length, 'place')}</span>
      <span class="badge">${issue.source === 'pahunch' ? 'India rule' : 'WCAG check'}</span>
      ${fixBadge(issue)}
    </p>
    <p class="issue-why">${esc(issue.why)}</p>
    <div class="issue-body" id="${id}-body"${open ? '' : ' hidden'}>
      <h4>Who it stops</h4>
      <p>${issue.who.map(w => esc(WHO[w] || w)).join('; ')}.</p>
      <h4>Where</h4>
      <ul class="places">${places}</ul>
      ${issue.nodes.length > nodes.length ? `<p class="more">…and ${issue.nodes.length - nodes.length} more.</p>` : ''}
      <h4>How to fix it</h4>
      <p>${esc(issue.fix)}</p>
      ${diffs ? `<h4>Pahunch's fix</h4>${diffs}${mine.length > 3 ? `<p class="more">…and ${mine.length - 3} more changes like these.</p>` : ''}` : ''}
      ${refs ? `<h4>Standards and law</h4><ul class="refs">${refs}</ul>` : ''}
    </div>
  </li>`;
}

function showOnPage(path, version = 'before') {
  setVersion(version);
  if (!wide()) selectTab('page');
  const frame = ui.frames[version];
  const doc = frame.contentDocument;
  const el = doc && resolvePath(doc, path);
  if (!el) {
    say('Pahunch couldn\'t find that element in the preview.');
    return;
  }
  highlight(frame, el);
  if (wide()) ui.pagePanel.scrollIntoView({ block: 'nearest' });
  say('Highlighted in the page preview.');
}

function highlight(frame, el, scroll = true) {
  const doc = frame.contentDocument;
  if (!doc) return;
  for (const n of doc.querySelectorAll('[data-ph-hl]')) n.removeAttribute('data-ph-hl');
  if (!el) return;
  el.setAttribute('data-ph-hl', '');
  if (!scroll) return;
  const win = frame.contentWindow;
  const box = el.getBoundingClientRect();
  win.scrollTo({ top: Math.max(0, box.top + win.scrollY - win.innerHeight / 3), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

/* ---------- Listen: what a screen reader says ---------- */

const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
let voices = [];
function loadVoices() {
  voices = synth ? synth.getVoices() : [];
  const note = $('.voice-note', ui.listen);
  if (note && state[state.listenVersion]) note.textContent = voiceNote(state[state.listenVersion].items);
}
if (synth) {
  loadVoices();
  if (synth.addEventListener) synth.addEventListener('voiceschanged', loadVoices);
}

function voiceFor(lang) {
  const norm = v => v.lang.toLowerCase().replace('_', '-');
  const pool = voices.filter(v => norm(v).split('-')[0] === lang);
  return pool.find(v => norm(v) === `${lang}-in`) || pool[0] || null;
}

function voiceNote(items) {
  if (!synth) return 'This browser can\'t speak, but the transcript shows what a screen reader would say.';
  const langs = [...new Set(items.filter(i => i.say).map(i => i.lang || 'en'))];
  if (!voices.length) return `Voices needed: ${langs.map(l => LANG_NAMES[l] || l).join(', ')}.`;
  const missing = langs.filter(l => !voiceFor(l));
  const have = langs.filter(l => voiceFor(l));
  return `${have.length ? `Voices: ${have.map(l => LANG_NAMES[l] || l).join(', ')}.` : ''}${missing.length ? ` This device has no ${missing.map(l => LANG_NAMES[l] || l).join(' or ')} voice, so those lines may be skipped.` : ''}`.trim();
}

function renderListen() {
  const v = state.listenVersion;
  const data = state[v];
  if (!data) return;
  const items = data.items;
  const problems = items.filter(i => i.problem).length;
  ui.listen.innerHTML = `
    <p class="panel-intro">What a screen reader says as it reads this page from top to bottom, and which language's voice it uses. It's a simplified model of NVDA and TalkBack. Lines in red are problems.</p>
    <div class="listen-bar">
      <div class="seg" role="group" aria-label="Which version to hear">
        <button type="button" data-listen="before" aria-pressed="${v === 'before'}">Original</button>
        <button type="button" data-listen="after" aria-pressed="${v === 'after'}"${state.after ? '' : ' disabled'}>After auto-fix</button>
      </div>
      <button type="button" class="btn primary small" id="play-all"${synth ? '' : ' disabled'}>${state.speech ? 'Stop' : 'Play from the top'}</button>
    </div>
    <p class="voice-note">${esc(voiceNote(items))}</p>
    <p><strong>${plural(problems, 'problem')}</strong> in ${plural(items.length, 'line')}.</p>
    <ol class="transcript">${items.map(transcriptItem).join('')}</ol>`;
}

function transcriptItem(it, i) {
  const ds = it.say ? dominantScript(it.say, 2) : null;
  const textLang = ds ? ds.script.lang : 'en';
  const voice = LANG_NAMES[it.lang] || it.lang;
  let meta = '';
  if (it.problem) meta = `<p class="t-meta">${esc(PROBLEM_LABEL[it.problem] || 'Problem')}: ${esc(it.hint)}</p>`;
  else if (it.hint) meta = `<p class="t-meta ok">${esc(it.hint)}</p>`;
  else if (it.lang && it.lang !== 'en') meta = `<p class="t-meta ok">Read with a ${esc(voice)} voice</p>`;
  return `<li class="${it.problem ? 'has-problem' : ''}" data-i="${i}">
    <button type="button" class="t-play" data-i="${i}" aria-label="Play line ${i + 1}">▶</button>
    <p class="t-say">${it.kind === 'silent' || !it.say ? '<span class="silent">(silence)</span>' : `<span lang="${esc(textLang)}">${esc(it.say)}</span>`}</p>
    ${meta}
  </li>`;
}

function markSpeaking(i) {
  for (const li of $$('.transcript li.speaking', ui.listen)) li.classList.remove('speaking');
  const v = state.listenVersion;
  if (i < 0) {
    if (state[v]) highlight(ui.frames[v], null);
    return;
  }
  const li = $(`.transcript li[data-i="${i}"]`, ui.listen);
  if (li) {
    li.classList.add('speaking');
    li.scrollIntoView({ block: 'nearest' });
  }
  const it = state[v] && state[v].items[i];
  if (it && state.version === v) highlight(ui.frames[v], resolvePath(ui.frames[v].contentDocument, it.path));
}

function play(start, single = false) {
  if (!synth || !state[state.listenVersion]) return;
  stopSpeech();
  const items = state[state.listenVersion].items;
  const token = { i: start, timer: 0, u: null };
  state.speech = token;
  updatePlayButton();
  const step = () => {
    if (state.speech !== token) return;
    if (token.i >= items.length || (single && token.i > start)) {
      endSpeech(token);
      return;
    }
    const it = items[token.i];
    markSpeaking(token.i);
    if (!it.say) {
      token.i++;
      token.timer = setTimeout(step, 800);
      return;
    }
    const u = new SpeechSynthesisUtterance(it.say);
    const lang = it.lang || 'en';
    u.lang = `${lang}-IN`;
    const voice = voiceFor(lang);
    if (voice) u.voice = voice;
    u.onend = () => {
      if (state.speech !== token) return;
      token.i++;
      step();
    };
    u.onerror = u.onend;
    token.u = u;
    synth.speak(u);
  };
  step();
}

function stopSpeech() {
  const t = state.speech;
  state.speech = null;
  if (t) clearTimeout(t.timer);
  if (synth) synth.cancel();
  markSpeaking(-1);
  updatePlayButton();
}

function endSpeech(token) {
  if (state.speech !== token) return;
  state.speech = null;
  markSpeaking(-1);
  updatePlayButton();
}

function updatePlayButton() {
  const btn = $('#play-all');
  if (btn) btn.textContent = state.speech ? 'Stop' : 'Play from the top';
}

/* ---------- Tabs and the page preview ---------- */

const TABS = ['issues', 'listen', 'page'];

function selectTab(name, focus = false) {
  if (name === 'page' && wide()) name = 'issues';
  state.tab = name;
  for (const t of TABS) {
    const tab = $(`#tab-${t}`);
    const on = t === name;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
    if (t === 'page') ui.pagePanel.classList.toggle('mobile-hidden', !on);
    else $(`#panel-${t}`).hidden = !on;
  }
  if (name !== 'listen' && state.speech) stopSpeech();
  if (focus) $(`#tab-${name}`).focus();
}

function setVersion(v) {
  state.version = v;
  ui.frames.before.classList.toggle('offstage', v !== 'before');
  ui.frames.after.classList.toggle('offstage', v !== 'after');
  for (const b of $$('.page-toolbar [data-version]')) {
    b.setAttribute('aria-pressed', String(b.dataset.version === v));
    if (b.dataset.version === 'after') b.disabled = !state.after;
  }
}

/* ---------- See it as: low vision and colour blindness ---------- */

const SEE_AS = {
  '': '',
  lowvision: 'Blurred sight, before any zoom. Small, faint text is the first to go: this is who the contrast checks protect.',
  protanopia: 'Red and green look alike. Red-green colour blindness affects about 1 in 12 men. Anything shown only by colour, like a red error, is lost.',
  deuteranopia: 'Red and green look alike: the most common kind of colour blindness. A field marked only in red or green carries no message.',
  tritanopia: 'Blue and yellow look alike. Rare, but it shows whether links and buttons stand out by more than colour.',
  achromatopsia: 'No colour at all: only differences in lightness are left. Very rare, and the hardest test of colour-only signals.',
};

function setSeeAs(v) {
  const frames = $('.frames');
  const note = $('#see-note');
  if (!(v in SEE_AS)) v = '';
  frames.dataset.see = v;
  note.hidden = !v;
  note.textContent = SEE_AS[v];
  const sel = $('#see-as');
  if (sel.value !== v) sel.value = v;
  say(v ? `Showing the page as ${sel.selectedOptions[0].textContent.toLowerCase()} would see it. A simulation, so a rough guide only.` : 'Showing the page with normal vision.');
}

/* ---------- Reports and downloads ---------- */

function download(filename, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function reportMarkdown() {
  const r = state.before.result;
  const a = state.after && state.after.result;
  const L = [
    '# Pahunch accessibility report', '',
    `- Page: ${state.label}`,
    `- Checked: ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`,
    r.empty ? '- Score: none. The page had no text or controls to check; it probably builds itself with JavaScript.' : `- Score: ${r.score}/100 (${r.grade})`,
    `- Issues: ${r.issues.length}, of which ${plural(r.blockers, 'blocker')} (${IMPACTS.map(k => `${r.counts[k]} ${k}`).join(', ')})`,
  ];
  if (a) L.push(`- After auto-fix: ${a.score}/100 (${a.grade}), ${plural(state.applied.length, 'change')}, ${state.applied.filter(x => x.needsInput).length} to check or finish`);
  const aiNamed = state.applied.filter(x => x.ai);
  if (a && aiNamed.length) {
    L.push(`- Names written by AI (${state.ai.providers.join(', ')}) and checked by Pahunch's rules: ${aiNamed.length}`);
    aiNamed.forEach(x => L.push(`  - ${x.issue}: "${x.ai.text}"`));
  }
  L.push('', '## Who gets stopped', '');
  r.who.forEach(w => L.push(`- ${w.label}: ${plural(w.issues, 'issue')}${w.blockers ? `, ${plural(w.blockers, 'blocker')}` : ''}`));
  L.push('', '## Issues', '');
  r.issues.forEach((i, n) => {
    L.push(`### ${n + 1}. ${i.title}`, '',
      `- Impact: ${i.impact}${i.blocks ? ', blocks the journey' : ''}`,
      `- Who it stops: ${i.who.map(w => WHO[w] || w).join('; ')}`,
      `- Why it matters: ${i.why}`,
      `- How to fix it: ${i.fix}`,
      `- Auto-fix: ${FIX_LABEL[state.fixes[i.id] || 'manual']}`);
    if (i.wcag.length) L.push(`- WCAG: ${i.wcag.map(w => `${w.sc} ${w.title}${w.level ? ` (Level ${w.level})` : ''}`).join('; ')}`);
    if (i.law.length) L.push(`- Law and policy: ${i.law.map(l => l.label).join('; ')}`);
    L.push('', `Found in ${plural(i.nodes.length, 'place')}:`, '');
    i.nodes.slice(0, 5).forEach(nd => L.push('```html', nd.snippet, '```', ''));
    if (i.nodes.length > 5) L.push(`…and ${i.nodes.length - 5} more.`, '');
  });
  L.push('---', '', `Made with Pahunch (${APP_URL}). Automated checks find many barriers but not all of them; this is not a certified accessibility audit. Test with disabled users too.`);
  return L.join('\n');
}

/* ---------- The rules list ---------- */

function renderRules() {
  const list = $('#rules-list');
  if (!list) return;
  list.innerHTML = RULES.map(rule => {
    const refs = [...rule.wcag.map(sc => `WCAG ${sc}`), ...lawRefs(rule.law, rule.wcag).map(l => l.label)];
    return `<li>
      <h3>${esc(rule.title)}</h3>
      <p><span class="badge ${rule.impact}">${IMPACT_LABEL[rule.impact]}</span>${rule.blocks ? ' <span class="badge blocker">Blocks the journey</span>' : ''}</p>
      <p>${esc(rule.why)}</p>
      ${refs.length ? `<p>${refs.map(esc).join(' · ')}</p>` : ''}
    </li>`;
  }).join('');
}

/* ---------- The bookmarklet ---------- */

function bookmarkletHref() {
  const code = `(()=>{const a=${JSON.stringify(APP_URL)},o=${JSON.stringify(location.origin)};const w=window.open(a+'#from-bookmarklet','_blank');if(!w){alert('Pahunch: allow pop-ups for this site, then try again.');return}const h=(document.doctype?'<!doctype html>\\n':'')+document.documentElement.outerHTML,u=location.href;const f=e=>{if(e.source===w&&e.origin===o&&e.data==='pahunch-ready'){removeEventListener('message',f);w.postMessage({type:'pahunch-page',html:h,url:u},o)}};addEventListener('message',f)})()`;
  return `javascript:${encodeURIComponent(code)}`;
}

function nameFromUrl(url) {
  try {
    const u = new URL(url);
    const last = u.pathname.split('/').filter(Boolean).pop() || 'home';
    return `${u.hostname}-${last}`.replace(/\.[a-z0-9]+$/i, '').replace(/[^\w-]+/g, '-').slice(0, 60);
  } catch {
    return 'page';
  }
}

function listenForBookmarklet() {
  if (location.hash !== '#from-bookmarklet' || !window.opener) return;
  say('Getting the page from the bookmarklet…');
  const onMessage = e => {
    const d = e.data;
    if (e.source !== window.opener || !d || d.type !== 'pahunch-page' || typeof d.html !== 'string') return;
    removeEventListener('message', onMessage);
    history.replaceState(null, '', location.pathname + location.search);
    const url = typeof d.url === 'string' && /^https?:/i.test(d.url) ? d.url : '';
    check({ html: d.html, label: url || 'Page from the bookmarklet', name: nameFromUrl(url), base: url });
  };
  addEventListener('message', onMessage);
  window.opener.postMessage('pahunch-ready', '*');
}

/* ---------- Checking a web address ---------- */

function isHttpUrl(text) {
  try {
    const u = new URL(text);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

// Fetch a public page through Pahunch's own service and check it the way the bookmarklet does:
// the address is the label, and the final address after redirects is the base, so the page's
// own styles and images load in the preview.
async function checkAddress(input) {
  const address = withScheme(input);
  if (!isHttpUrl(address)) {
    fail(pageError('bad_url'));
    ui.url.focus();
    return;
  }
  const btn = ui.urlBtn;
  if (btn.disabled) return;
  btn.disabled = true;
  btn.setAttribute('aria-busy', 'true');
  say('Fetching the page…');
  try {
    const page = await fetchPage(address);
    const url = /^https?:/i.test(page.url) ? page.url : address;
    await check({ html: page.html, label: url, name: nameFromUrl(url), base: url });
  } catch (err) {
    fail(pageError(err && err.code, err && err.reason));
  } finally {
    btn.disabled = false;
    btn.removeAttribute('aria-busy');
  }
}

// A link such as #url=https%3A%2F%2Fexample.gov.in%2Fapply checks that address straight away,
// whether the page has just opened or the link was clicked or pasted in while it is open.
// Returns whether it started a check, so one hash change never starts two.
function openAddressLink() {
  const address = addressFromHash(location.hash);
  if (!address) return false;
  ui.url.value = address;
  history.replaceState(null, '', location.pathname + location.search);
  checkAddress(address);
  return true;
}

/* ---------- Wiring ---------- */

async function runSample(name, btn, { fix = false, tab = '' } = {}) {
  if (!SAMPLES[name]) return;
  if (name === 'adaption') return runAdaptionSample(btn, { fix, tab });
  if (btn) btn.setAttribute('aria-busy', 'true');
  try {
    const url = new URL(`samples/${name}.html`, APP_URL).href;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`the server answered ${res.status}`);
    await check({ html: await res.text(), label: SAMPLES[name], name, base: url });
    if (fix && state.name === name) await autoFix();
    if (tab && state.name === name) selectTab(tab);
  } catch (err) {
    fail(`Couldn't load the sample: ${(err && err.message) || err}.`);
  } finally {
    if (btn) btn.removeAttribute('aria-busy');
  }
}

function wire() {
  for (const btn of $$('.sample[data-sample]')) btn.addEventListener('click', () => runSample(btn.dataset.sample, btn));
  for (const btn of $$('.sample[data-journey]')) btn.addEventListener('click', () => runJourney(btn.dataset.journey, btn));

  ui.journeyBody.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.id === 'journey-fix') fixJourney();
    else if (t.id === 'journey-report') download(`${journey.name}-journey-report.md`, journeyMarkdown(), 'text/markdown');
    else if (t.dataset.step) openJourneyStep(Number(t.dataset.step));
  });

  ui.urlForm.addEventListener('submit', e => {
    e.preventDefault();
    checkAddress(ui.url.value);
  });

  $('#own-form').addEventListener('submit', e => {
    e.preventDefault();
    const html = ui.html.value.trim();
    if (!html) {
      fail('Paste a page\'s HTML into the box first.');
      ui.html.focus();
      return;
    }
    check({ html, label: 'Pasted HTML', name: 'pasted-page' });
  });

  ui.file.addEventListener('change', async () => {
    const files = [...ui.file.files];
    if (!files.length) return;
    ui.file.value = '';
    if (files.some(f => f.size > 5e6)) {
      fail('A file is over 5 MB. Pahunch checks HTML pages of up to 5 MB each.');
      return;
    }
    if (files.length > JOURNEY_MAX) {
      fail(`Choose up to ${JOURNEY_MAX} pages for a journey.`);
      return;
    }
    // Several files are checked as one journey, in the order of their names: name them
    // 1-mobile.html, 2-details.html and so on.
    if (files.length > 1) {
      files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      const pages = await Promise.all(files.map(async f => ({ name: f.name, html: await f.text(), base: '' })));
      checkJourney({ label: `Your journey: ${plural(files.length, 'page')}, in name order`, name: 'journey', pages });
      return;
    }
    const f = files[0];
    check({ html: await f.text(), label: f.name, name: f.name.replace(/\.[^.]+$/, '') });
  });

  const bm = $('#bookmarklet');
  if (bm) {
    bm.href = bookmarkletHref();
    bm.addEventListener('click', e => {
      e.preventDefault();
      say('Drag the "Check with Pahunch" button to your bookmarks bar instead of clicking it here.');
    });
  }

  ui.scorecard.addEventListener('change', e => {
    if (e.target.id !== 'ai-on') return;
    state.aiOn = e.target.checked;
    if (SAMPLES[state.name]) return;
    try {
      localStorage.setItem('pahunch-ai', state.aiOn ? 'on' : 'off');
    } catch {
      // Private browsing: the choice just isn't remembered.
    }
  });

  ui.letter.addEventListener('change', e => {
    if (e.target.name === 'letter-lang') letterOpts.lang = e.target.value;
    else if (e.target.id === 'letter-reg') letterOpts.reg = e.target.value;
    else return;
    fillLetter();
    say(`Letter written again${e.target.name === 'letter-lang' ? (letterOpts.lang === 'hi' ? ' in Hindi' : ' in English') : ''}.`);
  });
  ui.letter.addEventListener('click', e => {
    const t = e.target.closest('button');
    const ta = $('#letter-text');
    if (!t || !ta) return;
    if (t.id === 'letter-copy') {
      navigator.clipboard.writeText(ta.value).then(
        () => say('Letter copied. Paste it into an email or the company\'s complaints form.'),
        () => say('Couldn\'t copy here. Use Download as a text file instead.'),
      );
    } else if (t.id === 'letter-download') download(`${state.name}-complaint-${letterOpts.lang}.txt`, ta.value, 'text/plain;charset=utf-8');
  });

  ui.scorecard.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t || !state.before) return;
    if (t.id === 'fix-btn') autoFix();
    else if (t.id === 'download-fixed') download(`${state.name}-fixed.html`, state.fixedHtml, 'text/html');
    else if (t.id === 'download-report') download(`${state.name}-pahunch-report.md`, reportMarkdown(), 'text/markdown');
    else if (t.id === 'copy-report') {
      navigator.clipboard.writeText(reportMarkdown()).then(
        () => say('Report copied as Markdown.'),
        () => say('Couldn\'t copy here. Use Download report instead.'),
      );
    }
  });

  ui.issues.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.filter) {
      state.filter = t.dataset.filter;
      renderIssues();
      $(`[data-filter="${t.dataset.filter}"]`, ui.issues).focus();
    } else if (t.classList.contains('issue-toggle')) {
      const open = t.getAttribute('aria-expanded') !== 'true';
      t.setAttribute('aria-expanded', String(open));
      $(`#${t.getAttribute('aria-controls')}`).hidden = !open;
      if (open) state.open.add(t.dataset.id);
      else state.open.delete(t.dataset.id);
    } else if (t.classList.contains('show-on-page')) {
      showOnPage(t.dataset.path, 'before');
    }
  });

  ui.listen.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.listen) {
      stopSpeech();
      state.listenVersion = t.dataset.listen;
      if (state.after) setVersion(state.listenVersion);
      renderListen();
      $(`[data-listen="${t.dataset.listen}"]`, ui.listen).focus();
    } else if (t.id === 'play-all') {
      if (state.speech) stopSpeech();
      else play(0);
    } else if (t.classList.contains('t-play')) {
      play(Number(t.dataset.i), true);
    }
  });

  for (const b of $$('.page-toolbar [data-version]')) b.addEventListener('click', () => setVersion(b.dataset.version));
  $('#see-as').addEventListener('change', e => setSeeAs(e.target.value));

  const tablist = $('.tabs');
  tablist.addEventListener('click', e => {
    const t = e.target.closest('[role="tab"]');
    if (t) selectTab(t.id.replace('tab-', ''));
  });
  tablist.addEventListener('keydown', e => {
    const tabs = $$('[role="tab"]', tablist).filter(t => t.offsetParent !== null);
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    let j = null;
    if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = tabs.length - 1;
    if (j === null) return;
    e.preventDefault();
    selectTab(tabs[j].id.replace('tab-', ''), true);
  });
  matchMedia('(min-width: 1100px)').addEventListener('change', () => selectTab(state.tab));

  addEventListener('pagehide', stopSpeech);
}

renderRules();
wire();
selectTab('issues');
listenForBookmarklet();
// Links such as #sample=bank-kyc open straight into a sample's results. Add +fix to apply
// auto-fix too, and +listen or +page to open that tab: #sample=card-otp+fix+listen.
function openDeepLink() {
  const jm = /^#journey=([\w-]+)(\+fix)?$/.exec(location.hash);
  if (jm && JOURNEYS[jm[1]]) {
    runJourney(jm[1], $(`.sample[data-journey="${jm[1]}"]`), { fix: Boolean(jm[2]) });
    return;
  }
  const m = /^#sample=([\w-]+)((?:\+(?:fix|listen|page|issues))*)$/.exec(location.hash);
  if (!m) return;
  const flags = m[2].split('+').filter(Boolean);
  const opts = { fix: flags.includes('fix'), tab: flags.find(f => f !== 'fix') || '' };
  // #sample=adaption-17 opens row 17 of the pages Adaption invented, instead of a random one.
  const row = /^adaption-(\d+)$/.exec(m[1]);
  if (row) {
    runAdaptionSample($('.sample[data-sample="adaption"]'), { ...opts, row: Number(row[1]) });
    return;
  }
  if (!SAMPLES[m[1]]) return;
  runSample(m[1], $(`.sample[data-sample="${m[1]}"]`), opts);
}
// One hash change runs at most one check: a #url= link checks that address, and only when
// there is no address does a #sample= link open a sample. Both work while the page is open.
function openHashLink() {
  if (!openAddressLink()) openDeepLink();
}
addEventListener('hashchange', openHashLink);
openHashLink();
