# Build plan

The Stage 2 estimates are focused hours for one human developer, excluding account setup and review. Codex wall-clock times are recorded separately below. Deliver the deterministic flow first. AI sorting, automatic routing, proof and citizen confirmation are required.

| # | Feature | Time | Status | Done when |
| --- | --- | --- | --- | --- |
| 1 | Project skeleton and CI | 1 h | done | Static placeholder builds and lint, typecheck, test and build pass in CI. |
| 2 | Catalog and deterministic report chat | 2 h | core complete | Ten bilingual types, picture choices, Something else and rule-driven questions work without AI. |
| 3 | Private reports, location and photo | 3 h | core complete | Anonymous owner can confirm a pin, resize a safe photo and save private report details with RLS. |
| 4 | Fixed ownership and staff rules | 3 h | rules implemented | Rule confidence, follow-up, Inspector site check, outside coverage and deterministic staff assignment pass cases. |
| 5 | Event history and transitions | 4 h | domain implemented | Idempotent server actions enforce role, proof, checks, automatic correction, Inspector site checks and immutable history. |
| 6 | Timeline, agency desk and citizen confirmation | 3 h | core complete | Public projection, lateness/escalation, acceptance, checks, reopening and seven-day timeout work. |
| 7 | Seed projects and role switch | 2 h | core complete | Each anonymous visitor receives eight private fictional projects, a demo date and reset. |
| 8 | AI sorting | 3 h | live | Server-limited live structured type suggestions, confirmation and automatic fallback work in Hindi and English. |
| 9 | PWA and accessibility | 2 h | partial | Manifest, icons, keyboard map and a session-only text draft exist. Offline shell, install guidance, update prompt and phone screen-reader check are not built or not checked. |
| 10 | Road work data | 1.5 h | live | Crew closures appear on reports and shared links. A static CIFS sample contains only fictional road work. |
| 11 | Repeat report matching | 2 h | not built | Nearby same-type reports offer linking and allow separate reports. |
| 12 | Closures map | 1.5 h | not built | There is no closures page, closures map or GeoJSON export. |
| 13 | Dig warning | 1.5 h | not built | A same-road scheduled underground job holds rebuilding and explains why. |
| 14 | AI follow-up questions and notes | 2 h | not built | Bounded history-grounded drafts and questions fall back to templates. |
| 15 | Full validation and review | 3 h | planned | Non-holdout checks, eight holdouts, privacy, accessibility and public feed pass and failures are recorded. |

Historical Stage 2 cut order: issues #11–14 were deferred. These features are not built. Fixed questions and templates remain. AI sorting, automatic routing, proof and citizen confirmation remain core.

| Due (IST) | Work |
| --- | --- |
| Thursday 24 December, noon | Ownership rules and handover |
| Thursday 24 December, evening | Database and chat |
| Friday 25 December, evening | Screens and working core on the live link |
| Saturday 26 December | Testing and review |
| Sunday 27 December | Documentation, release and automation |
| Monday 28 December | Submission |

## Actual Codex work (IST)

Record start and end of each part, including the date. An implementation end marks local verification and preparation for publication. CI and merge can follow.

| Part | Start | Local end |
| --- | --- | --- |
| Stage 2 fixes | 2026-12-22 17:27:11 IST | 2026-12-22 17:28:02 IST |
| Part A ownership | 2026-12-22 17:29:21 IST | 2026-12-22 17:31:05 IST |
| Part B handover | 2026-12-22 17:31:16 IST | 2026-12-22 17:37:35 IST |

PR #16 merged at 2026-12-22 17:29:19 IST after CI. Part A test drafting began before branch creation, while Stage 2 CI was running.

Part A boundary follow-up verified locally at 2026-12-22 17:38:59 IST.

Part A exact-asset review follow-up verified locally at 2026-12-22 17:40:50 IST.

Part B exact-asset integration verified locally at 2026-12-22 17:41:27 IST.

Hosting uses Cloudflare Workers static assets with Supabase as the backend.
Setup work started at 2026-12-22 17:58:01 IST and local verification ended at 2026-12-22 18:17:27 IST. This includes the pause for dashboard sign-in changes.

Part 0 started 2026-12-22 18:25:25 IST and finished 2026-12-22 18:33:15 IST. Part D started 2026-12-22 18:33:15 IST and local implementation verification ended 2026-12-22 18:38:55 IST. Live verification is awaiting approval.

