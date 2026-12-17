import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { auditHtml } from '../lib/node.js';
import { complaintLetter } from '../web/js/engine/letter.js';

const DATE = new Date('2026-12-17T12:00:00+05:30');
const issue = (title, extra = {}) => ({ title, blocks: false, impact: 'moderate', who: ['blind'], wcag: [{ sc: '1.1.1' }], ...extra });

test('the letter lists the blocker, cites the judgment and names the RBI Ombudsman', async () => {
  const html = await readFile(fileURLToPath(new URL('../web/samples/journey/3-selfie.html', import.meta.url)), 'utf8');
  const { issues } = await auditHtml(html);
  const { text, listed } = complaintLetter({ issues, page: 'https://bank.example/kyc', date: DATE });
  assert.equal(listed, 1, 'only the serious issue is listed when there is one');
  assert.match(text, /^Subject: Accessibility barriers on https:\/\/bank\.example\/kyc/);
  assert.match(text, /1\. Proving you are "live" needs a blink/);
  assert.match(text, /acid-attack survivors; and blind people/, 'groups with commas are split by semicolons');
  assert.match(text, /The most serious is:/);
  assert.match(text, /Pragya Prasun .*\(2025 INSC 599/);
  assert.match(text, /within 30 days.*https:\/\/cms\.rbi\.org\.in/);
  assert.match(text, /\[Your name\]/);
});

test('the Hindi letter keeps the same facts', () => {
  const { text } = complaintLetter({ issues: [issue('Images have no description', { blocks: true, impact: 'critical' })], page: 'X', date: DATE, lang: 'hi' });
  assert.match(text, /^विषय: X पर सुलभता/);
  assert.match(text, /प्रज्ञा प्रसून/);
  assert.match(text, /इससे रुकते हैं: स्क्रीन रीडर इस्तेमाल करने वाले दृष्टिबाधित लोग।/);
  assert.match(text, /RBI लोकपाल/);
  assert.match(text, /\[आपका नाम\]/);
});

test('who runs the page decides the escalation path', () => {
  const issues = [issue('A')];
  assert.match(complaintLetter({ issues, page: 'X', date: DATE, reg: 'sebi' }).text, /21 days.*https:\/\/scores\.sebi\.gov\.in/);
  assert.match(complaintLetter({ issues, page: 'X', date: DATE, reg: 'gov' }).text, /https:\/\/pgportal\.gov\.in.*Chief Commissioner/);
  assert.match(complaintLetter({ issues, page: 'X', date: DATE, reg: 'nonsense' }).text, /cms\.rbi\.org\.in/);
});

test('a long list stops at eight, with a count of the rest', () => {
  const issues = Array.from({ length: 11 }, (_, k) => issue(`Issue ${k + 1}`, { impact: 'serious' }));
  const { text, listed } = complaintLetter({ issues, page: 'X', date: DATE });
  assert.equal(listed, 8);
  assert.match(text, /8\. Issue 8\./);
  assert.match(text, /…and 3 more\./);
  assert.doesNotMatch(text, /9\. Issue 9/);
});
