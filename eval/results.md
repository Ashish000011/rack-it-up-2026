# Pahunch AI naming: test results

Run on 2026-12-12 with `node scripts/eval-ai.js`. Every case is sent the way the app sends it: the picture, the text around it on the page, and clues from the page's code. Every answer goes through the same checks the app runs before it uses a name.

## Hand-made: 29 unnamed images and icons

Sample-page images, common icons placed where Indian bank and government pages use them, and pictures of words. A name counts as right only if it passes the checks and says what the case's accepted answers say, in the right language. The cases are in [cases.js](cases.js).

| Model | Right | Sample pages | Icons | Words in images | Indian-language cases | Fixed by the checks | Turned down by the checks |
|---|---|---|---|---|---|---|---|
| Llama 4 Scout on Cloudflare Workers AI | **27/29 (93%)** | 7/8 | 14/14 | 6/7 | 8/10 | 0 | 0 |

## Invented with Adaption: words in images, in 11 languages

Adaption's "Invent a dataset" made [100 rows](adaption/indian_web_ocr_eval.jsonl): an image of words on an Indian bank, payment, KYC or government page, with the page, the language and the text around it. We read every row and kept 69; the 31 we dropped are listed at the end, with the reason. Each kept row's words are drawn as a button or notice, and the AI must read them back exactly: the same letters in the same script, ignoring case in English, spacing, invisible joiners and a closing full stop. The character error rate counts the letters it got wrong, as a share of the letters it should have read.

| Model | Read exactly | Character error rate | Indian languages, read exactly | English, read exactly |
|---|---|---|---|---|
| Llama 4 Scout on Cloudflare Workers AI | **53/69 (77%)** | 13.4% | 25/31 | 28/38 |

| Language | Cases | Llama 4 Scout on Cloudflare Workers AI: read exactly | Llama 4 Scout on Cloudflare Workers AI: character error rate |
|---|---|---|---|
| Bengali | 5 | 4/5 | 4.8% |
| Gujarati | 4 | 3/4 | 23.8% |
| Hindi | 3 | 3/3 | 0.0% |
| Kannada | 4 | 4/4 | 0.0% |
| Malayalam | 5 | 3/5 | 4.5% |
| Marathi | 1 | 1/1 | 0.0% |
| Odia | 3 | 1/3 | 66.7% |
| Punjabi | 4 | 4/4 | 0.0% |
| Tamil | 1 | 1/1 | 0.0% |
| Telugu | 1 | 1/1 | 0.0% |
| English | 38 | 28/38 | 15.3% |

## Speed

| Model | Time per batch of 12 | Answers from the service's cache |
|---|---|---|
| Llama 4 Scout on Cloudflare Workers AI | 6.2 s | 29 of 98 |

## Every hand-made case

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

## Every case invented with Adaption

