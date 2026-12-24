GOAL
Fix three gaps in PR #28 of CitySetu (repo civic-complaint-router), then merge it and put it live. Work through every step without stopping between them.

MODEL
I picked GPT-6.1 Terra with Medium effort in the Codex menu. If you cannot see which model is active, write "chosen by Ritesh, not verified by Codex" and carry on. No Fast mode, no subagents. Keep replies short.

ALREADY DONE, DO NOT REPEAT
A separate review of ea6e8710b97b8f6332076bd01cb161e250fb734b passed lint, type check, build, 191 unit and 23 Playwright tests. In thousands of random histories, old saved projects gave the same result as before. It found only the three gaps below. Do not ask for another Codex review.

CHECK FIRST
Run git status and git fetch origin. If there is uncommitted work, leave it alone, tell me and stop. PR #28 must be open with the head above. Switch to its branch, stage-3e-delhi-rules, and fast-forward only. Never reset, rebase or force push.
Read only AGENTS.md, supabase/functions/project-action/handler.ts, needsRoadRebuilding and the site_routed part of replay in src/domain/handover.ts, and the tests you change.
If you can see my limits, do not start part 2 with less than 4% of the week or 15% of the 5-hour limit left. Push part 1, tell me and stop.

PART 1: THREE FIXES (a failing test first for each)
1. Lost photo. When the inspector answers "No, something is left" and uploads a photo, the photo is never shown again. In advance() in handler.ts, requirePhoto runs only for submit, record_site and start. So for this pass the upload receipt is saved instead of the checked photo path, and signPhoto returns nothing. Run the same check for a pass with wholeFixed false. A wrong or made-up receipt must be refused, as for the other actions. Test it through the real handler: the next agency's "earlier" list must have a signed link for that photo.
2. Road dug up a second time. Today, once a road job is finished, later digging never opens another one. Example: DJB digs and repairs, MCD rebuilds the road, the citizen says "Not fixed", the inspector records a sewer problem, DJB digs again and passes. The app then asks the citizen, with the road still open. Change needsRoadRebuilding so that only digging in jobs before the last road rebuilding job counts as covered. Digging in a job after it opens one new road job for the road owner. A road job that is still waiting must not get a second one. Test the example up to Fixed, and a second repair with no digging, which must not open a road job.
3. Waiting job with no agency. In the site_routed part of replay, a kept job uses its old agency, so a storm drain with a linked silt job can stay Waiting for ever after a site check. Take the agency from the event's job definition, together with dependsOn. Test it with includeSiltRemoval. Old projects without rulesVersion must replay as before.
Then run lint, type check, unit, Deno and Playwright tests and the build once, and re-run only what failed. Commit, push, and wait for green checks on GitHub. Change nothing else in the app.

PART 2: GO LIVE
I approve only these steps, in this order, on Supabase project kwqlvrvnsngevoluqqud (Mumbai), with the same connection as the last release. Confirm the project before each change.
1. Note the full 40-character head hash of PR #28. It must be your part 1 commit, green, and merge cleanly.
2. Save the live source of project-action and public-data in a folder outside Git and note its path.
3. Deploy project-action and public-data from that commit, with JWT verification off for these two, because the code checks visitors itself. Leave report-chat alone. Check that project-action gives 401 without a token and public-data gives 404 for a made-up link.
   From now until step 5, the old website cannot submit some repairs or pass some checks. That is expected. Move on quickly.
4. Before merging, build that commit with its production settings, run it on this computer against the live project, and test at 360 px with one new demo visit, no AI calls, made-up words and fictional photos:
   - A sewer report on a colony road goes to DJB. DJB starts, finds "More than one part is broken" and picks the sewer and the rain drain.
   - The inspector records both parts, sewer first. DJB is offered its job and MCD sees its job as Waiting.
   - DJB submits with "road dug up: Yes" and passes. MCD gets the drain, sees DJB's earlier finding with its photo, submits with "No".
   - The inspector answers "No, something is left", ticks garbage and uploads a photo. MCD gets that job and can see the photo. The citizen is not asked yet.
   - After garbage passes with "Yes", MCD gets the road job. After that passes with "Yes", the citizen taps Fixed.
   - The shared page shows no notes, words, photos, staff names or exact pin.
   Then reset that visit.
5. If step 4 passed, merge PR #28 straight away, using the full hash from step 1. Wait until Cloudflare has published the merge commit.
6. On the live site, with one new visit: the entry screen opens, the citizen list shows eight samples, and the DEMO02 check on the Inspector desk asks "Is the whole problem in this report fixed?". Reset that visit.
7. Put the records in one small PR and merge it when its checks are green: this message as evidence/prompts/03e-2-fix-and-release.md, short updates to prompts.md, PLANS.md with real times and EVIDENCE.md with the log-evidence skill, and any line in docs that the fixes made wrong. No other changes.

IF SOMETHING GOES WRONG
A check that you cannot do is not a failure. Record it as not checked and continue. Only a failing result is a failure.
- Failure before the merge: reset your test visit, put back the two saved functions, do not merge, and tell me.
- After the merge, never put the old functions back, because they cannot read the new projects. If the live site cannot be used, tell me exactly what fails and stop.

NOT APPROVED
Any migration, "supabase config push", database reset, change to report-chat, AI call, key, auth setting, .env file, Cloudflare setting, new package or other project. Never commit keys, emails, visitor IDs, signed links or personal data.

FINISH WITH
Is it live: yes or no. Then the merge commit, the three fixes, test numbers, each live check, anything not checked and any test visit left. Remind me to send my weekly and 5-hour limits.
