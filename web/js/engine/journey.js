// A journey is several pages a person has to get through in order, such as the steps of
// opening a bank account. One blocked step blocks the whole journey, however good the other
// steps are, so the journey map shows, for each group of people, the first step that stops them.
import { WHO } from './refs.js';

export const GROUPS = Object.keys(WHO);

// `steps` is [{ name, result }], where `result` is what audit() returned for that page.
export function journeyMap(steps) {
  const groups = GROUPS.map(key => {
    for (const [i, s] of steps.entries()) {
      const issue = s.result.issues.find(x => x.blocks && x.who.includes(key));
      if (issue) return { key, label: WHO[key], stoppedAt: i, by: issue.title };
    }
    return { key, label: WHO[key], stoppedAt: -1, by: '' };
  });
  return {
    steps: steps.map(s => ({
      name: s.name, score: s.result.score, grade: s.result.grade, blockers: s.result.blockers, empty: Boolean(s.result.empty),
    })),
    groups,
    finish: groups.filter(g => g.stoppedAt < 0).length,
  };
}

// "1 of 6 groups of people can finish this journey."
export function finishLine(map) {
  return `${map.finish} of ${map.groups.length} groups of people can finish this journey.`;
}

// The journey map as plain text, for the command line.
export function journeyText(map, after = null) {
  const width = Math.max(...map.steps.map(s => s.name.length));
  const lines = [`Journey: ${map.steps.length} steps`];
  map.steps.forEach((s, i) => {
    const a = after && after.steps[i];
    const score = s.empty ? 'nothing to check' : `${s.score}/100 ${s.grade}${a ? ` -> ${a.score}/100 ${a.grade} after auto-fix` : ''}`;
    lines.push(`  ${i + 1}. ${s.name.padEnd(width)}  ${score}`);
  });
  lines.push('', `Who can finish: ${finishLine(map)}`);
  for (const g of map.groups) {
    lines.push(g.stoppedAt < 0
      ? `  ✔ ${g.label}: can finish`
      : `  ✖ ${g.label}: stopped at step ${g.stoppedAt + 1} (${map.steps[g.stoppedAt].name}) by "${g.by}"`);
  }
  if (after) lines.push('', `After auto-fix: ${finishLine(after)}`);
  return lines.join('\n');
}
