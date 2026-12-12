// axe-core's findings get Pahunch's plain words, so a real page reads like the samples.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fromAxe } from '../web/js/engine/axe-map.js';

const doc = { querySelector: () => null };
const violation = id => ({
  id, tags: ['wcag2a', 'wcag412'], impact: 'critical', help: 'Raw axe help', description: 'Raw axe description',
  helpUrl: 'https://dequeuniversity.com/rules/axe/', nodes: [{ target: ['#x'], html: '<input type="submit" value="">', failureSummary: 'Fix any of the following:\n  Element has no value' }],
});

test('an unnamed form button gets plain words and blocks the journey, like any unnamed button', () => {
  const issue = fromAxe(violation('input-button-name'), doc);
  assert.equal(issue.title, 'Form buttons have no name');
  assert.equal(issue.blocks, true);
  assert.notEqual(issue.why, 'Raw axe description');
});

test('the common WCAG checks that real pages fail have plain words, not axe-core\'s own', () => {
  const ids = ['svg-img-alt', 'role-img-alt', 'aria-command-name', 'aria-toggle-field-name', 'aria-required-attr', 'aria-allowed-attr',
    'aria-valid-attr-value', 'aria-valid-attr', 'aria-roles', 'aria-required-children', 'aria-required-parent', 'aria-prohibited-attr',
    'link-in-text-block', 'form-field-multiple-labels', 'th-has-data-cells', 'td-headers-attr', 'object-alt', 'area-alt', 'bypass',
    'meta-refresh', 'blink', 'marquee', 'no-autoplay-audio', 'summary-name', 'css-orientation-lock'];
  for (const id of ids) {
    const issue = fromAxe(violation(id), doc);
    assert.notEqual(issue.title, 'Raw axe help', id);
    assert.notEqual(issue.why, 'Raw axe description', id);
    assert.notEqual(issue.fix, 'Raw axe help.', id);
    assert.equal(issue.blocks, false, id);
  }
});

test('a check without plain words still falls back to axe-core\'s own help', () => {
  const issue = fromAxe(violation('some-future-rule'), doc);
  assert.equal(issue.title, 'Raw axe help');
  assert.equal(issue.fix, 'Raw axe help.');
  assert.equal(issue.blocks, false);
});
