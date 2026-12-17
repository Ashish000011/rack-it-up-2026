# Pahunch as a GitHub Action

Run Pahunch on every push or pull request, so an accessibility regression fails the build instead of reaching a blind person trying to open a bank account.

## Copy this into your workflow

`.github/workflows/accessibility.yml`:

```yaml
name: Accessibility

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read
  security-events: write

jobs:
  pahunch:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: Ashish000011/rack-it-up-2026@main
        id: pahunch
        with:
          files: dist/*.html
          fail-on: serious

      # Put the issues in the Security tab and on the pull request itself.
      - uses: github/codeql-action/upload-sarif@v3
        if: always()
        with:
          sarif_file: ${{ steps.pahunch.outputs.sarif-file }}
```

The job fails when Pahunch finds a blocker or an issue at `serious` level or worse. A glob such as `dist/*.html` is expanded for you; separate several files or URLs with spaces.

## Job summary

After the check, the Action adds a short summary to the run's summary page. It is written even when the check fails, so you can see what went wrong:

| File | Score | Grade | Blockers | Issues |
|---|---|---|---|---|
| `dist/kyc.html` | 0/100 | Blocked | 5 | 17 |
| `dist/pay.html` | 93/100 | Good | 0 | 2 |

### Top issues

| Issue | Level | Places |
|---|---|---|
| Proving you are "live" needs a blink or a face movement | critical, blocker | 3 |
| Form fields have no label | critical, blocker | 2 |

The top issues are the ones that come up most often across all the files, with the number of places each one affects.

## Inputs

| Input | Required | Default | What it does |
|---|---|---|---|
| `files` | yes | | The HTML files, globs or URLs to check, separated by spaces. For example `dist/*.html` or `page.html https://example.com/kyc`. |
| `fail-on` | no | `serious` | The level at which the job fails: `critical`, `serious`, `moderate`, `minor` or `none`. A blocker always fails the job. |
| `sarif` | no | `pahunch.sarif` | Where to write a SARIF 2.1.0 log of the results, for GitHub code scanning. Set it to an empty string to skip the log. |

## Outputs

| Output | What it is |
|---|---|
| `sarif-file` | The SARIF file that was written, such as `pahunch.sarif`, ready for `github/codeql-action/upload-sarif`. Empty when `sarif` is empty. |

## Code scanning: the issues in the Security tab

The upload step in the workflow above sends the SARIF log to GitHub's code scanning. Every issue then appears in the repository's **Security** tab, and on a pull request as an annotation on the line of the element that causes it, so a reviewer reads "Buttons have no name" next to the button itself.

- `critical` and `serious` issues arrive as errors, `moderate` as warnings and `minor` as notes, and anything that blocks someone completely is an error whatever its level.
- Each rule carries the plain-language reason and fix, and a link to the WCAG "Understanding" page of the criterion it fails.
- **Code scanning is free for public repositories.**
- Only upload a log for pages you want alerts for. Pahunch's own samples keep their barriers on purpose, so this repository's workflow does not upload one.

If you set `sarif:` to an empty string, drop the upload step too.

## What you get

Pahunch prints a score out of 100, a grade, and every issue in plain language: who it stops, where it is, how to fix it, and the WCAG criterion and Supreme Court direction, SEBI or RBI circular or GIGW guideline behind it. On the command line, `--json` prints machine-readable output, `--sarif=FILE` writes the SARIF 2.1.0 log for GitHub code scanning, and `--summary=FILE` appends the Markdown summary above.

## Limits

- Pahunch is a first check, not a certified accessibility audit. Automated tools find many barriers but not all of them, so test with disabled users too, as the judgment requires.
- The colour-contrast and tap-target checks need a real browser, so they run on the [website](https://ashish000011.github.io/rack-it-up-2026/) but not in this action. Run the action on every change and the website check before a release.
- The action needs Node 24, which it sets up itself. It installs Pahunch's own dependencies in its own folder, so it does not touch your project's `node_modules` or `package-lock.json`.
