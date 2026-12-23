GOAL
Fix five gaps in the rules and handover code, merge PRs #17, #18 and #19 in that order, then build the Supabase backend for civic-complaint-router (Stage 3A, part D). No screens, AI chat or closure feed yet.

MODEL
I chose GPT-6.2 Sol with High effort, because access rules and handover mistakes would expose data or break every later stage. The repo default is Terra. Tell me if you can see that a different model is active. Do not use Fast mode or subagents.

READ FIRST
AGENTS.md, docs/spec.md, PLANS.md, src/domain/ownership.ts, src/domain/handover.ts and their tests. Do not use the cases marked "holdout".

PART 0: MERGE AND FIX
1. Read any review comments on PRs #17, #18 and #19. Fix real problems, and reply with a reason when you disagree. If a serious one is still open, stop and tell me.
2. PR #17: if CI is green, merge it into main with a merge commit.
3. PR #18: change its base to main, then fix these five gaps on its branch. Write a failing test for each one first.
   a. The follow-up answer is ignored. Waterlogging asks "rainwater, sewage or pipe?", but "sewage" still gives a joint inspection by MCD and PWD. Cover and road damage also ignore the answer. Make every question change the result when the answer is useful: sewage or pipe water points to DJB, rainwater goes to the storm drain rules, a named agency becomes the one candidate marked "not confirmed", and a PWD or colony road is used as a clue. "I'm not sure" still gives the present result. Garbage and construction debris should not ask about an asset sign. Offer them to MCD as "not confirmed".
   b. A joint inspection can only choose between the two inspecting agencies. Let the inspector name any of MCD, DJB or PWD, with proof and a reason, because the cause may turn out to be a third agency's.
   c. A job that fails its check keeps its old due date, so it is late at once. Give a sent-back or reopened job a new due date from that day.
   d. If the road's owner is unknown, the rebuilding job waits forever and nobody is told. When that job is ready, show "Road owner needed", and let the inspector name the owner with a reason. The job is then offered.
   e. The public history does not say why a job moved, or which post acted. Add a short fixed list of reasons for "Not ours", a failed check and "Not fixed", with an "Other" choice. Show the chosen reason, agency, sub-department and post in public. Keep any typed note private, because it may contain personal details.
   Update the spec table, the test plan and docs/decisions.md. When CI is green, merge PR #18 with a merge commit.
4. PR #19: bring main into its branch. EVIDENCE.md, PLANS.md and docs/decisions.md will conflict, because both sides added rows. Keep every row from both sides, in date order. When CI is green, merge it with a merge commit.
5. Run lint, type check, tests and build on main, and check that no conflict marker is left in any file. Then tell me in one line that I can connect Cloudflare, and carry on with part D.
This approval covers PRs #17, #18 and #19 only.

PART D: DATABASE, ON A NEW BRANCH FROM main (issues #3 and #7)
Use only my Supabase project kwqlvrvnsngevoluqqud in Mumbai. Never open, link or change any other project. Use the installed Supabase skill and the current documentation. We do not use Docker.
1. Write migrations in supabase/migrations for the four tables in the spec: projects, reports, events and ai_usage. Turn on Row Level Security for all of them, with ownership checks on the visitor's ID and only the access grants that are needed. The browser may read its own rows and may not write to projects, reports, events or ai_usage.
2. Add a private photo bucket with a folder for each visitor, an image-only rule and a size limit.
3. Build two Edge Functions:
   - project-action: creates the visitor's 8 demo projects, creates a project from a confirmed report, performs every handover action, and resets the demo
   - public-data: read-only shared pages through a long random link
   Use the code in src/domain for every rule. Keep one copy of it. If its imports must change to run in Edge Functions, change them once, so that the website, the tests and the functions all use the same files.
4. The server works out the ward, the coverage, the agency and the staff member. It ignores those values if the browser sends them. Always pass the coverage to the rules: a pin clearly outside Delhi is "outside", a pin near the edge is "unknown" until the citizen confirms it, and no pin is "unknown".
5. Save each action in one database transaction that locks the project. A unique request ID and a unique step number must make it impossible for two identical or simultaneous requests to open a job twice.
6. Delete visitors' photos, rows and anonymous accounts after 7 days. Use the simplest method in the current Supabase documentation, and explain it to me in two sentences.
7. STOP before anything reaches my live project. Tell me in simple words what will be created, and wait for me to say "apply". Do not run "supabase config push". If a step needs a password or a secret key, tell me which page to open and let me type it in my own terminal.
8. After I say "apply", apply the migrations and deploy the functions. Check that the migration list in the project matches the files in the repo.

TESTS FOR PART D
Write them first and save the failing output as evidence/results/03a-database-before.txt. Use two anonymous test visitors and reuse them, because Supabase limits anonymous sign-ins to 30 an hour from one address. Prove that:
- visitor 1 cannot read or change visitor 2's projects, reports, events or photos
- the browser cannot add, edit or delete rows directly
- the same action sent twice, and twice at the same moment, opens the next job only once
- an action by the wrong agency is refused
- a staff ID, agency or ward sent by the browser is ignored
- a shared link shows no exact location, photo, typed note, staff name, contact code or visitor ID
- a file that is too large or is not an image is refused
- "Reset demo" removes only that visitor's data
- the 7-day clean-up removes old made-up data and keeps new data
- DEMO01 runs from MCD's "Not ours" to the citizen's "Fixed" through the real functions
Then run Supabase's security advisor, and fix or explain every warning. Remove the test visitors at the end. Save the passing output as evidence/results/03a-database-after.txt. Tests that need the live project must not run in CI, and must not print a key.

HOW TO WORK
- Never weaken or delete a test to make it pass. If a test looks wrong, stop and explain it to me.
- Commit each piece as you finish it. Open one PR for part D and comment "@codex review". Do not merge it until I say so.
- Never commit keys, passwords, emails or personal data. Use made-up data only.

RECORD
Save this prompt as evidence/prompts/03a-3-database.md. Update prompts.md, PLANS.md with real start and end times, and docs/decisions.md. Use the log-evidence skill once for part 0 and once for part D.

DONE WHEN
PRs #17, #18 and #19 are merged, main passes every check, the part D tests pass against my Mumbai project, the security advisor has no unexplained warning, and the part D PR is green and open.

FINISH WITH
The PR link, the number of tests, who can read and change what in a small table, the advisor result, the real time each part took, and anything you are unsure about. Remind me to send you my weekly limit left for the log.
