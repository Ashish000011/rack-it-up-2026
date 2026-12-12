// Page fetch: which addresses Pahunch's AI service will fetch for the app, and what it does with
// what comes back. The route is exercised with fetch stubbed out, so no test touches the network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { checkPageUrl, readHtml, untilAborted } from '../ai-worker/src/index.js';

const accepted = raw => {
  const r = checkPageUrl(raw);
  assert.equal(r.ok, true, `${raw} should be accepted (${r.reason})`);
  return r.url;
};

const refused = raw => {
  const r = checkPageUrl(raw);
  assert.equal(r.ok, false, `${raw} should be refused`);
  assert.equal(typeof r.reason, 'string', `${raw} should say why it was refused`);
  assert.ok(r.reason.length > 0);
  return r.reason;
};

test('a public http or https page is accepted, normalised', () => {
  assert.equal(accepted('https://www.example.gov.in/apply'), 'https://www.example.gov.in/apply');
  assert.equal(accepted('http://example.com'), 'http://example.com/');
  assert.equal(accepted('  https://EXAMPLE.com:443/KYC?step=2  '), 'https://example.com/KYC?step=2');
  assert.equal(accepted('http://example.com:80/kyc'), 'http://example.com/kyc', 'the default port is allowed and dropped');
  assert.equal(accepted(`https://example.com/${'a'.repeat(1980)}`), `https://example.com/${'a'.repeat(1980)}`, '2,000 characters is the limit');
});

test('only http and https addresses are fetched', () => {
  assert.match(refused('ftp://example.com/file.html'), /http/);
  assert.match(refused('file:///C:/kyc.html'), /http/);
  refused('javascript:alert(1)');
  refused('data:text/html,<p>hi</p>');
});

test('an address with a username, a password or a non-default port is refused', () => {
  assert.match(refused('https://user:secret@example.gov.in/kyc'), /username or password/);
  assert.match(refused('https://user@example.gov.in/kyc'), /username or password/);
  assert.match(refused('https://example.gov.in:8443/kyc'), /default port/);
  assert.match(refused('http://example.gov.in:8080/kyc'), /default port/);
});

test('localhost and *.localhost are refused', () => {
  assert.match(refused('http://localhost/'), /localhost/);
  assert.match(refused('https://api.localhost/kyc'), /localhost/);
  assert.match(refused('http://shop.localhost/'), /localhost/);
});

test('private, loopback, link-local, CGNAT and unspecified addresses are refused', () => {
  const v4 = ['127.0.0.1', '127.1.2.3', '10.1.2.3', '10.255.255.255', '192.168.0.1', '172.16.0.1', '172.20.0.1', '172.31.255.255', '169.254.169.254', '100.64.0.1', '100.127.255.254', '0.0.0.0', '2130706433', '0x7f.1'];
  for (const ip of v4) assert.match(refused(`http://${ip}/`), /private or local/);
  const v6 = ['[::1]', '[::]', '[fc00::1]', '[fd12:3456::1]', '[fe80::1]', '[::ffff:127.0.0.1]'];
  for (const ip of v6) refused(`http://${ip}/`);
  assert.equal(accepted('http://8.8.8.8/'), 'http://8.8.8.8/', 'a public address is not in a blocked range');
});

test('a hostname without a dot is refused', () => {
  assert.match(refused('http://intranet/'), /public website/);
  assert.match(refused('https://kycportal/apply'), /public website/);
  refused('http://[2001:db8::1]/');
});

test("the service's own address is refused", () => {
  assert.match(refused('https://pahunch-ai.pahunch.workers.dev/'), /own AI service/);
  refused('https://pahunch-ai.pahunch.workers.dev/page');
});

test('an address over 2,000 characters is refused', () => {
  assert.match(refused(`https://example.com/${'a'.repeat(1981)}`), /longer than 2000 characters/);
  assert.equal(checkPageUrl(`https://example.com/${'a'.repeat(1980)}`).ok, true);
});

test('a missing or unusable address is refused', () => {
  refused(undefined);
  refused('');
  refused('   ');
  refused(42);
  refused('not a web address');
});

// ---- POST /page, with fetch stubbed out -----------------------------------------------------

const ORIGIN = 'https://ashish000011.github.io';
const PAGE_URL = 'https://pahunch-ai.pahunch.workers.dev/page';
let nextIp = 0;

function askPage(body, { origin = ORIGIN, ip = `198.51.100.${nextIp += 1}` } = {}) {
  const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip, Cookie: 'session=secret' };
  if (origin) headers.Origin = origin;
  return worker.fetch(new Request(PAGE_URL, {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }), {}, { waitUntil() {} });
}

