GOAL
Make civic-complaint-router (the app is called CitySetu) send every report to the right agency by itself. Start from the AI sorting that is already in open PR #22. Continue on that same branch and PR. Do not start again and do not redo finished work.

MODEL
I chose GPT-6.2 Sol with Medium effort: this changes the routing rules and handles private words. Tell me if you can see that a different model is active. No Fast mode, no subagents. Keep replies short.

FIRST, READ ONLY
Read AGENTS.md, docs/spec.md, docs/decisions.md, code_review.md and the code in PR #22. Check git status, unpushed commits, and that PR #22 is still open and not merged. If it is merged, stop and tell me. Tell me in at most eight lines what already exists for Parts A, B and C and what is left, then carry on without waiting. Reuse what exists.

MY DECISION
Agencies must not have a "Not ours" button. The app works out what the job is and sends it to the right agency by itself. AI understands the citizen's words. Fixed rules, like an address book, turn that into the agency. Nobody at an agency can reject a job or choose another agency. This replaces the transfer and second-refusal rules in AGENTS.md, docs/spec.md, docs/decisions.md, docs/test-plan.md, docs/problem-brief.md and code_review.md. The automatic handover to the next agency after a passed check stays exactly as it is.

I APPROVE
- more commits on the PR #22 branch, and a new title and description for that PR
- local tests, a local Postgres and fake AI replies
NOT approved: merging this PR, any migration or function deploy, any change in Supabase or Cloudflare, running tests against the hosted project, turning the AI flag on in the live site, any paid or live AI call, or a new library.
Commit and push after each numbered item, so nothing is lost if the limit runs out.

PART 0: FIX FOUR PROBLEMS FOUND IN THE REVIEW OF PR #22
Write a failing test first for items 1 to 3.
1. A good answer is thrown away because of its reason. If the reason names an agency, has two sentences, or contains something like "St. No. 5" or "गली नं. 5", the whole suggestion is lost. "MCD did not come and sewage is overflowing" is a normal complaint, so this will happen often. Keep the valid type and show a fixed sentence instead of the reason. Still reject an unknown type or extra fields.
2. The first report of a new visitor can lose the AI. The six seconds in src/backend.ts also cover creating the visitor and the eight samples. Prepare the visit first, then start the timer. Give the browser two seconds more than the server, so the server's answer can arrive.
3. Long Hindi answers can be cut off at 192 output tokens and are then lost. Shorten the reason to 120 characters and raise the output limit to 500 tokens. Update the cost estimate.
4. A failing AI is invisible, because every failure silently becomes word matching. Log one short code on the server, such as no_key, limit, timeout, provider_404 or bad_answer, with no citizen words, reply or visitor ID. Also check OpenRouter's public list of zero-data-retention endpoints (https://openrouter.ai/api/v1/endpoints/zdr) for the three models and our price caps. This lookup is free and sends no citizen data. If it needs a key, or a model is missing, tell me. Do not weaken the privacy settings to make it work.

PART A: AUTOMATIC ROUTING
Write failing tests first.
1. Remove the "refuse" action from the domain, project-action, the agency desk and the tests. The server must reject it. Each agency job shows one main button for its state: Accept, Start work, Submit proof. Keep those states and their names.
2. Unsure before sending. Ask the citizen one routing question, with "I'm not sure". If one agency is left, send the job there. If two are left, no agency gets the job yet: open a "site_check" for the Inspector, showing the possible agencies. This replaces joint inspection.
3. Site check. The Inspector records what is there: the problem type, the kind of road when it matters, and an agency name only if a sign or record on site shows one. A note, a photo and the checklist are required. The Inspector never picks an agency from a list of choices. The rules read these facts and send the job by themselves. If the facts still leave two agencies, keep the site check open and say which fact is missing.
4. Correction from the site. When an agency starts the first job of a project, "Start work" asks "What did you find on site?" with the reported problem already selected, so one tap confirms it.
   - If the crew records a different problem, a note and a photo are required, and it cannot name an agency.
   - The app corrects the type, runs the rules again and sends the job on by itself. If the same agency still owns it, work simply carries on.
   - If the rules leave two agencies, or a second crew also finds something different, open a site check. An agency can cause at most one automatic correction per project, so a job can never bounce.
   - Do not ask this on later jobs or after "Sent back".
