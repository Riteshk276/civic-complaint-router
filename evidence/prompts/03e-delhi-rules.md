GOAL
Make the rules in CitySetu (repo civic-complaint-router) match how Delhi really works, in four small steps:
1. correct agency rules, and road rebuilding only when the road was dug up
2. one complaint can give linked jobs to two or three agencies, one after the other
3. the inspector checks the whole problem before the citizen is asked, and "Not fixed" goes to the inspector
4. the next agency sees what was found before, and can open the place in a map

MODEL
I picked GPT-6.2 Sol with Medium effort in the Codex menu, because this changes the handover rules. If you cannot see which model is active, write "chosen by Ritesh, not verified by Codex" and carry on. No Fast mode, no subagents. Keep replies short.

CHECK FIRST
Run git status and git fetch origin. If there is uncommitted work, leave it alone, tell me and stop. Switch to main and run "git merge --ff-only origin/main". It must contain 06edbdd. Never reset, rebase or force push. If another open PR changes src/, stop and tell me.

SAVE MY LIMIT
Read only AGENTS.md, src/domain/handover.ts, src/domain/ownership.ts, src/domain/side-views.ts, src/agency.tsx, CitizenCheck and the pin line in src/timeline.tsx, the question and areas parts of src/report.tsx, shrinkPhoto in src/photos.tsx, supabase/functions/project-action (input.ts, views.ts, seeds.ts), data/seed-projects.json, and the tests you change. Search docs/spec.md, do not read it whole. The tests passed on this code, so do not run them first. While you work, run only the tests for what you changed.
Do the steps in order. Each must leave the app working. After each: its tests, type check, build, commit, push. Open the PR after step 1. If you can see my limits, do not start a new step with less than 4% of the week or 15% of the 5-hour limit left. Go to FINISH instead.

I APPROVE
One branch, stage-3e-delhi-rules, and one PR with the code, tests, docs and evidence for this task.
NOT approved: merging, any deploy or migration, live AI calls or test visitors, new packages, any change to report-chat, .env files or Cloudflare. No database change is needed, because events are stored as JSON. If you think one is needed, stop and tell me.
Keep new screen parts plain, using existing styles. The design PRs restyle them later.

RULES THAT STAY
Crews and the inspector record facts, and fixed rules pick the agency. AI never picks an agency or opens a job. No "Not ours" button. The public page shows no notes, words, exact pin or unchecked photos. Cover shape never decides the agency.
Old saved projects must replay exactly as before. Add one optional field, rulesVersion: 2, to the project details, set by createProject. The rule changes below apply only to projects that have it. Every new event field is optional.

STEP 1: REAL DELHI RULES (failing tests first)
1. Cover: ask "Is there sewage or rainwater under it?" with the existing water source answers. Sewage gives DJB (new rule R16, Likely, source: DJB grievance page). Rainwater follows the storm drain rule for the road type. Not sure gives a site check with DJB and the road's agency.
2. Silt with an unknown cleaner: the candidates are DJB and MCD on a colony road, DJB and PWD on a PWD road.
3. Add NHAI, DSIIDC and DUSIB to the outside-coverage list and to the area choices. Label I&FC "I&FC (large open drains)".
4. Road job: sewer, water pipe, storm drain and cover repairs no longer create a road job at the start. "Submit proof" for these asks one required question, "Was the road dug up for this work?" Yes or No. The inspector sees the answer and can send the proof back if it is wrong. When the last repair passes and any crew answered Yes, that passing check adds one road rebuilding job, which depends on the dug repairs. If every answer was No, the citizen is asked next, with no road job. If the road type is unknown, the pass form asks for it, as now.
5. The road owner restores the road: MCD on colony roads, PWD on PWD roads. DJB never gets road rebuilding. Set DEMO03, DEMO05 and DEMO07 to road_owner.
6. DEMO01 and DEMO02 keep their story, because the sewer line had to be dug up. Say so in their text and give the DEMO02 proof roadDug true.
7. Each rule keeps its source, strength and reason. A rule without a source stays "unverified" on screen. Update the reasons and sources:
   - R02 and R10: Delhi High Court, 28 July 2025, paragraph 8 (link already in the code)
   - R03: DJB status report to the NGT in OA 1164 of 2024, with minutes of 16 July 2025 describing a roadside storm drain as under PWD: https://www.greentribunal.gov.in/sites/default/files/news_updates/Status%20Report%20on%20behalf%20of%20DJB%20in%20OA%20No%201164%20of%202024%20(News%20Item%20titled%20How%20open%20drain%20snuffed%20out%20another%20young%20life%20appearing%20in%20the%20Times%20of%20India%20dated%2027.08.2024).pdf
   - Road rebuilding: "dig and deposit" since 2024, the road owner repairs after a deposit: https://dailypioneer.com/delhi/mcd-clears-dig-and-restore-provision-for-djb-to-lay-1000-km-pipelines (20 November 2026). The same article reports one exception, a World Bank water project where DJB restores roads itself. Record it in the docs as outside this demo.
   - R08: MCD is the place to report. For waste on a PWD road the duty is unclear, so keep "ownership unconfirmed".
