// AI naming: what Pahunch sends to the AI service, and the rules every AI answer must pass.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { applyFixes, fixStatus } from '../web/js/engine/fixes.js';
import { cssPath } from '../web/js/engine/dom.js';
import { aiCandidates, buildTask, checkName, applyName, contextOf, hintsOf, kindOf, langOfName } from '../web/js/engine/ai-names.js';
import { cleanTask, parseAnswer, providerOrder, userPrompt } from '../ai-worker/src/index.js';

const docOf = html => new JSDOM(html).window.document;
const sample = name => readFileSync(new URL(`../web/samples/${name}.html`, import.meta.url), 'utf8');

// The issues auto-fix needs, in the shape the audit gives them.
function issuesFor(doc, list) {
  return list.map(([id, selector]) => ({ id, nodes: [...doc.querySelectorAll(selector)].map(el => ({ path: cssPath(el) })) }));
}

test('only guessed names go to the AI: icon buttons and links, not a CAPTCHA or a known logo', () => {
  const doc = docOf(sample('bank-kyc'));
  const issues = issuesFor(doc, [['image-alt', 'img.logo, img.captcha-img'], ['button-name', 'button.camera'], ['link-name', 'a.refresh']]);
  const applied = applyFixes(doc, issues);
  const picked = aiCandidates(applied).map(a => kindOf(a.el));
  assert.deepEqual(picked.sort(), ['button', 'link']);
  // The element is kept for AI naming, but reports and JSON never see it.
  assert.ok(applied[0].el);
  assert.ok(!Object.keys(applied[0]).includes('el'));
  assert.ok(!JSON.stringify(applied).includes('"el"'));
});

