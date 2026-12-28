# One-time holdout run

On 28 December 2026 the eight marked cases were run once against the local domain rules after correcting H05 and H12. The runner is retained as [text](06-holdout-runner.txt), outside the normal test discovery pattern. The command was `npx vitest run src/holdout-once.test.ts --reporter=json --outputFile=/tmp/citysetu-holdouts.json`. No rules or cases were changed after seeing the results.

| Case | Result | Observation |
| --- | --- | --- |
| C04 | Pass | PWD, Likely. |
| C10 | Pass | Fictional exact asset routes to DJB, Confident, despite cover shape. |
| C14 | Pass | DDA is outside coverage. |
| C16 | Pass | Conflicting fictional owner clues remain Unsure. |
| H03 | Pass | The second different finding opens a site check without a third offer. |
| H07 | Pass | Missing proof photo is rejected and the successor stays waiting. |
| H12 | Not fully checked | The test asserted PWD rebuilding after DJB digging and passed, but did not supply the case's explicit digging-agency/restoration choice. It therefore does not exercise the whole holdout. It was not rerun. |
| H16 | Pass | The tested public projection omitted the fictional roster names and contact codes. |

Vitest reported 8 passing assertions and 0 failures; the H12 limitation above makes the substantive outcome **7 passed, 1 not fully checked**, rather than eight complete passes. Ownership fixtures used the existing legacy fixture convention for these older cases. The run did not use a live service or AI provider.

## Authorised rerun on 28 December

Ritesh explicitly requested a rerun of all holdouts, including the previously incomplete H12. The [rerun harness](06-4-holdout-runner.txt) supplies `roadOwner: 'PWD'`, `diggingAgency: 'DJB'`, and `restoration: 'digging_agency'` explicitly for H12. The current version-2 rule produced a PWD rebuilding job after DJB recorded digging.

`npx vitest run src/holdout-rerun.test.ts --reporter=json` reported **8 passed, 0 failed**: C04, C10, C14, C16, H03, H07, H12 and H16. The initial incomplete run above remains part of the record. No rules or cases were changed to obtain the result; no live service or AI provider was used.

## Post-fix rerun on 28 December

After the shared linked-pair fix was committed and pushed, the same [rerun harness](06-4-holdout-runner.txt) was run again with H12 explicitly selecting DJB as the digging agency. All eight passed: C04, C10, C14, C16, H03, H07, H12 and H16. No holdout cases or ownership rules were changed to obtain this result. The earlier outcomes above remain unchanged. No live service or AI provider was used.
