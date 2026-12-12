// Runs the India rule pack and axe-core on a page and scores the result.
import { runIndiaRules, KYC_RE } from './rules.js';
import { fromAxe, AXE_TAGS } from './axe-map.js';
import { allText } from './dom.js';
import { WHO } from './refs.js';

export const IMPACTS = ['critical', 'serious', 'moderate', 'minor'];
const WEIGHT = { critical: 12, serious: 7, moderate: 3, minor: 1 };

// `doc` is the page to check (sanitized for the browser preview, or a jsdom document).
// `axe` is the axe-core object loaded in that document's window, if available.
export async function audit({ doc, source = '', axe = null, url = '' } = {}) {
  const text = allText(doc);
  const ctx = { doc, source, url, text, kyc: KYC_RE.test(text), errors: [] };
  const india = runIndiaRules(ctx);
  let generic = [];
  if (axe) {
    try {
      const res = await axe.run(doc, { runOnly: { type: 'tag', values: AXE_TAGS }, resultTypes: ['violations'], iframes: false });
      generic = res.violations.map(v => fromAxe(v, doc));
    } catch (err) {
      ctx.errors.push(`axe-core: ${(err && err.message) || err}`);
    }
  }
  const issues = merge(india, generic).sort(compareIssues);
  const score = scoreOf(issues);
  const empty = isEmpty(doc, text);
  const blockers = issues.filter(i => i.blocks).length;
  return {
    issues,
    score,
    grade: gradeOf(score, blockers),
    blockers,
    counts: Object.fromEntries(IMPACTS.map(k => [k, issues.filter(i => i.impact === k).length])),
    who: whoSummary(issues),
    kyc: ctx.kyc,
    empty,
    checks: { india: true, axe: Boolean(axe) && !ctx.errors.some(e => e.startsWith('axe-core')) },
    errors: ctx.errors,
  };
}

// A page with almost no text and nothing to press or fill in: usually a page that builds itself
// with JavaScript, fetched as the empty shell it starts as (scripts never run in Pahunch). It
// scores 100 only because there is nothing to check, so the result says it's empty.
const CONTROLS = 'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="link"], [onclick], [tabindex]';
function isEmpty(doc, text) {
  const root = doc.body || doc.documentElement;
  if (!root) return true;
  return text.trim().length < 20 && !root.querySelector(CONTROLS);
}

// Drop an axe-core issue when an India rule that covers that axe-core rule already reports
// the same elements.
function merge(india, generic) {
  const covered = new Map();
  for (const issue of india) {
    for (const axeId of issue.covers || []) {
      if (!covered.has(axeId)) covered.set(axeId, new Set());
      issue.nodes.forEach(n => covered.get(axeId).add(n.path));
    }
  }
  const kept = generic.filter(g => !(covered.has(g.id) && g.nodes.length && g.nodes.every(n => n.path && covered.get(g.id).has(n.path))));
  return [...india, ...kept];
}

function compareIssues(a, b) {
  return (b.blocks - a.blocks) || (IMPACTS.indexOf(a.impact) - IMPACTS.indexOf(b.impact)) || (b.nodes.length - a.nodes.length);
}

// 100 minus a penalty for each issue, weighted by impact and by how many elements it affects.
// A page with a blocker can't score above 49: someone can't finish the journey.
export function scoreOf(issues) {
  let penalty = 0;
  for (const i of issues) {
    const w = WEIGHT[i.impact] ?? 3;
    const n = Math.max(1, i.nodes.length);
    penalty += w * Math.min(2.5, 1 + 0.25 * (n - 1)) * (i.certainty === 'likely' ? 0.6 : 1);
  }
  let score = Math.max(0, Math.round(100 - penalty));
  if (issues.some(i => i.blocks)) score = Math.min(score, 49);
  return score;
}

export function gradeOf(score, blockers = 0) {
  if (blockers) return 'Blocked';
  if (score >= 90) return 'Good';
  if (score >= 70) return 'Needs work';
  return 'Hard to use';
}

export function whoSummary(issues) {
  const map = new Map();
  for (const issue of issues) {
    for (const key of issue.who) {
      const e = map.get(key) || { key, label: WHO[key] || key, issues: 0, blockers: 0 };
      e.issues++;
      if (issue.blocks) e.blockers++;
      map.set(key, e);
    }
  }
  return [...map.values()].sort((a, b) => (b.blockers - a.blockers) || (b.issues - a.issues));
}
