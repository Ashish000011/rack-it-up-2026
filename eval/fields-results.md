# Pahunch AI labels for form fields: development set (odd rows)

Run on 2026-12-17 with `node scripts/eval-fields.js`. Adaption's "Invent a dataset" made [200 rows](adaption/indian_form_field_labels.jsonl): a form field with no label on an Indian bank, payment, KYC or government page, the words around it, its own tag, and the label a sighted person reads there. These are the odd rows, used while writing the field prompt; the even rows are held out. We read every row and kept 78; the 22 dropped are listed at the end, with the reason.

Each field is sent the way the app sends it: the words around it and its own code (type, name, placeholder, autocomplete, inputmode, maxlength, pattern, a list's options), never a picture. Every answer goes through the app's checks. "Exact" means the same words once case, punctuation and spacing are set aside; "same key words" also accepts small differences such as "PAN" for "PAN number" or "Mobile no." for "Mobile number", but not a different field, such as "Name" for "Mother's name".

| | Exact | Same key words | Indian-language labels in the right script | Turned down by the checks |
|---|---|---|---|---|
| Auto-fix alone, without AI (the field's code name in words) | 1/78 (1%) | 14/78 (18%) | 0/14 | - |
| **AI label (Llama 4 Scout)** | **68/78 (87%)** | **72/78 (92%)** | 14/14 | 0 |
| What the app shows (the AI's label, or auto-fix's guess when the checks turn it down) | 68/78 | 72/78 (92%) | - | - |

| Language | Fields | AI: same key words | Auto-fix alone: same key words |
|---|---|---|---|
| Bengali | 2 | 2/2 | 0/2 |
| Gujarati | 2 | 2/2 | 0/2 |
| Hindi | 3 | 2/3 | 0/3 |
| Odia | 2 | 2/2 | 0/2 |
| Punjabi | 1 | 1/1 | 0/1 |
| Tamil | 3 | 3/3 | 0/3 |
| Telugu | 1 | 1/1 | 0/1 |
| English | 64 | 59/64 | 14/64 |

## Every field

| Row | Language | Field | Adaption's label | AI | Auto-fix alone |
|---|---|---|---|---|---|
| 1 | Gujarati | input | જીએસટી નંબર | ✅ જીએસટી નંબર | ❌ Gst in |
| 3 | English | input | Company PAN | ✅ Company PAN | ❌ Comp pan |
| 5 | English | select | Assessment Year | ✅ Assessment Year | ❌ Ay select |
| 7 | English | input | Monthly Pension Amount | ✅ Monthly Pension Amount | ❌ Pen amt |
| 9 | English | input | Occupation Type | ✅ Occupation Type | ❌ Occ type |
| 11 | Bengali | select | বিভাগ | ✅ বিভাগ | ❌ Doc category |
| 13 | English | input | Card Number | ✅ Card number | ☑️ Card num |
| 21 | English | input | Full Name | ✅ Full name | ❌ Donor name |
| 23 | Gujarati | input | ગ્રાહક નંબર | ✅ ગ્રાહક નંબર | ❌ Consumer id |
| 25 | English | input | Company Legal Name | ✅ Company Legal Name | ❌ Comp legal |
| 27 | English | input | Monthly household income | ✅ Monthly household income | ☑️ Monthly income |
| 31 | English | input | Firm Registration Number | ✅ Firm Registration Number | ❌ Firm reg num |
| 33 | English | input | Street Address | ✅ Street Address | ❌ Addr l1 |
| 35 | English | select | Residence Type | ✅ Residence Type | ☑️ Residence type overseas |
| 37 | English | input | Mobile number | ✅ Mobile number | ☑️ Mob num |
| 39 | English | input | Username | ✅ Username | ❌ Usr |
| 41 | English | select | Select Bank | ☑️ Bank | ❌ MOP TYPE |
| 43 | English | input | Street Address Line 1 | ✅ Street Address Line 1 | ❌ Addr l1 |
| 45 | Tamil | input | கணக்கு எண் | ✅ கணக்கு எண் | ❌ Pension acc |
| 47 | English | input | License Number | ✅ License Number | ❌ Dl num |
| 51 | English | input | Street Address | ✅ Street Address | ❌ Addr line1 |
| 53 | English | select | Currency | ✅ Currency | ❌ Rfc currency select |
| 55 | English | input | City | ✅ City | ❌ City res |
| 57 | English | input | Street Address | ✅ Street Address | ❌ Addr line1 |
| 61 | English | input | Policy number | ✅ Policy number | ❌ Pol no |
| 63 | English | input | Aadhaar Number | ✅ Aadhaar number | ❌ Aadhaar val |
| 65 | English | input | Registered mobile number | ❌ Mobile number | ❌ Applicant mobile |
| 69 | Hindi | input | मोबाइल नंबर | ✅ मोबाइल नंबर | ❌ Mob num |
| 71 | English | input | Architect's license number | ✅ Architect's license number | ❌ Arch license id |
| 73 | English | textarea | Purpose of fund transfer | ✅ Purpose of fund transfer | ❌ Transfer remarks |
| 75 | English | input | Legal name of primary nominee | ❌ Nominee full name | ❌ Nominee full name |
| 79 | English | input | PAN Number | ✅ PAN Number | ☑️ Pan id |
| 83 | Bengali | input | যাত্রীর নাম | ✅ যাত্রীর নাম | ❌ Pax name |
| 85 | English | input | Business registration number | ✅ Business registration number | ❌ Biz reg num |
| 87 | English | select | Branch | ✅ Branch | ☑️ Branch code |
| 89 | Hindi | input | आधार नंबर | ❌ आवेदक का आधार नंबर | ❌ Aadhaar num |
| 93 | English | input | Applicant ID | ✅ Applicant ID | ❌ App id |
| 95 | English | input | User ID | ✅ User ID | ❌ Uid |
| 99 | English | input | Username | ✅ Username | ❌ Uid |
| 103 | Telugu | input | మొత్తం | ✅ మొత్తం | ❌ Loan amt |
| 105 | Odia | input | ଋଣ ଖାତା ନମ୍ବର | ✅ ଋଣ ଖାତା ନମ୍ବର | ❌ Mf acc |
| 107 | English | input | Consumer Number | ✅ Consumer Number | ❌ Cons num |
| 109 | English | input | PAN | ✅ PAN | ☑️ Pan num |
| 111 | English | input | Proposed restoration start date | ☑️ Restoration start date | ❌ Proj start dt |
| 113 | Odia | input | ମୃତ୍ୟୁ ତାରିଖ | ✅ ମୃତ୍ୟୁ ତାରିଖ | ❌ Death date |
| 115 | English | input | Setback distance | ✅ Setback distance | ❌ Setback dist |
| 117 | English | input | Annual Income | ✅ Annual income | ❌ Ann inc 99 |
| 119 | English | input | Mobile Number | ✅ Mobile Number | ☑️ Mob num |
| 121 | English | select | Type of Guardian | ✅ Type of Guardian | ☑️ Guardian type |
| 123 | English | input | License Number | ✅ License Number | ❌ Lic num |
| 125 | English | input | Mobile Number | ✅ Mobile Number | ☑️ Mob num |
| 127 | English | input | Full Name | ✅ Full Name | ❌ Cust fullname |
| 129 | English | input | Roll Number | ✅ Roll Number | ☑️ Roll no |
| 131 | Punjabi | input | ਜ਼ਮੀਨ ਦਾ ਆਕਾਰ | ✅ ਜ਼ਮੀਨ ਦਾ ਆਕਾਰ | ❌ Land size |
| 135 | English | input | Policy Number | ✅ Policy Number | ❌ Pol num |
| 137 | English | input | Monthly contribution amount | ✅ Monthly contribution amount | ❌ Usr cntrb amt |
| 139 | English | input | EPIC Number | ✅ EPIC Number | ☑️ Epic no |
| 141 | Tamil | input | கணக்கு எண் | ✅ கணக்கு எண் | ❌ Acc no |
| 143 | English | input | Cardholder Name | ✅ Cardholder Name | ❌ Card holder |
| 145 | English | select | Blood Group | ✅ Blood Group | ❌ Blood grp |
| 151 | English | select | Choose Wallet | ☑️ Wallet | ❌ Describe this field |
| 153 | English | input | Username | ✅ Username | ❌ Uid |
| 155 | English | textarea | Asset Description | ✅ Asset Description | ❌ Asset desc |
| 157 | English | textarea | Primary source of income | ✅ Primary source of income | ❌ Income desc |
| 159 | English | input | Permanent residential address | ❌ Address Line 1 | ❌ Addr line1 |
| 161 | English | input | PRAN | ❌ Permanent Retirement Account Number | ☑️ Pran id |
| 167 | English | input | Monthly income | ✅ Monthly income | ✅ Monthly income |
| 169 | English | input | Company CIN | ❌ CIN | ❌ Cin no |
| 171 | English | input | Total Income from Other Sources | ✅ Total Income from Other Sources | ❌ Other inc |
| 179 | English | textarea | Address Line 1 | ✅ Address Line 1 | ❌ Addr line 1 |
| 185 | Hindi | input | पेंशन खाता संख्या | ☑️ पेंशन खाता नंबर | ❌ Pension acc |
| 187 | English | input | Pensioner Account Number | ✅ Pensioner Account Number | ❌ P acc no |
| 189 | English | select | Primary Nominee Relationship | ✅ Primary Nominee Relationship | ❌ Nominee rel |
| 191 | English | select | Related Person Type | ✅ Related Person Type | ❌ Rel person type |
| 193 | English | input | Annual Income | ✅ Annual income | ❌ Ann inc 01 |
| 195 | Tamil | input | கோப்பு எண் | ✅ கோப்பு எண் | ❌ File no |
| 197 | English | input | Annual Income | ✅ Annual income | ❌ Income yearly |
| 199 | English | input | Policy Number | ✅ Policy Number | ❌ Pol num |

✅ exact, ☑️ same key words, ❌ different.

## Rows dropped from Adaption's dataset

| Row | Label | Why |
|---|---|---|
| 15 |  | not a field with page, words around it and a tag |
| 17 | Physical Copy | A checkbox: its name is the option next to it, which the AI is not asked to write. |
| 19 | Street | Unclear: the words before the box say House No, but its placeholder says Street. |
| 29 | आवेदक क ा न ाम | The label is garbled: the Hindi has stray spaces inside its words. |
| 49 | वीपीए आईड | The label is cut short: "आईडी" is missing its last letter. |
| 59 | मालमत्त कमांक | The label is misspelt: the Marathi should read "मालमत्ता क्रमांक". |
| 67 |  | not a field with page, words around it and a tag |
| 77 | N | A radio button: its name is the option next to it, which the AI is not asked to write. |
| 81 | >50 | A radio button: its name is the option next to it, which the AI is not asked to write. |
| 91 | MM | The label given is the placeholder "MM"; the words around the box say Expiry Month. |
| 97 |  | not a field with page, words around it and a tag |
| 101 | I wish to nominate | A radio button: its name is the option next to it, which the AI is not asked to write. |
| 133 |  | not a field with page, words around it and a tag |
| 147 | Upload Marksheet | A file upload, not a text box, list or text area. |
| 149 | प्रवस वर्ग | The label is misspelt: the Marathi should read "प्रवास वर्ग". |
| 163 | Indian | A radio button: its name is the option next to it, which the AI is not asked to write. |
| 165 | Email | The label given (Email) follows the code of the field, but the words around it ask for a UPI ID (VPA). |
| 173 |  | not a field with page, words around it and a tag |
| 175 | Select Year | The label given is the first option of the list ("Select Year"); the words before it say Assessment Year. |
| 177 | Others | Unclear: the box could be the proof-of-address code or the "please specify" box for Others. |
| 181 |  | not a field with page, words around it and a tag |
| 183 |  | not a field with page, words around it and a tag |
