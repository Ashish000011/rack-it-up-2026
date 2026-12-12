// Measure Pahunch's AI naming on two test sets: the hand-made cases in eval/cases.js, and the
// words-in-images cases invented with Adaption (eval/adaption.js). For each AI provider the
// service offers, it asks for every case's name, runs the same checks the app runs
// (web/js/engine/ai-names.js), and scores the result. Writes eval/results.md and .json.
// Usage: node scripts/eval-ai.js [--provider adaption|cloudflare]
// Draw the pictures first with: node scripts/eval-images.js
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CASES } from '../eval/cases.js';
import { adaptionCases, DATASET } from '../eval/adaption.js';
import { score } from '../eval/score.js';

const root = resolve(import.meta.dirname, '..');
const SERVICE = process.env.PAHUNCH_AI_URL || 'https://pahunch-ai.pahunch.workers.dev';
const HEADERS = { 'Content-Type': 'application/json', Origin: 'http://localhost:8080' };
const BATCH = 12;
const PAUSE_MS = 13000; // stay under the service's 60 names a minute
const LABEL = { adaption: 'Gemma 4 31B on Adaption', cloudflare: 'Llama 4 Scout on Cloudflare Workers AI' };
const LANGS = { en: 'English', hi: 'Hindi', bn: 'Bengali', mr: 'Marathi', te: 'Telugu', ta: 'Tamil', gu: 'Gujarati', kn: 'Kannada', ml: 'Malayalam', pa: 'Punjabi', or: 'Odia' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const taskOf = c => ({
  id: c.id, kind: c.kind, lang: c.lang, page: c.page, context: c.context, hint: c.hint,
  image: `data:image/png;base64,${readFileSync(join(root, 'eval', 'images', `${c.id}.png`)).toString('base64')}`,
});

// Try again when the network drops or the service is busy, so one hiccup doesn't end the run.
// The time returned is the last try's, so a retry doesn't make the AI look slower.
async function fetchRetry(url, opts, tries = 3) {
  for (let n = 1; ; n++) {
    const t0 = Date.now();
    try {
      const res = await fetch(url, { ...opts, signal: AbortSignal.timeout(90000) });
      if ((res.status === 429 || res.status >= 500) && n < tries) {
        console.log(`  the service answered ${res.status}, trying again`);
        await sleep(res.status === 429 ? 30000 : 5000 * n);
        continue;
      }
      return { res, ms: Date.now() - t0 };
    } catch (e) {
      if (n >= tries) throw e;
      console.log(`  network error (${e.cause?.code || e.name}), trying again`);
      await sleep(5000 * n);
    }
  }
}

async function ask(provider, tasks) {
  const { res, ms } = await fetchRetry(`${SERVICE}/describe`, { method: 'POST', headers: HEADERS, body: JSON.stringify({ tasks, provider }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${provider}: ${data.error || res.status}`);
  return { results: data.results, ms };
}

async function run(provider, cases) {
  const answers = new Map();
  const times = [];
  for (let i = 0; i < cases.length; i += BATCH) {
    if (i) await sleep(PAUSE_MS);
    const { results, ms } = await ask(provider, cases.slice(i, i + BATCH).map(taskOf));
    if (results.every(r => !r.cached)) times.push(ms); // time only batches the AI really answered
    for (const r of results) answers.set(r.id, r);
  }
  const rows = cases.map(c => ({ id: c.id, group: c.group, lang: c.lang, answer: answers.get(c.id) || null, ...score(c, answers.get(c.id)) }));
  return { provider, model: rows.find(r => r.answer && r.answer.model)?.answer.model || '', rows, batchMs: times, cached: rows.filter(r => r.answer && r.answer.cached).length };
}

const pct = (n, d) => (d ? `${Math.round((100 * n) / d)}%` : '-');
const cell = s => String(s ?? '').replace(/\|/g, '\\|');
const shown = r => (!r.answer ? '(no answer)' : r.answer.error ? `(error: ${r.answer.error})` : r.checked && r.checked.ok ? (r.checked.decorative ? '(decoration)' : r.checked.text) : r.answer.text || '(empty)');
const median = xs => (xs.length ? xs.slice().sort((a, b) => a - b)[Math.floor(xs.length / 2)] : null);
const seconds = ms => (ms === null ? 'not measured (cached)' : `${(ms / 1000).toFixed(1)} s`);
const cerOf = rows => `${((100 * rows.reduce((s, x) => s + x.cer, 0)) / Math.max(1, rows.length)).toFixed(1)}%`;
const model = r => LABEL[r.provider] || r.provider;

function report(runs, hand, invented, dropped, total) {
  const groups = [...new Set(hand.map(c => c.group))];
  const handIds = new Set(hand.map(c => c.id));
  const L = ['# Pahunch AI naming: test results', '',
    `Run on ${new Date().toISOString().slice(0, 10)} with \`node scripts/eval-ai.js\`. Every case is sent the way the app sends it: the picture, the text around it on the page, and clues from the page's code. Every answer goes through the same checks the app runs before it uses a name.`, '',
    `## Hand-made: ${hand.length} unnamed images and icons`, '',
    'Sample-page images, common icons placed where Indian bank and government pages use them, and pictures of words. A name counts as right only if it passes the checks and says what the case\'s accepted answers say, in the right language. The cases are in [cases.js](cases.js).', '',
    `| Model | Right | ${groups.join(' | ')} | Indian-language cases | Fixed by the checks | Turned down by the checks |`,
    `|---|---|${groups.map(() => '---|').join('')}---|---|---|`];
  for (const r of runs) {
    const rows = r.rows.filter(x => handIds.has(x.id));
    const right = rows.filter(x => x.pass).length;
    const g = groups.map(name => { const rs = rows.filter(x => x.group === name); return `${rs.filter(x => x.pass).length}/${rs.length}`; });
    const ind = rows.filter(x => { const c = hand.find(y => y.id === x.id); return c.lang !== 'en' || c.wantLang; });
    const fixed = rows.filter(x => x.checked && x.checked.ok && x.checked.fixes.length).length;
    const down = rows.filter(x => x.checked && !x.checked.ok && x.answer && !x.answer.error).length;
    L.push(`| ${model(r)} | **${right}/${rows.length} (${pct(right, rows.length)})** | ${g.join(' | ')} | ${ind.filter(x => x.pass).length}/${ind.length} | ${fixed} | ${down} |`);
  }

  const langs = [...new Set(invented.map(c => c.lang))].sort((a, b) => (a === 'en') - (b === 'en') || LANGS[a].localeCompare(LANGS[b]));
  L.push('', `## Invented with Adaption: words in images, in ${langs.length} languages`, '',
    `Adaption's "Invent a dataset" made [${total} rows](adaption/indian_web_ocr_eval.jsonl): an image of words on an Indian bank, payment, KYC or government page, with the page, the language and the text around it. We read every row and kept ${invented.length}; the ${dropped.length} we dropped are listed at the end, with the reason. Each kept row's words are drawn as a button or notice, and the AI must read them back exactly: the same letters in the same script, ignoring case in English, spacing, invisible joiners and a closing full stop. The character error rate counts the letters it got wrong, as a share of the letters it should have read.`, '',
    '| Model | Read exactly | Character error rate | Indian languages, read exactly | English, read exactly |',
    '|---|---|---|---|---|');
  for (const r of runs) {
    const rows = r.rows.filter(x => !handIds.has(x.id));
    const ind = rows.filter(x => x.lang !== 'en');
    const en = rows.filter(x => x.lang === 'en');
    L.push(`| ${model(r)} | **${rows.filter(x => x.pass).length}/${rows.length} (${pct(rows.filter(x => x.pass).length, rows.length)})** | ${cerOf(rows)} | ${ind.filter(x => x.pass).length}/${ind.length} | ${en.filter(x => x.pass).length}/${en.length} |`);
  }
  L.push('', `| Language | Cases | ${runs.map(r => `${model(r)}: read exactly`).join(' | ')} | ${runs.map(r => `${model(r)}: character error rate`).join(' | ')} |`, `|---|---|${runs.map(() => '---|---|').join('')}`);
  for (const lang of langs) {
    const n = invented.filter(c => c.lang === lang).length;
    const exact = runs.map(r => { const rs = r.rows.filter(x => !handIds.has(x.id) && x.lang === lang); return `${rs.filter(x => x.pass).length}/${rs.length}`; });
    const cers = runs.map(r => cerOf(r.rows.filter(x => !handIds.has(x.id) && x.lang === lang)));
    L.push(`| ${LANGS[lang] || lang} | ${n} | ${exact.join(' | ')} | ${cers.join(' | ')} |`);
  }

  L.push('', '## Speed', '', '| Model | Time per batch of 12 | Answers from the service\'s cache |', '|---|---|---|');
  for (const r of runs) L.push(`| ${model(r)} | ${seconds(median(r.batchMs))} | ${r.cached} of ${r.rows.length} |`);

  L.push('', '## Every hand-made case', '', `| Case | Accepted | ${runs.map(model).join(' | ')} |`, `|---|---|${runs.map(() => '---|').join('')}`);
  for (const c of hand) {
    const acc = c.accept.map(a => a.source).join(' or ') + (c.decorative ? ' (or decoration)' : '');
    const cols = runs.map(r => { const x = r.rows.find(y => y.id === c.id); return `${x.pass ? '✅' : '❌'} ${cell(shown(x))}${x.pass ? '' : ` (${cell(x.why)})`}`; });
    L.push(`| ${c.id} | \`${cell(acc)}\` | ${cols.join(' | ')} |`);
  }
  L.push('', '## Every case invented with Adaption', '', `| Case | Language | Words in the image | ${runs.map(model).join(' | ')} |`, `|---|---|---|${runs.map(() => '---|').join('')}`);
  for (const c of invented) {
    const cols = runs.map(r => { const x = r.rows.find(y => y.id === c.id); return `${x.pass ? '✅' : '❌'} ${cell(shown(x))}${x.pass ? '' : ` (${cell(x.why)})`}`; });
    L.push(`| [${c.id}](images/${c.id}.png) | ${LANGS[c.lang] || c.lang} | ${cell(c.words)} | ${cols.join(' | ')} |`);
  }
  L.push('', `## Rows dropped from Adaption's dataset`, '', '| Row | Words | Why |', '|---|---|---|');
  for (const d of dropped) L.push(`| ${d.row} | ${cell(d.words)} | ${cell(d.why)} |`);
  return L.join('\n');
}

const only = process.argv.includes('--provider') ? process.argv[process.argv.indexOf('--provider') + 1] : '';
const { cases: invented, dropped, total } = adaptionCases(root);
const all = [...CASES, ...invented];
const info = await (await fetchRetry(`${SERVICE}/`, { headers: HEADERS })).res.json();
const providers = info.providers.map(p => p.provider).filter(p => !only || p === only);
const runs = [];
for (const p of providers) {
  console.log(`Asking ${model({ provider: p })} about ${all.length} cases…`);
  const r = await run(p, all);
  runs.push(r);
  const hand = r.rows.filter(x => !x.id.startsWith('adaption-'));
  const inv = r.rows.filter(x => x.id.startsWith('adaption-'));
  console.log(`  hand-made: ${hand.filter(x => x.pass).length}/${hand.length} right; invented with Adaption: ${inv.filter(x => x.pass).length}/${inv.length} read exactly, character error rate ${cerOf(inv)}`);
  for (const x of r.rows.filter(y => !y.pass)) console.log(`  ✗ ${x.id}: ${shown(x)} (${x.why})`);
}
writeFileSync(join(root, 'eval', 'results.json'), JSON.stringify({ dataset: DATASET, runs: runs.map(r => ({ ...r, rows: r.rows.map(({ checked, ...x }) => ({ ...x, final: checked && checked.ok ? checked.text : null })) })) }, null, 2));
writeFileSync(join(root, 'eval', 'results.md'), `${report(runs, CASES, invented, dropped, total)}\n`);
console.log('Wrote eval/results.md and eval/results.json');
