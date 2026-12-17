# Rack It Up 2026: context for Claude

You're helping Ashish (GitHub: `Ashish000011`) build and ship a project for the **Rack It Up 2026** hackathon. It's a 48-hour online hackathon by Karma Enterprises, run on Unstop. Ashish and Claude build it together; Claude writes most of the code.

Read these first:
- `docs/hackathon-brief.md`: rules, deadlines, deliverables and judging (from the official guidelines and the 10 Dec briefing)
- `docs/ideas.md`: idea shortlist, a recommended design and a build schedule
- `docs/briefing-summary.md`: full notes from the organizers' briefing, including the OxCode tool and Q&A answers

## Hard rules (breaking these can disqualify us)

- **All project code must be written inside the hack window**, from Fri 11 Dec 2026, 6 PM IST to Sun 13 Dec, 6 PM IST. Panelists check commit history, and the first commit must be after Fri 6 PM. This repo's first commit holds docs only and was made after 6 PM on Fri 11 Dec.
- **Don't submit a pre-built project or copy anyone's work.** Open-source libraries, frameworks, public APIs, free tiers, AI models and AI coding assistants are allowed.
- **No commits after Sun 13 Dec, 6 PM IST** until results on Wed 16 Dec, 10 AM IST. Commits after the deadline can count against us.
- **Semi-final: no commits after Thu 17 Dec, 10 PM IST** until the finalists are announced (Fri 18 Dec, 8 PM IST), while the panel scores the semi-final submissions. This is our own caution, the same as round 1's freeze, not a written rule.
- **The live link must work without errors and stay live until Demo Day (20 Dec).** A video alone is not a demo.
- **The repo must be PUBLIC when we submit**, with a README covering what it does, who it's for, the tech used and how to run it. The repo starts private; Ashish flips it in Settings.
- Never commit secrets such as API keys or `.env` files.

## Deliverables

Submit on Unstop by **Sun 13 Dec, 6 PM IST**. Late submissions are not scored, so aim to submit by about 3 PM.

1. Live deployed link, on any host
2. Public repo with the README described above
3. Demo video, up to 3 minutes: show the main flow working and talk over it, with a short 15 to 20 second intro
4. PPT or PDF, up to 10 slides, on the official template: https://rackitup.karmaenterprises.tech/RackItUp-2026-PPT-Template.pptx

## Judging

| Criterion | Weight |
|---|---|
| Working deployed demo | 30% (the PDF says 31.25%) |
| Impact | 25% |
| Technical depth | 25% |
| Presentation | 20% (the PDF says 18.75%) |

A 12-person panel opens the live link and tries it, and checks the repo.

## How to work

- **Deploy something to the live URL early**, even a placeholder, then redeploy often. A broken or missing live link loses the biggest chunk of marks.
- Commit small and often with clear messages, because the panel reads the history.
- Prefer a design that can't break during judging (14 to 20 Dec): avoid a login wall, and avoid depending on a paid or rate-limited API key unless there's a fallback.
- Test on a phone-sized screen. Judges may open the link on mobile.
- Before Sun 6 PM, finish the README, a `docs/` folder with screenshots, the PPT and the video script. Keep the last ~3 hours as a buffer.

## Semi-final status (17 Dec, 7:15 PM IST)