async function withFetch(stub, run) {
  const real = globalThis.fetch;
  globalThis.fetch = stub;
  try { return await run(); } finally { globalThis.fetch = real; }
}

// A page fetch looks its host up first, and that lookup goes through the same stubbed fetch:
// these are the page's own calls, without the DNS lookups.
const pageCalls = seen => seen.filter(s => !String(s.url || s).includes('dns-query'));

const htmlPage = (html = '<!doctype html><html lang="hi"><body><h1>आवेदन</h1></body></html>', type = 'text/html; charset=utf-8') =>
  new Response(html, { status: 200, headers: { 'Content-Type': type } });

test('a page comes back as its address and its HTML, and nothing else', async () => {
  const seen = [];
  const res = await withFetch(async (url, init) => {
    seen.push({ url, init });
    return htmlPage();
  }, () => askPage({ url: 'https://www.example.gov.in/apply' }));

  assert.equal(res.status, 200);
  assert.match(res.headers.get('Content-Type'), /application\/json/);
  assert.equal(res.headers.get('Set-Cookie'), null);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  const body = await res.json();
  assert.deepEqual(Object.keys(body).sort(), ['html', 'url']);
  assert.equal(body.url, 'https://www.example.gov.in/apply');
  assert.match(body.html, /आवेदन/);

  const calls = pageCalls(seen);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].init.redirect, 'manual');
  assert.equal(calls[0].init.credentials, 'omit');
  assert.equal(calls[0].init.headers['User-Agent'], 'PahunchBot/1.0 (accessibility check; +https://ashish000011.github.io/rack-it-up-2026/)');
  assert.equal(calls[0].init.headers.Accept, 'text/html,application/xhtml+xml');
  assert.equal(JSON.stringify(calls[0].init.headers).includes('session=secret'), false, "the browser's cookies are never forwarded");
});

test('redirects are followed, each Location checked, up to five', async () => {
  const seen = [];
  const res = await withFetch(async url => {
    seen.push(url);
    if (seen.length === 1) return new Response(null, { status: 302, headers: { Location: '/kyc' } });
    if (seen.length === 2) return new Response(null, { status: 301, headers: { Location: 'https://apply.example.gov.in/form' } });
    return htmlPage();
  }, () => askPage({ url: 'https://www.example.gov.in/apply' }));

  assert.equal(res.status, 200);
  assert.deepEqual(pageCalls(seen), ['https://www.example.gov.in/apply', 'https://www.example.gov.in/kyc', 'https://apply.example.gov.in/form']);
  assert.equal((await res.json()).url, 'https://apply.example.gov.in/form', 'the final address is reported');
});

test('a redirect to a private address is refused, not followed', async () => {
  const seen = [];
  const res = await withFetch(async url => {
    seen.push(url);
    return new Response(null, { status: 302, headers: { Location: 'http://169.254.169.254/latest/meta-data/' } });
  }, () => askPage({ url: 'https://www.example.gov.in/' }));

  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.error, 'bad_url');
  assert.match(body.reason, /redirected.*private or local/);
  assert.equal(pageCalls(seen).length, 1, 'the private address was never fetched');
});

test('six redirects are too many', async () => {
  let n = 0;
  const res = await withFetch(async () => new Response(null, { status: 302, headers: { Location: `https://www.example.gov.in/hop${n += 1}` } }), () => askPage({ url: 'https://www.example.gov.in/start' }));

  assert.equal(res.status, 502);
  assert.equal((await res.json()).error, 'too_many_redirects');
});

test('only an HTML page is accepted', async () => {
  const json = await withFetch(async () => new Response('{"a":1}', { status: 200, headers: { 'Content-Type': 'application/json' } }), () => askPage({ url: 'https://www.example.gov.in/api' }));
  assert.equal(json.status, 502);
  assert.equal((await json.json()).error, 'not_html');

  const xhtml = await withFetch(async () => htmlPage('<html xmlns="http://www.w3.org/1999/xhtml"><body>ok</body></html>', 'application/xhtml+xml'), () => askPage({ url: 'https://www.example.gov.in/' }));
  assert.equal(xhtml.status, 200);
});

test('a page over 3 MB is refused, and exactly 3 MB is not', async () => {
  const big = await withFetch(async () => new Response(new Uint8Array(3_000_001).fill(65), { status: 200, headers: { 'Content-Type': 'text/html' } }), () => askPage({ url: 'https://www.example.gov.in/' }));
  assert.equal(big.status, 502);
  assert.equal((await big.json()).error, 'too_large');

  const edge = await withFetch(async () => new Response(new Uint8Array(3_000_000).fill(65), { status: 200, headers: { 'Content-Type': 'text/html' } }), () => askPage({ url: 'https://www.example.gov.in/' }));
  assert.equal(edge.status, 200);
});

