# Rack It Up hackathon briefing: summary

Briefing on Google Meet, Thu 10 Dec 2026, about 7:00 to 8:02 PM IST. All times below are IST.

Organizers: Rack It Up by Karma Enterprises (Bengaluru), run on Unstop. People: Swarna J (host), Venugopal Rao and Abhishek (organizers, answered chat). The software partner is OxCode: Barath Kanna (founder) and Himanshu Soni (demo).

My notes start at 7:16 PM. The first ~15 minutes are covered only by the chat, which included the pinned timeline. Live captions are Google auto-captions, so spoken wording is approximate. Everything in "Rules" and "Submission" below was written by the organizers in chat or shown on slides, so it is reliable.

---

## 1. Key dates

| When | What |
|---|---|
| **Fri 11 Dec, 6 PM** | Hack starts |
| **Sun 13 Dec, 6 PM** | Submission deadline on Unstop. Late submissions are not scored. Don't leave deploying to the last 5 minutes; test that all links work. |
| 14 to 16 Dec | Panel reviews projects. **Freeze your repo and keep the live link working.** No commits until results; commits after the deadline can count against you. |
| **Wed 16 Dec, 10 AM** | Top 10 teams per theme announced; they go to the semi-finals |
| 16 to 17 Dec | Semi-finals, fully online. Refine the **same** project; commits are allowed again. Resubmit on Unstop by **Thu 17 Dec, 10 PM**. |
| Fri 18 Dec, 8 PM | Top 5 per theme announced |
| Sun 20 Dec | Demo Day: 25 finalists present live; winners announced by 9 PM |

## 2. Themes

There are 5 themes, listed on rackitup.karmaenterprises.tech and Unstop. There are **no fixed problem statements**: pick a theme and solve a real problem within it.

1. AI for Everyday India
2. Student Life & Learning
3. Local Business & Commerce
4. Developer Tools & Infra
5. Open Innovation

## 3. Rules

- **Solo participation is allowed.** An organizer confirmed it in chat.
- Build the project **during the hack window**, from Fri 11 Dec, 6 PM.
- Boilerplates, starter templates, frameworks and open-source libraries are fine.
- Your own project code must be written in the window, and **your repo commits should show that**. Don't bring a pre-built project.
- You can use any AI tools.
- After Sun 6 PM, "freezing" just means pushing no new commits. Leave the repo and live link exactly as they are. If you reach the semi-finals, you simply start pushing again.

## 4. What to submit (on Unstop, by Sun 13 Dec, 6 PM)

You submit four things. This was on a slide and repeated in chat.

1. **Live link**: deployed and working, on any hosting. The panel opens it and tries it, so make sure it works.
2. **Public repo** on GitHub, with commits from inside the hack window. The panel checks it.
3. **Demo video**, up to 3 minutes:
   - Show the product working and talk over it.
   - Walk through the main flow like a user would, and briefly explain each step and anything interesting behind it.
   - Keep the intro to 15 to 20 seconds on the problem and idea.
   - Skip any long code walkthrough.
4. **PPT/PDF on the official Rack It Up template**: download it from rackitup.karmaenterprises.tech. The PPT is where you explain the problem, solution and tech stack in detail.

### Judging criteria

| Criterion | Weight |
|---|---|
| Working, deployed demo | 30% |
| Impact | 25% |
| Technical depth | 25% |
| Presentation | 20% |

## 5. The OxCode prize track ("Best Build with OxCode")

- The OxCode team picks this winner.
- **To qualify, your code must be committed and pushed by the OxCode agent.** Connect GitHub to your IDE and tell OxCode to push the code. OxCode maps it with its own GitHub agent, so no session logs are needed.
- You may use other AI tools alongside it. The more you actually build with OxCode, the better your chances.
- The prize amount was not stated in the part I captured.

## 6. The software: OxCode

**What it is:** an "AI software engineer" that plans, writes, tests, reviews and debugs code. Its flow is Task, then Plan (explore, reproduce, plan), then Edit, then Test. You describe what you want in plain English, with no technical prompt needed.

They claim 82% on SWE-bench Verified, a Terminal-Bench 2.1 result and about 12k Marketplace downloads, and that it's made in India and priced for Indian developers.

**Where it runs:**
- VS Code extension "OxCode: AI Software Engineer"
- Cursor, Antigravity and other popular IDEs
- A terminal CLI

**Setup:**
1. Sign up at **https://www.oxcode.ai** (the demo used Google sign-in).
2. Install it one of two ways:
   - **IDE:** install the "OxCode: AI Software Engineer" extension from the Marketplace, then open the OxCode sidebar and use "Describe a task".
   - **CLI:** install Node.js 18 or newer, then run `npm install -g oxcode-ai`. I read this command off the shared screen, so double-check it in their docs. Then open the CLI inside any repository and work from the terminal.
