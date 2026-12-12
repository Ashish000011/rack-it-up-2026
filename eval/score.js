// How the AI's answer for one test case is scored. scripts/eval-ai.js uses it and
// test/eval.test.js checks it, because the accuracy numbers in the README come from here.
import { checkName } from '../web/js/engine/ai-names.js';

// Words in an image are read right only if they come back exactly: the same letters, ignoring
// case in English, spacing, invisible joiners and a closing full stop.
export const normWords = s => String(s ?? '').normalize('NFC').replace(/[‌‍]/g, '').trim()
  .replace(/^["'“”‘’`]+|["'“”‘’`]+$/g, '').replace(/[.।!:]+$/u, '').replace(/\s+/g, ' ').trim().toLowerCase();

export function editDistance(a, b) {
  const x = [...a];
  const y = [...b];
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let j = 1; j <= y.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[y.length];
}

export function score(c, answer) {
  const checked = checkName(answer, c);
  if (c.expect !== undefined) {
    if (!checked.ok) return { pass: false, why: `turned down: ${checked.reason}`, checked, cer: 1 };
    if (checked.decorative) return { pass: false, why: 'called it decoration', checked, cer: 1 };
    const want = normWords(c.expect);
    const got = normWords(checked.text);
    const cer = Math.min(1, editDistance(got, want) / Math.max(1, [...want].length));
    if (got !== want) return { pass: false, why: 'not the exact words', checked, cer };
    if (c.wantLang && checked.lang !== c.wantLang) return { pass: false, why: `marked as ${checked.lang}, should be ${c.wantLang}`, checked, cer };
    return { pass: true, checked, cer };
  }
  if (!checked.ok) return { pass: false, why: `turned down: ${checked.reason}`, checked };
  if (checked.decorative) return c.decorative ? { pass: true, checked } : { pass: false, why: 'called it decoration', checked };
  if (c.reject && c.reject.some(r => r.test(checked.text))) return { pass: false, why: 'names the icon, not what it does', checked };
  if (!c.accept.some(r => r.test(checked.text))) return { pass: false, why: 'wrong name', checked };
  if (c.wantLang && checked.lang !== c.wantLang) return { pass: false, why: `marked as ${checked.lang}, should be ${c.wantLang}`, checked };
  return { pass: true, checked };
}
