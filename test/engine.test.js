import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auditHtml, fixHtml } from '../lib/node.js';
import { readPage } from '../web/js/engine/reader.js';
import { scoreOf } from '../web/js/engine/audit.js';

const page = (body, { lang = 'en', head = '' } = {}) =>
  `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>Test page</title>${head}</head><body><main>${body}</main></body></html>`;
const ids = r => r.issues.map(i => i.id);
const issue = (r, id) => r.issues.find(i => i.id === id);
const KYC = '<h1>Complete your KYC</h1>';

test('blink-only liveness checks are flagged, and ones with video KYC are not', async () => {
  const bad = await auditHtml(page(`${KYC}<p>Look at the camera and blink twice.</p>`));
  assert.ok(ids(bad).includes('kyc-liveness-blink'));
  assert.equal(issue(bad, 'kyc-liveness-blink').blocks, true);
  const good = await auditHtml(page(`${KYC}<p>Look at the camera and blink twice.</p><p>Can't blink? Choose video KYC instead.</p>`));
  assert.ok(!ids(good).includes('kyc-liveness-blink'));
});

test('signature-only uploads are flagged on KYC pages', async () => {
  const bad = await auditHtml(page(`${KYC}<label for="s">Upload your signature</label><input type="file" id="s">`));
  assert.ok(ids(bad).includes('kyc-thumb-impression'));
  const good = await auditHtml(page(`${KYC}<label for="s">Upload your signature or thumb impression</label><input type="file" id="s">`));
  assert.ok(!ids(good).includes('kyc-thumb-impression'));
});

test('image CAPTCHAs without an audio option are flagged', async () => {
  const captcha = '<img src="captcha.png" class="captcha" alt="CAPTCHA"><input name="captcha" aria-label="Enter the characters">';
  assert.ok(ids(await auditHtml(page(captcha))).includes('captcha-no-alternative'));
  const withAudio = await auditHtml(page(`${captcha}<button type="button">Listen to the code</button>`));
  assert.ok(!ids(withAudio).includes('captcha-no-alternative'));
});

test('blocked paste is flagged, and the snippet shows the handler', async () => {
  const r = await auditHtml(page('<label>OTP <input name="otp" onpaste="return false"></label>'));
  const i = issue(r, 'paste-blocked');
  assert.ok(i);
  assert.match(i.nodes[0].snippet, /onpaste="return false"/);
});

test('split OTP boxes without SMS autofill are flagged', async () => {
  const boxes = Array.from({ length: 6 }, () => '<input maxlength="1">').join('');
  const r = await auditHtml(page(`<p>Enter the OTP sent to your phone</p><div class="otp">${boxes}</div>`));
  assert.equal(issue(r, 'otp-autofill-missing').nodes[0].data.boxes, 6);
  assert.ok(ids(r).includes('label'), 'axe-core reports the unlabelled boxes');
  const filled = await auditHtml(page(`<p>Enter the OTP</p><input aria-label="OTP" autocomplete="one-time-code">`));
  assert.ok(!ids(filled).includes('otp-autofill-missing'));
});

test('short time limits are flagged unless there is a way to get more time', async () => {
  const r = await auditHtml(page('<p>OTP valid for 30 seconds</p>'));
  assert.equal(issue(r, 'short-time-limit').nodes[0].data.secs, 30);
  const countdown = await auditHtml(page('<p class="timer">Session expires in <span id="t">0:45</span></p>'));
  assert.equal(issue(countdown, 'short-time-limit').nodes[0].data.secs, 45);
  assert.ok(!ids(await auditHtml(page('<p>OTP valid for 30 seconds</p><button>Give me more time</button>'))).includes('short-time-limit'));
  assert.ok(!ids(await auditHtml(page('<p>Office hours 10:00 to 17:00</p>'))).includes('short-time-limit'));
});

test('timed reloads are flagged', async () => {
  const r = await auditHtml(page('<p>Hello</p>', { head: '<meta http-equiv="refresh" content="60;url=logout.html">' }));
  assert.ok(ids(r).includes('auto-refresh-timeout'));
});

test('Hindi text without lang="hi" is flagged, and marked text is not', async () => {
  const r = await auditHtml(page('<p>ओटीपी किसी के साथ साझा न करें</p>'));
  assert.equal(issue(r, 'indic-lang-missing').nodes[0].data.lang, 'hi');
  const ok = await auditHtml(page('<p lang="hi">ओटीपी किसी के साथ साझा न करें</p>'));
  assert.ok(!ids(ok).includes('indic-lang-missing'));
  const tamil = await auditHtml(page('<p>உங்கள் கைபேசி எண்</p>'));
  assert.equal(issue(tamil, 'indic-lang-missing').nodes[0].data.lang, 'ta');
});

