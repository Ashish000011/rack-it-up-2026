// Loading the page to check: the text of an HTML file, or of a URL fetched over http or https.
// The command-line tool and the MCP server both read pages this way, so a page checked in a
// terminal and the same page checked by an AI assistant are fetched exactly alike.
import { readFile } from 'node:fs/promises';

// `target` is an http or https URL, or a file path relative to the working directory.
// Returns { html, url }: the page's text, and the URL it came from, or undefined for a file.
export async function loadPage(target) {
  if (/^https?:\/\//i.test(target)) {
    const res = await fetch(target, { headers: { 'user-agent': 'Pahunch accessibility checker' } });
    if (!res.ok) throw new Error(`${target} answered ${res.status}`);
    return { html: await res.text(), url: res.url || target };
  }
  return { html: await readFile(target, 'utf8'), url: undefined };
}
