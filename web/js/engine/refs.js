// The standards and legal sources the checks cite. Checked against the linked sources on 12 Dec 2026.

export const SOURCES = {
  sc: {
    short: 'Supreme Court, Pragya Prasun v. Union of India (30 Apr 2025)',
    long: 'Pragya Prasun & Ors. v. Union of India & Ors., 2025 INSC 599 (W.P.(C) No. 289 of 2024 with W.P.(C) No. 49 of 2025), decided on 30 April 2025 by Justices J.B. Pardiwala and R. Mahadevan. The directions are in paragraph 18.',
    url: 'https://www.verdictum.in/pdf_upload/2025-insc-599-1708300.pdf',
  },
  sebi: {
    short: 'SEBI circular of 31 Jul 2025 on digital accessibility',
    long: 'SEBI circular SEBI/HO/ITD-1/ITD_VIAP/P/CIR/2025/111 of 31 July 2025 on the Rights of Persons with Disabilities Act, 2016: mandatory compliance by all SEBI-regulated entities, with compliance guidelines issued in September 2025.',
    url: 'https://www.sebi.gov.in/legal/circulars/sep-2025/compliance-guidelines-for-digital-accessibility-circular-rights-of-persons-with-disabilities-act-2016-and-rules-made-thereunder-mandatory-compliance-by-all-regulated-entities-dated-july-31-2025-_96862.html',
  },
  rbi: {
    short: 'RBI instructions of 14 Aug 2025 to follow the judgment',
    long: 'RBI told the entities it regulates on 14 August 2025 to comply with the Supreme Court judgment, as reported in the press; the instructions now sit in RBI\'s KYC Directions of 28 November 2025.',
    url: 'https://moneylife.in/article/supreme-court-mandates-barrierfree-banking-for-disabled-persons-rbi-issues-compliance-circular/77987.html',
  },
  gigw: {
    short: 'GIGW 3.0',
    long: 'Guidelines for Indian Government Websites and Apps (GIGW) 3.0, which conform to WCAG 2.1 Level AA.',
    url: 'https://guidelines.india.gov.in/new-features-of-gigw-3-0/',
  },
  is17802: {
    short: 'IS 17802',
    long: 'IS 17802 (Part 1): 2021 and (Part 2): 2022, the Bureau of Indian Standards accessibility standard for ICT products and services, which the judgment names.',
    url: '',
  },
};

// Directions of the Supreme Court in Pragya Prasun (paragraph 18), in short form.
export const SC_DIRECTIONS = {
  ii: 'regulated entities must undergo periodic accessibility audits by certified professionals and involve blind people in user acceptance testing',
  iii: 'RBI to allow alternative ways of verifying "liveness" in digital KYC, beyond the traditional "blinking of eyes"',
  iv: 'onboarding through video KYC (V-CIP), where blinking is not a mandatory requirement',
  v: 'KYC forms to record a customer\'s disability so that accessible services or reasonable accommodations can be given',
  vi: 'regulated entities to accept an image of a thumb impression during digital KYC',
  vii: 'RBI to strengthen OTP-based e-KYC authentication for customers',
  ix: 'sign language interpretation, closed captions and audio descriptions',
  xi: 'websites and apps to comply with the BIS accessibility standards for ICT products and services',
  xii: 'e-governance platforms and digital payment systems to be accessible',
  xiii: 'all websites, apps and digital platforms to comply with WCAG 2.1 and national standards such as GIGW',
  xv: 'a dedicated grievance mechanism for persons with disabilities to report accessibility issues',
  xvi: 'human review of KYC applications rejected because of accessibility barriers',
  xvii: 'dedicated helplines giving step-by-step help with KYC by voice or video',
};

