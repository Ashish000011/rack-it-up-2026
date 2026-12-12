// What a screen reader says, top to bottom: a simplified model of NVDA or TalkBack reading a
// page, with the role, name and state of each control and the language voice used for each part.
import { textOf, nameOf, roleOf, headingLevel, selfHidden, tagOf, INLINE_TAGS } from './a11y.js';
import { dominantScript, effectiveLang, langFits, primaryLang } from './scripts.js';
import { cssPath, resolvePath } from './dom.js';
import { clickOnly, silentRupee } from './rules.js';

const SPOKEN = new Set(['heading', 'link', 'button', 'textbox', 'password', 'searchbox', 'checkbox', 'radio', 'combobox', 'img', 'file', 'slider', 'switch', 'tab', 'menuitem', 'spinbutton']);
const PAGE_LEVEL = new Set(['HTML', 'BODY', 'MAIN', 'FORM', 'HEAD']);
export const LANG_NAMES = { en: 'English', hi: 'Hindi', mr: 'Marathi', bn: 'Bengali', ta: 'Tamil', te: 'Telugu', kn: 'Kannada', ml: 'Malayalam', gu: 'Gujarati', pa: 'Punjabi', or: 'Odia', ur: 'Urdu', as: 'Assamese', ne: 'Nepali', sa: 'Sanskrit' };
const langName = code => LANG_NAMES[code] || code;

function fileName(url) {
  if (!url) return 'unlabelled';
  if (/^data:/i.test(url)) return 'unlabelled graphic';
  return url.split(/[?#]/)[0].split('/').filter(Boolean).pop() || 'unlabelled';
}

export function readPage(doc, issues = []) {
  const flagged = new Map();
  for (const issue of issues) {
    for (const node of issue.nodes) {
      const el = node.el && node.el.ownerDocument === doc ? node.el : resolvePath(doc, node.path);
      if (!el || PAGE_LEVEL.has(tagOf(el))) continue;
      if (!flagged.has(el)) flagged.set(el, new Set());
      flagged.get(el).add(issue.title);
    }
  }
  const issuesFor = el => {
    const out = new Set();
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) for (const t of flagged.get(n) || []) out.add(t);
    return [...out];
  };

  const items = [];
  let buf = [];

  const make = (el, kind, say, extra = {}) => {
    const lang = primaryLang(effectiveLang(el));
    const ds = dominantScript(say, 2);
    const wrong = Boolean(ds) && !langFits(lang, ds.script);
    const voice = lang ? langName(lang) : 'the default English';
    return {
      kind,
      say: say.replace(/\s+/g, ' ').trim(),
      lang: lang || 'en',
      path: cssPath(el),
      problem: extra.problem || (wrong ? 'wrong-voice' : null),
      hint: extra.hint || (wrong ? `${ds.script.label} text, but the page doesn't mark it as ${ds.script.label}, so ${voice} speech reads it.` : ''),
      issues: issuesFor(el),
    };
  };

  const flush = () => {
    if (!buf.length) return;
    const groups = [];
    for (const n of buf) {
      const el = n.parentElement;
      const lang = primaryLang(effectiveLang(el));
      const last = groups[groups.length - 1];
      if (last && (last.lang === lang || !n.nodeValue.trim())) last.text += n.nodeValue;
      else groups.push({ el, lang, text: n.nodeValue });
    }
    buf = [];
    for (const g of groups) if (g.text.trim()) items.push(make(g.el, 'text', g.text));
  };

  const control = (el, role) => {
    const { name, source } = nameOf(el);
    const required = el.hasAttribute('required') || el.getAttribute('aria-required') === 'true';
    let say;
    let problem = null;
    let hint = '';
    const missing = text => { problem = 'unlabelled'; hint = text; };
    switch (role) {
      case 'heading':
        say = `Heading level ${headingLevel(el)}, ${name}`;
        break;
      case 'link':
        say = name ? `Link, ${name}` : `Link, ${fileName(el.getAttribute('href'))}`;
        if (!name) missing('The link has no text, so the screen reader reads its address.');
        break;
      case 'button':
        say = name ? `Button, ${name}` : 'Button';
        if (!name) missing('The button has no name, so nobody can tell what it does.');
        break;
      case 'img':
        say = name ? `Image, ${name}` : `Image, ${fileName(el.getAttribute('src'))}`;
        if (!name) missing('No alt text, so the screen reader reads the file name.');
        break;
      case 'combobox': {
        const opt = el.querySelector('option[selected]') || el.querySelector('option');
        say = `${name}, combo box${opt ? `, ${textOf(opt).trim()}` : ''}`;
        if (!name) missing('The dropdown has no label.');
        break;
      }
      case 'checkbox': case 'radio': case 'switch': {
        const kind = { checkbox: 'check box', radio: 'radio button', switch: 'switch' }[role];
        const on = el.checked || el.getAttribute('aria-checked') === 'true';
        say = `${name}, ${kind}, ${on ? 'checked' : 'not checked'}`;
        if (!name) missing('No label, so nobody can tell what this choice is.');
        break;
      }
      case 'file':
        say = `${name}, button, choose file`;
        if (!name) missing('The upload button has no label.');
        break;
      default: {
        const kind = role === 'password' ? 'password, edit text' : 'edit text';
        say = name ? `${name}, ${kind}${required ? ', required' : ''}` : `${kind[0].toUpperCase()}${kind.slice(1)}, blank`;
        if (!name) missing('No label, so a blind user can\'t tell what to type.');
        else if (source === 'placeholder') hint = 'Its only label is the placeholder text, which disappears once you type.';
      }
    }
    return make(el, 'control', say.replace(/^,\s*/, ''), { problem, hint });
  };

  const visit = el => {
    for (const n of el.childNodes) {
      if (n.nodeType === 3) {
        if (n.nodeValue.trim() || buf.length) buf.push(n);
        continue;
      }
      if (n.nodeType !== 1) continue;
      if (silentRupee(n)) {
        flush();
        items.push({ kind: 'silent', say: '', lang: 'en', path: cssPath(n), problem: 'silent', hint: 'The ₹ symbol here is an icon with no text, so the screen reader says nothing.', issues: issuesFor(n) });
        continue;
      }
      if (selfHidden(n)) continue;
      const tag = tagOf(n);
      const role = roleOf(n);
      if (role === 'presentation' || role === 'none') {
        if (tag !== 'IMG') visit(n);
        continue;
      }
      if (SPOKEN.has(role)) {
        flush();
        items.push(control(n, role));
        continue;
      }
      if (clickOnly(n)) {
        flush();
        items.push(make(n, 'text', textOf(n).trim() || '(nothing)', { problem: 'no-keyboard', hint: 'Looks like a button, but a screen reader reads it as plain text and the keyboard can\'t reach it.' }));
        continue;
      }
      const inline = INLINE_TAGS.has(tag);
      if (!inline) flush();
      visit(n);
      if (!inline) flush();
    }
  };

  visit(doc.body || doc.documentElement);
  flush();
  return items;
}