| Case | Language | Words in the image | Llama 4 Scout on Cloudflare Workers AI |
|---|---|---|---|
| [adaption-002](images/adaption-002.png) | Tamil | செலுத்துங்கள் | ✅ செலுத்துங்கள் |
| [adaption-005](images/adaption-005.png) | English | Proceed | ✅ Proceed |
| [adaption-006](images/adaption-006.png) | Kannada | ಪ್ರಗತಿ ಪಟ್ಟಿ | ✅ ಪ್ರಗತಿ ಪಟ್ಟಿ |
| [adaption-008](images/adaption-008.png) | Bengali | এখনই | ✅ এখনই |
| [adaption-009](images/adaption-009.png) | Gujarati | હવે ચુકવણી કરો | ✅ હવે ચુકવણી કરો |
| [adaption-010](images/adaption-010.png) | English | Scan the QR code | ✅ Scan the QR code |
| [adaption-012](images/adaption-012.png) | Hindi | विवरण देखें | ✅ विवरण देखें |
| [adaption-013](images/adaption-013.png) | Hindi | सबमिट करें | ✅ सबमिट करें |
| [adaption-016](images/adaption-016.png) | Bengali | এখানে প্রিমিয়াম পরিমাণ দেখুন | ✅ এখানে প্রিমিয়াম পরিমাণ দেখুন |
| [adaption-017](images/adaption-017.png) | Punjabi | ਨਵੀਨੀਕਰਨ ਲਈ ਅਪਲਾਈ ਕਰੋ | ✅ ਨਵੀਨੀਕਰਨ ਲਈ ਅਪਲਾਈ ਕਰੋ |
| [adaption-018](images/adaption-018.png) | Gujarati | લાઇસન્સ નવીકરણ ફી | ✅ લાઇસન્સ નવીકરણ ફી |
| [adaption-019](images/adaption-019.png) | Hindi | स्थिति | ✅ स्थिति |
| [adaption-020](images/adaption-020.png) | Bengali | প্রবাসী পেনশন পোর্টাল | ❌ প্রবাসী পেনশন পোর্টাল লোগো (not the exact words) |
| [adaption-021](images/adaption-021.png) | English | Review your policy coverage | ✅ Review your policy coverage |
| [adaption-022](images/adaption-022.png) | Malayalam | സേവനം സജീവമാകുക | ❌ സേവനം സജീവമാക്കുക (not the exact words) |
| [adaption-026](images/adaption-026.png) | Odia | ପରବର୍ତ୍ତୀ | ❌ ଦସ୍ତାବେଜ ଅପଲୋଡ୍ କରନ୍ତୁ (not the exact words) |
| [adaption-027](images/adaption-027.png) | Odia | ଏବେ ଆବେଦନ କରନ୍ତୁ | ✅ ଏବେ ଆବେଦନ କରନ୍ତୁ। |
| [adaption-028](images/adaption-028.png) | Telugu | అవుట్‌స్టాండింగ్ డ్యూస్ | ✅ అవుట్‌స్టాండింగ్ డ్యూస్ |
| [adaption-029](images/adaption-029.png) | Punjabi | ਕਣਕ ਦਾ ਭਾਅ | ✅ ਕਣਕ ਦਾ ਭਾਅ |
| [adaption-032](images/adaption-032.png) | English | Confirm | ✅ Confirm |
| [adaption-036](images/adaption-036.png) | Gujarati | અરજી ફોર્મ ડાઉનલોડ કરો | ✅ અરજી ફોર્મ ડાઉનલોડ કરો |
| [adaption-037](images/adaption-037.png) | English | Retry Payment | ✅ Retry Payment |
| [adaption-038](images/adaption-038.png) | Punjabi | ਪੈਸੇ ਭੇਜੋ | ✅ ਪੈਸੇ ਭੇਜੋ |
| [adaption-039](images/adaption-039.png) | Kannada | ಅಪ್ಲಿಕೇಶನ್ ಸಲ್ಲಿಸಿ | ✅ ಅಪ್ಲಿಕೇಶನ್ ಸಲ್ಲಿಸಿ |
| [adaption-040](images/adaption-040.png) | Bengali | বিস্তারিত দেখুন | ✅ বিস্তারিত দেখুন |
| [adaption-041](images/adaption-041.png) | English | Submit Application | ✅ Submit Application |
| [adaption-042](images/adaption-042.png) | Bengali | আয় শংসাপত্র | ✅ আয় শংসাপত্র |
| [adaption-044](images/adaption-044.png) | Odia | ଯାଞ୍ଚ କରନ୍ତୁ | ❌ ଆପଣଙ୍କ ପରିଚୟ ପତ୍ର (not the exact words) |
| [adaption-047](images/adaption-047.png) | Malayalam | ചലാൻ നമ്പർ | ✅ ചലാൻ നമ്പർ |
| [adaption-051](images/adaption-051.png) | Gujarati | અરજી સબમિટ કરતી વખતે | ❌ જોડાણો (not the exact words) |
| [adaption-052](images/adaption-052.png) | Malayalam | പെൻഷൻ തുക പരിശോധിക്കാൻ | ❌ പെൻഷൻ തുക പരിശോധിക്കുക (not the exact words) |
| [adaption-053](images/adaption-053.png) | Malayalam | നിങ്ങളുടെ ക്ലെയിം സ്ഥിതിഗതികൾ | ✅ നിങ്ങളുടെ ക്ലെയിം സ്ഥിതിഗതികൾ |
| [adaption-054](images/adaption-054.png) | Kannada | ಲೋಡ್ ಮಾಡಿ | ✅ ಲೋಡ್ ಮಾಡಿ |
| [adaption-057](images/adaption-057.png) | Marathi | महा रोजगार सेवा | ✅ महा रोजगार सेवा |
| [adaption-061](images/adaption-061.png) | Punjabi | ਅਗਲਾ ਪਗ | ✅ ਅਗਲਾ ਪਗ |
| [adaption-062](images/adaption-062.png) | Kannada | ಮುಂದುವರಿಸಿ | ✅ ಮುಂದುವರಿಸಿ |
| [adaption-064](images/adaption-064.png) | Malayalam | ഭൂമിയുടെ ഉടമസ്ഥാവകാശ രേഖ | ✅ ഭൂമിയുടെ ഉടമസ്ഥാവകാശ രേഖ |
| [adaption-065](images/adaption-065.png) | English | Select your preferred payment method | ❌ Select payment method (not the exact words) |
| [adaption-066](images/adaption-066.png) | English | Verify Identity | ✅ Verify Identity |
| [adaption-067](images/adaption-067.png) | English | Verify Now | ✅ Verify Now |
| [adaption-068](images/adaption-068.png) | English | Insufficient Balance | ✅ Insufficient Balance |
| [adaption-069](images/adaption-069.png) | English | Verify Identity Now | ❌ security banner (not the exact words) |
| [adaption-070](images/adaption-070.png) | English | Pay Now | ✅ Pay Now |
| [adaption-071](images/adaption-071.png) | English | Skip/Proceed | ✅ Skip/Proceed |
| [adaption-072](images/adaption-072.png) | English | Device not registered | ✅ Device not registered |
| [adaption-073](images/adaption-073.png) | English | Click on Forgot Password | ❌ Forgot Password (not the exact words) |
| [adaption-074](images/adaption-074.png) | English | Click Confirm Security Exception | ✅ Click Confirm Security Exception |
| [adaption-075](images/adaption-075.png) | English | Click here to sync Aadhaar | ✅ Click here to sync Aadhaar |
| [adaption-077](images/adaption-077.png) | English | Capture Biometric | ✅ Capture Biometric |
| [adaption-078](images/adaption-078.png) | English | Click Register Passkeys | ✅ Click Register Passkeys |
| [adaption-079](images/adaption-079.png) | English | Agree | ✅ Agree |
| [adaption-080](images/adaption-080.png) | English | Click HERE to verify | ❌ Verify (not the exact words) |
| [adaption-081](images/adaption-081.png) | English | Always Allow | ✅ Always Allow |
| [adaption-083](images/adaption-083.png) | English | Use your linked ID | ✅ Use your linked ID |
| [adaption-084](images/adaption-084.png) | English | click the Agree button | ❌ Agree (not the exact words) |
| [adaption-085](images/adaption-085.png) | English | Test Proxy | ✅ Test Proxy |
| [adaption-087](images/adaption-087.png) | English | Click Proceed to continue | ✅ Click Proceed to continue |
| [adaption-088](images/adaption-088.png) | English | Click HERE to retry | ❌ Retry OTP (not the exact words) |
| [adaption-089](images/adaption-089.png) | English | Login Using Passkeys | ✅ Login Using Passkeys |
| [adaption-090](images/adaption-090.png) | English | Click HERE to regain access | ❌ Regain access (not the exact words) |
| [adaption-091](images/adaption-091.png) | English | skip for now | ✅ skip for now |
| [adaption-092](images/adaption-092.png) | English | upload | ✅ upload |
| [adaption-093](images/adaption-093.png) | English | Tap HERE to reset PIN | ❌ Reset PIN (not the exact words) |
| [adaption-094](images/adaption-094.png) | English | Click Settings to view devices | ✅ Click Settings to view devices |
| [adaption-095](images/adaption-095.png) | English | Migrate Account | ✅ Migrate Account |
| [adaption-096](images/adaption-096.png) | English | Click Finish to exit. | ✅ Click Finish to exit |
| [adaption-097](images/adaption-097.png) | English | Run as administrator | ✅ Run as administrator |
| [adaption-098](images/adaption-098.png) | English | Enable second factor here | ❌ Enable second factor (not the exact words) |
| [adaption-099](images/adaption-099.png) | English | Click HERE to agree | ❌ Agree (not the exact words) |

