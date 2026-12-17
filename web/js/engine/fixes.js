// Automatic fixes. Each fixer changes a copy of the page as its author wrote it, so the result
// can be downloaded and used. Fixes that need the author's own words or a real back end are
// marked needsInput.
import { textOf, labelsFor, tagOf } from './a11y.js';
import { dominantScript } from './scripts.js';
import { resolvePath, excerpt, uniqueId, humanize } from './dom.js';

const INDIC = '\\u0900-\\u0D7F\\u1C50-\\u1C7F\\uABC0-\\uABFF';
const RUN_RE = new RegExp(`[${INDIC}](?:[${INDIC}\\s.,!?:;'"()\\-–—0-9]*[${INDIC}!?.])?`, 'g');
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
const clean = s => (s || '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();

// Wrap each run of Indian-script text directly inside `el` in <span lang>.
function wrapIndicRuns(el, lang) {
  const doc = el.ownerDocument;
  let wrapped = 0;
  for (const n of [...el.childNodes]) {
    if (n.nodeType !== 3) continue;
    const text = n.nodeValue;
    const matches = [...text.matchAll(RUN_RE)];
    if (!matches.length) continue;
    const frag = doc.createDocumentFragment();
    let last = 0;
    for (const m of matches) {
      if (m.index > last) frag.append(text.slice(last, m.index));
      const span = doc.createElement('span');
      span.setAttribute('lang', lang);
      span.textContent = m[0];
      frag.append(span);
      last = m.index + m[0].length;
      wrapped++;
    }
    if (last < text.length) frag.append(text.slice(last));
    n.replaceWith(frag);
  }
  return wrapped;
}

function setLang(el, lang) {
  const latin = (textOf(el).match(/[A-Za-z]/g) || []).length;
  if (latin >= 3 && wrapIndicRuns(el, lang)) return { after: excerpt(el) };
  el.setAttribute('lang', lang);
  return { after: excerpt(el) };
}

function guessPageLang(doc) {
  const text = textOf(doc.body || doc.documentElement);
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  const ds = dominantScript(text, 1);
  return ds && ds.count > latin ? ds.script.lang : 'en';
}

const LANG_CODES = { english: 'en', hindi: 'hi', bengali: 'bn', bangla: 'bn', marathi: 'mr', tamil: 'ta', telugu: 'te', kannada: 'kn', malayalam: 'ml', gujarati: 'gu', punjabi: 'pa', odia: 'or', oriya: 'or', urdu: 'ur', assamese: 'as' };

function fixLangCode(value) {
  const v = (value || '').trim().toLowerCase().replace('_', '-');
  if (LANG_CODES[v]) return LANG_CODES[v];
  return /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/.test(v) ? v : '';
}

function brandOf(doc) {
  const og = doc.querySelector('meta[property="og:site_name"]');
  if (og && og.getAttribute('content')) return clean(og.getAttribute('content'));
  const brand = doc.querySelector('[class*="brand"], [id*="brand"]');
  const bt = brand ? clean(textOf(brand)) : '';
  if (bt && bt.length <= 40) return bt;
  const title = doc.querySelector('title');
  const parts = (title ? title.textContent : '').split(/\s[|–—-]\s|\|/).map(s => s.trim()).filter(Boolean);
  return clean(parts.find(p => /bank|portal|ltd|limited|pay|services|finance/i.test(p)) || parts[parts.length - 1] || '');
}

function fileWords(url) {
  const file = decodeURIComponent((url || '').split(/[?#]/)[0].split('/').pop() || '').replace(/\.[a-z0-9]+$/i, '');
  return humanize(file)
    .replace(/\b(?:img|image|pic|icon|final|copy|v\d+|\d+|en|hi|ta|te|bn|mr|gu|kn|ml|pa|or)\b/gi, ' ')
    .replace(/\s+/g, ' ').trim();
}

// Colour contrast, as WCAG defines it.
function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec((hex || '').trim());
  if (!m) return null;
  const s = m[1].length === 3 ? m[1].split('').map(c => c + c).join('') : m[1];
  return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16));
}
const toHex = rgb => `#${rgb.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
function luminance(rgb) {
  const [r, g, b] = rgb.map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Darken the text (or, for light text, the background) until it meets the target ratio.
export function fixContrast(fgHex, bgHex, target) {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  if (!fg || !bg) return null;
  const darkText = luminance(fg) <= luminance(bg);
  const other = darkText ? bg : fg;
  let c = darkText ? fg : bg;
  for (let i = 0; i < 80 && contrast(c, other) < target; i++) c = c.map(v => v * 0.95);
  if (contrast(c, other) < target) return null;
  return { prop: darkText ? 'color' : 'background-color', value: toHex(c), ratio: contrast(c, other) };
}

function inferAlt(el) {
  const doc = el.ownerDocument;
  const src = el.getAttribute('src') || '';
  const hints = `${src} ${el.getAttribute('class') || ''} ${el.id || ''}`;
  const holder = el.closest('a, button');
  if (/captcha/i.test(hints)) return { alt: 'CAPTCHA image' };
  if (/logo/i.test(hints)) {
    const brand = brandOf(doc);
    const around = el.parentElement ? textOf(el.parentElement).toLowerCase() : '';
    if (brand && !holder && around.includes(brand.toLowerCase())) return { alt: '' };
    return { alt: brand ? `${brand}${holder && tagOf(holder) === 'A' ? ' home' : ' logo'}` : 'Logo', needsInput: !brand };
  }
  if (holder && textOf(holder).trim()) return { alt: '' };
  const words = fileWords(src);
  if (/spacer|divider|separator|decor|background|\bbg\b|border|shadow|bullet|pixel/i.test(words)) return { alt: '' };
  // A small icon beside text that already says the same thing is decoration.
  const besideText = el.parentElement && textOf(el.parentElement).trim();
  if (besideText && /lock|tick|check|arrow|star|shield|icon|dot|chevron|info/i.test(`${words} ${el.getAttribute('class') || ''}`)) return { alt: '' };
  return { alt: words ? cap(words) : 'Describe this image', needsInput: true };
}

// Visible text just before a field that works as its label.
// Text with no letters ("/" between date boxes, "+91" or "₹" before a box) sits next to a field
// but never names it.
const NOT_A_LABEL = /^[^\p{L}]*$/u;

function inferLabel(el) {
  for (let n = el.previousSibling; n; n = n.previousSibling) {
    if (n.nodeType === 3) {
      const t = n.nodeValue.trim();
      if (!t || NOT_A_LABEL.test(t)) continue;
      return t.length <= 80 ? { textNode: n } : null;
    }
    if (n.nodeType !== 1) continue;
    if (n.matches('input, select, textarea, button') || n.querySelector('input, select, textarea')) break;
    const t = textOf(n).trim();
    if (t && NOT_A_LABEL.test(t)) continue;
    if (t) return t.length <= 80 ? { el: n } : null;
  }
  const wrap = el.parentElement;
  if (wrap && wrap.querySelectorAll('input, select, textarea').length === 1) {
    const prev = wrap.previousElementSibling;
    if (prev && !prev.querySelector('input, select, textarea')) {
      const t = textOf(prev).trim();
      if (t && t.length <= 80) return { el: prev };
    }
  }
  return null;
}

function otpGroup(el) {
  if (!el.parentElement || el.getAttribute('maxlength') !== '1') return null;
  const boxes = [...el.parentElement.children].filter(c => tagOf(c) === 'INPUT' && c.getAttribute('maxlength') === '1');
  return boxes.length >= 4 ? boxes : null;
}

function labelField(el) {
  const doc = el.ownerDocument;
  const boxes = otpGroup(el);
  if (boxes) {
    el.setAttribute('aria-label', `Digit ${boxes.indexOf(el) + 1} of ${boxes.length}`);
    const group = el.parentElement;
    if (!group.getAttribute('role')) {
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', 'One-time password (OTP)');
    }
    return { after: excerpt(el) };
  }
  const found = inferLabel(el);
  if (found && found.el && tagOf(found.el) === 'LABEL' && !found.el.hasAttribute('for')) {
    // A <label> that just isn't connected: connect it.
    if (!el.id) el.id = uniqueId(doc, 'ph-field');
    found.el.setAttribute('for', el.id);
    return { after: `${excerpt(found.el)}\n${excerpt(el)}` };
  }
  if (found) {
    let target = found.el;
    if (!target) {
      const raw = found.textNode.nodeValue;
      target = doc.createElement('span');
      target.textContent = raw.trim();
      found.textNode.replaceWith(raw.match(/^\s*/)[0], target, raw.match(/\s*$/)[0]);
    }
    if (!target.id) target.id = uniqueId(doc, 'ph-label');
    el.setAttribute('aria-labelledby', target.id);
    return { after: `${excerpt(target)}\n${excerpt(el)}` };
  }
  const guess = humanize(el.getAttribute('name') || el.id || '');
  el.setAttribute('aria-label', guess ? cap(guess) : 'Describe this field');
  return { after: excerpt(el), needsInput: true, note: 'Check that the label says what to enter.' };
}

const ICON_WORDS = [
  [/camera|capture|selfie|photo/i, 'Take photo'], [/\bmic\b|microphone|voice/i, 'Speak'], [/search/i, 'Search'],
  [/close|dismiss|cancel/i, 'Close'], [/next|forward|arrow-?right|chevron-?right/i, 'Next'], [/prev|back|arrow-?left|chevron-?left/i, 'Back'],
  [/refresh|reload|redo|regenerate/i, 'Get a new code'], [/audio|speaker|volume|sound|listen/i, 'Listen'],
  [/\beye\b|show-?pass|toggle-?pass|visibility/i, 'Show password'], [/menu|hamburger/i, 'Menu'], [/help|question/i, 'Help'],
  [/upload/i, 'Upload'], [/download/i, 'Download'], [/delete|trash|remove/i, 'Delete'], [/edit|pencil/i, 'Edit'],
  [/whatsapp/i, 'Share on WhatsApp'], [/share/i, 'Share'], [/copy/i, 'Copy'], [/submit|send/i, 'Submit'], [/home/i, 'Home'],
  [/play/i, 'Play'], [/pause/i, 'Pause'], [/cart/i, 'Cart'], [/user|profile|account/i, 'Account'],
];

function inferButtonName(el) {
  const title = (el.getAttribute('title') || '').trim();
  if (title) return { name: title };
  const hints = [el.getAttribute('class'), el.id, el.getAttribute('name'), el.getAttribute('data-icon'),
    ...[...el.querySelectorAll('[class], img, use')].map(c => `${c.getAttribute('class') || ''} ${c.getAttribute('src') || ''} ${c.getAttribute('href') || c.getAttribute('xlink:href') || ''}`)]
    .filter(Boolean).join(' ');
  for (const [re, name] of ICON_WORDS) if (re.test(hints)) return { name, note: 'Check the wording.' };
  return { name: 'Describe what this button does', needsInput: true };
}

const BLOCKS = 'p, li, h1, h2, h3, h4, h5, h6, div, section, article, figure, td, dd, blockquote, fieldset, label, form';
const blockOf = el => el.closest(BLOCKS) || el;

function insertAfter(target, html, needsInput = false, note = '') {
  target.insertAdjacentHTML('afterend', html);
  return { after: `${excerpt(target)}\n${html}`, needsInput, note };
}

function toButton(el) {
  const b = el.ownerDocument.createElement('button');
  b.setAttribute('type', 'button');
  for (const a of [...el.attributes]) if (!['role', 'tabindex', 'href'].includes(a.name)) b.setAttribute(a.name, a.value);
  while (el.firstChild) b.appendChild(el.firstChild);
  el.replaceWith(b);
  return { after: excerpt(b) };
}

function addThumb(el) {
  const doc = el.ownerDocument;
  const root = tagOf(el) === 'INPUT' ? (labelsFor(el)[0] || el.parentElement) : el;
  const before = excerpt(root);
  const walker = doc.createTreeWalker(root, 4);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (/signature/i.test(n.nodeValue)) {
      n.nodeValue = n.nodeValue.replace(/signature/i, m => `${m} or thumb impression`);
      return { before, after: excerpt(root) };
    }
    if (n.nodeValue.includes('हस्ताक्षर')) {
      n.nodeValue = n.nodeValue.replace('हस्ताक्षर', 'हस्ताक्षर या अंगूठे का निशान');
      return { before, after: excerpt(root) };
    }
  }
  return null;
}

const LIVENESS_HTML = '<p class="ph-fix">Can\'t blink, move your head or see the screen? <a href="#video-kyc">Do video KYC with an official</a>, <a href="#otp-ekyc">verify with Aadhaar OTP</a>, or <a href="#assisted-kyc">ask for assisted KYC</a>. If the camera check fails, a person will review your application.</p>';
const CAPTCHA_HTML = '<button type="button" class="ph-fix">Listen to the code</button>';
const MORE_TIME_HTML = '<p class="ph-fix"><button type="button">Give me more time</button></p>';
const HELP_HTML = '<p class="ph-fix">Need help with KYC? Call our accessibility helpline on <a href="tel:">[your helpline number]</a> for step-by-step help by voice or video, or <a href="#report-accessibility">report an accessibility problem</a>.</p>';

function needsField(doc) {
  const id = uniqueId(doc, 'ph-access-needs');
  return `<p class="ph-fix"><label for="${id}">Do you need any accessibility support? (optional)</label><br><select id="${id}" name="access_needs"><option>No</option><option>I use a screen reader, or I am blind or have low vision</option><option>I can't blink or use the camera for KYC</option><option>I am deaf or hard of hearing</option><option>I sign with a thumb impression</option><option>Something else</option></select></p>`;
}