test('the page is decoded with the charset the server names, or UTF-8', async () => {
  const latin1 = new Uint8Array([0x3c, 0x70, 0x3e, 0xe9, 0x3c, 0x2f, 0x70, 0x3e]); // <p>é</p>
  const res = await withFetch(async () => new Response(latin1, { status: 200, headers: { 'Content-Type': 'text/html; charset=iso-8859-1' } }), () => askPage({ url: 'https://www.example.gov.in/' }));
  assert.equal((await res.json()).html, '<p>é</p>');

  const unknown = await withFetch(async () => new Response(new TextEncoder().encode('<p>ok</p>'), { status: 200, headers: { 'Content-Type': 'text/html; charset=nonsense-9' } }), () => askPage({ url: 'https://www.example.gov.in/' }));
  assert.equal((await unknown.json()).html, '<p>ok</p>');
});

test('an upstream error status comes back as its own code', async () => {
  const res = await withFetch(async () => new Response('no', { status: 403, headers: { 'Content-Type': 'text/html' } }), () => askPage({ url: 'https://www.example.gov.in/' }));
  assert.equal(res.status, 502);
  assert.equal((await res.json()).error, 'upstream_403');
});

test('a fetch that runs out of time is a timeout', async () => {
  const res = await withFetch(async () => {
    const e = new Error('The operation was aborted due to timeout');
    e.name = 'TimeoutError';
    throw e;
  }, () => askPage({ url: 'https://www.example.gov.in/' }));
  assert.equal(res.status, 504);
  assert.equal((await res.json()).error, 'timeout');
});

test('a page that never finishes sending stops at the deadline', async () => {
  // A body that sends one chunk and then nothing: reading it must still end when the signal fires.
  const body = new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('<!doctype html><p>slow')); } });
  const started = Date.now();
  await assert.rejects(
    readHtml(new Response(body, { headers: { 'Content-Type': 'text/html' } }), 'text/html', AbortSignal.timeout(50)),
    e => e.name === 'TimeoutError',
  );
  assert.ok(Date.now() - started < 2000, 'it gave up at the deadline, not later');
  // A fetch that never answers stops at the deadline too, and one that answers in time is untouched.
  await assert.rejects(untilAborted(new Promise(() => {}), AbortSignal.timeout(50)), e => e.name === 'TimeoutError');
  assert.equal(await untilAborted(Promise.resolve('page'), AbortSignal.timeout(1000)), 'page');
});

test('a fetch that fails for another reason is fetch_failed', async () => {
  const res = await withFetch(async () => { throw new Error('getaddrinfo ENOTFOUND'); }, () => askPage({ url: 'https://nope.example.gov.in/' }));
  assert.equal(res.status, 502);
  assert.equal((await res.json()).error, 'fetch_failed');
});

test('a bad address is a bad_url with a reason', async () => {
  const res = await askPage({ url: 'ftp://example.com/x' });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.error, 'bad_url');
  assert.match(body.reason, /http/);
  assert.equal((await askPage('not json')).status, 400);
  assert.equal((await askPage({})).status, 400);
});

test('a request from another site is refused', async () => {
  const res = await askPage({ url: 'https://www.example.gov.in/' }, { origin: 'https://evil.example' });
  assert.equal(res.status, 403);
  assert.equal((await res.json()).error, 'origin_not_allowed');
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), null);
});

test('the CORS preflight for /page is answered for Pahunch and refused for others', async () => {
  const preflight = origin => worker.fetch(new Request(PAGE_URL, { method: 'OPTIONS', headers: { Origin: origin } }), {}, { waitUntil() {} });

  const allowed = await preflight(ORIGIN);
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  assert.match(allowed.headers.get('Access-Control-Allow-Methods'), /POST/);

  const denied = await preflight('https://evil.example');
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get('Access-Control-Allow-Origin'), null);
});

test('at most 10 page fetches a minute for one IP', async () => {
  const ip = '203.0.113.77';
  const statuses = [];
  await withFetch(async () => htmlPage(), async () => {
    for (let i = 0; i < 11; i += 1) statuses.push((await askPage({ url: 'https://www.example.gov.in/' }, { ip })).status);
  });
  assert.deepEqual(statuses.slice(0, 10), Array(10).fill(200));
  assert.equal(statuses[10], 429);
});

