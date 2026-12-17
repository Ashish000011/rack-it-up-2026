# Pahunch on real public pages

Checked on 17 Dec 2026, 12:40 pm IST with `node scripts/real-pages.js`. Each page's HTML was fetched the way the app's "Check a web address" box fetches it, through Pahunch's AI service, without running the page's own scripts, then checked with the same India rules, axe-core checks and auto-fix as the app.

Only totals are published here, never one site's score: an automated check finds some barriers, not all, and a page can change any day. The list of pages is in the script.

## Totals

| | Pages |
|---|---|
| Tried | 45 |
| Fetched | 26 |
| Built by JavaScript, so nothing to check in their HTML | 4 |
| **Checked** | **22** |
| With at least one blocker (something that stops a disabled person) | **14 of 22 (64%)** |
| With at least one issue only Pahunch's India rules find | 17 of 22 |

Median score: **40** out of 100 before auto-fix, **93** after. Auto-fix cleared every blocker on 12 of the 14 pages that had one (18 blockers before, 2 after; a blocker that stays needs a developer, such as a CAPTCHA with no other way through).

Not fetched: 19 (upstream_403, upstream_520, upstream_522, upstream_530). Some sites turn away requests from cloud servers.

| Kind of site | Checked | With a blocker | Median score |
|---|---|---|---|
| Government services | 10 | 7 | 49 |
| Banks | 8 | 6 | 27 |
| Payments | 2 | 0 | 88 |
| KYC agencies, depositories and insurance | 2 | 1 | 70 |

## Most common issues

| Issue | Pages | Elements | Found by |
|---|---|---|---|
| Links have no name | 11 | 123 | axe-core |
| Images have no text alternative | 10 | 116 | axe-core |
| Buttons have no name (blocker) | 10 | 74 | axe-core |
| Indian-language text is read with the wrong voice | 8 | 846 | Pahunch India rule |
| Lists are built incorrectly | 8 | 67 | axe-core |
| The KYC form can't record accessibility needs | 6 | 6 | Pahunch India rule |
| A button's hidden name doesn't match the words on it | 5 | 13 | Pahunch India rule |
| Form fields have no label (blocker) | 4 | 29 | axe-core |
| Fields are labelled only by placeholder text | 4 | 11 | Pahunch India rule |
| A list, menu or table is missing the parts it needs | 4 | 8 | axe-core |
| ARIA attributes are used where they aren't allowed | 3 | 42 | axe-core |
| A label is set where screen readers ignore it | 3 | 10 | axe-core |

## What would go to the AI

Auto-fix could only guess a name for 49 images, 74 icon buttons, 123 icon links and 26 form fields across the 22 pages. With "Let AI name…" on, the app sends those to the AI service, checks each answer and keeps the guess when an answer fails.