- **Pahunch is a semi-finalist, and the refined version was resubmitted on Unstop on Thu 17 Dec at 7:10 PM IST** (deadline 10 PM), at Ashish's request: the live link, the repo, the new video https://youtu.be/opn459A2Nds, the Unstop deck (`.local/submit/Pahunch-RackItUp2026.pdf`) and a 139-word change note (`.local/submit/change-note-150.txt`; the form allows 150 words, so the longer `change-note.md` was not used). Unstop allows changes until 10 PM (the round's Submission button, then Change Submission). The live link must keep working until Demo Day (20 Dec).
- New since round 1, all live and pushed (142 tests pass):
  - **Journey map** (52da791): `web/js/engine/journey.js`, `web/samples/journey/`, `#journey=savings(+fix)`, several files at once, `pahunch --journey`. Scored once on Adaption's 60 invented KYC journeys (`eval/adaption/indian_kyc_journeys.jsonl`, byte-exact; `eval/journeys.js`, `node scripts/eval-journeys.js`, 208df71): 13 dropped with reasons, 40/45 planted barriers found at the right step, 33/34 blockers shown on the map (row 29 is stopped earlier by an unplanted real barrier), 2/2 clean journeys finish. Held out: never change a rule because of it (misses: rows 12 and 20 "45s" timers, 17 and 19 drawn signatures, 54 a blink check under "Video KYC").
  - **Get it fixed** (ccb4425): `web/js/engine/letter.js` writes a complaint letter (English or Hindi; RBI, SEBI or government escalation) under the scorecard.
  - **See it as** (c922dcb): low vision and three colour-blindness filters on the page preview.
  - **AI labels for form fields.** `aiCandidates` sends unlabelled text fields to the AI (never radio buttons, checkboxes or file pickers), and `checkFieldLabel` in `web/js/engine/ai-names.js` checks each label. Measured on Adaption's 200-field set (`eval/adaption/indian_form_field_labels.jsonl`, byte-exact from Adaption's CSV; 38 rows dropped with reasons in `eval/fields.js`). Odd rows were used to write the prompt (72/78); even rows were held out and scored once: 74/84 with the same key words, against 20/84 for auto-fix alone, and 22/22 Indian-language labels in the right script. `node scripts/eval-fields.js [--heldout]`. Never change the prompt or the checks because of the held-out rows (row 82, "CVV" turned down as a code name, stays).
  - **Real pages.** `node scripts/real-pages.js` checked 45 public front pages of Indian banks, payment services and government portals: 22 checked, 14 with a blocker, median score 40 before auto-fix and 93 after (`eval/real-pages.md`, totals only, never one site's score). The home page's "On real pages" section shows these totals.
  - **OxCode** pushed SARIF and a job summary for the Action (3100d0c; we fixed its test workflow in 9d21eab) and the MCP server (`bin/pahunch-mcp.js`, b1197c1, `docs/mcp.md`). The app's For developers section shows both.
  - README: "New for the semi-final", "On real pages" and "Form fields" sections, with the screenshots `real-pages.png` and `ai-field.png` and two charts from Adaption's Measure tab.
- Deck: `.local/deck/build-deck.ps1` has the semi-final slides (round-1 copy: `build-deck.round1.ps1`; copy from before the journey map: `build-deck.before-journey.ps1`); the review build (17 Dec, 5:55 PM) is in `.local/deck/review/`. Slide 5 shows the journey map, slide 8 is "Five test sets, invented by Adaption".
- Video script: `docs/demo-video-script.md` holds the semi-final script (2:56, with the complaint letter, See it as and the journey map), approved by Ashish and committed (0e60ce9; round-1 copy: `.local/video/demo-video-script.round1.md`). `scripts/record-demo.js` follows it (round-1 copy: `.local/video/record-demo.round1.js`); `.local/video/lines.json` holds its teleprompter lines (from `lines.semi.json`).
- OxCode's runs for today are used up; they come back at 5:30 AM.

## Round-1 status (13 Dec, 4:35 PM IST)

- **Demo video: https://youtu.be/W2Ia9iPH248** (2:52, public, Ashish's voiceover over the scripted recording, with soft background music). The decks carry it as a clickable link on slide 4, with the live link and the repo.
- The idea is final: **Pahunch**, accessibility checks for Indian KYC, payment and government pages, in the Developer Tools & Infra theme. See `README.md`.
- Hosting: GitHub Pages from this repo. `.github/workflows/pages.yml` runs the tests and deploys `web/` on every push to `main`. Live: https://ashish000011.github.io/rack-it-up-2026/
- AI naming: the Cloudflare Worker in `ai-worker/` (https://pahunch-ai.pahunch.workers.dev) asks Llama 4 Scout on Workers AI to name images and icons. The app checks every name and falls back to its own fixes when the AI is down. Deploy it with `npx wrangler deploy` in `ai-worker/` (needs a Cloudflare login). Gemma 4 on Adaption is built in but switched off, because Adaption's API turns away requests from Cloudflare Workers.
- The Worker also has `POST /page` (built by OxCode, deployed 12 Dec): it fetches a public page's HTML for the app's "Check a web address" box.
- Measure the AI with `node scripts/eval-ai.js`; results go to `eval/results.md`. The words-in-images test set was made with Adaption's Invent a dataset (`eval/adaption/`).
- Measure the rules with `node scripts/eval-rules.js`; results go to `eval/rules-results.md`. Adaption invented 100 barrier pages (`eval/adaption/indic_banking_a11y_html.jsonl`, byte-exact). We read every row: 53 dropped with reasons in `DROPPED` in `eval/barriers.js` (48 "no barrier" pages had a real one; 5 planted barriers weren't real). On the 47 kept: 33/34 barriers found, 13/13 clean pages passed; Pahunch flagged all 48 not-clean pages. Two new rules came from it (`image-hidden-informative`, `label-not-in-name`), so there are now 17 India rules. The one miss, row 82, is thumb-impression-only; leave it as an honest miss.
- Held-out test: Adaption's second set (`eval/adaption/indian_web_a11y_barriers.jsonl`, 100 rows, byte-exact) was invented after the rules were final. `node scripts/eval-rules.js --heldout` writes `eval/rules-heldout.md`: 17 dropped with reasons in `HELDOUT_DROPPED`; on the 83 kept, 67/69 barriers found, 14/14 clean pages passed, 10/10 not-clean pages flagged. Never change a rule because of this set; its two misses (row 62, a div with role=button and no key handler; row 98, an aria-hidden icon button) stay.
- The engine reports `empty` for pages with nothing to check (JavaScript-built shells); the CLI and the web app say "Nothing to check" instead of a score.
- Live in the app: the "Check a web address" box (`#url=` links), the "A page invented by Adaption" sample (`#sample=adaption`, `#sample=adaption-17`) and the tactile-paving design (yellow and ink, Atkinson Hyperlegible Next). The README, screenshots, deck (`docs/Pahunch-RackItUp2026.pptx` and `.pdf`, slide 8 shows the Adaption note) and video script are up to date as of 5:40 AM. Tested live at phone size and on a desktop.
- AI re-measured at 5:31 AM with OxCode's prompt v5: 28/29 hand-made, 65/69 words read exactly (27/31 Indian languages, 38/38 English), 4.2% letters wrong. README, `eval/results.md` and deck slide 7 have these numbers.
- Organizer answers (12 Dec, see `docs/hackathon-brief.md`): redeploying the same code during the freeze is fine; OxCode CLI commits count; Adaptive Data counts for Best Use of Adaption, and a deeper, more central use and showing it clearly in the demo and PPT gives a better chance.
- Team: **ThunderX** (the Unstop team name field is locked, so Ashish is asking the organizers to rename it). Members: Ashish Bharti (leader) and Madhukar Verma, whose Unstop confirmation still showed "pending" on 12 Dec. Don't put the old Unstop team name in the repo: it is part of an email address.

## OxCode (Best Build with OxCode track)

- The OxCode CLI (`oxcode`, npm `oxcode-ai`) is installed and signed in on Ashish's PC. It works in its own checkout, `E:\rack-it-up-oxcode`, never in this one. Ashish approved running it with full access: `oxcode --full-access --trust-folder --check-command "npm test" --cwd E:/rack-it-up-oxcode --task-file <task.md>`, in the background, then review its push.
- Task files are in `.local/oxcode/` (outside git). All four tasks are done and were pushed by OxCode itself: the GitHub Action, `POST /page`, the "Check a web address" box (10cbcd8) and its follow-ups (2896f33), a security review of the Worker with fixes (42386bb, `docs/security-review.md`; reviewed and deployed 13 Dec, 5:15 AM, Worker version e0fb74df) and CLI tests (2616b2e). The account is on Pro since 2:33 AM. Never commit OxCode's work yourself.

## Next steps, in order (keep this list current)

If you're a new Claude Code session taking over: run `git pull`, `npm ci` and `npm test` first (142 tests pass), then carry on from the top of this list. Ashish's Cloudflare (Wrangler), GitHub (gh) and OxCode logins, PowerPoint, and the deck script in `.local/deck/` are only on his PC.

0. **Done (17 Dec, 6 PM):** the journey map, the complaint letter and See it as are live; PDF form checks were left out for time. The README covers them (dcfe5e7). Ashish's WhatsApp message to OxCode asking for Pro until 20 Dec was drafted for him; the email went at 5:25 PM. OxCode has 0 runs today.
1. **Done (17 Dec, 6:05 PM):** Ashish approved the review deck and the video script.
2. **Recorded (6:11 PM):** the live-site take ran 3:00.4, so 3.5 s of still frames were cut (136.1-137.6 and 144.3-146.3, checked seamless) and a 2.5 s end card with the "Try it" caption was added: 2:59.4. The unedited take is `.local/video/pahunch-demo.raw.mp4` (`cues.raw.json`), round-1 files are in `.local/video/round1/`, and `music.wav` was remade for 179.4 s. The voiceover server runs on port 8091 (`PORT=8091 node .local/video/serve.mjs`) because a Wondershare program holds 8090. Ashish recorded his voice at 6:49 PM (8 stretches, voice in every part; final mix -14.2 LUFS, peak -0.9 dBFS). **Semi-final video: https://youtu.be/opn459A2Nds** (2:59, public on the Ashish Bharti channel, uploaded at 7:00 PM at his request).
3. **Done (7:04 PM):** both decks built with the new link (slide 4), the public one committed, the README links the new video.
4. **Done (7:10 PM):** resubmitted on Unstop at Ashish's request (6:57 PM: "upload it ... and then submit too on unstop"). Reopening the round showed every field saved: the live link, the repo, https://youtu.be/opn459A2Nds, the change note and the deck PDF.
5. No commits after 10 PM tonight. Finalists (top 5 per theme) are announced on Fri 18 Dec, 8 PM IST. If Pahunch is one: the Demo Day slot comes by email, a tech check (screen share, audio, live link) is on Sat 19 Dec between 10 AM and 6 PM, and the live demo is on Sun 20 Dec between 10 AM and 9 PM. Keep the live link and the AI Worker up until then, and leave the Workers AI neurons for the judges (no full `eval-ai.js` runs while judging is on).

Round 1 was submitted on Unstop on 13 Dec at 4:40 PM IST (video https://youtu.be/W2Ia9iPH248).

How the video and decks were made, for a new version:
- Video: `node scripts/record-demo.js` (with `TTS_JSON=E:/rack-it-up-2026/.local/video/tts.json`) records the live site into `.local/video/pahunch-demo.mp4`, timed to `docs/demo-video-script.md`. Ashish records his voice on the teleprompter page (`node .local/video/serve.mjs`, then http://localhost:8090/, or set `PORT` if 8090 is taken; Pause, Hear this part, Back 5 s and Redo this part work while recording). The server runs `.local/video/mix.mjs` on each finished take: it cleans up the voice and adds `music.wav` (made by `node .local/video/music.mjs`; `MUSIC_DB` sets its level, `off` leaves it out) into `.local/video/pahunch-demo-final.mp4`. Never commit the videos.
- Decks: `powershell -NoProfile -ExecutionPolicy Bypass -File E:\rack-it-up-2026\.local\deck\build-submission.ps1 -Video "<link>"` builds the public deck in `docs/` (commit it) and the Unstop copy with both emails in `.local/submit/` (never commit it). If the second build fails to start PowerPoint, run `build-deck.ps1` again with `-OutDir` and `-Email`.

Each full run of `node scripts/eval-ai.js` uses about 1,300 of the 10,000 free Workers AI neurons a day (the count resets at 5:30 AM IST). Leave enough for judges and the demo. `node scripts/eval-rules.js` uses no AI.