8. Add src/domain/delhi-cases.test.ts, one table that runs each case through the rules:
   Sewer overflow, any road: DJB
   Blocked rain drain: colony MCD, PWD road PWD, not sure: site check MCD or PWD
   Waterlogging: sewage DJB; pipe water DJB; rainwater colony MCD; rainwater PWD road PWD; not sure: site check
   Missing cover: sewage under it DJB, even if the cover is square; rainwater colony MCD; rainwater PWD road PWD; not sure: site check
   Water pipe leak: DJB
   Pothole or broken road: colony MCD, PWD road PWD, not sure: site check
   Road left dug up: the road owner, never DJB
   Silt left behind: the agency that cleaned; unknown: site check with two candidates
   Garbage and building debris: MCD, ownership unconfirmed, also on a PWD road
   NDMC, Cantonment, DDA, I&FC, NHAI, DSIIDC or DUSIB area, or a pin outside Delhi: outside coverage, no agency
   Something else, or no confirmed place: saved, no agency
   Repair with no digging: no road job. Sewer or pipe repair with digging: road job to MCD on a colony road, PWD on a PWD road

STEP 2: LINKED JOBS FOR TWO OR THREE PARTS
1. Add one optional field, parts, to Action and SiteFinding: an ordered list of two or three different problem types. decodeAction accepts it only for start, record_site and the pass in step 3. Reject repeated or unknown types.
2. Crew, first start: "What did you find on site?" gets "More than one part is broken". The crew ticks the parts, with a note and photo. This always goes to the inspector, with the agencies from the rules as candidates.
3. Inspector, in the site check: the same choice, the parts, and "Which must be done first?". Prefill this order: sewer, water pipe, rain drain, cover, silt, garbage or debris, road. The inspector can change it, but the road is always last. It needs a note, photo and tick, and the road type when a rule needs it. Ask only for facts that a part's rule is missing. Hide the sign field here.
4. The rules open one chain in the same complaint. Use findAgency separately for each part and never hard-code or let anyone pick an agency. If a part has no single agency, keep the form open and say which fact is missing. The first job is offered. The others are Waiting, visible to their agency from the start, and open by themselves after the job before them passes. Mark each part's ownership as its rule says. A failed check returns only that job. If a road job is already in the chain, digging must not add a second one.
5. Trap: a crew that reports a different problem replaces the whole job list. After the inspector has recorded parts, or after a recheck from step 3, a different finding must go back to the inspector and never drop a linked job.
6. Public reason on these events: "More than one part needs work".
7. In this version only the inspector opens linked jobs.

