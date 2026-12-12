import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const run = promisify(execFile);
const cli = fileURLToPath(new URL('../bin/pahunch.js', import.meta.url));
const sample = fileURLToPath(new URL('../web/samples/card-otp.html', import.meta.url));
const kycSample = fileURLToPath(new URL('../web/samples/bank-kyc.html', import.meta.url));
const home = fileURLToPath(new URL('../web/index.html', import.meta.url));

// Run the CLI and keep the exit code, so a test can check the code, stdout and stderr together.
async function cliRun(args) {
  try {
    const { stdout, stderr } = await run(process.execPath, [cli, ...args]);
    return { code: 0, stdout, stderr };
  } catch (err) {
    return { code: err.code, stdout: err.stdout ?? '', stderr: err.stderr ?? '' };
  }
}

// A temporary folder that is removed when the test that asked for it ends.
async function tempFolder(t) {
  const dir = await mkdtemp(join(tmpdir(), 'pahunch-cli-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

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

// A page whose worst issue is moderate: a name field with no autocomplete, and no way to
// get accessibility help. Nothing serious or blocking, so --fail-on can be seen to change the result.
const MODERATE_PAGE = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Open an account</title></head>
<body>
<h1>Open an account</h1>
<label for="name">Full name</label>
<input id="name" type="text">
<button type="submit">Continue</button>
</body>
</html>`;

test('--fix writes NAME.fixed.html next to the input, and the fixed copy has no blockers', async (t) => {
  const dir = await tempFolder(t);
  const page = join(dir, 'bank-kyc.html');
  await copyFile(kycSample, page);
  const untouched = await readFile(kycSample, 'utf8');

  const before = await cliRun(['--json', '--fix', page]);
  assert.equal(before.code, 1, 'the sample fails as it is');
  const original = JSON.parse(before.stdout);
  assert.ok(original.blockers > 0, 'the sample has blockers to fix');
  assert.equal(original.fixed, join(dir, 'bank-kyc.fixed.html'), 'the fixed copy is written next to the input');

  // The fixed page still carries the page's own script, which blocks pasting, so one serious
  // issue remains; --fail-on=critical shows that no blocker is left.
  const after = await cliRun(['--json', '--fail-on=critical', original.fixed]);
  assert.equal(after.code, 0, 'no blocker is left in the fixed copy');
  const fixed = JSON.parse(after.stdout);
  assert.equal(fixed.blockers, 0);
  assert.ok(fixed.score > original.score, `the fixed copy scores higher (${fixed.score} > ${original.score})`);

  assert.equal(await readFile(kycSample, 'utf8'), untouched, 'the sample itself is never written to');
});

test('exit codes: 0 when nothing fails, 1 when something does, 2 for usage errors', async () => {
  assert.equal((await cliRun(['--fail-on=minor', home])).code, 0, 'nothing at minor or worse, so the page passes');
  assert.equal((await cliRun(['--fail-on=minor', sample])).code, 1, 'a page with blockers fails');

  const usageErrors = [
    { args: ['--fail-on=very-bad', home], message: /--fail-on must be one of critical, serious, moderate, minor or none\./ },
    { args: ['--not-an-option', home], message: /Unknown option --not-an-option/ },
    { args: [], message: /Give at least one HTML file or URL to check\./ },
  ];
  for (const { args, message } of usageErrors) {
    const r = await cliRun(args);
    assert.equal(r.code, 2, `usage error for: pahunch ${args.join(' ')}`);
    assert.equal(r.stdout, '', 'a usage error prints nothing to stdout');
    assert.match(r.stderr, message);
    assert.match(r.stderr, /Usage: pahunch \[options\] <file or URL>\.\.\./, 'the help text goes to stderr');
    assert.match(r.stderr, /--fail-on=LEVEL/);
  }
});

test('--fail-on levels: the same page passes or fails as the level changes', async (t) => {
  const dir = await tempFolder(t);
  const page = join(dir, 'account.html');
  await writeFile(page, MODERATE_PAGE);

  // Check the page is a fair test first: no blocker, nothing above moderate, at least one moderate issue.
  const first = await cliRun(['--json', '--fail-on=critical', page]);
  const out = JSON.parse(first.stdout);
  assert.equal(first.code, 0, 'nothing at critical level or worse, so it passes');
  assert.equal(out.blockers, 0);
  assert.equal(out.counts.critical + out.counts.serious, 0, 'the page has no issue above moderate');
  assert.ok(out.counts.moderate > 0, 'the page has a moderate issue');

  const expected = { serious: 0, moderate: 1, minor: 1, none: 0 };
  for (const [level, code] of Object.entries(expected)) {
    const r = await cliRun([`--fail-on=${level}`, page]);
    assert.equal(r.code, code, `--fail-on=${level} should exit ${code}`);
  }
});

test('any blocker fails at every level except none', async () => {
  for (const level of ['critical', 'serious', 'moderate', 'minor']) {
    const r = await cliRun([`--fail-on=${level}`, sample]);
    assert.equal(r.code, 1, `a blocker fails --fail-on=${level}`);
  }
  assert.equal((await cliRun(['--fail-on=none', sample])).code, 0, '--fail-on=none never fails');
});

test('several files in one run: one clean and one failing exits 1, with a JSON entry for each', async () => {
  const r = await cliRun(['--json', home, sample]);
  assert.equal(r.code, 1, 'the failing file decides the exit code');
  const out = JSON.parse(r.stdout);
  assert.ok(Array.isArray(out), 'two files give a JSON array');
  assert.deepEqual(out.map(entry => entry.target), [home, sample]);
  assert.equal(out[0].blockers, 0, 'the clean file is reported as clean');
  assert.ok(out[1].blockers > 0, 'the failing file is reported as failing');
});

test('a file that does not exist is reported on stderr, skipped, and the run exits non-zero', async (t) => {
  const dir = await tempFolder(t);
  const missing = join(dir, 'not-here.html');

  const r = await cliRun([missing, home]);
  assert.notEqual(r.code, 0, 'a file it could not read fails the run');
  assert.match(r.stderr, /not-here\.html/, 'the missing file is named on stderr');
  assert.match(r.stderr, /ENOENT|no such file/i);
  assert.ok(r.stdout.includes(home), 'the other file is still checked');
  assert.match(r.stdout, /Checked 1 page\./);
});

test('--help prints the help text and exits 0', async () => {
  const r = await cliRun(['--help']);
  assert.equal(r.code, 0);
  assert.equal(r.stderr, '');
  assert.match(r.stdout, /Usage: pahunch \[options\] <file or URL>\.\.\./);
  assert.match(r.stdout, /--json/);
  assert.match(r.stdout, /--fail-on=LEVEL/);
  assert.match(r.stdout, /--fix/);
});
