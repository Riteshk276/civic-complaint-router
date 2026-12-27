GOAL
Fix the faults listed in part 1, then make CitySetu (repo civic-complaint-router) ready for a hackathon judge: true, tidy, easy to follow. No new features.

MODEL
I picked GPT-6.1 Terra with Medium effort in the Codex menu. Write "chosen by Ritesh, not verified by Codex" and carry on. No Fast mode, no subagents. Keep replies short.

START
Run git status and git fetch origin. If there is uncommitted work, leave it alone, tell me and stop. Mark PR #38, the records of the live test, as ready and merge it with its full head hash c5fabc6802d24b3caa42e132369d75c652e01d44. If its head or its checks are different, tell me and carry on without it. Then switch to main, run "git merge --ff-only origin/main" and make one branch, stage-8-final-check. Never reset, rebase, rewrite history or force push. Commit as Riteshk276 with the address named in AGENTS.md. You may read any file in the repo except secrets and .env files.
For every screen check use the repo's own Playwright browser with the test backend, not my Chrome. My extensions caused messages there and blocked photo uploads.
Do the parts in order, and commit and push after each part. If less than 12% of the 5-hour limit is left, stop after a commit, write down what is done and tell me. I will continue in this chat after the reset.

PART 1: CONFIRMED FAULTS
A full test of main found these. The live test in PR #38 confirmed no other fault. Choose the solutions yourself. For each one, first add a test that fails, then fix it. Look at the changed screens at 360 x 640 and 1440 x 900.
1. A report without a pin goes to nobody and is called finished.
   Steps: Citizen, "Dirty water that smells of sewage is coming up from the round cover in the middle of our colony road.", Continue, Yes, that is right, Continue without a pin, I'm not sure, Confirm report.
   Now: "No agency assigned" without a reason. The opened report says "Awaiting routing" and "Who has it now: Finished". My reports lists it under Finished. No desk has the job, and the citizen cannot add a pin later.
   Expected: before saving, the citizen understands what a missing pin means and what to do. A report that nobody handles is never called finished. The screen says why nobody has it.
2. The same contradiction for reports outside Delhi (the same sentence with the pin 28.4595, 77.0266) and for kinds that the demo does not handle ("A stray dog bit a child in our lane." with a pin inside Delhi, and also without a pin).
   Expected: result screen, opened report, My reports and shared page show the same clear status and a short reason. The shared page still shows nothing private.
3. Only if at least 40% of the 5-hour limit is left: an unfinished report is lost after a reload, after opening My reports and coming back, and after the browser's Back button.
   Expected: the words are still there and Back does not throw the report away. The words stay on this device only, and are gone after saving, Reset demo or the end of the browser session.
4. Only if they are quick: "See earlier findings" on the first job of DEMO02 opens an empty heading. When the Inspector sends work back, the citizen and the shared page show "Reason · Other", which says nothing; it must stay without private words. Every page has the same browser tab title.
Reports that are really finished, "Confirmed fixed" and "Closed, not confirmed by the citizen", keep "Finished". Agency choice, privacy and old saved projects do not change. No database change. The new website must work with the present functions, and the present website with any changed function.
Write these into PLANS.md under "Known limits", in plain words, and also anything from points 3 and 4 that you did not do: without internet a menu item can open the browser's error page; a second tab keeps the old status until a reload; a colony road job can say "Ownership unconfirmed"; without AI some Hindi and Hinglish sentences need one more question; shared links have no preview picture. On a phone nobody has tried the site with a screen reader.

PART 2: A REAL REVIEW
The big pull requests 28, 30, 32, 34 and 36 never had a Codex review. Review everything that changed on main since the merge of PR #26, with code_review.md. Write the findings in evidence/results/06-review.md with file, line, severity and what you did. Fix a real fault only if it is small and in the website, tests or docs. Tell me about any other. Record "no finding" honestly too.

