# Idea shortlist

> **Final choice (12 Dec):** we built **Pahunch**, accessibility checks for Indian KYC, payment and government pages, instead of the ideas below. See the [README](../README.md). These ideas were dropped because many other teams and AI assistants reach them first; the MSME dues idea was dropped after we found about 20 similar 2026 projects on GitHub.

This was the first shortlist, written before the hack started.

What wins here: judges open the live link and try it within seconds. So we want:
- a clear real problem (impact)
- something that works instantly with no signup (working demo)
- real engineering under the hood (technical depth)
- a story that's easy to tell in 3 minutes (presentation)

---

## 1. (Recommended) On-device scam checker: "Sach ya Scam?"

Theme: **AI for Everyday India**. Working name only; avoid "ScamShield", which is Singapore's official government app.

**Problem:** fake KYC, electricity-disconnection, "digital arrest", courier, task-job, lottery and UPI-refund scams hit millions of Indians, especially parents and grandparents. Most people can't tell a scam SMS from a real bank SMS. Get current loss figures from official I4C, NCRP or MHA releases and cite the source on the slide; don't guess numbers.

**What it does:** paste or share any SMS, WhatsApp message, email or link and get an answer in about 1 second:
- A verdict (Likely scam / Suspicious / Looks safe) with a 0 to 100 risk score
- The scam type, for example "Fake KYC update scam" or "Electricity disconnection scam"
- The red-flag phrases highlighted inside the message
- A "Why" list explained in **English and Hindi**, for example "Asks you to share an OTP. Banks never ask for this."
- A link check on each URL: URL shorteners, lookalike domains (`sbi-kyc-update.xyz` vs `onlinesbi.sbi`), risky TLDs, raw IP addresses, punycode and `.apk` downloads
- "What to do" steps: don't click, don't share the OTP or PIN, call the **1930** cyber helpline, report at **cybercrime.gov.in**, and report the number on **Sanchar Saathi (Chakshu)**

**Why it scores well:**
- **Working demo:** no login, no API key and no server, so nothing can break during judging (14 to 20 Dec). Add one-tap example buttons so judges see it work instantly.
- **Impact:** a huge, relatable, India-specific problem, and it's bilingual for parents.
- **Technical depth:** a hybrid detection engine, URL forensics, OCR, an offline PWA and measured accuracy (details below).
- **Privacy:** the analysis runs 100% on the device, so messages never leave the phone. That's a strong slide.

**Features, in priority order:**

1. Paste a message, then see the verdict, score, scam type, highlighted red flags and the bilingual "Why" list (the core)
2. Example chips: KYC, electricity bill, digital arrest, part-time job, courier, lottery, plus a *real* bank OTP SMS that should come out "Looks safe"
3. URL analysis panel
4. "What to do" with tap-to-call 1930 and links to cybercrime.gov.in and Sanchar Saathi
5. EN / हिंदी toggle for the whole UI
6. **Screenshot OCR:** upload a WhatsApp or SMS screenshot and analyze it. tesseract.js (eng+hin) is lazy-loaded with a progress bar.
7. **"Warn my family" button:** opens WhatsApp with a prefilled warning (`https://wa.me/?text=...`)
8. **Read aloud** in Hindi or English with the Web Speech API (`speechSynthesis`, hi-IN / en-IN), for elderly users
9. **PWA:** installable, works offline (service worker), and has a Web Share Target so on Android you can share an SMS straight to the app. Also support `?text=` in the URL so a demo link can prefill a message.
10. "Spot the scam" quiz mode: 8 rounds with an explanation after each, for awareness

**Detection engine (the technical-depth story):**

- **Rule and signal library** with weighted signals, each with patterns in English, Hinglish and Devanagari Hindi plus EN/HI explanation text. For example:
  - Credential requests: share OTP/PIN/CVV, "OTP bata do", "ओटीपी बताएं". Use a negative lookbehind so the real-bank phrase "do NOT share OTP" isn't flagged.
  - Asking for the UPI PIN "to receive money"
  - Remote-access apps (AnyDesk, TeamViewer, QuickSupport) and `.apk` downloads
  - KYC / PAN / Aadhaar update with an account-block threat
  - Electricity disconnection "tonight at 9:30", "contact electricity officer"
  - Digital arrest: CBI, customs, narcotics, money laundering, "video call", TRAI number block
  - Courier or customs parcel held, redelivery fee
  - Task or part-time jobs: "like YouTube videos", "earn ₹5000 daily", Telegram tasks, prepaid tasks
  - Lottery, KBC, prize or cashback
  - Instant loans with a processing fee
  - Investments with guaranteed or double returns, trading WhatsApp groups
  - Reward points expiring, fake traffic e-challans, tax refunds, FASTag or gas KYC
  - "Hi Mum, this is my new number", fake army buyers on OLX, fake customer-care numbers
  - Urgency or threat language and foreign numbers (+92, +84, +62, +855 …)
