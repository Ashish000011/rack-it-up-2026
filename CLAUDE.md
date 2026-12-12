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

## Status (12 Dec, 8 PM IST)

- The idea is final: **Pahunch**, accessibility checks for Indian KYC, payment and government pages, in the Developer Tools & Infra theme. See `README.md`.
- Hosting: GitHub Pages from this repo. `.github/workflows/pages.yml` runs the tests and deploys `web/` on every push to `main`. Live: https://ashish000011.github.io/rack-it-up-2026/
- AI naming: the Cloudflare Worker in `ai-worker/` (https://pahunch-ai.pahunch.workers.dev) asks Llama 4 Scout on Workers AI to name images and icons. The app checks every name and falls back to its own fixes when the AI is down. Deploy it with `npx wrangler deploy` in `ai-worker/` (needs a Cloudflare login). Gemma 4 on Adaption is built in but switched off, because Adaption's API turns away requests from Cloudflare Workers.
- Measure the AI with `node scripts/eval-ai.js`; results go to `eval/results.md`. The words-in-images test set was made with Adaption's Invent a dataset (`eval/adaption/`), which is how we use the Adaption partner tool.
- Run locally with `node scripts/serve.js`; test with `npm test`; retake screenshots with `node scripts/screenshots.js` while the server runs.
- Done: the deck on the official template (`docs/Pahunch-RackItUp2026.pptx` and `.pdf`, 9 slides, sponsor track Adaption) and the demo video script (`docs/demo-video-script.md`). The deck is built with PowerPoint by a script kept outside git in `.local/deck/`.
- Still to do: team name, members and contact email on slides 1 and 9; record the video and add its link to slide 4; a final phone test; and the Unstop submission (Ashish submits).
- The OxCode prize track is optional: for it, the code must be committed and pushed by the OxCode agent from Ashish's machine. Ashish is running OxCode on a second checkout to add a reusable GitHub Action.

## Next steps, in order (keep this list current)

If you're a new Claude Code session taking over: run `git pull`, `npm ci` and `npm test` first, then carry on from the top of this list. Ashish's Cloudflare (Wrangler) and GitHub (gh) logins, PowerPoint, and the deck script in `.local/deck/` are only on his PC.

1. Retake the screenshots: run `node scripts/serve.js`, then `node scripts/screenshots.js` in a second terminal. Check that `docs/screenshots/ai-names.png` shows an AI-written name ("Named by AI: check it"), then commit `docs/screenshots/`.
2. Rebuild the deck: `powershell -ExecutionPolicy Bypass -File .local\deck\build-deck.ps1` (needs PowerPoint). It reports text that overflows its box and exports every slide to `.local\deck\png\`: look at each one, then commit `docs/Pahunch-RackItUp2026.pptx` and `.pdf`. The AI numbers on the slides are parameters (`-AiHand`, `-AiWords`, `-AiIndic`, `-AiCer`, `-Tests`); keep them in step with `eval/results.md` and the README.
3. Test the live site on a phone-sized screen and on a desktop: the three samples, Fix automatically with AI naming, and Listen. `https://pahunch-ai.pahunch.workers.dev/` should answer `{"ok":true,...}`.
4. When OxCode pushes its GitHub Action (`action.yml`, `docs/github-action.md`): `git pull`, check that the Actions tab is green, and link `docs/github-action.md` from the README's "Command line and CI" section.
5. When Ashish sends the team name, members and contact email, rebuild the deck with `-TeamName`, `-Members` and `-Email`; when he sends the video link, with `-Video`.
6. Ashish records the video (`docs/demo-video-script.md`) and submits on Unstop himself. Don't submit anything.
7. No commits after Sun 13 Dec, 6 PM IST.

Each full run of `node scripts/eval-ai.js` uses about 1,300 of the 10,000 free Workers AI neurons a day (the count resets at 5:30 AM IST). Leave enough for judges and the demo.
