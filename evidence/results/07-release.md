# Stage 8 release and live checks

PR #39 merged as `422e227521e8ad0aa5e21952a5a0d1bf3b5cabe2` from head `7f6a6162672e4d66bfebb011f365a683938f1729`. Cloudflare reported the production build successful. The prior live `project-action` files and settings were saved outside Git, then confirmed unchanged before deployment. Compared with the head, only `src/report-intake.ts` differed; the live-only one-line wrapper was retained. All 21 deployed files, the entry point and `verify_jwt: false` matched on readback; an unauthenticated request returned 401. No migration or other function was deployed.

The expired-visit regression failed before its fix and passed afterwards. Lint, typecheck, 637 unit tests, build and seven selected browser tests passed locally. Both GitHub verification runs and the Workers preview passed. The prior GitHub browser failure was a stale assertion for the old saved-pin wording; it was updated and the affected tests passed. The review found the expired-visit draft issue and a separate-location linked-pair limit; the first was fixed and the second recorded at Ritesh's direction.

| Check | Result | Observation |
| --- | --- | --- |
| Pipe under street | Passed | One DJB pipe job; no road job or two-parts wording. |
| Kitchen sink and road | Passed | Asked which to report first. |
| Two outlets | Passed | Both led to DJB sewer then waiting MCD drain work. |
| Linked handover and citizen confirmation | Passed | DJB photo proof with road dug up, Inspector send-back and resubmission, MCD handover with earlier proof and photo, MCD road rebuilding, Not fixed, Inspector site check, further DJB pipe repair, and Fixed ended at Confirmed fixed / Finished. |
| Stray dog | Passed | Unsupported reason before and after saving; Not assigned. |
| No pin | Passed | Pre-save warning and saved no-pin reason appeared; Not assigned; timeline showed the saved reason. |
| Map | Not checked | Default fictional pin and reachable Confirm pin were used; tap, drag, zoom, arrows, edited coordinates and outside-Delhi pin were not checked. |
| Private shared view | Passed | Rounded location and progress appeared; no tested report words, notes, named staff, proof images or exact coordinate pair appeared. One rounded coordinate happened to equal the corresponding input coordinate. |
| Draft through navigation and reset | Passed | Draft remained after My reports and return; it was empty after reset. |
| DEMO01–08 and desk groups | Passed | All eight samples opened; every displayed group count matched its expanded cards on DJB, MCD, PWD and Inspector at desktop size. |
| DEMO07 and double Accept | Passed | Inspector's photo-backed broken-pipe finding offered the job to DJB. A double press produced one acceptance in history and survived reload. |
| Reset and stale share | Passed | Both visits were reset; eight samples returned in the Playwright visit and its old share page reported no project. |
| Signed-out README | Not checked | The signed-out browser did not render the README within the wait; pictures and links were not verified. |

Chrome accepted the first file selection but remained at “Preparing photo”; this was attempted once and was not classified as an app fault. The repository's Playwright Chromium fallback prepared and saved the fictional sample image successfully. Six app sorting calls were made across two visits; four reports were saved in the Playwright visit. No real service or map submission was made. No additional live fault was confirmed. No screenshots were captured. Issue 15 remains open because checks remain incomplete.
