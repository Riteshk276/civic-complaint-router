# Original request

GOAL
CitySetu (repo civic-complaint-router): fix the small faults found in a full check of the live website, add a scheduled health check on GitHub, add the app icon, and put it live. Work through every step without stopping between them.

MODEL
I picked GPT-6.1 Terra with Medium effort in the Codex menu. Write "chosen by Ritesh, not verified by Codex" and carry on. No Fast mode, no subagents. Keep replies short.

START
Run git status and git fetch origin. If there is uncommitted work, leave it alone, tell me and stop. Switch to main and run "git merge --ff-only origin/main". It should contain 4f538e1a837614621aff33f6e8745c92b5f35443. Never reset, rebase or force push. Work on one new branch, stage-5-fixes-and-health, with one PR. Commit as Riteshk276 with the address named in AGENTS.md.

SAVE MY LIMIT
Read only AGENTS.md, src/report.tsx, src/photos.tsx, src/location-picker.tsx, src/agency.tsx, src/project-ui.tsx, src/timeline.tsx, src/routes/citizen.reports.index.tsx, src/style.css, index.html, .github/workflows/ci.yml, supabase/functions/public-data and the tests you change. While you work, run only the tests for what you changed. If you can see my 5-hour limit and it falls below 8%, commit, push, tell me where you are and stop. Never stop between merge and the live check.

I APPROVE
- Changing the website, its tests, GitHub workflow files and the records.
- Merging this one PR into main after its GitHub checks are green. Give its full 40-character head hash. The merge publishes the website.
- One scheduled GitHub workflow that only reads, and starting it once by hand.
- One demo visit on the live website, reset at the end.
NOT approved: any Supabase deploy, migration or setting, changes in src/domain, data/ or supabase/, new packages, secrets, .env files, Cloudflare settings, or anything sent to a real government or map service.

STEP 1: FAULTS TO FIX
Choose the solutions yourself, in the style of docs/design.md. For each one I give what happens now and what I expect.
1. Review step of a report. When the report needs a photo, the field still says "Photo (optional)" while Confirm report is grey and a line below asks for a photo. Expected: the field itself says that a photo is required in that case, and optional only when it is. This must be true at once when the need changes.
2. Pin step on a phone, 360 x 640. Near the Delhi border, or with wrong coordinates, Confirm pin is grey, but the reason and the box to tick are lower down behind the menu. Expected: whenever Confirm pin is grey, the person sees why, and what to do, next to that button without scrolling. The map stays at least 240 px high and Confirm pin stays visible.
3. Forms on the agency desks and the Inspector's desk: Start work, Submit proof, Pass check, Send back, Record site check. The confirm button is grey and nothing says what is still missing. Expected: the form says in plain words what is still needed, and this updates as fields are filled in. Do not remove any required field.
4. My reports, finished report: "Who has it now" says "With No active job". Expected: a natural phrase for a finished report. Check the opened report and the shared page for the same wording.
5. After Accept, Start work and Submit proof, the only message is "Project updated." Expected: the message says what was done and what happens next. Keep the messages that already say this, such as "Check passed. Now offered: road rebuilding to MCD." Use what the website already knows. Do not change the server.
6. Pass check and Record site check: a "From the citizen" heading with nothing under it when the sample has no words or photo. Expected: no empty heading.
7. When a person presses Cancel in a desk form with the keyboard, the focus is lost. Expected: it returns to the button that opened the form.
8. The opened sample DEMO01 shows its pin as "28.601000000000003, 77.20100000000001". Expected: at most six decimals on screen everywhere. Stored values do not change.
9. The addresses /closures, /citizen/closures and /agency/<desk>/closures still say "Coming next". That page is not being built. Expected: the normal "Page not found".

