# Gemini-first user instructions

## Message 1

Make Google Gemini's free API the first AI for CitySetu (repo civic-complaint-router), keep OpenRouter as the automatic backup, test it on the live project, and turn the AI on if it passes. I picked GPT-6.1 Terra with Medium effort in the Codex menu. If you cannot see which model is active, write "chosen by Ritesh, not verified by Codex" and carry on. No Fast mode, no subagents. Keep replies short. Work through every step without stopping between them.

MY DECISION, 24 DECEMBER 2026
Gemini first, because it is free. OpenRouter with Qwen is the backup when Gemini does not answer. If both fail, the app's word matching takes over, as it does today. I accept that Google uses the words sent on its free service to improve its products. The AI only suggests the problem type. Fixed rules still choose the agency. No photo reading.

THE KEYS
I put GEMINI_API_KEY in the Supabase Edge Function secrets. OPENROUTER_API_KEY and OPENROUTER_MODEL (qwen/qwen4-35b-a3b) may be missing. That is fine: Gemini goes live without the backup. Never ask for a key, print it or save it.

FIRST, UPDATE LOCAL MAIN
Run git status and git fetch origin. If there is uncommitted work, leave it alone, tell me and stop. If PR #25 is still open, I approve merging it first if its CI is green and its head is 1111f819c4f4a636e5d59bafd25f37a295db1340. Then switch to main and run "git merge --ff-only origin/main". Being behind GitHub is normal and is not a reason to stop. Never reset, rebase or force push. For every merge, get the full 40-character hash with "git rev-parse". GitHub refuses short ones.

SAVE MY LIMIT
Read only AGENTS.md, the report-chat function and its tests, src/report-sort.ts, sortReport in src/backend.ts, src/report.tsx, tests/report-chat.spec.ts, scripts/report-sort-score.ts, and the AI parts of docs/spec.md. While you work, run only the tests for what you changed. Run everything once at the end.

PART A: BUILD IT IN ONE PR, AI STILL OFF
1. Check Google's current official docs first: gemini-3.5-flash-lite is still free, the Interactions API request and reply format, structured output, and the lowest thinking level. If that model is no longer free, stop and tell me. Never switch to a paid one.
2. Add supabase/functions/report-chat/gemini.ts. Use plain fetch, the key in the x-goog-api-key header, model gemini-3.5-flash-lite, store set to false, the lowest thinking level, the default temperature, a small output limit, and the same instruction and answer schema as OpenRouter. Send only the cleaned words from reportWords. Move the shared instruction and schema to one place.
3. Check the answer with the existing readReportSuggestion. Move to OpenRouter when Gemini has no key, returns an error or a limit message (429), takes longer than 4 seconds, blocks the text, or gives an answer that fails the check. A valid "not sure" is a real answer, so do not ask the second service. OpenRouter keeps its zero data retention, price caps and settings unchanged. Raise the total time limit from 6 to 8 seconds. One report uses one of the visitor's 20 daily requests, even if both services are tried. Never retry the same service.
4. Each report makes one AI request, before the questions start, and it holds all the cleaned words. The backup must get exactly the same words. The citizen's later answers stay in the app and do not depend on which AI answered.
5. Add an optional server setting AI_PROVIDERS, a list in order. The default is "gemini,openrouter". It lets us switch one service off without a new release. Send the name of the service that answered in a response header, X-Sort-Provider. Log only the service name and a short code, never words, keys or visitor IDs.
6. Google's free terms say users must be 18 or over, no personal information, and no free use for people in the EEA, Switzerland or the UK. On the report screen, when the AI switch is on, show this notice: "If you ask for an AI suggestion, we send up to 500 characters of your words to Google Gemini. If it does not answer, we send them to OpenRouter. Google may use them to improve its products, and people at Google may read them. We remove email addresses and phone numbers. Do not type names, addresses or other private details."
   Under it, an unticked box: "I am 18 or older, and I am not in the EEA, Switzerland or the UK." When it is ticked, the main button is "Ask AI to suggest a type". When it is not, the button is "Continue", uses word matching and sends nothing. Remember the tick for this tab only. The browser sends the tick with the words, and the server refuses to call any AI without it.
7. Write failing tests first with fake replies for: Gemini answers; Gemini error, 429, timeout, blocked text, bad answer and missing key each move to OpenRouter with the same words; both fail; no tick means no AI call; AI_PROVIDERS; one daily request used; no words in the logs; and the box on a 360 px screen. No real AI calls in tests or CI.
8. Correct README.md, AGENTS.md, docs/spec.md, docs/decisions.md (my decision above) and supabase/README.md. Say plainly that the box is the visitor's own statement and is not checked. Run lint, type check, unit, Deno, Playwright tests and the build. Open the PR, comment "@codex review" once and fix real problems.

