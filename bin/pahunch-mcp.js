#!/usr/bin/env node
// Pahunch as a Model Context Protocol server, so an AI coding assistant can check the page it is
// writing and fix what it can while it writes. Messages are newline-delimited JSON-RPC 2.0 on
// stdin and stdout; stdout carries those messages and nothing else, so log to stderr if you must.
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { auditHtml, fixHtml } from '../lib/node.js';
import { WHO } from '../web/js/engine/refs.js';
import { loadPage } from './load.js';

const VERSION = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;

// The protocol versions this server speaks, newest first. A client asking for any other version
// is answered with the newest, which is what the specification tells a server to do.
const PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const LATEST = PROTOCOLS[0];

// How many of an issue's places the assistant is shown: enough to find the element, not so many
// that a page with fifty unlabelled fields floods the context window.
const MAX_PLACES = 3;

const htmlInput = one => ({ type: 'string', description: `The page source to work on. Give exactly one of ${one}.` });
const pathInput = one => ({ type: 'string', description: `An HTML file to read, relative to the working directory. Give exactly one of ${one}.` });

const TOOLS = [
  {
    name: 'check_page',
    description: 'Check one page for accessibility barriers: missing labels, blocked pasting, a timed logout and the rest of Pahunch\'s checks for India\'s KYC, payment and government pages. Returns the score, the grade, the number of blockers and each issue with who it stops and up to 3 places.',
    inputSchema: {
      type: 'object',
      properties: {
        html: htmlInput('html, path or url'),
        path: pathInput('html, path or url'),
        url: { type: 'string', description: 'An http or https page to fetch and check. Give exactly one of html, path or url.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'fix_page',
    description: 'Fix the accessibility barriers on one page and return the fixed HTML, with a list of what was fixed and which fixes need a person to check the wording. Nothing is written to disk: write the returned HTML yourself. Give exactly one of html or path.',
    inputSchema: {
      type: 'object',
      properties: { html: htmlInput('html or path'), path: pathInput('html or path') },
      additionalProperties: false,
    },
  },
];

const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const oneLine = s => String(s || '').replace(/\s+/g, ' ').trim();

// The page to work on: exactly one of html, path or url, and for fix_page no URL, because a page
// fetched from the web cannot be written back where it came from.
async function pageOf(args, { url: allowUrl }) {
  const one = allowUrl ? 'html, path or url' : 'html or path';
  const given = ['html', 'path', 'url'].filter(key => args[key] !== undefined && args[key] !== null);
  if (given.length !== 1) {
    throw new Error(given.length ? `Give only one of ${one}.` : `Give one of ${one}: the page to work on.`);
  }
  const key = given[0];
  const value = args[key];
  if (typeof value !== 'string' || !value.trim()) throw new Error(`"${key}" must be a non-empty string.`);

  if (key === 'html') return { html: value };
  if (key === 'path') {
    try {
      return { html: await readFile(value, 'utf8') };
    } catch (err) {
      throw new Error(`Could not read ${value}: ${err.message}`);
    }
  }
  if (!allowUrl) throw new Error('fix_page takes html or path, not url: a page fetched from the web cannot be written back, so pass the HTML you are working on.');
  if (!/^https?:\/\//i.test(value)) throw new Error('url must start with http:// or https://.');
  return loadPage(value);
}

function checkText(result) {
  if (result.empty) {
    return 'Nothing to check: the page has no text or controls. It probably builds itself with JavaScript, which Pahunch never runs.';
  }
  const lines = [`Score ${result.score}/100 · ${result.grade} · ${count(result.blockers, 'blocker')} · ${count(result.issues.length, 'issue')}`];
  for (const issue of result.issues) {
    lines.push('');
    lines.push(`${issue.blocks ? '✖' : '•'} [${issue.id}] ${issue.impact}, ${issue.blocks ? 'blocks' : 'does not block'}: ${issue.title}`);
    const who = (issue.who || []).map(key => WHO[key] || key);
    if (who.length) lines.push(`  Stops: ${who.join('; ')}`);
    for (const node of issue.nodes.slice(0, MAX_PLACES)) lines.push(`  ${oneLine(node.snippet)}`);
    if (issue.nodes.length > MAX_PLACES) lines.push(`  …and ${count(issue.nodes.length - MAX_PLACES, 'more place')}`);
  }
  return lines.join('\n');
}

async function checkPage(args) {
  const page = await pageOf(args, { url: true });
  const result = await auditHtml(page.html, page.url ? { url: page.url } : {});
  return {
    content: [{ type: 'text', text: checkText(result) }],
    structuredContent: {
      score: result.score,
      grade: result.grade,
      blockers: result.blockers,
      empty: result.empty,
      issues: result.issues.map(issue => ({
        id: issue.id,
        impact: issue.impact,
        blocks: Boolean(issue.blocks),
        title: issue.title,
        places: issue.nodes.slice(0, MAX_PLACES).map(node => oneLine(node.snippet)),
      })),
    },
  };
}

function fixText(result, applied) {
  if (result.empty) return 'Nothing to check: the page has no text or controls, so there was nothing to fix.';

  const byIssue = new Map();
  for (const entry of applied) {
    const item = byIssue.get(entry.issue) || { id: entry.issue, places: 0, needsInput: false, notes: [] };
    item.places++;
    item.needsInput = item.needsInput || entry.needsInput;
    if (entry.note && !item.notes.includes(entry.note)) item.notes.push(entry.note);
    byIssue.set(entry.issue, item);
  }
  const fixed = [...byIssue.values()];
  const auto = fixed.filter(item => !item.needsInput);
  const check = fixed.filter(item => item.needsInput);

  const lines = fixed.length
    ? [`Fixed ${count(fixed.length, 'issue')} in ${count(applied.length, 'place')}.`]
    : [`Nothing was fixed automatically: none of the ${count(result.issues.length, 'issue')} on this page has a fix Pahunch can make on its own.`];

  if (auto.length) {
    lines.push('', 'Fixed for you:');
    for (const item of auto) lines.push(`- ${item.id}: ${count(item.places, 'place')}`);
  }
  if (check.length) {
    lines.push('', `Needs a person to check (${count(check.length, 'fix', 'fixes')}):`);
    for (const item of check) {
      lines.push(`- ${item.id}: ${count(item.places, 'place')}${item.notes.length ? ` — ${item.notes.join(' ')}` : ''}`);
    }
  }
  const manual = result.issues.filter(issue => !byIssue.has(issue.id)).map(issue => issue.id);
  if (manual.length) lines.push('', `Not fixed automatically: ${manual.join(', ')}`);
  return lines.join('\n');
}

async function fixPage(args) {
  const page = await pageOf(args, { url: false });
  const result = await auditHtml(page.html);
  const fixed = fixHtml(page.html, result.issues);
  // The fixed HTML first, on its own, so the assistant can write it out as it is; then what changed.
  return { content: [{ type: 'text', text: fixed.html }, { type: 'text', text: fixText(result, fixed.applied) }] };
}

const RUN = { check_page: checkPage, fix_page: fixPage };

function send(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}
const reply = (id, result) => send({ jsonrpc: '2.0', id, result });
const fail = (id, code, message) => send({ jsonrpc: '2.0', id, error: { code, message } });

// A tool that fails is a result with isError, not a JSON-RPC error, so the assistant sees the
// plain message and can try again.
const toolError = text => ({ content: [{ type: 'text', text }], isError: true });

function protocolOf(params) {
  const asked = params && typeof params.protocolVersion === 'string' ? params.protocolVersion : '';
  return PROTOCOLS.includes(asked) ? asked : LATEST;
}

async function callTool(params) {
  const name = params && params.name;
  if (!name) return toolError('Give the name of a tool: check_page or fix_page.');
  if (!Object.hasOwn(RUN, name)) return toolError(`There is no tool called "${name}". The tools are check_page and fix_page.`);
  const args = params.arguments && typeof params.arguments === 'object' && !Array.isArray(params.arguments) ? params.arguments : {};
  try {
    return await RUN[name](args);
  } catch (err) {
    return toolError(err && err.message ? err.message : String(err));
  }
}

async function handle(message) {
  if (!message || typeof message !== 'object' || Array.isArray(message)) {
    fail(null, -32600, 'Invalid Request: a message must be a JSON object.');
    return;
  }
  // A notification has no id and gets no reply: notifications/initialized is the usual one.
  if (!Object.hasOwn(message, 'id')) return;
  const { id, method } = message;
  if (typeof method !== 'string') {
    fail(id, -32600, 'Invalid Request: no method.');
    return;
  }
  try {
    switch (method) {
      case 'initialize':
        reply(id, {
          protocolVersion: protocolOf(message.params),
          capabilities: { tools: {} },
          serverInfo: { name: 'pahunch', version: VERSION },
        });
        break;
      case 'ping':
        reply(id, {});
        break;
      case 'tools/list':
        reply(id, { tools: TOOLS });
        break;
      case 'tools/call':
        reply(id, await callTool(message.params));
        break;
      default:
        fail(id, -32601, `Method not found: ${method}`);
    }
  } catch (err) {
    fail(id, -32603, `Internal error: ${err && err.message ? err.message : err}`);
  }
}

const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
input.on('line', line => {
  if (!line.trim()) return;
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    fail(null, -32700, 'Parse error: each line must be one JSON-RPC message.');
    return;
  }
  handle(message).catch(err => process.stderr.write(`pahunch-mcp: ${err && err.stack ? err.stack : err}\n`));
});
