import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { auditHtml, fixHtml } from '../lib/node.js';

const load = name => readFileSync(new URL(`../web/samples/${name}.html`, import.meta.url), 'utf8');

// The barriers each fictional sample is built to show.
const EXPECTED = {
  'bank-kyc': [
    'kyc-liveness-blink', 'kyc-thumb-impression', 'captcha-no-alternative', 'paste-blocked', 'short-time-limit',
    'indic-lang-missing', 'clickable-not-keyboard', 'input-purpose-missing', 'placeholder-as-label',
    'kyc-accessibility-help-missing', 'kyc-disability-field-missing',
    'html-has-lang', 'meta-viewport', 'image-alt', 'label', 'button-name', 'link-name',
  ],
  'card-otp': [
    'paste-blocked', 'otp-autofill-missing', 'short-time-limit', 'auto-refresh-timeout', 'indic-lang-missing',
    'rupee-symbol-silent', 'clickable-not-keyboard', 'label', 'image-alt',
  ],
  'gov-scholarship': ['indic-lang-missing', 'video-captions-missing', 'input-purpose-missing', 'label', 'select-name', 'input-image-alt'],
};

for (const [name, ids] of Object.entries(EXPECTED)) {
  test(`${name}: finds the planted barriers, and auto-fix clears every blocker`, async () => {
    const html = load(name);
    const before = await auditHtml(html);
    const found = new Set(before.issues.map(i => i.id));
    for (const id of ids) assert.ok(found.has(id), `expected ${id}`);
    assert.ok(before.blockers > 0);
    assert.ok(before.score < 50, `scored ${before.score}`);

    const { html: fixed, applied } = fixHtml(html, before.issues);
    assert.ok(applied.length >= ids.length);
    const after = await auditHtml(fixed);
    assert.equal(after.blockers, 0, `still blocked by ${after.issues.filter(i => i.blocks).map(i => i.id).join(', ')}`);
    assert.ok(after.score >= 90, `scored ${after.score} after auto-fix`);
  });
}

test('every sample says it is fictional', () => {
  for (const name of Object.keys(EXPECTED)) assert.match(load(name), /Fictional sample page made for the Pahunch demo/);
});
