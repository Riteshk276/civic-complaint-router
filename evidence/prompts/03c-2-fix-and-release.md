GOAL
Fix three layout faults in draft PR #32 of CitySetu (repo civic-complaint-router), then put the new design live. Work through every step without stopping between them.

MODEL
I picked GPT-6.1 Terra with Medium effort in the Codex menu. Write "chosen by Ritesh, not verified by Codex" and carry on. No Fast mode, no subagents. Keep replies short.

ALREADY DONE, DO NOT REPEAT
A separate review of 42163fc6b7b1b78a9304e019a431f21fccde6de1 passed lint, type check, 486 unit and 32 Playwright tests, and the whole walkthrough below at 360 x 640 and 1440 x 900 with the test backend. The desk summary stays inside my approval. The old site works with the new function, and the new site works with the old function.

START
Run git status and git fetch origin. If there is uncommitted work, leave it alone, tell me and stop. PR #32 must be open at the head above, and origin/main must be aee9fec21bebe1cfc691ebc500c8a1da13a364ce. Update local main with git merge --ff-only origin/main, then switch to stage-3c-ui. Never reset, rebase or force push. Commit as Riteshk276 with the GitHub noreply address that this repo already uses.

PART 1: THREE FAULTS. Choose the solutions yourself.
1. Phone, placing the pin. At 360 x 640 the map is only 132 px high. The zoom buttons and the map credit cover much of it, so a citizen can hardly see the street or place the pin. "Use my location" also moves out of view.
   Expected: the map is the biggest thing on this screen, with clear space around the pin. The credit stays readable but small, and the zoom buttons stay easy to tap. Confirm pin is reachable without searching. "Use my location" and all privacy lines stay on the page. A little scrolling is better than a tiny map.
2. My desk. When only one group has jobs, it takes the full width and pushes the other groups below it. On the phone you see one group and not the others. The groups also change places when their numbers change.
   Expected: on phone and computer, all group names with their numbers are visible side by side when the desk opens, without scrolling down, and always in the same order. Late stands out in red when it is not empty. One tap or click shows the jobs of another group. The desk opens on a group that has jobs, Late first. The Inspector's groups work the same way.
3. Computer, 1440 x 900. My reports shows one of nine reports next to an empty Finished column. The entry screen uses only the top half, and small text looks lost.
   Expected: several reports are visible at once, an empty group takes little space, and the entry screen and secondary text are comfortable to read from a normal distance. On the phone, My reports must not give half its width to an empty group.

Limits for part 1: only layout, styles and the screen code needed for it. No change to supabase, data, src/domain or src/backend.ts. Keep every question, answer, button and privacy line. No new package. Do not weaken or delete a test. Change one only where a place on the screen moved, and add checks for the map height and for all group names being visible at 360 px. One design pass, then one round of corrections. Do not polish other screens.
Look at the changed screens at both sizes yourself. Then run the full tests, type check, lint and build once. Commit, push and wait for green checks on the new head.

PART 2: GO LIVE
I approve only these steps, in this order, on Supabase project kwqlvrvnsngevoluqqud (Mumbai). There is no migration. Use your Supabase connector, never the CLI. If it needs a sign-in, tell me: Codex Settings, MCP servers, Supabase, Authenticate.
1. Save the full live source and settings of project-action in a new folder outside Git and note its path. Compared with the new head, only src/domain/side-views.ts may differ. If another file differs, tell me before you deploy.
2. Deploy only project-action from the exact new head. Keep the live entry file name, its one-line index.mjs wrapper and verify_jwt false. Send every file it imports, with the same relative paths. Read it back and compare every file. It must give 401 without a token. Do not deploy public-data or report-chat.
3. Build the new head with its production settings and run it on this computer against the live project. Do the walkthrough below at 360 px in one new visit. I approve up to 12 AI sorting calls in total, through the app only.
4. If it passes, mark PR #32 ready and merge it with the full 40-character hash of the new head. Wait until Cloudflare has published the merge commit.
5. On the live site, in one new visit at 360 px and once at 1440 px: the logo shows, Closures is in no menu, the citizen list has eight samples, and the real map shows streets under the pin. "The manhole cover is missing.", Continue, leads to "What can you see under the cover?". Do not save it. Reset the visit.
6. Put the records in one small PR and merge it when its checks are green: this message as evidence/prompts/03c-2-fix-and-release.md, the results, screenshots of the changed screens, and short updates to prompts.md, PLANS.md, docs/ui-build-check.md, EVIDENCE.md, and any line in docs or README.md that is now wrong. No other changes.

