// The MCP server, talked to the way a client talks to it: a child process, newline-delimited
// JSON-RPC on its stdin and stdout, and a timeout on every wait so a hung server fails the test
// instead of hanging the suite.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const server = fileURLToPath(new URL('../bin/pahunch-mcp.js', import.meta.url));
const root = fileURLToPath(new URL('..', import.meta.url));
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

// How long one reply may take before the test gives up.
const WAIT = 30000;

// A running server. Every test starts its own and kills it when it ends, whatever it did.
function startServer(t) {
  const child = spawn(process.execPath, [server], { cwd: root, stdio: ['pipe', 'pipe', 'pipe'] });
  const received = [];
  const waiting = [];
  let stderr = '';
  let lastId = 0;

  child.stderr.setEncoding('utf8');
  child.stderr.on('data', chunk => { stderr += chunk; });

  const lines = createInterface({ input: child.stdout, crlfDelay: Infinity });
  lines.on('line', line => {
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      message = { notJson: line };
    }
    const waiter = waiting.shift();
    if (waiter) waiter(message);
    else received.push(message);
  });

  t.after(() => {
    lines.close();
    if (child.exitCode === null) child.kill();
  });

  const next = (timeout = WAIT) => {
    if (received.length) return Promise.resolve(received.shift());
    return new Promise((resolve, reject) => {
      const waiter = message => {
        clearTimeout(timer);
        resolve(message);
      };
      const timer = setTimeout(() => {
        const at = waiting.indexOf(waiter);
        if (at !== -1) waiting.splice(at, 1);
        reject(new Error(`no reply within ${timeout}ms${stderr ? `; the server said: ${stderr.trim()}` : ''}`));
      }, timeout);
      waiting.push(waiter);
    });
  };

  const write = line => child.stdin.write(`${line}\n`);

  return {
    write,
    next,
    // A request: write it, then wait for the one reply that follows.
    async request(method, params) {
      const id = ++lastId;
      write(JSON.stringify({ jsonrpc: '2.0', id, method, params }));
      const message = await next();
      assert.equal(message.id, id, `the reply to ${method} carries its id`);
      return message;
    },
    notify(method, params) {
      write(JSON.stringify({ jsonrpc: '2.0', method, params }));
    },
  };
}

test('initialize answers with the version the client asked for and the Pahunch name', async (t) => {
  const srv = startServer(t);

  const { result } = await srv.request('initialize', {
    protocolVersion: '2025-03-26',
    capabilities: {},
    clientInfo: { name: 'pahunch-test', version: '1.0.0' },
  });
  assert.equal(result.protocolVersion, '2025-03-26', 'a version the server speaks is answered as asked');
  assert.equal(result.serverInfo.name, 'pahunch');
  assert.equal(result.serverInfo.version, pkg.version, 'the version comes from package.json');
  assert.deepEqual(result.capabilities, { tools: {} });

  const unknown = await srv.request('initialize', { protocolVersion: '1999-01-01' });
  assert.equal(unknown.result.protocolVersion, '2025-06-18', 'any other version gets the newest');

  // A notification gets no reply, so ping is the next message on the wire.
  srv.notify('notifications/initialized');
  const ping = await srv.request('ping', {});
  assert.deepEqual(ping.result, {});
});

test('tools/list offers check_page and fix_page, each with an inputSchema', async (t) => {
  const srv = startServer(t);
  const { result } = await srv.request('tools/list', {});

  assert.deepEqual(result.tools.map(tool => tool.name), ['check_page', 'fix_page']);
  for (const tool of result.tools) {
    assert.equal(tool.inputSchema.type, 'object', `${tool.name} has a JSON Schema object`);
    assert.ok(tool.inputSchema.properties, `${tool.name} says which inputs it takes`);
    assert.ok(tool.description, `${tool.name} says what it does`);
  }
  assert.deepEqual(Object.keys(result.tools[0].inputSchema.properties).sort(), ['html', 'path', 'url']);
  assert.deepEqual(Object.keys(result.tools[1].inputSchema.properties).sort(), ['html', 'path']);
});

