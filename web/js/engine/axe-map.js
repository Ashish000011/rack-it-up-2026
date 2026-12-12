// Turns axe-core's WCAG results into Pahunch issues: plain language, who is affected, and
// the Indian rules that require the fix.
import { cssPath, snippetOf } from './dom.js';
import { wcagInfo, lawRefs } from './refs.js';

export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const FORM_NAME = 'A screen reader can\'t tell people what this is, so a blind user can\'t complete the form.';

const AXE_PLAIN = {
  'image-alt': { title: 'Images have no text alternative', why: 'Screen readers read out the file name or skip the image, so blind users miss what it shows.', who: ['blind'], fix: 'Add alt text that says what the image shows, or alt="" if it is only decoration.' },
  'input-image-alt': { title: 'Image buttons have no text alternative', why: FORM_NAME, who: ['blind'], blocks: true, fix: 'Add alt text that says what the button does, such as alt="Submit application".' },
  'label': { title: 'Form fields have no label', why: 'A screen reader only says "edit text, blank", so a blind user can\'t tell what to type.', who: ['blind', 'motor'], blocks: true, fix: 'Give every field a <label>, or point aria-labelledby at the visible text next to it.' },
  'select-name': { title: 'Dropdowns have no label', why: FORM_NAME, who: ['blind', 'motor'], blocks: true, fix: 'Give the dropdown a <label>.' },
  'aria-input-field-name': { title: 'Custom input fields have no name', why: FORM_NAME, who: ['blind', 'motor'], blocks: true },
  'button-name': { title: 'Buttons have no name', why: 'A screen reader only says "button", so a blind user can\'t tell what it does.', who: ['blind', 'motor'], blocks: true, fix: 'Put text in the button, or add aria-label that says what it does.' },
  'link-name': { title: 'Links have no name', why: 'A screen reader reads the link\'s address or just "link", so people can\'t tell where it goes.', who: ['blind', 'motor'], fix: 'Put text in the link, or add aria-label.' },
  'color-contrast': { title: 'Text is too faint to read', why: 'Low-contrast text is hard or impossible to read for people with low vision, and for anyone in bright sunlight.', who: ['lowvision'], fix: 'Darken the text or lighten the background to a contrast ratio of at least 4.5:1 (3:1 for large text).' },
  'html-has-lang': { title: 'The page doesn\'t say what language it\'s in', why: 'Screen readers guess the language and may read the whole page with the wrong voice.', who: ['blind'], fix: 'Add a lang attribute to the <html> element, such as lang="en" or lang="hi".' },
  'html-lang-valid': { title: 'The page\'s language code isn\'t valid', why: 'Screen readers can\'t pick the right voice from an unknown language code.', who: ['blind'], fix: 'Use a valid code such as "en", "hi" or "ta".' },
  'valid-lang': { title: 'A language code isn\'t valid', why: 'Screen readers can\'t pick the right voice from an unknown language code.', who: ['blind'], fix: 'Use a valid code such as "en", "hi" or "ta".' },
  'meta-viewport': { title: 'Zooming is turned off on phones', why: 'People with low vision can\'t pinch to zoom in on the page.', who: ['lowvision'], fix: 'Remove user-scalable=no and maximum-scale from the viewport meta tag.' },
  'document-title': { title: 'The page has no title', why: 'Screen reader users hear the title first, and use it to tell tabs apart.', who: ['blind', 'cognitive'], fix: 'Add a <title> that says what the page is for.' },
  'frame-title': { title: 'Embedded frames have no title', why: 'Screen readers can\'t say what the embedded content is.', who: ['blind'], fix: 'Add a title attribute to each <iframe>.' },
  'target-size': { title: 'Buttons and links are too small to tap', why: 'Small targets are hard to hit for people with tremors or limited dexterity.', who: ['motor', 'lowvision'], fix: 'Make tap targets at least 24 by 24 CSS pixels, or space them apart.' },
  'autocomplete-valid': { title: 'An autocomplete value is wrong', why: 'Browsers can\'t fill in the field and assistive tools can\'t explain it.', who: ['cognitive', 'motor'], fix: 'Use a valid autocomplete value, such as "tel" or "postal-code".' },
  'video-caption': { title: 'A video has no captions', why: 'Deaf and hard-of-hearing people can\'t follow the video.', who: ['deaf'], law: ['sc:ix'], fix: 'Add a captions track.' },
  'nested-interactive': { title: 'Controls are nested inside other controls', why: 'Screen readers may not announce or reach the inner control.', who: ['blind', 'motor'] },
  'scrollable-region-focusable': { title: 'A scrolling area can\'t be reached by keyboard', why: 'Keyboard users can\'t scroll to read the content.', who: ['motor', 'blind'] },
  'aria-hidden-focus': { title: 'Hidden elements can still get keyboard focus', why: 'Keyboard users land on things a screen reader won\'t describe.', who: ['blind', 'motor'] },
  'list': { title: 'Lists are built incorrectly', who: ['blind'] },
  'listitem': { title: 'List items are outside a list', who: ['blind'] },
  'duplicate-id-aria': { title: 'Two elements share an ID used for labels', who: ['blind'] },
};

