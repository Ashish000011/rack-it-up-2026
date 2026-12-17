// AI naming: for images, icon-only controls and form fields that auto-fix could only guess a
// name for, collect what an AI model needs to write the name (the image, the text around it and
// any hints in the markup), then check every answer with Pahunch's own rules before using it.
// The browser side (drawing images, calling the AI service) lives in ../ai.js.
import { tagOf, INLINE_TAGS } from './a11y.js';
import { dominantScript, primaryLang, effectiveLang, langFits } from './scripts.js';
import { excerpt } from './dom.js';

// The fixes AI can improve, and the kind of element each one names.
const AI_ISSUES = new Set(['image-alt', 'input-image-alt', 'button-name', 'link-name', 'label', 'select-name']);
export const AI_MAX = 24;

const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
const squash = s => String(s ?? '').replace(/\s+/g, ' ').trim();

// Fixes whose name was a guess: marked to check, or worded from icon class names.
// A radio button's or checkbox's name is the option written next to it ("Yes", "Rented"), not a
// question the AI can answer from the page around it, and a file picker or slider isn't a text
// box, list or text area: those keep auto-fix's guess for a person to check.
const NOT_FOR_AI = /^(?:radio|checkbox|file|range|color|hidden)$/i;

export function aiCandidates(applied) {
  return applied.filter(a => AI_ISSUES.has(a.issue) && a.el && a.el.isConnected
    && !(tagOf(a.el) === 'INPUT' && NOT_FOR_AI.test(a.el.getAttribute('type') || ''))
    && (a.needsInput || /check the wording/i.test(a.note || '')));
}

export function kindOf(el) {
  const tag = tagOf(el);
  if (tag === 'IMG') return 'img';
  if (tag === 'INPUT') return (el.getAttribute('type') || '').toLowerCase() === 'image' ? 'image-button' : 'field';
  if (tag === 'SELECT' || tag === 'TEXTAREA') return 'field';
  if (tag === 'A') return 'link';
  return 'button';
}

// What a form field's own code says about it: the attributes a developer chose, and a list's
// options. Not its aria-label: that is auto-fix's guess, which the AI is asked to replace.
const FIELD_ATTRS = ['type', 'name', 'id', 'placeholder', 'autocomplete', 'inputmode', 'maxlength', 'pattern'];

export function fieldHintsOf(el) {
  const hints = [];
  for (const a of FIELD_ATTRS) {
    const v = squash(a === 'id' && /^ph-(field|label)/.test(el.id) ? '' : el.getAttribute(a));
    if (v) hints.push(`${a}: ${v.slice(0, 60)}`);
  }
  // Boxes side by side, such as day, month and year, share one line of words: only their
  // order tells them apart.
  const row = el.parentElement ? [...el.parentElement.children].filter(isBox) : [];
  if (row.length >= 2 && row.length <= 6 && row.includes(el)) hints.push(`position: box ${row.indexOf(el) + 1} of ${row.length} side by side`);
  if (tagOf(el) === 'SELECT') {
    const options = [...el.querySelectorAll('option')].map(o => squash(o.textContent)).filter(Boolean).slice(0, 12);
    if (options.length) hints.push(`options: ${options.join(' | ')}`);
  } else if (tagOf(el) === 'TEXTAREA') hints.unshift('type: text area');
  return hints.join('; ').slice(0, 300);
}

const NOT_BOXES = new Set(['hidden', 'submit', 'button', 'image', 'reset', 'checkbox', 'radio', 'file']);
const isBox = n => ['INPUT', 'SELECT', 'TEXTAREA'].includes(tagOf(n)) && !NOT_BOXES.has((n.getAttribute('type') || '').toLowerCase());

const SKIP = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT', 'HEAD', 'SVG', 'SELECT', 'OPTION']);
const HERE = Symbol('here');

