Continue the PR #28 release in this chat. The cause of the missing site-check card is very likely known.

THE CAUSE
A slow save is lost when someone switches side too soon. After "Confirm start work", the photo uploads first and the start action is sent after it. If the page switches from DJB to Inspector in between, the action goes out with side "inspector" and role "agency-djb". The function refuses it with 403 "This action belongs to a different demo side.", and the DJB card that would show the error is already gone. With the fake backend slowed by 1.5 seconds, our own joined-pipe test stops at exactly the same place. The functions are fine: through the real handler, the same start, view and site check all work. If your notes from the failed run show a different error, tell me in one line and stop.

PART 1: SMALL FIX IN THE WEBSITE ONLY
Work on branch stage-3e-delhi-rules, head 51e89a53391e29c71e5312fb98032bb018fa0d84. Keep the local commit on stage-3e-release-attempt-evidence for the records PR. Do not change supabase/ or src/domain.
1. First add a failing browser test: give fakeBackend an optional delay for photo uploads and actions, and make it refuse, with 403, an action whose side does not match its role, as the real function does. Then: DJB confirms "More than one part is broken" with a photo and the page switches to Inspector straight away. The site-check card must appear by itself.
2. In src/backend.ts, send an action with the side of its own actor, and a new report with side "citizen", instead of reading the current side after the upload.
3. In src/requests.ts keep a set of saves that are still running. useCommand in src/remote.tsx adds only the command's own promise to it, not onSuccess. view() in src/backend.ts waits until that set is empty, also when a save fails, before it loads. So the next desk shows "Loading desk…" and then the saved result.
Run lint, type check, build, unit and Playwright tests once, and re-run only what failed. Commit, push, wait for green GitHub checks. Note the new full 40-character head hash. I approve this new head for the release, as long as only src/backend.ts, src/requests.ts, src/remote.tsx and tests changed.

PART 2: GO LIVE
If you can see my limits and less than 4% of the week or 15% of the 5-hour limit is left, stop here and tell me.
Use the Supabase connector as last time, on project kwqlvrvnsngevoluqqud only, never the CLI. Everything approved, forbidden and said about failures in my earlier release messages still applies, with these changes:
1. Check that the live functions still match your backup. Deploy project-action, then public-data, from the new head, with verify_jwt false. Read them back and compare. Check 401 and 404 as before.
2. Build the new head with production settings and run it on this computer against the live project at 360 px. Do the walkthrough below in one visit.
3. If it passes, merge PR #28 at once with the full new hash. Wait for Cloudflare. Then do the short live check from my first release message, and the records PR. In the records, add the failed attempt from your local commit, its cause, and this message as evidence/prompts/03e-4-fix-switch-and-release.md.

WALKTHROUGH RULES
- After every "Confirm…", "Accept" or "Pass check" press, wait for the project-action reply. It must be 200. Then wait until its nextStep text is on the screen. Only then switch side. Allow 60 seconds, not 15.
- After choosing a photo, wait for the picture "Selected photo preview" before you confirm.
- Find a job by its link ending in "/jobs/<project id>-J1", J2, J3 or J4, never by its place on the page. The desk has headings, not tabs: look in the whole page.
- Tick parts by their checkbox role. Their names are also in the "What did you find on site?" list, so a search by label finds two things.
- Use "Switch side" to change desks. Leave the AI tick box empty.

WALKTHROUGH STEPS (these exact steps passed with the stand-in backend)
1. Citizen: write "Sewage is overflowing through a broken pipe beside the fictional side drain.", Continue, Use this type, Colony road, Place the pin myself, Confirm pin, Confirm report. Note the project id from "Open project timeline".
2. DJB, J1: Accept. Start work, choose "More than one part is broken", tick "Blocked or overflowing sewer" and "Blocked stormwater drain", add a note and photo, Confirm start work. Expect "Site check by the inspector."
3. Inspector, J1: Record site check. Both parts are ticked, sewer first. Add a note, photo and "I inspected the asset on site", Confirm record site check. Expect "Site check saved. Job offered to DJB."
4. MCD: J2 shows Waiting.
5. DJB, J1: Accept, Start work, Confirm start work, Submit proof with a note, photo, road dug up "Yes" and the tick, Confirm submit proof.
6. Inspector, J1: Pass check. This one has no question. Expect "Check passed. Now offered: storm drain cleaning to MCD."
7. MCD, J2: "See earlier findings" shows three pictures under "From earlier agencies". Then do the job as in step 5, with road dug up "No".
8. Inspector, J2: Pass check, "No, something is left", tick "Garbage not collected", add a note, photo and "I inspected the asset on site", Confirm pass check. Expect "Check passed. Now offered: garbage removal to MCD."
9. MCD, J3: "See earlier findings" also shows the inspector's new photo. Do the job. Garbage has no road question.
10. Inspector, J3: Pass check, "Yes, nothing is left", Confirm pass check. Expect "Check passed. Now offered: road rebuilding to MCD."
11. MCD, J4: do the job, no road question. Inspector, J4: pass with "Yes, nothing is left". Expect "Check passed. The citizen can now confirm the repair."
12. Citizen: open the project and press Fixed. Expect "Confirmed fixed". Create a share link, open it and check that it shows no notes, words, photos, staff names or exact pin. Reset the visit.

IF A STEP FAILS
Before you reset or put anything back, save: the step, a screenshot, any error on the page, and the status and error text of the last project-action replies, plus the function logs for that minute. Leave out tokens, visitor ids and signed links.
- If your script was wrong, for example a wrong label or no wait, correct the script and go on in the same visit or start one new visit. Do not put the functions back for that. Do this at most twice.
- If the app or a function was wrong, reset the visit, put back the two saved functions, do not merge, and send me what you saved.

FINISH WITH
Is it live: yes or no. The full merge commit, test numbers, each walkthrough step, the live check, anything not checked, any test visit left, and my weekly and 5-hour limits if you can see them.
