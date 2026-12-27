# Stage 6 road work release results

27 December 2026, IST. [PR #36](https://github.com/Riteshk276/civic-complaint-router/pull/36) merged as `86142b58e6a0f170d5550f7c17d40623b1256362` from head `00d47ad50ff874df7fb40c8e7a5fded352b6fd67`. Cloudflare reported a successful production build for that merge.

The shared public projection hides closures only for confirmed fixed and closed-unconfirmed projects. The history stays unchanged. An awaiting-citizen project retains its closure; regression coverage checks that and both finished states. Lint, typecheck, build, 513 unit, 41 Deno and 43 Playwright tests passed locally. Both GitHub verify runs and the Cloudflare preview passed on the new head.

The two live functions were saved outside Git before deployment. All pre-deployment differences fell within the approved list. Deployed project-action then public-data; all 21 and 18 files respectively matched the head and saved one-line wrappers on readback, including the new road-status file. Both retained their entrypoints and `verify_jwt: false`. The unauthenticated project-action reply was 401; a made-up shared link returned 404 with the expected message. No migration or report-chat deployment was made.

The local production build used the live project in one 360 × 640 visit. One app AI sorting call returned the tap-water suggestion. Map tiles were blocked. The screen showed:

1. The report saved to DJB, named the Junior Engineer for water and initially had no Road value. The share link was created.
2. DJB accepted the matching job; Open was selected. Closed revealed the Delhi end-time field and disabled confirmation until a time was entered. Work started for 28 Dec at 6 PM.
3. The citizen and shared pages showed Closed until 28 Dec, 6 PM. The shared page showed rounded location and no report words, notes, photos, staff names or exact pin.
4. Proof with a fictional note, sample photo and checked-work tick saved without the road-reopened tick; the citizen page retained the closure. The form did not present a road-dug-up question for this tap-water job, so No could not be selected.
5. The Inspector sent it back; DJB restarted with Partly closed until 28 Dec, 7:30 PM. The citizen page showed the updated value.
6. The second proof included the road-reopened tick. The Road value disappeared from both citizen and shared pages.
7. The Inspector passed the whole-report check; the citizen selected Fixed. The report showed Confirmed fixed and Finished, with no Road value. The visit was reset.

[Phone crew question](screenshots/05-3-crew-road-question.png) and [citizen Road value](screenshots/05-3-citizen-road-value.png) show the local production walkthrough. The crew screenshot is from the second start, with Partly closed selected.

On the live site the XML returned two DEMO incidents; the manifest and four PNGs returned their respective content types and PNG signatures. At 1440 × 900, a fresh DJB visit accepted DEMO01 and showed the road question with Open selected. Start was cancelled and the visit reset. The favicon link and PNG were verified; the actual browser-tab image could not be visually checked in the browser session. No test visit was intentionally left active; reset anonymous accounts may remain until scheduled cleanup.

The manually started [Live health check](https://github.com/Riteshk276/civic-complaint-router/actions/runs/52096509852) passed: home and deep page 200, public missing-link check 404. The corrected user agent needed no further change. No production sorting calls beyond the one in the walkthrough were made.
