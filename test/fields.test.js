// The scorer for the unlabelled form fields invented with Adaption (eval/fields.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRow, pageOf, taskAndAutofix, sameLabel, rightScript } from '../eval/fields.js';

const ROW = {
  prompt: [
    'Page: Open a savings account | Asha Bank',
    'Language: en',
    'Around: Personal details. Date of birth (DD/MM/YYYY) / [HERE] / Next',
    'Field: <input type="text" name="dob_mm" maxlength="2" inputmode="numeric">',
    'Options: none',
  ].join('\n'),
  completion: 'Month',
};

test('a row is read whether its five parts are on separate lines or run together', () => {
  const row = parseRow(ROW);
  assert.equal(row.page, 'Open a savings account | Asha Bank');
  assert.equal(row.lang, 'en');
  assert.equal(row.tag, 'input');
  assert.deepEqual(row.options, []);
  assert.equal(row.label, 'Month');
  const flat = parseRow({ prompt: ROW.prompt.replace(/\n/g, ' '), completion: 'Month' });
  assert.equal(flat.around, row.around);
  assert.equal(flat.field, row.field);
  const select = parseRow({ prompt: 'Page: KYC\nLanguage: hi\nAround: पता [HERE]\nField: <select name="st">\nOptions: बिहार | केरल', completion: 'राज्य' });
  assert.deepEqual(select.options, ['बिहार', 'केरल']);
  assert.equal(parseRow({ prompt: 'Page: x\nAround: y\nField: <div>', completion: 'z' }), null, 'only a form field is a field');
});

test('a row becomes the task the app would send, and auto-fix alone can only use the code name', () => {
  const row = parseRow(ROW);
  assert.match(pageOf(row), /<title>Open a savings account \| Asha Bank<\/title>/);
  const { task, autofix } = taskAndAutofix(row);
  assert.equal(task.kind, 'field');
  assert.match(task.context, /\(DD\/MM\/YYYY\) \/ \[HERE\] \/ Next/);
  assert.equal(task.hint, 'type: text; name: dob_mm; inputmode: numeric; maxlength: 2');
  assert.equal(task.source, null);
  assert.equal(autofix, 'Dob mm');
  const bare = taskAndAutofix(parseRow({ ...ROW, prompt: ROW.prompt.replace(' name="dob_mm"', '') }));
  assert.equal(bare.autofix, 'Describe this field', 'with no code name either, auto-fix asks a person');
});

test('labels match on their key words, not on a different field', () => {
  assert.deepEqual(sameLabel('PAN Number:', 'PAN number'), { exact: true, close: true });
  assert.equal(sameLabel('PAN', 'PAN number').close, true);
  assert.equal(sameLabel('Mobile no.', 'Mobile number').close, true);
  assert.equal(sameLabel("Father's name", 'Father name').close, true);
  assert.equal(sameLabel('पिता का नाम', 'पिता नाम').close, true);
  assert.equal(sameLabel('Name', "Mother's name").close, false);
  assert.equal(sameLabel('Phone', 'Email').close, false);
  assert.equal(sameLabel('', 'Month').close, false);
  assert.equal(rightScript('जन्म तिथि', 'जन्म की तारीख'), true);
  assert.equal(rightScript('Date of birth', 'जन्म तिथि'), false);
  assert.equal(rightScript('जन्म तिथि', 'Date of birth'), true);
});
