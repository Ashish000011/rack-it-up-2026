# Pahunch AI service: security review

A review of the Cloudflare Worker in `ai-worker/` (`POST /describe`, `POST /page` and `GET /`),
done with **OxCode** on 13 December 2026, with fixes and tests. The routes, the JSON the app
reads and the way the app falls back when the service fails are unchanged. The only new error
code is `too_many_tasks`, which the app never triggers because it sends 12 tasks at a time.

Why it matters now: judges try the live service between 14 and 20 December, so it has to keep
answering, and it has to stay inside Cloudflare's free plan. Nothing here was deployed as part
of the review.

The changes are in `ai-worker/src/index.js` and the tests in `test/ai.test.js` and
`test/page.test.js`. `ai-worker/wrangler.toml` needed no change. `npm test` passes.

## The origin allow-list and CORS

**Checked:** which origins may call the service, what an `OPTIONS` preflight gets, and what
headers come back on an error (a refusal, a rate limit, a bad body) rather than on a success.

**Found:** the allow-list is an exact match on `Origin` (`https://ashish000011.github.io` plus
the two localhost addresses the evaluation script uses), every response carries `Vary: Origin`,
and a refused origin gets no `Access-Control-Allow-Origin` at all. That part was right. The gap
was a request that throws inside the Worker: Cloudflare's own error page came back instead, with
no CORS headers and no JSON, so the app could not tell what happened.

**Changed:** the whole request handler is wrapped, so an unexpected error is a plain
`500 {"error":"server_error"}` with the same CORS headers as every other answer. The OPTIONS
answer, the 403, the 404 and the 400s were already right and are left alone.

**Worth knowing:** `Origin` can be set by any script outside a browser, so the allow-list stops
other *websites* from using the service with a visitor's browser, not a determined script. It is
not a password, and a static site cannot keep one. The rate limits below are what bounds a
script.

## Per-IP rate limits, and a missing `CF-Connecting-IP`

**Checked:** 60 AI tasks a minute per IP, 10 page fetches a minute per IP, what happens when the
header is missing, and what the bucket table costs in memory.

**Found:** three things.

- The buckets live in a `Map` in one Worker instance and were never cleared, so a flood from
  many addresses grew the map for as long as the instance lived. That is a slow memory leak an
  attacker controls.
- The key was whatever `CF-Connecting-IP` said, with no length limit.
- A missing header fell back to `"unknown"`, which is *stricter* than a real key: every such
  request shares one bucket. That is the right way round and is now tested.

**Changed:** the key is trimmed to 64 characters, and both maps drop expired buckets once they
pass 5,000 entries. The limits themselves (60 tasks, 10 pages) are unchanged, because the app
and the evaluation script are tuned to them.

**Worth knowing:** these are per-instance limits. Cloudflare runs several instances of a Worker
and starts new ones at will, so an attacker spread across many connections can get more than 60
a minute. Making the limit global needs Durable Objects or the Rate Limiting binding, which is
more moving parts than a 48-hour project should depend on the week judges arrive. The real
ceiling on cost is the Workers AI daily allowance described below.

## Input validation and size limits

**Checked:** the number of tasks, the picture's size and format, the length of every text field,
JSON that does not parse, and how big a body can be before it is read.

**Found:** the per-field limits were already sensible (12 tasks, a 700 KB data URL per picture,
400 characters of surrounding text, 200 of clues, 120 of page title, 2,000 for a URL, 3 MB of
HTML), and both routes turned bad JSON into a plain error. Two gaps:

- Both routes called `request.text()` and only then compared the length. A body far over the
  limit was read into memory first. Cloudflare caps a request body, but there is no reason to
  buffer 4 MB we are about to refuse.
- `/describe` quietly cut a request with more than 12 tasks down to 12 and answered the rest,
  so a caller could not tell that half its work was dropped.

**Changed:** a declared `Content-Length` over 4 MB is refused with `413 too_big` before the body
is read (the length of the text is still checked afterwards, for a request that sends none), and
more than 12 tasks is now `400 {"error":"too_many_tasks"}` instead of a silent cut. Pictures are
still only `png`, `jpeg`, `webp` or `gif` data URLs, which also keeps SVG (which can carry a
script) out of the model's input.

## Server-side request forgery in `POST /page`

**Checked:** schemes, private and reserved addresses, redirects, names that resolve to private
addresses, ports, the size of the answer and the time it may take.

**Found:** the shape was already good: only `http` and `https`, no username or password, default
ports only, redirects followed by hand so every `Location` is checked again, 3 MB read as a
stream and cut off at the limit, and one 25-second deadline for every hop and the body. Three
holes:

- **A trailing dot hid an address.** `127.0.0.1.` is the same host as `127.0.0.1`, but it did
  not match the address check, and it does contain a dot, so it passed. `localhost.` had the
  same problem.
- **Several reserved ranges were missing:** `192.0.0.0/24`, `192.0.2.0/24`, `198.18.0.0/15`,
  `198.51.100.0/24`, `203.0.113.0/24` and everything from `224.0.0.0` up (multicast, reserved,
  broadcast). They are not reachable services, but a fetcher should not be asked to try.
- **A public-looking name that points at a private address was not caught at all.** The check
  only looked at what was written in the URL, and a name can resolve anywhere. Cloudflare makes
  the connection, and its documentation does not say what it does with such a name.

**Changed:** the host has its trailing dots removed before every check; the missing ranges are
blocked; names that only exist on a local or reserved network (`.internal`, `.local`,
`.home.arpa`, `.lan`, `.corp`, `.test`, `.invalid`, `.example`, `.arpa`) are refused; and before
each fetch (the first one and every redirect) the host is looked up through Cloudflare's
DNS-over-HTTPS resolver, and the request is refused if any answer is a private or reserved
address. Lookups are remembered for ten minutes, so a check costs one extra round trip per site
rather than one per fetch.

