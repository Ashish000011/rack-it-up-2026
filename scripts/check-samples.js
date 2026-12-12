// Print what Pahunch finds in each sample page, before and after auto-fix.
import { readFileSync } from 'node:fs';
import { auditHtml, fixHtml } from '../lib/node.js';

const names = process.argv.slice(2).length ? process.argv.slice(2) : ['bank-kyc', 'card-otp', 'gov-scholarship'];
for (const name of names) {
  const html = readFileSync(new URL(`../web/samples/${name}.html`, import.meta.url), 'utf8');
  const before = await auditHtml(html);
  const { html: fixed, applied } = fixHtml(html, before.issues);
  const after = await auditHtml(fixed);
  console.log(`\n== ${name}: ${before.score} (${before.grade}, ${before.blockers} blockers) -> ${after.score} (${after.grade})`);
  for (const i of before.issues) {
    const left = after.issues.find(a => a.id === i.id);
    console.log(`  ${i.blocks ? 'B' : ' '} ${i.impact.padEnd(8)} ${i.id.padEnd(32)} x${i.nodes.length}${left ? `  STILL x${left.nodes.length}` : ''}`);
  }
  for (const i of after.issues.filter(a => !before.issues.some(b => b.id === a.id))) console.log(`  NEW ${i.id} x${i.nodes.length}`);
  console.log(`  fixes: ${applied.length} (${applied.filter(a => a.needsInput).length} need input)`);
  if (process.env.VERBOSE) for (const a of applied) console.log(`   - ${a.issue}: ${a.after.split('\n').pop().slice(0, 140)}`);
}
