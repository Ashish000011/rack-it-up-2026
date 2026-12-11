import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');

test('home page declares its language and has a title', () => {
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<title>[^<]+<\/title>/);
});

test('Hindi text on the home page is marked with lang="hi"', () => {
  for (const m of html.matchAll(/[ऀ-ॿ]+/g)) {
    const before = html.slice(0, m.index);
    const lastTagStart = before.lastIndexOf('<');
    assert.match(before.slice(lastTagStart), /lang="hi"/, `Devanagari text "${m[0]}" needs lang="hi"`);
  }
});
