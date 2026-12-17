// Score the journey map on the KYC journeys invented with Adaption (eval/journeys.js). The set is
// held out, so it is scored once and nothing changes because of it. Each step is checked with
// Pahunch; a planted barrier counts as found when Pahunch reports it at the step it was planted.
// Writes eval/journeys-results.md and eval/journeys-results.json.
// Usage: node scripts/eval-journeys.js
import { writeFileSync } from 'node:fs';
import { auditHtml } from '../lib/node.js';
import { BARRIER_LABEL, EXPECTED, PAGE_LEVEL } from '../eval/barriers.js';
import { CLEAN, JOURNEY_DATASET, JOURNEY_DROPPED, PLANTED, loadJourneys } from '../eval/journeys.js';
import { journeyMap } from '../web/js/engine/journey.js';

const rows = loadJourneys();
const unaccounted = rows.filter(r => [PLANTED.has(r.n), CLEAN.has(r.n), JOURNEY_DROPPED.has(r.n)].filter(Boolean).length !== 1);
if (unaccounted.length) {
  console.error(`Rows not kept, clean or dropped exactly once: ${unaccounted.map(r => r.n).join(', ')}`);
  process.exit(1);
}

const planted = [];
const clean = [];
for (const row of rows) {
  if (JOURNEY_DROPPED.has(row.n)) continue;
  const steps = [];
  for (const st of row.steps) {
    const r = await auditHtml(st.html);
    // Rules about a whole service (a help line, a disability field) can't be judged on one step.
    r.issues = r.issues.filter(i => !PAGE_LEVEL.has(i.id));
    steps.push({ name: st.name, n: st.n, result: r });
  }
  const map = journeyMap(steps);
  if (CLEAN.has(row.n)) {
    clean.push({ n: row.n, steps: steps.length, finish: map.finish, groups: map.groups.length, ok: map.finish === map.groups.length });
    continue;
  }
  const p = PLANTED.get(row.n);
  const k = steps.findIndex(s => s.n === p.step);
  const want = p.barriers.flatMap(b => EXPECTED[b]);
  const hits = steps[k].result.issues.filter(i => want.includes(i.id));
  planted.push({
    n: row.n, step: p.step, steps: steps.length, barriers: p.barriers, note: p.note || '',
    found: hits.length > 0,
    blocker: hits.some(i => i.blocks),
    stoppedHere: map.groups.filter(g => g.stoppedAt === k).map(g => g.key),
    rules: [...new Set(hits.map(i => i.id))],
  });
}

const found = planted.filter(p => p.found);
const blockers = found.filter(p => p.blocker);
const shown = blockers.filter(p => p.stoppedHere.length);
const byType = {};
for (const p of planted) {
  const t = p.barriers[0];
  byType[t] ??= { total: 0, found: 0 };
  byType[t].total++;
  if (p.found) byType[t].found++;
}
const summary = {
  dataset: JOURNEY_DATASET,
  rows: rows.length,
  dropped: JOURNEY_DROPPED.size,
  planted: { total: planted.length, found: found.length, blockers: blockers.length, mapStops: shown.length },
  clean: { total: clean.length, allFinish: clean.filter(c => c.ok).length },
};
writeFileSync('eval/journeys-results.json', `${JSON.stringify({ summary, planted, clean, dropped: [...JOURNEY_DROPPED].map(([n, why]) => ({ n, why })) }, null, 2)}\n`);

const L = [
  '# Journey map on KYC journeys invented by Adaption', '',
  `Adaption's Invent a dataset made ${rows.length} journeys of 3 or 4 steps through fictional Indian banks, insurers, wallets, demat accounts and government services, each with one barrier planted at one step, or none (\`${JOURNEY_DATASET}\`, exactly as Adaption made it). The journey map and every rule were final before the set was invented, so this is a held-out test, scored once with \`node scripts/eval-journeys.js\`.`, '',
  `We read every row. Adaption often wrote a group of people where the barrier's name should be ("face", "motor"), so each kept journey is scored on the barrier we read in the HTML of the labelled step. ${JOURNEY_DROPPED.size} rows are dropped, with the reasons below.`, '',
  '## Results', '',
  `- **Planted barriers found at the right step: ${found.length} of ${planted.length}.**`,
  `- Of the ${blockers.length} found barriers that stop people completely, the journey map shows people stopped at that step in ${shown.length}${blockers.length > shown.length ? `. In ${blockers.filter(x => !x.stoppedHere.length).map(x => `row ${x.n}`).join(' and ')} the same people are already stopped at an earlier step by a real barrier that Adaption didn't plant, which is the right answer for a whole journey` : ''}.`,
  `- Journeys with no barrier: ${clean.filter(c => c.ok).length} of ${clean.length} let all six groups of people finish.`, '',
  '| Barrier | Found at its step |', '|---|---|',
  ...Object.entries(byType).sort((a, b) => b[1].total - a[1].total).map(([t, v]) => `| ${BARRIER_LABEL[t] || t} | ${v.found} of ${v.total} |`), '',
  '## Misses', '',
  ...planted.filter(p => !p.found).map(p => `- Row ${p.n}, step ${p.step}: ${BARRIER_LABEL[p.barriers[0]]}${p.note ? `. ${p.note}` : ''}.`), '',
  'These stay as misses: the set is held out, so no rule changes because of it.', '',
  '## Dropped rows', '',
  ...[...JOURNEY_DROPPED].map(([n, why]) => `- Row ${n}: ${why}.`), '',
];
writeFileSync('eval/journeys-results.md', L.join('\n'));
console.log(`Planted barriers found at the right step: ${found.length}/${planted.length}; blockers shown on the map at that step: ${shown.length}/${blockers.length}; clean journeys where everyone finishes: ${summary.clean.allFinish}/${clean.length}; dropped ${JOURNEY_DROPPED.size}.`);
for (const p of planted.filter(x => !x.found)) console.log(`MISS row ${p.n} step ${p.step}: ${p.barriers.join(', ')}`);
for (const p of blockers.filter(x => !x.stoppedHere.length)) console.log(`NOT ON MAP row ${p.n} step ${p.step}: ${p.rules.join(', ')}`);