PART B: TEST IT LIVE. I APPROVE ONLY THESE LIVE STEPS, IN THIS ORDER
Use only Supabase project kwqlvrvnsngevoluqqud (Mumbai), with the same connection as the last release.
1. When CI is green, save the live report-chat source outside Git, then deploy report-chat from the PR commit, with JWT verification off, because the code checks visitors itself. The website does not call it yet, so visitors notice nothing.
2. Create one anonymous test visitor and send case A01 from evals/agent-cases.json. If Gemini did not answer, read the log code. If GEMINI_API_KEY is missing or refused, leave the PR open and the AI off, and tell me what to change.
3. Write scripts/check-live-sort.ts. It sends the other cases with text to the live function, one every five seconds, and scores all 19 with scripts/report-sort-score.ts. A15 is empty, so it is never sent. Save the case, service, returned type, pass or fail, and time in evidence/results/03b-3-live-sort.json, with no visitor IDs or tokens. Send at most 40 requests in this whole task, and use a second test visitor if one runs out.
4. It passes if at least 15 of 19 are right, A17 and A18 are both right, Gemini gave at least 15 of the answers, and at most three timed out. Never change an expected answer, the scoring or the pass mark.
5. Test the backup: set AI_PROVIDERS to "openrouter", send five cases, then remove the setting again and check that Gemini answers. If the OpenRouter key is missing or you cannot change that setting, record the backup as not checked live and carry on.

PART C: TURN IT ON
1. If Part B passed, set VITE_REPORT_CHAT_ENABLED=true in .env.production in the same PR, add the script and results, wait for green CI and merge.
2. When Cloudflare has published it, test the live site at 360 px with one new demo visit and made-up words:
   - an English and a Hindi report each show "Suggested by AI" with a sensible type
   - with a made-up email address and phone number in the text, the request to report-chat contains neither
   - without the tick, and with "Choose the type myself", nothing is sent to report-chat
   - finish one sewer report. It says "Sorted by AI, sent by fixed rules" and goes to DJB
   Reset that visit and delete only the test visitors you created.
3. Put the records in one small documents-only PR and merge it when CI is green: this message as evidence/prompts/03b-3-gemini-first.md, the live check, two phone screenshots, prompts.md, PLANS.md with real times, and EVIDENCE.md with the log-evidence skill. Record the misses too.

IF SOMETHING GOES WRONG
A check that you cannot do is not a failure. Record it as not checked and continue. Only a failing result is a failure.
- Part B fails: put back the saved report-chat, keep the AI off, leave the PR open with the results, and tell me what went wrong.
- The live site has a problem because of the AI: set the switch to false through a small PR, merge it when CI is green, and tell me. Now and then falling back to word matching is normal.
- If my 5-hour limit runs low, push the finished part, finish no half step on the live project, and tell me what is left.

NOT APPROVED
A paid Gemini plan or turning on Google billing, another model, a higher price cap, more than 40 live AI requests, any migration, any other function deploy, any secret except AI_PROVIDERS, "supabase config push", auth settings, any other Supabase or Cloudflare change, or any other project. Never commit keys, emails, visitor IDs or personal data.

FINISH WITH
Is the AI on: yes or no. Does the backup work: yes, no or not checked. Then the score for each service, the misses, the slowest answer, each live check, anything not checked and any test visitors left. Remind me to send my weekly and 5-hour limits.

## Message 2

You stopped before the work was done. Nothing you reported is a blocker. The existing function calling its provider without the visitor statement is expected: Part A, item 6 of my full message above is what fixes it.

PR #25 is merged, the free model is confirmed, and I have added GEMINI_API_KEY to the Supabase secrets. Do not repeat those checks.

FIRST, THE LOCAL COMMIT
Commit ec41cb1 must reach GitHub only through the PR. If it is on local main, create the feature branch from it. Once you have confirmed that the new branch contains ec41cb1, you may point local main back to origin/main. Do not push to main directly, and do not lose the commit.

THEN CONTINUE
Do all of Part A and then Part B of my full message above, in the same order, with the same approvals, limits, pass mark and undo steps. Commit and push after each finished part.

Do not send a final message after only reading, checking or planning. Finish only when every step is done, when a test or live step fails in a way my message tells you to stop for, or when my 5-hour limit is running low. If it is running low, do not start a live step: push the finished work and tell me the exact next step.

In your final message, say why you stopped, and give the PR link, the test results, the score out of 19 and whether the AI is on.

## Message 3

Finish the Gemini step in PR #26. I picked GPT-6.1 Terra with Medium effort in the Codex menu. If you cannot see which model is active, write "chosen by Ritesh, not verified by Codex" and carry on. No Fast mode, no subagents. Keep replies short. Work through every step without stopping between them.

