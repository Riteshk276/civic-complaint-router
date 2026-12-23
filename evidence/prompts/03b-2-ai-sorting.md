GOAL
Finish and merge PR #21 of civic-complaint-router, prove that the live site works, then prepare AI sorting in a separate PR without putting it live.

MODEL
I chose GPT-6.2 Sol with Medium effort: Part 1 is small, but Part 2 handles private words, spending limits and access. The repo default is Terra. Tell me if you can see that a different model is active. No Fast mode, no subagents. Keep replies short.

READ FIRST
AGENTS.md, PLANS.md, the AI and privacy parts of docs/spec.md, PR #21, src/report.tsx, src/suggest.ts, src/location-picker.tsx, src/frame.tsx, supabase/functions and supabase/migrations. Do not use cases marked "holdout".

I APPROVE
- Part 1 on the PR #21 branch, and merging PR #21 when its checks pass
- up to 3 anonymous test visitors with made-up data in project kwqlvrvnsngevoluqqud, reset afterwards
- one new branch and PR for Part 2
NOT approved: merging the Part 2 PR, any migration or function deploy, Supabase or Cloudflare settings, any paid or live AI call, or a new library.

PART 1: FIX PR #21, THEN MERGE
Write a failing test first for items 2 and 3.
1. Connection settings. Cloudflare keeps build variables for production and for previews separately, so the preview was built without them. Save VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in a committed .env.production, and allow only that file in .gitignore. Both are public by design and are already inside the website's code. Take them from my local settings and check that the key starts with sb_publishable_. No other key may ever go in that file. Say this in a comment there and in the README.
2. Real location. "Use my location" now ignores the phone's position and shows a sample pin. I have decided that it must place the pin at the phone's position, show the accuracy, and let the person move and confirm it. Send only the confirmed pin. Before asking, explain that the exact pin stays private to this visitor, is deleted after seven days, and that a shared link shows the place to about 100 m. Keep "Place the pin myself" and "Continue without a pin". Correct AGENTS.md, docs/decisions.md and the test that expects a fictional pin: "made-up data" covers the repo, tests and screenshots, while a visitor may choose to use their own location.
3. Demo date. It can only move forward and is saved on the phone, so after one test it stays in the future even after Reset. Reset demo and a fresh visit must return it to today in Asia/Kolkata.
4. Projects list. Every card shows only a road name. Show the problem, road, status in words, who has it now, and Late when it is late. Put the visitor's own reports first. Load this without one request per project if you can.
5. Small screens. The demo controls fill almost a third of a 360 px screen on every page. Keep the "Demo with made-up data" label and "View as" visible in one compact row, and move the demo date and Reset demo into a small "Demo settings" panel. Write dates like 23 Dec 2026, and start department names with a capital letter.
6. Word matching. It finds nothing for common reports. Add everyday phrases to data/problem-types.json so that these work: "dug out sewage waste left on the road", "nali ka kachra sadak par pada hai", "gutter ka paani sadak par aa raha hai", "potholes on the main road", "sadak par gadda", "kooda nahi uthaya", "water is standing on the road after rain", "the drain is blocked", "सड़क खोद कर छोड़ दी". Treat these as test cases, and do not weaken a clear match to fit them. This stays as the backup when AI is off.
7. README. Replace the old "Stage 2 placeholder" and status text with what works now, how to run it and how to test it.
Then run lint, type check, unit, Deno and Playwright tests and the build. Search the built site for secret keys. Push, check the new preview in a real browser, and merge PR #21 with a merge commit when CI is green. After Cloudflare deploys main, open https://civic-complaint-router.riteshk27637.workers.dev at 360 px and take one report to Confirmed fixed. If the live site cannot reach Supabase, stop and tell me.

PART 2: PREPARE AI SORTING, NOT LIVE
Start a new branch from the updated main.
1. Add the report-chat Edge Function. It takes the citizen's words and returns only: one of the ten type IDs or something_else, up to two other types, a one-sentence reason in the citizen's language, and whether the text describes two problems. It never chooses an agency or a person, and never changes a job. The citizen still confirms the type, and the fixed rules still pick the desk.
2. Check the visitor the same way as project-action. Send only the words, at most 500 characters, after removing phone numbers, emails and long numbers. Never send the photo, location, visitor ID or project ID. Treat the words as data, never as instructions. Never log them.
3. Use OpenRouter from the server only, with the key in an Edge Function secret named OPENROUTER_API_KEY and the model in a separate setting. Follow the routing, privacy, price cap and structured output rules in docs/spec.md, and check them against the current OpenRouter docs. Validate every reply. On a missing key, bad reply, limit or a wait over 6 seconds, use the word matching without an error on screen.
4. Limits: 20 AI requests per visitor per day and 200 per day for the whole site, reserved in one locked database step before the call. Reset and the seven-day cleanup delete ai_usage rows, so keep the site-wide count in a separate private table with no visitor data that neither of them clears. Resetting must not give a visitor new requests on the same day.
5. Screen: before sending, say that the words go to an outside AI service, and offer "Choose the type myself". Label the result "Suggested by AI", with the reason and the other choices. If there are two problems, ask which one to report first.
6. Tests with a fake AI reply: valid Hindi and English replies, a broken reply, an unknown type, an order hidden in the citizen's words, a timeout, both limits, two requests at the same moment, and no private field in the outgoing request. Test the migration on local Postgres.
7. Write a script that runs evals/agent-cases.json against the three models in docs/spec.md and saves cases passed, Hindi cases passed, time and real cost. It must print an estimated cost first and stop above $0.25. Do not run it yet.
Open the PR, comment "@codex review", fix real problems, and stop.

RECORD
Save this message as evidence/prompts/03b-2-ai-sorting.md. Update screenshots, prompts.md, PLANS.md with real start and end times, docs/spec.md, docs/decisions.md, and EVIDENCE.md with the log-evidence skill, once for each part. Never commit secret keys, emails or personal data.

IF MY LIMIT RUNS LOW
Finish and push the current item, then tell me what is done and what is left.

FINISH WITH
Whether PR #21 is merged and the live site works, the AI PR link, test numbers, and what you could not check. List in simple words what would change in Supabase, then wait for me. Remind me to send my weekly limit.