- **Legit indicators lower the score:** "do not share OTP with anyone", the standard transaction-alert format (debited/credited, Avl Bal), only official domains, and toll-free 1800/1860 numbers.
- **URL forensics:**
  - Extract links even without `http`, such as `bit.ly/x` or `www.x.com`.
  - Keep an allowlist of official domains (banks, UPI apps, `*.gov.in`, `*.nic.in`, India Post, Parivahan, IRCTC and others).
  - Detect a brand name inside a non-official domain.
  - Catch typosquats with edit distance (`amaz0n`, `flipkarrt`), shorteners, risky TLDs (.xyz .top .icu .shop .click …), IP hosts, punycode (`xn--`), `@` in URLs and plain http.
- **A small ML layer:** a Naive Bayes classifier on normalized word and character n-grams that handles Hinglish spelling variety. It's trained on a hand-written labeled set (`tools/dataset.jsonl`, scam and legit, in EN, Hinglish and HI) with exported weights in JSON, so no server is needed. Report precision and recall on a held-out split in the README and PPT.
- **Scoring:** combined logit = bias + Σ(signal weights, with diminishing returns per category) + α·NB log-odds, run through a sigmoid to get a 0 to 100 score. Thresholds: 70 or more is "Likely scam", 35 to 69 "Suspicious", under 35 "Looks safe". Also show the caveat "safe ≠ guaranteed".
- **Tests:** `node --test` unit tests on the engine using real-looking examples, both scams and legit bank SMS.
- **Optional Adaption-track angle:** use Adaption's "Invent a Dataset" to generate a bigger synthetic Hinglish scam/legit dataset, retrain the NB layer and report the accuracy gain. This needs Ashish's Adaption account.

**Stack:** vanilla HTML/CSS/JS ES modules with no build step, so it's trivial to host on GitHub Pages, Netlify or Vercel. tesseract.js comes from a CDN and is lazy-loaded. Optionally add an LLM "explain more" button later, but only with a fallback.

**Risks:** rules can miss new scam styles; say so honestly and show the ML layer and the plan to add community reporting. OCR is slower on low-end phones, so show progress and keep it optional.

---

## 2. Voice Khata for shopkeepers

Theme: **Local Business & Commerce**.

- The shopkeeper speaks in Hindi, for example "Ramesh 200 udhaar", and it's added to the credit ledger. Use the Web Speech API (hi-IN) and parse names and amounts.
- Make a UPI QR or pay link per customer: `upi://pay?pa=…&pn=…&am=…&cu=INR`.
- Send WhatsApp payment reminders with a prefilled Hindi or English message.
- Offline-first PWA with IndexedDB and no signup. Show daily totals and top dues.
- Risk: Khatabook and OkCredit exist, so the pitch has to be "voice-first, no signup, offline".

## 3. PYQ Mapper for students

Theme: **Student Life & Learning**.

- Upload previous-year question papers as PDFs (pdf.js). An LLM tags each question by unit and topic, then you see a frequency heatmap and a study plan.
- Risk: it needs an LLM API key (for example a Gemini free tier on Ashish's account) behind a small backend proxy, plus quota during judging.

---

## Suggested schedule (IST)

| When | What |
|---|---|
| Fri night | Pick the idea, scaffold, **deploy a placeholder to the live URL** |
| Sat morning to evening | Core features, engine with tests, redeploy often |
| Sat night | Polish, Hindi, examples, edge cases, mobile layout |
| Sun until ~1 PM | README, screenshots, PPT (10 slides max, official template), record the demo video (3 min max) |
| Sun 1 to 3 PM | Final test on phone and desktop. Make the repo **public**. **Submit on Unstop.** |
| After Sun 6 PM | **No commits** until Wed 16 Dec, 10 AM |