// ---- what the security review added --------------------------------------------------------

test('a trailing dot cannot hide a private or local name', () => {
  assert.match(refused('http://127.0.0.1./'), /private or local/);
  assert.match(refused('http://10.1.2.3./'), /private or local/);
  assert.match(refused('http://localhost./'), /localhost/);
  assert.equal(accepted('https://example.gov.in./kyc'), 'https://example.gov.in./kyc', 'a public name with a trailing dot is the same public page');
});

test('reserved, documentation and multicast addresses are refused', () => {
  const v4 = ['192.0.0.8', '192.0.2.5', '198.18.0.1', '198.19.255.254', '198.51.100.7', '203.0.113.9', '224.0.0.1', '239.255.255.250', '240.0.0.1', '255.255.255.255'];
  for (const ip of v4) assert.match(refused(`http://${ip}/`), /private or local/);
});

test('names that only exist on a local or reserved network are refused', () => {
  for (const name of ['metadata.google.internal', 'printer.local', 'router.home.arpa', 'intranet.lan', 'box.corp', 'site.test', 'nowhere.invalid', 'something.example']) {
    assert.match(refused(`http://${name}/`), /private or reserved/);
  }
});

// The DNS-over-HTTPS answer the service reads before it fetches a name.
const dnsJson = (addrs, type = 1) => new Response(JSON.stringify({
  Status: 0,
  Answer: addrs.map(data => ({ name: 'x', type, TTL: 60, data })),
}), { status: 200, headers: { 'Content-Type': 'application/dns-json' } });

const isDns = url => String(url).includes('dns-query');
const isV6 = url => String(url).includes('type=AAAA');

test('a name that resolves to a private address is refused, not fetched', async () => {
  const seen = [];
  const res = await withFetch(async url => {
    seen.push(String(url));
    if (isDns(url)) return isV6(url) ? dnsJson([], 28) : dnsJson(['10.1.2.3']);
    return htmlPage();
  }, () => askPage({ url: 'https://kyc.hidden-target.example.net/apply' }));

  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.error, 'bad_url');
  assert.match(body.reason, /private or local/);
  assert.equal(pageCalls(seen).length, 0, 'the private address was never fetched');
});

test('a name that resolves to a public address is fetched', async () => {
  const seen = [];
  const res = await withFetch(async url => {
    seen.push(String(url));
    if (isDns(url)) return isV6(url) ? dnsJson(['2606:4700::1111'], 28) : dnsJson(['93.184.216.34']);
    return htmlPage();
  }, () => askPage({ url: 'https://public-target.example.net/kyc' }));

  assert.equal(res.status, 200);
  assert.equal(seen.filter(isDns).length, 2, 'both A and AAAA are looked up');
  assert.equal(pageCalls(seen).length, 1);
});

test('a name whose lookup fails is still fetched, so a DNS hiccup cannot stop the demo', async () => {
  const res = await withFetch(async url => {
    if (isDns(url)) throw new Error('dns is down');
    return htmlPage();
  }, () => askPage({ url: 'https://no-lookup.example.net/' }));
  assert.equal(res.status, 200);
});

test('a redirect to a name that resolves to a private address is refused', async () => {
  const seen = [];
  const res = await withFetch(async url => {
    const u = String(url);
    seen.push(u);
    if (isDns(u)) {
      if (!u.includes('hidden-redirect.example.net')) return isV6(u) ? dnsJson([], 28) : dnsJson(['93.184.216.34']);
      return isV6(u) ? dnsJson([], 28) : dnsJson(['127.0.0.1']);
    }
    if (u.includes('start-page.example.net')) return new Response(null, { status: 302, headers: { Location: 'https://hidden-redirect.example.net/kyc' } });
    return htmlPage();
  }, () => askPage({ url: 'https://start-page.example.net/' }));

  assert.equal(res.status, 400);
  assert.match((await res.json()).reason, /private or local/);
  assert.equal(seen.filter(u => u.includes('hidden-redirect.example.net') && !isDns(u)).length, 0, 'the redirect target was never fetched');
});

test('a body that says it is over 4 MB is refused before it is read', async () => {
  const res = await worker.fetch(new Request(PAGE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: ORIGIN, 'CF-Connecting-IP': '203.0.113.201', 'Content-Length': '5000000' },
    body: JSON.stringify({ url: 'https://www.example.gov.in/' }),
  }), {}, { waitUntil() {} });
  assert.equal(res.status, 413);
  assert.equal((await res.json()).error, 'too_big');
});