STEP 2: SCHEDULED HEALTH CHECK
Add a GitHub workflow that runs three times a day on main, not on the full hour, and can also be started by hand. It uses no secrets and only the least permissions. It checks that:
- the live address https://civic-complaint-router.riteshk27637.workers.dev/ and a deep address such as /citizen/reports answer with the CitySetu page;
- the public function public-data really reads the database: a request with a made-up link code of 64 characters 0-9 and a-f answers 404 with its normal "Shared project not found." message. Take the public address from the settings already in the repo.
It must never create a visitor, a report or a file. It retries briefly for a short network fault, and otherwise fails clearly and names the check that failed. Three daily reads also help to keep the free Supabase project awake while the judges look at it. Do not claim that this is guaranteed.

STEP 3: ICON AND LINK TEXT
index.html has only a title. Add a short, true description that says it is a demo with made-up data and not a government service, and a theme colour from the design.
If I attached citysetu-icon.png: use it, resized but never redrawn or recoloured, as the tab icon and the phone home-screen icon, with small file sizes, and add a simple web manifest with the 192 and 512 px icons so that a phone can add CitySetu to the home screen. No service worker, no offline claim, no new package. If it is not attached, skip the icon and manifest, say so, and carry on.

STEP 4: TESTS
Add or change tests for each fault in step 1. Never weaken a check or remove one to make it pass, except the old closures text. Check the changed screens at 360 x 640 and 1440 x 900. Then run lint, type check, unit, Deno and Playwright tests and the build once, and re-run only what failed.

STEP 5: RELEASE
Open the PR, wait for green checks, merge it with the full hash. When the new website is live:
- Start the health check by hand and wait for its result.
- In one demo visit, on a phone-size screen: make a report whose words are unclear, answer "I'm not sure", and see that the photo is marked as required. Set a pin near the border at 28.61, 77.34 and see the reason beside Confirm pin. On the DJB desk open a Submit proof form and see what is missing, then cancel. Accept DEMO01 and read the message. Open the finished DEMO06 in My reports. Reset the demo.
- The screen decides. If my description differs from the screen but the app works, note it and continue. A check that you cannot do is not a failure: record it as not checked and continue. Only a real fault that stops people using the site is a reason to act: then revert the merge with a new PR, which I approve for this case, and tell me.

FINISH, EVEN IF YOU STOP EARLY
Save this message as evidence/prompts/05-1-fixes-and-daily-check.md. Update prompts.md, PLANS.md with real times and EVIDENCE.md with the log-evidence skill, and link the first health check run. Put the records in the same PR where you can, and the live results in one small records PR, which you may also merge when its checks are green. No personal data, keys or folder paths from my computer.
Reply with: Live yes or no, both PR links and full merge hashes, which of the nine faults are fixed, the health check link and result, test numbers, anything not checked, and my weekly and 5-hour limits if you can see them.

# Continuation request

Yes. You may read any file in this repo that you need, including the closure route files and the repo settings with the public Supabase address. Still do not open .env files or secrets. The reading list was only meant to save my limit. It is not a reason to stop.

Continue on stage-5-fixes-and-health in draft PR #34, from ff0c60aabb94c670545ca593441579cc9ccd403f. Finish everything in my first message without stopping between the steps:
1. Finish fault 9 and the health check workflow. If the public address is not in a committed file, take it from the public JavaScript of the live website. Use only the public address, and the public browser key if the request needs one.
2. If I attached citysetu-icon.png to this message, do step 3 with the icon and manifest too. If it is not attached, skip them, but still add the description and theme colour.
3. Check faults 1 to 9 on the screen at 360 x 640 and 1440 x 900. Fix what does not match.
4. Run lint, type check, unit, Deno and Playwright tests and the build once on the final code. Re-run only what failed.
5. Replace the summary in evidence/prompts/05-1-fixes-and-daily-check.md with my first message word for word, and add this message below it.
6. Push, mark PR #34 ready, wait for green checks, and do step 5 (release) and the final report as written in my first message.

The approvals and limits in my first message stay the same: no Supabase deploy, migration or setting, and no change in src/domain, data/ or supabase/.
If my wording and the repo differ in something small, choose the sensible way, note it and continue. Stop only for a real fault, or if you need something that is not approved.