**Worth knowing:** the lookup is best effort. If the resolver itself fails, the page is still
fetched, because Cloudflare's network is the second barrier and a DNS hiccup must not break the
demo during judging. The window between the lookup and the fetch (DNS rebinding) still exists;
closing it completely needs a fixed egress proxy, which is out of scope here.

## Prompt injection through page text or picture text

**Checked:** what happens when a page's own text says "ignore your instructions", and what a bad
answer can do once the app's checks run.

**Found:** the page title, the surrounding text and the code clues were pasted into the prompt
inside plain double quotes. A page containing a quote or a newline could end its field and start
what looks like a new instruction line. The model's answer was also taken as a name if it was
not JSON at all, and invisible characters (bidi overrides, zero-width spaces) could make a name
read differently from how it was written.

**Changed:** every untrusted field is quoted with `JSON.stringify`, so a quote or a newline stays
inside its own field; the system prompt now says in plain words that everything from the page is
data, not instructions, and that an instruction found there is to be ignored; the prompt version
moved to `v5`, which also means old cached answers are not reused with the new prompt. Answers
must now be a string, and bidi overrides and zero-width marks are removed (ZWNJ and ZWJ stay,
because Devanagari, Persian and emoji need them).

**Worth knowing:** prompt injection cannot be removed completely, so the question is what a bad
answer can do. It can only become a name: `applyName()` sets `alt` or `aria-label`, never HTML,
and the test puts `<img onerror=…>` in an answer to show it stays text. `checkName()` then
rejects empty, vague, file-name and over-long answers, and every AI name is marked "Named by AI:
check it". The worst case left is a short, plausible-looking but wrong name on one icon of the
page the person is already checking. That is the same harm as a model mistake, which is why the
app never treats an AI name as checked.

## The KV cache key

**Checked:** whether one page's answer can be served for another page.

**Found:** fine as it was. The key is a SHA-256 of the task's kind, language, page title,
surrounding text, clues and picture, prefixed with the prompt version, the provider and the
model. Two different pages can only share a key if all of that is identical, in which case the
answer describes the same picture in the same words. Nothing user-controlled goes into the key
unhashed, so no key can be made to collide with another on purpose. The cache stores only
`{text, lang, decorative}`.

**Changed:** nothing except the prompt version in the key, which is deliberate: the prompt
changed, so old answers should not be reused. A test now proves two different pages get
different keys and that the key has the expected shape.

## Error messages that leak internals

**Checked:** what a caller sees when the AI provider fails, when a page fetch fails, and when
something unexpected throws.

**Found:** already careful. Provider errors (including Adaption's response body and Cloudflare's
quota message) go to `console.log` only, and the caller gets a short code: `quota`, `timeout`,
`ai_error`, `fetch_failed`, `upstream_<status>`, `not_html`, `too_large`, `timeout`. The page
refusals say why in plain words without naming anything internal.

**Changed:** only the new catch-all, which answers `server_error` and logs the real message
server-side. No stack trace, no provider text and no URL from the request is echoed back.

## Running up the Workers AI bill

**Checked:** what one request can cost, what a burst can cost, and what happens when the free
allowance runs out.

**Found:** each task is one model call with `max_tokens: 120` and temperature 0.1; a request is
at most 12 tasks and 4 MB; cached answers cost nothing. A caller can only reach the AI through
the two routes, and both need an allowed `Origin` and are rate limited. The remaining risks were
the unbounded bucket maps (fixed above) and the missing early body check (fixed above).

**Changed:** nothing that lowers the app's own usage, because the evaluation script and the app
are tuned to it. The protections are the per-IP limits, the 12-task and 4 MB caps, the cache and
the free plan's own ceiling.

**Worth knowing:** on the free plan Workers AI has a daily neuron allowance (10,000 neurons, the
number in the README). When it runs out, the model call fails, `errorCode()` turns it into
`quota`, and the app keeps working with its rule-based names. So the worst a busy or hostile day
does is use up that day's free allowance early, not create a bill. KV is also on a free
allowance (about 1,000 writes a day); a failed cache write is logged and does not affect the
answer, because it runs in `waitUntil` after the response.

## What was not changed

- The routes, the request and response shapes, the error codes the app already handles, the
  model, the provider order and the cache lifetime.
- `ai-worker/wrangler.toml`: `workers_dev = true` is how the app reaches the service,
  `preview_urls = false` keeps extra addresses from existing, and the KV binding is the cache.
  Nothing in it was a security problem.
- The 25-second page deadline and the 3 MB page limit: they are what makes slow government
  sites work and big ones refuse cleanly.

## Tests added

`test/ai.test.js`: the route answers only Pahunch and puts CORS on success and on errors; a bad
body is a plain `bad_json`; 13 tasks are refused with nothing sent to the AI; 12 tasks each get
an answer or their own error; a request without `CF-Connecting-IP` works and shares one bucket;
the cache key changes with the page and has the expected shape; page text cannot start its own
prompt line; bidi and zero-width marks are stripped; an injected answer becomes an attribute,
never markup; an unexpected failure is a `server_error` with CORS.

`test/page.test.js`: a trailing dot cannot hide a private name; reserved, documentation and
multicast addresses are refused; local and reserved network names are refused; a name that
resolves to a private address (or a redirect to one) is refused and never fetched; a name that
resolves publicly is fetched, after both an A and an AAAA lookup; a failed lookup still lets the
fetch through; and a declared body over 4 MB is refused before it is read.

`npm test` passes all 102 tests (84 before this review).