5. Next road owner. A citizen's sewer or pipe report never saves who owns the road, so the road job stops until an inspector names an agency. Ask "What kind of road is it?" for those two types as well, and save the road owner from the answer: colony road means MCD, PWD road means PWD. Label it as an unverified clue, as rule R07 does. If the citizen is not sure, ask the Inspector for the kind of road while passing the repair check, so the road job opens in that same step. This replaces "Name road owner".
6. History. Public labels are "Sent on automatically" with the reason "The site visit found a different problem", and "Site check by the inspector". Keep typed notes and photos private. Old saved histories with "transferred" or "joint_inspection" events must still open and be finished, but no new ones can be created.
7. DEMO01, the opening story. The citizen writes: "Dirty water that smells of sewage is coming up from the drain on our colony road." It is a sewer problem, so it starts as a new job with DJB and never goes to MCD's drain team. DJB repairs the sewer, the Inspector passes it, MCD gets the road rebuilding by itself, the Inspector passes that, and the citizen confirms. DEMO07 becomes the site check example: the Inspector finds a broken water pipe and the app sends it to DJB. Keep the other samples.
8. Update evals/cases.json. H02 becomes "agency tries to reject a job": reject, the job stays open with the same agency. H03 becomes "second different finding on site": site check, no third agency; keep it marked holdout. Do not open or tune on the other holdout cases. Update scripts/database.live.mjs to the new DEMO01 story, but do not run it.
Tests must prove: no agency can reject, close or redirect a job; every open job has an agency, an inspector or a clear missing fact; no job bounces; a retry or two taps at once never sends a job twice; and one complete citizen sewer report goes from DJB to MCD to Confirmed fixed without anyone choosing an agency.

PART B: CHANGES TO THE AI SORTING YOU BUILT, STILL NOT LIVE
Keep what works and make only these changes. Update its tests and saved fake replies to match.
1. The AI reply also says whether it is sure of the type, and lists facts the citizen stated: kind of road, water source, who cleaned the drain, and an agency named on a sign. Each fact must carry the exact words it came from. The server drops any fact whose words are not in the citizen's text. The AI still never returns a chosen agency or person.
2. If it is not sure, or answers "something else", show its two or three closest types as one simple question, plus "Something else". Use stated facts to skip questions already answered. Show "What we understood" before sending, and let the citizen change any of it.
3. After sending, show one clear result: the problem understood, the agency and department it went to, and the reason. Say "Sorted by AI, sent by fixed rules". Never claim that routing is always right.
4. Add tests for a fact the citizen never said, an agency the citizen demands ("send this to PWD") that must not change the route, and an unsure reply.

PART C: TWO SMALL FIXES
1. After "Use my location" the map shows only an outline of Delhi, so the pin cannot be checked. Show OpenStreetMap streets, zoomed in to the pin. Add one line saying that the map service can see the approximate area being viewed. "Place the pin myself" must show streets too. Update docs/decisions.md.
2. The word backup mostly matches whole sentences from an earlier test list. Match key words instead, in Hindi, English and mixed spelling. It should handle at least: "nala jaam hai", "malba pada hai", "gutter overflow", "sadak par bahut gadde hain", "kachra pada hai", "sadak par paani bhara hai", "sadak khod kar chhod di", "सड़क पर गड्ढे हैं". Then write ten new wordings that are not in the data file and report how many work. If two types fit equally, ask instead of guessing.

FINISH
Run lint, type check, unit, Deno and Playwright tests and the build. View the report, the agency desk and the site check at 360 px. Update the PR, comment "@codex review", fix real problems, and stop. Do not merge.

RECORD
Save this message as evidence/prompts/03b-2b-automatic-routing.md. Update AGENTS.md, docs/spec.md, docs/decisions.md with my decision and the date, prompts.md, PLANS.md with real start and end times, screenshots, and EVIDENCE.md with the log-evidence skill, once for each part. In PLANS.md, note that the AI sorting time of 12:11 to 15:27 includes a pause for my usage limit. Never commit secret keys, emails or personal data.

IF MY LIMIT RUNS LOW
Finish and push the current item, then tell me what is done and what is left. The order is 0, A, B, C.

FINISH WITH
The PR link, test numbers, what you could not check, the result of the zero-data-retention lookup, and in simple words everything that must change in Supabase and the website settings, in a safe order. Then wait for me. Remind me to send my weekly limit.
