// Barrier test pages invented with Adaption's "Invent a dataset" (Adaptive Data). The dataset in
// adaption/indic_banking_a11y_html.jsonl is exactly as Adaption made it on 12 Dec 2026: 100 rows,
// each a short HTML fragment from a fictional Indian bank, payment, insurance or government page,
// in English or an Indian language, with one planted accessibility barrier (or none) named in
// the completion. scripts/eval-rules.js checks every fragment with Pahunch and scores whether it
// finds the planted barrier. We read every row; the ones we dropped are listed below with the
// reason.
import { readFileSync } from 'node:fs';

export const BARRIER_DATASET = 'eval/adaption/indic_banking_a11y_html.jsonl';

// The barrier ids Adaption was asked to plant, and the Pahunch rules that report each one.
export const EXPECTED = {
  'no-label': ['label', 'aria-input-field-name', 'select-name'],
  'placeholder-only': ['placeholder-as-label'],
  'image-no-alt': ['image-alt', 'input-image-alt'],
  'icon-button': ['button-name'],
  'icon-link': ['link-name'],
  'indic-no-lang': ['indic-lang-missing'],
  'captcha-only-image': ['captcha-no-alternative'],
  'otp-no-autocomplete': ['otp-autofill-missing'],
  'paste-blocked': ['paste-blocked'],
  'short-timeout': ['short-time-limit'],
  'meta-refresh': ['auto-refresh-timeout'],
  'blink-liveness': ['kyc-liveness-blink'],
  'thumb-impression': ['kyc-thumb-impression'],
  'video-no-captions': ['video-captions-missing', 'video-caption'],
  'div-button': ['clickable-not-keyboard'],
  none: [],
};

// What each barrier means, in the words the dataset was invented from.
export const BARRIER_LABEL = {
  'no-label': 'Input with no label at all',
  'placeholder-only': 'Placeholder used as the only label',
  'image-no-alt': 'Informative image with no alt',
  'icon-button': 'Icon-only button with no name',
  'icon-link': 'Icon-only link with no name',
  'indic-no-lang': 'Indian-language text without its lang',
  'captcha-only-image': 'Image CAPTCHA with no alternative',
  'otp-no-autocomplete': 'OTP field without one-time-code autofill',
  'paste-blocked': 'Pasting blocked',
  'short-timeout': 'Session ends in under 2 minutes',
  'meta-refresh': 'Page refreshes or redirects by itself',
  'blink-liveness': 'Video KYC asks you to blink, no other way',
  'thumb-impression': 'Thumb impression or signature, no other way',
  'video-no-captions': 'Video with speech and no captions',
  'div-button': 'Clickable div or span, not a button',
  none: 'No barrier',
};

// Rules about the whole page rather than one part of it, such as a KYC page with no
// accessibility help line. A fragment can't show those, so they don't count for or against it.
export const PAGE_LEVEL = new Set(['kyc-accessibility-help-missing', 'kyc-disability-field-missing']);

// Rows we read and dropped, by row number (counted from 1), with the reason.
export const DROPPED = new Map([]);

// A row's prompt is a "Page: ..." line, then the HTML fragment. Split at the first tag, so it
// works whether or not the line breaks survived.
export function parseRow(line, n) {
  const { prompt, completion } = JSON.parse(line);
  const text = String(prompt);
  const at = text.indexOf('<');
  const head = at < 0 ? text : text.slice(0, at);
  return {
    n,
    page: head.replace(/^\s*Page:\s*/i, '').trim(),
    html: at < 0 ? '' : text.slice(at).trim(),
    barrier: String(completion).trim(),
  };
}

export function loadBarrierRows(path = BARRIER_DATASET) {
  return readFileSync(path, 'utf8').split('\n').filter(l => l.trim()).map((line, i) => parseRow(line, i + 1));
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Every fragment goes into the same plain English page, so only the fragment differs between
// rows. A <meta http-equiv="refresh"> only works in the head, so it is moved there.
export function wrapFragment(page, fragment) {
  const metas = [];
  const body = fragment.replace(/<meta\b[^>]*http-equiv\s*=\s*["']?refresh["']?[^>]*>/gi, m => { metas.push(m); return ''; });
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${esc(page || 'Test page')}</title>`,
    ...metas,
    '</head>',
    '<body>',
    '<main>',
    body,
    '</main>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

// Whether Pahunch found what the row planted. A barrier row passes when one of the barrier's
// rules fires. A row with no barrier passes when Pahunch reports nothing that blocks a user or
// is critical or serious; smaller notes on it are listed, not counted against it.
export function scoreRow(row, issues) {
  const found = [...new Set(issues.map(i => i.id))].filter(id => !PAGE_LEVEL.has(id));
  if (row.barrier === 'none') {
    const alarms = issues.filter(i => !PAGE_LEVEL.has(i.id) && (i.blocks || i.impact === 'critical' || i.impact === 'serious'));
    return { ok: alarms.length === 0, found, alarms: [...new Set(alarms.map(i => i.id))] };
  }
  const want = EXPECTED[row.barrier] || [];
  return { ok: want.some(id => found.includes(id)), found, alarms: [] };
}