Part D paused on 22 December before live deployment when the five-hour usage limit ran out. The exact pause time was unrecorded. The user reported a weekly limit reading of 67% at 18:43 IST. Resume verification on 23 December was recorded from 09:54:29 IST through 2026-12-23 09:55:49 IST. Time during the overnight pause is excluded from active work. The live step still awaits “apply”.

Part D apply started 2026-12-23 10:01:38 IST and completed hosted verification at 2026-12-23 10:09:14 IST. The final PR checks and merge follow this verification.

| Stage 3B part | Start | Local end |
| --- | --- | --- |
| Navigation and frame | 2026-12-23 10:14:58 IST | 2026-12-23 10:16:29 IST |
| Backend connection | 2026-12-23 10:16:51 IST | 2026-12-23 10:19:26 IST |
| Report | 2026-12-23 10:19:45 IST | 2026-12-23 10:22:29 IST |
| Timeline and shared page | 2026-12-23 10:22:39 IST | 2026-12-23 10:24:25 IST |
| Agency desk | 2026-12-23 10:24:45 IST | 2026-12-23 10:25:53 IST |
| Phone checks and evidence | 2026-12-23 10:26:02 IST | 2026-12-23 10:33:21 IST |
| Review fixes and live retest | 2026-12-23 10:38:59 IST | 2026-12-23 10:41:32 IST |
| Phone map layering check | 2026-12-23 10:42:44 IST | 2026-12-23 10:43:18 IST |
| Core follow-up and preview verification | 2026-12-23 12:01:08 IST | 2026-12-23 12:07:47 IST |
| Core merge and production verification | 2026-12-23 12:07:56 IST | 2026-12-23 12:11:43 IST |
| Optional AI sorting and local verification, including a pause for the user’s usage limit | 2026-12-23 12:11:51 IST | 2026-12-23 15:27:13 IST |
| Automatic routing follow-up, Part 0 | 2026-12-23 15:39 IST | 2026-12-23 15:41 IST |
| Automatic routing, Part A | 2026-12-23 15:41 IST | 2026-12-23 15:53 IST |
| Grounded AI sorting and editable review, Part B | 2026-12-23 15:53 IST | 2026-12-23 15:59 IST |
| Street maps and fallback words, Part C | 2026-12-23 15:59 IST | 2026-12-23 16:02 IST |

| Release attempt | Start | End |
| --- | --- | --- |
| Automatic routing release continuation | 2026-12-23 23:57 IST | 2026-12-24 00:10 IST |

| Automatic routing release | 2026-12-24 00:15 IST | 2026-12-24 00:20 IST |

| Citizen and agency sides | Recorded milestone (IST) |
| --- | --- |
| Part A entry and routes committed | 2026-12-24 00:44:56 |
| Part B server views and access changes committed | 2026-12-24 00:58:04 |
| Part C sanitation routing committed | 2026-12-24 00:58:30 |
| Local verification and phone review recorded | 2026-12-24 01:01:23 |
| Review fixes checked | 2026-12-24 01:10:12 |

The sides cutover was approved and completed on 24 December 2026. The functions were deployed at 08:02 IST; PR #24 merged at 08:06:32 IST. Cloudflare published the merge and the live phone checks passed before the migration at 08:08 IST. The subsequent hosted run passed 14 checks with scheduled cleanup excluded.

| Gemini-first release milestone | Time (IST) |
| --- | --- |
| Retry work started | 2026-12-24 09:17:29 |
| Updated report-chat deployed | 2026-12-24 09:22:08 |
| Second live evaluation, first and last provider logs | 2026-12-24 09:22:32–09:24:49 |
| PR #26 merged | 2026-12-24 09:27:42 |
| Cloudflare production build completed | 2026-12-24 09:29:00 |
| English and Hindi phone screenshots captured | 2026-12-24 09:31:15 and 09:32:02 |
| Test visit reset and visitors deleted | By 2026-12-24 09:32:43 |

The first evaluation failed 16/19 and was restored. The retry passed 18/19 with A17 and A18 correct, 18 Gemini answers and zero timeouts. The live site checks and cleanup are recorded in [the release check](evidence/results/03b-3-live-site.md); OpenRouter was not tested live.