// Text in document order, with HERE where `target` sits.
function flatten(node, target, out) {
  for (const n of node.childNodes) {
    if (n === target) { out.push(HERE); continue; }
    if (n.nodeType === 3) { out.push(n.nodeValue); continue; }
    if (n.nodeType !== 1) continue;
    const tag = tagOf(n);
    if (SKIP.has(tag) || n.hasAttribute('hidden') || n.getAttribute('aria-hidden') === 'true') continue;
    if (tag === 'IMG') { out.push(` ${n.getAttribute('alt') || ''} `); continue; }
    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      const type = (n.getAttribute('type') || '').toLowerCase();
      out.push(` ${n.getAttribute('aria-label') || n.getAttribute('placeholder') || (/^(submit|button|reset)$/.test(type) ? n.getAttribute('value') || '' : '')} `);
      continue;
    }
    const block = !INLINE_TAGS.has(tag);
    if (block) out.push(' ');
    flatten(n, target, out);
    if (block) out.push(' ');
  }
  return out;
}

// The words just before and after an element, with [HERE] where it sits.
export function contextOf(el, before = 220, after = 110) {
  const doc = el.ownerDocument;
  const parts = flatten(doc.body || doc.documentElement, el, []);
  const at = parts.indexOf(HERE);
  if (at < 0) return '';
  let pre = squash(parts.slice(0, at).join(''));
  let post = squash(parts.slice(at + 1).join(''));
  if (pre.length > before) pre = `…${pre.slice(pre.length - before).replace(/^\S*\s/, '')}`;
  if (post.length > after) post = `${post.slice(0, after).replace(/\s\S*$/, '')}…`;
  return squash(`${pre} [HERE] ${post}`);
}

