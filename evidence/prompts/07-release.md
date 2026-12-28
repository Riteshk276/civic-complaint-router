GOAL
Correct four small points in PR #39 of CitySetu (repo civic-complaint-router), put it live and finish the live checks that were left open. Work through every step without stopping between them.

MODEL
I picked GPT-6.1 Terra with Medium effort in the Codex menu. Write "chosen by Ritesh, not verified by Codex" and carry on. No Fast mode, no subagents. Keep replies short.

START
Run git status and git fetch origin. If there is uncommitted work, leave it alone, tell me and stop. PR #39 must be open at 6c07427e8d42bd37fa204263a27fd45320e03727, and origin/main must be f0acaa9bdddfdbf7ec1a1e8f2355515a2ca93fde. Update local main with "git merge --ff-only origin/main". Never reset, rebase or force push. Commit as Riteshk276 with the address named in AGENTS.md. You may read any file in the repo except secrets and .env files.

ALREADY DONE, DO NOT REPEAT
A separate review of that head passed lint, type check, 637 unit and 56 Playwright tests, and 28 new sentences for the linked-pair rule. My two-covers case works as before.

PART 0: FOUR SMALL POINTS
Work on stage-8-final-check. Do not change src/report-intake.ts or any other file that project-action imports.
1. After a report without a pin is saved, the result screen, opened report and My reports still say "Set a pin before saving; you cannot add one later." Before saving, that text is right. After saving, say that this report has no pin, so no agency can handle it, and that the citizen can make a new report with a pin. Add this to a test.
2. README.md, AGENTS.md and supabase/README.md say "Ritesh says no OpenRouter key is set". Write it as a plain fact: no OpenRouter key is set on the live demo.
3. PLANS.md, "Known limits", add: some reports about a damaged road and a leak below it open only the leak job first, for example "The road has sunk because a pipe under it is leaking." The Inspector can add the road work. Some Hindi sentences about a broken pipe under a road can still suggest road damage, for example "सड़क के नीचे पाइप टूट गया है और पानी बह रहा है।" The citizen can answer "No, that is not it".
4. Commit and push. Run lint, type check, unit tests, the build and the changed Playwright tests. Wait for green checks. Write "@codex review" on the PR and wait at most 15 minutes. Fix only a real, small fault outside the files that project-action imports. If it finds a serious one, tell me before you go live. If no review comes, note it and continue.
The full hash after this part is called NEW HEAD below.

PART 1: GO LIVE
I approve only these steps, in this order, on Supabase project kwqlvrvnsngevoluqqud (Mumbai). There is no migration. Use your Supabase connector, never the CLI. If it needs a sign-in, tell me: Codex Settings, MCP servers, Supabase, Authenticate.
1. Save the live source and settings of project-action in a new folder outside Git. Compared with NEW HEAD only src/report-intake.ts should differ. If another file differs, find out why from the Git history. If it is only an older version of a file on main, note it and continue. Otherwise tell me before you deploy.
2. Deploy project-action from NEW HEAD. Keep the live entry file name, its one-line index.mjs wrapper and verify_jwt false. Send every file that it imports, with the same relative paths. Read it back and compare every file. It must give 401 without a token. Deploy no other function.
3. Right after that merge PR #39 with the full 40-character hash of NEW HEAD. Keep the branch. Wait until Cloudflare has published the merge commit.

PART 2: LIVE CHECKS
I approve up to 3 new demo visits, up to 8 AI sorting calls through the app only, up to 8 reports and the photo uploads for them. Phone size 360 x 640. Use made-up words and a plain made-up picture. Refuse "Use my location" or give it the made-up point 28.6139, 77.2090.
Photo uploads were blocked last time. I have now turned on "Allow access to file URLs" for the ChatGPT browser extension and turned Grammarly off for this site. Try one upload first. If it is still blocked, use the repo's own Playwright browser on the live address for the photo steps. If that fails too, record the photo steps as not checked and go on with the rest.
Visit 1:
1. "The pipe under our street is broken and leaking." If it asks what you see, answer that clean water is leaking. One job for DJB, no road job, and no "two parts" text.
2. "Pipe is leaking under my kitchen sink and the colony road is broken." The app asks which to report first, or treats them as separate. Never two linked jobs.
3. "Dirty water is coming out of the square drain at the side and the round manhole in the middle of our colony road.", Both if asked. Two linked jobs, DJB first and then MCD. Keep this report.
4. That report, the whole way: DJB accepts, starts, submits proof with a photo and road dug up "Yes". Inspector sends back once, DJB submits again, Inspector passes it. MCD opens by itself, and "See earlier findings" shows DJB's proof and photo. MCD finishes with proof, the Inspector passes it. A road job then comes up for MCD as the road owner, never for DJB. Finish it. Citizen: Not fixed with a reason, the Inspector gets a new check. Finish that, then Fixed. Expect "Confirmed fixed" and "Finished".
5. "A stray dog bit a child in our lane.", and any report without a pin: clearly not assigned, with the right reason before and after saving, and never "Finished".
6. Map: tap, drag, zoom, arrow keys, typed numbers and a pin outside Delhi. The pin and the numbers always agree, and Confirm pin can be reached.
7. Share link of report 3 in a private window: progress and a rounded place, but no words, notes, photos, staff names, reasons or exact pin.
Visit 2, at 1440 x 900:
8. My reports: open DEMO01 to DEMO08. Open every group on DJB, MCD, PWD and Inspector. The number on each group equals its jobs.
9. DEMO07 as the Inspector: broken water pipe, with a photo. It goes to DJB.
10. Double press Accept on one job. It saves once. Reload keeps everything.
11. Reset both visits. Eight samples are back, and the old share link shows no project.
Last: README on main, signed out: pictures show and links open.

HOW TO JUDGE A STEP
- The screen decides. If it shows the right result, the step passed, even if my text is wrong about a label or a place. Note the difference and continue.
- A check that you cannot do is not a failure. Record it as not checked and continue.
- After each press that saves, allow up to 60 seconds and wait for the result before you switch side.
- An empty or failed AI reply is not a fault. The app then matches words itself.
- Messages from browser extensions in the console are not faults of the app.
- A real fault is: an error on the screen, a saved change that is lost, a wrong agency after correct answers, or private data on the wrong side. Try it twice.
- Real fault in part 1 before the merge: put back the saved project-action, do not merge, and tell me. After the merge put nothing back. Record the steps and a screenshot, finish the other checks and tell me.
- If less than 10% of the 5-hour limit is left, stop testing and write the records.

PART 3: RECORDS
One small PR with records only: this message word for word as evidence/prompts/07-release.md, evidence/results/07-release.md with a table of passed, failed and not checked, at most four phone pictures, and short updates to prompts.md, PLANS.md and EVIDENCE.md with the log-evidence skill. Correct a line in README.md only if the live check shows that it is wrong. Close issue 15 if all of it is done. I approve merging this records PR when its checks are green.
No key, email, visitor id, share link, signed link or folder path from my computer in the files.

NOT APPROVED
Any migration, "supabase config push", database reset, change to keys, auth, .env files, GitHub or Cloudflare settings, new packages, any other Supabase project, or sending anything to a government service, Google or Waze.

FINISH WITH
Is it live: yes or no. Both full merge hashes, the table of live checks, every fault with its steps, anything not checked, any visit that is not reset, and my weekly and 5-hour limits.
