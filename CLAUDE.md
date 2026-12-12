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

## Status (13 Dec, 2:20 AM IST)

- The idea is final: **Pahunch**, accessibility checks for Indian KYC, payment and government pages, in the Developer Tools & Infra theme. See `README.md`.
- Hosting: GitHub Pages from this repo. `.github/workflows/pages.yml` runs the tests and deploys `web/` on every push to `main`. Live: https://ashish000011.github.io/rack-it-up-2026/
- AI naming: the Cloudflare Worker in `ai-worker/` (https://pahunch-ai.pahunch.workers.dev) asks Llama 4 Scout on Workers AI to name images and icons. The app checks every name and falls back to its own fixes when the AI is down. Deploy it with `npx wrangler deploy` in `ai-worker/` (needs a Cloudflare login). Gemma 4 on Adaption is built in but switched off, because Adaption's API turns away requests from Cloudflare Workers.
- The Worker also has `POST /page` (built by OxCode, deployed 12 Dec): it fetches a public page's HTML for the app's "Check a web address" box.
- Measure the AI with `node scripts/eval-ai.js`; results go to `eval/results.md`. The words-in-images test set was made with Adaption's Invent a dataset (`eval/adaption/`).
- Measure the rules with `node scripts/eval-rules.js`; results go to `eval/rules-results.md`. Adaption invented 100 barrier pages (`eval/adaption/indic_banking_a11y_html.jsonl`, byte-exact). We read every row: 53 dropped with reasons in `DROPPED` in `eval/barriers.js` (48 "no barrier" pages had a real one; 5 planted barriers weren't real). On the 47 kept: 33/34 barriers found, 13/13 clean pages passed; Pahunch flagged all 48 not-clean pages. Two new rules came from it (`image-hidden-informative`, `label-not-in-name`), so there are now 17 India rules. The one miss, row 82, is thumb-impression-only; leave it as an honest miss.
- The engine reports `empty` for pages with nothing to check (JavaScript-built shells); the CLI and the web app say "Nothing to check" instead of a score.
- Organizer answers (12 Dec, see `docs/hackathon-brief.md`): redeploying the same code during the freeze is fine; OxCode CLI commits count; Adaptive Data counts for Best Use of Adaption, and a deeper, more central use and showing it clearly in the demo and PPT gives a better chance.
- Team: **ThunderX** (the Unstop team name field is locked, so Ashish is asking the organizers to rename it). Members: Ashish Bharti (leader) and Madhukar Verma, whose Unstop confirmation still showed "pending" on 12 Dec. Don't put the old Unstop team name in the repo: it is part of an email address.

## OxCode (Best Build with OxCode track)

- The OxCode CLI (`oxcode`, npm `oxcode-ai`) is installed and signed in on Ashish's PC. It works in its own checkout, `E:\rack-it-up-oxcode`, never in this one. Ashish approved running it with full access: `oxcode --full-access --trust-folder --check-command "npm test" --cwd E:/rack-it-up-oxcode --task-file <task.md>`, in the background, then review its push.
- Task files are in `.local/oxcode/` (outside git). Done: the GitHub Action (`action.yml`) and `POST /page`. The "Check a web address" box (task 2) is finished in `E:\rack-it-up-oxcode` but not committed: the free plan's 10 runs a day ran out. They come back at 5:30 AM IST; then run `oxcode continue --full-access --trust-folder --cwd E:/rack-it-up-oxcode` so OxCode commits and pushes it. Never commit OxCode's work yourself.
- Still for OxCode, in order: task 3 (security review of the Worker), task 4 (CLI tests). A task can use several runs.

## Next steps, in order (keep this list current)

If you're a new Claude Code session taking over: run `git pull`, `npm ci` and `npm test` first (73 tests pass), then carry on from the top of this list. Ashish's Cloudflare (Wrangler), GitHub (gh) and OxCode logins, PowerPoint, and the deck script in `.local/deck/` are only on his PC.

1. **At or after 5:30 AM IST, OxCode:** run `oxcode continue --full-access --trust-folder --cwd E:/rack-it-up-oxcode` (in the background, output to `.local/oxcode/`) so OxCode commits and pushes the "Check a web address" box it finished in `E:\rack-it-up-oxcode` (reviewed: it looks right). Review its push. Never commit OxCode's work yourself.
2. **Then push the local commits:** 7bce196 (the "A page invented by Adaption" sample: `#sample=adaption` random page, `#sample=adaption-17` row 17), da2e34e (screenshot script options: `OUT_DIR`, `SCHEME`, `SCALE`, `ONLY`) and 1619167 (the tactile-paving redesign: yellow and ink, Atkinson Hyperlegible Next in `web/fonts/`, a braille-P favicon). They wait so OxCode can push its address box without conflicts. After its push: `git pull --rebase origin main`. In `web/css/app.css` keep the redesign's version (it already styles OxCode's `.url-check` box); in `web/index.html` and `web/js/app.js` keep both sides (OxCode's change is in the own-page panel; the redesign's is in the head, hero and footer). Then `npm test`, check in the browser (`node scripts/serve.js`), push, and check the live site.
3. **Address-box follow-ups** (after OxCode's push): raise the client timeout in `web/js/ai.js` `fetchPage` to about 40 s (the Worker allows 25 s and slow government sites need it); handle `#url=` on hashchange too; maybe an example chip such as scholarships.gov.in. Then OxCode tasks 3 (security review of the Worker) and 4 (CLI tests) in `.local/oxcode/`.
4. **Second Adaption dataset** `indian_web_a11y_barriers` (relaunched 12:08 AM, still "Running" at 12:50 AM; the first took about 3 hours): when the dashboard shows "Success", extract it the same way as the first (JavaScript in the View tab, rows checked by hash) to `eval/adaption/indian_web_a11y_barriers.jsonl`. Use it only if it adds barrier types the first lacks (icon-link, paste-blocked, short-timeout, video-no-captions); otherwise skip it.
5. **README, deck and video script:** README has the rules results and the new rules. Still to add: the "Check a web address" box, the new design (and its font credit), OxCode's part (Action, page fetch, address box). Deck: `.local/deck/build-deck.ps1` defaults now hold the rule numbers (33/34, 13/13, 47 kept, 2 new rules); slide 8's "Demo" line promises the Adaption sample, so drop it if step 2 doesn't ship. Team on slides 1 and 10: ThunderX, Ashish Bharti and Madhukar Verma. Emails only on the copy Ashish submits (build it with `-OutDir` outside `docs/`), never in the public repo.
6. After the merge, retake screenshots (`node scripts/serve.js`, then `node scripts/screenshots.js`) and rebuild the deck (`powershell -ExecutionPolicy Bypass -File .local\deck\build-deck.ps1`).
7. Test the live site on a phone-sized screen and a desktop.
8. Ashish records the video (`docs/demo-video-script.md`) and submits on Unstop himself. Don't submit anything.
9. No commits after Sun 13 Dec, 6 PM IST.

Each full run of `node scripts/eval-ai.js` uses about 1,300 of the 10,000 free Workers AI neurons a day (the count resets at 5:30 AM IST). Leave enough for judges and the demo. `node scripts/eval-rules.js` uses no AI.