STEP 3: THE WHOLE PROBLEM IS CHECKED BEFORE THE CITIZEN IS ASKED
1. When a pass would leave no other repair waiting, the Pass form shows the citizen's words and photo, every part found and every job together, and asks "Is the whole problem in this report fixed?". Do this for reports with one job too, because a forgotten part may never have had a job. The server refuses such a pass without an answer.
2. "Yes, nothing is left": continue as now, to the road job if the road was dug up, or to the citizen. Ask again when the road job passes.
3. "No, something is left": the inspector ticks one to three remaining parts, with a note and photo. The current job still passes, and the rules open the new job or jobs in the same complaint. A road job for earlier digging waits until these are finished. The citizen is not asked yet and does nothing.
4. The citizen gets Fixed or Not fixed only after a "Yes" and all jobs are done. This is their only step after sending the report.
5. "Not fixed" stays as a last safety net. With one job, keep today's behaviour. With two or more, add an optional newJob to the reopened event: a new unassigned job with the next free number and status site_check. The inspector records what is left, and the rules open the right jobs. Finished jobs keep their proof.
6. Continue the job numbers and never reuse one. Give template() a starting number.
7. Show the citizen's reason to the inspector and to the agencies that get the new repair jobs. jobEvidence drops it once a job is routed, so handle that. Update the sentence in CitizenCheck.
8. "Road reopened after the check" must not show while new work is open.

STEP 4: EARLIER FINDINGS, MAP, PHOTOS
1. The desk view gets "earlier": for each site finding, submitted proof that passed, and inspector send-back reason in this project: agency, stage, date, note, photo and checklist, oldest first. It also gets the citizen's words. Clean notes, reasons and words with reportWords. Sign the photos in views.ts.
2. Only a desk with an offered, accepted, in-progress, sent-back or submitted job in that project gets this, and the inspector on a check that is open. Waiting and Done jobs do not. Never include staff names or contacts of another agency.
3. In the job, one button, "See earlier findings", opens two labelled parts: "From the citizen" and "From earlier agencies".
4. On the last report screen, just above Confirm report, add one short line: "The agency with the job sees your words, photo and pin."
5. Beside each pin on the desk and in the citizen's own report, add "Open map". It opens https://www.openstreetmap.org/?mlat=LAT&mlon=LON#map=18/LAT/LON in a new tab with rel="noreferrer", only when pressed. Use the same pin the screen already has, exact or approximate. Not on the public page.
6. Photos are already shrunk to 1600 px with hidden data removed. Change to 1280 px and JPEG quality 0.75.

TESTS
Made-up words only. Cover: the full joined-pipe case from report to Fixed; the forgotten side drain (a report that names a side drain and a manhole, where only a sewer job is opened: at the DJB pass the inspector answers "No", ticks the rain drain, MCD gets the job, and the citizen is asked only after MCD passes); the same with a dug road, where the road job waits for MCD; a pass without the whole-problem answer is refused; three parts with an order the inspector changed; a road placed before a repair is refused; first check fails, then passes; second check fails; digging in only one of two jobs; "Not fixed" with only the drain blocked, and with both; a dispute after the parts were recorded; retry of the same request; an old history without rulesVersion giving the same result as before; earlier findings visible to the right desk only and never on the public page. One phone browser test at 360 px for the joined-pipe case with tests/fake-backend.ts.
In a throwaway trial, 25 existing domain tests failed only because they expect a road job after every sewer or pipe repair. Update tests that expect the old road rule or "reopen the last job", and never remove a check. At the end run lint, type check, unit, Deno and Playwright tests and the build once, then re-run only what failed. A check that you cannot do is not a failure: record it as not checked.

FINISH, EVEN IF YOU STOP EARLY
Update AGENTS.md if a rule there changed, docs/spec.md, docs/ownership-research.md, docs/decisions.md and docs/test-plan.md. Say that the suggested order, with the sewer first, is a project choice, not an official rule. Save this message as evidence/prompts/03e-delhi-rules.md, add two phone screenshots, and make short updates to prompts.md, PLANS.md with real times, and EVIDENCE.md with the log-evidence skill. Record honestly that a live test of a real case found these gaps. Never commit private data or keys. Do not comment "@codex review": a separate review follows. Do not merge.
Reply with the PR link, its full 40-character head hash, which steps are finished, test numbers, anything not checked, and my weekly and 5-hour limits if you can see them.