PART 3: README FOR A JUDGE
In this order:
1. The logo, one sentence on the problem, the live link.
2. "Try it in two minutes" with exact steps that you have tried with the test backend. Start with a citizen report, then the agency's desk, the inspector and the citizen again.
3. Two or three new phone pictures of the present design, with made-up data.
4. How it works: AI reads the words, fixed rules choose the agency, linked jobs between agencies, the inspector checks, the citizen confirms. Say what is different here: the citizen never has to know the agency, and an agency cannot pass the job away.
5. What is made up, and what is not built.
6. How to run and test it on a new computer.
7. A table of the eight stages, Understand, Plan, Build, Test, Review, Document, Ship and Automate, each with links to real evidence. For Automate name only what really runs: the GitHub checks, the health check, the hourly cleanup and the repo's own skills. The health check is set for three times a day. Say that it runs on schedule only if GitHub shows a run with the event "schedule". Otherwise say that it passed when started by hand. Say also that its first run failed and why.
8. A short table of models and effort: which work ran on GPT-6.2 Sol and which on GPT-6.1 Terra, at which effort, counted from EVIDENCE.md. Give a reason only where EVIDENCE.md has one.
9. Write a short "How this was built" section. Codex wrote the code, tests, design and docs in this repo. Ritesh had the idea, made the product decisions, chose the models and approved the releases. Do not name any other assistant, and make no claim about who wrote the prompts or that Codex was the only tool used. Leave evidence/results/author-fix.md as it is. (revised by Ritesh)
Check each claim against the code. Never say that the routing is always right, that the demo has a secure login, or that this is the first app of its kind.

PART 4: MAKE THE DOCS MATCH THE APP
1. Known old statements: AGENTS.md, docs/spec.md, docs/problem-brief.md, docs/test-plan.md and supabase/README.md speak of same-road warnings, offline use, or a repair setting per project. The app has none of these. AGENTS.md stops at stage 3F. PLANS.md still has AI sorting "prepared for review", road work "draft" and hosting "planned". evidence/README.md names a sessions folder that does not exist. prompts.md says that the stage 1 transcript is pending. Compare the rest with the code and correct what is wrong. Mark history as history and dropped work as "Not built". Keep all records of failures.
2. docs/spec.md, ownership table: every rule in the code, with the same agencies, strength and source. A rule without a source says "unverified".
3. evals/cases.json: product rules changed on 24 December. H05 now has two results: with one job it goes back to the crew, with several it goes to the inspector. In H12 the road owner repairs the road, never the digging agency. Correct these two first, and write in docs/decisions.md that the rule changed and that H12 is a holdout. Then run the eight holdout cases once and record the real result, failures included, in evidence/results/06-holdouts.md. Never change rules or cases to make them pass.
4. GitHub issues 1 to 15 are all open. Close those that are finished, with a one-line link to the evidence. Close dropped ones as "not planned", with the reason. Leave open what is really open.
5. Set the website link of the GitHub repository to the live address. Change no other GitHub setting.

PART 5: LEFTOVERS AND SAFETY
1. Rename src/placeholder.test.ts to say what it tests. Remove src/closures.tsx and other files or exports only if a search shows that nothing uses them. Keep all evidence.
2. evidence/03c-release-results.md contains a folder path from my computer. Replace it with "a folder outside Git". It stays in the old history, and that is fine.
3. Search all files and the whole Git history for keys, tokens, email addresses, phone numbers and personal folder paths. Tell me the file name only, never the value. The public Supabase address, the key that starts with sb_publishable_, GitHub noreply addresses and the made-up number in the sorting tests are fine.
4. Open every link in README.md, prompts.md and EVIDENCE.md. Fix broken ones. README links must work for a visitor who is not signed in.

PART 6: LAST TEST AND FINISH
In a fresh clone in a temporary folder, follow the README from the start: install, run, test and build. Correct the README where it does not work. Run lint, type check, unit, Deno and Playwright tests and the build once on the final code. Re-run only what failed.
Save this message word for word as evidence/prompts/06-2-fix-and-final-check.md and update prompts.md, PLANS.md with real times and EVIDENCE.md with the log-evidence skill. Open one PR and write "@codex review" on it. Answer each finding with a fix or a reason. Do not merge. I will send the release as a separate short message after a review.
A check that you cannot do is not a failure. Record it as not checked and continue.

NOT APPROVED
Merging any PR except #38, any Supabase deploy or migration, live demo visits, live AI calls, any change to keys, auth, .env files or Cloudflare settings, new packages, rewriting history. Never write my email addresses into the repo.

FINISH WITH
Which parts are finished, which faults you fixed and how, which Supabase functions need an update, if any, the PR link, its full 40-character head hash, the holdout result, the review findings, test numbers, anything still missing for the submission, and my weekly and 5-hour limits.
