// Run Pahunch in Node with jsdom: used by the tests and the command-line tool.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { JSDOM, VirtualConsole } from 'jsdom';
import { sanitizeDocument } from '../web/js/engine/dom.js';
import { audit } from '../web/js/engine/audit.js';
import { applyFixes } from '../web/js/engine/fixes.js';

const require = createRequire(import.meta.url);
const AXE_SOURCE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

// jsdom doesn't implement layout, so axe-core's contrast and target-size checks are skipped
// here; they run in the browser. Keep jsdom's "not implemented" noise out of the output.
function quietConsole() {
  const vc = new VirtualConsole();
  vc.on('jsdomError', () => {});
  return vc;
}

export async function auditHtml(html, { url = 'https://pahunch.invalid/page.html', axe = true } = {}) {
  const dom = new JSDOM(html, { url, runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: quietConsole() });
  const doc = dom.window.document;
  sanitizeDocument(doc);
  if (axe) dom.window.eval(AXE_SOURCE);
  const result = await audit({ doc, source: html, axe: axe ? dom.window.axe : null, url });
  Object.defineProperty(result, 'dom', { value: dom, enumerable: false });
  return result;
}

export function fixHtml(html, issues) {
  const dom = new JSDOM(html, { virtualConsole: quietConsole() });
  const applied = applyFixes(dom.window.document, issues);
  return { html: dom.serialize(), applied };
}
