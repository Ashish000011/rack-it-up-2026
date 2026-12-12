// Helpers for working with the page being checked.
import { textOf, tagOf } from './a11y.js';

// Elements Pahunch adds to the preview carry this attribute, and paths skip them, so a path
// found in the preview also finds the same element in the page as its author wrote it.
export const INJECTED = 'data-ph-injected';
const isInjected = el => Boolean(el.hasAttribute && el.hasAttribute(INJECTED));

const URL_ATTRS = ['href', 'src', 'action', 'formaction', 'xlink:href'];

// Make a page safe to render in the preview without running its code. Event handlers and
// javascript: URLs move to data-ph-* attributes so the rules can still see them, and
// scripts become empty <template> elements so element positions, and paths, stay the same.
export function sanitizeDocument(doc) {
  for (const s of [...doc.querySelectorAll('script')]) {
    const t = doc.createElement('template');
    t.setAttribute('data-ph-script', '');
    s.replaceWith(t);
  }
  for (const el of [...doc.querySelectorAll('*')]) {
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on')) {
        el.setAttribute(`data-ph-${name}`, attr.value);
        el.removeAttribute(attr.name);
      } else if (URL_ATTRS.includes(name) && /^\s*(?:javascript|vbscript):/i.test(attr.value)) {
        el.setAttribute(`data-ph-${name.replace(':', '-')}`, attr.value);
        el.setAttribute(attr.name, '#');
      }
    }
    const tag = el.tagName.toLowerCase();
    if (tag === 'meta' && el.hasAttribute('http-equiv')) {
      el.setAttribute('data-ph-http-equiv', el.getAttribute('http-equiv'));
      el.removeAttribute('http-equiv');
    } else if (tag === 'base') {
      el.setAttribute('data-ph-href', el.getAttribute('href') || '');
      el.removeAttribute('href');
    } else if (tag === 'iframe' || tag === 'frame') {
      el.setAttribute('sandbox', '');
    } else if (tag === 'object' || tag === 'embed') {
      for (const a of ['data', 'src']) {
        if (!el.hasAttribute(a)) continue;
        el.setAttribute(`data-ph-${a}`, el.getAttribute(a));
        el.removeAttribute(a);
      }
    } else if ((tag === 'animate' || tag === 'set') && /href/i.test(el.getAttribute('attributeName') || el.getAttribute('attributename') || '')) {
      el.remove();
    }
  }
  return doc;
}

// An inline event handler, whether or not the page has been sanitized.
export function handlerOf(el, name) {
  return el.getAttribute(name) ?? el.getAttribute(`data-ph-${name}`);
}

export function humanize(s) {
  return (s || '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_\-.[\]]+/g, ' ').replace(/\s+/g, ' ').trim();
}

// A path that finds the same element again, in this document or in another parse of the page.
export function cssPath(el) {
  if (!el || el.nodeType !== 1) return '';
  const parts = [];
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    const tag = n.tagName.toLowerCase();
    if (!n.parentElement) { parts.unshift(tag); break; }
    const id = n.getAttribute('id');
    if (id && /^[A-Za-z][\w-]*$/.test(id) && n.ownerDocument.querySelectorAll(`[id="${id}"]`).length === 1) {
      parts.unshift(`#${id}`);
      break;
    }
    let i = 1;
    for (let s = n.previousElementSibling; s; s = s.previousElementSibling) if (!isInjected(s)) i++;
    parts.unshift(`${tag}:nth-child(${i})`);
  }
  return parts.join(' > ');
}

export function resolvePath(doc, path) {
  if (!doc || !path) return null;
  let cur = null;
  for (const seg of path.split(' > ')) {
    if (seg.startsWith('#')) {
      cur = doc.getElementById(seg.slice(1));
    } else if (cur === null) {
      cur = doc.documentElement;
      if (!cur || cur.tagName.toLowerCase() !== seg.toLowerCase()) return null;
    } else {
      const m = /^([\w-]+):nth-child\((\d+)\)$/.exec(seg);
      if (!m) return null;
      let i = 0;
      let found = null;
      for (const c of cur.children) {
        if (isInjected(c)) continue;
        if (++i === Number(m[2])) { found = c; break; }
      }
      if (!found || found.tagName.toLowerCase() !== m[1].toLowerCase()) return null;
      cur = found;
    }
    if (!cur) return null;
  }
  return cur;
}

// The element's opening tag as the page's author wrote it (handlers and URLs restored).
export function snippetOf(el, max = 220) {
  const restored = new Set();
  for (const a of el.attributes) if (a.name.startsWith('data-ph-')) restored.add(a.name.slice(8).replace(/^xlink-/, 'xlink:'));
  const attrs = [];
  for (const a of el.attributes) {
    let name = a.name;
    if (name === INJECTED || name === 'data-ph-script') continue;
    if (name.startsWith('data-ph-')) name = name.slice(8).replace(/^xlink-/, 'xlink:');
    else if (restored.has(name)) continue;
    attrs.push(a.value === '' ? name : `${name}="${a.value.replace(/"/g, '&quot;')}"`);
  }
  const open = `<${el.tagName.toLowerCase()}${attrs.length ? ` ${attrs.join(' ')}` : ''}>`;
  return open.length > max ? `${open.slice(0, max)}…` : open;
}

// A short piece of HTML for showing a fix: the whole element if it is small, else its tags.
export function excerpt(el, max = 360) {
  const html = el.outerHTML || '';
  if (html.length <= max) return html;
  const open = html.slice(0, html.indexOf('>') + 1);
  return `${open.length > max ? `${open.slice(0, max)}…` : open}…</${el.tagName.toLowerCase()}>`;
}

export function uniqueId(doc, base) {
  let i = 1;
  while (doc.getElementById(`${base}-${i}`)) i++;
  return `${base}-${i}`;
}

// All the words a person or assistive technology could meet on the page.
export function allText(doc) {
  const root = doc.body || doc.documentElement;
  if (!root) return '';
  const extra = [];
  for (const el of root.querySelectorAll('[aria-label], [title], [alt], [placeholder], input[value], option')) {
    if (tagOf(el) === 'OPTION') { extra.push(el.textContent); continue; }
    for (const a of ['aria-label', 'title', 'alt', 'placeholder']) if (el.getAttribute(a)) extra.push(el.getAttribute(a));
    if (tagOf(el) === 'INPUT' && /^(button|submit|reset)$/i.test(el.getAttribute('type') || '')) extra.push(el.getAttribute('value') || '');
  }
  return `${textOf(root)} ${extra.join(' ')}`.replace(/\s+/g, ' ');
}
