# Pahunch (<span lang="hi">पहुँच</span>)

**Can a blind person open a bank account on your website?** Pahunch checks Indian KYC, payment and government web pages for the barriers that lock disabled people out, lets you hear the page the way a screen reader user does, maps who gets stopped at which step of a whole KYC journey, and fixes most of the problems automatically, with AI to name the images, icons and form fields that rules can only guess at. The checks run in your browser and the pages you check stay on your device: only AI naming sends anything out, and it is off for your own pages until you switch it on.

**Live demo: https://ashish000011.github.io/rack-it-up-2026/**

Try it in one click: [bank KYC](https://ashish000011.github.io/rack-it-up-2026/#sample=bank-kyc) · [card payment OTP, already fixed](https://ashish000011.github.io/rack-it-up-2026/#sample=card-otp+fix) · [Hindi scholarship form, Listen view](https://ashish000011.github.io/rack-it-up-2026/#sample=gov-scholarship+listen) · [a page invented by Adaption](https://ashish000011.github.io/rack-it-up-2026/#sample=adaption) · [a 4-step KYC journey, mapped](https://ashish000011.github.io/rack-it-up-2026/#journey=savings) · [a real page: the National Scholarship Portal](https://ashish000011.github.io/rack-it-up-2026/#url=https%3A%2F%2Fscholarships.gov.in%2F)

**Demo video (2:59, semi-final):** [youtu.be/opn459A2Nds](https://youtu.be/opn459A2Nds) (round 1: [youtu.be/W2Ia9iPH248](https://youtu.be/W2Ia9iPH248)) · **Slides:** [PDF](docs/Pahunch-RackItUp2026.pdf) · [PowerPoint](docs/Pahunch-RackItUp2026.pptx) · **Demo video script:** [docs/demo-video-script.md](docs/demo-video-script.md)

![Pahunch's results for a fictional bank KYC page: score 0 out of 100, blocked, with five groups of people who get stopped, and the page preview beside the list of issues](docs/screenshots/results.png)

*Pahunch* is Hindi for "reach" or "access". Built in 48 hours at Rack It Up 2026, in the Developer Tools & Infra theme.

## New for the semi-final (17 Dec)

- **A journey map.** One blocked step stops a whole KYC journey, so Pahunch now checks every step of one (mobile number, PAN and Aadhaar, live selfie, e-sign) and shows, for each group of disabled people, the step where they're stopped, before and after auto-fix. Try the sample journey, or open several files at once. On 45 journeys Adaption invented, it found 40 planted barriers at the right step. [How we measured](#journeys)
- **Get it fixed.** For someone a page stops, one click writes a complaint letter in English or Hindi: the barriers Pahunch found and who they stop, the Supreme Court's April 2025 judgment, the regulator's rules, and where to go next if nobody replies (the RBI Ombudsman, SEBI SCORES or CPGRAMS).
- **See it as.** Preview the page with low vision, with red, green or blue colour blindness, or with no colour at all.
- **Checked on real pages.** We ran Pahunch on the front pages of 45 Indian banks, payment services and government portals. 14 of the 22 it could check had a blocker, and auto-fix took the median score from 40 to 93. The home page now shows these totals. [On real pages](#on-real-pages)
- **AI labels for form fields.** A field with no label is now named by the AI too, from the words around it, in the form's own language. On 84 fields it hadn't seen, the AI named 74 right (88%); auto-fix alone got 20. [How we measured](#form-fields)
- **Two more Adaption test sets:** 200 unlabelled fields from Indian forms in 12 languages, and 60 KYC journeys of 3 or 4 steps, both made with Adaption's Invent a dataset.
- **Code scanning in GitHub.** The GitHub Action writes a SARIF log, so issues appear in the repository's Security tab and next to the line on a pull request, and it adds a summary table to every run. Built by OxCode.
- **An MCP server,** so AI coding assistants such as Claude Code, Cursor and OxCode can check and fix the page they are writing. Built by OxCode.
- 142 tests, up from 113.

## The problem

India has 2.68 crore people with disabilities, 2.21% of the population, by the [2011 Census](https://www.mospi.gov.in/sites/default/files/publication_reports/Disabled_persons_in_India_2016.pdf); many more people are older or have low vision. Opening a bank or demat account, getting a SIM card, paying online and applying for a scholarship all go through digital KYC and OTP screens, and those screens often stop disabled people completely:

- a selfie check that only passes if you **blink** on cue, which many acid-attack survivors can't do and blind people can't see the prompt for;
- an **image CAPTCHA** with no audio option;
- **OTP boxes** that block pasting and have no labels, behind a 30-second timer;
- **Hindi text** that a screen reader reads with an English voice, because the page doesn't say it's Hindi;
- "buttons" that are really `<div>`s, so the keyboard can't reach them.

On 30 April 2025 the Supreme Court held, in [Pragya Prasun v. Union of India](https://www.verdictum.in/pdf_upload/2025-insc-599-1708300.pdf) (2025 INSC 599), that digital access is part of the right to life under Article 21. Acid-attack survivors and a blind petitioner had been unable to complete digital KYC. The Court gave 20 directions: alternatives to the blink test, video KYC, thumb impressions, WCAG 2.1 and GIGW compliance for every website and app, regular accessibility audits and helplines. [SEBI](https://www.sebi.gov.in/legal/circulars/sep-2025/compliance-guidelines-for-digital-accessibility-circular-rights-of-persons-with-disabilities-act-2016-and-rules-made-thereunder-mandatory-compliance-by-all-regulated-entities-dated-july-31-2025-_96862.html) and [RBI](https://moneylife.in/article/supreme-court-mandates-barrierfree-banking-for-disabled-persons-rbi-issues-compliance-circular/77987.html) then told the entities they regulate to comply, and [GIGW 3.0](https://guidelines.india.gov.in/new-features-of-gigw-3-0/) already requires WCAG 2.1 Level AA on government sites.

Generic checkers such as axe, WAVE and Lighthouse find general WCAG problems, but they don't know about blink tests, thumb impressions, OTP autofill, the ₹ symbol or Indian languages, and they don't say which rule or direction a fix satisfies. Teams need a check they can run on every change, between the audits the regulators now require.

## What Pahunch does

1. **Checks the page** with 17 India rules written for KYC, payment and government journeys, plus axe-core's WCAG 2.2 Level A and AA checks.
2. **Scores it out of 100** and says **who gets stopped**: blind people, people with low vision, keyboard and switch users, deaf people, people who can't pass a face check, and people with cognitive disabilities. A page with a barrier that stops someone completely is marked *Blocked*.
3. **Explains every issue in plain language**: why it matters, who it stops, where it is (with "Show on page"), how to fix it, and the WCAG criterion and Supreme Court direction, circular or guideline behind it.
4. **Lets you hear the page** as a screen reader would read it, top to bottom, with the voice of each line's language, using your browser's speech. You hear an unlabelled field read as "Edit text, blank", and Hindi text read by an English voice.
5. **Fixes it automatically**: labels, alt text, language tags, the ₹ icon, keyboard-friendly buttons, OTP autofill, paste blocking, low-contrast text, plus an alternative to the blink test, an audio-CAPTCHA button, "Give me more time", an accessibility helpline and an accessibility-needs question. It re-checks the fixed page, shows the before and after scores side by side, marks the fixes you must finish (such as your real helpline number), and lets you download the fixed page and a Markdown report.
6. **Names what rules can't, with AI.** For images, icons and form fields that auto-fix can only guess a name for, an AI model (Llama 4 Scout on Cloudflare Workers AI) writes the name. It names an image or icon from the picture and the text around it, reading the words inside images in Hindi, Tamil, Bengali and other Indian languages too, and a form field from the words around it and its code, in the form's own language. Pahunch's rules check every name the AI writes and mark it "Named by AI: check it"; if the AI is slow or down, the rule-based fix stays. [How well it does](#ai-naming-measured).
7. **Maps a whole journey.** Give it the steps of a journey, in order, and it shows for each group of people the first step that stops them, and whether everyone gets through after auto-fix.
8. **Writes the complaint** for someone a page stops, in English or Hindi, addressed to the grievance officer, with the barriers found, the law behind them and the next place to go: the RBI Ombudsman for banks and payment apps, SEBI SCORES for brokers, or CPGRAMS and the Chief Commissioner for Persons with Disabilities for government sites. Copy it or download it.
9. **Shows the page as others see it:** blurred, as with low vision, or through a filter for protanopia, deuteranopia, tritanopia or no colour vision.

![Auto-fix on the card-payment sample: the score goes from 0 to 93, with no blockers left](docs/screenshots/auto-fix.png)

| Hear the page | On a phone |
|---|---|
| ![The Listen tab: a transcript of what a screen reader says, with Hindi lines marked "Wrong voice"](docs/screenshots/listen.png) | ![Pahunch's results on a phone-sized screen](docs/screenshots/phone-results.png) |

![The journey map for a fictional 4-step savings account: 1 of 6 groups of people can finish it, and 6 of 6 after auto-fix. Blind people, people with low vision and people with cognitive disabilities are stopped at step 1 by a CAPTCHA, keyboard users at step 2 by unlabelled fields, and people who can't blink on cue at step 3](docs/screenshots/journey.png)

![Get it fixed: a complaint letter for the bank KYC sample, in English, to a bank, listing the most serious barriers and who they stop, with buttons to copy or download it](docs/screenshots/letter.png)

### Four ways to check a page

- **Samples:** three fictional pages with real-world barriers planted in them (a bank KYC step, a card-payment OTP screen and a Hindi scholarship form), a 4-step savings account journey, and **a page invented by Adaption**, a different one each time, which says which barrier Adaption planted and whether Pahunch found it.
- **A web address:** type the address of any public page, such as a bank's account-opening page or a government portal, and Pahunch's own service fetches its HTML. The service takes only public http and https addresses on the default port, refuses local and private-network addresses, including public names that point at one (on every redirect too), and gives up at 3 MB or 25 seconds; the page's scripts never run. A link ending in `#url=<address>` checks a page as soon as it opens.
- **Paste HTML or open a file**, for a page you're building. Choose several files to check them as the steps of one journey.
- **Bookmarklet:** drag "Check with Pahunch" to your bookmarks bar, open any page (even one behind a login) and click it. Pahunch opens with a copy of that page's HTML; nothing is uploaded.

![Pahunch's results for the real National Scholarship Portal home page, fetched through the web-address box: score 9 out of 100, blocked, because a button has no name and ten images have no text alternative](docs/screenshots/web-address.png)

## On real pages

On 17 December 2026 we checked the front pages of 45 Indian banks, payment services, KYC agencies and government portals with `node scripts/real-pages.js`. It fetches each page the way the address box does, without running the page's scripts, and runs the same checks and auto-fix as the app. 22 pages could be checked: 19 sites turned away requests from a cloud server, and 4 pages build themselves with JavaScript, so their HTML held nothing to check.

| On the 22 pages checked | Result |
|---|---|
| Had a blocker: something that stops a disabled person completely | **14 (64%)** |
| Had an issue that only Pahunch's India rules find | **17** |
| Median score | **40 before auto-fix, 93 after** |
| Pages with a blocker where auto-fix cleared every blocker | **12 of 14** |

| Kind of site | Checked | With a blocker | Median score |
|---|---|---|---|
| Government services | 10 | 7 | 49 |
| Banks | 8 | 6 | 27 |
| Payments | 2 | 0 | 88 |
| KYC agencies, depositories and insurance | 2 | 1 | 70 |

The most common problems were links with no name (11 pages), images with no text alternative (10), buttons with no name (10) and Indian-language text read with an English voice (8). Auto-fix could only guess a name for 49 images, 74 icon buttons, 123 icon links and 26 form fields on these pages; with AI naming on, those go to the AI. We publish totals only, never one site's score, because an automated check finds some barriers but not all, and a page can change any day ([eval/real-pages.md](eval/real-pages.md)).

![The "On real pages" section of Pahunch's home page: 14 of 22 pages had a blocker, 17 of 22 had an issue only the India rules find, the median score went from 40 to 93 with auto-fix, and a table by kind of site](docs/screenshots/real-pages.png)

## Who it's for

- **Developers and testers** at banks, NBFCs, fintechs, brokers, payment gateways and government departments, who now have to meet the judgment, the SEBI and RBI circulars and GIGW.
- **Accessibility auditors**, as a fast first pass before a manual audit.
- **Disability-rights advocates and product managers**, who need to show what's broken in words everyone understands.

## What it checks

| India rule | Why it matters | Standard or direction |
|---|---|---|
| Blink or face-movement liveness check with no alternative | Blocks people who can't blink on cue and blind people | SC directions (iii), (iv), (vii), (xvi); RBI |
| Signature only, no thumb impression | Many blind people sign with a thumb impression | SC direction (vi); RBI |
| Image CAPTCHA with no audio or other option | Blocks blind and many low-vision people | WCAG 1.1.1, 3.3.8 |
| Pasting blocked | Forces retyping an OTP or account number | WCAG 3.3.8 |
| OTP box without SMS autofill | Autofill is how many disabled people enter OTPs | Good practice |
| Short time limit with no way to extend it | People who need longer lose their progress | WCAG 2.2.1 |
| Page reloads or logs out on a timer | Same | WCAG 2.2.1 |
| Indian-language text without a `lang` tag | Read aloud with the wrong voice, often as gibberish | WCAG 3.1.2 |
| Silent ₹ icon | Screen readers skip the amount's currency | WCAG 1.1.1; SC direction (xii) |
| Clickable `<div>` or `<span>` instead of a button | Keyboard and switch users can't reach it | WCAG 2.1.1, 4.1.2 |
| UPI QR code or CAPTCHA marked as decoration (`alt=""`) | Screen readers skip it, so blind people never learn it's there | WCAG 1.1.1 |
| Button whose hidden name shares no words with what it shows | Voice-control users can't click it by saying its words | WCAG 2.5.3 |
| Personal-detail fields without `autocomplete` | Browsers can't fill name, mobile, PIN code | WCAG 1.3.5 |
| Placeholder used as the only label | The label disappears as you type | WCAG 3.3.2 |
| Video without captions | Deaf people can't follow it | WCAG 1.2.2; SC direction (ix) |
| No accessibility help on a KYC journey | No way to get help or report a barrier | SC directions (xv), (xvii) |
| KYC form can't record accessibility needs | The bank can't offer accommodations | SC direction (v) |

Every WCAG 2.0 or 2.1 failure also cites direction (xiii) and GIGW 3.0. On top of these, axe-core runs every WCAG 2.2 Level A and AA rule, and Pahunch explains the common ones in plain language.

## How it works

```mermaid
flowchart LR
    A[Sample, web address, pasted HTML, file or bookmarklet] --> B[Sanitize: scripts and handlers off]
    B --> C[Sandboxed iframe with a strict CSP and axe-core]
    C --> D[India rules + axe-core WCAG 2.2]
    D --> E[Issues: plain language, who, WCAG and law]
    E --> F[Score, grade, who gets stopped]
    E --> G[Screen-reader model and speech]
    E --> H[Auto-fix on the original HTML]
    H --> I[AI names unnamed images, icons and form fields; rules check each name]
    I --> C
```

- **No login, and no API key in the browser.** The site is static on GitHub Pages. The only server is a small Cloudflare Worker that names images with AI and fetches public pages for the address box. If it is slow, down or out of quota, the rule-based fixes stay and the samples, pasted pages and bookmarklet keep working, so the demo keeps working while judges test it. The checked page is parsed with `DOMParser`; its scripts, inline handlers, `javascript:` URLs, meta refreshes and `<base>` are switched off; and it is rendered in a sandboxed `srcdoc` iframe whose Content Security Policy only allows Pahunch's own copy of axe-core to run. The preview's links and forms go nowhere.
- **Rules engine** (`web/js/engine/`): plain ES modules shared by the website, the command line and the tests. They compute accessible names and roles, detect Indian scripts by Unicode block, and match each issue's elements across documents with stable paths.
- **Screen-reader model** (`reader.js`): walks the page as NVDA or TalkBack would, announcing role, name and state for each control and using the effective `lang` of each line to choose the voice. The Web Speech API reads it aloud with an Indian English, Hindi or other Indian-language voice when the device has one.
- **Auto-fix** (`fixes.js`): applies fixes to a fresh parse of the page as its author wrote it (scripts intact), then renders and checks the result again, so the "after" score is measured, not assumed. Low-contrast text is darkened until it meets the WCAG ratio that axe-core reports.
- **AI naming** (`ai-names.js`, `web/js/ai.js`, `ai-worker/`): see [AI naming, measured](#ai-naming-measured).
- **Its own page passes its own checks.** The look follows the yellow tactile paving that guides blind people on Indian pavements and metro platforms, and the type is Atkinson Hyperlegible Next, made by the Braille Institute for low-vision readers. Pahunch's home page scores 100 with Pahunch before every deploy, and axe-core finds no WCAG A or AA problems on the app in light or dark mode.
- **Tests**: 134 tests with Node's test runner and jsdom cover every India rule (with pages that should and shouldn't be flagged), the auto-fix round trip, the screen-reader transcript, the samples, the command line, Pahunch's own page, the rules every AI name and field label must pass, which fields go to the AI, the AI service's input checks, page fetch and security fixes, the web-address box, the command line's exit codes and `--fail-on` levels, the SARIF log and job summary, and the MCP server. GitHub Actions runs them and checks Pahunch's home page with Pahunch before every deploy.

## Rules, measured on pages Adaption invented

Our samples only show that Pahunch finds barriers we planted ourselves. To test it on pages we didn't write, we used **Adaption's Invent a dataset**: we described 15 barriers found on Indian KYC, payment and government pages and asked for short page fragments for fictional banks, payment apps and government services, in English and Indian languages, each with one barrier planted (or none) and the barrier's id as the answer. It made 100 rows ([eval/adaption/indic_banking_a11y_html.jsonl](eval/adaption/indic_banking_a11y_html.jsonl)).

We read every row against WCAG before trusting its label. 48 of the 61 pages labelled "no barrier" had one anyway, most often a visible label that isn't tied to its field, and 5 of the planted barriers weren't really there. We dropped those 53, each with its reason in [eval/barriers.js](eval/barriers.js), leaving 47. `node scripts/eval-rules.js` puts each fragment in a plain page, runs the same checks as the website, and counts a barrier as found when one of the rules that report it fires (full results, including every dropped row: [eval/rules-results.md](eval/rules-results.md)):

| Pages | Result |
|---|---|
| With a planted barrier | **33 of 34 found (97%)** |
| With no barrier | **13 of 13 passed**, with nothing serious reported |
| Labelled "no barrier" but with a real one | Pahunch reported an issue on all 48 |

Scored on Adaption's labels as given, before our review, it was 33 of 39 found and 18 of 61 passed.

In the app, the sample **A page invented by Adaption** opens one of the 47 pages at random, checks it, and says which barrier Adaption planted and whether Pahunch found it ([try it](https://ashish000011.github.io/rack-it-up-2026/#sample=adaption); `#sample=adaption-17` always opens row 17).

![The sample "A page invented by Adaption" on row 17, a broadband application: the note says Adaption planted a placeholder used as the only label and Pahunch found it, above the score and the list of issues](docs/screenshots/adaption.png)

The pages also showed us two gaps, which we closed with new rules and tests: a UPI QR code or CAPTCHA marked as decoration with `alt=""`, which axe-core lets pass, and a button whose hidden name shares no words with what it shows (row 77 shows "Confirm Exit Request" but is named "Submit"). The one miss left is row 82, which accepts only a thumb impression; Pahunch's thumb rule looks for the reverse, a signature with no thumb option.

**A held-out test.** Rules tuned on the pages you score them on can look better than they are. So after every rule was final, Adaption invented 100 more pages ([eval/adaption/indian_web_a11y_barriers.jsonl](eval/adaption/indian_web_a11y_barriers.jsonl)), and we changed no rule after reading them. We read every row the same way and dropped 17: 10 "no barrier" pages that had one, mostly Indian-language text without its `lang`, and 7 planted barriers that weren't really there. `node scripts/eval-rules.js --heldout` scores the 83 left ([eval/rules-heldout.md](eval/rules-heldout.md)):

| Held-out pages | Result |
|---|---|
| With a planted barrier | **67 of 69 found (97%)** |
| With no barrier | **14 of 14 passed** |
| Labelled "no barrier" but with a real one | Pahunch reported an issue on all 10 |

The two misses stay as they are: a `div` with `role="button"` and `tabindex="0"` that only responds to a mouse click (row 62), and an icon-only button hidden from screen readers with `aria-hidden="true"` (row 98).

### Journeys

One barrier anywhere in a journey stops the whole journey, so we tested the journey map too. Adaption's Invent a dataset made 60 KYC journeys of 3 or 4 steps through fictional Indian banks, insurers, wallets and government services, each with one barrier planted at one step, or none ([eval/adaption/indian_kyc_journeys.jsonl](eval/adaption/indian_kyc_journeys.jsonl), exactly as Adaption made it). The journey map and every rule were final before the set was invented, so this is a held-out test, scored once with `node scripts/eval-journeys.js` ([results](eval/journeys-results.md)).

We read every journey. Adaption often wrote a group of people ("face", "motor") where the barrier's name should be, so each journey is scored on the barrier we read in the HTML of the step it named. We dropped 13, each with its reason in [eval/journeys.js](eval/journeys.js): in 10 the named step had no real barrier, and 3 "no barrier" journeys had one.

| Journeys | Result |
|---|---|
| With a planted barrier | **40 of 45 found at the right step (89%)** |
| Where that barrier stops someone completely | the map shows them stopped at that step in **33 of 34**; in the other, a real barrier Adaption didn't plant stops them one step earlier |
| With no barrier | **2 of 2**: all six groups of people finish |

The five misses stay as they are: two OTP timers written as "45s" rather than "45 seconds", two signature pads that only take a drawn signature, and a blink check under the heading "Video KYC", which the rule reads as the video call with an official that it accepts as another way through.

## AI naming, measured

Pahunch's AI service (`ai-worker/`) is a Cloudflare Worker. For each image or icon that auto-fix can only guess a name for, the browser draws the picture to a small PNG and sends it with the text around it and clues from the page's code; the Worker asks Llama 4 Scout, a vision model on Cloudflare Workers AI. The Worker only answers Pahunch's own site, limits requests per minute, and caches answers for 30 days, so checking the same sample again uses no AI quota. Pahunch's rules (`web/js/engine/ai-names.js`) check every answer: they turn down vague names ("image", "click here"), file names, names that are too long and "decoration" on a button, keep a CAPTCHA's characters out, and set the name's language from its script, adding a `lang` attribute so the right voice reads it.

![The Hindi scholarship form after auto-fix: the image button now has alt="आवेदन जमा करें" and lang="hi", marked "Named by AI: check it"](docs/screenshots/ai-names.png)

We measure it on two test sets in `eval/`, with `node scripts/eval-ai.js` (full results: [eval/results.md](eval/results.md)):

| Test set | Cases | Result |
|---|---|---|
| Hand-made: sample-page images, common icons where Indian bank and government pages use them, pictures of words | 29 | **28/29 right (97%)** |
| Words in images invented with Adaption, in 11 languages | 69 | **65/69 read exactly (94%)**: 27 of 31 in Indian languages and all 38 in English, with 4.2% of letters wrong |

The second set comes from **Adaption's Invent a dataset**. We described images of words on Indian bank, payment, KYC and government pages in 11 languages, and it made 100 rows ([eval/adaption/](eval/adaption/indian_web_ocr_eval.jsonl)). We read every row and dropped 31: placeholders, "click here", cut-off or misspelt words and duplicates, each with its reason in [eval/adaption.js](eval/adaption.js). We draw the rest as buttons and notices, and the AI must read them back letter for letter, because voice-control users say the words they see (WCAG 2.5.3, Label in Name). We measured after each change to the prompt, and each run is in the commit history:

| Run | Words in images read exactly | Letters wrong | Hand-made cases right |
|---|---|---|---|
| 1. First prompt | 53/69 | 13.4% | 27/29 |
| 2. Read the words in the picture first, letter for letter | 61/69 | 6.3% | 26/29 |
| 3. Clues from the code are only clues; Pahunch turns down file names | 63/69 | 5.9% | 28/29 |
| 4. The page's own text is quoted and marked as data, so a page can't pose as instructions (OxCode's security fix) | **65/69** | **4.2%** | **28/29** |

The first run showed the AI shortening labels ("Click HERE to verify" became "Verify") and copying text from the page instead of reading the picture. The second run fixed most of that, but named two pictures of words after their file names ("helpline-banner"). Its weak spot now is Odia: it read none of the 3 Odia cases.

We also built in Gemma 4 on Adaption's hosted inference as a second model. Adaption's API turned away every request from Cloudflare Workers (a bare 403, even with no key), while the same request from a PC got its normal reply, so that model is switched off (`ADAPTION = "off"` in `ai-worker/wrangler.toml`).

### Form fields

A field with no label is read as "Edit text, blank". Auto-fix ties a field to the visible label next to it when there is one; when there isn't, it could only turn the field's code name into words, such as "Fname" or "Kisan card". So the AI now names those fields too. The browser sends the words around the field and the field's own code (type, name, placeholder, autocomplete, a list's options), never a picture, and the AI answers in the form's own language. Pahunch's rules check every label: they turn down vague words ("field", "enter here"), example values such as ABCDE1234F, the field's own code name, and labels that are too long, and they drop a leading "Enter your". Radio buttons, checkboxes and file pickers keep auto-fix's guess, because they are named by the option beside them.

![The Hindi scholarship form after auto-fix: the day box of the date of birth had no label; it now has aria-label="दिन" (day) and lang="hi", with a note that Llama 4 Scout wrote the label from the text near it and Pahunch's rules checked it](docs/screenshots/ai-field.png)

To measure it, **Adaption's Invent a dataset** made 200 unlabelled fields from Indian bank, payment, KYC and government forms in 12 languages, each with the words around it and the label a sighted person reads there ([eval/adaption/indian_form_field_labels.jsonl](eval/adaption/indian_form_field_labels.jsonl), exactly as downloaded, in JSON lines). We read every row and dropped 38, each with its reason in [eval/fields.js](eval/fields.js): 10 that weren't one field, 10 checkboxes, radio buttons and file pickers, 5 with garbled or misspelt text, and 13 whose label was wrong, unclear or missing. Adaption's Measure tab drew these charts of the set:

| What the fields ask for | Where they come from |
|---|---|
| ![Adaption's chart of the 200 form fields by the information they ask for: identification and reference numbers 58, money and payment details 40, contact and location 35, names and personal profile 28, confirmations, documents and choices 20, dates and time periods 12, then property and travel details and application choices](docs/screenshots/adaption-chart-field-types.png) | ![Adaption's chart of the 200 form fields by service sector: banking, payments and identity checks 72; housing, construction and heritage 29; taxes and public services 27; transport and travel 20; pensions and social support 19; education and scholarships 16; insurance and health services 11; business, shopping and general forms 6](docs/screenshots/adaption-chart-sectors.png) |

We wrote the field prompt on the odd rows only, and scored the even rows once, after it was final (`node scripts/eval-fields.js --heldout`, [eval/fields-heldout.md](eval/fields-heldout.md)):

| 84 held-out fields | Same key words | Exact | Indian-language labels in the right script |
|---|---|---|---|
| Auto-fix alone, without AI | 20 (24%) | 9 (11%) | 0 of 22 |
| **AI label** | **74 (88%)** | **69 (82%)** | **22 of 22** |

"Same key words" accepts "PAN" for "PAN number", but not "Name" for "Mother's name". On the 78 rows we wrote the prompt on, the AI got 72 (92%) ([eval/fields-results.md](eval/fields-results.md)). Most misses are a near label, such as "UPI ID" for "UPI Virtual Payment Address" or "Mobile number" for "Registered mobile number". The checks turned down one answer, "CVV" for a field whose code name is also cvv; the app then showed auto-fix's guess, which was right there. We changed nothing after reading the held-out rows.

## Run it locally

You need Node.js 20 or later.

```bash
git clone https://github.com/Ashish000011/rack-it-up-2026.git
cd rack-it-up-2026
npm ci
node scripts/serve.js      # then open http://localhost:8080/
npm test                   # run the tests
```

The site itself needs no build step: `web/` is served as it is.

## Command line and CI

Check files or URLs from a terminal, or stop accessibility regressions in CI:

```bash
npx --yes github:Ashish000011/rack-it-up-2026 page.html
npx --yes github:Ashish000011/rack-it-up-2026 https://example.com/kyc --json
npx --yes github:Ashish000011/rack-it-up-2026 dist/*.html --fail-on=serious --fix
```

- `--fail-on=LEVEL` exits with code 1 when it finds a blocker or an issue at `critical`, `serious` (the default), `moderate` or `minor` level; `none` never fails.
- `--json` prints the results as JSON.
- `--fix` writes an auto-fixed copy of each file as `NAME.fixed.html`.
- `--journey` treats the pages as the steps of one journey, in the order given, and prints who is stopped at which step, before and after auto-fix.
- `--sarif=FILE` writes a SARIF 2.1.0 log for GitHub's code scanning, and `--summary=FILE` adds a Markdown summary of the run to FILE.

To run it on every push or pull request, add Pahunch's GitHub Action to a workflow. The job fails when Pahunch finds a blocker or a serious issue, and it adds a table of scores and top issues to the run's summary page. Its SARIF log puts every issue in the repository's **Security** tab, and on a pull request next to the line of the element that causes it:

```yaml
permissions:
  contents: read
  security-events: write
# ...
- uses: actions/checkout@v4
- uses: Ashish000011/rack-it-up-2026@main
  id: pahunch
  with:
    files: dist/*.html
    fail-on: serious
- uses: github/codeql-action/upload-sarif@v3
  if: always()
  with:
    sarif_file: ${{ steps.pahunch.outputs.sarif-file }}
```

See [docs/github-action.md](docs/github-action.md) for its inputs and limits. The Action was built and pushed with the OxCode agent, and `.github/workflows/action-check.yml` tests it on every push: Pahunch's own home page must pass, and the bank KYC sample must fail.

The colour-contrast and tap-target checks need a real browser, so they run on the website but not on the command line.

### For AI coding assistants (MCP)

`bin/pahunch-mcp.js` is a [Model Context Protocol](https://modelcontextprotocol.io) server with two tools: `check_page` returns the score, the blockers and every issue with who it stops, and `fix_page` returns the auto-fixed HTML and the fixes a person still has to check. An assistant such as Claude Code, Cursor, VS Code or OxCode can then check a KYC page while it writes it. In Claude Code:

```bash
claude mcp add pahunch -- npx -y -p github:Ashish000011/rack-it-up-2026 pahunch-mcp
```

See [docs/mcp.md](docs/mcp.md) for other editors.

## Built with OxCode

OxCode, the coding agent behind the Best Build with OxCode track, built these parts and committed and pushed them itself; each of its commits carries a `Co-authored-by: OxCode` line. We wrote each task, reviewed every push, and deployed the AI service ourselves.

- **The GitHub Action** (`action.yml`, [docs/github-action.md](docs/github-action.md)) and the workflow that tests it on every push.
- **The page fetch** (`POST /page` in `ai-worker/`), with its guards against reaching local and private addresses, and its tests.
- **The "Check a web address" box**: the form, `fetchPage()` with a plain sentence for every error the service can send, `#url=` links that work while the page is open, a real page to try, and tests.
- **A security review of the AI service** ([docs/security-review.md](docs/security-review.md)), with fixes and tests: an unexpected error still comes back as JSON the app can read, the rate-limit tables can't grow without end, a public name that resolves to a private address is refused (a DNS lookup before every fetch), and the page text in the AI prompt is marked as data, so a page can't pose as instructions. We reviewed it and deployed it on 13 December.
- **Command-line tests** (`test/cli.test.js`) for what CI relies on: exit codes, the `--fail-on` levels, `--fix` and missing files.
- **For the semi-final: SARIF and a job summary** for the GitHub Action and the command line (`--sarif`, `--summary`), so issues show up in GitHub's code scanning and on pull requests. We fixed one step of its test workflow afterwards: GitHub gives each step its own summary file, so the step that checks the summary now writes one it can read.
- **For the semi-final: the MCP server** (`bin/pahunch-mcp.js`, [docs/mcp.md](docs/mcp.md)), with its tests.

## Limits

- Pahunch is a first check, not a certified accessibility audit. Automated tools find many barriers but not all of them; test with disabled users too, as the judgment requires.
- The screen-reader view is a simplified model of NVDA and TalkBack, and speech depends on the voices installed on your device.
- Auto-fix inserts placeholders that need you, such as your real helpline number, a real audio CAPTCHA and a captions file. Pahunch marks these "check the wording".
- AI names and field labels can be wrong, so each one is marked "Named by AI: check it". A field with no words near it and a code name like "f1" still gets only a guess. The AI can't read Odia yet (0 of 3 in our test set). The AI service runs on Cloudflare's free tier, which has a daily limit; when it runs out, Pahunch uses its rule-based fixes until the next day.
- Many bank sites turn away requests from cloud servers, so the address box can't fetch them (19 of the 45 real pages we tried); use the bookmarklet there. The bookmarklet needs pop-ups allowed, and a few sites block it. Pasting the page's HTML works when the HTML holds the page; a page that builds itself with JavaScript arrives empty, and Pahunch says "Nothing to check" rather than giving it a score.
- The journey map checks each step on its own, so it can't see a barrier that only shows up between steps, such as a session that ends while you look for a document.
- The complaint letter is a starting point, not legal advice: check the barriers it lists, fill in the parts in [square brackets], and send it to the company's grievance officer before going to the regulator.
- "See it as" is a simulation, a rough guide to what some people see, not a test.
- The banks, merchants and portals in the samples are fictional.

## Credits

- Type: [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next) by the Braille Institute (SIL Open Font License 1.1), served from `web/fonts/` with its licence.
- WCAG checks by [axe-core](https://github.com/dequelabs/axe-core) 4.14 (MPL-2.0), included unmodified in `web/vendor/`.
- jsdom for the command line and tests.
- AI naming by Meta's Llama 4 Scout on [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/).
- All five Adaption test sets were made with [Adaption](https://adaptionlabs.ai)'s Invent a dataset: two sets of barrier pages, the words in images, the form fields and the KYC journeys. The icons in the hand-made test set follow [Feather](https://feathericons.com) (MIT).
- Built during Rack It Up 2026 (11 to 13 Dec 2026, and 16 to 17 Dec for the semi-final) by team ThunderX (Ashish Bharti and Madhukar Verma), with Claude Code and [OxCode](https://www.oxcode.ai) as AI coding assistants, which the hackathon rules allow. Commits made by the OxCode agent carry a `Co-authored-by: OxCode` line.
