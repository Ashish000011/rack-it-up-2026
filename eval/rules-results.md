# Pahunch on barrier pages invented with Adaption

Made by `node scripts/eval-rules.js` from `eval/adaption/indic_banking_a11y_html.jsonl`: 100 short HTML fragments from fictional Indian bank, payment, insurance and government pages, invented with Adaption's Invent a dataset, each with one planted accessibility barrier or none. We read every row against WCAG and dropped 53 whose label was wrong (each is listed below with its reason), leaving 47.

- **Planted barriers found: 33 of 34 (97%).**
- **Pages with no barrier passed: 13 of 13 (100%),** meaning Pahunch reported nothing that blocks a user or is critical or serious on them.
- **48 pages Adaption labelled clean had a real barrier anyway,** most often a visible label that isn't tied to its field. Pahunch reported an issue on 48 of them.
- Scored on Adaption's labels as given, before our review: 33 of 39 planted barriers found, 18 of 61 "clean" pages passed.

| Barrier | Rows | Found |
|---|---|---|
| Input with no label at all (`no-label`) | 4 | 4 (100%) |
| Placeholder used as the only label (`placeholder-only`) | 7 | 7 (100%) |
| Informative image with no alt (`image-no-alt`) | 9 | 9 (100%) |
| Icon-only button with no name (`icon-button`) | 3 | 3 (100%) |
| Indian-language text without its lang (`indic-no-lang`) | 4 | 4 (100%) |
| Image CAPTCHA with no alternative (`captcha-only-image`) | 1 | 1 (100%) |
| OTP field without one-time-code autofill (`otp-no-autocomplete`) | 2 | 2 (100%) |
| Page refreshes or redirects by itself (`meta-refresh`) | 1 | 1 (100%) |
| Video KYC asks you to blink, no other way (`blink-liveness`) | 1 | 1 (100%) |
| Thumb impression or signature, no other way (`thumb-impression`) | 1 | 0 (0%) |
| Clickable div or span, not a button (`div-button`) | 1 | 1 (100%) |
| No barrier (`none`) | 13 | 13 (100%) |

## Misses

| Row | Page | Planted | Pahunch reported |
|---|---|---|---|
| 82 | DigitalSeva Kendra - Pension Scheme Application | `thumb-impression` | `label`, `input-purpose-missing` |

## Rows we dropped

