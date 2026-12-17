import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { auditHtml, fixHtml } from '../lib/node.js';
import { journeyMap, journeyText, finishLine } from '../web/js/engine/journey.js';

const STEPS = ['1-mobile', '2-pan-aadhaar', '3-selfie', '4-esign'];
const file = name => fileURLToPath(new URL(`../web/samples/journey/${name}.html`, import.meta.url));

test('the journey map shows the first step that stops each group', () => {
  const r = (issues) => ({ issues, score: 49, grade: 'Blocked', blockers: issues.filter(i => i.blocks).length });
  const map = journeyMap([
    { name: 'a', result: r([{ blocks: true, who: ['blind'], title: 'A' }]) },
    { name: 'b', result: r([{ blocks: true, who: ['blind', 'motor'], title: 'B' }, { blocks: false, who: ['deaf'], title: 'C' }]) },
  ]);
  const at = Object.fromEntries(map.groups.map(g => [g.key, g.stoppedAt]));
  assert.equal(at.blind, 0);
  assert.equal(at.motor, 1);
  assert.equal(at.deaf, -1, 'an issue that does not block never stops anyone');
  assert.equal(map.finish, map.groups.length - 2);
  assert.match(finishLine(map), /^4 of 6 groups/);
});

test('the sample journey stops five groups before auto-fix and none after', async () => {
  const before = [];
  const after = [];
  for (const name of STEPS) {
    const html = await readFile(file(name), 'utf8');
    const result = await auditHtml(html);
    before.push({ name, result });
    after.push({ name, result: await auditHtml(fixHtml(html, result.issues).html) });
  }
  const map = journeyMap(before);
  const at = Object.fromEntries(map.groups.map(g => [g.key, g.stoppedAt]));
  assert.deepEqual(at, { blind: 0, lowvision: 0, motor: 1, deaf: -1, face: 2, cognitive: 0 });
  assert.equal(journeyMap(after).finish, 6);
  assert.match(journeyText(map, journeyMap(after)), /After auto-fix: 6 of 6/);
});

test('the CLI prints the journey map with --journey', async () => {
  const cli = fileURLToPath(new URL('../bin/pahunch.js', import.meta.url));
  const { stdout } = await promisify(execFile)(process.execPath, [cli, '--journey', '--fail-on=none', ...STEPS.map(file)]);
  assert.match(stdout, /Who can finish: 1 of 6 groups/);
  assert.match(stdout, /stopped at step 3 .* by "Proving you are "live"/);
});
