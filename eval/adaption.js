// Test cases invented with Adaption's "Invent a dataset" (Adaptive Data). The dataset in
// adaption/indian_web_ocr_eval.jsonl is exactly as Adaption made it on 12 Dec 2026: 100 rows,
// each an image of words on an Indian bank, payment, KYC or government page, given as the
// page, the language, the text around the image and the words it shows. We draw each row's
// words as an image (scripts/eval-images.js) and check that the AI reads them back exactly
// (scripts/eval-ai.js). We read all 100 rows and dropped the ones below, for the reason given.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { dominantScript } from '../web/js/engine/scripts.js';

export const DATASET = 'eval/adaption/indian_web_ocr_eval.jsonl';
export const GROUP = 'Invented with Adaption';

const HERE_ONLY = 'says only "here" or "click here", which tells a screen reader user nothing';
export const DROPPED = new Map([
  ['HERE', 'Adaption left the [HERE] marker where the words should be'],
  ['Click here', HERE_ONLY],
  ['Click the button HERE', HERE_ONLY],
  ['இங்கே', HERE_ONLY],
  ['இங்கே கிளிக் செய்யவும்', HERE_ONLY],
  ['येथे क्लिक करा', HERE_ONLY],
  ['અહીં', HERE_ONLY],
  ['ଏଠାରେ', HERE_ONLY],
  ['यहाँ', HERE_ONLY],
  ['यहाँ क्लिक करें', HERE_ONLY],
  ['ಇಲ್ಲಿ ಕ್ಲಿಕ್ ಮಾಡಿ', HERE_ONLY],
  ['ఇకకడ క్లిక్ చేయండి', HERE_ONLY],
  ['படம்', 'says only "picture"'],
  ['सेव', 'cut off: the page says सेवाओं'],
  ['సీట్ల లభ్యతన', 'cut off: the page says సీట్ల లభ్యతను'],
  ['पुढील टप्प्यवर जा', 'misspelt: the page says पुढील टप्प्यावर जा'],
  ['ସରର୍ଟିଫିକେଟ୍', 'misspelt: the page says ସର୍ଟିଫିକେଟ୍'],
]);

const ROW = /^Page: (.+?) Language: ([a-z]{2,3}) Around: (.+?) Element: (button|image|banner|notice)\b/;

export function parseRow({ prompt, completion }) {
  const m = ROW.exec(prompt || '');
  return m ? { page: m[1], lang: m[2], context: m[3], element: m[4], words: String(completion || '').trim() } : null;
}

// English words must have no Indian script; other words must be in a script that writes
// the row's language.
export function scriptFits(words, lang) {
  const ds = dominantScript(words, 1);
  return lang === 'en' ? !ds : Boolean(ds) && ds.script.langs.includes(lang);
}

export function adaptionCases(root) {
  const lines = readFileSync(join(root, DATASET), 'utf8').split('\n').filter(Boolean);
  const cases = [];
  const dropped = [];
  const seen = new Set();
  lines.forEach((line, i) => {
    const row = JSON.parse(line);
    const r = parseRow(row);
    const why = !r ? 'not in the four-line format'
      : DROPPED.get(r.words)
      || (seen.has(r.words) ? 'the same words as an earlier row' : '')
      || (!scriptFits(r.words, r.lang) ? `the words are not written in ${r.lang}'s script` : '')
      || (r.words.split(' ').length > 6 ? 'more than 6 words' : '');
    if (why) {
      dropped.push({ row: i + 1, words: row.completion, why });
      return;
    }
    seen.add(r.words);
    cases.push({
      id: `adaption-${String(i + 1).padStart(3, '0')}`,
      group: GROUP,
      kind: r.element === 'button' ? 'image-button' : 'img',
      lang: r.lang,
      page: r.page,
      context: r.context,
      hint: '',
      words: r.words,
      look: r.element === 'button' ? 'button' : 'notice',
      expect: r.words,
      wantLang: r.lang,
    });
  });
  return { cases, dropped, total: lines.length };
}
