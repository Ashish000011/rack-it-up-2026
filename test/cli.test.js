import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const cli = fileURLToPath(new URL('../bin/pahunch.js', import.meta.url));
const sample = fileURLToPath(new URL('../web/samples/card-otp.html', import.meta.url));
const home = fileURLToPath(new URL('../web/index.html', import.meta.url));

test('the CLI fails on a page with blockers and prints JSON', async () => {
  const err = await run(process.execPath, [cli, '--json', sample]).then(() => null, e => e);
  assert.ok(err, 'expected a non-zero exit');
  assert.equal(err.code, 1);
  const out = JSON.parse(err.stdout);
  assert.equal(out.grade, 'Blocked');
  assert.ok(out.issues.some(i => i.id === 'paste-blocked'));
});

test('the CLI passes a clean page, and --fail-on=none never fails', async () => {
  await run(process.execPath, [cli, home, '--fail-on=minor']);
  await run(process.execPath, [cli, sample, '--fail-on=none']);
});
