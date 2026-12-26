GOAL
Fix three small faults in draft PR #30 of CitySetu (repo civic-complaint-router), then merge it and put it live. Work through every step without stopping between them.

MODEL
I picked GPT-6.1 Terra with Medium effort in the Codex menu. If you cannot see which model is active, write "chosen by Ritesh, not verified by Codex" and carry on. No Fast mode, no subagents. Keep replies short.

ALREADY DONE, DO NOT REPEAT
A separate review of 4b3c740e6db439f158e0ae6acd84bd912eb8a3da passed lint, type check, build, 475 unit, 37 Deno and 30 Playwright tests. Over 34,000 steps on old projects gave the same result as before. It found only the faults below. Do not ask for another Codex review.

CHECK FIRST
Run git status and git fetch origin. If there is uncommitted work, leave it alone, tell me and stop. PR #30 must be open at the head above. origin/main must be c700e548f9fe40c27b528d00679be0250064abba, or that commit plus documents only. Leave the design branch stage-3c-ui alone. Update local main with git merge --ff-only origin/main, then switch to stage-3f-sorting. Never reset, rebase or force push. The commit name must be Riteshk276 and the address [email redacted].
With read-only calls, confirm that the Supabase connector (the Supabase MCP tools in Codex) reaches project kwqlvrvnsngevoluqqud and lists project-action, public-data and report-chat. If it is not signed in, do part 1, push, and tell me only: "Please sign in to the Supabase connector." Never use the Supabase CLI and never ask for a token.
If you can see my limits and less than 4% of the week or 15% of the 5-hour limit is left, do not start part 2.
A check that you cannot do is not a failure. Record it as not checked and continue. Only a failing result is a failure.

PART 1: THREE FAULTS
These are faults and the results I expect. Find the cause and choose the solution yourself. Write a failing test first for each.
1. "No, that is not it" is ignored for joint problems. Write "Water pipe is leaking and the road above it has sunk", answer the question, press No, then choose "Garbage, rubble or mud", "Household garbage" and "There is a PWD board". The screen again says pipe and road, and the server opens both of those jobs. Expected: after a No, the rejected pair never comes back, on the screen or on the server. The new answers lead to one job, or the Inspector checks.
2. A cover and what is under it are treated as two problems. "Manhole cover is missing, sewage under it" asks "Which should we report first?". Expected: one cover problem that goes to DJB with no question, because the citizen already said what is under it. With a rain drain under it, only the road is asked. The same holds in Hindi and Hinglish. "The manhole cover is broken and the road has a pothole" is still two problems.
3. Without AI, part of a longer name counts as another thing. "A broken street light" also gives a broken road. "The road next to the park is badly broken" also gives a parking problem. Expected: one type each, street light and damaged road.
Run lint, type check, unit, Deno and Playwright tests and the build once, then re-run only what failed. Commit and push. Mark PR #30 ready and wait for green checks. Note the new full 40-character head hash. I approve this new head for release if, since 4b3c740, only the report questions, the word matching, their data, tests and records changed. If a fix needs more than that, push it, tell me and stop before part 2.

PART 2: GO LIVE
I approve only these steps, in this order, on Supabase project kwqlvrvnsngevoluqqud (Mumbai). There is no migration.
1. Save the full live source and settings of project-action, public-data and report-chat in a new folder outside Git. Check that it opens and is complete. Note its path.
2. With deploy_edge_function, deploy project-action, then public-data, then report-chat, from the exact new head. Keep each one's name, entry file, import map and verify_jwt setting as they are live now. Send every file each one imports, also from supabase/functions/_shared, src and data, with the same relative paths. Read all three back and check that every file matches the commit. The current live site keeps working with them.
   Check: project-action gives 401 without a token, and public-data gives 404 for a made-up link.
3. Build the new head with its production settings, which have AI sorting on. Run it on this computer against the live project at 360 px. Do the AI check and the walkthrough below in one new demo visit.
4. If both pass, merge PR #30 straight away with the full new hash. Wait until Cloudflare has published the merge commit.
5. On the live site, with one new visit: no Demo settings header, no tick box and no "Choose the type myself". "Reset demo" is at the bottom of the entry screen. The citizen list shows eight samples. Write "The manhole cover is missing.", Continue, and "What can you see under the cover?" appears. Do not save this report. Reset the visit.
6. Put the records in one small PR and merge it when its checks are green: this message as evidence/prompts/03f-3-fix-and-release.md, the results, and short updates to prompts.md, PLANS.md with real times, EVIDENCE.md with the log-evidence skill, and any line in docs or README.md that is now wrong. No other changes.

