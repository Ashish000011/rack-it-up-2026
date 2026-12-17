#!/usr/bin/env node
// Pahunch on the command line: check HTML files or URLs, for use in a terminal or in CI.
import { appendFile, writeFile } from 'node:fs/promises';
import { relative, resolve } from 'node:path';
import { auditHtml, fixHtml } from '../lib/node.js';
import { IMPACTS } from '../web/js/engine/audit.js';
import { WHO } from '../web/js/engine/refs.js';
import { journeyMap, journeyText } from '../web/js/engine/journey.js';
import { loadPage } from './load.js';
import { elementText, toSarif } from './sarif.js';
import { summaryMarkdown } from './summary.js';

const HELP = `Pahunch: accessibility checks for India's KYC, payment and government pages.

Usage: pahunch [options] <file or URL>...

Options:
  --json             Print the results as JSON.
  --fail-on=LEVEL    Exit with code 1 when an issue at LEVEL or worse is found, or any
                     blocker: critical, serious (the default), moderate, minor or none.
  --fix              Also write an auto-fixed copy of each file, as NAME.fixed.html.
  --journey          Treat the pages as the steps of one journey, in the order given, and
                     show which step stops each group of disabled people, before and after
                     auto-fix. One blocked step stops the whole journey.
  --sarif=FILE       Also write the results as a SARIF 2.1.0 log to FILE, for GitHub's code
                     scanning and Security tab.
  --summary=FILE     Also add a short Markdown summary of the run to FILE, which is how the
                     GitHub Action fills in its job summary.
  -h, --help         Show this help.

The colour-contrast and tap-target checks need a real browser, so they only run on
the website: https://ashish000011.github.io/rack-it-up-2026/`;

const args = process.argv.slice(2);
const opts = { json: false, failOn: 'serious', fix: false, journey: false, sarif: '', summary: '', targets: [] };
for (const a of args) {
  if (a === '-h' || a === '--help') {
    console.log(HELP);
    process.exit(0);
  } else if (a === '--json') opts.json = true;
  else if (a === '--fix') opts.fix = true;
  else if (a === '--journey') opts.journey = true;
  else if (a.startsWith('--fail-on=')) opts.failOn = a.slice('--fail-on='.length);
  else if (a.startsWith('--sarif=')) opts.sarif = a.slice('--sarif='.length);
  else if (a.startsWith('--summary=')) opts.summary = a.slice('--summary='.length);
  else if (a.startsWith('-')) usage(`Unknown option ${a}`);
  else opts.targets.push(a);
}
if (!opts.targets.length) usage('Give at least one HTML file or URL to check.');
if (opts.failOn !== 'none' && !IMPACTS.includes(opts.failOn)) usage(`--fail-on must be one of ${IMPACTS.join(', ')} or none.`);

function usage(msg) {
  console.error(`${msg}\n\n${HELP}`);
  process.exit(2);
}

const color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code, s) => (color ? `\x1b[${code}m${s}\x1b[0m` : s);
const IMPACT_COLOR = { critical: '31;1', serious: '33;1', moderate: '33', minor: '2' };
const worstAllowed = opts.failOn === 'none' ? -1 : IMPACTS.indexOf(opts.failOn);

// The path the SARIF log and the summary show: relative to where Pahunch was run, with forward
// slashes, so GitHub reads it the same on Windows and on Linux.
function relativeUri(target) {
  return relative(process.cwd(), resolve(target)).replace(/\\/g, '/') || target;
}

