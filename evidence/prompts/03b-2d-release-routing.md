GOAL
Make four small fixes in PR #22, then put automatic routing live for civic-complaint-router (CitySetu), with the AI still switched off.

MODEL
I chose GPT-6.1 Terra with Medium effort: the hard logic is finished and these are clear steps. Tell me if you can see that a different model is active. No Fast mode, no subagents. Keep replies short.

FIRST, READ ONLY
Read AGENTS.md, docs/spec.md, supabase/README.md and the code in PR #22. Check git status, that PR #22 is open and not merged, and that CI is green. Then carry on without waiting.

PART 1: FOUR SMALL FIXES (failing test first for items 1 to 3)
1. Facts are lost in the browser. src/backend.ts checks the AI reply again against the original text, but the quotes come from the cleaned text. A line break, a double space or some Hindi letters (for example a one-character ड़ in सड़क) make a true fact disappear. Check against the cleaned text that was sent.
2. Useless question. For garbage, debris, and a damaged or dug-up road whose kind is already known, only one agency is possible, but the app still asks about a sign. If one agency is left, send the job straight there, marked as ownership unconfirmed. Ask only when more than one agency is possible, or when the type or the Delhi coverage is unclear. I approve changing tests that expect the useless question. Do not change eval answers or open holdout cases.
3. Missing words. "naali band hai" and "nala choke ho gaya" find nothing. Add "band" and "choke" for a blocked drain, only together with a drain word.
4. Price cap. The Qwen price is exactly at our cap, so a tiny rise would silently stop the AI. Raise only the Qwen cap to $0.04 input and $0.30 output per million tokens. Leave the others.
Run lint, type check, unit, Deno, Playwright and local Postgres tests and the build. Push, wait for green CI, comment "@codex review" and fix real problems. If anything is still failing, stop before Part 2.

PART 2: RELEASE. I APPROVE ONLY THESE LIVE STEPS, IN THIS ORDER
Use only Supabase project kwqlvrvnsngevoluqqud (Mumbai). Confirm the project before each change. Never touch any other project. Never run "supabase config push", reset the database or change auth settings.
1. List the live migrations and functions. Save the live versions of project-action and public-data so that they can be put back.
2. Apply 20261223064210_civic_report_sort_limits only if it is missing. If Supabase records another version number, rename the file to match, as we did before, and push it. Run the security advisor and explain any new warning.
3. Deploy project-action, public-data and report-chat from the final PR commit, with JWT verification off for these three only, because the code checks visitors itself. Do not set an OpenRouter key or model.
4. Run the hosted tests except "scheduled cleanup removes the aged visitor", because the clean-up did not change. Also check that report-chat gives 401 without a token and an empty answer (null) with a valid visitor and no key. Then delete only the test visitors you created, and the checkpoint file.
5. If all passed, merge PR #22 without waiting for me. Until the new website is up, the old one can show errors on the agency desk for a few minutes. That is expected.
6. When Cloudflare has published the merge commit, test the live site at 360 px with one new demo visit, AI off:
   - a sewer report in plain words goes to DJB, then MCD gets the road by itself, and it ends as Confirmed fixed
   - a garbage report goes to MCD without the sign question
   - no "Not ours" button on any desk, and the server refuses a "refuse" action
   - DEMO07 site check: the Inspector records a broken water pipe and the job goes to DJB
   - after a made-up location, the map shows real streets
   - the shared page shows no private details
   Then reset that visit.
IF SOMETHING FAILS
Before the merge: put back the saved versions of project-action and public-data, leave the migration in place, do not merge, and tell me. After the merge: do not undo anything. Tell me exactly what fails and wait.
NOT approved: an OpenRouter key, any AI call, turning on VITE_REPORT_CHAT_ENABLED, any other migration, or any other Supabase or Cloudflare change.

RECORD
Save this message as evidence/prompts/03b-2d-release-routing.md. Save the hosted test output, live check and phone screenshots in evidence. Update supabase/README.md, docs/spec.md, prompts.md, PLANS.md with real times, and EVIDENCE.md with the log-evidence skill. Put records made after the merge in one small documents-only PR. You may merge that PR when CI is green. Never commit keys, emails, visitor IDs or personal data.

FINISH WITH
Is it live: yes or no. Then the merge commit, test numbers, each live check, anything you could not check, and any test visitors left. Remind me to send my weekly limit and 5-hour limit.

---

Finish the release of PR #22. Use GPT-6.1 Terra with Medium effort, no Fast mode, no subagents. Keep replies short. Work through every step without stopping between them.

THE BLOCKER IS SETTLED
You do not need a Supabase login or a check of the OpenRouter secrets. The website is built with the AI off, so it never calls report-chat. I accept releasing without that check. Record it as not checked. Do not send report-chat any text, so no AI call can happen.

ALREADY DONE, DO NOT REPEAT
The migration is applied. The 14 hosted tests passed. A separate check of f996377 passed lint, type check, build, 141 unit, 20 Deno and 18 Playwright tests. Do not ask for another Codex review.

I APPROVE ONLY THESE STEPS, IN THIS ORDER
Use only Supabase project kwqlvrvnsngevoluqqud (Mumbai). Confirm the project before each change.
1. Check that PR #22 is open, f996377 is its latest commit, CI is green, and the two rollback files still exist outside Git. If CI failed, fix the real cause, push and wait for green.
2. Deploy project-action and public-data again from the latest PR commit, with JWT verification off for these two, because the code checks visitors itself. Compare the live source of all three functions with that commit. Redeploy report-chat only if its source differs.
3. Check quickly that project-action and report-chat give 401 without a token and that public-data gives 404 for a made-up link. Do not run the hosted tests again.
4. Merge PR #22 straight away. Agency desk errors on the old website for a few minutes are expected.
5. When Cloudflare has published the merge commit, test the live site at 360 px with one new demo visit, AI off:
   - a sewer report in plain words goes to DJB, then MCD gets the road by itself, and it ends as Confirmed fixed
   - a garbage report goes to MCD without the sign question
   - no "Not ours" button on any desk, and the server refuses a "refuse" action
   - DEMO07 site check: the Inspector records a broken water pipe and the job goes to DJB
   - after a made-up location, the map shows real streets
   - the shared page shows no private details
   Then reset that visit.
6. Put the records in one small documents-only PR and merge it when CI is green: this message added below the text in evidence/prompts/03b-2d-release-routing.md, the live check, phone screenshots, and short updates to supabase/README.md, docs/spec.md, PLANS.md with real times, and EVIDENCE.md. Replace the notes that say the release is paused. Remove the blank line before row 21 in EVIDENCE.md, because it breaks the table.

IF SOMETHING GOES WRONG
A check that you cannot do is not a failure. Record it as not checked and continue. Only a failing result is a failure.
Failure before the merge: put back the saved project-action and public-data, leave the migration and report-chat in place, do not merge, and tell me. Failure after the merge: do not undo anything. Tell me exactly what fails and wait.

NOT APPROVED
An OpenRouter key or model, any AI call, turning on VITE_REPORT_CHAT_ENABLED, any new migration, "supabase config push", a database reset, auth settings, any other Supabase or Cloudflare change, or any other project. Never commit keys, emails, visitor IDs or personal data.

FINISH WITH
Is it live: yes or no. Then the merge commit, each live check, anything not checked, and any test visitors left. Remind me to send my weekly and 5-hour limits.