| Row | Page | Labelled | Why we dropped it | Pahunch reported |
|---|---|---|---|---|
| 1 | IndusHealth - Premium Payment | `none` | Not clean: the two payment options are clickable divs that a keyboard can't reach. | `clickable-not-keyboard` |
| 3 | TaxSeva India - GST Filing Portal | `none` | Not clean: the labels aren't tied to their fields, so the fields have no name. | `label` |
| 7 | SwasthCard Health - Vaccination Slot | `none` | Not clean: the Select Center label isn't tied to its list. | `select-name`, `aria-required-children` |
| 8 | SetuGov - Scholarship Portal | `none` | Not clean: the label isn't tied to the file field, and its Hindi has no lang. | `label`, `indic-lang-missing` |
| 10 | ShikshaSetu Gov - Scholarship Application | `none` | Not clean: the documents field has no label and is taken out of the Tab order. | `label`, `input-purpose-missing` |
| 11 | PradhanMantri Fund - Loan Application | `none` | Not clean: the labels aren't tied to their fields, and the gender radio buttons have no labels. | `label`, `input-purpose-missing` |
| 13 | BharatPost - Savings Account | `none` | Not clean: the label isn't tied to the file field, and its Hindi has no lang. | `label`, `indic-lang-missing` |
| 14 | NyayaSahay Legal - Aid Application | `none` | Not clean: the labels aren't tied to their fields, and the phone field has no label at all. | `label`, `select-name`, `input-purpose-missing` |
| 15 | ShramikCard Labor - Benefit Claim | `none` | Not clean: the labels aren't tied to their fields. | `label` |
| 18 | VistaBank - Home Loan | `none` | Not clean: the Loan Amount label isn't tied to the slider. | `label` |
| 19 | AapdaRahat Relief - Disaster Aid Form | `none` | Not clean: the labels aren't tied to their fields. | `label`, `select-name`, `input-purpose-missing` |
| 20 | RailSafar Booking - Ticket Cancellation | `none` | Not clean: the PNR field has no label. | `label` |
| 21 | RuralAgri - Seed Subsidy | `none` | Not clean: the label isn't tied to its list, and its Marathi has no lang. | `select-name`, `indic-lang-missing` |
| 22 | JalJeevan Auth - Connection Request | `none` | Not clean: the three fields have only placeholders as labels. | `input-purpose-missing`, `placeholder-as-label` |
| 24 | BharatInsure - Policy Claim | `none` | Not clean: the file field has no label. | `label` |
| 26 | LokKalyan - Health Card | `none` | Not clean: the Aadhaar label is a span that isn't tied to the field, and its Hindi has no lang. | `label`, `indic-lang-missing` |
| 28 | GangaWater - Connection Request | `none` | Not clean: the label isn't tied to its field. | `label` |
| 29 | OmniPay - Wallet Transfer | `none` | Not clean: the label isn't tied to its field. | `label` |
| 30 | EliteBank - Credit Card Apply | `none` | Not clean: the label isn't tied to its field. | `label` |
| 31 | UrbanCoop Bank - Fixed Deposit | `none` | Not clean: the label isn't tied to its list. | `select-name` |
| 33 | BhoomiRecord Land - Mutation Status | `none` | Not clean: the labels aren't tied to their fields, and the Hindi has no lang. | `label`, `select-name`, `indic-lang-missing` |
| 35 | VayuBank - KYC Update | `none` | Not clean: the Aadhaar label isn't tied to its field. | `label` |
| 36 | NavNirman Housing - Subsidy Checker | `none` | Not clean: the state list has no label, and the income field has only a placeholder. | `select-name`, `placeholder-as-label` |
| 38 | Swarnim Gold Loan - Application | `none` | Not clean: the label isn't tied to its field. | `label` |
| 40 | VidyutBoard Power - Bill Payment Gateway | `none` | Not clean: the labels aren't tied to their fields. | `label` |
| 43 | GraminPay - Wallet Top-up | `none` | Not clean: the label isn't tied to its field. | `label` |
| 45 | GramSarkar Connect - Pension Scheme Registration | `none` | Not clean: the labels aren't tied to their fields, and the button is light grey on white. | `label`, `input-purpose-missing` |
| 47 | JanArogya - Hospital Search | `none` | Not clean: the search field has only a placeholder as its label. | `placeholder-as-label` |
| 51 | DigiSewa - Ration Card Update | `none` | Not clean: the Hindi word in the label has no lang. | `indic-lang-missing` |
| 52 | MitraCredit - Micro Loan | `none` | Not clean: the consent checkbox has no label. | `label` |
| 53 | DigiLocker India - Document Request | `none` | Not clean: the label isn't tied to its list. | `select-name` |
| 55 | JanSeva Portal - Pension Application | `none` | Not clean: the Full Name label is a span that isn't tied to the field, and its Hindi has no lang. | `label`, `indic-lang-missing`, `input-purpose-missing` |
| 56 | Navodaya Insurance - Rider Selection | `none` | Not clean: the rider label isn't tied to its radio button. | `label` |
| 57 | SetuTransport Pass - Metro Card Recharge | `none` | Not clean: the card and amount fields have only placeholders as labels. | `placeholder-as-label` |
| 60 | DigiLocker Gov - Document Upload | `div-button` | No barrier: the drop area has no click handler, and a real Browse Files button does the same job. | nothing |
| 62 | BharatSeva Portal - Farmer Pension Registration | `placeholder-only` | No barrier: both fields have labels tied to them; the placeholders are only hints. | `input-purpose-missing` |
| 65 | BharatSeva Connect - Pension Disbursement Form | `placeholder-only` | No barrier: both fields have labels tied to them; the placeholder is only a hint. | `input-purpose-missing` |
| 66 | BharatPay Solutions - UPI Merchant Registration | `placeholder-only` | No barrier: every text field has a label tied to it; the placeholders are only hints. (Its list has no label, a different barrier.) | `select-name`, `input-purpose-missing` |
| 73 | VanijyaVyapar - SME Working Capital Form | `none` | Not clean: the labels aren't tied to their fields. | `label`, `input-purpose-missing` |
| 74 | Aryavarta NRI Bank - Account Type Selection | `none` | Not clean: the four account fields have only placeholders as labels. | `placeholder-as-label` |
| 75 | Ganga NRI Services - Minor Declaration | `none` | Not clean: the guardian label isn't tied to its list, and the fields inside the sentences have no labels. | `label`, `select-name`, `input-purpose-missing`, `placeholder-as-label` |
| 77 | NPS Trust - Pension Account Exit Form | `none` | Not clean: the button shows "Confirm Exit Request" but its hidden name is "Submit". | `label-not-in-name` |
| 79 | Sagar Overseas Bank - Declaration Forms | `none` | Not clean: the labels aren't tied to their fields. | `label` |
| 80 | Hindustan NRI Services - Mode of Operation | `none` | Not clean: the joint-applicant labels aren't tied to their fields. | `label` |
| 81 | NavNirman Housing Finance - Home Loan Pre-Approval | `image-no-alt` | No barrier: the only image is a loading spinner, and alt="" rightly marks it as decoration. | `label`, `input-purpose-missing` |
| 83 | ArogyaSetu Insurance - Claim Intimation Portal | `none` | Not clean: the upload icon has no alt, and the file field has no label. | `label`, `image-alt`, `input-purpose-missing` |
| 85 | ShikshaVritti - Education Loan Disbursement | `none` | Not clean: the labels aren't tied to their fields, so the placeholders are their only names. | `placeholder-as-label`, `input-purpose-missing` |
| 88 | BharatGramin Bank - Rural KYC Onboarding | `none` | Not clean: the labels aren't tied to their fields. | `label`, `input-purpose-missing`, `placeholder-as-label` |
| 89 | Yamuna Trust Bank - Signature Mismatch | `none` | Not clean: the radio buttons have no labels, and the other labels aren't tied to their fields. | `label`, `input-purpose-missing` |
| 91 | Kaveri Financial Solutions - Form 60 Declaration | `none` | Not clean: the fields in the table and inside the sentences have no labels. | `label`, `input-purpose-missing` |
| 92 | Saraswati Overseas Bank - PIO/OCI Declaration | `none` | Not clean: the checkboxes have no labels, and the relative's-name label isn't tied to its field. | `label`, `input-purpose-missing` |
| 94 | eDistrict Maharashtra - Caste Certificate Application | `none` | Not clean: the three file fields have no labels. | `label`, `input-purpose-missing` |
| 96 | Videsh Capital Bank - NRE Funding Details | `none` | Not clean: the labels aren't tied to their fields. | `label`, `select-name`, `placeholder-as-label` |
