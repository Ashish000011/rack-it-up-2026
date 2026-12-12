// The "Check a web address" form: how a bare address is read, what a person is told when a
// fetch fails, and what fetchPage() sends and returns. The service itself is covered in
// page.test.js; here fetch is stubbed out, so no test touches the network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AI_URL, PAGE_URL, addressFromHash, fetchPage, pageError, withScheme } from '../web/js/ai.js';

const TURNED_AWAY = 'That site turned Pahunch away. Open the page and use the bookmarklet, or paste its HTML.';
const BAD_URL = "That isn't a public web address Pahunch can fetch.";
const FAILED = "Pahunch couldn't fetch that page. Paste its HTML instead.";

test('the page service is the same service as AI naming, ending in /page', () => {
  assert.equal(PAGE_URL, 'https://pahunch-ai.pahunch.workers.dev/page');
  assert.equal(new URL(PAGE_URL).origin, new URL(AI_URL).origin);
});

test('a bare address gets https://, and an address that names a scheme is left alone', () => {
  assert.equal(withScheme('www.example.gov.in/apply'), 'https://www.example.gov.in/apply');
  assert.equal(withScheme('  example.gov.in  '), 'https://example.gov.in');
  assert.equal(withScheme('https://www.example.gov.in/apply'), 'https://www.example.gov.in/apply');
  assert.equal(withScheme('http://example.com'), 'http://example.com');
  assert.equal(withScheme('HTTPS://EXAMPLE.COM/KYC'), 'HTTPS://EXAMPLE.COM/KYC');
  assert.equal(withScheme('ftp://example.com/x'), 'ftp://example.com/x', 'left for the form to refuse');
  assert.equal(withScheme('javascript:alert(1)'), 'javascript:alert(1)', 'left for the form to refuse');
  assert.equal(withScheme('example.gov.in:8443/kyc'), 'https://example.gov.in:8443/kyc', 'a port is not a scheme');
  assert.equal(withScheme('localhost:8080/kyc'), 'https://localhost:8080/kyc', 'a port is not a scheme');
  assert.equal(withScheme(''), '');
  assert.equal(withScheme('   '), '');
  assert.equal(withScheme(undefined), '');
});

test('a #url= link gives its address, encoded or bare, and nothing for an empty or broken one', () => {
  assert.equal(addressFromHash('#url=https%3A%2F%2Fscholarships.gov.in%2F'), 'https://scholarships.gov.in/');
  assert.equal(addressFromHash('#url=https%3A%2F%2Fexample.gov.in%2Fapply%3Fid%3D7%26lang%3Dhi'), 'https://example.gov.in/apply?id=7&lang=hi', 'decoded, ready for the box');
  assert.equal(addressFromHash('#url=example.gov.in/apply'), 'example.gov.in/apply', 'a bare address stays bare, so withScheme() adds https://');
  assert.equal(addressFromHash('#url='), '', 'an empty address checks nothing');
  assert.equal(addressFromHash('#url=%20%20'), '', 'an address that is only spaces checks nothing');
  assert.equal(addressFromHash('#url=https%3A%2F%2Fexample.gov.in%2F%2'), 'https%3A%2F%2Fexample.gov.in%2F%2', 'one that will not decode is kept as written, so the form can refuse it');
  assert.equal(addressFromHash('#sample=bank-kyc'), '', 'a sample link is left to the sample handler');
  assert.equal(addressFromHash('#'), '');
  assert.equal(addressFromHash(''), '');
  assert.equal(addressFromHash(undefined), '');
});

test('each error code becomes one plain sentence', () => {
  assert.equal(pageError('upstream_401'), TURNED_AWAY);
  assert.equal(pageError('upstream_403'), TURNED_AWAY);
  assert.equal(pageError('not_html'), "That address isn't a web page.");
  assert.equal(pageError('too_large'), 'That page is over 3 MB, too big to fetch. Paste its HTML instead.');
  assert.equal(pageError('timeout'), 'That site took too long to answer.');
  assert.equal(pageError('rate_limited'), 'Too many pages at once. Wait a minute and try again.');
});

test('every other code says what to do instead', () => {
  for (const code of ['network', 'too_many_redirects', 'fetch_failed', 'origin_not_allowed', 'upstream_404', 'upstream_500', undefined, '', 'constructor']) {
    assert.equal(pageError(code), FAILED, `${code} should fall back`);
  }
});