test('rupee icons with no text are flagged', async () => {
  assert.ok(ids(await auditHtml(page('<p>Pay <i class="fa fa-inr"></i> 500</p>'))).includes('rupee-symbol-silent'));
  const ok = await auditHtml(page('<p>Pay <i class="fa fa-inr" aria-hidden="true"></i><span>Rs.</span> 500</p>'));
  assert.ok(!ids(ok).includes('rupee-symbol-silent'));
});

test('click-only controls are flagged, and blocking ones are marked', async () => {
  const r = await auditHtml(page('<div class="btn" onclick="go()">Proceed</div>'));
  assert.equal(issue(r, 'clickable-not-keyboard').blocks, true);
  assert.ok(!ids(await auditHtml(page('<button onclick="go()">Proceed</button>'))).includes('clickable-not-keyboard'));
});

test('personal-detail fields without autocomplete are flagged with the right token', async () => {
  const r = await auditHtml(page('<label for="m">Mobile number</label><input id="m"><label for="d">Date of birth</label><input id="d"><label for="f">Father\'s name</label><input id="f">'));
  const tokens = issue(r, 'input-purpose-missing').nodes.map(n => n.data.token);
  assert.deepEqual(tokens, ['tel', 'bday']);
  const ok = await auditHtml(page('<label for="m">Mobile number</label><input id="m" autocomplete="tel">'));
  assert.ok(!ids(ok).includes('input-purpose-missing'));
});

test('placeholder-only fields and uncaptioned videos are flagged', async () => {
  const r = await auditHtml(page('<input placeholder="Full name"><video src="help.mp4" controls></video>'));
  assert.ok(ids(r).includes('placeholder-as-label'));
  assert.ok(ids(r).includes('video-captions-missing'));
  const ok = await auditHtml(page('<video src="help.mp4" controls><track kind="captions" src="c.vtt" srclang="hi"></video>'));
  assert.ok(!ids(ok).includes('video-captions-missing'));
});

test('KYC pages need accessibility help and a way to record needs', async () => {
  const form = '<form><label>Name <input></label><label>Mobile <input></label><label>PAN <input></label></form>';
  const r = await auditHtml(page(`${KYC}${form}`));
  assert.ok(ids(r).includes('kyc-accessibility-help-missing'));
  assert.ok(ids(r).includes('kyc-disability-field-missing'));
  const ok = await auditHtml(page(`${KYC}${form}<p>Call our accessibility helpline. Do you need accessibility support?</p>`));
  assert.ok(!ids(ok).includes('kyc-accessibility-help-missing'));
  assert.ok(!ids(ok).includes('kyc-disability-field-missing'));
});

test('a page that only links to KYC, with two yes/no questions, is not a KYC form', async () => {
  // Like a bank's home page: links to its Video KYC pages, and two consent pop-ups with radio buttons.
  const yesNo = n => `<p>Do you agree?</p><label><input type="radio" name="${n}" value="yes"> Yes</label><label><input type="radio" name="${n}" value="no"> No</label>`;
  const home = `<a href="/vkyc">Open a savings account (Video KYC)</a>${yesNo('nps')}${yesNo('agree')}`;
  const r = await auditHtml(page(home));
  assert.ok(!ids(r).includes('kyc-disability-field-missing'));
  // Three real questions on a KYC page still count, radio groups included.
  const form = `<form><label>Name <input></label><label>PAN <input></label>${yesNo('resident')}</form>`;
  const kyc = await auditHtml(page(`${KYC}${form}`));
  assert.ok(ids(kyc).includes('kyc-disability-field-missing'));
});

test('a page that builds itself with JavaScript is reported as empty, not as perfect', async () => {
  const shell = await auditHtml(page('<div id="root"></div><noscript>Enable JavaScript to run this app.</noscript><script src="/app.js"></script>'));
  assert.equal(shell.empty, true);
  const loading = await auditHtml(page('<app-root><img src="spinner.gif" alt=""></app-root>'));
  assert.equal(loading.empty, true);
  for (const body of ['<p>Apply for a scholarship. The last date is 31 December.</p>', '<a href="/kyc">KYC</a>', '<button>OK</button>']) {
    assert.equal((await auditHtml(page(body))).empty, false, body);
  }
});

test('axe-core results come back in plain language with Indian references', async () => {
  const r = await auditHtml(page('<img src="photo-of-card.png">'));
  const i = issue(r, 'image-alt');
  assert.equal(i.source, 'axe-core');
  assert.equal(i.title, 'Images have no text alternative');
  assert.ok(i.law.some(l => l.key === 'sc:xiii'));
  assert.ok(i.law.some(l => l.key === 'gigw'));
});

