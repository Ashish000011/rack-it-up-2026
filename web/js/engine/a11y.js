// A small, readable approximation of how browsers expose elements to screen readers:
// visibility, role and accessible name. Enough for the India rules and the screen-reader
// walkthrough; axe-core does the full computation for its own rules.

export const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT', 'HEAD', 'META', 'LINK', 'TITLE', 'BASE']);
export const INLINE_TAGS = new Set(['A', 'ABBR', 'B', 'BDI', 'BDO', 'BR', 'CITE', 'CODE', 'DATA', 'DFN', 'EM', 'FONT', 'I', 'KBD', 'LABEL', 'MARK', 'Q', 'S', 'SAMP', 'SMALL', 'SPAN', 'STRONG', 'SUB', 'SUP', 'TIME', 'U', 'VAR', 'WBR']);
const FORM_TAGS = new Set(['INPUT', 'SELECT', 'TEXTAREA']);

export const tagOf = el => (el && el.tagName ? el.tagName.toUpperCase() : '');

const hiddenCache = new WeakMap();

// Hidden by this element itself (not by an ancestor), from people and screen readers alike.
export function selfHidden(el) {
  if (hiddenCache.has(el)) return hiddenCache.get(el);
  const tag = tagOf(el);
  let hidden = SKIP_TAGS.has(tag) || el.hasAttribute('hidden') || el.getAttribute('aria-hidden') === 'true'
    || (tag === 'INPUT' && (el.getAttribute('type') || '').toLowerCase() === 'hidden')
    || /(^|;)\s*(display\s*:\s*none|visibility\s*:\s*hidden)/i.test(el.getAttribute('style') || '');
  if (!hidden) {
    const view = el.ownerDocument && el.ownerDocument.defaultView;
    if (view && view.getComputedStyle) {
      try {
        const cs = view.getComputedStyle(el);
        hidden = cs.display === 'none' || cs.visibility === 'hidden';
      } catch { /* not rendered */ }
    }
  }
  hiddenCache.set(el, hidden);
  return hidden;
}

export function isHidden(el) {
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) if (selfHidden(n)) return true;
  return false;
}

// Visible text of a subtree, using alt text for images and leaving out hidden parts and fields.
export function textOf(node) {
  let out = '';
  for (const n of node.childNodes) {
    if (n.nodeType === 3) { out += n.nodeValue; continue; }
    if (n.nodeType !== 1) continue;
    const tag = tagOf(n);
    if (SKIP_TAGS.has(tag) || n.hasAttribute('hidden') || n.getAttribute('aria-hidden') === 'true') continue;
    if (FORM_TAGS.has(tag)) continue;
    const inner = tag === 'IMG' ? (n.getAttribute('alt') || '') : textOf(n);
    out += INLINE_TAGS.has(tag) ? inner : ` ${inner} `;
  }
  return out.replace(/\s+/g, ' ');
}

export function labelsFor(el) {
  const doc = el.ownerDocument;
  const found = [];
  const id = el.getAttribute('id');
  if (id) for (const l of doc.querySelectorAll('label[for]')) if (l.getAttribute('for') === id) found.push(l);
  const wrap = el.closest('label');
  if (wrap && !found.includes(wrap)) found.push(wrap);
  return found;
}

const HEADING = /^H([1-6])$/;

export function roleOf(el) {
  const explicit = (el.getAttribute('role') || '').trim().split(/\s+/)[0];
  if (explicit) return explicit;
  const tag = tagOf(el);
  if (HEADING.test(tag)) return 'heading';
  switch (tag) {
    case 'A': return el.hasAttribute('href') ? 'link' : null;
    case 'BUTTON': case 'SUMMARY': return 'button';
    case 'SELECT': return 'combobox';
    case 'TEXTAREA': return 'textbox';
    case 'IMG': return el.getAttribute('alt') === '' ? 'presentation' : 'img';
    case 'NAV': return 'navigation';
    case 'MAIN': return 'main';
    case 'FORM': return 'form';
    case 'UL': case 'OL': return 'list';
    case 'DIALOG': return 'dialog';
    case 'INPUT': {
      const type = (el.getAttribute('type') || 'text').toLowerCase();
      const map = { button: 'button', submit: 'button', reset: 'button', image: 'button', checkbox: 'checkbox', radio: 'radio', range: 'slider', file: 'file', hidden: null, password: 'password', search: 'searchbox' };
      return type in map ? map[type] : 'textbox';
    }
    default: return null;
  }
}

export function headingLevel(el) {
  const m = HEADING.exec(tagOf(el));
  if (m) return Number(m[1]);
  return Number(el.getAttribute('aria-level')) || 2;
}

// Returns { name, source }; source says where the name came from (aria-labelledby,
// aria-label, label, alt, title, placeholder, value, content) or is null when there is none.
export function nameOf(el) {
  const doc = el.ownerDocument;
  const pick = (name, source) => ({ name: (name || '').replace(/\s+/g, ' ').trim(), source });

  const ids = (el.getAttribute('aria-labelledby') || '').trim();
  if (ids) {
    const t = ids.split(/\s+/).map(id => doc.getElementById(id)).filter(Boolean).map(textOf).join(' ');
    if (t.trim()) return pick(t, 'aria-labelledby');
  }
  const aria = el.getAttribute('aria-label') || '';
  if (aria.trim()) return pick(aria, 'aria-label');

  const tag = tagOf(el);
  const title = el.getAttribute('title') || '';

  if (FORM_TAGS.has(tag)) {
    const type = (el.getAttribute('type') || '').toLowerCase();
    if (['button', 'submit', 'reset'].includes(type)) {
      const value = el.getAttribute('value') || { submit: 'Submit', reset: 'Reset' }[type] || '';
      return value ? pick(value, 'value') : pick(title, title.trim() ? 'title' : null);
    }
    if (type === 'image') {
      const alt = el.getAttribute('alt') || '';
      return alt.trim() ? pick(alt, 'alt') : pick(title, title.trim() ? 'title' : null);
    }
    const label = labelsFor(el).map(textOf).join(' ');
    if (label.trim()) return pick(label, 'label');
    if (title.trim()) return pick(title, 'title');
    const ph = el.getAttribute('placeholder') || '';
    if (ph.trim()) return pick(ph, 'placeholder');
    return pick('', null);
  }
  if (tag === 'IMG' || tag === 'AREA') {
    if (el.hasAttribute('alt')) return pick(el.getAttribute('alt'), 'alt');
    return pick(title, title.trim() ? 'title' : null);
  }
  if (tag === 'SVG') {
    const t = el.querySelector('title');
    return t && t.textContent.trim() ? pick(t.textContent, 'title') : pick('', null);
  }
  const content = textOf(el);
  if (content.trim()) return pick(content, 'content');
  return pick(title, title.trim() ? 'title' : null);
}