test('a bad address keeps the reason the service gave', () => {
  assert.equal(pageError('bad_url'), BAD_URL);
  assert.equal(pageError('bad_url', 'the address is on a private or local network'), `${BAD_URL} The address is on a private or local network.`);
  assert.equal(pageError('bad_url', 'only http and https addresses can be checked'), `${BAD_URL} Only http and https addresses can be checked.`);
  assert.equal(pageError('bad_url', '  '), BAD_URL, 'no reason, no stray space');
});

// ---- fetchPage(), with fetch stubbed out ------------------------------------------------

async function withFetch(stub, run) {
  const real = globalThis.fetch;
  globalThis.fetch = stub;
  try { return await run(); } finally { globalThis.fetch = real; }
}

const answer = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

test('fetchPage posts the address as JSON and returns the final address with the HTML', async () => {
  const seen = [];
  const page = await withFetch(async (url, init) => {
    seen.push({ url, init });
    return answer({ url: 'https://apply.example.gov.in/form', html: '<!doctype html><p>ok</p>' });
  }, () => fetchPage('https://www.example.gov.in/apply'));

  assert.deepEqual(page, { url: 'https://apply.example.gov.in/form', html: '<!doctype html><p>ok</p>' });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, PAGE_URL);
  assert.equal(seen[0].init.method, 'POST');
  assert.equal(seen[0].init.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(seen[0].init.body), { url: 'https://www.example.gov.in/apply' });
  assert.ok(seen[0].init.signal, 'the request can be given up on');
});

test("a service error keeps the service's code and reason, and pageError reads it", async () => {
  const away = await withFetch(async () => answer({ error: 'upstream_403' }, 502), () => fetchPage('https://www.example.gov.in/').catch(e => e));
  assert.equal(away.code, 'upstream_403');
  assert.equal(pageError(away.code, away.reason), TURNED_AWAY);

  const bad = await withFetch(async () => answer({ error: 'bad_url', reason: 'the address is on a private or local network' }, 400), () => fetchPage('http://10.0.0.1/').catch(e => e));
  assert.equal(bad.code, 'bad_url');
  assert.equal(bad.reason, 'the address is on a private or local network');
  assert.match(pageError(bad.code, bad.reason), /^That isn't a public web address Pahunch can fetch\. The address is on a private or local network\.$/);
});

test('a request that fails is a network error, and one that runs out of time is a timeout', async () => {
  const net = await withFetch(async () => { throw new TypeError('Failed to fetch'); }, () => fetchPage('https://www.example.gov.in/').catch(e => e));
  assert.equal(net.code, 'network');

  const slow = await withFetch((url, init) => new Promise((resolve, reject) => {
    init.signal.addEventListener('abort', () => {
      const e = new Error('aborted');
      e.name = 'AbortError';
      reject(e);
    });
  }), () => fetchPage('https://www.example.gov.in/', 20).catch(e => e));
  assert.equal(slow.code, 'timeout');
  assert.equal(pageError(slow.code), 'That site took too long to answer.');
});

test('fetchPage waits 40 seconds by default, so a slow site gets the timeout sentence', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let signal;
  const slow = withFetch((url, init) => {
    signal = init.signal;
    return new Promise((resolve, reject) => {
      init.signal.addEventListener('abort', () => {
        const e = new Error('aborted');
        e.name = 'AbortError';
        reject(e);
      });
    });
  }, () => fetchPage('https://scholarships.gov.in/').catch(e => e));

  assert.ok(signal, 'fetchPage has asked for the page');
  t.mock.timers.tick(39999);
  assert.equal(signal.aborted, false, 'a slow site is still being waited for before 40 s');
  t.mock.timers.tick(1);
  assert.equal(signal.aborted, true, 'and is given up on at 40 s');

  const err = await slow;
  assert.equal(err.code, 'timeout');
  assert.equal(pageError(err.code), 'That site took too long to answer.');
});

test('an answer that is not a page is refused rather than checked', async () => {
  const html = await withFetch(async () => new Response('<p>not json</p>', { status: 502 }), () => fetchPage('https://www.example.gov.in/').catch(e => e));
  assert.equal(html.code, 'upstream_502');

  const empty = await withFetch(async () => answer({ url: 'https://www.example.gov.in/' }), () => fetchPage('https://www.example.gov.in/').catch(e => e));
  assert.equal(empty.code, 'fetch_failed');
  assert.equal(pageError(empty.code), FAILED);
});
