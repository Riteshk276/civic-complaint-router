GOAL
Fix one small fault in draft PR #36 of CitySetu (repo civic-complaint-router), then put it live. Work through every step without stopping between them.

MODEL
I picked GPT-6.1 Terra with Medium effort in the Codex menu. Write "chosen by Ritesh, not verified by Codex" and carry on. No Fast mode, no subagents. Keep replies short.

ALREADY DONE, DO NOT REPEAT
A separate review of 3ed110fa5eca743cd0425130d6ee0f6cd148617a passed lint, type check, 512 unit, 41 Deno and 43 Playwright tests, and the walkthrough below at 360 x 640 and 1440 x 900 with the test backend. Old projects replay the same. The present website works with the new functions, and the new website works with the present functions. The old code can also read projects that contain the new road answers.

START
Run git status and git fetch origin. If there is uncommitted work, leave it alone, tell me and stop. PR #36 must be open at the head above, and origin/main must be 303e7426d361a899d5ac2acb75ea137bad94596c. Update local main with "git merge --ff-only origin/main", then switch to stage-6-road-work. Never reset, rebase or force push. Commit as Riteshk276 with the address named in AGENTS.md.
You may read any file in the repo except secrets and .env files.

PART 1: ONE FAULT
What happens now: if the crew closes the road and forgets the tick "The road is open again", a report that is already finished still shows "Road: Closed until 26 Jan", next to "Finished". Nobody can correct it any more.
Expected: a finished report, both "Confirmed fixed" and "Closed, not confirmed by the citizen", shows no Road value on the citizen's report and on the shared page. While any work or check is still open, the Road value stays exactly as it is now. The saved history does not change, and the app still never says that the road is open. Choose the solution yourself and add a test for both finished states and for a report that is still open.
Then run lint, type check, unit, Deno and Playwright tests and the build once. Re-run only what failed. Commit, push and wait for green checks on the new head.

PART 2: GO LIVE
I approve only these steps, in this order, on Supabase project kwqlvrvnsngevoluqqud (Mumbai). There is no migration. Use your Supabase connector, never the CLI. If it needs a sign-in, tell me: Codex Settings, MCP servers, Supabase, Authenticate.
1. Save the full live source and settings of project-action and public-data in a new folder outside Git. Compared with the new head, only these imported files may differ: data/demo-staff.json, src/domain/handover.ts, src/domain/side-views.ts, src/domain/road-status.ts (new), supabase/functions/project-action/handler.ts and supabase/functions/project-action/input.ts. If another file differs, find out why from the Git history. If it is only an older version of a file that is already on main, note it and continue. Otherwise tell me before you deploy.
2. Deploy project-action, then public-data, from the exact new head. For both, keep the live entry file name, its one-line index.mjs wrapper and verify_jwt false. Send every file that each one imports, with the same relative paths. src/domain/road-status.ts is new and both need it. Read both back and compare every file. project-action must give 401 without a token. public-data must give 404 with "Shared project not found." for a made-up 64-character link. Do not deploy report-chat.
3. Build the new head with its production settings and run it on this computer against the live project. Do the walkthrough below at 360 x 640 in one new visit. I approve up to 4 AI sorting calls in total, through the app only.
4. If it passes, mark PR #36 ready and merge it with the full 40-character hash of the new head. Wait until Cloudflare has published the merge commit.
5. On the live site: /road-work.xml opens and shows two DEMO entries. /manifest.webmanifest, /favicon.png, /apple-touch-icon.png, /icon-192.png and /icon-512.png open as what they are, not as the website's page. The browser tab shows the icon. In one new visit at 1440 x 900, open DJB, accept DEMO01 and press Start work: the question "Is the road open while you work?" shows with Open chosen. Press Cancel. Reset the visit.
6. Health check. The first GitHub run failed because Cloudflare refused Python's default name (error 1010). The corrected name has not run on GitHub yet. Start the workflow "Live health check" on main once by hand and wait for its result.
   If it passes, record the link. If the home page gets 403 again, read the reply text. If it says "error code: 1010", change only how the workflow makes its request, for example with curl and an honest name for this check, put it in the records PR, and run it once more after that merge. If it is still refused, stop trying. Do not hide a real outage: leave the check as it is, record the exact reply and tell me.
7. Put the records in one small PR and merge it when its checks are green: this message word for word as evidence/prompts/05-3-road-work-release.md, the results, two phone screenshots (the crew's question and the citizen's Road value), and short updates to prompts.md, PLANS.md and EVIDENCE.md with the log-evidence skill. Correct any line in docs or README.md that is now wrong. Only the health check change from step 6 may be added, nothing else.

HOW TO JUDGE A STEP
- The screen decides. If it shows the right result, the step passed, even if my script is wrong about a label, a place or a server reply. Note the difference and continue.
- A check that you cannot do is not a failure. Record it as not checked and continue.
- A real fault is: an error on the screen, a project-action or public-data reply with status 400 or higher that my script does not expect, a saved change that is lost, a wrong agency after correct answers, or private data on the wrong side.
- An empty or failed AI reply is not a fault. The app then matches words itself.
- Real fault before the merge: save the step, a screenshot and the function logs for that minute, without tokens, visitor ids or signed links. Reset the visit, put back both saved functions, do not merge, and tell me.
- Real fault after the merge: put nothing back, tell me exactly what fails and stop.

WALKTHROUGH
After each press that saves, allow up to 60 seconds, wait for the result on the screen, and only then switch side. A photo is uploaded at the next confirm press, so wait for "Selected photo preview" first. Find the job by its link that contains the project id. If its card is hidden, open its group or press "See all".
1. Citizen: "The tap water is dirty and smells bad.", Continue. If the AI asks a question, give the answer that fits the sentence. Yes, that is right, Place the pin myself, Confirm pin, Confirm report. Expect "Report saved" with DJB. Open the report: the engineer is "Junior Engineer for water", not "for sewers". There is no Road value. Create the share link and keep it for step 3.
2. DJB, that job: Accept, Start work. "Open" is already chosen. Choose Closed: "Until when? (Delhi time)" appears, and Confirm start work stays off until you fill it in. Enter tomorrow, 6 PM. Confirm start work.
3. Citizen's report and the shared page: both show Road, "Closed until <tomorrow>, 6 PM". The shared page shows no words, notes, photos, staff names or exact pin. A rounded place is fine.
4. DJB: Submit proof with a note, a photo, road dug up "No" and the tick for the checked work. Leave "The road is open again" empty. Confirm submit proof. The citizen's report still shows the Road value.
5. Inspector: Send back with a short made-up reason. DJB: Start work asks about the road again. Choose Partly closed, tomorrow, 7:30 PM. Confirm. The citizen's report shows "Partly closed until <tomorrow>, 7:30 PM".
6. DJB: Submit proof as in step 4, but this time tick "The road is open again". The Road value disappears from the citizen's report and the shared page.
7. Inspector: Pass check, "Yes, nothing is left" if it asks, Confirm. Citizen: Fixed. Expect "Confirmed fixed" and "Finished", and no Road value.
Reset the visit.

NOT APPROVED
Any migration, "supabase config push", database reset, change to keys, auth settings, .env files, GitHub settings or Cloudflare settings, new packages, any other Supabase project, or sending anything to Waze, Google or a government service. Never commit keys, emails, visitor ids, signed links, personal data or folder paths from my computer.

FINISH WITH
Is it live: yes or no. The full merge commits, how you solved the fault, test numbers, each walkthrough step, the live check, the health check result with its link, anything not checked, any test visit left, the backup path (only in your reply to me, not in the repo), and my weekly and 5-hour limits.
