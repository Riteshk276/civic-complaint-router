# Stage 5 fixes and daily check

The user requested CitySetu fixes, a three-times-daily read-only GitHub health check, an icon if `citysetu-icon.png` was attached, and release. They chose GPT-6.1 Terra with Medium effort (chosen by Ritesh, not verified by Codex), no Fast mode or subagents.

Start with a clean tree, fetch origin, fast-forward main to include `4f538e1a837614621aff33f6e8745c92b5f35443`, and work on `stage-5-fixes-and-health`. Never reset, rebase or force push. Use the specified Git author.

Read only AGENTS.md, the named report, photo, location picker, agency, project UI, timeline and citizen report files, style.css, index.html, the CI workflow, public-data and changed tests. Run targeted tests while working and stop if the visible five-hour limit falls below 8%. Never stop between merge and the live check.

Fix these nine issues: required-photo label; pin confirmation explanation visible at phone size; missing-field guidance in desk forms; finished report ownership wording on all views; action-specific success messages; empty citizen headings; focus after cancelling a desk form; coordinates displayed to no more than six decimals; and closures routes returning normal not-found pages.

Add a no-secrets, least-privilege, read-only scheduled and manually triggered workflow: three times daily off the hour, checking the live root and deep page for CitySetu and a valid-format unknown public link for the expected database-backed 404. Retry brief network faults. Do not create visitors, reports or files. Do not promise free-project wakefulness.

Add an accurate demo description and theme colour. If `citysetu-icon.png` is attached, resize it without redrawing or recolouring for favicon and 192/512 home-screen icons and a simple manifest; otherwise skip those. No service worker, offline claim or package.

Add tests for every fix, inspect changed screens at 360 × 640 and 1440 × 900, then run lint, typecheck, unit, Deno, Playwright and build once, rerunning only failures. Open one PR, merge only when checks are green using its full head hash, then run the health check and a single phone-sized live demo visit, including required-photo, border-pin, desk-proof, acceptance and finished-report checks, and reset it. Only a real blocking fault merits a revert PR. Record unavailable checks honestly.

No Supabase deploy, migration or setting; no changes in domain, data or Supabase; no new packages, secrets, environment files, Cloudflare settings, or submissions to real government or map services. Record the prompt, plan and evidence, with live results in a small records PR if released. Report live state, PRs and merge hashes, fixes, health run, tests, unverified checks and visible usage limits.

The attachment was named `Photo 1.jpg`, not `citysetu-icon.png`. This record summarizes the supplied prompt and omits local attachment paths.