### Stage 3E Delhi rules (24 December 2026, IST)

| Milestone | Actual time |
| --- | --- |
| Fast-forwarded main to 06edbdd | 13:10:53 |
| Step 1 committed, Delhi routing and digging | 13:14:54 |
| Step 2 committed, linked jobs | 13:17:21 |
| Step 3 committed, whole-report check and reopening | 13:20:36 |
| Step 4 committed, earlier findings, maps and photos | 13:27:27 |

The 360 px test produced [the Inspector’s linked order](evidence/screenshots/03e-linked-parts-phone.png) and [the whole-report check](evidence/screenshots/03e-whole-check-phone.png). [PR #28](https://github.com/Riteshk276/civic-complaint-router/pull/28)

| Stage 3E release milestone | Time (IST) |
| --- | --- |
| Three fixes committed | 2026-12-24 14:01:44 |
| Failed production walkthrough recorded; functions restored | 2026-12-24 14:20 |
| Desk-switch fix committed | 2026-12-24 14:29:49 |
| PR #28 merged | 2026-12-24 14:35:59 |
| Cloudflare published the merge | 2026-12-24 14:37:16 |
| Live entry, eight samples, DEMO02 question and reset checked | By 2026-12-24 14:38 |

## Stage 3F sorting and citizen intake

| Milestone | Time (IST) |
| --- | --- |
| Corrected main verified and author record committed | 2026-12-24 15:03:12 |
| Step 1 routing regressions reproduced | 2026-12-24 15:03:31 |
| Step 1 knowledge and routing checks completed | 2026-12-24 15:12:23 |
| Step 2 grounded clue extraction | 2026-12-27 01:04:26 |
| Step 3 fixed questions and confirmed handovers | 2026-12-27 01:13:20 |
| Step 4 simpler report screen, demo reset and local checks | 2026-12-27 01:19:16 |

| Stage 3F release milestone | Time (IST) |
| --- | --- |
| Three regression fixes committed | 2026-12-27 01:38:27–01:39:14 |
| First release attempt stopped and functions restored | 2026-12-27 01:55 |
| PR #30 merged | 2026-12-27 02:10:21 |
| Cloudflare published the merge | By 2026-12-27 02:11:06 |
| Live entry, samples, cover question and reset checked | By 2026-12-27 02:13 |

Done: Stage 3F is live. The first release attempt stopped because the script incorrectly expected a server call for Confirm pin; the app was right. The sealed evaluation remains separate.

## Stage 3C design

The [design](docs/design.md), [HTML mockups](docs/design/index.html) and [UI review](docs/ui-check.md) describe the responsive design. [PR #32](https://github.com/Riteshk276/civic-complaint-router/pull/32) is live; the [release results](evidence/03c-release-results.md) and [app review](docs/ui-build-check.md) record the two-size checks and remaining scroll findings.

The approved **project-action** function was updated with its linked-job summary. **public-data** and **report-chat** were not deployed, and no migration was needed.

## Stage 5 fixes and health check

| Event | IST |
| --- | --- |
| Started from fast-forwarded main at 4f538e1 | 2026-12-27 11:25 |
| Partial changes and targeted browser checks | 2026-12-27 11:26 |
| Continuation started from draft head | 2026-12-27 11:32 |
| Local verification complete | 2026-12-27 11:39 |
| PR #34 merged | 2026-12-27 11:42:48 |
| New metadata observed live | 2026-12-27 11:43:50 |
| Live visit reset and results recorded | 2026-12-27 11:45 |

The three closure routes now show the normal not-found page. The read-only workflow was released and its first manual run failed with HTTP 403 from the default Python user agent. The live-results PR changed the user agent; the corrected workflow later passed on GitHub during the Stage 6 release. Targeted browser checks cover the changed report, pin, desk, Inspector, finished and shared screens at 360 × 640 and 1440 × 900 with fake data and intercepted map tiles. The fake backend starts DEMO06 open, so the test completed DEMO01 through handovers to check finished wording. The attached file was a JPEG, not the requested PNG; the icon and manifest were skipped at that stage.

[Stage 5 release results](evidence/05-1-release-results.md) include the health-check failure and live checks that could not be completed.

## Stage 6 road work

| Event | IST |
| --- | --- |
| Main fast-forwarded to 303e742 and feature branch started | 2026-12-27 15:00 |
| DJB engineer fix committed | 2026-12-27 15:00:44 |
| CIFS exporter and sample committed | 2026-12-27 15:02:11 |
| Crew road status and two-size review committed | 2026-12-27 15:06:32 |
| App icons and manifest committed | 2026-12-27 15:08:00 |
| Full local check results reviewed | 2026-12-27 15:09:09 |

[PR #36](https://github.com/Riteshk276/civic-complaint-router/pull/36) is live. The attached JPEG supplied the icons. **project-action** and **public-data** were updated; the existing event payload supports the closure timestamps. Finished reports suppress stale closure displays without changing history. [Release results](evidence/05-3-road-work-release-results.md) record the walkthrough and checks.

## Stage 7 live test

The [live test record](evidence/results/06-live-test.md) is partial: sorting, a closure and reset were checked; photo-dependent handovers and the remaining requested checks are pending.

## Known limits

- A sewer or pipe under one road and damage on another road can still be suggested as one linked problem, for example “An overflowing sewer is beneath the road near the school. The road by our house is cracked.” The citizen can answer “No, that is not it”.

- Some reports about a damaged road and a leak below it open only the leak job first, for example “The road has sunk because a pipe under it is leaking.” The Inspector can add the road work.
- Some Hindi sentences about a broken pipe under a road can still suggest road damage, for example “सड़क के नीचे पाइप टूट गया है और पानी बह रहा है।” The citizen can answer “No, that is not it”.

- Without internet, a menu item can open the browser's error page.
- A second tab keeps the old status until it is reloaded.
- A colony road job can say “Ownership unconfirmed”.
- Without AI, some Hindi and Hinglish sentences need one more question.
- Shared links have no preview picture.
- Nobody has tried the site with a screen reader on a phone.
- On DEMO02, “See earlier findings” can open an empty heading.
- When the Inspector sends work back, the public reason can say only “Other”.
- Every page uses the same browser tab title.
- For an unassigned report, the public response does not supply the specific routing reason; the shared page explains possible reasons without exposing private words; the citizen’s own pages show the known reason. A saved report cannot have a pin added later.

## Stage 8 final check

| Milestone | Time (IST) |
| --- | --- |
| PR #38 merged and main updated | 2026-12-27 21:46 |
| Unassigned status and draft checkpoint committed | 2026-12-27 21:53 |
| Linked-pair review finding recorded | 2026-12-27 22:10 |
| Review record committed | 2026-12-28 00:39 |
| Judge README committed | 2026-12-28 00:47 |
| Documentation and holdout record committed | 2026-12-28 00:50 |
| Leftovers and safety record committed | 2026-12-28 00:52 |
| Fresh-clone local checks completed | 2026-12-28 00:55 |
| PR review draft fix and updated checkout checks completed | 2026-12-28 01:01 |
| Updated clone checks and isolated retry completed | 2026-12-28 01:05 |
| Unassigned-label review fix and checkout checks completed | 2026-12-28 01:08 |

The linked-pair finding in the [review](evidence/results/06-review.md) was fixed in commit `454e833`. The first [holdout run](evidence/results/06-holdouts.md) passed seven as exercised and did not fully check H12; an explicitly authorised rerun passed all eight, with H12’s digging-agency choice supplied. PR review and release remain pending.

## Stage 8 README corrections

On 28 December 2026, the two requested reports were tried with the test backend and the linked-job phone view was captured. The first test's locator was wrong after its DJB report had saved; the second test passed with DJB then MCD. The authorised holdout rerun passed all eight, including H12 with the digging-agency choice supplied. See [example checks](evidence/results/06-4-readme-checks.md) and [holdouts](evidence/results/06-holdouts.md).

Ritesh subsequently approved the linked-pair fix and the automatic branch preview. The fix was committed and pushed at 2026-12-28 09:03 IST; all eight holdouts passed again after it, including the explicit H12 choice. The release must deploy `project-action` first and merge the website immediately afterwards; neither action has been performed.

## Stage 8 release continuation

- In the Chrome extension, one selected photo remained on “Preparing photo”; the repository Playwright browser successfully prepared and uploaded the same fictional picture.

PR #39 is live. The [release results](evidence/results/07-release.md) record the completed checks and the map and signed-out README checks still not checked. Issue 15 remains open until its remaining work is done.
