# Stage 3F fixes and release

The released PR head was `8532792da293e4d4dce2c0a8abfc703c2ba67a10`; [PR #30](https://github.com/Riteshk276/civic-complaint-router/pull/30) merged as `911ac10ef231e6772e418d2bb5240ba59d2c9b7d` at 02:10:21 IST on 27 December 2026. Cloudflare's main build for that merge succeeded. The first request record has one email address redacted to honor the instruction not to commit email addresses.

The three fixes prevent a rejected linked pair from returning, use the asset underneath a cover as a clue without losing separate problems, and remove the partial street-light and parking matches. Regression tests failed before the fixes. CI on the released head passed lint, typecheck, build, 484 unit tests, 39 Deno tests and 30 Playwright tests.

## Functions and interrupted attempt

The saved sources and settings in `/tmp/citysetu-release-20261227-0139` matched the live functions before both deployments. The deployed import trees were read back and matched the committed files and these entry wrappers, with JWT verification false and no import map:

- `supabase/functions/project-action/index.mjs`: `import './index.ts';`
- `supabase/functions/public-data/index.mjs`: `import './index.ts';`
- `index.mjs` for report-chat: `import './supabase/functions/report-chat/index.ts';`

Project-action and report-chat returned 401 without a token; an unknown public-data link returned 404. On the first attempt the script incorrectly waited for a project-action response after Confirm pin. **The script was wrong and the app was right:** Confirm pin changes the screen locally. The diagnostics were saved outside Git, the visit reset, and all three saved function files and settings restored and checked. Report-chat's bundle hash differed after restoration despite identical saved source. The local branch `stage-3f-release-attempt-record` preserves the stopped attempt and was not pushed or merged into PR #30.

## AI and walkthrough

The AI check scored 7/8: sewer, dirty tap water, road damage, street light, debris, garbage and cover were correct. Dirty tap water was correct on retry after an empty first response; logs showed Gemini 503. The silt sentence returned debris. Fifteen sorting calls were made across both attempts and the final live check, including the retry; no AI check was repeated on the continuation.

The resumed 360 px walkthrough used one new visit and passed:

1. A1: two-cover report named sewer and storm drain, saved and offered DJB.
2. A2: PWD J2 waited without Accept.
3. A3: DJB J1 accepted, started, and submitted checked photo proof with no road digging.
4. A4: Inspector passed J1 and PWD was offered storm drain cleaning.
5. A5: PWD saw the earlier DJB proof, completed J2 and submitted photo proof with no road digging.
6. A6: Inspector passed J2 after confirming the whole report was fixed.
7. A7: Citizen confirmed Fixed; public page showed no report words, proof notes, photos, staff names or full exact pin.
8. B: the missing cover question identified sewage and the saved report went to DJB without a road question.
9. C: the unresolved report required a photo and opened an Inspector site check.
10. C: Inspector recorded fictional silt, named DJB as cleaner, added photo proof and offered the job to DJB.
11. D: after rejecting pipe and road, household garbage produced a garbage summary without the rejected pair. It was not saved.

The local visit was reset. Project-action responses observed during the resumed walkthrough were 200; the public page returned 200. Individual action/view request ordering was not separately recorded. The public-page test first incorrectly flagged a rounded longitude on its own; checking the full coordinate pair found the exact pin absent. A response listener was initially attached only to the original tab, so the public page was reopened to check its 200 response. These were script issues, not app faults.

On the published site, the entry had Reset demo at the bottom and no Demo settings header, checkbox or manual type choice. My reports showed eight samples. The missing-cover sentence led to “What can you see under the cover?” without saving; the visit was reset. Reset anonymous visits may remain until the seven-day cleanup. No migration, setting change, real submission or sealed evaluation was performed.
