# Stage 8 code review

Scope requested: changes on main since PR #26, using `code_review.md`. The current-history merge of PR #26 is `af64ed8`; its older GitHub merge ID belongs to the pre-author-correction history. The review uses the corrected-history merge and covers the application, function, database access, tests, and release changes in that range. Earlier records and images were treated as historical evidence; they were not retested as live services.

## Finding: unrelated descriptions can open linked jobs

- **Severity:** High.
- **Location:** `src/report-intake.ts:64` and `src/report-intake.ts:170`.
- **What happens:** The road-pair check searches the entire report for a road, damage, an above/below word and a sewer or pipe. It does not require the above/below word to connect the road to that utility. The app can then present two unrelated descriptions as one linked problem. If the citizen confirms that summary and supplies a qualifying road type, the shared server logic opens the linked jobs without an Inspector site check.
- **Reproduction:** A temporary local Vitest probe used the fictional words “An overflowing sewer is near our lane. The broken road is above the railway station on a colony road.” Both `decideReportIntake` and `prepareReportIntake` returned a linked sewer/DJB and road/MCD pair with a confirmed summary. An assertion expecting an empty object intentionally failed and printed those values. This is a reproduction, not a passing regression test.
- **Action:** Fixed after Ritesh approved changing the shared rule. The rule fixes the tested cases by requiring evidence of road damage and a road-to-utility relation; broken covers or pipes alone do not establish a link. A sewer or pipe under one road and damage on another can still be suggested as one linked problem, as recorded in PLANS.md. The regression matrix covers the reported English, Hindi and Hinglish examples, additional examples and all four road or outlet answers in local intake and the test-backend browser. The function has not been deployed: release must deploy `project-action` first and merge the website immediately afterwards.

## Other review results

- **Ownership and AI:** The current rules attach sources or mark the rule unverified; AI suggestions feed the type and cited clues, while fixed rules select the agency and staff. No additional finding from the inspected paths.
- **Handover and confirmation:** Inspected site findings, automatic correction, proof checks, road rebuilding and citizen confirmation. The linked-pair finding above has been fixed for the tested cases, with the separate-location limit recorded above; no additional confirmed finding.
- **Privacy and authorization:** Inspected side projections, visitor-scoped queries, signed photo handling, service-role write routines, revoked browser reads, append version checks, idempotency, and the cleanup implementation. No additional confirmed finding. The deployed database permissions, storage and cleanup execution were not tested in this review.
- **Interface and records:** The unassigned status and draft faults were addressed in Part 1. The empty earlier-findings heading, generic public “Other” reason, common browser title and other known limits remain in `PLANS.md`. The review found stale documentation that Part 4 is to reconcile.
- **Checks and limits:** The Part 1 local run passed lint, typecheck, build, 513 unit tests and 50 Playwright tests. No live AI call, production visit, live access-control probe, screen-reader test or deployment was performed. A static review and passing tests cannot prove the absence of other faults.

## PR review: sample and remaining descriptions could be lost

- **Severity:** P2.
- **Location:** `src/report.tsx`, the sample and “Make another report” actions.
- **Action:** Fixed by writing every programmatic description change to the same session draft as typed words. Two browser regressions failed before the fix and passed afterwards. The full local suite passed after the change.

## PR review: unassigned status sounded pending

- **Severity:** P2.
- **Location:** `src/report.tsx`, `src/project-ui.tsx`, and `src/routes/citizen.reports.index.tsx`.
- **Action:** Fixed by displaying “Not assigned” consistently when the saved status is unresolved. The two unsupported-report browser cases failed before the fix and passed afterwards. The changed screens were inspected at 360 × 640 and 1440 × 900 using the test backend.