WHAT THE REVIEW FOUND
Stopping and restoring the old function was right. A17 and A18 failed because Gemini hit our 4-second limit, not because of a wrong answer. The other Gemini answers took 1.5 to 4.1 seconds in total, so the limit is too tight. The review of 80bebb5 also found one feature removed by mistake (item 2). Do not repeat checks that already passed, except the ones listed below.

PART A: FOUR CHANGES IN PR #26, AI STILL OFF
Check that git is clean, run git fetch origin, and work on the PR #26 branch. If GitHub's main has moved, merge origin/main into the branch. Never reset, rebase or force push.
1. Time limits: give Gemini 7 seconds and the whole request 11 seconds. The browser keeps waiting 2 seconds longer than that. Update the tests, docs/spec.md, docs/decisions.md and scripts/check-live-sort.ts, where the 3900 ms timeout mark and the 10-second wait are now too short. Log how long each service took, in milliseconds, next to its name and code, and nothing else.
2. Put back the facts the citizen already stated. In src/report.tsx, chooseType now starts with empty clues. Restore the line from main that fills them from aiSuggestion.facts. My earlier sentence about later answers was unclear: it was about the backup and never meant this. If the words say "colony road", the app must not ask for the road type again. The citizen can still change it, and fixed rules still choose the agency. Restore the three browser tests that were changed to expect the extra question, keeping the new tick in them, and correct docs/spec.md and EVIDENCE.md.
3. Remove the line "This notice describes the default. The operator may disable either service or send your words to OpenRouter first." and its test. It confuses visitors. Keep the rest of the notice and the box.
4. In the fallback log test, check the exact log lines again, including the service name and code such as "gemini provider_429".
Do not change the instruction, the answer schema, the model, the cases, the scoring or the pass mark. A13 stays a recorded miss: its text never mentions silt, so "storm drain" is an understandable answer. Do not tune anything for it.
Run lint, type check, unit, Deno, Playwright tests and the build once. Push and wait for green CI. Do not ask for another Codex review.

PART B: ONE FULL LIVE RUN
I approve up to 24 more live AI requests, on top of the 19 already used: 19 for this run and at most 5 for the website check in Part C. Use only Supabase project kwqlvrvnsngevoluqqud (Mumbai).
1. Check that the saved copy of the old report-chat still exists outside Git. Deploy report-chat from the latest PR commit, with JWT verification off, because the code checks visitors itself.
2. With one new test visitor, run all 19 cases once, A01 included. Save the results in evidence/results/03b-3-live-sort-2.json, and also save each answer's alternatives and "sure" value. Keep the first results file unchanged as the failed run.
3. The pass mark is the same: at least 15 of 19 right, A17 and A18 both right, at least 15 answers from Gemini, and at most three timeouts. The score comes from this one run only. Do not rerun single cases or do a second full run.
4. I will add OpenRouter later. Record the backup as not checked live.

PART C: TURN IT ON, ONLY IF PART B PASSED
1. Set VITE_REPORT_CHAT_ENABLED=true in .env.production in PR #26, add the results, wait for green CI and merge it. Use the full 40-character hash from "git rev-parse".
2. When Cloudflare has published it, test the live site at 360 px with one new demo visit and made-up words:
   - an English sewer report on a colony road, with a made-up email address and phone number in the text: it shows "Suggested by AI", the request to report-chat contains neither, the app does not ask for the road type, the report says "Sorted by AI, sent by fixed rules" and it goes to DJB
   - a Hindi report shows "Suggested by AI" with a sensible type
   - without the tick, and with "Choose the type myself", nothing is sent to report-chat
   Reset that visit and delete only the test visitors you created.
3. Put the records in one small documents-only PR and merge it when CI is green: my Gemini messages, including this one, in evidence/prompts/03b-3-gemini-first.md, both live runs, the live check, two phone screenshots, prompts.md, PLANS.md with real times, and EVIDENCE.md with the log-evidence skill.

IF SOMETHING GOES WRONG
A check that you cannot do is not a failure. Record it as not checked and continue. Only a failing result is a failure.
- Part B fails: put back the saved report-chat, keep the AI off, save the results, leave the PR open, and tell me which cases failed, with the log code and time of each.
- The live site has a problem because of the AI: set the switch to false through a small PR, merge it when CI is green, and tell me. Now and then falling back to word matching is normal.
- If my 5-hour limit runs low, do not start a live step. Push the finished part and tell me the exact next step.
Do not send a final message after only reading or planning.

NOT APPROVED
More than 24 new live AI requests, a paid Gemini plan or Google billing, another model, any migration, any other function deploy, any secret change, "supabase config push", auth settings, any other Supabase or Cloudflare change, or any other project. Never commit keys, emails, visitor IDs or personal data.

FINISH WITH
Is the AI on: yes or no. Then the score out of 19, the misses, the slowest answer, the results for A17 and A18, each live check, anything not checked and any test visitors left. Remind me to send my weekly and 5-hour limits.