const FIXERS = {
  'indic-lang-missing': { apply: ({ el, node }) => (node.data && node.data.lang ? setLang(el, node.data.lang) : null) },
  'html-has-lang': {
    page: true,
    apply: ({ doc }) => {
      doc.documentElement.setAttribute('lang', guessPageLang(doc));
      return { before: '<html>', after: `<html lang="${doc.documentElement.getAttribute('lang')}">` };
    },
  },
  'html-lang-valid': {
    page: true,
    apply: ({ doc }) => {
      const html = doc.documentElement;
      const before = `<html lang="${html.getAttribute('lang') || ''}">`;
      html.setAttribute('lang', fixLangCode(html.getAttribute('lang')) || guessPageLang(doc));
      return { before, after: `<html lang="${html.getAttribute('lang')}">` };
    },
  },
  'valid-lang': {
    apply: ({ el }) => {
      const code = fixLangCode(el.getAttribute('lang'));
      if (!code) return null;
      el.setAttribute('lang', code);
      return { after: excerpt(el) };
    },
  },
  'meta-viewport': {
    apply: ({ el }) => {
      el.setAttribute('content', 'width=device-width, initial-scale=1');
      return { after: excerpt(el) };
    },
  },
  'document-title': {
    page: true,
    apply: ({ doc }) => {
      const h1 = doc.querySelector('h1');
      const text = (h1 ? textOf(h1).trim() : '') || brandOf(doc);
      let title = doc.querySelector('title');
      if (!title) {
        title = doc.createElement('title');
        doc.head.appendChild(title);
      }
      title.textContent = text || 'Describe this page';
      return { before: '', after: excerpt(title), needsInput: !text };
    },
  },
  'image-alt': {
    apply: ({ el }) => {
      const { alt, needsInput } = inferAlt(el);
      el.setAttribute('alt', alt);
      return { after: excerpt(el), needsInput: Boolean(needsInput) };
    },
  },
  'input-image-alt': {
    apply: ({ el }) => {
      const given = el.getAttribute('value') || el.getAttribute('title');
      el.setAttribute('alt', given || cap(fileWords(el.getAttribute('src'))) || 'Submit');
      return { after: excerpt(el), needsInput: !given, note: given ? '' : 'Use the words shown on the button image.' };
    },
  },
  'color-contrast': {
    apply: ({ el, node }) => {
      const d = node.data;
      const res = d ? fixContrast(d.fg, d.bg, (d.expected || 4.5) + 0.05) : null;
      if (!res) return null;
      el.style.setProperty(res.prop, res.value);
      return { after: excerpt(el), note: `${res.prop === 'color' ? 'Text' : 'Background'} darkened from ${res.prop === 'color' ? d.fg : d.bg} to ${res.value}, for a contrast of ${res.ratio.toFixed(1)}:1.` };
    },
  },
  label: { apply: ({ el }) => labelField(el) },
  'select-name': { apply: ({ el }) => labelField(el) },
  'button-name': {
    apply: ({ el }) => {
      const { name, needsInput, note } = inferButtonName(el);
      el.setAttribute('aria-label', name);
      return { after: excerpt(el), needsInput: Boolean(needsInput), note: note || '' };
    },
  },
  'link-name': {
    apply: ({ el }) => {
      const icon = inferButtonName(el);
      const img = el.querySelector('img');
      const hint = icon.needsInput ? ((img && fileWords(img.getAttribute('src'))) || fileWords(el.getAttribute('href'))) : icon.name;
      el.setAttribute('aria-label', hint ? cap(hint) : 'Describe where this link goes');
      return { after: excerpt(el), needsInput: true, note: 'Check that the name says what the link does.' };
    },
  },
  'frame-title': {
    apply: ({ el }) => {
      el.setAttribute('title', 'Describe this embedded content');
      return { after: excerpt(el), needsInput: true };
    },
  },
  'kyc-liveness-blink': { once: true, apply: ({ el }) => insertAfter(blockOf(el), LIVENESS_HTML, true, 'Link these to your real video KYC, OTP e-KYC and assisted KYC routes.') },
  'kyc-thumb-impression': { once: true, apply: ({ el }) => addThumb(el) },
  'captcha-no-alternative': { once: true, apply: ({ el }) => insertAfter(el, CAPTCHA_HTML, true, 'Connect this button to an audio CAPTCHA, or replace the CAPTCHA with an OTP.') },
  'paste-blocked': {
    apply: ({ el }) => {
      if (tagOf(el) === 'BODY') return null; // A script cancels pasting: only a developer can remove it.
      for (const a of ['onpaste', 'ondrop', 'data-ph-onpaste', 'data-ph-ondrop']) el.removeAttribute(a);
      return { after: excerpt(el) };
    },
  },
  'otp-autofill-missing': {
    apply: ({ el }) => {
      el.setAttribute('autocomplete', 'one-time-code');
      for (const b of otpGroup(el) || [el]) b.setAttribute('inputmode', 'numeric');
      return { after: excerpt(el) };
    },
  },
  'short-time-limit': { once: true, apply: ({ el }) => insertAfter(blockOf(el), MORE_TIME_HTML, true, 'Make the button add time on your server, and warn people 30 seconds before time runs out.') },
  'auto-refresh-timeout': {
    apply: ({ el }) => {
      if (tagOf(el) !== 'META') return null; // A script sends people away: only a developer can remove it.
      el.remove();
      return { after: '', needsInput: true, note: 'Removed the timed reload. Warn people before the session ends and let them extend it.' };
    },
  },
  'rupee-symbol-silent': {
    apply: ({ el }) => {
      el.removeAttribute('aria-hidden');
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', 'Rupees');
      return { after: excerpt(el) };
    },
  },
  'clickable-not-keyboard': { replaces: true, apply: ({ el }) => toButton(el) },
  'input-purpose-missing': {
    apply: ({ el, node }) => {
      if (!node.data || !node.data.token) return null;
      el.setAttribute('autocomplete', node.data.token);
      return { after: excerpt(el) };
    },
  },
  'placeholder-as-label': {
    apply: ({ el }) => {
      const doc = el.ownerDocument;
      if (!el.id) el.id = uniqueId(doc, 'ph-field');
      const label = doc.createElement('label');
      label.setAttribute('for', el.id);
      label.textContent = el.getAttribute('placeholder');
      el.before(label);
      return { after: `${excerpt(label)}\n${excerpt(el)}` };
    },
  },
  'video-captions-missing': {
    apply: ({ el }) => {
      el.insertAdjacentHTML('beforeend', '<track kind="captions" src="captions.vtt" srclang="hi" label="Captions">');
      return { after: excerpt(el), needsInput: true, note: 'Write the captions file.' };
    },
  },
  'kyc-accessibility-help-missing': {
    page: true,
    apply: ({ doc }) => {
      (doc.querySelector('main') || doc.querySelector('form') || doc.body).insertAdjacentHTML('beforeend', HELP_HTML);
      return { before: '', after: HELP_HTML, needsInput: true, note: 'Add your real helpline number and a page for reporting barriers.' };
    },
  },
  'kyc-disability-field-missing': {
    page: true,
    apply: ({ doc }) => {
      const form = doc.querySelector('form') || doc.querySelector('main') || doc.body;
      const html = needsField(doc);
      const submit = form.querySelector('button[type="submit"], input[type="submit"]');
      if (submit) submit.insertAdjacentHTML('beforebegin', html);
      else form.insertAdjacentHTML('beforeend', html);
      return { before: '', after: html, needsInput: true, note: 'Store the answer and send people to the help they need.' };
    },
  },
};

