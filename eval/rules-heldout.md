# Pahunch on held-out barrier pages invented with Adaption

**Held out:** Adaption invented these pages on 13 December, after every Pahunch rule was final, and no rule was changed after we read them. The first set, which found the gaps that became new rules, is in [rules-results.md](rules-results.md).

Made by `node scripts/eval-rules.js --heldout` from `eval/adaption/indian_web_a11y_barriers.jsonl`: 100 short HTML fragments from fictional Indian bank, payment, insurance and government pages, invented with Adaption's Invent a dataset, each with one planted accessibility barrier or none. We read every row against WCAG and dropped 17 whose label was wrong (each is listed below with its reason), leaving 83.

- **Planted barriers found: 67 of 69 (97%).**
- **Pages with no barrier passed: 14 of 14 (100%),** meaning Pahunch reported nothing that blocks a user or is critical or serious on them.
- **10 pages Adaption labelled clean had a real barrier anyway,** most often Indian-language text without its lang. Pahunch reported an issue on 10 of them.
- Scored on Adaption's labels as given, before our review: 69 of 76 planted barriers found, 14 of 24 "clean" pages passed.

| Barrier | Rows | Found |
|---|---|---|
| Input with no label at all (`no-label`) | 15 | 15 (100%) |
| Placeholder used as the only label (`placeholder-only`) | 27 | 27 (100%) |
| Informative image with no alt (`image-no-alt`) | 4 | 4 (100%) |
| Icon-only button with no name (`icon-button`) | 1 | 0 (0%) |
| Indian-language text without its lang (`indic-no-lang`) | 6 | 6 (100%) |
| Image CAPTCHA with no alternative (`captcha-only-image`) | 4 | 4 (100%) |
| Video KYC asks you to blink, no other way (`blink-liveness`) | 1 | 1 (100%) |
| Video with speech and no captions (`video-no-captions`) | 10 | 10 (100%) |
| Clickable div or span, not a button (`div-button`) | 1 | 0 (0%) |
| No barrier (`none`) | 14 | 14 (100%) |

## Misses

| Row | Page | Planted | Pahunch reported |
|---|---|---|---|
| 62 | BharatSeva Connect - Pension Scheme Registration | `div-button` | `input-purpose-missing` |
| 98 | MetroWallet App - Add Money | `icon-button` | nothing |

## Rows we dropped

| Row | Page | Labelled | Why we dropped it | Pahunch reported |
|---|---|---|---|---|
| 2 | Gramin Finance App - Crop Loan Calculator | `none` | Not clean: the Hindi in the heading and options has no lang. | `indic-lang-missing` |
| 4 | Vyapar Mitra Bank - Business Loan Dashboard | `none` | Not clean: the Hindi label has no lang, and the guide video has no captions. | `indic-lang-missing`, `video-captions-missing` |
| 15 | MetroCity Municipal - Water Tax Payment | `none` | Not clean: the Hindi label has no lang, and the payment radio buttons have no labels. | `label`, `indic-lang-missing` |
| 16 | KissanCredit - Card Activation | `none` | Not clean: the Punjabi line has no lang, and the OTP field has no one-time-code autofill. | `indic-lang-missing`, `otp-autofill-missing` |
| 17 | MetroLink Wallet - Recharge Interface | `video-no-captions` | No barrier: the video is muted, loops and has no controls, so there is no speech to caption. | `video-captions-missing` |
| 21 | Punjab State Insurance - Claim Form | `div-button` | No barrier: File Claim is a real <button>, not a clickable div. | nothing |
| 24 | Bengal Finance - Digital Locker | `none` | Not clean: the Bengali heading has no lang. | `indic-lang-missing` |
| 33 | TamilNadu E-Services - Pension Portal | `none` | Not clean: the language list has no label, and its Tamil and Hindi names have no lang. | `select-name`, `indic-lang-missing` |
| 36 | JanSeva Connect - Pension Scheme Application | `none` | Not clean: the Hindi in the name label has no lang. | `indic-lang-missing`, `input-purpose-missing` |
| 42 | JanDhan Seva Portal - Farmer Subsidy Application | `none` | Not clean: the Hindi heading and labels have no lang. | `indic-lang-missing`, `input-purpose-missing` |
| 47 | Suraksha Bima Portal - Claim Registration | `none` | Not clean: the incident-type radio buttons have no labels. | `label`, `input-purpose-missing` |
| 48 | Gramin Seva Bank - Rural Account Registration | `no-label` | No barrier as labelled: the name field's only name is its placeholder, so it's placeholder-only, which Pahunch reported. | `input-purpose-missing`, `placeholder-as-label` |
| 50 | Aravindha Gramin Bank - KYC Video Verification | `video-no-captions` | No barrier as labelled: the video is the muted camera feed, with no speech to caption; the real barrier is the blink test, which Pahunch reported. | `kyc-liveness-blink`, `video-captions-missing` |
| 64 | SatyaGramin Bank - Aadhaar Linking Portal | `placeholder-only` | No barrier: the Aadhaar field has a real label; the placeholder only shows the format. | nothing |
| 69 | SatyaPay UPI - Merchant Onboarding Form | `placeholder-only` | No barrier as labelled: the mobile field has a real label; the real barrier is the unlabelled file field, which Pahunch reported. | `label`, `input-purpose-missing` |
| 89 | Bharat Rojgar Scheme - Job Seeker Profile | `otp-no-autocomplete` | No barrier: there is no OTP field (the mobile field turns autofill off, a different issue). | `input-purpose-missing` |
| 95 | MetroConnect Insurance - Claim Intimation Form | `none` | Not clean: the FIR radio buttons have no labels. | `label` |