const fileOf = url => {
  const last = String(url || '').split(/[?#]/)[0].split('/').pop() || '';
  try { return decodeURIComponent(last); } catch { return last; }
};

// Clues in the markup: file names, class names, a click handler's name, an SVG's title.
export function hintsOf(el) {
  const hints = [];
  const add = (label, v) => { const s = squash(v); if (s && !hints.some(h => h.endsWith(s))) hints.push(`${label}: ${s}`); };
  if (el.getAttribute('src')) add('file', fileOf(el.getAttribute('src')));
  add('class', el.getAttribute('class'));
  add('id', el.id);
  add('title', el.getAttribute('title'));
  const onclick = /([A-Za-z_$][\w$]*)\s*\(/.exec(el.getAttribute('onclick') || '');
  if (onclick) add('on click', onclick[1]);
  const href = el.getAttribute('href') || '';
  if (href && !/^(#|javascript:)/i.test(href)) add('link to', href.slice(0, 60));
  for (const c of el.querySelectorAll('img, i, span[class], svg title, use')) {
    if (tagOf(c) === 'IMG') add('image', fileOf(c.getAttribute('src')));
    else if (tagOf(c) === 'TITLE') add('icon title', c.textContent);
    else if (tagOf(c) === 'USE') add('icon', c.getAttribute('href') || c.getAttribute('xlink:href'));
    else add('icon class', c.getAttribute('class'));
  }
  return hints.join('; ').slice(0, 200);
}

// Where the picture comes from: an image file, or an inline SVG icon.
export function imageSourceOf(el) {
  const size = n => ({ width: Number(n.getAttribute('width')) || 0, height: Number(n.getAttribute('height')) || 0 });
  const tag = tagOf(el);
  if ((tag === 'IMG' || tag === 'INPUT') && el.getAttribute('src')) return { type: 'url', url: el.getAttribute('src'), ...size(el) };
  const img = el.querySelector('img[src]');
  if (img) return { type: 'url', url: img.getAttribute('src'), ...size(img) };
  const svg = el.querySelector('svg');
  if (svg && svg.outerHTML.length < 30000) return { type: 'svg', markup: svg.outerHTML, ...size(svg) };
  return null;
}

export function pageLangOf(doc) {
  return primaryLang(doc.documentElement.getAttribute('lang') || '') || 'en';
}

export function buildTask(entry, doc) {
  const el = entry.el;
  const title = doc.querySelector('title');
  const h1 = doc.querySelector('h1');
  const kind = kindOf(el);
  const context = contextOf(el);
  const lang = primaryLang(effectiveLang(el)) || pageLangOf(doc);
  return {
    kind,
    lang: kind === 'field' ? fieldLang(lang, context) : lang,
    page: squash(`${title ? title.textContent : ''}${h1 ? ` / ${h1.textContent}` : ''}`).slice(0, 120),
    context,
    hint: kind === 'field' ? fieldHintsOf(el) : hintsOf(el),
    source: kind === 'field' ? null : imageSourceOf(el),
  };
}

// A field's label should be in the language of the words just before it. A Hindi form on a page
// marked lang="en" (a common slip) gets a Hindi label, not an English one.
function fieldLang(lang, context) {
  const near = dominantScript(context.split('[HERE]')[0].slice(-60), 3);
  return near && !langFits(lang, near.script) ? near.script.lang : lang;
}

const PREFIX = /^(?:an?\s+|the\s+)?(?:image|picture|photo|photograph|icon|graphic|illustration|drawing)\s+(?:of|showing)\s+/i;
const VAGUE = /^(?:image|picture|photo|icon|graphic|logo|button|link|click here|here|more|read more|submit button|unlabell?ed|untitled|n\/a|none)$/i;
const FILE_EXT = /\.(?:png|jpe?g|gif|svg|webp|bmp|ico|avif)$/i;

// Pahunch's rules for an AI-written name. Returns { ok, text, lang, decorative, fixes } or
// { ok: false, reason }.
export function checkName(answer, task) {
  if (!answer || answer.error) return { ok: false, reason: `the AI service didn't answer${answer && answer.error ? ` (${answer.error})` : ''}` };
  if (task.kind === 'field') return checkFieldLabel(answer, task);
  const fixes = [];
  let text = squash(answer.text).replace(/^["'“”‘’`]+|["'“”‘’`]+$/g, '');
  if (!text && answer.decorative) {
    if (task.kind !== 'img') return { ok: false, reason: 'the AI called it decoration, but a button or link needs a name' };
    return { ok: true, text: '', lang: '', decorative: true, fixes };
  }
  if (PREFIX.test(text)) {
    text = cap(text.replace(PREFIX, ''));
    fixes.push('dropped "Image of"');
  }
  if (task.kind !== 'img') text = text.replace(/[.।]$/, '');
  if (!text) return { ok: false, reason: 'the AI gave an empty name' };
  if (FILE_EXT.test(text) || (!/\s/.test(text) && /[_]/.test(text)) || isFileName(text, task.hint)) return { ok: false, reason: 'the AI gave a file name, not a name' };
  if (VAGUE.test(text)) return { ok: false, reason: `"${text}" is too vague to tell anyone what it is` };
  const words = text.split(' ').length;
  if (task.kind === 'img' ? text.length > 150 : text.length > 60 || words > 8) return { ok: false, reason: 'the AI\'s name was too long' };
  if (task.kind === 'img' && /captcha/i.test(`${task.hint} ${task.context} ${text}`) && !/^captcha image$/i.test(text)) {
    text = 'CAPTCHA image';
    fixes.push('kept the CAPTCHA\'s characters out of the name');
  }
  return { ok: true, text, lang: langOfName(text, answer.lang, task.lang), decorative: false, fixes };
}

// A form field's label: what to enter, said the way the page says it. "Enter your PAN:" becomes
// "PAN"; a vague word, an example value such as ABCDE1234F or 9876543210, or a code name such as
// pan_no is refused, and auto-fix's own guess stays.
const FIELD_VAGUE = /^(?:field|input|input field|text|text ?box|text field|text area|textbox|value|enter|enter here|type here|here|select|select one|choose|choose one|option|options|dropdown|list|number|data|details|information|info|form field|blank|label|answer|your answer|describe this field)$/i;
// "Type" and "Input" start real labels too ("Type of account", "Input tax credit"), so they are
// dropped only before "your", "the", "a", "an" or "in".
const ENTER = /^(?:please\s+)?(?:(?:enter|fill in|provide|select|choose)\s+(?:your\s+|the\s+|a\s+|an\s+)?|(?:type|input)\s+(?:your|the|a|an|in)\s+)/i;
const STILL_A_PHRASE = /^(?:of|for|to|from|in|on|at|by|with|and|or)\b/i;

function checkFieldLabel(answer, task) {
  const fixes = [];
  let text = squash(answer.text).replace(/^["'“”‘’`]+|["'“”‘’`]+$/g, '');
  text = text.replace(/^[*\s]+/, '').replace(/[\s:：*.।]+$/, '');
  if (FIELD_VAGUE.test(text)) return { ok: false, reason: `"${text}" is too vague to tell anyone what to enter` };
  if (ENTER.test(text) && text.replace(ENTER, '').trim() && !STILL_A_PHRASE.test(text.replace(ENTER, '').trim())) {
    text = cap(text.replace(ENTER, '').trim());
    fixes.push('dropped "Enter your"');
  }
  if (!text) return { ok: false, reason: answer.decorative ? 'the AI called it decoration, but a form field needs a label' : 'the AI gave an empty label' };
  if (isCodeName(text, task.hint)) return { ok: false, reason: 'the AI gave a code name, not a label' };
  if (/^[a-z]/.test(text)) text = cap(text);
  if (FIELD_VAGUE.test(text)) return { ok: false, reason: `"${text}" is too vague to tell anyone what to enter` };
  if (/\d{4,}/.test(text) || /^[A-Z]{3,}\d+[A-Z]*$/.test(text) || /@/.test(text)) return { ok: false, reason: 'the AI gave an example value, not a label' };
  if (text.length > 40 || text.split(' ').length > 6) return { ok: false, reason: 'the AI\'s label was too long' };
  return { ok: true, text, lang: langOfName(text, answer.lang, task.lang), decorative: false, fixes };
}

// pan_no, panNo, or the field's own name or id (mobile-number): a developer's name for the
// field, not words a person reads.
function isCodeName(text, hint = '') {
  if (/_/.test(text) || /^[a-z]+[A-Z][A-Za-z]*$/.test(text)) return true;
  const own = [...String(hint).matchAll(/(?:^|; )(?:name|id): ([^;]+)/g)].map(m => m[1].trim().toLowerCase());
  return !/\s/.test(text) && own.includes(text.toLowerCase());
}

// "helpline-banner" or "notice" for an image in helpline-banner.png or notice.png: the AI copied
// the file's name instead of reading the picture. A lower-case slug is never a name, and neither
// is the file's name as written; "Aadhaar logo" for aadhaar-logo.png is fine.
function isFileName(text, hint = '') {
  if (/^(?=.*[a-z])[a-z0-9]+(?:[-_][a-z0-9]+)+$/.test(text)) return true;
  return [...String(hint).matchAll(/(?:^|; )(?:file|image): ([^;]+)/g)].some(m => m[1].trim().replace(/\.[A-Za-z0-9]{2,5}$/, '') === text);
}

// The script of the name sets its language. One script can write several languages
// (Devanagari writes Hindi and Marathi), so keep the page's language, or else the AI's,
// when it is written in that script.
export function langOfName(text, aiLang, pageLang) {
  const ds = dominantScript(text, 2);
  if (!ds) return 'en';
  return [primaryLang(pageLang), primaryLang(aiLang)].find(l => l && ds.script.langs.includes(l)) || ds.script.lang;
}

// Put a checked name on the element, marking its language if a voice for the page's own
// language would read it wrong. Returns the new excerpt and any language note.
export function applyName(el, task, checked, pageLang = 'en') {
  if (task.kind === 'img' || task.kind === 'image-button') el.setAttribute('alt', checked.text);
  else el.setAttribute('aria-label', checked.text);
  let langNote = '';
  const here = primaryLang(effectiveLang(el)) || pageLang;
  if (checked.text && checked.lang && checked.lang !== here) {
    el.setAttribute('lang', checked.lang);
    langNote = `lang="${checked.lang}" added so the right voice reads it`;
  }
  return { after: excerpt(el), langNote };
}
