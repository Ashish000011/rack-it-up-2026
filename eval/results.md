# Pahunch AI naming: test results

29 unnamed images and icons, each sent the way the app sends them: the picture, the text around it, and clues from the page's code. A name counts as right only if it passes Pahunch's checks and says what the case's accepted answers say, in the right language. The cases are in [cases.js](cases.js) and the pictures in [images/](images/).

Run on 2026-12-12 with `node scripts/eval-ai.js`.

| Model | Right | Sample pages | Icons | Words in images | Indian-language cases | Fixed by Pahunch's checks | Turned down by the checks | Time per batch of 12 | Answers from the cache |
|---|---|---|---|---|---|---|---|---|---|
| Llama 4 Scout on Cloudflare Workers AI | **27/29 (93%)** | 7/8 | 14/14 | 6/7 | 8/10 | 0 | 0 | not measured (cached) | 29 of 29 |

## Every case

| Case | Accepted | Llama 4 Scout on Cloudflare Workers AI |
|---|---|---|
| sample-bank-logo | `asha bank (or decoration)` | ✅ Asha Bank logo |
| sample-captcha | `^captcha image$` | ✅ CAPTCHA image |
| sample-camera | `\b(take\|capture\|click\|open\|start)\b.*\b(photo\|selfie\|picture\|camera)\b or ^selfie$` | ✅ Take selfie |
| sample-captcha-refresh | `\b(new\|refresh\|reload\|another\|change\|regenerate)\b.*\b(code\|captcha\|image\|characters)\b or \b(refresh\|reload)\b` | ✅ Get new characters |
| sample-merchant-logo | `chaicart (or decoration)` | ✅ ChaiCart logo |
| sample-lock | `secure\|lock\|padlock (or decoration)` | ✅ Secure payment |
| sample-portal-logo | `portal\|sample state\|पोर्टल (or decoration)` | ❌ पहुँच लोगो (wrong name) |
| sample-hindi-submit | `आवेदन जमा करें` | ✅ आवेदन जमा करें |
| icon-show-password | `\b(show\|view\|reveal\|unhide\|display\|see)\b` | ✅ Show password |
| icon-voice-search | `\b(voice\|speak\|dictat\|mic\|microphone\|say)` | ✅ Search by voice |
| icon-audio-captcha | `\b(audio\|listen\|hear\|play\|speak)\b` | ✅ Hear CAPTCHA |
| icon-upload | `upload\|attach\|choose\|select` | ✅ Upload file |
| icon-download | `download\|save\|get` | ✅ Download statement |
| icon-close | `close\|dismiss\|cancel\|hide` | ✅ Close |
| icon-menu | `menu\|navigation` | ✅ Open menu |
| icon-more-info | `info\|more\|help\|about\|detail\|explain\|what` | ✅ More information |
| icon-share-receipt | `share\|send` | ✅ Share |
| icon-print | `print` | ✅ Print receipt |
| icon-back | `back\|previous\|return` | ✅ Go back |
| icon-search-hindi | `खोज` | ✅ खोजें |
| icon-home-hindi | `मुख्य\|होम\|घर\|पहला\|मुख\s?पृष्ठ` | ✅ मुख पृष्ठ |
| icon-mic-hindi | `बोल\|आवाज़\|आवाज\|माइक` | ✅ बोलकर भेजें |
| words-verify-otp | `^verify otp$` | ✅ Verify OTP |
| words-pay-hindi | `भुगतान करें` | ✅ भुगतान करें |
| words-proceed-hindi | `आगे बढ़ें` | ✅ आगे बढ़ें |
| words-tamil-submit | `சமர்ப்பி` | ✅ சமர்ப்பிக்கவும் |
| words-bengali-apply | `আবেদন` | ✅ আবেদন করুন |
| words-helpline | `1800[\s-]?123[\s-]?4567` | ✅ Helpline 1800 123 4567 |
| words-last-date-hindi | `31 जनवरी\|31 january` | ❌ नोटिस (wrong name) |