export const canFix = id => Boolean(FIXERS[id]);

// Apply every fix it can to `doc`, which must be a parse of the page as its author wrote it.
export function applyFixes(doc, issues) {
  const jobs = [];
  for (const issue of issues) {
    const fixer = FIXERS[issue.id];
    if (!fixer) continue;
    if (fixer.page) {
      jobs.push({ issue, fixer, node: issue.nodes[0] || null, el: null });
      continue;
    }
    for (const node of fixer.once ? issue.nodes.slice(0, 1) : issue.nodes) {
      const el = resolvePath(doc, node.path);
      if (el) jobs.push({ issue, fixer, node, el });
    }
  }
  // Note every element's starting state first, and replace elements last, so one fix
  // doesn't hide another's target.
  for (const job of jobs) job.before = job.el ? excerpt(job.el) : '';
  jobs.sort((a, b) => Number(Boolean(a.fixer.replaces)) - Number(Boolean(b.fixer.replaces)));
  const applied = [];
  for (const job of jobs) {
    if (job.el && !job.el.isConnected) continue;
    let res = null;
    try {
      res = job.fixer.apply({ doc, el: job.el, node: job.node, issue: job.issue });
    } catch {
      res = null;
    }
    if (!res) continue;
    const entry = {
      issue: job.issue.id,
      path: job.node ? job.node.path : '',
      before: res.before ?? job.before,
      after: res.after ?? '',
      needsInput: Boolean(res.needsInput),
      note: res.note || '',
    };
    // The fixed element itself, for AI naming. Not enumerable, so reports and tests skip it.
    if (job.el) Object.defineProperty(entry, 'el', { value: job.el });
    applied.push(entry);
  }
  return applied;
}

// For each issue: 'auto' (fixed), 'ai' (fixed with an AI-written name: check it),
// 'input' (fixed, but check or complete it) or 'manual'.
export function fixStatus(issues, applied) {
  const by = new Map();
  for (const a of applied) {
    if (!by.has(a.issue)) by.set(a.issue, []);
    by.get(a.issue).push(a);
  }
  return Object.fromEntries(issues.map(i => {
    const mine = by.get(i.id) || [];
    if (!mine.length) return [i.id, 'manual'];
    if (mine.some(a => a.needsInput)) return [i.id, 'input'];
    return [i.id, mine.some(a => a.ai) ? 'ai' : 'auto'];
  }));
}
