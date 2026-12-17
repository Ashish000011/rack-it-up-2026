// A SARIF 2.1.0 log of a Pahunch run, so the issues show up in GitHub's Security tab and as
// annotations on a pull request. Everything here is pure: hand `toSarif` the checked pages and
// it returns the log, which keeps it easy to test without a browser or a file.

import { WHO } from '../web/js/engine/refs.js';

export const SARIF_VERSION = '2.1.0';
export const SARIF_SCHEMA = 'https://json.schemastore.org/sarif-2.1.0.json';
export const TOOL_NAME = 'Pahunch';
export const INFORMATION_URI = 'https://github.com/Ashish000011/rack-it-up-2026';

// GitHub's levels: critical and serious are errors, moderate a warning, minor a note.
const LEVEL = { critical: 'error', serious: 'error', moderate: 'warning', minor: 'note' };

// Anything that stops someone completely is an error, whatever its level says.
export function levelOf(issue) {
  if (issue.blocks) return 'error';
  return LEVEL[issue.impact] || 'warning';
}

// What a developer reads on the pull request: what is wrong, and who it stops, in plain words.
export function messageOf(issue) {
  const who = (issue.who || []).map(key => WHO[key] || key);
  return who.length ? `${issue.title}. Stops: ${who.join('; ')}.` : issue.title;
}

// `pages` is [{ uri, source, issues }]: the file's path as SARIF should show it (or the URL),
// the page's own text, and the issues Pahunch found in it. Returns the SARIF log object.
export function toSarif(pages = []) {
  const rules = [];
  const ruleIndex = new Map();
  const results = [];

  for (const page of pages) {
    for (const issue of page.issues || []) {
      if (!ruleIndex.has(issue.id)) {
        ruleIndex.set(issue.id, rules.length);
        rules.push(ruleOf(issue));
      }
      // One result per place, so each element gets its own annotation on the pull request.
      for (const node of issue.nodes && issue.nodes.length ? issue.nodes : [{}]) {
        results.push({
          ruleId: issue.id,
          ruleIndex: ruleIndex.get(issue.id),
          level: levelOf(issue),
          message: { text: messageOf(issue) },
          locations: [{
            physicalLocation: {
              artifactLocation: { uri: page.uri },
              region: { startLine: startLineOf(page.source, node.snippet, node.text) },
            },
          }],
        });
      }
    }
  }

  return {
    $schema: SARIF_SCHEMA,
    version: SARIF_VERSION,
    runs: [{
      tool: { driver: { name: TOOL_NAME, informationUri: INFORMATION_URI, rules } },
      results,
    }],
  };
}

function ruleOf(issue) {
  const rule = {
    id: issue.id,
    shortDescription: { text: issue.title },
    fullDescription: { text: issue.why },
    help: { text: issue.fix },
  };
  const wcag = (issue.wcag || [])[0];
  if (wcag && wcag.url) rule.helpUri = wcag.url;
  return rule;
}

// The line where the element's start tag begins in the page's source, best effort: 1 when it
// can't be found, as on a page that builds itself with JavaScript or an attribute Pahunch
// rewrote while sanitizing.
//   snippet: the author's opening tag, such as `<input type="text" name="mobile">`
//   text:    a few of the element's own words, to tell one <p> from another
export function startLineOf(source = '', snippet = '', text = '') {
  if (!source) return 1;
  const tag = (/^<\s*([\w-]+)/.exec(snippet) || [])[1] || '';

  // The opening tag as the author wrote it, then shorter prefixes of it: a snippet cut short,
  // or one with an attribute the sanitizer rewrote, still lands on the right line.
  if (/^<\s*[\w-]+\s/.test(snippet)) {
    for (const probe of prefixesOf(snippet)) {
      const at = source.indexOf(probe);
      if (at !== -1) return lineAt(source, at);
    }
  }

  // A bare `<p>` or `<h2>` says nothing on its own, but the element's words do: find them and
  // walk back to the start tag that holds them.
  if (tag && text) {
    const at = source.indexOf(text);
    if (at !== -1) {
      const start = lastTagBefore(source, tag, at);
      if (start !== -1) return lineAt(source, start);
    }
  }

  if (tag) {
    const at = source.search(new RegExp(`<${tag}(?=[\\s>/])`, 'i'));
    if (at !== -1) return lineAt(source, at);
  }
  return 1;
}

// A few of the element's own words, to tell one <p> from another when its opening tag is bare.
// The first line only, so the words still appear exactly as the author wrote them.
export function elementText(el) {
  const text = ((el && el.textContent) || '').trimStart().split('\n')[0].trim();
  return text.slice(0, 60);
}

// The snippet, then the same tag cut back one attribute at a time, longest first.
function prefixesOf(snippet) {
  const s = snippet.replace(/…$/, '');
  const firstSpace = s.indexOf(' ');
  const out = [s];
  if (firstSpace === -1) return out;
  for (let i = s.lastIndexOf(' '); i > firstSpace; i = s.lastIndexOf(' ', i - 1)) out.push(s.slice(0, i));
  return out;
}

// The start of the nearest <tag before `at`, so <pre> is not mistaken for <p>.
function lastTagBefore(source, tag, at) {
  const re = new RegExp(`<${tag}(?=[\\s>/])`, 'gi');
  let found = -1;
  for (let m = re.exec(source); m && m.index < at; m = re.exec(source)) found = m.index;
  return found;
}

function lineAt(source, index) {
  let line = 1;
  for (let i = 0; i < index; i++) if (source[i] === '\n') line++;
  return line;
}
