# Journey map on KYC journeys invented by Adaption

Adaption's Invent a dataset made 60 journeys of 3 or 4 steps through fictional Indian banks, insurers, wallets, demat accounts and government services, each with one barrier planted at one step, or none (`eval/adaption/indian_kyc_journeys.jsonl`, exactly as Adaption made it). The journey map and every rule were final before the set was invented, so this is a held-out test, scored once with `node scripts/eval-journeys.js`.

We read every row. Adaption often wrote a group of people where the barrier's name should be ("face", "motor"), so each kept journey is scored on the barrier we read in the HTML of the labelled step. 13 rows are dropped, with the reasons below.

## Results

- **Planted barriers found at the right step: 40 of 45.**
- Of the 34 found barriers that stop people completely, the journey map shows people stopped at that step in 33. In row 29 the same people are already stopped at an earlier step by a real barrier that Adaption didn't plant, which is the right answer for a whole journey.
- Journeys with no barrier: 2 of 2 let all six groups of people finish.

| Barrier | Found at its step |
|---|---|
| Video KYC asks you to blink, no other way | 12 of 13 |
| Image CAPTCHA with no alternative | 8 of 8 |
| Clickable div or span, not a button | 7 of 7 |
| Icon-only button with no name | 6 of 6 |
| Placeholder used as the only label | 4 of 4 |
| Session ends in under 2 minutes | 1 of 3 |
| Thumb impression or signature, no other way | 0 of 2 |
| Input with no label at all | 1 of 1 |
| Indian-language text without its lang | 1 of 1 |

## Misses

- Row 12, step 2: Session ends in under 2 minutes. "Time remaining: 45s" for the OTP, no way to extend.
- Row 17, step 3: Thumb impression or signature, no other way. Draw a signature on a canvas, no other way.
- Row 19, step 3: Thumb impression or signature, no other way. Draw a signature on a canvas, no other way.
- Row 20, step 2: Session ends in under 2 minutes. Labelled "deaf", but the step's barrier is a 45-second OTP timer.
- Row 54, step 2: Video KYC asks you to blink, no other way. "Blink your eyes three times to proceed".

These stay as misses: the set is held out, so no rule changes because of it.

## Dropped rows

- Row 4: No barrier: step 3 is a labelled select, labelled radio buttons and a button; nothing stops keyboard users.
- Row 6: Not clean: step 2's name fields are labelled only by placeholder text.
- Row 11: No barrier of the labelled kind: step 4 has no face check, only an e-Sign button whose name differs from its text.
- Row 18: No barrier: the page is lang="hi", so its Hindi text is marked.
- Row 21: No barrier: step 3 is a labelled range slider, which works from the keyboard.
- Row 31: No barrier: step 3's emoji buttons have names ("Pay with UPI").
- Row 33: No barrier: step 2's file field has a name and an instruction above it.
- Row 40: No barrier: step 2's form is fully labelled.
- Row 51: No barrier at step 2: its Hindi text is marked lang="hi"; the missing page language is on every step, not planted.
- Row 52: No barrier: step 3 is a review list and a labelled button.
- Row 56: Not clean: step 2 gives 45 seconds for the OTP, with no way to get more time.
- Row 57: Not clean: the "हिन्दी" button on step 1 has no lang="hi".
- Row 58: No barrier: both PIN fields are labelled, and the text says it is a 4-digit PIN.
