# Stage 8 review — in progress

Scope requested: changes on main since PR #26, using `code_review.md`. The current-history merge of PR #26 is `af64ed8`; its older GitHub merge ID belongs to the pre-author-correction history. This review is not yet complete.

## Finding: unrelated descriptions can open linked jobs

- **Severity:** High.
- **Location:** `src/report-intake.ts:64` and `src/report-intake.ts:170`.
- **What happens:** The road-pair check searches the entire report for a road, damage, an above/below word and a sewer or pipe. It does not require the above/below word to connect the road to that utility. The app can then present two unrelated descriptions as one linked problem. If the citizen confirms that summary and supplies a qualifying road type, the shared server logic opens the linked jobs without an Inspector site check.
- **Reproduction:** A temporary local Vitest probe used the fictional words “An overflowing sewer is near our lane. The broken road is above the railway station on a colony road.” Both `decideReportIntake` and `prepareReportIntake` returned a linked sewer/DJB and road/MCD pair with a confirmed summary. An assertion expecting an empty object intentionally failed and printed those values. This is a reproduction, not a passing regression test.
- **Action:** Not fixed. The rule is shared by the website and the project-action function, and the requested review limits fixes to the website, tests and docs. No function was deployed. The remaining review is not checked yet.