## Rows dropped from Adaption's dataset

| Row | Words | Why |
|---|---|---|
| 1 | सेव | cut off: the page says सेवाओं |
| 3 | సీట్ల లభ్యతన | cut off: the page says సీట్ల లభ్యతను |
| 4 | HERE | Adaption left the [HERE] marker where the words should be |
| 7 | இங்கே | says only "here" or "click here", which tells a screen reader user nothing |
| 11 | இங்கே கிளிக் செய்யவும் | says only "here" or "click here", which tells a screen reader user nothing |
| 14 | HERE | Adaption left the [HERE] marker where the words should be |
| 15 | Click here | says only "here" or "click here", which tells a screen reader user nothing |
| 23 | HERE | Adaption left the [HERE] marker where the words should be |
| 24 | இங்கே கிளிக் செய்யவும் | says only "here" or "click here", which tells a screen reader user nothing |
| 25 | येथे क्लिक करा | says only "here" or "click here", which tells a screen reader user nothing |
| 30 | पुढील टप्प्यवर जा | misspelt: the page says पुढील टप्प्यावर जा |
| 31 | HERE | Adaption left the [HERE] marker where the words should be |
| 33 | ସରର୍ଟିଫିକେଟ୍ | misspelt: the page says ସର୍ଟିଫିକେଟ୍ |
| 34 | અહીં | says only "here" or "click here", which tells a screen reader user nothing |
| 35 | HERE | Adaption left the [HERE] marker where the words should be |
| 43 | படம் | says only "picture" |
| 45 | ଏଠାରେ | says only "here" or "click here", which tells a screen reader user nothing |
| 46 | HERE | Adaption left the [HERE] marker where the words should be |
| 48 | यहाँ | says only "here" or "click here", which tells a screen reader user nothing |
| 49 | यहाँ क्लिक करें | says only "here" or "click here", which tells a screen reader user nothing |
| 50 | येथे क्लिक करा | says only "here" or "click here", which tells a screen reader user nothing |
| 55 | ಇಲ್ಲಿ ಕ್ಲಿಕ್ ಮಾಡಿ | says only "here" or "click here", which tells a screen reader user nothing |
| 56 | HERE | Adaption left the [HERE] marker where the words should be |
| 58 | HERE | Adaption left the [HERE] marker where the words should be |
| 59 | येथे क्लिक करा | says only "here" or "click here", which tells a screen reader user nothing |
| 60 | HERE | Adaption left the [HERE] marker where the words should be |
| 63 | ఇకకడ క్లిక్ చేయండి | says only "here" or "click here", which tells a screen reader user nothing |
| 76 | HERE | Adaption left the [HERE] marker where the words should be |
| 82 | Click the button HERE | says only "here" or "click here", which tells a screen reader user nothing |
| 86 | Capture Biometric | the same words as an earlier row |
| 100 | Agree | the same words as an earlier row |
