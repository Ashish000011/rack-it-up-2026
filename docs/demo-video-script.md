# Pahunch demo video script

- **Length:** aim for about 2:50. The hard limit is 3:00.
- **Format:** a screen recording of the live site with your voice over it, starting with a 15 to 20 second intro.
- **Live link:** https://ashish000011.github.io/rack-it-up-2026/

## Before you record

1. Use a laptop or desktop with Chrome or Edge, in a window about 1440 × 900 at 100% zoom. At that width the page preview sits beside the results.
2. Open the live link and reload it once.
3. Check that sound works: the Listen part plays a screen-reader voice. This PC has Hindi and Indian English voices, so record on it.
4. Record the browser window with both your microphone and the computer's sound, so judges hear the voice. OBS Studio works, or the Xbox Game Bar: press Win+G, turn on the microphone in the Capture panel, then press Win+Alt+R to start and stop.
5. Turn on Do not disturb so no notifications pop up.
6. Do one practice run against the clock.

## Script

### 0:00–0:20 · Intro

**Show:** the top of the Pahunch home page.

**Say:** "Hi, I'm Ashish, and this is Pahunch, Hindi for 'reach'. In 2025 India's Supreme Court ruled that digital access is part of the right to life, after acid-attack survivors and a blind petitioner couldn't complete online KYC. Pahunch finds those barriers on KYC and payment pages, and fixes them, with AI where rules can only guess."

### 0:20–0:45 · A KYC page, scored

**Show:** click **Bank account opening (KYC)** and wait for the score.

**Say:** "Here's the account-opening step of a fictional bank, built with barriers we see in real KYC journeys. Pahunch scores it zero: five barriers stop people completely. And it shows who gets stopped, from blind screen-reader users to anyone who can't blink on cue."

### 0:45–1:10 · One barrier, explained

**Show:** open the first issue, **Proving you are "live" needs a blink or a face movement**, and click **Show on page**. Scroll the card down to the fix and the law.

**Say:** "Each issue says why it matters and where it is. This selfie check only passes if you blink, which many acid-attack survivors can't do. The fix: offer video KYC or Aadhaar OTP, and here's the Supreme Court direction behind it. Generic checkers don't know these rules; Pahunch adds fifteen India-specific checks to axe-core's WCAG tests."

### 1:10–1:30 · What a screen-reader user hears

**Show:** open the **Listen** tab. Press ▶ on the logo line, then on the Hindi line, and let it play.

**Say:** "This is what a screen-reader user hears. The logo is just a file name, the fields are 'edit text, blank', and this Hindi instruction goes to an English voice, because the page never says it's Hindi."

### 1:30–2:05 · Fix it in one click, with AI

**Show:** go back to **Issues**. Point at the ticked box **Let AI name the 2 images and icons that auto-fix can only guess at**, then click **Fix automatically**. Point at the before and after scores and the line **Llama 4 Scout on Cloudflare Workers AI wrote 2 of 2 names**. Open **Buttons have no name** and point at the camera button's new name, **Take camera selfie**, marked **Named by AI: check it**.

**Say:** "One click fixes most of it: labels, alt text, the Hindi language tag, an alternative to the blink test, an audio CAPTCHA and more time. For icons that rules can only guess at, AI looks at the picture and the text around it: this camera icon becomes 'Take camera selfie'. Pahunch's own rules check every name the AI writes, and mark it for a person to confirm. Then it checks the fixed page again: zero to ninety-six."

### 2:05–2:30 · AI reads Hindi inside an image

**Show:** open the **Hindi scholarship form** sample and click **Fix automatically**, or use the direct link ending `#sample=gov-scholarship+fix`. Open **Image buttons have no text alternative** and point at `alt="आवेदन जमा करें" lang="hi"`.

**Say:** "On this Hindi form, the submit button is a picture of words. The AI reads them, 'aavedan jama karein', and Pahunch tags them as Hindi so the right voice reads them. We measured this on a test set we built with Adaption's dataset tool: images of words from Indian bank and government pages, in eleven languages. It reads nine in ten of them exactly."

### 2:30–2:42 · For developers

**Show:** scroll to **For developers**, with the command and the CI example.

**Say:** "Developers can run the same checks from the command line or in CI, so a build fails before a barrier reaches users."

### 2:42–2:55 · Close

**Show:** scroll back to the top, with the live link in the address bar.

**Say:** "The checks run in your browser, and only AI naming sends anything out. It's free and live now. Every Indian should be able to open a bank account on their own. Thank you."

## If something goes wrong while recording

- **No voice plays:** skip the Listen section, or read two transcript lines aloud yourself; they're on screen.
- **A sample is slow to load:** use a direct link. Add `#sample=bank-kyc` to the live link to open the results, `#sample=bank-kyc+listen` to open the Listen tab, or `#sample=bank-kyc+fix` to open it already fixed.
- **AI naming says it wasn't available:** the AI service is out of its daily quota or slow. Pahunch still fixes the page with its own guesses; use the direct link `#sample=bank-kyc+fix` a minute later, or say the AI part over the README's results table.
- **Over 3 minutes:** cut the "For developers" section first.

## After recording

1. Trim the start and end, and check it's under 3:00.
2. Upload it to YouTube as **Unlisted**, or to Google Drive with "Anyone with the link can view".
3. Open the link in a private window to check it plays without signing in.
4. Add the link to slide 4 of the deck and to the Unstop form.