let failed = false;
let errors = 0;
let writeFailed = false;
const report = [];
const pages = [];
const steps = [];
for (const target of opts.targets) {
  let page;
  try {
    page = await loadPage(target);
  } catch (err) {
    errors++;
    console.error(`${target}: ${err.message}`);
    continue;
  }
  const r = await auditHtml(page.html, page.url ? { url: page.url } : {});
  if (opts.journey) steps.push({ name: page.url || relativeUri(target), result: r, html: page.html, url: page.url });
  const failing = r.issues.filter(i => i.blocks || (worstAllowed >= 0 && IMPACTS.indexOf(i.impact) <= worstAllowed));
  if (failing.length && opts.failOn !== 'none') failed = true;

  // What the SARIF log and the summary are built from: the page's own text, so each issue can
  // point at the line its element starts on.
  pages.push({
    uri: page.url || relativeUri(target), source: page.html,
    score: r.score, grade: r.grade, blockers: r.blockers, empty: r.empty,
    issues: r.issues.map(i => ({
      ...i,
      nodes: i.nodes.map(n => ({ snippet: n.snippet, text: elementText(n.el) })),
    })),
  });

  let fixedPath = '';
  if (opts.fix && !page.url) {
    const { html } = fixHtml(page.html, r.issues);
    fixedPath = target.replace(/(\.html?)?$/i, '.fixed.html');
    await writeFile(fixedPath, html);
  }

  if (opts.json) {
    report.push({
      target, score: r.score, grade: r.grade, blockers: r.blockers, counts: r.counts, empty: r.empty,
      issues: r.issues.map(i => ({
        id: i.id, source: i.source, title: i.title, impact: i.impact, blocks: i.blocks, why: i.why, fix: i.fix,
        who: i.who, wcag: i.wcag.map(w => w.sc), law: i.law.map(l => l.label),
        places: i.nodes.map(n => ({ path: n.path, snippet: n.snippet, note: n.note })),
      })),
      ...(fixedPath ? { fixed: fixedPath } : {}),
    });
    continue;
  }

  console.log(`\n${paint('1', target)}`);
  console.log(`  Score ${r.score}/100 · ${r.grade} · ${r.issues.length} issue${r.issues.length === 1 ? '' : 's'}${r.blockers ? `, ${r.blockers} blocker${r.blockers === 1 ? '' : 's'}` : ''}`);
  if (r.empty) console.log(`  ${paint('33', 'Nothing to check:')} the page has no text or controls. It probably builds itself with JavaScript, which Pahunch never runs. Check it in a browser with the bookmarklet.`);
  for (const i of r.issues) {
    const mark = i.blocks ? paint('31;1', '✖') : '•';
    console.log(`  ${mark} ${paint(IMPACT_COLOR[i.impact] || '0', i.impact.padEnd(8))} ${i.title} (${i.nodes.length} place${i.nodes.length === 1 ? '' : 's'}) ${paint('2', `[${i.id}]`)}`);
    const where = i.nodes[0] && i.nodes[0].snippet.replace(/\s+/g, ' ').slice(0, 110);
    if (where) console.log(`      ${paint('2', where)}`);
    console.log(`      Fix: ${i.fix}`);
  }
  if (r.who.some(w => w.blockers)) console.log(`  Stopped: ${r.who.filter(w => w.blockers).map(w => WHO[w.key] || w.label).join('; ')}`);
  if (fixedPath) console.log(`  Wrote an auto-fixed copy to ${fixedPath}`);
}

// A journey: the same pages again after auto-fix, so the map can show both.
let journey = null;
if (opts.journey && steps.length) {
  const after = [];
  for (const st of steps) {
    const { html } = fixHtml(st.html, st.result.issues);
    after.push({ name: st.name, result: await auditHtml(html, st.url ? { url: st.url } : {}) });
  }
  journey = { before: journeyMap(steps), after: journeyMap(after) };
  if (!opts.json) console.log(`\n${journeyText(journey.before, journey.after)}`);
}

if (opts.json) console.log(JSON.stringify(journey ? { pages: report, journey } : (report.length === 1 ? report[0] : report), null, 2));
else console.log(`\nChecked ${opts.targets.length - errors} page${opts.targets.length - errors === 1 ? '' : 's'}.${failed ? ` Failing: issues at "${opts.failOn}" or worse, or blockers.` : ''}`);

// The reports are written whether or not the check failed, so a failing run still leaves a
// summary and a SARIF log behind. A report that cannot be written is an error of its own.
if (opts.summary) {
  try {
    await appendFile(opts.summary, summaryMarkdown(pages));
  } catch (err) {
    writeFailed = true;
    console.error(`Could not write the summary to ${opts.summary}: ${err.message}`);
  }
}
if (opts.sarif) {
  try {
    await writeFile(opts.sarif, `${JSON.stringify(toSarif(pages), null, 2)}\n`);
  } catch (err) {
    writeFailed = true;
    console.error(`Could not write the SARIF log to ${opts.sarif}: ${err.message}`);
  }
}

process.exit(errors || writeFailed ? 2 : failed ? 1 : 0);