test('a blocker caps the score below 50', () => {
  const minor = { impact: 'minor', nodes: [{}], blocks: false };
  assert.equal(scoreOf([minor]), 99);
  assert.ok(scoreOf([{ ...minor, blocks: true }]) <= 49);
});

test('auto-fix removes the issues it can fix', async () => {
  const boxes = Array.from({ length: 6 }, () => '<input maxlength="1" onpaste="return false">').join('');
  const html = page(`<p>Enter the OTP</p><div class="otp">${boxes}</div><p>ओटीपी किसी के साथ साझा न करें</p><div class="btn" onclick="pay()">Pay now</div><img src="captcha.png" class="captcha"><input name="captcha" aria-label="Captcha">`);
  const before = await auditHtml(html);
  const { html: fixed, applied } = fixHtml(html, before.issues);
  assert.ok(applied.length > 0);
  const after = await auditHtml(fixed);
  for (const id of ['otp-autofill-missing', 'paste-blocked', 'label', 'indic-lang-missing', 'clickable-not-keyboard', 'captcha-no-alternative', 'image-alt']) {
    assert.ok(ids(before).includes(id), `${id} found before`);
    assert.ok(!ids(after).includes(id), `${id} fixed`);
  }
  assert.ok(after.score > before.score);
});

test('the walkthrough reads what a screen reader would say', async () => {
  const html = page('<h1>Pay</h1><input id="x"><p>ओटीपी साझा न करें</p><button><svg></svg></button><div onclick="go()">Next</div>');
  const r = await auditHtml(html);
  const items = readPage(r.dom.window.document, r.issues);
  const says = items.map(i => i.say);
  assert.ok(says.includes('Heading level 1, Pay'));
  const field = items.find(i => i.say === 'Edit text, blank');
  assert.equal(field.problem, 'unlabelled');
  assert.equal(items.find(i => i.say.startsWith('ओटीपी')).problem, 'wrong-voice');
  assert.equal(items.find(i => i.say === 'Button').problem, 'unlabelled');
  assert.equal(items.find(i => i.say === 'Next').problem, 'no-keyboard');
});

test('a UPI QR code or CAPTCHA marked as decoration is flagged, a decorative spinner is not', async () => {
  const qr = await auditHtml(page('<h1>Pay with UPI</h1><img src="/img/upi-qr.png" alt=""><p>Scan to pay</p>'));
  assert.ok(ids(qr).includes('image-hidden-informative'));
  const captcha = await auditHtml(page('<img src="/generate-captcha.php" alt=""><label for="c">Enter the code</label><input id="c">'));
  assert.ok(ids(captcha).includes('image-hidden-informative'));
  const named = await auditHtml(page('<img src="/img/upi-qr.png" alt="UPI QR code to pay Ramesh Stores">'));
  assert.ok(!ids(named).includes('image-hidden-informative'));
  const spinner = await auditHtml(page('<img src="loading_spinner.gif" alt=""><p>Loading</p>'));
  assert.ok(!ids(spinner).includes('image-hidden-informative'));
});

test('a button whose aria-label drops the words on it is flagged, one that keeps them is not', async () => {
  const bad = await auditHtml(page('<form><label>PRAN <input name="pran"></label><button type="button" aria-label="Submit">Confirm Exit Request</button></form>'));
  assert.ok(ids(bad).includes('label-not-in-name'));
  assert.match(issue(bad, 'label-not-in-name').nodes[0].note, /Confirm Exit Request/i);
  const good = await auditHtml(page('<a href="/s" aria-label="Read more about scholarships">Read more</a>'
    + '<button aria-label="Close"><span aria-hidden="true">×</span></button>'
    + '<button aria-label="Download PDF">Download <span class="sr-only">the annual report as</span> PDF</button>'
    + '<button aria-label="Search"><svg><title>Magnifier</title></svg></button>'));
  assert.ok(!ids(good).includes('label-not-in-name'), JSON.stringify(issue(good, 'label-not-in-name')?.nodes));
  // Words under an icon count; Hindi words keep their vowel signs; a name in another script may be the same word.
  const iconAndWord = await auditHtml(page('<button aria-label="Accessibility Options"><svg aria-hidden="true"></svg><p>More</p></button>'));
  assert.ok(ids(iconAndWord).includes('label-not-in-name'));
  const hindiBad = await auditHtml(page('<button aria-label="सबमिट">आगे बढ़ें</button>', { lang: 'hi' }));
  assert.ok(ids(hindiBad).includes('label-not-in-name'));
  const hindiGood = await auditHtml(page('<a href="/hi" aria-label="हिंदी में पढ़ें">हिंदी</a><a href="/hi2" aria-label="Change language to Hindi">हिंदी</a>'));
  assert.ok(!ids(hindiGood).includes('label-not-in-name'), JSON.stringify(issue(hindiGood, 'label-not-in-name')?.nodes));
});