const WHO_BY_SC = {
  '1.1': ['blind'], '1.2': ['deaf', 'blind'], '1.3': ['blind'], '1.4': ['lowvision'],
  '2.1': ['motor', 'blind'], '2.2': ['blind', 'motor', 'cognitive'], '2.3': ['cognitive'], '2.4': ['blind', 'motor'], '2.5': ['motor'],
  '3.1': ['blind'], '3.2': ['cognitive', 'blind'], '3.3': ['cognitive', 'blind'], '4.1': ['blind', 'motor'],
};

export function wcagFromTags(tags = []) {
  return tags.map(t => /^wcag(\d)(\d)(\d{1,2})$/.exec(t)).filter(Boolean).map(m => `${m[1]}.${m[2]}.${m[3]}`);
}

function whoForSc(scs) {
  const out = new Set();
  for (const sc of scs) (WHO_BY_SC[sc.split('.').slice(0, 2).join('.')] || ['blind']).forEach(w => out.add(w));
  return out.size ? [...out] : ['blind'];
}

function firstFailure(summary = '') {
  return summary.split('\n').slice(1).map(s => s.trim()).filter(Boolean).slice(0, 2).join('; ');
}

export function fromAxe(v, doc) {
  const plain = AXE_PLAIN[v.id] || {};
  const wcag = wcagFromTags(v.tags);
  const nodes = v.nodes.map(n => {
    const target = Array.isArray(n.target) ? n.target[n.target.length - 1] : n.target;
    let el = null;
    try { el = typeof target === 'string' ? doc.querySelector(target) : null; } catch { el = null; }
    const node = { path: el ? cssPath(el) : '', snippet: el ? snippetOf(el) : n.html };
    const note = firstFailure(n.failureSummary);
    if (note) node.note = note;
    const data = v.id === 'color-contrast' && n.any && n.any[0] && n.any[0].data;
    if (data && data.fgColor && data.bgColor) {
      node.data = { fg: data.fgColor, bg: data.bgColor, ratio: data.contrastRatio, expected: parseFloat(data.expectedContrastRatio) || 4.5 };
    }
    if (el) Object.defineProperty(node, 'el', { value: el, enumerable: false });
    return node;
  });
  return {
    id: v.id,
    source: 'axe-core',
    title: plain.title || v.help,
    why: plain.why || v.description,
    impact: v.impact || 'moderate',
    blocks: Boolean(plain.blocks),
    who: plain.who || whoForSc(wcag),
    wcag: wcag.map(wcagInfo),
    law: lawRefs(plain.law || [], wcag),
    fix: plain.fix || `${v.help}.`,
    helpUrl: v.helpUrl,
    certainty: 'certain',
    nodes,
  };
}
