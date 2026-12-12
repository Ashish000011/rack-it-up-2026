import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { normWords, editDistance, score } from '../eval/score.js';
import { adaptionCases } from '../eval/adaption.js';
import { CASES } from '../eval/cases.js';

const root = resolve(import.meta.dirname, '..');

test('words in an image count as read only when they come back exactly', () => {
  assert.equal(normWords(' “Upload your  PAN card.” '), 'upload your pan card');
  assert.equal(normWords('आवेदन जमा करें।'), 'आवेदन जमा करें');
  assert.equal(normWords('ক্‌ষমা'), normWords('ক্ষমা'), 'an invisible joiner does not count');
  assert.equal(editDistance('kitten', 'sitting'), 3);
  assert.equal(editDistance('जमा', 'जमा'), 0);

  const c = { id: 'x', kind: 'image-button', lang: 'en', context: '', hint: '', expect: 'Upload your PAN card', wantLang: 'en' };
  const exact = score(c, { text: 'Upload your PAN card.', lang: 'en', decorative: false });
  assert.equal(exact.pass, true);
  assert.equal(exact.cer, 0);
  const shortened = score(c, { text: 'Upload PAN', lang: 'en', decorative: false });
  assert.equal(shortened.pass, false);
  assert.equal(shortened.why, 'not the exact words');
  assert.ok(shortened.cer > 0.4 && shortened.cer < 1);
  assert.equal(score(c, { error: 'busy' }).pass, false);

  const hi = { ...c, lang: 'hi', expect: 'आवेदन जमा करें', wantLang: 'hi' };
  assert.equal(score(hi, { text: 'आवेदन जमा करें', lang: 'en', decorative: false }).pass, true, 'the script sets the language');
  assert.equal(score(hi, { text: 'Submit application', lang: 'en', decorative: false }).pass, false, 'a translation is not a reading');
});

test('the test set invented with Adaption keeps 69 of its 100 rows, and says why it dropped the rest', () => {
  const { cases, dropped, total } = adaptionCases(root);
  assert.equal(total, 100);
  assert.equal(cases.length, 69);
  assert.equal(dropped.length, 31);
  assert.ok(dropped.every(d => d.why), 'every dropped row has a reason');
  assert.equal(new Set(cases.map(c => normWords(c.expect) + c.lang)).size, cases.length, 'no duplicates');
  for (const c of [...CASES, ...cases]) assert.ok(existsSync(join(root, 'eval', 'images', `${c.id}.png`)), `${c.id} has a picture`);
});
