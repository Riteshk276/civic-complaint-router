GOAL
Fix six problems in Stage 2, merge PR #16, then build the first half of Stage 3A for civic-complaint-router: finding the agency (part A) and the handover between agencies (part B). Plain functions and tests only. No screens, database, network or AI code yet.

MODEL
I chose GPT-6.2 Sol with High effort for this chat, because wrong ownership or handover logic would spread into every later stage. The repo default is Terra. Tell me if you can see that a different model is active. Do not use Fast mode or subagents.

READ FIRST
AGENTS.md, docs/spec.md, PLANS.md, docs/test-plan.md, the three files in data/, and evals/cases.json. Do not use the cases marked "holdout" while building.

PART 0: FIX STAGE 2 ON THE stage-2-plan BRANCH
1. Broken tables: EVIDENCE.md, docs/decisions.md and docs/ownership-research.md have blank lines between table rows, so GitHub stops showing the later rows as a table. Remove those blank lines.
2. DEMO01, the opening example: the story says MCD passes the job to DJB, but the data says MCD owns the sewer and both jobs. Change it. The citizen's words are first sorted as a blocked stormwater drain on a colony road, so the rules say MCD, Likely. Add that rule to the spec, with the July 2025 High Court order as its source and medium strength, because it covers one colony. MCD looks and says "Not ours: this is a sewer line", and names DJB. The transfer records the corrected problem type, sewer, and the job template is chosen again. DJB repairs the sewer, then MCD, the road owner, gets the road rebuilding job. Leave the project at the point where MCD has the offer, so that a viewer can press "Not ours".
3. No sample project shows a repair job passing from one agency to another. Change DEMO02 to a DJB sewer repair on a PWD road: late, proof submitted and waiting for the inspector. Passing the check must open PWD's road rebuilding job. Update its problem type, owners, staff IDs and dates.
4. DEMO07 is Unsure but names MCD as the asset owner, which the rules would call Confident. Remove the owner.
5. Wards: only PWD has staff for Demo Ward B, so a new report there would have nobody at MCD or DJB. Let all MCD and DJB staff and the inspector cover both wards. Define one fixed rule that gives every pin inside Delhi a made-up ward, and label it as made up.
6. Unsure with only one possible agency is not defined, and our silt example can end there. Rule: ask the one extra question. If one supported agency is left, offer the job to it, marked "not confirmed". "Not ours" then handles a wrong guess. If two are left, start a joint inspection.
Also rename the case IDs that start with R to C, because the rule IDs use R too.

PLANS.md: NEW SCOPE
The hours in PLANS.md do not say whether a person or Codex does the work. Write down which one you meant, and log the real start and end time of every part from now on, so that we can compare. These four are now extras, to start only if the core app works on the live link by Friday 25 December in the evening: repeat report matching (#11), closures map (#12), dig warning (#13), and AI-written questions and notes (#14). Keep their issues and test cases, marked "deferred". Do not delete them. Everything else stays, including AI sorting, transfers, proof and the citizen's confirmation. Dates: rules and handover by Thursday 24 December at noon, database and chat that evening, screens on Friday 25, testing and review on Saturday 26, documents, release and automation on Sunday 27, submission on Monday 28.

MERGE
Run lint, type check, tests and build. Push, and wait for CI. If it is green, you have my approval to merge PR #16 into main with a merge commit, so that the history stays. This approval is for PR #16 only.

PART A: FINDING THE AGENCY (issue #4, new branch from main)
1. Return the agency or agencies, sub-department, confidence, rule IDs, a plain-language reason, source links, and the next question if one is needed.
2. Add the first two rules by hand. Then create .agents/skills/add-ownership-rule/SKILL.md. It must require a source link or an "unverified" label, a strength, a reason, one passing case and one contradicting case for each new rule. Use it to add the remaining rules.
3. Choose the made-up staff member from data/demo-staff.json: agency, then sub-department, problem type and ward, starting with the most junior post.
4. Prove with tests: cover shape or road width alone never gives Confident, conflicting clues give Unsure, outside-coverage areas never get an agency, unknown answers never crash, the same input always gives the same answer, and both wards have staff for every problem type at each possible agency.

PART B: HANDOVER (issue #5, branch from part A)
1. Turn a confirmed report into a project with ordered jobs from the right template.
2. Work out the current state from the history of actions. Actions only add to the history.
3. Prove with tests:
   - passing a check offers the next job to the right agency automatically, and exactly once, even if the action is repeated
   - a job cannot finish without proof
   - a failed check sends the job back and keeps later jobs waiting
   - an agency cannot act on another agency's job
   - "Not ours" needs a reason and a named agency, keeps the project open, and offers the job to that agency
   - a second refusal leads to a joint inspection, never to a third transfer
   - no agency can close a complaint
   - "Fixed" confirms the repair, "Not fixed" reopens the last job, and 7 demo days with no answer gives "Closed, not confirmed by the citizen"
   - a late job shows who has it and the next person up
   - the project setting decides whether the road's owner or the digging agency rebuilds the road
   - public output never contains a staff name or contact code
   - no status change is possible unless the spec's table allows it
4. Test DEMO01 from the MCD offer to the citizen's "Fixed", step by step.

HOW TO WORK
- Write the tests for each part first, run them, and save the failing output as evidence/results/03a-ownership-before.txt and 03a-handover-before.txt. Build until they pass, and save the matching -after.txt files.
- Never weaken or delete a test to make it pass. If a test looks wrong, stop and explain it to me.
- Pass the current date in as an input, so that tests do not depend on today's date.
- One PR for each part. Part B's branch starts from part A's, so you do not need to wait for me between them. Comment "@codex review" on each PR. If that is not set up, tell me how to turn it on, and carry on.
- Do not merge these two PRs until I say so.
- Commit each piece as you finish it. Never commit keys, emails or personal data.

RECORD
Save this prompt as evidence/prompts/03a-1-rules-and-handover.md. Update prompts.md, PLANS.md and docs/decisions.md. Use the log-evidence skill once for the Stage 2 fixes and once for each part.

DONE WHEN
PR #16 is merged, all non-holdout cases for parts A and B pass except the deferred ones, CI is green on both new PRs, and the before and after results are saved.

FINISH WITH
The PR links, the number of tests, the real time each part took, the ownership rules in simple words, DEMO01 told step by step, and anything you are unsure about. Remind me to send you my weekly limit left for the log.
