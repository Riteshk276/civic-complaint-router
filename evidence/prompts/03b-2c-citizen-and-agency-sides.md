GOAL
Split CitySetu (repo civic-complaint-router) into a citizen side and an agency side. A simple entry screen lets a visitor choose a side. There is no real login. The server must send each side only its own data, not just hide the rest on screen.

MODEL
I chose GPT-6.2 Sol with Medium effort, because this changes which private data leaves the server. Tell me if you can see that a different model is active. No Fast mode, no subagents. Keep replies short.

SAVE MY LIMIT
Read only AGENTS.md, code_review.md, src/frame.tsx, src/backend.ts, src/agency.tsx, src/timeline.tsx, src/project-ui.tsx, src/domain/handover.ts, src/domain/ownership.ts, the routes, project-action, public-data, the first migration and their tests. Search docs/spec.md for the parts you change. While working, run only the tests for what you changed. Run everything once at the end, then re-run only what failed. Work through all parts without stopping between them.

FIRST, READ ONLY
Check that git is clean and main contains 2c8fe95 (automatic routing). If not, stop and tell me. Tell me your plan in at most eight lines, then carry on without waiting.

I APPROVE
- one new branch from updated main and one PR, with a commit and push after each part
- local tests and a local Postgres
NOT approved: merging, any migration or function deploy, any change in Supabase or Cloudflare, running tests against the hosted project, AI calls, turning the AI on, or a new library.

PART A: ENTRY SCREEN AND ROUTES
1. "/" is the entry screen with two large choices, Citizen and Agency. Agency then asks which desk: MCD, DJB, PWD or Inspector. Never ask for a name, password, phone number or email. Say: "This is a demo with made-up data. There is no real login."
2. Citizen routes: /citizen (report), /citizen/reports, /citizen/reports/<project id>, /citizen/closures. Menu: Report, My reports, Closures. My reports lists the visitor's own reports first, then the eight samples marked Sample.
3. Agency routes: /agency/<desk>, /agency/<desk>/jobs/<job id>, /agency/<desk>/closures. The desk is mcd, djb, pwd or inspector. Any other desk shows Page not found. Menu: Desk, Closures.
4. Remove "View as" and its Public option. A "Switch side" link in the header returns to "/". Demo date and Reset demo stay in Demo settings on the entry screen and both sides. Switching keeps the demo date and all demo data.
5. Remember the side and desk in sessionStorage, for that tab only. Opening the other side, another desk, or a side address with nothing chosen leads to the entry screen and requests no data.
6. /shared/<token> stays public and read-only, with no entry screen or menu. Redirect /projects, /projects/<id>, /closures and /agency: the first three to their citizen address, /agency to the entry screen.
7. Do not create an anonymous visitor until a side is chosen.

PART B: EACH SIDE GETS ONLY ITS OWN DATA
Write failing tests first. Build each view with plain functions in src/domain from a fixed list of allowed fields. Never copy a whole record and delete fields from it.
1. Citizen view: the visitor's reports with their own words, photo, exact pin and answers; the routing result; the public timeline; the photo and checklist of work that passed its check; the share link. Never staff names, contact codes, notes typed by an agency or the Inspector, or proof that has not passed.
2. Agency view: only that desk's jobs. Each has the problem type, confirmed facts, road, stage, due date, reason it was sent, its own staff member and escalation contact, its own notes and proof, and the public steps so far. While the job is offered, accepted, in progress, submitted or sent back, add the exact pin and the report photo, because the crew must find the place. For waiting and done jobs give only the approximate location. Never the citizen's original words, the share link, or another agency's staff, notes or proof.
3. Inspector view: only site checks (including old joint inspections), proof waiting for a check, and jobs that need a road type. Each has the problem type, confirmed facts, possible agencies, exact pin, report photo, and the note and proof being checked. Never the citizen's original words or the share link.
4. The desk now works out its buttons from the full history in the browser. The server must do this instead and send the allowed actions with each job. All views use the demo date sent by the browser, checked as it is today.
5. "Not fixed": the citizen's reason goes to the agency that gets the job back and to the Inspector. The form says so and asks people not to type names or phone numbers. The server removes phone numbers and emails with the existing cleaner before showing it.
6. Serve the views from an Edge Function that checks the visitor's token. A project or job that is not on that side gives the same "not found" answer as one that does not exist. Photos come back as short-lived signed links, only when the view includes them.
7. Replies to an action or a new report contain only that side's view, plus the next public step, such as "Now offered to MCD". Today they return the full state. Reject a citizen action sent by an agency, an agency action sent by a citizen, and any action on another desk's job.
8. When the screens use these views, add a new migration that removes the browser's direct read access to projects, reports, events, ai_usage and the photo folder. Keep Row Level Security on. Never edit an old migration.

PART C: ONE SMALL ROUTING FIX
Garbage and construction debris always go to MCD, with ownership unconfirmed, even if the report or the Inspector mentions a sign from another agency. Today a garbage report with a DJB sign goes to DJB. Places outside coverage stay outside. Change no other routing, handover or AI rule, no eval answers, and do not open holdout cases.

TESTS MUST PROVE
- Put a unique marker word in every private field. Check the complete server reply for the citizen, each agency, the Inspector and the shared page. Fail if a marker appears where it does not belong.
- A visitor cannot read another visitor's data on either side.
- After the migration, a direct browser read of each private table and the photo folder is refused (local Postgres).
- In the browser, the wrong side's address leads to the entry screen and requests no private data.
- One complete story works using Switch side: the citizen reports, DJB repairs, the Inspector passes it, MCD gets the road job by itself, the Inspector passes it, and the citizen confirms.
- The demo date survives switching, and Reset demo works on both sides.
Update scripts/database.live.mjs for the new access rules and keep its check that a "refuse" action is rejected. Do not run it.

BE HONEST ABOUT THE LIMIT
This separates the data, but it is not real security. With no login, anyone trying the demo can open both sides of their own copy. Write this in docs/spec.md, docs/decisions.md and the README. Never call it a secure login. Real use would need verified agency accounts.

FINISH
Run lint, type check, unit, Deno, Playwright and local Postgres tests and the build. Look at the entry screen and each side at 360 px. Keep the current look, because a separate design prompt comes later. Open the PR, comment "@codex review" once, fix real problems, and stop. Do not merge.

RECORD
Save this message as evidence/prompts/03b-2c-citizen-and-agency-sides.md. Make short updates to AGENTS.md, code_review.md, docs/spec.md, docs/decisions.md (my decision, 23 December 2026), docs/test-plan.md, prompts.md, PLANS.md with real times, and EVIDENCE.md with the log-evidence skill. Save three or four phone screenshots. Never commit keys, emails or personal data.

A check that you cannot do is not a failure. Record it as not checked and continue. If my limit runs low, push the current part and tell me what is left.

FINISH WITH
The PR link, test numbers and what you could not check. Then list the live steps in a safe order: deploy the functions, merge and check the new site, and only then apply the migration, because the old site still reads directly. Wait for me before any of them. Remind me to send my weekly and 5-hour limits.

If my 5-hour limit is running low, commit and push the finished part, then stop and tell me what is left.