3. Connect GitHub in your IDE so OxCode can push commits. You need this for the OxCode track.

**Credits:**
- It's free for hackathon participants, with **10 free runs per day**. The website shows a "runs left" counter.
- For more, sign up and **email hello@oxcode.ai** with your requirement. They grant extended or unlimited access for the build, but each request is approved by hand, so ask early.
- You can't bring your own API key yet; it's planned.
- An **OxCode MCP server is "coming soon"**, so you'll be able to use it from Claude and other MCP tools.

**Usage tips from the demo:**
- **Planning mode:** give it a simple idea and it returns an end-to-end workflow plus suggestions to improve the project.
- **Deep thinking / deep mode:**
  - It explores more and runs end-to-end tests on each task.
  - It's slower: a simple site took about 9 minutes without images.
  - It's good at finding security holes and improving code quality.
- **Image generation is slow.** The first demo build dragged because it generated many photos. Turn it off when you don't need it.
- **Approvals:**
  - If you set it to ask before every action, it waits for you each time, which is slow.
  - Giving it full access lets it work at its own pace.
  - In an untrusted folder it can read but asks before running anything; `/trust` changes that.
- **Slash commands:** for example, `/compact` compacts a session when context is running low. Typing `/` shows the commands.
- **Built-in skills:** code review, UI review, triage, audit and debug. It also has ML modes such as data cleaning. Plugins and a marketplace are coming.
- **Project memory:** it writes `.oxcode-memory/memories/<project>.md` with what it built and your preferences (for example "always talk to me in Hindi"), so it doesn't repeat itself. They said this memory is personal and is not pushed to GitHub.
- **Modes:** only Dev Mode is live today. Vibe Mode, Teach Mode, voice input and native-language coding are "coming soon".
- **More detail in one prompt gives better results:** the more context it collects up front, the better the first output.
- **Demo results:**
  - A Hindi-flavoured mithai shop website with AI-generated photos.
  - A simpler "Handmade sweets" site in about 9 minutes, without images.
  - Their example site: https://walkinthewoods.vercel.app

## 7. Our questions and the answers

1. **Is OxCode mandatory? Can we use other AI tools? How is usage checked?** It's only needed for the OxCode prize, and other agents are fine alongside it. Have OxCode push the code; their GitHub agent maps it.
2. **What goes in the submission, and how is it judged?** The 4 items and the 30/25/25/20 criteria in section 4 above.
3. **Can we start from existing code?** Boilerplates, templates, frameworks and open-source libraries are fine. Your own code must be written from Fri 6 PM onward, with commits showing it. No pre-built projects.
4. **Where are the themes?** They're already out on the site and Unstop (section 2). There are no fixed problem statements.
5. **What's the OxCode prize, and is a commit enough?** A push from OxCode is enough. The "Best Build with OxCode" winner is picked by the OxCode team; the prize itself wasn't stated.
6. **What happens after the deadline?** Freeze the repo and live link from Sun 6 PM until results on Wed 16 Dec, 10 AM. Semi-finals are online, with a resubmission on Unstop by Thu 17 Dec, 10 PM, and commits are allowed again then.

## 8. Links

- Hackathon site, themes and PPT template: https://rackitup.karmaenterprises.tech
- Submissions: Unstop (the Rack It Up event page)
- OxCode: https://www.oxcode.ai (Docs, Pricing, Resources, Blog). Email for extended access: hello@oxcode.ai
- OxCode vs Antigravity comparison post: https://www.linkedin.com/posts/oxcode_oxcode-aicoding-softwareengineering-activity-7519971038856667136-ij40
- Example OxCode build: https://walkinthewoods.vercel.app
- Updates: join the Rack It Up community and follow @karmaenterprises.in on Instagram.

## 9. To do before Friday 6 PM

1. Sign up at oxcode.ai, then install the VS Code extension or the CLI (Node 18+). Try a small task to learn the flow.
2. Email hello@oxcode.ai early to ask for extended access, since 10 runs a day is tight for a 48-hour build.
3. Download the Rack It Up PPT template from the site.
4. Join the Rack It Up community for updates.
5. Pick a theme and an idea. Decide on hosting (Vercel, Render or similar) so deploying is easy.
6. Connect GitHub in the IDE. During the hack, commit often and let OxCode push, so the OxCode track counts.
7. Set a reminder to submit well before Sun 6 PM, then freeze the repo and live link until Wed 16 Dec, 10 AM.

---

Files in this folder:
- `captions_raw.txt`: full live-caption transcript
- `chat_log.txt`: every chat message
- `screen_notes.txt`: what was on screen, including slides
