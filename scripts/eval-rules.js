// Check every barrier page invented with Adaption (eval/barriers.js) with Pahunch, and score
// whether it finds the planted barrier. Writes eval/rules-results.md and eval/rules-results.json.
// Usage: node scripts/eval-rules.js [--verbose]
import { writeFileSync } from 'node:fs';
import { auditHtml } from '../lib/node.js';
import { BARRIER_DATASET, BARRIER_LABEL, DROPPED, EXPECTED, loadBarrierRows, scoreRow, wrapFragment } from '../eval/barriers.js';

const verbose = process.argv.includes('--verbose');
const rows = loadBarrierRows();
const kept = rows.filter(r => !DROPPED.has(r.n));
const unknown = kept.filter(r => !(r.barrier in EXPECTED));
if (unknown.length) {
  console.error(`Rows with a barrier id that isn't in the list: ${unknown.map(r => `${r.n} (${r.barrier})`).join(', ')}`);
  process.exit(1);
}

const results = [];
for (const row of kept) {
  const r = await auditHtml(wrapFragment(row.page, row.html));
  const s = scoreRow(row, r.issues);
  results.push({ n: row.n, page: row.page, barrier: row.barrier, ok: s.ok, found: s.found, alarms: s.alarms });
  if (verbose || !s.ok) console.log(`${s.ok ? 'ok  ' : 'MISS'} #${row.n} ${row.barrier}: ${row.page} -> ${s.found.join(', ') || 'nothing'}`);
}

const byBarrier = Object.keys(EXPECTED).map(id => {
  const rs = results.filter(r => r.barrier === id);
  return { id, label: BARRIER_LABEL[id], rows: rs.length, ok: rs.filter(r => r.ok).length };
}).filter(b => b.rows);
const planted = results.filter(r => r.barrier !== 'none');
const clean = results.filter(r => r.barrier === 'none');
const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : 'n/a');
const summary = {
  dataset: BARRIER_DATASET,
  rows: rows.length,
  kept: kept.length,
  dropped: rows.length - kept.length,
  barriers: { rows: planted.length, found: planted.filter(r => r.ok).length },
  clean: { rows: clean.length, passed: clean.filter(r => r.ok).length },
};

writeFileSync('eval/rules-results.json', JSON.stringify({ summary, byBarrier, results }, null, 2) + '\n');

const md = [
  '# Pahunch on barrier pages invented with Adaption',
  '',
  `Made by \`node scripts/eval-rules.js\` from \`${BARRIER_DATASET}\`: ${rows.length} short HTML fragments from fictional Indian bank, payment, insurance and government pages, invented with Adaption's Invent a dataset, each with one planted accessibility barrier or none. We read every row and dropped ${summary.dropped} (see \`eval/barriers.js\` for each reason), leaving ${kept.length}.`,
  '',
  `- **Planted barriers found: ${summary.barriers.found} of ${summary.barriers.rows} (${pct(summary.barriers.found, summary.barriers.rows)}).**`,
  `- **Pages with no barrier passed: ${summary.clean.passed} of ${summary.clean.rows} (${pct(summary.clean.passed, summary.clean.rows)}),** meaning Pahunch reported nothing that blocks a user or is critical or serious on them.`,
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
writeFileSync('eval/rules-results.md', md.join('\n'));
console.log(`\nPlanted barriers found: ${summary.barriers.found}/${summary.barriers.rows}. Clean pages passed: ${summary.clean.passed}/${summary.clean.rows}. Wrote eval/rules-results.md`);
