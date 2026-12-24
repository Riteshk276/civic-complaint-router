Release PR #24 of CitySetu (repo civic-complaint-router): the separate citizen and agency sides. Use GPT-6.1 Terra with Medium effort, no Fast mode, no subagents. Keep replies short. Work through every step without stopping between them.

ALREADY DONE, DO NOT REPEAT
A separate review of commit 0768629 found nothing to fix. Lint, type check, build, 149 unit, 23 Deno, 21 Playwright and seven local Postgres checks passed again. 1,500 random project histories showed no private field on the wrong side. Do not ask for another Codex review. Do not rerun these suites unless you change code.

FIRST, UPDATE LOCAL MAIN
Run git status and git fetch origin. If the folder has uncommitted work, leave it alone, tell me what it is and stop. Otherwise switch to main and run "git merge --ff-only origin/main". It must contain 797e1c0. If a fast-forward is not possible, stop and tell me. Never reset, rebase or force push. Being behind GitHub is normal and is not a reason to stop.

I APPROVE ONLY THESE STEPS, IN THIS ORDER
Use only Supabase project kwqlvrvnsngevoluqqud (Mumbai), with the same Supabase connection as the last release. Confirm the project before each change.

1. Check that PR #24 is open, 0768629 is its latest commit, it merges cleanly and CI is green. If CI failed, fix the real cause, push and wait for green.

2. Save the live source of project-action and public-data in a folder outside Git and note its path. This is the way back.

3. Deploy project-action and public-data from the PR commit, with JWT verification off for these two, because the code checks visitors itself. Leave report-chat alone if its live source matches the PR. Check that project-action gives 401 without a token and public-data gives 404 for a made-up link.
From now until step 5, the old website can still show projects, but creating reports, desk actions, uploads and new share links will fail. That is expected. Do not roll back because of it. Move on quickly.

4. Before merging, build the PR commit with its production settings, run it on this computer against the live project, and test it at 360 px with one new demo visit, AI off:
   - Citizen sends a sewer report with made-up words, a made-up location and a fictional photo. It goes to DJB.
   - Switch side to DJB: accept, start, submit proof. The desk shows no citizen report text.
   - While DJB's job is open, MCD sees its later road job as waiting, with no report photo and no exact pin.
   - Inspector passes DJB's work. MCD then gets the road job by itself. Finish it, pass it, and confirm it as the citizen.
   - A garbage report goes to MCD with ownership unconfirmed.
   - Opening an agency address while on the citizen side returns to the entry screen.
   - The shared page shows no staff names, report words, photos or exact pin.
   Then reset that visit.

5. If step 4 passed, merge PR #24 straight away. Wait until Cloudflare has published the merge commit. On the live site, check only that the entry screen opens, a new citizen visit lists eight samples, the DJB desk opens after Switch side, and an old /projects link leads to the citizen side or the entry screen. Reset that visit.

6. Only after step 5 passed, apply supabase/migrations/20261224120000_civic_server_views.sql, and nothing else. It stops the browser from reading the private tables and photo folder directly. The new website never does that.

7. Run scripts/database.live.mjs once against the live project, skipping only the scheduled cleanup test, as in the last release. It must include the test that private tables and photos refuse browser reads. Then load the live citizen list and one agency desk again, and run the Supabase security advisor. Delete only the test visitors that you created, with their photos and checkpoint file.

8. Put the records in one small PR and merge it when CI is green:
   - If Supabase recorded the migration under a different version number, rename the file to match. Update every reference to the old name, including the two scripts, and rerun only the local Postgres test. Do not change the SQL.
   - Save this message as evidence/prompts/03b-2e-release-sides.md.
   - Save the hosted test output with no visitor IDs, tokens or signed links, and one phone screenshot of each live side.
   - Make short updates to supabase/README.md, docs/spec.md, prompts.md, PLANS.md with real times, and EVIDENCE.md with the log-evidence skill. Replace the notes that say the live cutover awaits approval.
   No other file changes.

IF SOMETHING GOES WRONG
A check that you cannot do is not a failure. Record it as not checked and continue. Only a failing result is a failure.
- Failure before the merge: put back the saved project-action and public-data, do not merge, do not apply the migration, and tell me.
- Failure in step 5: do not apply the migration. If the live site cannot be used, you may revert the PR #24 merge through a small PR and, once Cloudflare has published the revert, put back the two saved functions. For anything smaller, leave it live and tell me.
- If the live site stops working because of the migration, undo only the migration with a new one. It drops civic_photos_server_read, grants select on projects, reports, events and ai_usage to authenticated, and recreates the five read policies exactly as in 20261223043543_civic_private_projects.sql. Then tell me.
- Never put back the old functions while the new website is live.
- Any other failure after the migration: change nothing more. Tell me exactly what failed.
If my 5-hour limit runs low, do not start step 3. If you are already past it, finish through step 6 before anything else, and leave the records for later.

NOT APPROVED
An OpenRouter key or model, any AI call, turning on VITE_REPORT_CHAT_ENABLED, any migration other than step 6 and its undo above, "supabase config push", a database reset, auth settings, any other Supabase or Cloudflare change, or any other project. Never commit keys, emails, visitor IDs or personal data. Never call the entry screen a secure login.

FINISH WITH
Is it live: yes or no. Is the direct read access removed: yes or no. Then the merge commit, each live check, the hosted test numbers, anything not checked and any test visitors left. Remind me to send my weekly and 5-hour limits.

Continuation: Ritesh confirmed GPT-6.1 Terra, Medium effort and Fast mode off were chosen in the model menu; Codex did not verify them. Ritesh also confirmed the five-hour limit had reset and was sufficient, and instructed Codex to confirm the backups before deployment and continue the release.
