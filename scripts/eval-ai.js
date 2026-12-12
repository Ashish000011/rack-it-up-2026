// Measure Pahunch's AI naming on the test cases in eval/cases.js. For each AI provider the
// service offers, it asks for every case's name, runs the same checks the app runs
// (web/js/engine/ai-names.js), and scores the result against the case's accepted answers.
// Writes eval/results.md and eval/results.json.
// Usage: node scripts/eval-ai.js [--provider adaption|cloudflare]
// Draw the pictures first with: node scripts/eval-images.js
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CASES } from '../eval/cases.js';
import { checkName } from '../web/js/engine/ai-names.js';

const root = resolve(import.meta.dirname, '..');
const SERVICE = process.env.PAHUNCH_AI_URL || 'https://pahunch-ai.pahunch.workers.dev';
const HEADERS = { 'Content-Type': 'application/json', Origin: 'http://localhost:8080' };
const BATCH = 12;
const PAUSE_MS = 13000; // stay under the service's 60 names a minute
const LABEL = { adaption: 'Gemma 4 31B on Adaption', cloudflare: 'Llama 4 Scout on Cloudflare Workers AI' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const taskOf = c => ({
  id: c.id, kind: c.kind, lang: c.lang, page: c.page, context: c.context, hint: c.hint,
  image: `data:image/png;base64,${readFileSync(join(root, 'eval', 'images', `${c.id}.png`)).toString('base64')}`,
});

export function score(c, answer) {
  const checked = checkName(answer, c);
  if (!checked.ok) return { pass: false, why: `turned down: ${checked.reason}`, checked };
  if (checked.decorative) return c.decorative ? { pass: true, checked } : { pass: false, why: 'called it decoration', checked };
  if (c.reject && c.reject.some(r => r.test(checked.text))) return { pass: false, why: 'names the icon, not what it does', checked };
  if (!c.accept.some(r => r.test(checked.text))) return { pass: false, why: 'wrong name', checked };
  if (c.wantLang && checked.lang !== c.wantLang) return { pass: false, why: `read as ${checked.lang}, should be ${c.wantLang}`, checked };
  return { pass: true, checked };
}

async function ask(provider, tasks) {
  const t0 = Date.now();
  const res = await fetch(`${SERVICE}/describe`, { method: 'POST', headers: HEADERS, body: JSON.stringify({ tasks, provider }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${provider}: ${data.error || res.status}`);
  return { results: data.results, ms: Date.now() - t0 };
}

async function run(provider) {
  const answers = new Map();
  const times = [];
  for (let i = 0; i < CASES.length; i += BATCH) {
    if (i) await sleep(PAUSE_MS);
    const { results, ms } = await ask(provider, CASES.slice(i, i + BATCH).map(taskOf));
    if (results.every(r => !r.cached)) times.push(ms); // time only batches the AI really answered
    for (const r of results) answers.set(r.id, r);
  }
  const rows = CASES.map(c => ({ id: c.id, group: c.group, answer: answers.get(c.id) || null, ...score(c, answers.get(c.id)) }));
  return { provider, model: rows.find(r => r.answer && r.answer.model)?.answer.model || '', rows, batchMs: times, cached: rows.filter(r => r.answer && r.answer.cached).length };
}

const pct = (n, d) => (d ? `${Math.round((100 * n) / d)}%` : '-');
const cell = s => String(s ?? '').replace(/\|/g, '\\|');
const shown = r => (!r.answer ? '(no answer)' : r.answer.error ? `(error: ${r.answer.error})` : r.checked && r.checked.ok ? (r.checked.decorative ? '(decoration)' : r.checked.text) : r.answer.text || '(empty)');

function report(runs) {
  const groups = [...new Set(CASES.map(c => c.group))];
  const indic = CASES.filter(c => c.lang !== 'en' || c.wantLang).map(c => c.id);
  const L = ['# Pahunch AI naming: test results', '',
    `${CASES.length} unnamed images and icons, each sent the way the app sends them: the picture, the text around it, and clues from the page's code. A name counts as right only if it passes Pahunch's checks and says what the case's accepted answers say, in the right language. The cases are in [cases.js](cases.js) and the pictures in [images/](images/).`, '',
    `Run on ${new Date().toISOString().slice(0, 10)} with \`node scripts/eval-ai.js\`.`, '',
    '| Model | Right | ' + groups.join(' | ') + ' | Indian-language cases | Fixed by Pahunch\'s checks | Turned down by the checks | Time per batch of 12 | Answers from the cache |',
    '|---|---|' + groups.map(() => '---|').join('') + '---|---|---|---|---|'];
  for (const r of runs) {
    const right = r.rows.filter(x => x.pass).length;
    const g = groups.map(name => { const rs = r.rows.filter(x => x.group === name); return `${rs.filter(x => x.pass).length}/${rs.length}`; });
    const ind = r.rows.filter(x => indic.includes(x.id));
    const fixed = r.rows.filter(x => x.checked && x.checked.ok && x.checked.fixes.length).length;
    const down = r.rows.filter(x => x.checked && !x.checked.ok && x.answer && !x.answer.error).length;
    const ms = r.batchMs.length ? r.batchMs.slice().sort((a, b) => a - b)[Math.floor(r.batchMs.length / 2)] : null;
    L.push(`| ${LABEL[r.provider] || r.provider} | **${right}/${r.rows.length} (${pct(right, r.rows.length)})** | ${g.join(' | ')} | ${ind.filter(x => x.pass).length}/${ind.length} | ${fixed} | ${down} | ${ms === null ? 'not measured (cached)' : `${(ms / 1000).toFixed(1)} s`} | ${r.cached} of ${r.rows.length} |`);
  }
  L.push('', '## Every case', '', `| Case | Accepted | ${runs.map(r => LABEL[r.provider] || r.provider).join(' | ')} |`, `|---|---|${runs.map(() => '---|').join('')}`);
  for (const c of CASES) {
    const acc = c.accept.map(a => a.source).join(' or ') + (c.decorative ? ' (or decoration)' : '');
    const cols = runs.map(r => { const x = r.rows.find(y => y.id === c.id); return `${x.pass ? '✅' : '❌'} ${cell(shown(x))}${x.pass ? '' : ` (${cell(x.why)})`}`; });
    L.push(`| ${c.id} | \`${cell(acc)}\` | ${cols.join(' | ')} |`);
  }
  return L.join('\n');
}

const only = process.argv.includes('--provider') ? process.argv[process.argv.indexOf('--provider') + 1] : '';
const info = await (await fetch(`${SERVICE}/`, { headers: HEADERS })).json();
const providers = info.providers.map(p => p.provider).filter(p => !only || p === only);
const runs = [];
for (const p of providers) {
  console.log(`Asking ${LABEL[p] || p}…`);
  runs.push(await run(p));
  const r = runs[runs.length - 1];
  console.log(`  ${r.rows.filter(x => x.pass).length}/${r.rows.length} right`);
  for (const x of r.rows.filter(y => !y.pass)) console.log(`  ✗ ${x.id}: ${shown(x)} (${x.why})`);
}
writeFileSync(join(root, 'eval', 'results.json'), JSON.stringify(runs.map(r => ({ ...r, rows: r.rows.map(({ checked, ...x }) => ({ ...x, final: checked && checked.ok ? checked.text : null })) })), null, 2));
writeFileSync(join(root, 'eval', 'results.md'), `${report(runs)}\n`);
console.log('Wrote eval/results.md and eval/results.json');
