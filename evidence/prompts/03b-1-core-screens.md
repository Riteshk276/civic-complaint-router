GOAL
Build the core screens of civic-complaint-router (Stage 3B, part 1) on the finished rules and the live Supabase backend. At the end, one complaint must work from report to "Fixed" on a phone, without AI.

MODEL
I chose GPT-6.2 Sol with Medium effort: the rules are finished, but this is the base every later screen uses. The repo default is Terra. Tell me if you can see that a different model is active. No Fast mode, no subagents. Keep replies short.

READ FIRST
AGENTS.md, docs/spec.md, PLANS.md, src/domain, supabase/functions, data/problem-types.json. Do not use cases marked "holdout".

I APPROVE
- one branch and one PR for this work, with a commit and push after each numbered part
- adding @tanstack/react-router, @tanstack/router-plugin, leaflet with its types, and @playwright/test. Ask before adding anything else
- up to 5 anonymous test visitors with made-up data in project kwqlvrvnsngevoluqqud. Reset each one when you finish
- only if a real browser is blocked by the allowed request headers (CORS): fix that list and redeploy project-action and public-data
NOT approved: merging, migrations, Supabase or Cloudflare settings, any other backend change, AI, the closure feed, or offline install. If you find a rule or backend bug, write a failing test and tell me.

BUILD IN THIS ORDER
1. Navigation and frame
- Use TanStack Router with React and Vite, file-based routes in src/routes. No TanStack Start and no server rendering. Follow https://tanstack.com/router/latest/docs/framework/react/installation/with-vite and put its plugin before the React plugin.
- Never edit src/routeTree.gen.ts by hand. Commit it, and leave it out of ESLint.
- Pages: Report (home), Projects, one project's timeline, Agency desk, Closures (a short "coming next" page), read-only shared page, and Page not found. Check project IDs and share tokens in the address before using them.
- The frame has a bottom menu, a "Demo with made-up data" label, "View as" (Citizen, MCD, DJB, PWD, Inspector, Public), the demo date, and Reset demo with a confirmation. The demo date starts at today in Asia/Kolkata and can only move forward. Say that shared links use the real date.

2. Connection to the backend
- One small typed module for all calls. Read the visitor's own rows through Supabase, and work out status with the existing functions in src/domain. Do not copy any rule into a screen.
- Sign in anonymously only when a page needs it, once, and keep the session. The shared page must never sign in. Then load the eight samples. After Reset, load them again.
- If the server answers 401 because the seven-day visit has ended, explain it and offer a fresh start.
- Make one request ID per confirmed report or action, and reuse it on every retry. Block double taps. Show clear messages for no internet, 409, 413, 415 and 429, and keep what the person typed.
- Early on, call both functions from a real browser. The hosted tests ran in Node, so they did not prove the browser headers.

3. Report
- Start with "What is wrong?" in Hindi, English or mixed words. Ask people not to type names or phone numbers. Do not mention AI yet.
- Suggest a type by matching data/problem-types.json, and show why. The person confirms it, picks one of up to two others, or chooses Something else. If nothing matches, show four picture buttons (water or sewage, road, cover, waste), then a few options. Never show one long list. Put the suggestion behind one small function, so that AI can replace it later.
- Ask at most four short questions as a simple chat, with quick replies including "I'm not sure". Ask only what the ownership rules use. If the result is Unsure, ask the one extra routing question.
- Photo is optional: preview it, shrink it and re-encode it on the phone so that hidden data is removed. Upload only when the report is confirmed. Every upload uses one of 20 places, so reuse the returned path on a retry.
- "Use my location", then a map with a pin to drag, move by keyboard or type as numbers. If location is refused or fails, open the map on Delhi. Ask for confirmation near the border. Show the OpenStreetMap credit.
- Show a summary to correct, then create the project and show agency, sub-department, reason, confidence and sources. Explain outside-Delhi and unknown-location results kindly, without inventing an agency.
- Add one ready-made sample report that needs no photo or location permission.

4. Timeline and shared page
- Show who has it now, who is next, due date, late jobs, and the full history in plain words. A transfer must look like a move with a reason, never like a closure.
- When all jobs pass, the citizen sees the proof and chooses Fixed, or Not fixed with a reason. Closed, not confirmed by the citizen must look different from Confirmed fixed.
- Share gives the read-only link, plus a WhatsApp button that only opens a prefilled message. The shared page and View as Public use the public projection only.

5. Agency desk
- Group jobs as offered, active, waiting and late for the chosen agency, with the made-up staff name, post, DEMO contact code, and who a late job goes up to.
- Agencies can accept, start, submit proof, or say "Not ours" with a reason and the right agency. There is no close button. Proof can use the sample picture only on the eight sample projects; other projects need an uploaded photo.
- The inspector can pass, send back with a reason, settle a joint inspection, and name a missing road owner. After a pass, show which job opened next and for which agency.

DESIGN
Plain and calm, checked at 360 px first. Large buttons, short words, one main action per screen, visible keyboard focus, real labels, and never colour alone for a status. No government logos or anything that looks official.

CHECKS
- Write tests first for the type suggestion, request ID reuse, expired visits and demo date.
- Add Playwright phone-size tests with a fake backend, so that CI never creates visitors: report with location refused; DEMO01 through "Not ours", both agencies, both checks and Fixed; a shared page without sign-in; refresh on a deep link; a double tap on an action. Add them to CI, along with the existing Deno tests.
- Then run one full complaint against the real backend in a real browser at 360 px, and open its shared link in a clean browser.
- Lint, type check, tests and build pass. Search the built site for secret keys. Never commit keys, emails or personal data.

RECORD
Save this message as evidence/prompts/03b-1-core-screens.md and phone-size screenshots of each screen in evidence/screenshots. Correct old lines in AGENTS.md and docs/spec.md that say no app or database exists, and add TanStack Router to the stack. Update prompts.md, PLANS.md with real start and end times, docs/decisions.md, and EVIDENCE.md with the log-evidence skill.

IF MY LIMIT RUNS LOW
Finish and push the current part, then tell me what is done and what is left.

FINISH WITH
The PR link, the Cloudflare preview link if there is one, what works, test numbers, what you could not check, and anything missing from this list. Comment "@codex review" on the PR, fix real problems, and wait for me before merging. Remind me to send my weekly limit.