AI CHECK
I approve up to 25 AI sorting calls in total for this release, through the app only. Leave 5 seconds between them. For each sentence, press Continue, read the type in the report-chat reply, then go back without saving:
- Sewage is overflowing from the gutter outside our gate. (sewer)
- The water from our kitchen tap is brown. (dirty_tap_water)
- सड़क पर गहरा गड्ढा है। (road_damage)
- The street light outside the park is not working. (street_light)
- Someone dumped bricks and broken concrete by the gate. (debris)
- Sludge was left on the road after the drain was cleaned. (silt)
- Kooda teen din se pada hai. (garbage)
- The manhole cover is missing. (cover)
Pass: at least 6 of 8 replies give the type in brackets. If a reply is empty, wait a minute and try that sentence once more. If the replies are empty because Gemini is busy or over its free limit, record "AI not checked" and continue, because the word matching takes over. If Gemini refuses the request itself, for example error 400, that is a failure.

WALKTHROUGH RULES
- After every "Confirm…", "Accept" or "Pass check" press, wait for the project-action reply. It must be 200. Wait for the text on the screen, and only then switch side. Allow 60 seconds.
- After choosing a photo, wait for "Selected photo preview" before you confirm. Use fictional photos.
- Find a job by its link ending in "/jobs/<project id>-J1" or J2, never by its place on the page.
- Use "Switch side" to change desks.
- AI may already have understood an answer, so a question marked (may be skipped) can be missing.

WALKTHROUGH (A, B and C passed with the stand-in backend; D needs your fix for fault 1)
A. Two covers, no inspector needed to start
1. Citizen: "Dirty water is coming out of the side drain and the middle cover.", Continue. "Where is the water coming out?": Both (may be skipped). "What kind of road is it?": There is a PWD board. "What we understood" names the sewer and the stormwater drain. Yes, that is right. Place the pin myself, Confirm pin, Confirm report. Expect "Report saved" and DJB. Note the project id.
2. PWD: J2, storm drain cleaning, shows Waiting and has no Accept button.
3. DJB, J1: Accept, Start work, Confirm start work, Submit proof with a note, photo, road dug up "No" and the tick, Confirm submit proof. Expect "Waiting for a check".
4. Inspector, J1: Pass check. It asks nothing. Expect "Check passed. Now offered: storm drain cleaning to PWD."
5. PWD, J2: "See earlier findings" shows DJB's proof. Do the job as in step 3, road dug up "No".
6. Inspector, J2: Pass check, "Yes, nothing is left", Confirm pass check. Expect "Check passed. The citizen can now confirm the repair."
7. Citizen: open the project and press Fixed. Expect "Confirmed fixed". Create a share link, open it, and check that it shows no notes, words, photos, staff names or exact pin.
B. One question decides the agency
8. Citizen: "The manhole cover is missing.", Continue, "Dirty, smelly water", Yes, that is right, Place the pin myself, Confirm pin, Confirm report. Expect "Report saved" and DJB, with no road question.
C. Nobody can tell, so the Inspector looks
9. Citizen: "Something is wrong by the gate.", Continue. "What can you see?": None of these. Expect "We need a site check to tell what is wrong." Yes, that is right, Place the pin myself, Confirm pin. Confirm report stays off until you add a photo. Add it, Confirm report. Expect "The Inspector will check the site before an agency is assigned."
10. Inspector, J1 of that project: Record site check. Choose "Sewage or silt left on the road after cleaning". In "Agency shown as the cleaner on a sign or record (optional)" type DJB. Add a note, photo and "I inspected the asset on site". Confirm record site check. Expect "Site check saved. Job offered to DJB."
D. "No" is respected
11. Citizen: "Water pipe is leaking and the road above it has sunk.", Continue, answer any question, then "No, that is not it". "What can you see?" appears. Choose "Garbage, rubble or mud", then "Household garbage". The summary must not name the pipe or the road. Stop there and do not save it.
Reset the visit.

IF SOMETHING FAILS
Before you reset or put anything back, save the step, a screenshot, the error on the page, the status and error text of the last replies, and the function logs for that minute. Leave out tokens, visitor ids and signed links.
- If your script was wrong, correct it and go on, at most twice. Do not put functions back for that.
- If the app or a function was wrong before the merge: reset the visit, put back all three saved functions, do not merge, and send me what you saved.
- After the merge, never put back only the functions or only the site, and do not revert on your own. Reports made with the new site need the new functions. Tell me exactly what fails and stop.

NOT APPROVED
Any migration, "supabase config push", database reset, change to keys, auth settings, .env files or Cloudflare settings, new packages, or any other Supabase project. Never commit keys, emails, visitor ids, signed links or personal data. Do not comment "@codex review". Do not start the design work.

FINISH WITH
Is it live: yes or no. The full merge commit, how you fixed each fault, test numbers, the AI check result for each sentence, each walkthrough step, the live check, anything not checked, any test visit left, the backup path, and my weekly and 5-hour limits if you can see them.
