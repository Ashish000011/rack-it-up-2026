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

## Status (13 Dec, 3 AM IST)

- The idea is final: **Pahunch**, accessibility checks for Indian KYC, payment and government pages, in the Developer Tools & Infra theme. See `README.md`.
- Hosting: GitHub Pages from this repo. `.github/workflows/pages.yml` runs the tests and deploys `web/` on every push to `main`. Live: https://ashish000011.github.io/rack-it-up-2026/
- AI naming: the Cloudflare Worker in `ai-worker/` (https://pahunch-ai.pahunch.workers.dev) asks Llama 4 Scout on Workers AI to name images and icons. The app checks every name and falls back to its own fixes when the AI is down. Deploy it with `npx wrangler deploy` in `ai-worker/` (needs a Cloudflare login). Gemma 4 on Adaption is built in but switched off, because Adaption's API turns away requests from Cloudflare Workers.
- The Worker also has `POST /page` (built by OxCode, deployed 12 Dec): it fetches a public page's HTML for the app's "Check a web address" box.
- Measure the AI with `node scripts/eval-ai.js`; results go to `eval/results.md`. The words-in-images test set was made with Adaption's Invent a dataset (`eval/adaption/`).
- Measure the rules with `node scripts/eval-rules.js`; results go to `eval/rules-results.md`. Adaption invented 100 barrier pages (`eval/adaption/indic_banking_a11y_html.jsonl`, byte-exact). We read every row: 53 dropped with reasons in `DROPPED` in `eval/barriers.js` (48 "no barrier" pages had a real one; 5 planted barriers weren't real). On the 47 kept: 33/34 barriers found, 13/13 clean pages passed; Pahunch flagged all 48 not-clean pages. Two new rules came from it (`image-hidden-informative`, `label-not-in-name`), so there are now 17 India rules. The one miss, row 82, is thumb-impression-only; leave it as an honest miss.
- The engine reports `empty` for pages with nothing to check (JavaScript-built shells); the CLI and the web app say "Nothing to check" instead of a score.
- Live in the app: the "Check a web address" box (`#url=` links), the "A page invented by Adaption" sample (`#sample=adaption`, `#sample=adaption-17`) and the tactile-paving design (yellow and ink, Atkinson Hyperlegible Next). The README and video script are up to date as of 2:50 AM.
- Organizer answers (12 Dec, see `docs/hackathon-brief.md`): redeploying the same code during the freeze is fine; OxCode CLI commits count; Adaptive Data counts for Best Use of Adaption, and a deeper, more central use and showing it clearly in the demo and PPT gives a better chance.
- Team: **ThunderX** (the Unstop team name field is locked, so Ashish is asking the organizers to rename it). Members: Ashish Bharti (leader) and Madhukar Verma, whose Unstop confirmation still showed "pending" on 12 Dec. Don't put the old Unstop team name in the repo: it is part of an email address.

## OxCode (Best Build with OxCode track)

- The OxCode CLI (`oxcode`, npm `oxcode-ai`) is installed and signed in on Ashish's PC. It works in its own checkout, `E:\rack-it-up-oxcode`, never in this one. Ashish approved running it with full access: `oxcode --full-access --trust-folder --check-command "npm test" --cwd E:/rack-it-up-oxcode --task-file <task.md>`, in the background, then review its push.
- Task files are in `.local/oxcode/` (outside git). Done and pushed by OxCode itself: the GitHub Action, `POST /page`, the "Check a web address" box (10cbcd8) and its follow-ups (2896f33: a 40 s wait, `#url=` links while the page is open, a "Try a real page" link). The account is on Pro since 2:33 AM (200 runs a day). Never commit OxCode's work yourself.
- Running since 2:50 AM in the background, output in `.local/oxcode/run-3.out` and `run-4.out`: task 3, a security review of the Worker (may change `ai-worker/src/index.js`, `wrangler.toml`, `test/ai.test.js`, `test/page.test.js` and `docs/security-review.md`; it doesn't deploy), then task 4, CLI tests (`test/cli.test.js`, and `bin/pahunch.js` only for real bugs).

## Next steps, in order (keep this list current)

If you're a new Claude Code session taking over: run `git pull`, `npm ci` and `npm test` first (84 tests pass), then carry on from the top of this list. Ashish's Cloudflare (Wrangler), GitHub (gh) and OxCode logins, PowerPoint, and the deck script in `.local/deck/` are only on his PC.

1. **Fix two UI bugs the new screenshots showed** (not done yet):
   - In `web/css/app.css`, the redesign's `p code, li code { white-space: nowrap; }` also hits `<pre><code>` inside issue cards (each card is an `li`), so long "After" code pushes the card into the preview. Add `pre code { white-space: inherit; }` right after it, and `min-width: 0` to `.issue`.
   - In `web/js/engine/axe-map.js`, `input-button-name` has no plain wording, so raw axe text shows on `#sample=adaption-17`, the page the video uses. Add it to `AXE_PLAIN` like `button-name` (blocks: true). Also add plain wording for other common WCAG A/AA axe rules: svg-img-alt, role-img-alt, aria-command-name, aria-toggle-field-name, aria-required-attr, aria-allowed-attr, aria-valid-attr-value, aria-valid-attr, aria-roles, aria-required-children, aria-required-parent, aria-prohibited-attr, link-in-text-block, form-field-multiple-labels, th-has-data-cells, td-headers-attr, object-alt, area-alt, bypass, meta-refresh, blink, marquee, no-autoplay-audio, summary-name, css-orientation-lock. Test it in a new `test/axe-map.test.js`.
   - Then `npm test`, and check `#sample=gov-scholarship+fix` with the AI-named issue open at 1440 and 375 px.
2. **Retake the screenshots** (`node scripts/serve.js`, then `node scripts/screenshots.js`; it now also takes `web-address.png` and `adaption.png`) and commit them with the `scripts/screenshots.js` change. Add the two new shots to the README.
3. **OxCode tasks 3 and 4** (see the OxCode section): review each push, deploy the Worker if it changed, and add both to the README's "Built with OxCode". Then set the README's test count to the new total (84 now).
4. **Deck** (`powershell -ExecutionPolicy Bypass -File .local\deck\build-deck.ps1`): set `$Tests` to the final count, re-tune the slide 7 crop (`Save-Crop "$Shots\ai-names.png" ...`) for the new screenshot, consider the Adaption screenshot on slide 8, rebuild, and check every PDF page for overflow. Then build Ashish's submission copy with `-OutDir` outside `docs/` and `-Email` set to both members' emails (Ashish has them). Never commit emails.
5. **Second Adaption dataset** `indian_web_a11y_barriers`: use it only if the dashboard shows Success and it adds barrier types the first lacks; otherwise skip it.
6. Test the live site on a phone-sized screen and a desktop.
7. Ashish records the video (`docs/demo-video-script.md`, 2:52, done) and submits on Unstop himself. Don't submit anything.
8. No commits after Sun 13 Dec, 6 PM IST.

Each full run of `node scripts/eval-ai.js` uses about 1,300 of the 10,000 free Workers AI neurons a day (the count resets at 5:30 AM IST). Leave enough for judges and the demo. `node scripts/eval-rules.js` uses no AI.