// WCAG 2.2 success criteria at levels A and AA: [number, title, level, version that added it].
const WCAG_LIST = [
  ['1.1.1', 'Non-text Content', 'A', '2.0'],
  ['1.2.1', 'Audio-only and Video-only (Prerecorded)', 'A', '2.0'],
  ['1.2.2', 'Captions (Prerecorded)', 'A', '2.0'],
  ['1.2.3', 'Audio Description or Media Alternative (Prerecorded)', 'A', '2.0'],
  ['1.2.4', 'Captions (Live)', 'AA', '2.0'],
  ['1.2.5', 'Audio Description (Prerecorded)', 'AA', '2.0'],
  ['1.3.1', 'Info and Relationships', 'A', '2.0'],
  ['1.3.2', 'Meaningful Sequence', 'A', '2.0'],
  ['1.3.3', 'Sensory Characteristics', 'A', '2.0'],
  ['1.3.4', 'Orientation', 'AA', '2.1'],
  ['1.3.5', 'Identify Input Purpose', 'AA', '2.1'],
  ['1.4.1', 'Use of Color', 'A', '2.0'],
  ['1.4.2', 'Audio Control', 'A', '2.0'],
  ['1.4.3', 'Contrast (Minimum)', 'AA', '2.0'],
  ['1.4.4', 'Resize Text', 'AA', '2.0'],
  ['1.4.5', 'Images of Text', 'AA', '2.0'],
  ['1.4.10', 'Reflow', 'AA', '2.1'],
  ['1.4.11', 'Non-text Contrast', 'AA', '2.1'],
  ['1.4.12', 'Text Spacing', 'AA', '2.1'],
  ['1.4.13', 'Content on Hover or Focus', 'AA', '2.1'],
  ['2.1.1', 'Keyboard', 'A', '2.0'],
  ['2.1.2', 'No Keyboard Trap', 'A', '2.0'],
  ['2.1.4', 'Character Key Shortcuts', 'A', '2.1'],
  ['2.2.1', 'Timing Adjustable', 'A', '2.0'],
  ['2.2.2', 'Pause, Stop, Hide', 'A', '2.0'],
  ['2.3.1', 'Three Flashes or Below Threshold', 'A', '2.0'],
  ['2.4.1', 'Bypass Blocks', 'A', '2.0'],
  ['2.4.2', 'Page Titled', 'A', '2.0'],
  ['2.4.3', 'Focus Order', 'A', '2.0'],
  ['2.4.4', 'Link Purpose (In Context)', 'A', '2.0'],
  ['2.4.5', 'Multiple Ways', 'AA', '2.0'],
  ['2.4.6', 'Headings and Labels', 'AA', '2.0'],
  ['2.4.7', 'Focus Visible', 'AA', '2.0'],
  ['2.4.11', 'Focus Not Obscured (Minimum)', 'AA', '2.2'],
  ['2.5.1', 'Pointer Gestures', 'A', '2.1'],
  ['2.5.2', 'Pointer Cancellation', 'A', '2.1'],
  ['2.5.3', 'Label in Name', 'A', '2.1'],
  ['2.5.4', 'Motion Actuation', 'A', '2.1'],
  ['2.5.7', 'Dragging Movements', 'AA', '2.2'],
  ['2.5.8', 'Target Size (Minimum)', 'AA', '2.2'],
  ['3.1.1', 'Language of Page', 'A', '2.0'],
  ['3.1.2', 'Language of Parts', 'AA', '2.0'],
  ['3.2.1', 'On Focus', 'A', '2.0'],
  ['3.2.2', 'On Input', 'A', '2.0'],
  ['3.2.3', 'Consistent Navigation', 'AA', '2.0'],
  ['3.2.4', 'Consistent Identification', 'AA', '2.0'],
  ['3.2.6', 'Consistent Help', 'A', '2.2'],
  ['3.3.1', 'Error Identification', 'A', '2.0'],
  ['3.3.2', 'Labels or Instructions', 'A', '2.0'],
  ['3.3.3', 'Error Suggestion', 'AA', '2.0'],
  ['3.3.4', 'Error Prevention (Legal, Financial, Data)', 'AA', '2.0'],
  ['3.3.7', 'Redundant Entry', 'A', '2.2'],
  ['3.3.8', 'Accessible Authentication (Minimum)', 'AA', '2.2'],
  ['4.1.1', 'Parsing', 'A', '2.0'],
  ['4.1.2', 'Name, Role, Value', 'A', '2.0'],
  ['4.1.3', 'Status Messages', 'AA', '2.1'],
];

export const WCAG = Object.fromEntries(WCAG_LIST.map(([sc, title, level, version]) => [sc, { title, level, version }]));

const slug = title => title.toLowerCase().replace(/[(),]/g, '').replace(/\s+/g, '-');

export function wcagInfo(sc) {
  const e = WCAG[sc];
  return {
    sc,
    title: e ? e.title : '',
    level: e ? e.level : '',
    version: e ? e.version : '',
    url: e ? `https://www.w3.org/WAI/WCAG22/Understanding/${slug(e.title)}.html` : 'https://www.w3.org/TR/WCAG22/',
  };
}

// The legal and standards references for an issue. Every WCAG 2.0 or 2.1 criterion at level
// A or AA is required by direction (xiii) of the judgment and by GIGW 3.0.
export function lawRefs(keys = [], wcag = []) {
  const out = [];
  const add = key => {
    if (out.some(r => r.key === key)) return;
    if (key.startsWith('sc:')) {
      const d = key.slice(3);
      if (SC_DIRECTIONS[d]) out.push({ key, label: `Supreme Court direction (${d})`, text: SC_DIRECTIONS[d], url: SOURCES.sc.url });
    } else if (SOURCES[key]) {
      out.push({ key, label: SOURCES[key].short, text: SOURCES[key].long, url: SOURCES[key].url });
    }
  };
  keys.forEach(add);
  if (wcag.some(sc => WCAG[sc] && WCAG[sc].version !== '2.2')) { add('sc:xiii'); add('gigw'); }
  return out;
}

// Groups of people a barrier stops. Used for the "who gets stopped" summary.
export const WHO = {
  blind: 'Blind people using screen readers',
  lowvision: 'People with low vision',
  motor: 'People who use a keyboard or switch instead of touch',
  deaf: 'Deaf and hard-of-hearing people',
  face: 'People who can\'t blink on cue or pass a face check, such as acid-attack survivors',
  cognitive: 'People with cognitive or learning disabilities, and many older people',
};
