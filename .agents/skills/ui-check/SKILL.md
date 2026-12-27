---
name: ui-check
description: Review CitySetu screens against docs/design.md. Capture phone and desktop screenshots and report layout, labels, legibility, target size and contrast.
disable-model-invocation: true
---

# CitySetu UI check

1. Read `docs/design.md`. From the repo root run `node .agents/skills/ui-check/check.mjs <output-directory>` to open every HTML mockup with the installed Playwright Chromium at 360 × 640 and 1440 × 900. This saves viewport screenshots and prints findings. Use an output directory outside the repo unless screenshots are requested as evidence.
2. For app screens, use the existing Playwright config and `tests/fake-backend.ts`. Capture entry, description, questions and confirmation, pin, My reports, citizen timeline, My desk, opened job and Closures at the same sizes. Keep requests local or intercepted. Never use the live site.
3. Inspect screenshots and use keyboard navigation. Check for sideways scrolling, primary actions below the first view, awkward wraps, and more than 160 px of default phone scroll on lists and jobs or any scroll on entry/intake. Verify job title, Agency, Who has it now and Status, side-by-side populated groups, three recent events with “Show all” for older ones, demo wording, 14 px minimum text, 44 × 44 px controls and 4.5:1 text contrast. Check browser focus and labels for any controls the script cannot assess.
4. Report the screen, viewport, observed issue and suggested fix. Distinguish automated results from visual checks. This skill is read-only with respect to app and mockup source.

For the real app, run `UI_CHECK_OUTPUT=/tmp/citysetu-ui npx playwright test -c .agents/skills/ui-check/playwright.config.ts` from the repo root. The check starts the same Vite test server and intercepts the existing fake backend. It prints findings, takes viewport screenshots and exercises keyboard history and pin controls.
