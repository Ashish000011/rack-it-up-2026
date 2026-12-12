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
  // More axe-core checks that real pages fail, in the same plain words.
  'input-button-name': { title: 'Form buttons have no name', why: 'A screen reader only says "button", and an empty button shows nothing on screen either, so people can\'t tell what it does.', who: ['blind', 'motor'], blocks: true, fix: 'Give the button a value that says what it does, such as value="Submit application".' },
  'aria-command-name': { title: 'Custom buttons and links have no name', why: 'A screen reader only says "button" or "link", so a blind user can\'t tell what it does.', who: ['blind', 'motor'], fix: 'Put text inside it, or add aria-label that says what it does.' },
  'aria-toggle-field-name': { title: 'Custom checkboxes and switches have no name', why: FORM_NAME, who: ['blind', 'motor'], fix: 'Add aria-label, or point aria-labelledby at the visible text next to it.' },
  'svg-img-alt': { title: 'Graphics have no text alternative', why: 'A screen reader says only "image" or skips it, so blind users miss what it shows.', who: ['blind'], fix: 'Add a <title> inside the SVG, or aria-label on it.' },
  'role-img-alt': { title: 'Elements shown as images have no text alternative', why: 'A screen reader says only "image", so blind users miss what it shows.', who: ['blind'], fix: 'Add aria-label that says what it shows.' },
  'object-alt': { title: 'Embedded objects have no text alternative', why: 'Screen readers can\'t say what the embedded content is.', who: ['blind'], fix: 'Add aria-label, or text inside the <object> that says what it is.' },
  'area-alt': { title: 'Clickable parts of an image have no name', why: 'A screen reader can\'t say where each part leads.', who: ['blind', 'motor'], fix: 'Add alt text to each <area>.' },
  'aria-required-attr': { title: 'A control is missing an ARIA attribute it needs', why: 'Screen readers can\'t say its state, such as whether a box is ticked or a menu is open.', who: ['blind'], fix: 'Add the attribute its role needs, such as aria-checked on role="checkbox".' },
  'aria-allowed-attr': { title: 'ARIA attributes are used where they aren\'t allowed', why: 'Screen readers may ignore them or announce something misleading.', who: ['blind'], fix: 'Remove the attribute, or use the role it belongs to.' },
  'aria-valid-attr-value': { title: 'An ARIA attribute has an invalid value', why: 'Screen readers can\'t use it, so they may announce the wrong state or no label.', who: ['blind'], fix: 'Use a valid value, such as aria-expanded="true", or point it at an ID that exists.' },
  'aria-valid-attr': { title: 'An ARIA attribute name is misspelt', why: 'Screen readers ignore attributes they don\'t know.', who: ['blind'], fix: 'Correct the name, such as aria-label or aria-labelledby.' },
  'aria-roles': { title: 'An ARIA role isn\'t valid', why: 'Screen readers can\'t tell what the element is.', who: ['blind'], fix: 'Use a valid role, such as "button" or "dialog", or remove it.' },
  'aria-required-children': { title: 'A list, menu or table is missing the parts it needs', why: 'Screen readers can\'t say how many items there are or move between them.', who: ['blind'], fix: 'Give it the children its role needs, such as role="option" inside role="listbox".' },
  'aria-required-parent': { title: 'Items sit outside the list, menu or table they belong to', why: 'Screen readers can\'t say how many items there are or move between them.', who: ['blind'], fix: 'Put each item inside its parent, such as role="menuitem" inside role="menu".' },
  'aria-prohibited-attr': { title: 'A label is set where screen readers ignore it', why: 'aria-label on a plain <div> or <span> isn\'t read out, so the information is lost.', who: ['blind'], fix: 'Put the text on the page, or give the element a role that can have a name.' },
  'link-in-text-block': { title: 'Links in text stand out only by colour', why: 'People with low vision or colour blindness can\'t tell the links from the text around them.', who: ['lowvision'], fix: 'Underline links in running text.' },
  'form-field-multiple-labels': { title: 'A form field has more than one label', why: 'Screen readers may read only one of them, or both in a confusing order.', who: ['blind', 'cognitive'], fix: 'Give the field one <label>, and put extra help in aria-describedby.' },
  'th-has-data-cells': { title: 'Table headers don\'t describe any cells', why: 'Screen readers can\'t say which header a value belongs to.', who: ['blind'], fix: 'Give each header cells under or beside it, or remove the empty header.' },
  'td-headers-attr': { title: 'Table cells point at headers that don\'t exist', why: 'Screen readers read the cell without its header.', who: ['blind'], fix: 'Point each headers attribute at the id of a header in the same table.' },
  'bypass': { title: 'There is no way to skip to the main content', why: 'Keyboard and screen reader users must go through the whole header and menu on every page.', who: ['blind', 'motor'], fix: 'Add a "Skip to main content" link, or put the main content in <main>.' },
  'meta-refresh': { title: 'The page reloads itself on a timer', why: 'People who read or type slowly lose their place, or the page changes before they finish.', who: ['cognitive', 'blind', 'motor'], fix: 'Remove the automatic reload, or let people turn it off or get more time.' },
  'blink': { title: 'Text blinks on its own', why: 'Moving text is hard to read and distracting, especially for people with low vision or attention difficulties.', who: ['cognitive', 'lowvision'], fix: 'Remove <blink>, or let people pause it.' },
  'marquee': { title: 'Text scrolls on its own', why: 'Moving text is hard to read and distracting, especially for people with low vision or attention difficulties.', who: ['cognitive', 'lowvision'], fix: 'Remove <marquee>, or let people pause it.' },
  'no-autoplay-audio': { title: 'Sound plays on its own', why: 'Audio that starts by itself talks over the screen reader, so blind users can\'t hear the page.', who: ['blind'], fix: 'Don\'t autoplay sound, or stop it within 3 seconds and give a pause button.' },
  'summary-name': { title: 'Expandable sections have no name', why: 'A screen reader can\'t say what the section holds.', who: ['blind'], fix: 'Put text inside the <summary>.' },
  'css-orientation-lock': { title: 'The page works in only one orientation', why: 'People whose phone or tablet is fixed to a wheelchair or stand can\'t turn it.', who: ['motor'], fix: 'Let the page work in both portrait and landscape.' },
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