test('check_page checks a file, and the card-otp sample scores under 50 with paste-blocked', async (t) => {
  const srv = startServer(t);
  const { result } = await srv.request('tools/call', {
    name: 'check_page',
    arguments: { path: 'web/samples/card-otp.html' },
  });

  assert.ok(!result.isError, result.content[0].text);
  const text = result.content[0].text;
  assert.match(text, /^Score \d+\/100 · \S+ · \d+ blockers?/, 'the text starts with the score, grade and blockers');

  const data = result.structuredContent;
  assert.ok(data.score < 50, `the sample scores ${data.score}, under 50`);
  assert.equal(typeof data.grade, 'string');
  assert.ok(data.blockers > 0, 'the sample has blockers');
  assert.equal(data.empty, false);

  const paste = data.issues.find(issue => issue.id === 'paste-blocked');
  assert.ok(paste, 'paste-blocked is one of the issues');
  assert.equal(typeof paste.impact, 'string');
  assert.equal(typeof paste.blocks, 'boolean');
  assert.ok(paste.title);
  assert.ok(paste.places.length > 0 && paste.places.length <= 3, 'each issue shows at most 3 places');
  assert.match(paste.places[0], /^<input/, 'a place is the element\'s snippet');
  assert.ok(text.includes('[paste-blocked]'), 'the text lists the issue id');
  assert.match(text, /Stops: Blind people using screen readers/, 'the text names who it stops');

  for (const issue of data.issues) assert.ok(issue.places.length <= 3, `${issue.id} shows at most 3 places`);
});

// A small page whose only text field has no label: what an assistant writes before it checks.
const UNLABELLED_PAGE = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Sign in</title></head>
<body>
<form>
<input type="email" name="email">
<button type="submit">Continue</button>
</form>
</body>
</html>`;

test('fix_page gives an unlabelled input a label, and says which fixes need a person', async (t) => {
  const srv = startServer(t);
  const { result } = await srv.request('tools/call', {
    name: 'fix_page',
    arguments: { html: UNLABELLED_PAGE },
  });

  assert.ok(!result.isError, result.content[0].text);
  const fixed = result.content[0].text;
  assert.match(fixed, /^<!DOCTYPE html>/, 'the first block is the fixed HTML');
  assert.match(fixed, /<label|aria-label=/, 'the field now has a label or an aria-label');
  assert.ok(fixed.includes('name="email"'), 'the field itself is still there');

  const summary = result.content.slice(1).map(block => block.text).join('\n');
  assert.match(summary, /^Fixed 2 issues in 2 places\./, 'the summary says what was fixed');
  assert.match(summary, /- input-purpose-missing: 1 place/, 'the fixes that needed no person are listed');
  assert.match(summary, /Needs a person to check \(1 fix\):/, 'the fix that needs a person is listed');
  assert.match(summary, /- label: 1 place — Check that the label says what to enter\./);
});

test('check_page with no input is a tool error, not a JSON-RPC error', async (t) => {
  const srv = startServer(t);

  const { result } = await srv.request('tools/call', { name: 'check_page', arguments: {} });
  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /Give one of html, path or url/);

  const two = await srv.request('tools/call', { name: 'check_page', arguments: { html: '<p>a</p>', path: 'web/index.html' } });
  assert.equal(two.result.isError, true, 'two inputs is an error too');
  assert.match(two.result.content[0].text, /Give only one of html, path or url/);

  const missing = await srv.request('tools/call', { name: 'check_page', arguments: { path: 'web/not-here.html' } });
  assert.equal(missing.result.isError, true, 'a file that does not exist is a tool error');
  assert.match(missing.result.content[0].text, /Could not read web\/not-here\.html/);
});

test('an unknown method is error -32601, and a line that is not JSON is -32700 with id null', async (t) => {
  const srv = startServer(t);

  const unknown = await srv.request('page/check', {});
  assert.equal(unknown.error.code, -32601);
  assert.equal(unknown.result, undefined);

  srv.write('{not json at all');
  const broken = await srv.next();
  assert.equal(broken.id, null);
  assert.equal(broken.error.code, -32700);

  // The server is still there afterwards.
  const ping = await srv.request('ping', {});
  assert.deepEqual(ping.result, {});
});