test('a task carries the page, the text around the element, clues and the icon itself', () => {
  const doc = docOf(sample('bank-kyc'));
  const applied = applyFixes(doc, issuesFor(doc, [['button-name', 'button.camera'], ['link-name', 'a.refresh']]));
  const [camera, refresh] = aiCandidates(applied).map(a => buildTask(a, doc));
  assert.equal(camera.kind, 'button');
  assert.match(camera.context, /blink twice[^[]*\[HERE\]/);
  assert.match(camera.hint, /class: icon-btn camera/);
  assert.equal(camera.source.type, 'svg');
  assert.match(camera.page, /Asha Bank/);
  assert.equal(refresh.kind, 'link');
  assert.match(refresh.hint, /on click: newCaptcha/);
  assert.match(refresh.context, /Security check \[HERE\] Enter the characters shown above/);
});

test('the Hindi image button is sent as a picture, with its file name as a clue', () => {
  const doc = docOf(sample('gov-scholarship'));
  const applied = applyFixes(doc, issuesFor(doc, [['input-image-alt', 'input[type="image"]']]));
  const [task] = aiCandidates(applied).map(a => buildTask(a, doc));
  assert.equal(task.kind, 'image-button');
  assert.deepEqual(task.source, { type: 'url', url: 'img/submit-hi.svg', width: 220, height: 52 });
  assert.match(task.hint, /file: submit-hi\.svg/);
});

test('context stops at a sensible length and skips scripts, styles and hidden text', () => {
  const doc = docOf(`<body><script>var secret = 1</script><p hidden>hidden words</p><p>${'word '.repeat(80)}</p><button id="b"></button><p>after</p></body>`);
  const ctx = contextOf(doc.getElementById('b'));
  assert.ok(ctx.length < 260, ctx);
  assert.match(ctx, /^….*\[HERE\] after$/);
  assert.doesNotMatch(ctx, /secret|hidden words/);
});

test('hints include file names, classes, titles and inner icon names', () => {
  const doc = docOf('<a href="/help" class="nav"><i class="fa fa-question-circle"></i></a><button><svg><title>Close dialog</title></svg></button>');
  assert.match(hintsOf(doc.querySelector('a')), /link to: \/help.*icon class: fa fa-question-circle/);
  assert.match(hintsOf(doc.querySelector('button')), /icon title: Close dialog/);
});

test('good AI names pass, and their language is found from the script', () => {
  assert.deepEqual(checkName({ text: 'Take selfie', lang: 'en' }, { kind: 'button' }), { ok: true, text: 'Take selfie', lang: 'en', decorative: false, fixes: [] });
  const hi = checkName({ text: 'आवेदन जमा करें', lang: 'en' }, { kind: 'image-button' });
  assert.equal(hi.ok, true);
  assert.equal(hi.lang, 'hi');
});

test('a name keeps a more exact language when the script allows it', () => {
  assert.equal(langOfName('अर्ज सादर करा', 'mr', 'en'), 'mr', 'Marathi, as the AI says');
  assert.equal(langOfName('अर्ज सादर करा', 'hi', 'mr'), 'mr', 'the page language wins');
  assert.equal(langOfName('আবেদন করুন', 'hi', 'as'), 'as', 'Assamese in Bengali script');
  assert.equal(langOfName('आवेदन जमा करें', 'ta', 'en'), 'hi', 'a code that does not fit the script is ignored');
  assert.equal(langOfName('Pay now', 'hi', 'hi'), 'en');
});

test('Pahunch fixes small slips in AI names', () => {
  const r = checkName({ text: '"Image of a bank building."' }, { kind: 'img', hint: '', context: '' });
  assert.equal(r.text, 'A bank building.');
  assert.deepEqual(r.fixes, ['dropped "Image of"']);
  assert.equal(checkName({ text: 'Get a new code.' }, { kind: 'link' }).text, 'Get a new code');
});

test('Pahunch turns down AI names that would not help', () => {
  const no = (answer, kind = 'button') => checkName(answer, { kind, hint: '', context: '' }).reason;
  assert.match(no(null), /didn't answer/);
  assert.match(no({ error: 'quota' }), /quota/);
  assert.match(no({ text: '' }), /empty/);
  assert.match(no({ text: 'submit_btn_hi.png' }), /file name/);
  assert.match(no({ text: 'camera_icon' }), /file name/);
  const file = (text, hint) => checkName({ text }, { kind: 'img', hint, context: '' });
  assert.match(file('helpline-banner', 'file: helpline-banner.png').reason, /file name/);
  assert.match(file('notice', 'file: notice.png; class: banner').reason, /file name/);
  assert.equal(file('Aadhaar logo', 'file: aadhaar-logo.png').ok, true);
  assert.equal(file('1800-123-4567', 'file: helpline.png').ok, true);
  assert.match(no({ text: 'Icon' }), /too vague/);
  assert.match(no({ text: 'Click here' }), /too vague/);
  assert.match(no({ text: 'This button opens the camera so that you can take a live selfie for KYC' }), /too long/);
  assert.match(no({ text: '', decorative: true }), /needs a name/);
  assert.equal(checkName({ text: '', decorative: true }, { kind: 'img' }).decorative, true);
});

test('an AI name never gives away a CAPTCHA', () => {
  const r = checkName({ text: 'Distorted text reading 7KQ2M' }, { kind: 'img', hint: 'file: captcha.svg', context: '' });
  assert.equal(r.text, 'CAPTCHA image');
  assert.match(r.fixes[0], /CAPTCHA/);
});

test('a name in another language gets a lang attribute, so the right voice reads it', () => {
  const doc = docOf('<html lang="en"><body><form><input type="image" src="x.svg"><button></button></form></body></html>');
  const input = doc.querySelector('input');
  const out = applyName(input, { kind: 'image-button' }, { text: 'आवेदन जमा करें', lang: 'hi' }, 'en');
  assert.equal(input.getAttribute('alt'), 'आवेदन जमा करें');
  assert.equal(input.getAttribute('lang'), 'hi');
  assert.match(out.langNote, /lang="hi"/);
  const button = doc.querySelector('button');
  applyName(button, { kind: 'button' }, { text: 'Submit', lang: 'en' }, 'en');
  assert.equal(button.getAttribute('aria-label'), 'Submit');
  assert.equal(button.hasAttribute('lang'), false);
});

test('an issue fixed with an AI name reports as "ai" until someone checks it', () => {
  const issues = [{ id: 'button-name', nodes: [] }, { id: 'label', nodes: [] }];
  assert.deepEqual(fixStatus(issues, [{ issue: 'button-name', needsInput: false, ai: { text: 'Take selfie' } }]), { 'button-name': 'ai', label: 'manual' });
});

test('the AI service accepts only well-formed tasks', () => {
  assert.equal(cleanTask({ kind: 'img', image: 'data:image/svg+xml;base64,AAAA', context: 'x' }, 0).error, 'bad_image');
  assert.equal(cleanTask({ kind: 'img', image: 'https://example.com/a.png' }, 0).error, 'bad_image');
  assert.equal(cleanTask({ kind: 'button' }, 3).error, 'nothing_to_describe');
  const t = cleanTask({ id: 'a', kind: 'nonsense', lang: 'hi-IN', context: 'Pay now', hint: 'x'.repeat(500) }, 0);
  assert.equal(t.kind, 'img');
  assert.equal(t.lang, 'hi-in');
  assert.equal(t.hint.length, 200);
  assert.match(userPrompt({ ...t, image: null }), /There is no picture/);
});

test('the AI service reads JSON answers even when wrapped in prose or code fences', () => {
  assert.deepEqual(parseAnswer('```json\n{"text": "Take selfie", "lang": "en", "decorative": false}\n```'), { text: 'Take selfie', lang: 'en', decorative: false });
  assert.deepEqual(parseAnswer('Get a new code'), { text: 'Get a new code', lang: '', decorative: false });
  assert.deepEqual(parseAnswer({ text: 'Logo', lang: 'english', decorative: 'yes' }), { text: 'Logo', lang: '', decorative: false });
});

test('the AI service asks Adaption first only when it is switched on and has a key', () => {
  assert.deepEqual(providerOrder({}), ['cloudflare']);
  assert.deepEqual(providerOrder({ ADAPTION_API_KEY: 'k' }), ['cloudflare'], 'Adaption stays off without ADAPTION = on');
  assert.deepEqual(providerOrder({ ADAPTION: 'on' }), ['cloudflare'], 'and without a key');
  assert.deepEqual(providerOrder({ ADAPTION: 'on', ADAPTION_API_KEY: 'k' }), ['adaption', 'cloudflare']);
  assert.deepEqual(providerOrder({ ADAPTION: 'on', ADAPTION_API_KEY: 'k' }, 'cloudflare'), ['cloudflare']);
  assert.deepEqual(providerOrder({}, 'adaption'), []);
});