HOW TO JUDGE A STEP
- The screen decides. If it shows the right result, the step passed, even if my script is wrong about a label, a place or a server reply. Note the difference and continue. Do not roll back for that.
- A check that you cannot do is not a failure. Record it as not checked and continue.
- A real fault is: an error on the screen, a project-action or public-data reply with status 400 or higher, a saved change that is lost, a wrong agency after correct answers, or private data on the wrong side.
- An empty or failed AI reply is not a fault. The app then matches words itself.
- Real fault before the merge: save the step, a screenshot and the function logs for that minute, without tokens, visitor ids or signed links. Reset the visit, put back the saved project-action, do not merge, and tell me.
- Real fault after the merge: put nothing back, tell me exactly what fails and stop.

WALKTHROUGH
Only these presses call project-action: a desk name, My reports, opening a project or job, Accept, "Confirm report", "Confirm start work", "Confirm submit proof", "Pass check" on J1, "Confirm pass check", "Confirm record site check", Fixed, Create share link, and Reset demo inside its box. Give them up to 60 seconds, wait for the result on the screen, and only then switch side. A photo is uploaded at the next confirm press, so wait for "Selected photo preview" first. "Continue" after the text calls the AI, up to about 13 seconds. All other presses, also "Confirm pin", only change the screen.
Find a job by its link ending in "/jobs/<project id>-J1" or J2. If its card is hidden, open its group or press "See all". A job moves to another group after each action. The AI may skip a question or ask one more. Give the answer that fits the sentence.

A. Two agencies, one report
1. Citizen: "Dirty water is coming out of the side drain and the middle cover.", Continue, Both, There is a PWD board, Yes, that is right, Place the pin myself, Confirm pin, Confirm report. Expect the title "Report saved", who has it now DJB, and a Repair bridge with "Job 1 · Now" sewer repair and "Job 2 · Next" storm drain cleaning. "Why this agency?" opens the reason. Note the project id.
2. PWD: J2 is in Waiting, has no Accept button, and its Repair bridge says why it waits.
3. DJB, J1: the Repair bridge shows "Now · DJB" and "Next · PWD". Accept, Start work, Confirm start work, Submit proof with a note, photo, road dug up "No" and the tick, Confirm submit proof. Expect "Waiting for a check".
4. Inspector: J1 is in Proof checks. Pass check. Expect "Check passed. Now offered: storm drain cleaning to PWD."
5. PWD, J2: See earlier findings shows DJB's proof. Do the job as in step 3.
6. Inspector, J2: Pass check, "Yes, nothing is left", Confirm pass check. Expect "Check passed. The citizen can now confirm the repair."
7. Citizen: My reports, open the project, Fixed. Expect "Confirmed fixed". Create share link and open it. It shows no words, notes, photos, staff names or exact pin. Rounded coordinates are fine.
B. Citizen: "The manhole cover is missing.", Continue, Dirty, smelly water, Yes, that is right, Place the pin myself, Confirm pin, Confirm report. Expect "Report saved" with DJB. If the app first asks "What can you see?", choose "Open or broken cover".
C. Citizen: "Something is wrong by the gate.", Continue, None of these. If the app shows a guess first, press "No, that is not it", then "None of these". Expect "We need a site check to tell what is wrong." Yes, that is right, Place the pin myself, Confirm pin. Confirm report stays off until you add a photo. Add it and confirm. Expect "The Inspector will check the site before an agency is assigned."
   Inspector, J1 of that project, in Site checks: Record site check, "Sewage or silt left on the road after cleaning", type DJB as the cleaner, add a note, photo and the tick, Confirm record site check. Expect "Site check saved. Job offered to DJB."
D. Citizen: "Water pipe is leaking and the road above it has sunk.", Continue, There is a PWD board, No, that is not it, Garbage, rubble or mud, Household garbage. The summary must not name the pipe or the road. Do not save it.
Reset the visit.

NOT APPROVED
Any migration, "supabase config push", database reset, change to keys, auth settings, .env files or Cloudflare settings, new packages, or any other Supabase project. Never commit keys, emails, visitor ids, signed links or personal data.

FINISH WITH
Is it live: yes or no. The full merge commit, how you solved each fault with a phone and a computer screenshot, test numbers, each walkthrough step, the live check, anything not checked, any test visit left, the backup path, and my weekly and 5-hour limits.
