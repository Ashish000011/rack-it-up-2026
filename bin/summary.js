// A short Markdown summary of a Pahunch run, for GitHub's job summary ($GITHUB_STEP_SUMMARY).
// Pure: `pages` is the same list the SARIF log is built from.

const ORDER = ['critical', 'serious', 'moderate', 'minor'];
const TOP_ISSUES = 5;

// pages: [{ uri, score, grade, blockers, issues: [{ id, title, impact, blocks, nodes }] }]
export function summaryMarkdown(pages = []) {
  const lines = ['## Pahunch accessibility check', ''];
  if (!pages.length) return `${lines.join('\n')}No pages were checked.\n`;

  lines.push('| File | Score | Grade | Blockers | Issues |');
  lines.push('|---|---|---|---|---|');
  for (const p of pages) {
    lines.push(`| ${code(p.uri)} | ${p.score}/100 | ${cell(p.grade)} | ${p.blockers} | ${p.issues.length} |`);
  }
  lines.push('');

  const top = topIssues(pages);
  if (!top.length) {
    lines.push('No issues found.', '');
    return lines.join('\n');
  }
  lines.push('### Top issues', '');
  lines.push('| Issue | Level | Places |');
  lines.push('|---|---|---|');
  for (const t of top) {
    lines.push(`| ${cell(t.title)} | ${t.impact}${t.blocks ? ', blocker' : ''} | ${t.places} |`);
  }
  lines.push('');
  return lines.join('\n');
}

// The issues that come up most often, worst first, with the number of places they affect.
function topIssues(pages) {
  const map = new Map();
  for (const page of pages) {
    for (const issue of page.issues) {
      const e = map.get(issue.id) || { title: issue.title, impact: issue.impact, blocks: false, places: 0 };
      e.places += Math.max(1, issue.nodes.length);
      e.blocks = e.blocks || Boolean(issue.blocks);
      if (ORDER.indexOf(issue.impact) < ORDER.indexOf(e.impact)) e.impact = issue.impact;
      map.set(issue.id, e);
    }
  }
  return [...map.values()]
    .sort((a, b) => (b.blocks - a.blocks) || (ORDER.indexOf(a.impact) - ORDER.indexOf(b.impact)) || (b.places - a.places))
    .slice(0, TOP_ISSUES);
}

const code = s => `\`${String(s).replace(/`/g, '')}\``;
const cell = s => String(s).replace(/\|/g, '\\|');
