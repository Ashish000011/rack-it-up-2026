// Measure Pahunch's AI labels for form fields on the unlabelled fields invented with Adaption
// (eval/fields.js). Each field is sent the way the app sends it: the words around it and its own
// code, never a picture. Every answer goes through the app's checks. Compares three ways of
// labelling: auto-fix alone (no AI), the AI's answer, and what the app ends up with.
// Usage: node scripts/eval-fields.js            development set (odd rows)
//        node scripts/eval-fields.js --heldout  held-out set (even rows), once the prompt is final
//        node scripts/eval-fields.js --dry      no AI: check the rows parse and show auto-fix alone
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fieldCases, sameLabel, rightScript, taskAndAutofix, DATASET } from '../eval/fields.js';
import { checkName } from '../web/js/engine/ai-names.js';

const root = resolve(import.meta.dirname, '..');
const SERVICE = process.env.PAHUNCH_AI_URL || 'https://pahunch-ai.pahunch.workers.dev';
const HEADERS = { 'Content-Type': 'application/json', Origin: 'http://localhost:8080' };
const BATCH = 12;
const PAUSE_MS = 13000; // stay under the service's 60 names a minute
const heldout = process.argv.includes('--heldout');
const dry = process.argv.includes('--dry');
const LANGS = { en: 'English', hi: 'Hindi', bn: 'Bengali', mr: 'Marathi', te: 'Telugu', ta: 'Tamil', gu: 'Gujarati', kn: 'Kannada', ml: 'Malayalam', pa: 'Punjabi', or: 'Odia', as: 'Assamese', ur: 'Urdu' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function ask(tasks) {
  for (let n = 1; ; n++) {
    try {
      const res = await fetch(`${SERVICE}/describe`, { method: 'POST', headers: HEADERS, body: JSON.stringify({ tasks, provider: 'cloudflare' }), signal: AbortSignal.timeout(90000) });
      const data = await res.json().catch(() => ({}));
      if ((res.status === 429 || res.status >= 500) && n < 3) { await sleep(res.status === 429 ? 30000 : 5000 * n); continue; }
      if (!res.ok) throw new Error(data.error || `status ${res.status}`);
      return data.results || [];
    } catch (e) {
      if (n >= 3) throw e;
      await sleep(5000 * n);
    }
  }
}

const { cases, dropped, total } = fieldCases(root, { heldout });
const prepared = cases.map(c => ({ ...c, ...taskAndAutofix(c) }));
const answers = new Map();
if (!dry) {
  console.log(`Asking the AI to label ${prepared.length} fields (${heldout ? 'held-out' : 'development'} set)…`);
  for (let i = 0; i < prepared.length; i += BATCH) {
    if (i) await sleep(PAUSE_MS);
    const batch = prepared.slice(i, i + BATCH).map(c => ({ ...c.task, id: c.id }));
    for (const r of await ask(batch)) answers.set(r.id, r);
    process.stdout.write(`${Math.min(i + BATCH, prepared.length)} `);
  }
  console.log();
}

const rows = prepared.map(c => {
  const answer = answers.get(c.id) || null;
  const checked = answer ? checkName(answer, c.task) : null;
  const ai = checked && checked.ok ? checked.text : '';
  // The app keeps the AI's label if it passes the checks, and auto-fix's guess if not.
  const app = ai || c.autofix;
  return {
    id: c.id, n: c.n, lang: c.lang, tag: c.tag, label: c.label, autofix: c.autofix,
    answer: answer ? (answer.error ? `(error: ${answer.error})` : answer.text) : '', ai, turnedDown: Boolean(checked && !checked.ok && answer && !answer.error),
    reason: checked && !checked.ok ? checked.reason : '', app,
    s: { autofix: sameLabel(c.autofix, c.label), ai: sameLabel(ai, c.label), app: sameLabel(app, c.label) },
    script: { ai: Boolean(ai) && rightScript(ai, c.label) },
  };
});

const pct = (n, d) => (d ? `${Math.round((100 * n) / d)}%` : '-');
const cell = s => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const count = (rs, f) => rs.filter(f).length;
const N = rows.length;
const indic = rows.filter(r => r.lang !== 'en');
const set = heldout ? 'held-out set (even rows)' : 'development set (odd rows)';

const L = [`# Pahunch AI labels for form fields: ${set}`, '',
  `Run on ${new Date().toISOString().slice(0, 10)} with \`node scripts/eval-fields.js${heldout ? ' --heldout' : ''}\`. Adaption's "Invent a dataset" made [${total} rows](adaption/indian_form_field_labels.jsonl): a form field with no label on an Indian bank, payment, KYC or government page, the words around it, its own tag, and the label a sighted person reads there. ${heldout ? 'These are the even rows, held out while the field prompt was written and scored once, after it was final.' : 'These are the odd rows, used while writing the field prompt; the even rows are held out.'} We read every row and kept ${N}${dropped.length ? `; the ${dropped.length} dropped are listed at the end, with the reason` : ''}.`, '',
  'Each field is sent the way the app sends it: the words around it and its own code (type, name, placeholder, autocomplete, inputmode, maxlength, pattern, a list\'s options), never a picture. Every answer goes through the app\'s checks. "Exact" means the same words once case, punctuation and spacing are set aside; "same key words" also accepts small differences such as "PAN" for "PAN number" or "Mobile no." for "Mobile number", but not a different field, such as "Name" for "Mother\'s name".', '',
  '| | Exact | Same key words | Indian-language labels in the right script | Turned down by the checks |',
  '|---|---|---|---|---|',
  `| Auto-fix alone, without AI (the field's code name in words) | ${count(rows, r => r.s.autofix.exact)}/${N} (${pct(count(rows, r => r.s.autofix.exact), N)}) | ${count(rows, r => r.s.autofix.close)}/${N} (${pct(count(rows, r => r.s.autofix.close), N)}) | ${count(indic, r => r.autofix && rightScript(r.autofix, r.label))}/${indic.length} | - |`,
  `| **AI label (Llama 4 Scout)** | **${count(rows, r => r.s.ai.exact)}/${N} (${pct(count(rows, r => r.s.ai.exact), N)})** | **${count(rows, r => r.s.ai.close)}/${N} (${pct(count(rows, r => r.s.ai.close), N)})** | ${count(indic, r => r.script.ai)}/${indic.length} | ${count(rows, r => r.turnedDown)} |`,
  `| What the app shows (the AI's label, or auto-fix's guess when the checks turn it down) | ${count(rows, r => r.s.app.exact)}/${N} | ${count(rows, r => r.s.app.close)}/${N} (${pct(count(rows, r => r.s.app.close), N)}) | - | - |`,
  ''];

const langs = [...new Set(rows.map(r => r.lang))].sort((a, b) => (a === 'en') - (b === 'en') || (LANGS[a] || a).localeCompare(LANGS[b] || b));
L.push('| Language | Fields | AI: same key words | Auto-fix alone: same key words |', '|---|---|---|---|');
for (const lang of langs) {
  const rs = rows.filter(r => r.lang === lang);
  L.push(`| ${LANGS[lang] || lang} | ${rs.length} | ${count(rs, r => r.s.ai.close)}/${rs.length} | ${count(rs, r => r.s.autofix.close)}/${rs.length} |`);
}
L.push('', '## Every field', '', '| Row | Language | Field | Adaption\'s label | AI | Auto-fix alone |', '|---|---|---|---|---|---|');
const mark = s => (s.exact ? '✅' : s.close ? '☑️' : '❌');
for (const r of rows) {
  L.push(`| ${r.n} | ${LANGS[r.lang] || r.lang} | ${r.tag} | ${cell(r.label)} | ${mark(r.s.ai)} ${cell(r.ai || r.answer || '(none)')}${r.turnedDown ? ` (turned down: ${cell(r.reason)})` : ''} | ${mark(r.s.autofix)} ${cell(r.autofix)} |`);
}
L.push('', '✅ exact, ☑️ same key words, ❌ different.');
if (dropped.length) {
  L.push('', '## Rows dropped from Adaption\'s dataset', '', '| Row | Label | Why |', '|---|---|---|');
  for (const d of dropped) L.push(`| ${d.row} | ${cell(d.label)} | ${cell(d.why)} |`);
}

const name = heldout ? 'fields-heldout' : 'fields-results';
if (!dry) {
  writeFileSync(join(root, 'eval', `${name}.md`), `${L.join('\n')}\n`);
  writeFileSync(join(root, 'eval', `${name}.json`), `${JSON.stringify({ dataset: DATASET, set: heldout ? 'heldout' : 'dev', total, kept: N, dropped, rows }, null, 2)}\n`);
}
console.log(`${set}: ${N} fields. AI exact ${count(rows, r => r.s.ai.exact)}, same key words ${count(rows, r => r.s.ai.close)}; auto-fix alone same key words ${count(rows, r => r.s.autofix.close)}; app ${count(rows, r => r.s.app.close)}; turned down ${count(rows, r => r.turnedDown)}.${dry ? ' (dry run: nothing written)' : ` Wrote eval/${name}.md`}`);
if (dry) for (const r of rows.slice(0, 8)) console.log(`  ${r.n} [${r.lang}] want "${r.label}" | auto-fix "${r.autofix}"`);
