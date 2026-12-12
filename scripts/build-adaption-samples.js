// Build web/samples/adaption-pages.json, the "page invented by Adaption" sample, from the barrier
// pages Adaption invented (eval/barriers.js). Each entry is one kept row: the fictional page's
// name, the barrier Adaption planted, the Pahunch rules that report it, and the fragment inside
// the same plain page the evaluation uses. Run it again whenever the dataset or DROPPED changes.
import { writeFileSync } from 'node:fs';
import { BARRIER_LABEL, DROPPED, EXPECTED, PAGE_LEVEL, loadBarrierRows, wrapFragment } from '../eval/barriers.js';

const pages = loadBarrierRows()
  .filter(r => !DROPPED.has(r.n) && r.barrier in EXPECTED)
  .map(r => ({
    n: r.n,
    page: r.page,
    barrier: r.barrier,
    label: BARRIER_LABEL[r.barrier],
    expect: EXPECTED[r.barrier],
    html: wrapFragment(r.page, r.html),
  }));

writeFileSync('web/samples/adaption-pages.json', JSON.stringify({
  source: 'Invented with Adaption (adaptionlabs.ai), Invent a dataset, 12 Dec 2026. See eval/barriers.js.',
  ignore: [...PAGE_LEVEL],
  pages,
}) + '\n');
console.log(`Wrote web/samples/adaption-pages.json with ${pages.length} pages.`);
