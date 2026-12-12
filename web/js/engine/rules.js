// The India rule pack: barriers in Indian KYC, payment and government journeys that generic
// WCAG checkers miss. Each rule names the people it stops, the WCAG success criteria it
// breaks, and the Supreme Court direction or regulation that requires the fix.
import { textOf, nameOf, isHidden, selfHidden, tagOf } from './a11y.js';
import { dominantScript, effectiveLang, langFits } from './scripts.js';
import { cssPath, snippetOf, handlerOf, humanize } from './dom.js';
import { wcagInfo, lawRefs } from './refs.js';

export const KYC_RE = /\b(?:e-?kyc|c?kyc|know your customer|video kyc|v-?cip|account opening|open (?:an |your |a )?(?:new )?(?:savings |bank |demat |trading )?account|aadhaar|onboarding)\b|केवाईसी|खाता खोल|आधार/i;
export const OTP_RE = /\botp\b|one[- ]?time (?:password|passcode|code|pin)|verification code|code (?:sent|we sent)|ओटीपी|वन टाइम पासवर्ड/i;
const CAMERA_RE = /camera|selfie|face|photo|कैमरा|चेहरा|सेल्फ़ी|सेल्फी/i;
const LIVENESS_RE = /\bblink(?:ing)?\b|\bwink\b|(?:turn|move|nod|shake|tilt) (?:your )?head|\bsmile\b|open (?:your )?mouth|liveness|live (?:photo|selfie)|पलक|सिर (?:घुमा|हिला)|मुस्कुरा/i;
const LIVENESS_ALT_RE = /video[- ]?kyc|v-?cip|video call with|assisted (?:kyc|mode|verification)|(?:visit|at) (?:a |any |the |your )?(?:nearest )?branch|in[- ]person|can(?:'|’|no)t (?:blink|use (?:a|the|your) camera|see the screen)|unable to (?:blink|use (?:a|the|your) camera)|otp[- ]based (?:e-?kyc|verification)|offline kyc|paper[- ]based kyc|वीडियो केवाईसी|शाखा/i;
const SIGNATURE_RE = /signature|हस्ताक्षर/i;
const SIGN_PROMPT_RE = /(?:upload|scan|draw|add|photo of|image of|specimen)[^.]{0,40}signature|signature[^.]{0,30}(?:upload|image|photo|specimen|pad|here)|हस्ताक्षर/i;
const THUMB_RE = /thumb|अंगूठ/i;
const CAPTCHA_RE = /captcha|कैप्चा/i;
const CAPTCHA_PROMPT_RE = /(?:enter|type) the (?:characters|text|letters|code|word|numbers)s? (?:you see|shown|in the (?:image|picture|box))/i;
const AUDIO_RE = /audio|listen|hear|speak|play|सुन/i;
const TIME_RE = /(\d{1,3})\s*(seconds?|secs?|minutes?|mins?|सेकंड|मिनट)(?![a-z])|(?<![\d:])(\d{1,2}):([0-5]\d)(?![\d:])/i;
const TIME_CONTEXT_RE = /expir|valid|session|time ?out|otp|resend|remaining|\bleft\b|log(?:ged)? (?:you )?out|timer|countdown|समाप्त|मान्य|बचे/i;
const EXTEND_RE = /more time|extend|add (?:\d+ )?(?:more )?(?:time|minutes?)|stay (?:logged|signed) in|keep me (?:logged|signed) in|continue (?:my )?session|समय बढ़ा/i;
const ACCESS_HELP_RE = /accessib|disab|divyang|दिव्यांग|helpline|हेल्पलाइन|sign language|assisted kyc|screen reader/i;
const ACCESS_NEEDS_RE = /disab|divyang|दिव्यांग|विकलांग|\bpwd\b|accessibility (?:need|support|requirement)|reasonable accommodation|assistance (?:needed|required)/i;
const RUPEE_CLASS_RE = /(?:^|[\s_-])(?:inr|rupee|rupees|webrupee)(?:$|[\s_-])|fa-inr|fa-rupee|icon-rupee|currency-inr|rupee-?(?:icon|sign|symbol)/i;
const RUPEE_TEXT_RE = /₹|\brs\.?|\binr\b|rupee|रु/i;
const ACTION_RE = /submit|proceed|continue|next|pay|verify|confirm|send|apply|register|log ?in|sign ?in|आगे|जमा|भुगतान|सबमिट/i;
const NOT_SELF_RE = /father|mother|spouse|nominee|guardian|parent|husband|wife|bank|branch|school|college|company|employer|business|shop|पिता|माता|पति|पत्नी|नामांकित/i;

// Purposes from WCAG 1.3.5 that KYC and payment forms ask for, most specific first.
const PURPOSES = [
  { token: 'email', re: /e-?mail|ईमेल/i, type: 'email' },
  { token: 'tel', re: /mobile|phone|contact (?:no|number)|मोबाइल|फ़ोन|फोन/i, type: 'tel' },
  { token: 'postal-code', re: /pin ?code|pincode|postal code|zip|पिन ?कोड/i },
  { token: 'bday', re: /date of birth|\bdob\b|birth ?date|जन्म (?:तिथि|तारीख)/i },
  { token: 'username', re: /user ?(?:name|id)|login id|customer id/i },
  { token: 'name', re: /\bname\b|नाम/i },
  { token: 'street-address', re: /address|पता/i },
];

const FIELD_SELECTOR = 'input, select, textarea';
const NON_TEXT_INPUTS = new Set(['hidden', 'submit', 'button', 'reset', 'image', 'checkbox', 'radio', 'file', 'range', 'color']);
const NATIVE_CONTROLS = new Set(['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'SUMMARY', 'OPTION', 'LABEL', 'VIDEO', 'AUDIO']);
const INTERACTIVE_ROLES = new Set(['button', 'link', 'checkbox', 'radio', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'switch', 'combobox', 'textbox', 'slider', 'spinbutton', 'treeitem', 'gridcell']);

export function isTextField(el) {
  const tag = tagOf(el);
  if (tag === 'TEXTAREA') return true;
  if (tag !== 'INPUT') return false;
  return !NON_TEXT_INPUTS.has((el.getAttribute('type') || 'text').toLowerCase());
}

function prevText(el) {
  let text = '';
  for (let n = el.previousSibling; n; n = n.previousSibling) {
    if (n.nodeType === 3) text = n.nodeValue + text;
    else if (n.nodeType === 1) {
      if (n.matches(FIELD_SELECTOR) || n.querySelector(FIELD_SELECTOR)) break;
      text = textOf(n) + text;
    }
    if (text.trim()) break;
  }
  return text.trim().slice(-80);
}

function parentText(el) {
  const p = el.parentElement;
  if (!p || p.querySelectorAll(FIELD_SELECTOR).length > 1) return '';
  const t = textOf(p).trim();
  return t.length <= 120 ? t : '';
}

// What a field is about, from the most to the least reliable source.
function fieldSources(el) {
  return [
    nameOf(el).name,
    `${humanize(el.getAttribute('name'))} ${humanize(el.id)}`,
    el.getAttribute('placeholder') || '',
    el.getAttribute('aria-label') || '',
    el.getAttribute('title') || '',
    prevText(el),
    parentText(el),
  ];
}

export const contextText = el => fieldSources(el).join(' ').replace(/\s+/g, ' ').trim();

export function purposeOf(el) {
  const sources = fieldSources(el);
  const all = sources.join(' ');
  if (OTP_RE.test(all) || CAPTCHA_RE.test(all) || el.getAttribute('maxlength') === '1') return null;
  const type = (el.getAttribute('type') || '').toLowerCase();
  for (const source of sources) {
    if (!source.trim()) continue;
    for (const p of PURPOSES) {
      if (!p.re.test(source)) continue;
      if (p.token === 'name' && NOT_SELF_RE.test(source)) return null;
      return p.token;
    }
  }
  const byType = PURPOSES.find(p => p.type && p.type === type);
  return byType ? byType.token : null;
}

// The innermost visible elements whose text matches `re`.
function textHits(doc, re, limit = 5) {
  const hits = [];
  const root = doc.body || doc.documentElement;
  const visit = el => {
    if (hits.length >= limit) return true;
    if (selfHidden(el)) return false;
    let found = false;
    for (const c of el.children) if (visit(c)) found = true;
    if (found) return true;
    const own = tagOf(el) === 'IMG' ? (el.getAttribute('alt') || '') : textOf(el);
    if (re.test(own)) { hits.push(el); return true; }
    return false;
  };
  if (root) visit(root);
  return hits;
}

function controlsMatching(doc, re) {
  return [...doc.querySelectorAll('button, a, input[type="button"], input[type="submit"], [role="button"], [role="link"]')]
    .filter(el => !isHidden(el) && re.test(`${nameOf(el).name} ${el.getAttribute('title') || ''}`));
}

export function otpFields(doc, pageText = '') {
  const fields = [];
  const groups = new Map();
  for (const el of doc.querySelectorAll('input')) {
    if (!isTextField(el) || isHidden(el)) continue;
    if (el.getAttribute('maxlength') === '1') {
      if (!groups.has(el.parentElement)) groups.set(el.parentElement, []);
      groups.get(el.parentElement).push(el);
    } else if (/one-time-code/i.test(el.getAttribute('autocomplete') || '') || OTP_RE.test(contextText(el))) {
      fields.push({ el, boxes: [el], split: false });
    }
  }
  for (const [parent, boxes] of groups) {
    if (boxes.length < 4) continue;
    const near = `${textOf(parent.parentElement || parent)} ${parent.getAttribute('aria-label') || ''} ${humanize(parent.id)} ${humanize(parent.getAttribute('class'))}`;
    if (OTP_RE.test(near) || OTP_RE.test(pageText)) fields.push({ el: boxes[0], boxes, split: true });
  }
  return fields;
}

// Clickable with a mouse or finger, but not reachable or usable with a keyboard.
export function clickOnly(el) {
  if (handlerOf(el, 'onclick') == null && handlerOf(el, 'onmousedown') == null && handlerOf(el, 'onmouseup') == null) return false;
  const tag = tagOf(el);
  if (NATIVE_CONTROLS.has(tag) || tag === 'BODY' || tag === 'HTML') return false;
  if (tag === 'A' && el.hasAttribute('href')) return false;
  const role = (el.getAttribute('role') || '').trim();
  const tabindex = el.getAttribute('tabindex');
  return !(INTERACTIVE_ROLES.has(role) && tabindex !== null && Number(tabindex) >= 0);
}

// A rupee symbol drawn by an icon font or background image, with no text for screen readers.
export function silentRupee(el) {
  if (!RUPEE_CLASS_RE.test(`${el.getAttribute('class') || ''} ${el.id || ''}`)) return false;
  const txt = textOf(el).trim();
  if (txt && txt !== '`' && RUPEE_TEXT_RE.test(txt)) return false;
  if (el.getAttribute('aria-label') || el.getAttribute('title')) return false;
  if (tagOf(el) === 'SVG' && el.querySelector('title')) return false;
  if (el.getAttribute('aria-hidden') === 'true') {
    const around = el.parentElement ? textOf(el.parentElement) : '';
    if (RUPEE_TEXT_RE.test(around)) return false;
  }
  return true;
}

function secondsIn(text) {
  const m = TIME_RE.exec(text);
  if (!m) return null;
  if (m[3] !== undefined) return Number(m[3]) * 60 + Number(m[4]);
  return /^(?:min|मिनट)/i.test(m[2]) ? Number(m[1]) * 60 : Number(m[1]);
}

const announced = el => Boolean(el.closest('[aria-live], [role="timer"], [role="status"], [role="alert"]'));
const fmtSecs = s => (s < 60 ? `${s} seconds` : s % 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s / 60} minute${s === 60 ? '' : 's'}`);
// A UPI QR code or a CAPTCHA, going by its file name, id or class.
const INFORMATIVE_IMG_RE = /(?:^|[^a-z0-9])(captcha|qr(?:[-_ ]?code)?)(?:[^a-z0-9]|$)/i;
// Class names sites use for text that only screen readers get.
const SR_ONLY_RE = /(?:^|\s)(?:sr-only|visually-hidden|screen-reader-text|screenreader-only|sr-text|u-visually-hidden|hidden-accessible)(?:\s|$)/i;
// Words, keeping the vowel signs of Indian scripts (\p{M}) inside them.
const wordsOf = text => String(text).toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);

// The words a sighted person sees on a control: its text, minus hidden parts, icons and
// screen-reader-only text. Images add nothing, because what shows is a picture, not words.
function shownText(el) {
  if (tagOf(el) === 'INPUT') return el.getAttribute('value') || '';
  const walk = node => {
    let out = '';
    for (const n of node.childNodes) {
      if (n.nodeType === 3) { out += n.nodeValue; continue; }
      if (n.nodeType !== 1 || selfHidden(n) || ['SVG', 'IMG'].includes(tagOf(n)) || SR_ONLY_RE.test(n.getAttribute('class') || '')) continue;
      out += ` ${walk(n)} `;
    }
    return out;
  };
  return walk(el).replace(/\s+/g, ' ').trim();
}

const attrText = el => ['id', 'class', 'name', 'src', 'alt', 'title', 'aria-label', 'style'].map(a => el.getAttribute(a)).filter(Boolean).join(' ');

export const RULES = [
  {
    id: 'kyc-liveness-blink',
    title: 'Proving you are "live" needs a blink or a face movement',
    why: 'The page asks people to blink, smile or move their head for the camera, with no other way through. People who can\'t blink on cue, such as many acid-attack survivors, and blind people who can\'t see the camera prompt, can\'t finish KYC.',
    impact: 'critical', blocks: true, who: ['face', 'blind'], wcag: [],
    law: ['sc:iii', 'sc:iv', 'sc:vii', 'sc:xvi', 'rbi'],
    fix: 'Offer other ways on the same screen: video KYC with an official (no blinking needed), Aadhaar OTP e-KYC, or assisted KYC. Let a person review attempts the camera rejects.',
    check(ctx) {
      if (!LIVENESS_RE.test(ctx.text)) return [];
      if (!ctx.kyc && !CAMERA_RE.test(ctx.text)) return [];
      if (LIVENESS_ALT_RE.test(ctx.text)) return [];
      return textHits(ctx.doc, LIVENESS_RE, 3).map(el => ({ el }));
    },
  },
  {
    id: 'kyc-thumb-impression',
    title: 'Only a signature is accepted, not a thumb impression',
    why: 'Many blind people and people with some physical disabilities sign with a thumb impression. The page asks for a signature and never mentions a thumb impression.',
    impact: 'serious', blocks: false, who: ['blind', 'motor'], wcag: [],
    law: ['sc:vi', 'rbi'],
    fix: 'Say "signature or thumb impression" wherever you ask for a signature, and accept an image of a thumb impression.',
    check(ctx) {
      if (!ctx.kyc || THUMB_RE.test(ctx.text) || !SIGNATURE_RE.test(ctx.text)) return [];
      const hits = [];
      for (const el of ctx.doc.querySelectorAll('input')) {
        if ((el.getAttribute('type') || '').toLowerCase() === 'file' && SIGNATURE_RE.test(contextText(el))) hits.push({ el });
      }
      if (!hits.length) hits.push(...textHits(ctx.doc, SIGN_PROMPT_RE, 2).map(el => ({ el })));
      return hits;
    },
  },
  {
    id: 'captcha-no-alternative',
    title: 'The CAPTCHA can only be solved by looking at it',
    why: 'A picture of distorted letters has no audio or other option, so blind and many low-vision people can\'t get past it.',
    impact: 'critical', blocks: true, who: ['blind', 'lowvision', 'cognitive'], wcag: ['1.1.1', '3.3.8'],
    law: [],
    fix: 'Add an audio CAPTCHA or a non-visual check such as an OTP, or drop the CAPTCHA and use server-side bot protection.',
    check(ctx) {
      const { doc } = ctx;
      const visuals = [...doc.querySelectorAll('img, canvas, svg, input, div, span')].filter(el => {
        const tag = tagOf(el);
        if (tag === 'INPUT' && (el.getAttribute('type') || '').toLowerCase() !== 'image') return false;
        if ((tag === 'DIV' || tag === 'SPAN') && !/background/i.test(el.getAttribute('style') || '')) return false;
        return CAPTCHA_RE.test(attrText(el)) && !isHidden(el);
      });
      const inputs = [...doc.querySelectorAll('input')].filter(el => isTextField(el)
        && (CAPTCHA_RE.test(`${attrText(el)} ${contextText(el)}`) || CAPTCHA_PROMPT_RE.test(contextText(el))));
      if (!visuals.length && !inputs.length) return [];
      if (doc.querySelector('.g-recaptcha, .h-captcha, iframe[src*="recaptcha"], iframe[src*="hcaptcha"], [data-sitekey]')) return [];
      if (doc.querySelector('audio') || controlsMatching(doc, AUDIO_RE).length) return [];
      return (visuals.length ? visuals : inputs).slice(0, 3).map(el => ({ el }));
    },
  },
  {
    id: 'paste-blocked',
    title: 'Pasting is blocked',
    why: 'Screen reader users, people with motor or memory difficulties, and password managers rely on pasting an OTP or account number. Blocking paste forces people to retype it character by character.',
    impact: 'serious', blocks: false, who: ['blind', 'motor', 'cognitive'], wcag: ['3.3.8'],
    law: [],
    fix: 'Remove the code that cancels the paste event.',
    check(ctx) {
      const hits = [];
      for (const el of ctx.doc.querySelectorAll('*')) {
        const h = handlerOf(el, 'onpaste') ?? (isTextField(el) ? handlerOf(el, 'ondrop') : null);
        if (h == null || !/false|preventDefault|stopPropagation|alert/i.test(h)) continue;
        hits.push({ el, note: `Cancels paste: ${h.trim().slice(0, 50)}` });
      }
      if (!hits.length && /addEventListener\(\s*['"]paste['"][\s\S]{0,300}?(?:preventDefault|return\s+false)|\.on\(\s*['"][^'"]*\bpaste\b[\s\S]{0,300}?(?:preventDefault|return\s+false)|\.onpaste\s*=/i.test(ctx.source)) {
        hits.push({ el: ctx.doc.body, likely: true, note: 'A script on the page cancels pasting' });
      }
      return hits;
    },
  },
  {
    id: 'otp-autofill-missing',
    title: 'The OTP box doesn\'t accept SMS autofill',
    why: 'Without autocomplete="one-time-code", phones can\'t offer to fill in the OTP from the SMS. People who are blind, have tremors or find typing hard must switch apps and copy six digits before the timer runs out.',
    impact: 'moderate', blocks: false, who: ['blind', 'motor', 'cognitive', 'lowvision'], wcag: [],
    law: [], certainty: 'advice',
    fix: 'Add autocomplete="one-time-code" and inputmode="numeric" to the OTP field (on the first box if it is split into boxes).',
    check(ctx) {
      return otpFields(ctx.doc, ctx.text)
        .filter(f => !/one-time-code/i.test(f.el.getAttribute('autocomplete') || ''))
        .map(f => ({ el: f.el, note: f.split ? `Split into ${f.boxes.length} one-digit boxes` : '', data: { split: f.split, boxes: f.boxes.length } }));
    },
  },
  {
    id: 'short-time-limit',
    title: 'A short time limit with no way to get more time',
    why: 'Screen reader users, people with motor disabilities and people who read slowly often need more time. A short countdown with no way to extend it locks them out.',
    impact: 'serious', blocks: false, who: ['blind', 'motor', 'cognitive'], wcag: ['2.2.1'],
    law: [],
    fix: 'Let people extend the time limit (a "Give me more time" button) and warn them before it runs out. Announce the warning to screen readers once, not every second.',
    check(ctx) {
      const { doc } = ctx;
      if (controlsMatching(doc, EXTEND_RE).length) return [];
      const hits = [];
      for (const el of textHits(doc, TIME_RE, 8)) {
        const own = textOf(el);
        const around = `${own} ${el.parentElement ? textOf(el.parentElement) : ''} ${el.getAttribute('class') || ''} ${el.id || ''}`;
        if (!TIME_CONTEXT_RE.test(around)) continue;
        const secs = secondsIn(own);
        if (!secs || secs > 180) continue;
        hits.push({ el, note: `Time limit: ${fmtSecs(secs)}${announced(el) ? '' : '. The countdown isn\'t announced to screen readers'}`, data: { secs } });
      }
      return hits.slice(0, 3);
    },
  },
  {
    id: 'auto-refresh-timeout',
    title: 'The page reloads or logs out on a timer',
    why: 'The page sends people away after a fixed time without warning them or letting them ask for more time, so anyone who needs longer loses their progress.',
    impact: 'serious', blocks: false, who: ['blind', 'motor', 'cognitive'], wcag: ['2.2.1'],
    law: [],
    fix: 'Remove the timed reload. Warn people before the session ends and let them extend it.',
    check(ctx) {
      const hits = [];
      for (const m of ctx.doc.querySelectorAll('meta')) {
        const eq = (m.getAttribute('http-equiv') || m.getAttribute('data-ph-http-equiv') || '').toLowerCase();
        if (eq !== 'refresh') continue;
        const secs = parseFloat(m.getAttribute('content') || '');
        if (secs > 0 && secs < 72000) hits.push({ el: m, note: `Reloads or redirects after ${fmtSecs(secs)}` });
      }
      if (!hits.length && /setTimeout\s*\([\s\S]{0,200}?(?:location(?:\.href)?\s*=|location\.(?:replace|assign)|logout|signout|sessionExpired)/i.test(ctx.source)) {
        hits.push({ el: ctx.doc.documentElement, likely: true, note: 'A script sends people away after a fixed time' });
      }
      return hits;
    },
  },
  {
    id: 'indic-lang-missing',
    title: 'Indian-language text is read with the wrong voice',
    why: 'Hindi or other Indian-language text isn\'t marked with its language, so screen readers read it with an English voice: it comes out garbled or is skipped.',
    impact: 'serious', blocks: false, who: ['blind'], wcag: ['3.1.2'],
    law: [],
    fix: 'Mark the text with its language, for example lang="hi" for Hindi or lang="ta" for Tamil.',
    check(ctx) {
      const { doc } = ctx;
      const hits = [];
      const seen = new Set();
      const root = doc.body || doc.documentElement;
      if (!root) return hits;
      const walker = doc.createTreeWalker(root, 4);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        if (!el || seen.has(el)) continue;
        const ds = dominantScript(n.nodeValue, 2);
        if (!ds || isHidden(el)) continue;
        const lang = effectiveLang(el);
        if (langFits(lang, ds.script)) continue;
        seen.add(el);
        hits.push({ el, note: `${ds.script.label} text marked as ${lang ? `"${lang}"` : 'no language'}`, data: { lang: ds.script.lang } });
      }
      for (const el of root.querySelectorAll('[alt], [aria-label], [placeholder], [title], input[value]')) {
        if (seen.has(el) || isHidden(el)) continue;
        for (const a of ['alt', 'aria-label', 'placeholder', 'title', 'value']) {
          const ds = dominantScript(el.getAttribute(a) || '', 2);
          if (!ds || langFits(effectiveLang(el), ds.script)) continue;
          seen.add(el);
          hits.push({ el, note: `${ds.script.label} ${a} text marked with the wrong language`, data: { lang: ds.script.lang } });
          break;
        }
      }
      return hits;
    },
  },
  {
    id: 'rupee-symbol-silent',
    title: 'The ₹ symbol is silent for screen readers',
    why: 'The rupee sign is drawn with an icon font or image and has no text, so a screen reader reads "1,250" with no currency, or reads a stray character.',
    impact: 'moderate', blocks: false, who: ['blind'], wcag: ['1.1.1'],
    law: ['sc:xii'],
    fix: 'Use the ₹ character (U+20B9) in the text, or give the icon role="img" and aria-label="Rupees".',
    check(ctx) {
      return [...ctx.doc.querySelectorAll('i, span, em, b, svg, div')]
        .filter(el => !isHidden(el) || el.getAttribute('aria-hidden') === 'true')
        .filter(silentRupee)
        .map(el => ({ el, note: textOf(el).trim() === '`' ? 'The old rupee font trick: screen readers say "grave accent"' : '' }));
    },
  },
  {
    id: 'clickable-not-keyboard',
    title: 'A control works only with a mouse or touch',
    why: 'Something that acts as a button is a plain element with a click handler. Keyboard and switch users can\'t reach it, and screen readers don\'t say it\'s a button.',
    impact: 'serious', blocks: false, who: ['blind', 'motor'], wcag: ['2.1.1', '4.1.2'],
    law: [],
    fix: 'Use a real <button type="button"> (or a link with an href), which works with the keyboard and is announced as a button.',
    check(ctx) {
      const hits = [];
      for (const el of ctx.doc.querySelectorAll('*')) {
        if (!clickOnly(el) || isHidden(el)) continue;
        const label = nameOf(el).name;
        hits.push({ el, note: `"${label.slice(0, 40)}" can't be reached with a keyboard`, blocks: ACTION_RE.test(label) });
      }
      return hits;
    },
  },
  {
    id: 'input-purpose-missing',
    title: 'Personal-detail fields don\'t say what they\'re for',
    why: 'Fields for your own name, mobile number, PIN code or date of birth lack autocomplete, so browsers can\'t fill them in and assistive tools can\'t explain them. Typing everything again is hard for people with motor or memory difficulties.',
    impact: 'moderate', blocks: false, who: ['motor', 'cognitive', 'lowvision'], wcag: ['1.3.5'],
    law: [],
    fix: 'Add the matching autocomplete value, such as autocomplete="tel" for a mobile number.',
    check(ctx) {
      const hits = [];
      for (const el of ctx.doc.querySelectorAll('input, textarea')) {
        if (!isTextField(el) || isHidden(el) || el.hasAttribute('readonly') || el.hasAttribute('disabled')) continue;
        const ac = (el.getAttribute('autocomplete') || '').trim().toLowerCase();
        if (ac && ac !== 'on' && ac !== 'off') continue;
        const token = purposeOf(el);
        if (token) hits.push({ el, note: `Add autocomplete="${token}"`, data: { token } });
      }
      return hits;
    },
  },
  {
    id: 'image-hidden-informative',
    title: 'A QR code or CAPTCHA is hidden from screen readers',
    why: 'The image has an empty alt, which tells screen readers to skip it as decoration. Blind people never learn there is a UPI QR code to pay with, or a CAPTCHA in their way.',
    impact: 'serious', blocks: false, who: ['blind'], wcag: ['1.1.1'],
    law: [],
    fix: 'Give the image alt text that says what it is, such as "UPI QR code to pay Rs 500 to Ramesh Stores" or "CAPTCHA image", and put the UPI ID or an audio or OTP option next to it.',
    check(ctx) {
      const hits = [];
      for (const el of ctx.doc.querySelectorAll('img, input')) {
        if (tagOf(el) === 'INPUT' && (el.getAttribute('type') || '').toLowerCase() !== 'image') continue;
        const alt = el.getAttribute('alt');
        const role = (el.getAttribute('role') || '').trim().toLowerCase();
        const decorative = (alt !== null && !alt.trim()) || role === 'presentation' || role === 'none';
        if (!decorative || isHidden(el) || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title')) continue;
        const what = INFORMATIVE_IMG_RE.exec(['src', 'id', 'class', 'name'].map(a => el.getAttribute(a) || '').join(' '));
        if (what) hits.push({ el, note: /captcha/i.test(what[1]) ? 'A CAPTCHA image with alt=""' : 'A QR code image with alt=""' });
      }
      return hits;
    },
  },
  {
    id: 'label-not-in-name',
    title: 'A button\'s hidden name doesn\'t match the words on it',
    why: 'Its aria-label replaces the words people see. Someone using voice control who says the words on the button gets nothing, and a screen reader announces a different name.',
    impact: 'serious', blocks: false, who: ['motor', 'blind'], wcag: ['2.5.3'],
    law: [], covers: ['label-content-name-mismatch'],
    fix: 'Start the aria-label with the words shown on the button, or remove the aria-label so the visible words become its name.',
    check(ctx) {
      const hits = [];
      const sel = 'button[aria-label], a[href][aria-label], input[aria-label], [role="button"][aria-label], [role="link"][aria-label], [role="tab"][aria-label], [role="menuitem"][aria-label]';
      for (const el of ctx.doc.querySelectorAll(sel)) {
        if (tagOf(el) === 'INPUT' && !/^(submit|button|reset)$/i.test(el.getAttribute('type') || '')) continue;
        if (isHidden(el)) continue;
        const text = shownText(el);
        const shown = wordsOf(text);
        const named = wordsOf(el.getAttribute('aria-label'));
        if (!named.length || shown.join('').length < 2) continue;
        if (` ${named.join(' ')} `.includes(` ${shown.join(' ')} `)) continue;
        // Words in one script and a name in another (हिंदी and "Hindi") may be the same word.
        const scriptOf = words => (dominantScript(words.join(' '), 1) || { script: { name: 'Latin' } }).script.name;
        if (scriptOf(shown) !== scriptOf(named)) continue;
        // Only a clear mismatch: no word of three letters or more is shared.
        if (shown.some(w => w.length >= 3 && named.includes(w))) continue;
        hits.push({ el, note: `Shows "${text.slice(0, 40)}", but its name is "${el.getAttribute('aria-label').trim().slice(0, 40)}"` });
      }
      return hits;
    },
  },
  {
    id: 'placeholder-as-label',
    title: 'Fields are labelled only by placeholder text',
    why: 'The hint inside the box disappears as soon as you type, is often too faint to read, and some screen readers don\'t read it.',
    impact: 'moderate', blocks: false, who: ['cognitive', 'lowvision', 'blind'], wcag: ['3.3.2'],
    law: [],
    fix: 'Add a visible <label> for the field. Keep the placeholder only for an example value.',
    check(ctx) {
      const hits = [];
      for (const el of ctx.doc.querySelectorAll('input, textarea')) {
        if (!isTextField(el) || isHidden(el)) continue;
        const n = nameOf(el);
        if (n.source === 'placeholder') hits.push({ el, note: `Only "${n.name.slice(0, 40)}" inside the box` });
      }
      return hits;
    },
  },
  {
    id: 'video-captions-missing',
    title: 'A video has no captions',
    why: 'Deaf and hard-of-hearing people can\'t follow spoken instructions in a video without captions.',
    impact: 'serious', blocks: false, who: ['deaf'], wcag: ['1.2.2'],
    law: ['sc:ix'], covers: ['video-caption'],
    fix: 'Add a captions track: <track kind="captions" src="captions.vtt" srclang="hi" label="Hindi">.',
    check(ctx) {
      return [...ctx.doc.querySelectorAll('video')]
        .filter(v => ![...v.querySelectorAll('track')].some(t => /^(captions|subtitles)$/i.test(t.getAttribute('kind') || 'subtitles')))
        .map(el => ({ el }));
    },
  },
  {
    id: 'kyc-accessibility-help-missing',
    title: 'No accessibility help on the KYC journey',
    why: 'The page gives disabled customers no helpline, assisted route or way to report a barrier. When something here stops them, they have nowhere to turn.',
    impact: 'moderate', blocks: false, who: ['blind', 'face', 'deaf', 'motor', 'cognitive'], wcag: [],
    law: ['sc:xv', 'sc:xvii'],
    fix: 'Show an accessibility helpline offering step-by-step help by voice or video, and a way to report an accessibility problem.',
    check(ctx) {
      if (!ctx.kyc || ACCESS_HELP_RE.test(ctx.text)) return [];
      return [{ el: ctx.doc.querySelector('main') || ctx.doc.body }];
    },
  },
  {
    id: 'kyc-disability-field-missing',
    title: 'The KYC form can\'t record accessibility needs',
    why: 'The form never asks whether the customer needs accessibility support, so the bank can\'t offer the right help or reasonable accommodation.',
    impact: 'minor', blocks: false, who: ['blind', 'face', 'deaf', 'motor'], wcag: [],
    law: ['sc:v'],
    fix: 'Add an optional question: "Do you need any accessibility support?", with choices such as screen reader, can\'t blink or use the camera, and thumb impression.',
    check(ctx) {
      if (!ctx.kyc) return [];
      const fields = [...ctx.doc.querySelectorAll(FIELD_SELECTOR)].filter(el => tagOf(el) !== 'INPUT' || !NON_TEXT_INPUTS.has((el.getAttribute('type') || 'text').toLowerCase()) || /^(file|checkbox|radio)$/i.test(el.getAttribute('type') || ''));
      // Count questions, not inputs: radio buttons (or checkboxes) that share a name answer one
      // question. Without this, two yes/no consent pop-ups on a bank's home page that only links
      // to its KYC pages looked like a four-field KYC form.
      const groups = new Set();
      const questions = fields.filter(el => {
        const type = (el.getAttribute('type') || '').toLowerCase();
        const name = el.getAttribute('name');
        if (tagOf(el) !== 'INPUT' || !/^(radio|checkbox)$/.test(type) || !name) return true;
        const key = `${type}:${name}`;
        if (groups.has(key)) return false;
        groups.add(key);
        return true;
      });
      if (questions.length < 3 || ACCESS_NEEDS_RE.test(ctx.text)) return [];
      return [{ el: ctx.doc.querySelector('form') || ctx.doc.querySelector('main') || ctx.doc.body }];
    },
  },
];

function toIssue(rule, hits) {
  const nodes = hits.map(h => {
    const node = { path: cssPath(h.el), snippet: snippetOf(h.el) };
    if (h.note) node.note = h.note;
    if (h.data) node.data = h.data;
    Object.defineProperty(node, 'el', { value: h.el, enumerable: false });
    return node;
  });
  return {
    id: rule.id,
    source: 'pahunch',
    title: rule.title,
    why: rule.why,
    impact: rule.impact,
    blocks: rule.blocks === true || hits.some(h => h.blocks),
    who: rule.who,
    wcag: rule.wcag.map(wcagInfo),
    law: lawRefs(rule.law, rule.wcag),
    fix: rule.fix,
    certainty: hits.some(h => h.likely) ? 'likely' : (rule.certainty || 'certain'),
    covers: rule.covers || [],
    nodes,
  };
}

export function runIndiaRules(ctx) {
  const issues = [];
  for (const rule of RULES) {
    let hits;
    try {
      hits = rule.check(ctx) || [];
    } catch (err) {
      if (ctx.errors) ctx.errors.push(`${rule.id}: ${err.message}`);
      continue;
    }
    if (hits.length) issues.push(toIssue(rule, hits));
  }
  return issues;
}
