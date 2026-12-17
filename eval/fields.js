// Unlabelled form fields invented with Adaption's "Invent a dataset" (Adaptive Data), for
// measuring Pahunch's AI field labels. The dataset in adaption/indian_form_field_labels.jsonl is
// exactly as Adaption made it on 17 Dec 2026: 200 rows, each a form field with no label on an
// Indian bank, payment, KYC or government page, given as the page, its language, the words around
// the field, the field's own tag and a list's options, with the label a sighted person reads.
// Odd rows are the development set, used while writing the field prompt; even rows are held out
// and scored once the prompt was final (node scripts/eval-fields.js --heldout).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { buildTask } from '../web/js/engine/ai-names.js';
import { applyFixes } from '../web/js/engine/fixes.js';
import { cssPath } from '../web/js/engine/dom.js';
import { dominantScript } from '../web/js/engine/scripts.js';

export const DATASET = 'eval/adaption/indian_form_field_labels.jsonl';

// Rows we read and dropped, by row number, with the reason. Rows that aren't a field with a page,
// words around it and a tag are dropped without being listed here. Odd rows were read first, while
// writing the prompt; even rows were read for these reasons only, after the prompt was final.
export const DROPPED = new Map([
  [17, 'A checkbox: its name is the option next to it, which the AI is not asked to write.'],
  [19, 'Unclear: the words before the box say House No, but its placeholder says Street.'],
  [29, 'The label is garbled: the Hindi has stray spaces inside its words.'],
  [48, 'The label is garbled: the Telugu is missing its vowel signs.'],
  [49, 'The label is cut short: "आईडी" is missing its last letter.'],
  [50, 'A checkbox: its name is the option next to it, which the AI is not asked to write.'],
  [59, 'The label is misspelt: the Marathi should read "मालमत्ता क्रमांक".'],
  [76, 'The label given is the placeholder "YY"; the words after the box say Expiry Year.'],
  [77, 'A radio button: its name is the option next to it, which the AI is not asked to write.'],
  [81, 'A radio button: its name is the option next to it, which the AI is not asked to write.'],
  [84, 'The label given (Make Payment) is not what the list asks for: the words before it say Select your bank.'],
  [91, 'The label given is the placeholder "MM"; the words around the box say Expiry Month.'],
  [101, 'A radio button: its name is the option next to it, which the AI is not asked to write.'],
  [108, 'A checkbox: its name is the option next to it, which the AI is not asked to write.'],
  [138, 'Unclear: the words just before the box say Mother’s Name, but its code and label say father or spouse name.'],
  [146, 'The words around the box are garbled: part of the Gujarati is written in Sinhala script.'],
  [147, 'A file upload, not a text box, list or text area.'],
  [149, 'The label is misspelt: the Marathi should read "प्रवास वर्ग".'],
  [160, 'The words around the field are a whole KYC form, with no [HERE] to show where the field is.'],
  [163, 'A radio button: its name is the option next to it, which the AI is not asked to write.'],
  [165, 'The label given (Email) follows the code of the field, but the words around it ask for a UPI ID (VPA).'],
  [170, 'Unclear: the box sits after "Signature" in the words around it, but its code and label say Qualification.'],
  [172, 'A radio button: its name is the option next to it, which the AI is not asked to write.'],
  [174, 'The label given ("खोला", opened) is not what the box asks for: the words before it say बैंक खाता.'],
  [175, 'The label given is the first option of the list ("Select Year"); the words before it say Assessment Year.'],
  [177, 'Unclear: the box could be the proof-of-address code or the "please specify" box for Others.'],
  [180, 'A checkbox: its name is the option next to it, which the AI is not asked to write.'],
  [186, 'The label given is the first option of the list ("Spouse"); the words before it say Nominee Relationship.'],
]);

const KEYS = ['Page', 'Language', 'Around', 'Field', 'Options'];

