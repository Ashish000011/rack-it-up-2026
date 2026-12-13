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
  'image-no-alt': ['image-alt', 'input-image-alt', 'image-hidden-informative'],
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

// Rows we read and dropped, by row number (counted from 1), with the reason. "Not clean" rows
// are labelled none but have a real barrier anyway, so they can't test false alarms; "No
// barrier" rows are labelled with a barrier that isn't really there. The rows were judged from
// their HTML against WCAG, not from what Pahunch reported.
export const DROPPED = new Map([
  [1, "Not clean: the two payment options are clickable divs that a keyboard can't reach."],
  [3, "Not clean: the labels aren't tied to their fields, so the fields have no name."],
  [7, "Not clean: the Select Center label isn't tied to its list."],
  [8, "Not clean: the label isn't tied to the file field, and its Hindi has no lang."],
  [10, "Not clean: the documents field has no label and is taken out of the Tab order."],
  [11, "Not clean: the labels aren't tied to their fields, and the gender radio buttons have no labels."],
  [13, "Not clean: the label isn't tied to the file field, and its Hindi has no lang."],
  [14, "Not clean: the labels aren't tied to their fields, and the phone field has no label at all."],
  [15, "Not clean: the labels aren't tied to their fields."],
  [18, "Not clean: the Loan Amount label isn't tied to the slider."],
  [19, "Not clean: the labels aren't tied to their fields."],
  [20, "Not clean: the PNR field has no label."],
  [21, "Not clean: the label isn't tied to its list, and its Marathi has no lang."],
  [22, "Not clean: the three fields have only placeholders as labels."],
  [24, "Not clean: the file field has no label."],
  [26, "Not clean: the Aadhaar label is a span that isn't tied to the field, and its Hindi has no lang."],
  [28, "Not clean: the label isn't tied to its field."],
  [29, "Not clean: the label isn't tied to its field."],
  [30, "Not clean: the label isn't tied to its field."],
  [31, "Not clean: the label isn't tied to its list."],
  [33, "Not clean: the labels aren't tied to their fields, and the Hindi has no lang."],
  [35, "Not clean: the Aadhaar label isn't tied to its field."],
  [36, "Not clean: the state list has no label, and the income field has only a placeholder."],
  [38, "Not clean: the label isn't tied to its field."],
  [40, "Not clean: the labels aren't tied to their fields."],
  [43, "Not clean: the label isn't tied to its field."],
  [45, "Not clean: the labels aren't tied to their fields, and the button is light grey on white."],
  [47, "Not clean: the search field has only a placeholder as its label."],
  [51, "Not clean: the Hindi word in the label has no lang."],
  [52, "Not clean: the consent checkbox has no label."],
  [53, "Not clean: the label isn't tied to its list."],
  [55, "Not clean: the Full Name label is a span that isn't tied to the field, and its Hindi has no lang."],
  [56, "Not clean: the rider label isn't tied to its radio button."],
  [57, "Not clean: the card and amount fields have only placeholders as labels."],
  [60, "No barrier: the drop area has no click handler, and a real Browse Files button does the same job."],
  [62, "No barrier: both fields have labels tied to them; the placeholders are only hints."],
  [65, "No barrier: both fields have labels tied to them; the placeholder is only a hint."],
  [66, "No barrier: every text field has a label tied to it; the placeholders are only hints. (Its list has no label, a different barrier.)"],
  [73, "Not clean: the labels aren't tied to their fields."],
  [74, "Not clean: the four account fields have only placeholders as labels."],
  [75, "Not clean: the guardian label isn't tied to its list, and the fields inside the sentences have no labels."],
  [77, "Not clean: the button shows \"Confirm Exit Request\" but its hidden name is \"Submit\"."],
  [79, "Not clean: the labels aren't tied to their fields."],
  [80, "Not clean: the joint-applicant labels aren't tied to their fields."],
  [81, "No barrier: the only image is a loading spinner, and alt=\"\" rightly marks it as decoration."],
  [83, "Not clean: the upload icon has no alt, and the file field has no label."],
  [85, "Not clean: the labels aren't tied to their fields, so the placeholders are their only names."],
  [88, "Not clean: the labels aren't tied to their fields."],
  [89, "Not clean: the radio buttons have no labels, and the other labels aren't tied to their fields."],
  [91, "Not clean: the fields in the table and inside the sentences have no labels."],
  [92, "Not clean: the checkboxes have no labels, and the relative's-name label isn't tied to its field."],
  [94, "Not clean: the three file fields have no labels."],
  [96, "Not clean: the labels aren't tied to their fields."],
]);

// A second, held-out set: Adaption invented 100 more pages on 13 December, after every rule above
// was final, and no rule was changed after we read them. Scored with `--heldout`. Rows dropped the
// same way as above, by row number, with the reason.
export const HELDOUT_DATASET = 'eval/adaption/indian_web_a11y_barriers.jsonl';
export const HELDOUT_DROPPED = new Map([
  [2, "Not clean: the Hindi in the heading and options has no lang."],
  [4, "Not clean: the Hindi label has no lang, and the guide video has no captions."],
  [15, "Not clean: the Hindi label has no lang, and the payment radio buttons have no labels."],
  [16, "Not clean: the Punjabi line has no lang, and the OTP field has no one-time-code autofill."],
  [17, "No barrier: the video is muted, loops and has no controls, so there is no speech to caption."],
  [21, "No barrier: File Claim is a real <button>, not a clickable div."],
  [24, "Not clean: the Bengali heading has no lang."],
  [33, "Not clean: the language list has no label, and its Tamil and Hindi names have no lang."],
  [36, "Not clean: the Hindi in the name label has no lang."],
  [42, "Not clean: the Hindi heading and labels have no lang."],
  [47, "Not clean: the incident-type radio buttons have no labels."],
  [48, "No barrier as labelled: the name field's only name is its placeholder, so it's placeholder-only, which Pahunch reported."],
  [50, "No barrier as labelled: the video is the muted camera feed, with no speech to caption; the real barrier is the blink test, which Pahunch reported."],
  [64, "No barrier: the Aadhaar field has a real label; the placeholder only shows the format."],
  [69, "No barrier as labelled: the mobile field has a real label; the real barrier is the unlabelled file field, which Pahunch reported."],
  [89, "No barrier: there is no OTP field (the mobile field turns autofill off, a different issue)."],
  [95, "Not clean: the FIR radio buttons have no labels."],
]);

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
