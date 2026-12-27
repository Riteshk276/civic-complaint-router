GOAL
CitySetu (repo civic-complaint-router): when an agency's work closes a road or a lane, the app records it and shows it to the citizen, and the project can turn road work into data in the format that Waze reads. There is no closures page and no closures map. This is a demo with made-up work, so nothing is ever sent to a map service. Also fix one wrong staff assignment.

MODEL
I picked GPT-6.2 Sol with Medium effort in the Codex menu. Write "chosen by Ritesh, not verified by Codex" and carry on. No Fast mode, no subagents. Keep replies short.

START
PR #34 must be merged. If it is not, tell me and stop. Run git status and git fetch origin. If there is uncommitted work, leave it alone, tell me and stop. Switch to main and run "git merge --ff-only origin/main". Never reset, rebase or force push. Work on one branch, stage-6-road-work, with one draft PR. Commit as Riteshk276 with the address named in AGENTS.md.

WHERE TO LOOK
You may read any file in the repo except secrets. Good starting points: AGENTS.md, docs/design.md, src/domain/handover.ts, src/domain/side-views.ts, src/agency.tsx, src/project-ui.tsx, src/timeline.tsx, supabase/functions/project-action, supabase/functions/public-data, data/seed-projects.json, data/demo-staff.json. To save my limit, open others only when you need them, and run only the affected tests while you work.
Do the steps in order. After each: its tests, type check, build, commit, push. If you can see my limits, do not start a new step with less than 15% of the 5-hour limit left. Finish the records instead.

I APPROVE
The branch, the draft PR, and changes to the app, the functions' code, tests, made-up data and docs in the repo. You may read https://developers.google.com/waze/data-feed/cifs-specification and https://developers.google.com/waze/data-feed/road-closure-information .
NOT approved now: merging, any Supabase deploy, migration or setting, live demo visits, new packages, secrets, .env files, Cloudflare settings, or sending anything to Waze, Google or a government service. I will send the release as a separate message after a review. If a step seems to need a database change, stop that step and tell me.

RULES THAT STAY
- Only the crew that has the job says whether the road is closed. A due date is never a closure time.
- The citizen's pin, words, photo and answers never go into the road work data, not even rounded. Nor do staff names, notes or project links.
- Fixed rules still choose the agency. Old projects replay exactly as before, and their history never changes.
- Choose the solutions and the design yourself, in the style of docs/design.md.

STEP 1: THE RIGHT ENGINEER
A new report about dirty tap water or no water goes to DJB, which is right, but the job shows "Junior Engineer for sewers". Expected: "Junior Engineer for water" for both. Sewer, silt and cover jobs keep their engineer. Jobs that already exist keep the person they have.

STEP 2: ROAD WORK DATA AND A SAMPLE FILE
Write one pure function that turns road work records into CIFS XML, and publish a small made-up sample as a static file on the website.
Expected of the function:
- Every lane closed: type ROAD_CLOSED, subtype ROAD_CLOSED_CONSTRUCTION. Only some lanes closed: never ROAD_CLOSED. Use a hazard type and subtype that the current Waze page lists for a closed lane, and give the number of closed lanes only when one direction is affected.
- Each record has a unique id that stays the same for its whole life, street, polyline, direction, start time and end time with the +05:30 offset, and a description under 40 characters that starts with DEMO.
- The polyline has at least two points in the direction of travel, at least 30 m between its ends and at most 20 km long.
- An end time is always required, because Waze otherwise assumes two weeks. An open road and work whose end time has passed are left out.
- Special characters in a road name cannot break the XML.
Expected of the sample file:
- One closed road and one closed lane, with "Demo Road" names and made-up lines that come from no report's pin. The file begins with a comment that it is a demo, made up, not for navigation, and must not be submitted to a map service.
- The end times are 28 February 2027, so the file still shows entries while the judges look at it.
- A test shows that the file is exactly what the function makes. That test uses a fixed time, so it does not fail later.
- README.md gets a short section "Road work data for map services": what it does, a link to the live file, that it is made up and never submitted, and that real use needs an approved Waze partner.

STEP 3: ONE SHORT QUESTION FOR THE CREW
What happens now: nothing in the app records whether the road is open during the work.
Expected:
- Start work asks "Is the road open while you work?" with Open, Partly closed and Closed. "Open" is already chosen. Only for the other two it asks "Until when?" with a date and time in Delhi time. Today some jobs start with one press and no form. The person must be able to answer there too, with as few extra presses as possible.
- While that closure is still running, Submit proof has a tick "The road is open again". If ticked, the closure ends then. If not, it ends at the time the crew gave. After a job is sent back, starting again asks again.
- The citizen's report and the shared page show one labelled value, "Road", for example "Partly closed until 28 Dec, 6 PM". When the time has passed, it disappears. The app never claims that the road is open.
- The server checks that the right agency answers on its own job, that the end is after the start, and that it is not more than 30 days away. The history stores only days, so think about how a real start and end time are kept. The server's clock counts, not the browser's.
- If the answer is missing, the server accepts the action and shows no "Road" value. This keeps the present website working while the functions are updated first. The new website must also work with the present functions, without an error.
- Work reported by a visitor has no made-up line for the road, so it shows the "Road" value but makes no map entry. Say this in docs/spec.md. Never fill the gap from the citizen's pin.

TESTS
Made-up words only. Cover each expected point above, and also: another agency trying to answer, a repeated request, an old project without the new fields, and a job sent back. Check that no citizen pin, words, photo, answer or staff name appears in the road work data. Check the XML against the fields on the current Waze page. One browser test at 360 x 640: start work with the road partly closed, see the "Road" value on the citizen's report and shared page, submit proof with "The road is open again", and see it disappear. Look at the changed screens at 360 x 640 and 1440 x 900. Never weaken or remove a check to make it pass. At the end run lint, type check, unit, Deno and Playwright tests and the build once, then re-run only what failed. A check that you cannot do is not a failure: record it as not checked and continue.

FINISH, EVEN IF YOU STOP EARLY
Correct the statements about a closures page, closures map and GeoJSON in AGENTS.md, docs/spec.md, docs/design.md, docs/test-plan.md and PLANS.md, and record the change in docs/decisions.md. Save this whole message, word for word, as evidence/prompts/05-2-road-work-feed.md. Update prompts.md, PLANS.md with real times and EVIDENCE.md with the log-evidence skill. No personal data, keys or folder paths from my computer.
Reply with the draft PR link, its full 40-character head hash, which steps are finished, which Supabase functions need an update, test numbers, anything not checked, and my weekly and 5-hour limits if you can see them.

STEP 4: APP ICON
Do this last. I attached a picture: a teal domed building above a bridge, an orange flag, and an orange map pin between two circles, on a pale mint background. The attachment may arrive as JPEG or PNG and under any file name. Last time it arrived as a JPEG and was skipped for that reason. Both formats are fine.
If you can see the picture but have no file to use, or it is missing, do not stop or ask me. Take the emblem to the left of the word CitySetu from src/assets/citysetu.jpg, without the word, and centre it on a plain white square.
Only crop, pad, resize and convert. Never redraw, recolour or generate the icon. Use tools already on my computer, such as sips on macOS, and add no package.
Expected: PNG icons at 192 x 192 and 512 x 512, an apple-touch-icon at 180 x 180, a browser tab icon, and a web app manifest with the name CitySetu, these icons, the start page and the existing theme colour. No service worker. The emblem is complete and clear at each size, and the built site serves every icon and the manifest without an error. Say in the records which source you used.
This step is approved as part of the same draft PR.