// The prompt is five labelled lines; Adaption sometimes runs them together on one line.
export function parseRow({ prompt, completion }) {
  const text = String(prompt || '');
  const found = [];
  for (const k of KEYS) {
    const m = new RegExp(`(?:^|\\n|\\s)${k}:\\s*`).exec(text);
    if (m) found.push({ k, start: m.index, end: m.index + m[0].length });
  }
  found.sort((a, b) => a.start - b.start);
  const v = {};
  found.forEach((f, i) => { v[f.k] = text.slice(f.end, i + 1 < found.length ? found[i + 1].start : text.length).trim(); });
  const tag = (v.Field || '').match(/^<(input|select|textarea)\b[^>]*>/i);
  if (!v.Page || !v.Around || !tag) return null;
  const options = !v.Options || /^none\.?$/i.test(v.Options) ? [] : v.Options.split('|').map(o => o.trim()).filter(Boolean);
  return {
    page: v.Page,
    lang: /^[a-z]{2,3}$/i.test(v.Language || '') ? v.Language.toLowerCase() : 'en',
    around: v.Around,
    field: tag[0],
    tag: tag[1].toLowerCase(),
    options,
    label: String(completion || '').trim(),
  };
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// The row as a page: the words around the field, with the field where [HERE] is.
export function pageOf(row) {
  const [before, ...rest] = row.around.split('[HERE]');
  const after = rest.join(' ');
  let field = row.field;
  if (row.tag === 'select') field += `${row.options.map(o => `<option>${esc(o)}</option>`).join('')}</select>`;
  if (row.tag === 'textarea') field += '</textarea>';
  return `<!doctype html><html lang="${row.lang}"><head><meta charset="utf-8"><title>${esc(row.page)}</title></head><body><form><div>${esc(before)}${field}${esc(after)}</div></form></body></html>`;
}

const fieldIn = doc => doc.querySelector('form input, form select, form textarea');

// What the app sends to the AI for this field, and what auto-fix writes without AI. Every row is
// a field with no label, so auto-fix has no words of the page's to use: it can only turn the
// field's code name into words ("dob_mm" becomes "Dob mm"), which is when the app asks the AI.
// The guess comes from the field alone, the way auto-fix makes it when nothing names the field.
export function taskAndAutofix(row) {
  const doc = new JSDOM(pageOf(row)).window.document;
  const task = buildTask({ el: fieldIn(doc) }, doc);
  const bare = new JSDOM(pageOf({ ...row, around: '[HERE]' })).window.document;
  const el = fieldIn(bare);
  applyFixes(bare, [{ id: row.tag === 'select' ? 'select-name' : 'label', nodes: [{ path: cssPath(el) }] }]);
  return { task, autofix: (el.getAttribute('aria-label') || '').trim() };
}

// Words that don't change what a label asks for: "PAN" and "PAN number", "Mobile no." and
// "Mobile number", "पिता का नाम" and "पिता नाम" ask for the same thing.
const WEAK = new Set(['number', 'no', 'num', 'code', 'id', 'details', 'detail', 'full', 'your', 'the', 'of', 'a', 'an', 'enter', 'please', 'select', 'choose', 'नंबर', 'संख्या', 'क्रमांक', 'का', 'की', 'के', 'दर्ज', 'करें']);

export function norm(s) {
  return String(s || '').normalize('NFC').toLowerCase()
    .replace(/[‌‍]/g, '')
    .replace(/['’]s\b/g, '')
    .replace(/\be-?mail\b/g, 'email')
    .replace(/\bpin ?code\b/g, 'pincode')
    .replace(/\bd\.?o\.?b\.?(?=\s|$)/g, 'date of birth')
    .replace(/\ba\/c\b/g, 'account')
    .replace(/\bmob\b\.?/g, 'mobile')
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const keyWords = s => norm(s).split(' ').filter(t => t && !WEAK.has(t));

// exact: the same words once case, punctuation and spacing are set aside. close: the same key
// words (an F1 of at least 0.75 over the words that say what to enter).
export function sameLabel(got, want) {
  const a = norm(got);
  const b = norm(want);
  if (!a || !b) return { exact: false, close: false };
  if (a === b) return { exact: true, close: true };
  const A = keyWords(got);
  const B = keyWords(want);
  if (!A.length || !B.length) return { exact: false, close: A.join(' ') === B.join(' ') };
  const common = A.filter(t => B.includes(t)).length;
  return { exact: false, close: common > 0 && (2 * common) / (A.length + B.length) >= 0.75 };
}

// A label in an Indian script must come back in that script; an English label can be anything.
export function rightScript(got, want) {
  const w = dominantScript(want, 1);
  return !w || (dominantScript(got, 1) || {}).script === w.script;
}

export function fieldCases(root, { heldout = false } = {}) {
  const lines = readFileSync(join(root, DATASET), 'utf8').split('\n').filter(l => l.trim());
  const cases = [];
  const dropped = [];
  lines.forEach((line, i) => {
    const n = i + 1;
    if ((n % 2 === 0) !== heldout) return;
    let row = null;
    try { row = parseRow(JSON.parse(line)); } catch { row = null; }
    const why = DROPPED.get(n) || (!row ? 'not a field with page, words around it and a tag' : !row.label ? 'no label given' : '');
    if (why) { dropped.push({ row: n, label: row ? row.label : '', why }); return; }
    cases.push({ id: `field-${String(n).padStart(3, '0')}`, n, ...row });
  });
  return { cases, dropped, total: lines.length };
}
