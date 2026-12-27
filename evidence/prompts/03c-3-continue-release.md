You were right to stop. A test that cannot find a moved job is not a fault in the release, but it shows one gap in my request: I did not say what the desk shows after an action. Continue in this chat. Keep your uncommitted changes and finish them.

STEP 1: AFTER AN ACTION, FOLLOW THE JOB
When an agency presses Accept, the job moves from Offered to Active. The person must not have to search for it. Choose the solution yourself.
Expected:
- After every successful action on the desk, the desk shows the group where that job is now, and the job's card is visible there, even in a group that shows only its first cards. The result message stays visible. This is the same for Accept, Start work, Submit proof, Pass check, Send back and Record site check.
- If the job is no longer on this desk, the person stays in the group they were in and still sees the result message.
- Nothing changes the group while somebody only looks around, fills in a form or waits for a save. A failed save keeps the form, its text and its photo.
- When you open the desk again, it opens on a group that has jobs, Late first.

STEP 2: THE SIX FAILING TESTS
First run only these six again. Step 1 may already fix some of them. For each one that still fails, decide which case it is:
- The job is on the desk, but in a group that is not open. That is the new design. The test may press that group's button, or "See all", before it looks for the job. A small shared helper is fine.
- The job is missing, has the wrong agency, status or action, or lost its text or photo. That is an app fault. Fix the app and leave the test alone.
You may change only how a test gets to a job. Keep every check of agency, status, message, action, privacy and server call. Do not delete, skip or shorten a test, and do not search in hidden elements to make it pass. A check that a job is NOT on a desk must look in all groups.
Add one test: after Accept on a desk with jobs in several groups, the same job is visible with "Start work", without pressing another group.

STEP 3: THE VISUAL CHECK SCRIPT
Its check for one visible report is old. Update it to the new limit of three, and let it open the desk groups by their buttons.
Then take new screenshots at 360 x 640 and 1440 x 900 of: the entry screen, the pin map, My reports, the DJB desk, a desk with a late job, and the Inspector's desk. Look at each one yourself. Compare them with the three faults in my last message. Fix what does not match, one round only.

STEP 4: FULL CHECKS
While you fix, run only the failing tests. When they pass, run the full unit, Deno and Playwright tests, lint, type check and build once. Commit, push to stage-3c-ui and wait for green checks. If only a place on the screen or a label breaks a test, follow step 2 and continue. Do not stop for that.

STEP 5: GO LIVE
Do part 2 of my last message, steps 1 to 6, exactly as written, with the new head. It is still approved, with the same limits and the same list of what is not approved. In the walkthrough, the desk should now follow each job by itself. If it does not, open the job's group and note it.
Save this message too, as evidence/prompts/03c-3-continue-release.md.

STOP AND ASK ME ONLY IF
- a real fault remains, as described in my last message, or
- you need a change to supabase, data, src/domain or src/backend.ts, or a new package.

Finish with the same report. Also list each test you changed and why, and add the screenshots from step 3.

ALSO, IN STEP 3
On the phone, the map is now so tall that "Confirm pin" is hidden. At 360 x 640, make the map a little shorter, so that the map and the whole "Confirm pin" button are visible together above the bottom menu, without scrolling. The map stays the biggest thing on the screen.
