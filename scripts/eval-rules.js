// Check every barrier page invented with Adaption (eval/barriers.js) with Pahunch, and score
// whether it finds the planted barrier. Writes eval/rules-results.md and eval/rules-results.json.
// With --heldout it scores the held-out set instead and writes eval/rules-heldout.md and .json.
// Usage: node scripts/eval-rules.js [--heldout] [--verbose]
import { writeFileSync } from 'node:fs';
import { auditHtml } from '../lib/node.js';
import { BARRIER_DATASET, BARRIER_LABEL, DROPPED, EXPECTED, HELDOUT_DATASET, HELDOUT_DROPPED, loadBarrierRows, scoreRow, wrapFragment } from '../eval/barriers.js';

const verbose = process.argv.includes('--verbose');
const heldout = process.argv.includes('--heldout');
const SET = heldout
  ? { path: HELDOUT_DATASET, dropped: HELDOUT_DROPPED, out: 'eval/rules-heldout' }
  : { path: BARRIER_DATASET, dropped: DROPPED, out: 'eval/rules-results' };
const rows = loadBarrierRows(SET.path);
const kept = rows.filter(r => !SET.dropped.has(r.n));
const unknown = kept.filter(r => !(r.barrier in EXPECTED));
if (unknown.length) {
  console.error(`Rows with a barrier id that isn't in the list: ${unknown.map(r => `${r.n} (${r.barrier})`).join(', ')}`);
  process.exit(1);
}

const results = [];
const dropped = [];
const asLabelled = [];
for (const row of rows) {
  const r = await auditHtml(wrapFragment(row.page, row.html));
  const s = scoreRow(row, r.issues);
  asLabelled.push({ barrier: row.barrier, ok: s.ok });
  if (SET.dropped.has(row.n)) {
    dropped.push({ n: row.n, page: row.page, barrier: row.barrier, why: SET.dropped.get(row.n), found: s.found });
    if (verbose) console.log(`drop #${row.n} ${row.barrier}: ${row.page} -> ${s.found.join(', ') || 'nothing'}`);
    continue;
  }
  results.push({ n: row.n, page: row.page, barrier: row.barrier, ok: s.ok, found: s.found, alarms: s.alarms });
  if (verbose || !s.ok) console.log(`${s.ok ? 'ok  ' : 'MISS'} #${row.n} ${row.barrier}: ${row.page} -> ${s.found.join(', ') || 'nothing'}`);
}
const notClean = dropped.filter(d => d.why.startsWith('Not clean'));
const noBarrier = dropped.filter(d => !d.why.startsWith('Not clean'));
const rawPlanted = asLabelled.filter(r => r.barrier !== 'none');
const rawClean = asLabelled.filter(r => r.barrier === 'none');

const byBarrier = Object.keys(EXPECTED).map(id => {
  const rs = results.filter(r => r.barrier === id);
  return { id, label: BARRIER_LABEL[id], rows: rs.length, ok: rs.filter(r => r.ok).length };
}).filter(b => b.rows);
const planted = results.filter(r => r.barrier !== 'none');
const clean = results.filter(r => r.barrier === 'none');
const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : 'n/a');
const summary = {
  dataset: SET.path,
  rows: rows.length,
  kept: kept.length,
  dropped: rows.length - kept.length,
  barriers: { rows: planted.length, found: planted.filter(r => r.ok).length },
  clean: { rows: clean.length, passed: clean.filter(r => r.ok).length },
  notClean: { rows: notClean.length, flagged: notClean.filter(d => d.found.length).length },
  noBarrier: noBarrier.length,
  asLabelled: {
    barriers: { rows: rawPlanted.length, found: rawPlanted.filter(r => r.ok).length },
    clean: { rows: rawClean.length, passed: rawClean.filter(r => r.ok).length },
  },
};

writeFileSync(`${SET.out}.json`, JSON.stringify({ summary, byBarrier, results, dropped }, null, 2) + '\n');

const md = [
  heldout ? '# Pahunch on held-out barrier pages invented with Adaption' : '# Pahunch on barrier pages invented with Adaption',
  '',
  ...(heldout ? ['**Held out:** Adaption invented these pages on 13 December, after every Pahunch rule was final, and no rule was changed after we read them. The first set, which found the gaps that became new rules, is in [rules-results.md](rules-results.md).', ''] : []),
  `Made by \`node scripts/eval-rules.js${heldout ? ' --heldout' : ''}\` from \`${SET.path}\`: ${rows.length} short HTML fragments from fictional Indian bank, payment, insurance and government pages, invented with Adaption's Invent a dataset, each with one planted accessibility barrier or none. We read every row against WCAG and dropped ${summary.dropped} whose label was wrong (each is listed below with its reason), leaving ${kept.length}.`,
  '',
  `- **Planted barriers found: ${summary.barriers.found} of ${summary.barriers.rows} (${pct(summary.barriers.found, summary.barriers.rows)}).**`,
  `- **Pages with no barrier passed: ${summary.clean.passed} of ${summary.clean.rows} (${pct(summary.clean.passed, summary.clean.rows)}),** meaning Pahunch reported nothing that blocks a user or is critical or serious on them.`,
  `- **${summary.notClean.rows} pages Adaption labelled clean had a real barrier anyway,** most often ${heldout ? 'Indian-language text without its lang' : "a visible label that isn't tied to its field"}. Pahunch reported an issue on ${summary.notClean.flagged} of them.`,
  `- Scored on Adaption's labels as given, before our review: ${summary.asLabelled.barriers.found} of ${summary.asLabelled.barriers.rows} planted barriers found, ${summary.asLabelled.clean.passed} of ${summary.asLabelled.clean.rows} "clean" pages passed.`,
  '',
  '| Barrier | Rows | Found |',
  '|---|---|---|',
  ...byBarrier.map(b => `| ${b.label} (\`${b.id}\`) | ${b.rows} | ${b.ok} (${pct(b.ok, b.rows)}) |`),
  '',
];
const misses = results.filter(r => !r.ok);
if (misses.length) {
  md.push('## Misses', '', '| Row | Page | Planted | Pahunch reported |', '|---|---|---|---|');
  for (const m of misses) md.push(`| ${m.n} | ${m.page.replace(/\|/g, '/')} | \`${m.barrier}\` | ${(m.barrier === 'none' ? m.alarms : m.found).map(id => `\`${id}\``).join(', ') || 'nothing'} |`);
  md.push('');
}
md.push('## Rows we dropped', '', '| Row | Page | Labelled | Why we dropped it | Pahunch reported |', '|---|---|---|---|---|');
for (const d of dropped) md.push(`| ${d.n} | ${d.page.replace(/\|/g, '/')} | \`${d.barrier}\` | ${d.why} | ${d.found.map(id => `\`${id}\``).join(', ') || 'nothing'} |`);
md.push('');
writeFileSync(`${SET.out}.md`, md.join('\n'));
console.log(`\nPlanted barriers found: ${summary.barriers.found}/${summary.barriers.rows}. Clean pages passed: ${summary.clean.passed}/${summary.clean.rows}. Not-clean "clean" pages flagged: ${summary.notClean.flagged}/${summary.notClean.rows}. As labelled: ${summary.asLabelled.barriers.found}/${summary.asLabelled.barriers.rows} and ${summary.asLabelled.clean.passed}/${summary.asLabelled.clean.rows}. Wrote ${SET.out}.md`);
