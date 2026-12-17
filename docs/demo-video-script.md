# Pahunch demo video script

- **Length:** aim for about 2:56. The hard limit is 3:00.
- **Format:** a screen recording of the live site with your voice over it, starting with a 15 to 20 second intro.
- **Live link:** https://ashish000011.github.io/rack-it-up-2026/

## The recorded video

Round 1's video, with Ashish's voiceover: https://youtu.be/W2Ia9iPH248. The semi-final video follows the script below.

`node scripts/record-demo.js` records this whole script on the live site in headless Chrome, at 1920 × 1080 with a visible pointer, timed to the parts below. The wait for the AI is cut to about two seconds, and the "Edit text, blank" line is voiced with the Windows voice Chrome uses on our PC (an English voice says nothing for the untagged Hindi line, which is the point). The voiceover is recorded over it afterwards. The steps below are for recording by hand instead.

## Before you record

1. Use a laptop or desktop with Chrome or Edge, in a window about 1440 × 900 at 100% zoom. At that width the page preview sits beside the results.
2. Open the live link and reload it once.
3. Check that sound works: the Listen part plays a screen-reader voice. This PC has Hindi and Indian English voices, so record on it.
4. Record the browser window with both your microphone and the computer's sound, so judges hear the voice. OBS Studio works, or the Xbox Game Bar: press Win+G, turn on the microphone in the Capture panel, then press Win+Alt+R to start and stop.
5. Turn on Do not disturb so no notifications pop up.
6. Do one practice run against the clock.

## Script (semi-final, 17 Dec)

About 380 words in 2:56, at an easy pace. Each part says what to show and what to say. Parts marked **New** show what changed since the first round.

### 0:00–0:17 · Intro

**Show:** the top of the Pahunch home page.

**Say:** "Hi, I'm Ashish from team ThunderX. This is Pahunch, Hindi for 'reach'. In 2025 India's Supreme Court ruled that digital access is part of the right to life, after disabled people couldn't finish online KYC. Pahunch finds those barriers, and fixes them."

### 0:17–0:31 · New: on real pages

**Show:** scroll down to **On real pages** and hold on the four numbers and the table.

**Say:** "How common are they? We checked the front pages of forty-five Indian banks, payment services and government portals. Of the twenty-two we could check, fourteen stop a disabled person completely."

### 0:31–0:47 · A KYC page, scored

**Show:** scroll up and click **See a sample result**, and wait for the score. Open the first issue, **Proving you are "live" needs a blink or a face movement**, and scroll the card down to the fix and the law.

**Say:** "Here's a fictional bank's account-opening step. Seventeen India rules and axe-core's WCAG checks score it zero. Each issue says who it stops and how to fix it, with the Supreme Court direction behind the fix."

### 0:47–1:02 · New: get it fixed

**Show:** scroll up to **Blocked by this page? Write a complaint to get it fixed** and open it. Scroll through the letter, then choose **हिन्दी**.

**Say:** "New: someone this page stops can get it fixed. One click writes the complaint, in English or Hindi, with the barriers, who they stop, the Supreme Court judgment, and the RBI Ombudsman if nobody replies."

### 1:02–1:14 · What a screen-reader user hears

**Show:** open the **Listen** tab. Press ▶ on a field line, then on the Hindi line, and let it play.

**Say:** "This is what a screen-reader user hears. A field is just… [pause while it says 'Edit text, blank']. And a Hindi line goes to an English voice: silence."

### 1:14–1:22 · New: see it as

**Show:** above the page preview, set **See it as** to **Low vision (blurred)**, then to **Green-blind (deuteranopia)**, then back to **Normal vision**.

**Say:** "And this is the page as someone with low vision sees it, or someone who's colour-blind."

### 1:22–1:39 · Fix it in one click, with AI

**Show:** go back to **Issues**, point at the ticked AI box and click **Fix automatically**. Point at the before and after scores, then open **Buttons have no name** and point at the camera button's new name, **Take camera selfie**, marked **Named by AI: check it**.

**Say:** "One click fixes most of it. Where rules can only guess, AI writes the name: this camera icon becomes 'Take camera selfie'. Pahunch checks every name, then the fixed page again: zero to ninety-six."

### 1:39–1:55 · New: AI labels form fields

**Show:** open the **Hindi scholarship form** already fixed (the link ending `#sample=gov-scholarship+fix`). Open **Form fields have no label** and scroll to the date-of-birth day box: `aria-label="दिन" lang="hi"`, with the AI note under it.

**Say:** "New: AI labels form fields too. These date-of-birth boxes had no label; the AI wrote 'din', day, in Hindi. On eighty-four fields it hadn't seen, it got seventy-four right. Rules alone got twenty."

### 1:55–2:19 · New: the whole journey

**Show:** scroll up to **Check a page** and click **A whole account opening, 4 steps**. When the journey map appears, point at the red cells in steps 1, 2 and 3, then click **Fix the whole journey** and point at **After auto-fix: 6 of 6**.

**Say:** "New: a journey map, because one blocked step stops the whole journey. In this four-step account opening, the CAPTCHA stops three groups at step one, unlabelled fields stop keyboard users at step two, and the blink check stops more at step three. After auto-fix, all six groups finish."

### 2:19–2:37 · Five test sets invented by Adaption

**Show:** scroll up and click **A page invented by Adaption**. Point at the line under **Results**: which barrier Adaption planted, and whether Pahunch found it.

**Say:** "To test on data we didn't write, Adaption invented five test sets, from barrier pages to whole KYC journeys. On pages it had never seen, Pahunch found sixty-seven of sixty-nine barriers, and in Adaption's journeys, forty of forty-five at the right step."

### 2:37–2:56 · New: for developers, and close

**Show:** scroll to **For developers**: the command line, the GitHub Action and AI coding assistants. Then back to the top, with the live link in the address bar.

**Say:** "Developers get the same engine in CI: a GitHub Action, built with OxCode, that fills GitHub's Security tab, and an MCP server for AI coding assistants. Every Indian should be able to open a bank account on their own. Thank you."

## If something goes wrong while recording

- **No voice plays:** skip the Listen part, or read two transcript lines aloud yourself; they're on screen.
- **A sample is slow to load:** use a direct link. Add `#sample=bank-kyc` to the live link to open the results, `#sample=bank-kyc+listen` to open the Listen tab, or `#sample=bank-kyc+fix` to open it already fixed. `#journey=savings` opens the journey map, and `#journey=savings+fix` opens it already fixed.
- **AI naming says it wasn't available:** the AI service is out of its daily quota or slow. Pahunch still fixes the page with its own guesses; use the direct link `#sample=bank-kyc+fix` a minute later, or say the AI part over the README's results table.
- **The form-field part:** the link ending `#sample=gov-scholarship+fix` opens the Hindi form already fixed; the day box is the third place in **Form fields have no label**.
- **You want the same Adaption page every time:** add `#sample=adaption-17` to the live link. Row 17 is a broadband application where Adaption planted a placeholder used as the only label, and Pahunch finds it.
- **Over 3 minutes:** shorten the real-pages part first (the totals are on screen), then the close.

## After recording

1. Trim the start and end, and check it's under 3:00.
2. Upload it to YouTube as **Unlisted** or Public, or to Google Drive with "Anyone with the link can view".
3. Open the link in a private window to check it plays without signing in.
4. Add the link to slide 4 of the deck and to the Unstop form.
