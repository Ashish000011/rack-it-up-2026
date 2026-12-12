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

jobs:
  pahunch:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: Ashish000011/rack-it-up-2026@main
        with:
          files: dist/*.html
          fail-on: serious
```

The job fails when Pahunch finds a blocker or an issue at `serious` level or worse. A glob such as `dist/*.html` is expanded for you; separate several files or URLs with spaces.

## Inputs

| Input | Required | Default | What it does |
|---|---|---|---|
| `files` | yes | | The HTML files, globs or URLs to check, separated by spaces. For example `dist/*.html` or `page.html https://example.com/kyc`. |
| `fail-on` | no | `serious` | The level at which the job fails: `critical`, `serious`, `moderate`, `minor` or `none`. A blocker always fails the job. |

## What you get

Pahunch prints a score out of 100, a grade, and every issue in plain language: who it stops, where it is, how to fix it, and the WCAG criterion and Supreme Court direction, SEBI or RBI circular or GIGW guideline behind it. Add `--json` to the command line if you want machine-readable output in a script of your own.

## Limits

- Pahunch is a first check, not a certified accessibility audit. Automated tools find many barriers but not all of them, so test with disabled users too, as the judgment requires.
- The colour-contrast and tap-target checks need a real browser, so they run on the [website](https://ashish000011.github.io/rack-it-up-2026/) but not in this action. Run the action on every change and the website check before a release.
- The action needs Node 24, which it sets up itself. It installs Pahunch's own dependencies in its own folder, so it does not touch your project's `node_modules` or `package-lock.json`.
