import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { auditHtml } from '../lib/node.js';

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

test('every local file the home page loads exists', () => {
  const refs = [...html.matchAll(/(?:href|src)="([^"#:]+)"/g)].map(m => m[1]).filter(r => !r.startsWith('//'));
  assert.ok(refs.includes('css/app.css') && refs.includes('js/app.js'));
  for (const ref of refs) assert.ok(existsSync(new URL(`../web/${ref}`, import.meta.url)), `missing web/${ref}`);
});

test('Pahunch finds no issues on its own home page', async () => {
  const r = await auditHtml(html);
  assert.deepEqual(r.issues.map(i => `${i.id}: ${i.nodes[0] && i.nodes[0].snippet}`), []);
  assert.equal(r.score, 100);
});
