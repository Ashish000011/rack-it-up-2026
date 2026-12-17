# Pahunch AI labels for form fields: held-out set (even rows)

Run on 2026-12-17 with `node scripts/eval-fields.js --heldout`. Adaption's "Invent a dataset" made [200 rows](adaption/indian_form_field_labels.jsonl): a form field with no label on an Indian bank, payment, KYC or government page, the words around it, its own tag, and the label a sighted person reads there. These are the even rows, held out while the field prompt was written and scored once, after it was final. We read every row and kept 84; the 16 dropped are listed at the end, with the reason.

Each field is sent the way the app sends it: the words around it and its own code (type, name, placeholder, autocomplete, inputmode, maxlength, pattern, a list's options), never a picture. Every answer goes through the app's checks. "Exact" means the same words once case, punctuation and spacing are set aside; "same key words" also accepts small differences such as "PAN" for "PAN number" or "Mobile no." for "Mobile number", but not a different field, such as "Name" for "Mother's name".

| | Exact | Same key words | Indian-language labels in the right script | Turned down by the checks |
|---|---|---|---|---|
| Auto-fix alone, without AI (the field's code name in words) | 9/84 (11%) | 20/84 (24%) | 0/22 | - |
| **AI label (Llama 4 Scout)** | **69/84 (82%)** | **74/84 (88%)** | 22/22 | 1 |
| What the app shows (the AI's label, or auto-fix's guess when the checks turn it down) | 70/84 | 75/84 (89%) | - | - |

| Language | Fields | AI: same key words | Auto-fix alone: same key words |
|---|---|---|---|
| Assamese | 1 | 0/1 | 0/1 |
| Bengali | 2 | 2/2 | 0/2 |
| Hindi | 2 | 2/2 | 0/2 |
| Kannada | 4 | 4/4 | 0/4 |
| Malayalam | 3 | 2/3 | 0/3 |
| Marathi | 4 | 3/4 | 0/4 |
| Punjabi | 1 | 1/1 | 0/1 |
| Tamil | 2 | 2/2 | 0/2 |
| Telugu | 3 | 3/3 | 0/3 |
| English | 62 | 55/62 | 20/62 |

## Every field

| Row | Language | Field | Adaption's label | AI | Auto-fix alone |
|---|---|---|---|---|---|
| 2 | English | input | Card Number | ✅ Card Number | ✅ CARD NUMBER |
| 4 | English | input | Firm Registration Number | ✅ Firm Registration Number | ❌ Firm reg num |
| 6 | English | input | Email ID | ✅ Email ID | ❌ Email addr |
| 8 | English | input | Architect License No | ✅ Architect License No | ❌ Arch license |
| 10 | Hindi | input | किसान कार्ड नंबर | ✅ किसान कार्ड नंबर | ❌ Kisan card |
| 12 | Kannada | input | ಆಸ್ತಿ ಸಂಖ್ಯೆ | ✅ ಆಸ್ತಿ ಸಂಖ್ಯೆ | ❌ Prop id |
| 14 | Marathi | input | स्टेशन कोड | ✅ स्टेशन कोड | ❌ Src code |
| 16 | English | input | Full Name | ✅ Full Name | ❌ Fname |
| 18 | Malayalam | select | വീട് തരം | ❌ വീടിന്റെ തരം | ❌ House type |
| 20 | Bengali | input | পলিসি নম্বর | ✅ পলিসি নম্বর | ❌ Policy num |
| 22 | English | input | Maiden Name | ✅ Maiden Name | ✅ Maiden name |
| 24 | Malayalam | input | പോളിസി നമ്പർ | ✅ പോളിസി നമ്പർ | ❌ Pol id 01 |
| 26 | Hindi | input | आधार नंबर | ✅ आधार नंबर | ❌ Aadhaar no |
| 28 | English | input | Investment Amount | ✅ Investment Amount | ❌ Deduct amt |
| 30 | English | input | Security Code | ✅ Security code | ✅ Security code |
| 32 | English | input | Enter PIN | ❌ UPI PIN | ❌ U pin |
| 34 | English | select | Application Category | ✅ Application Category | ❌ App cat |
| 36 | Marathi | input | अर्जदाराचे नाव | ✅ अर्जदाराचे नाव | ❌ App name |
| 38 | English | select | Preferred Class of Travel | ✅ Preferred Class of Travel | ☑️ Travel class |
| 40 | English | input | Father's full name | ✅ Father's full name | ☑️ Father name |
| 42 | English | input | Chassis Number | ✅ Chassis Number | ☑️ Chassis no |
| 44 | English | textarea | Problem Statement | ✅ Problem Statement | ❌ Prob stmt |
| 46 | English | input | Company Registration Number | ✅ Company Registration Number | ❌ Comp reg |
| 52 | English | input | Permanent residence address | ❌ Street number and name | ❌ Street addr |
| 54 | English | select | Institution Type | ✅ Institution Type | ❌ Inst type |
| 56 | English | select | Gender | ✅ Gender | ☑️ Gender code |
| 58 | English | select | Select your starting station. | ☑️ Starting station | ❌ Start stn |
| 60 | English | input | UPI Virtual Payment Address | ❌ UPI ID | ❌ Upi id |
| 62 | Bengali | input | নাম | ✅ নাম | ❌ Stu name |
| 64 | English | input | Course Duration (Years) | ✅ Course Duration (Years) | ❌ Course dur |
| 66 | English | select | Select the applicable assessment year | ☑️ Assessment year | ❌ Ay select |
| 68 | English | input | First Name | ✅ First Name | ☑️ Applicant first name |
| 70 | Kannada | input | ಸರ್ವೆ ಸಂಖ್ಯೆ | ✅ ಸರ್ವೆ ಸಂಖ್ಯೆ | ❌ Survey no |
| 72 | Telugu | input | ప్రయాణ తేదీ | ✅ ప్రయాణ తేదీ | ❌ J date |
| 74 | English | input | Previous studio location | ✅ Previous studio location | ❌ Prev studio |
| 78 | English | input | First Name | ✅ First Name | ❌ Describe this field |
| 80 | English | input | UAN Number | ✅ UAN Number | ☑️ Uan no |
| 82 | English | input | CVV | ❌ CVV (turned down: the AI gave a code name, not a label) | ✅ CVV |
| 86 | English | select | Select Wallet | ❌ Preferred Wallet | ❌ Wallet method |
| 90 | English | input | Father's Name | ✅ Father's Name | ✅ Father name |
| 92 | English | input | UPI PIN | ✅ UPI PIN | ✅ Upi pin |
| 94 | English | input | Full Name | ✅ Full Name | ✅ Full name |
| 96 | English | input | Company registration number | ✅ Company registration number | ❌ Comp reg no |
| 98 | Assamese | input | নাম | ❌ মুৰব্বীজনৰ নাম | ❌ Head name |
| 100 | English | select | Account Type | ✅ Account Type | ❌ Acct type cat |
| 102 | English | input | Firm registration number | ✅ Firm registration number | ❌ Firm reg id |
| 104 | English | input | Employee ID | ✅ Employee ID | ❌ Emp id |
| 106 | Kannada | textarea | ಪಡಿತನದ ವಿಳಾಸ | ✅ ಪಡಿತನದ ವಿಳಾಸ | ❌ Addr details |
| 110 | English | select | Occupation | ✅ Occupation | ☑️ Occupation code |
| 112 | Tamil | input | கடன் தொகை | ✅ கடன் தொகை | ❌ Loan amt |
| 114 | English | input | Date | ✅ Date | ❌ Sign date |
| 116 | English | input | Pass ID | ✅ Pass ID | ✅ Pass id |
| 118 | Telugu | select | జిల్లా | ✅ జిల్లా | ❌ District code |
| 120 | Marathi | select | जिल्हा निवडा | ❌ जिल्हा | ❌ District id |
| 122 | English | input | Street Address | ✅ Street Address | ❌ Addr line1 |
| 124 | English | input | Registered mobile number | ❌ Mobile number | ❌ Mob num |
| 126 | English | input | Monthly pension amount | ✅ Monthly pension amount | ❌ Pension amt |
| 128 | Marathi | input | ग्राहक क्रमांक | ✅ ग्राहक क्रमांक | ❌ Cust id |
| 130 | English | input | VPA | ✅ VPA | ❌ Describe this field |
| 132 | English | input | Name | ✅ Name | ❌ P name 2 |
| 134 | English | input | Street Address | ✅ Street Address | ❌ Addr line1 |
| 136 | English | input | Expiry Year | ✅ Expiry Year | ❌ Cc exp year |
| 140 | English | input | Full legal name | ✅ Full legal name | ❌ Usr lgl nm |
| 142 | English | input | City | ✅ City | ❌ Describe this field |
| 144 | English | input | Monthly household income | ✅ Monthly household income | ❌ Hh income |
| 148 | English | input | License Number | ✅ License Number | ❌ Arch license num |
| 150 | Telugu | input | రైతు గుర్తింపు సంఖ్య | ✅ రైతు గుర్తింపు సంఖ్య | ❌ Farmer id |
| 152 | English | input | Reference number | ✅ Reference number | ❌ Ref code |
| 154 | English | input | Permanent residential address | ❌ Address line 1 | ❌ Address line 1 |
| 156 | Tamil | input | கணக்கு எண் | ✅ கணக்கு எண் | ❌ Acc no |
| 158 | Kannada | input | ಆಸ್ತಿ ಐಡಿ | ✅ ಆಸ್ತಿ ಐಡಿ | ❌ Prop id |
| 164 | Punjabi | input | ਖੇਤੀਬਾੜੀ ਨੰਬਰ | ✅ ਖੇਤੀਬਾੜੀ ਨੰਬਰ | ❌ Farm id |
| 166 | English | input | First Name | ✅ First Name | ☑️ CUST FIRST NAME |
| 168 | English | input | Permanent residence address | ☑️ Permanent address | ☑️ Permanent address |
| 176 | English | input | Mobile number | ✅ Mobile number | ☑️ Mob num |
| 178 | English | select | Select your bank | ☑️ Bank | ❌ Payment method |
| 182 | English | select | Assessment Year | ✅ Assessment year | ❌ Ay select |
| 184 | Malayalam | select | പെൻഷൻ വിഭാഗം | ✅ പെൻഷൻ വിഭാഗം | ❌ Pen cat |
| 188 | English | input | Aadhaar Number | ✅ Aadhaar Number | ☑️ Aadhaar id |
| 190 | English | input | Monthly contribution amount | ✅ Monthly contribution amount | ❌ Monthly contrib |
| 192 | English | input | Date of Birth | ✅ Date of Birth | ✅ Dob |
| 196 | English | input | Customer ID | ✅ Customer ID | ❌ Cust id |
| 198 | English | input | Enter UPI ID | ☑️ UPI ID | ❌ Vpa id |
| 200 | English | input | Signature | ✅ Signature | ❌ Signature field |

✅ exact, ☑️ same key words, ❌ different.

## Rows dropped from Adaption's dataset

| Row | Label | Why |
|---|---|---|
| 48 | ఖాతాదారున పేర | The label is garbled: the Telugu is missing its vowel signs. |
| 50 | Save card information | A checkbox: its name is the option next to it, which the AI is not asked to write. |
| 76 | YY | The label given is the placeholder "YY"; the words after the box say Expiry Year. |
| 84 | Make Payment | The label given (Make Payment) is not what the list asks for: the words before it say Select your bank. |
| 88 |  | not a field with page, words around it and a tag |
| 108 | Save card information | A checkbox: its name is the option next to it, which the AI is not asked to write. |
| 138 | Father/Spouse Name | Unclear: the words just before the box say Mother’s Name, but its code and label say father or spouse name. |
| 146 | રોગીનું નામ | The words around the box are garbled: part of the Gujarati is written in Sinhala script. |
| 160 | Gross Annual income | The words around the field are a whole KYC form, with no [HERE] to show where the field is. |
| 162 |  | not a field with page, words around it and a tag |
| 170 | Qualification | Unclear: the box sits after "Signature" in the words around it, but its code and label say Qualification. |
| 172 | Either or survivor | A radio button: its name is the option next to it, which the AI is not asked to write. |
| 174 | खोला | The label given ("खोला", opened) is not what the box asks for: the words before it say बैंक खाता. |
| 180 | Tokenize | A checkbox: its name is the option next to it, which the AI is not asked to write. |
| 186 | Spouse | The label given is the first option of the list ("Spouse"); the words before it say Nominee Relationship. |
| 194 |  | not a field with page, words around it and a tag |
