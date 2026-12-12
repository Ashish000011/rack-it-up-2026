# Pahunch demo video script

- **Length:** aim for about 2:45. The hard limit is 3:00.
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

**Say:** "Hi, I'm Ashish, and this is Pahunch, Hindi for 'reach'. In 2025 India's Supreme Court ruled that digital access is part of the right to life, after acid-attack survivors and a blind petitioner couldn't complete online KYC. Pahunch finds those barriers on KYC and payment pages, and fixes them."

### 0:20–0:50 · A KYC page, scored

**Show:** click **Bank account opening (KYC)** and wait for the score.

**Say:** "Here's the account-opening step of a fictional bank, built with barriers we see in real KYC journeys. Pahunch scores it zero. Five barriers stop people completely, and it shows who gets stopped: blind people using screen readers, keyboard and switch users, people with low vision, many older people, and anyone who can't blink on cue."

### 0:50–1:20 · One barrier, explained

**Show:** open the first issue, **Proving you are "live" needs a blink or a face movement**, and click **Show on page**. Scroll the card down to the fix and the law.

**Say:** "Each issue says why it matters and where it is. This selfie check only passes if you blink, which many acid-attack survivors can't do. The fix: offer video KYC or Aadhaar OTP on the same screen, and here's the Supreme Court direction behind it. Generic checkers don't know these rules. Pahunch adds fifteen India-specific checks to axe-core's WCAG tests."

### 1:20–1:45 · What a screen-reader user hears

**Show:** open the **Listen** tab. Press ▶ on the logo line, then on the Hindi line, and let it play.

**Say:** "This is what a screen-reader user hears. The logo is just a file name. The form fields are 'edit text, blank'. And this Hindi instruction goes to an English voice, which can't read it, because the page never says it's Hindi."

### 1:45–2:20 · Fix it in one click

**Show:** click **Fix automatically**. Point at the before and after scores. In the page preview, switch between **Original** and **After auto-fix**.

**Say:** "One click fixes most of it: labels, alt text, the Hindi language tag, a real button, an alternative to the blink test, an audio CAPTCHA and more time. Then Pahunch checks the fixed page again: zero to ninety-six, no blockers left. Anything only you can finish, like your real helpline number, is marked, and you can download the fixed page and a report."

### 2:20–2:35 · For developers

**Show:** scroll to **For developers**, with the command and the CI example.

**Say:** "Developers can run the same checks from the command line or in CI, so a build fails before a barrier reaches users."

### 2:35–2:50 · Close

**Show:** scroll back to the top, with the live link in the address bar.

**Say:** "Pahunch runs in your browser, so the pages you check never leave your device. It's free and live now. Every Indian should be able to open a bank account on their own. Thank you."

## If something goes wrong while recording

- **No voice plays:** skip the Listen section, or read two transcript lines aloud yourself; they're on screen.
- **A sample is slow to load:** use a direct link. Add `#sample=bank-kyc` to the live link to open the results, `#sample=bank-kyc+listen` to open the Listen tab, or `#sample=bank-kyc+fix` to open it already fixed.
- **Over 3 minutes:** cut the "For developers" section first.

## After recording

1. Trim the start and end, and check it's under 3:00.
2. Upload it to YouTube as **Unlisted**, or to Google Drive with "Anyone with the link can view".
3. Open the link in a private window to check it plays without signing in.
4. Add the link to slide 4 of the deck and to the Unstop form.
