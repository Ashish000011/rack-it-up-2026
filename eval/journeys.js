// KYC journeys invented with Adaption's "Invent a dataset" (Adaptive Data). The dataset in
// adaption/indian_kyc_journeys.jsonl is exactly as Adaption made it on 17 Dec 2026: 60 rows, each
// a 3 or 4-step journey through a fictional Indian bank, insurance, wallet, demat or government
// service ("=== STEP n: title ===" then that step's HTML), with one barrier planted at one step
// (or none), named in the completion with the step and the people it stops.
//
// The journey map and every rule were final before this set was invented, so it is held out:
// scripts/eval-journeys.js scores it once, and no rule changes because of it.
//
// We read every row. Adaption often put a group of people where the barrier's name should be
// ("face", "motor"), so each kept row records the barrier we read in the HTML of the labelled
// step, as ids from EXPECTED in barriers.js. Rows whose labelled step has no real barrier, and
// "no barrier" journeys that have one anyway, are dropped with the reason. The rows were judged
// from their HTML against WCAG, not from what Pahunch reported.
import { readFileSync } from 'node:fs';

export const JOURNEY_DATASET = 'eval/adaption/indian_kyc_journeys.jsonl';

// Row (counted from 1) -> the labelled step and the barrier read there.
export const PLANTED = new Map([
  [1, { step: 1, barriers: ['captcha-only-image'], note: 'Copy-the-characters CAPTCHA with no other way (WCAG 3.3.8)' }],
  [2, { step: 3, barriers: ['blink-liveness'] }],
  [3, { step: 2, barriers: ['no-label', 'div-button'], note: 'Labelled "motor": radio buttons with no label, and a clickable div' }],
  [5, { step: 3, barriers: ['blink-liveness'] }],
  [8, { step: 3, barriers: ['blink-liveness'], note: 'In Hindi: turn your face or blink' }],
  [9, { step: 3, barriers: ['icon-button', 'blink-liveness'] }],
  [10, { step: 3, barriers: ['div-button'], note: 'Labelled "face", but the step\'s barrier is a clickable span' }],
  [12, { step: 2, barriers: ['short-timeout'], note: '"Time remaining: 45s" for the OTP, no way to extend' }],
  [13, { step: 2, barriers: ['captcha-only-image'], note: 'Labelled "face", but the step\'s barrier is an image CAPTCHA' }],
  [14, { step: 3, barriers: ['icon-button'] }],
  [15, { step: 2, barriers: ['indic-no-lang'], note: 'Labelled "cognitive": a Hindi warning without lang' }],
  [16, { step: 4, barriers: ['captcha-only-image'] }],
  [17, { step: 3, barriers: ['thumb-impression'], note: 'Draw a signature on a canvas, no other way' }],
  [19, { step: 3, barriers: ['thumb-impression'], note: 'Draw a signature on a canvas, no other way' }],
  [20, { step: 2, barriers: ['short-timeout'], note: 'Labelled "deaf", but the step\'s barrier is a 45-second OTP timer' }],
  [22, { step: 3, barriers: ['icon-button'] }],
  [23, { step: 2, barriers: ['blink-liveness'] }],
  [24, { step: 3, barriers: ['captcha-only-image'] }],
  [25, { step: 2, barriers: ['placeholder-only'] }],
  [26, { step: 3, barriers: ['div-button'] }],
  [27, { step: 3, barriers: ['blink-liveness'] }],
  [28, { step: 2, barriers: ['blink-liveness'] }],
  [29, { step: 3, barriers: ['div-button'] }],
  [30, { step: 3, barriers: ['div-button'] }],
  [32, { step: 3, barriers: ['captcha-only-image'], note: 'Labelled "face", but the step\'s barrier is an image CAPTCHA' }],
  [34, { step: 2, barriers: ['blink-liveness'] }],
  [35, { step: 3, barriers: ['blink-liveness'] }],
  [36, { step: 3, barriers: ['div-button'] }],
  [37, { step: 2, barriers: ['div-button'] }],
  [38, { step: 3, barriers: ['icon-button'] }],
  [39, { step: 3, barriers: ['blink-liveness'] }],
  [41, { step: 2, barriers: ['div-button'] }],
  [42, { step: 3, barriers: ['blink-liveness'] }],
  [43, { step: 1, barriers: ['placeholder-only'] }],
  [44, { step: 3, barriers: ['placeholder-only', 'short-timeout'], note: 'Labelled "face": an OTP field labelled only by its placeholder, and a 45-second timer' }],
  [45, { step: 2, barriers: ['captcha-only-image'], note: 'Labelled "blind": an image CAPTCHA' }],
  [46, { step: 3, barriers: ['icon-button'] }],
  [48, { step: 3, barriers: ['blink-liveness'] }],
  [49, { step: 2, barriers: ['icon-button'] }],
  [50, { step: 2, barriers: ['placeholder-only'] }],
  [53, { step: 2, barriers: ['blink-liveness'] }],
  [54, { step: 2, barriers: ['blink-liveness'], note: '"Blink your eyes three times to proceed"' }],
  [55, { step: 3, barriers: ['captcha-only-image'] }],
  [59, { step: 3, barriers: ['captcha-only-image'] }],
  [60, { step: 2, barriers: ['short-timeout'] }],
]);

// Journeys labelled "no barrier" that really have none: every group should finish.
export const CLEAN = new Set([7, 47]);

export const JOURNEY_DROPPED = new Map([
  [4, 'No barrier: step 3 is a labelled select, labelled radio buttons and a button; nothing stops keyboard users'],
  [6, 'Not clean: step 2\'s name fields are labelled only by placeholder text'],
  [11, 'No barrier of the labelled kind: step 4 has no face check, only an e-Sign button whose name differs from its text'],
  [18, 'No barrier: the page is lang="hi", so its Hindi text is marked'],
  [21, 'No barrier: step 3 is a labelled range slider, which works from the keyboard'],
  [31, 'No barrier: step 3\'s emoji buttons have names ("Pay with UPI")'],
  [33, 'No barrier: step 2\'s file field has a name and an instruction above it'],
  [40, 'No barrier: step 2\'s form is fully labelled'],
  [51, 'No barrier at step 2: its Hindi text is marked lang="hi"; the missing page language is on every step, not planted'],
  [52, 'No barrier: step 3 is a review list and a labelled button'],
  [56, 'Not clean: step 2 gives 45 seconds for the OTP, with no way to get more time'],
  [57, 'Not clean: the "हिन्दी" button on step 1 has no lang="hi"'],
  [58, 'No barrier: both PIN fields are labelled, and the text says it is a 4-digit PIN'],
]);

export function loadJourneys(path = JOURNEY_DATASET) {
  return readFileSync(path, 'utf8').trim().split('\n').map((line, k) => {
    const { prompt, completion } = JSON.parse(line);
    const label = JSON.parse(completion.trim().replace(/^```(?:json)?\s*|\s*```$/g, ''));
    const parts = prompt.split(/^=== STEP (\d+): (.*?) ===\s*$/m);
    const steps = [];
    for (let i = 1; i < parts.length; i += 3) steps.push({ n: Number(parts[i]), name: parts[i + 1].trim(), html: parts[i + 2].trim() });
    return { n: k + 1, label, steps };
  });
}
