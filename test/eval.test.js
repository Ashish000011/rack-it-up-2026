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

test('a barrier row splits into its page and fragment, and scores against the planted barrier', async () => {
  const { parseRow, wrapFragment, scoreRow } = await import('../eval/barriers.js');
  const row = parseRow(JSON.stringify({ prompt: 'Page: Sahyadri Bank - Video KYC\n<form>\n<input name="pan">\n</form>', completion: ' no-label ' }), 7);
  assert.deepEqual({ n: row.n, page: row.page, barrier: row.barrier }, { n: 7, page: 'Sahyadri Bank - Video KYC', barrier: 'no-label' });
  assert.ok(row.html.startsWith('<form>'));
  assert.equal(parseRow(JSON.stringify({ prompt: 'Page: A & B <form></form>', completion: 'none' }), 1).page, 'A & B');

  const page = wrapFragment('A & B', '<meta http-equiv="refresh" content="30"><p>Hi</p>');
  assert.match(page, /<title>A &amp; B<\/title>\n<meta http-equiv="refresh" content="30">\n<\/head>/);
  assert.match(page, /<main>\n<p>Hi<\/p>\n<\/main>/);

  const issue = (id, impact = 'serious', blocks = false) => ({ id, impact, blocks });
  assert.equal(scoreRow({ barrier: 'no-label' }, [issue('label', 'critical', true)]).ok, true);
  assert.equal(scoreRow({ barrier: 'no-label' }, [issue('image-alt')]).ok, false);
  assert.equal(scoreRow({ barrier: 'none' }, [issue('input-purpose-missing', 'moderate'), issue('kyc-accessibility-help-missing', 'serious')]).ok, true);
  assert.deepEqual(scoreRow({ barrier: 'none' }, [issue('label', 'critical', true)]).alarms, ['label']);
});

test('the held-out set keeps 83 of its 100 rows, says why it dropped the rest, and uses known barriers', async () => {
  const { HELDOUT_DATASET, HELDOUT_DROPPED, EXPECTED, loadBarrierRows } = await import('../eval/barriers.js');
  const rows = loadBarrierRows(join(root, HELDOUT_DATASET));
  assert.equal(rows.length, 100);
  assert.equal(HELDOUT_DROPPED.size, 17);
  for (const [n, why] of HELDOUT_DROPPED) {
    assert.ok(n >= 1 && n <= rows.length, `row ${n} exists`);
    assert.match(why, /^(Not clean|No barrier)/, `row ${n} has a reason`);
  }
  const kept = rows.filter(r => !HELDOUT_DROPPED.has(r.n));
  assert.equal(kept.length, 83);
  assert.ok(kept.every(r => r.barrier in EXPECTED), 'every kept row plants a barrier from the list, or none');
});

test('the journeys invented with Adaption are each kept, clean or dropped once, with known barriers', async () => {
  const { JOURNEY_DATASET, PLANTED, CLEAN, JOURNEY_DROPPED, loadJourneys } = await import('../eval/journeys.js');
  const { EXPECTED } = await import('../eval/barriers.js');
  if (!existsSync(join(root, JOURNEY_DATASET))) return;
  const rows = loadJourneys(join(root, JOURNEY_DATASET));
  assert.equal(rows.length, 60);
  for (const r of rows) {
    assert.equal([PLANTED.has(r.n), CLEAN.has(r.n), JOURNEY_DROPPED.has(r.n)].filter(Boolean).length, 1, `row ${r.n}`);
    assert.ok(r.steps.length >= 3 && r.steps.every(s => s.html.includes('<')), `row ${r.n} steps`);
  }
  for (const [n, p] of PLANTED) {
    assert.ok(rows[n - 1].steps.some(s => s.n === p.step), `row ${n} has step ${p.step}`);
    for (const b of p.barriers) assert.ok(EXPECTED[b], `row ${n}: ${b}`);
  }
});
