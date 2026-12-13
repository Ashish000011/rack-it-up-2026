# Pahunch demo video script

- **Length:** aim for about 2:52. The hard limit is 3:00.
- **Format:** a screen recording of the live site with your voice over it, starting with a 15 to 20 second intro.
- **Live link:** https://ashish000011.github.io/rack-it-up-2026/

## The recorded video

The finished video, with Ashish's voiceover: https://youtu.be/W2Ia9iPH248

`node scripts/record-demo.js` records this whole script on the live site in headless Chrome, at 1920 × 1080 with a visible pointer, timed to the parts below. Waits for the AI and for the real page are cut to about two seconds, and the "Edit text, blank" line is voiced with the Windows voice Chrome uses on our PC (an English voice says nothing for the untagged Hindi line, which is the point). The voiceover is recorded over it afterwards. The steps below are for recording by hand instead.

## Before you record

1. Use a laptop or desktop with Chrome or Edge, in a window about 1440 × 900 at 100% zoom. At that width the page preview sits beside the results.
2. Open the live link and reload it once.
3. Check that sound works: the Listen part plays a screen-reader voice. This PC has Hindi and Indian English voices, so record on it.
4. Record the browser window with both your microphone and the computer's sound, so judges hear the voice. OBS Studio works, or the Xbox Game Bar: press Win+G, turn on the microphone in the Capture panel, then press Win+Alt+R to start and stop.
5. Turn on Do not disturb so no notifications pop up.
6. Do one practice run against the clock.

## Script

About 400 words in 2:52, at an easy pace. Each part says what to show and what to say.

### 0:00–0:18 · Intro

**Show:** the top of the Pahunch home page.

**Say:** "Hi, I'm Ashish from team ThunderX, and this is Pahunch, Hindi for 'reach'. In 2025 India's Supreme Court ruled that digital access is part of the right to life, after acid-attack survivors and a blind petitioner couldn't complete online KYC. Pahunch finds those barriers, and fixes them."

### 0:18–0:38 · A KYC page, scored

**Show:** click **See a sample result**, or **Bank account opening (KYC)**, and wait for the score.

**Say:** "Here's the account-opening step of a fictional bank, built with barriers we see in real KYC journeys. Pahunch scores it zero: five barriers stop people completely. And it shows who gets stopped, from blind screen-reader users to anyone who can't blink on cue."

### 0:38–0:56 · One barrier, explained

**Show:** open the first issue, **Proving you are "live" needs a blink or a face movement**, and click **Show on page**. Scroll the card down to the fix and the law.

**Say:** "Each issue says why it matters, where it is and how to fix it. This selfie check only passes if you blink, which many acid-attack survivors can't, and here's the Supreme Court direction behind the fix. Pahunch adds seventeen India rules to axe-core's WCAG checks."

### 0:56–1:10 · What a screen-reader user hears

**Show:** open the **Listen** tab. Press ▶ on a field line, then on the Hindi line, and let it play.

**Say:** "This is what a screen-reader user hears. A field is just… [pause while it says 'Edit text, blank']. And this Hindi line goes to an English voice, which skips it: silence. The page never says it's Hindi."

### 1:10–1:38 · Fix it in one click, with AI

**Show:** go back to **Issues**. Point at the ticked box **Let AI name the 2 images and icons that auto-fix can only guess at**, then click **Fix automatically**. Point at the before and after scores and the line **Llama 4 Scout on Cloudflare Workers AI wrote 2 of 2 names**. Open **Buttons have no name** and point at the camera button's new name, **Take camera selfie**, marked **Named by AI: check it**.

**Say:** "One click fixes most of it: labels, alt text, the Hindi tag, an alternative to the blink test, an audio CAPTCHA and more time. For icons that rules can only guess at, AI looks at the picture and the text around it: this camera icon becomes 'Take camera selfie'. Pahunch's own rules check every name the AI writes. Then it checks the fixed page again: zero to ninety-six."

### 1:38–1:56 · AI reads Hindi inside an image

**Show:** open the **Hindi scholarship form** sample and click **Fix automatically**, or use the direct link ending `#sample=gov-scholarship+fix`. Open **Image buttons have no text alternative** and point at `alt="आवेदन जमा करें" lang="hi"`.

**Say:** "On this Hindi form, the submit button is a picture of words. The AI reads them, 'aavedan jama karein', and tags them as Hindi. On word images we made with Adaption's dataset tool, in eleven languages, it reads nine in ten exactly."

### 1:56–2:16 · A real page

**Show:** scroll up to **Check a page**. In **Check a web address**, type `scholarships.gov.in` and click **Check this address**. Wait for the score and scroll through the first issues.

**Say:** "It works on real pages too. Type any public address, here the National Scholarship Portal. Pahunch's own service fetches it, with guards so it can't reach private networks; OxCode, the coding agent, built this part. In seconds, it shows what stops people on a real government page."

### 2:16–2:38 · Pages invented by Adaption

**Show:** scroll up and click **A page invented by Adaption**. Point at the line under **Results**: which barrier Adaption planted, and whether Pahunch found it.

**Say:** "To test Pahunch on pages we didn't write, Adaption's AI invented two hundred Indian bank and government pages, each with one planted barrier. After checking every label by hand, Pahunch finds thirty-three of thirty-four, and sixty-seven of sixty-nine on a held-out set. Here Adaption planted a placeholder as the only label, and Pahunch found it."

### 2:38–2:52 · Close

**Show:** scroll to **For developers**, then back to the top, with the live link in the address bar.

**Say:** "Developers can run the same checks in CI, as a GitHub Action. It's free and live now. Every Indian should be able to open a bank account on their own. Thank you."

## If something goes wrong while recording

- **No voice plays:** skip the Listen part, or read two transcript lines aloud yourself; they're on screen.
- **A sample is slow to load:** use a direct link. Add `#sample=bank-kyc` to the live link to open the results, `#sample=bank-kyc+listen` to open the Listen tab, or `#sample=bank-kyc+fix` to open it already fixed.
- **AI naming says it wasn't available:** the AI service is out of its daily quota or slow. Pahunch still fixes the page with its own guesses; use the direct link `#sample=bank-kyc+fix` a minute later, or say the AI part over the README's results table.
- **The real page doesn't load:** government sites are sometimes slow or turn automated visitors away, and Pahunch then says so in one sentence. Try once more, or skip that part and say "it also checks any public address" over the box.
- **You want the same Adaption page every time:** add `#sample=adaption-17` to the live link. Row 17 is a broadband application where Adaption planted a placeholder used as the only label, and Pahunch finds it.
- **Over 3 minutes:** cut the Hindi image part first, then shorten the close.

## After recording

1. Trim the start and end, and check it's under 3:00.
2. Upload it to YouTube as **Unlisted**, or to Google Drive with "Anyone with the link can view".
3. Open the link in a private window to check it plays without signing in.
4. Add the link to slide 4 of the deck and to the Unstop form.
