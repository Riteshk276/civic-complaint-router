APPLY, with four fixes first. I approve only the steps in this message.

MODEL
Stay in this chat on GPT-6.2 Sol with High effort. No Fast mode, no subagents. Keep replies short.

PART 1: FIX THESE IN PR #20 BEFORE ANYTHING GOES LIVE
The migrations have not been applied yet, so edit them in place. Write a failing test first wherever a local test is possible.
1. Server key. supabase/functions/_shared/http.ts reads SUPABASE_SERVICE_ROLE_KEY. Supabase says that legacy key works only until the end of 2026, and my app must run until at least 12 February 2027. Read the "default" key from the SUPABASE_SECRET_KEYS JSON instead, with no fallback to the old key. Check the current docs: https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys
2. Sample dates. The eight sample projects have fixed dates from 1 to 5 December, so almost all of them already show as late, and it gets worse before judging. When a visitor's samples are created, move all their dates by the same number of days, so that the newest event falls on today in Asia/Kolkata. Keep the gaps between events. Use the Asia/Kolkata date for every server default of "today", including public-data. Update the fixed day in scripts/database.live.mjs to match.
3. Share links. Sharing a project a second time replaces share_hash, so the first link stops working. Return the same link every time. The simplest way is to keep the random token in the owner's private project row and look it up there. Never return the token in public data. Reset must still end the link.
4. Limits. One anonymous visitor can create endless reports and photos. Allow at most 20 reports of their own (the eight samples do not count) and 20 stored photos per visitor, then return a clear 429 message. Enforce the report limit inside the locked database function. A retry of a report that already exists must still work at the limit.
Then run lint, type check, tests, build and the Deno check on both functions. Push, and wait for green CI. If a fix needs a bigger change than described here, stop and tell me.

PART 2: APPLY TO MY MUMBAI PROJECT ONLY
Use only project kwqlvrvnsngevoluqqud. Check the project ID before each write. I approve:
- applying the two PR #20 migrations, in order: four private tables, their access rules, the private civic-photos bucket, the database functions, the cleanup token in Vault, the pg_cron, pg_net and pgcrypto extensions, and the hourly cleanup job
- deploying project-action and public-data with JWT verification off for these two only, because the code does its own checks
- running the hosted tests, which create two anonymous test visitors with made-up data
- changing the created date of the one test visitor named in the checkpoint, running the cleanup once, then deleting the remaining test visitors and the checkpoint file
Rules:
- First confirm that the project has no app tables, no functions and no users you cannot explain. If it has, stop.
- Make sure the migration versions recorded in Supabase match the file names in the repo.
- Do not run supabase config push. Do not change auth or other project settings. Do not touch any other project.
- Never print, log or commit a key, and never ask me to paste one here. If your access is read-only or a login is missing, stop and tell me the exact steps.
- If a migration or deploy fails partway, stop, report what is live and what is not, and do not delete or reset anything without asking.

PART 3: PROVE IT
Run all 10 hosted tests, plus tests for: the same share link twice, the report limit, the photo limit, and sample dates. Also check that:
- a call to project-action with no token, with a made-up token, or with only the publishable key gets 401
- a made-up retention token gets 401
- the hourly job exists once, and its manual run returned 200
Then run the security advisor. Warnings that anonymous visitors can read their own rows are expected here. List every other warning, and do not hide or silence any.

PART 4: MERGE
If every hosted test passes, CI is green and the advisor has nothing unexplained, merge PR #20 into main with a merge commit. Otherwise leave it open and tell me why. Do not start another part.

RECORD
Save this message as evidence/prompts/03a-3c-apply.md. Save the hosted test output without keys, tokens or visitor IDs as evidence/results/03a-database-after.txt. Update supabase/README.md, docs/spec.md, docs/decisions.md, PLANS.md with real start and end times, and EVIDENCE.md. Do this before the merge.

FINISH WITH
What is live now, tests passed out of the total, the advisor result, whether PR #20 is merged, and anything you are unsure about. Remind me to send my weekly limit.
