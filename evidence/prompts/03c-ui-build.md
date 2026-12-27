I approve your design with the changes below. Build it now in the app. Start from 0ff269609bb63e65d9885cf4f72bccfb47b5a2d6 on stage-3c-ui. Check git status first. Never reset, rebase or force push.

MODEL
I picked GPT-6.1 Terra with Medium effort for this build. Write "chosen by Ritesh, not verified by Codex". No Fast mode, no subagents. Short replies.

CHANGE THESE THINGS. Choose the solutions yourself and update docs/design.md first.
1. Remove Closures from every menu, on both sides. Do not delete the page or its code.
2. Show the main feature clearly: one report with linked jobs for two agencies, in order. The citizen's report, "Report saved" and the desks must show which agency works now, which one waits and why.
3. Keep every question, answer, button and privacy line that the live app has now, also "No, that is not it", "Place the pin myself" and the photo step. The app wins over the mockups.
4. My desk groups: Offered, Active, Waiting, Late and Done, side by side, each job in one group only. The Inspector gets groups that fit site checks and proof checks. Late jobs must be easy to notice. Long groups stay short, with "See all".
5. "Report saved" shows what was reported, who has it now and what happens next.
6. On a computer, use the space better: larger text and content, no big empty areas, still calm and simple.
7. Give the app one memorable idea that comes from the name and logo (setu means bridge), for example in how a job moves between agencies. Keep it subtle.

BUILD ORDER. The whole app must work after each step. After each: tests for what changed, type check, build, commit, push.
1. Logo, colours, type, shared header, menus and buttons. Then open a draft PR.
2. The report steps and "Report saved".
3. My reports and the citizen's opened report.
4. My desk, the opened job and the Inspector's checks.
5. Entry screen, shared public page, empty, loading and error states.
6. Let ui-check also open the real app screens with the test backend. Run it at both sizes, fix what it finds and run it once more. Then the full test run, lint and build once.

RULES
- Change how it looks and reads, not what it does. No change to src/domain, src/backend.ts, data or supabase. If you need one, stop and tell me.
- Do not weaken or delete a test to make it pass. Update a test only when a label or place on the screen changed.
- Every screen works with the keyboard, at 360 px, and with Hindi text.
- Use an existing package or none. If you need a new one, ask me.
- Save this message in evidence/prompts/ and update prompts.md, PLANS.md and EVIDENCE.md at the end. Before and after screenshots go in evidence/screenshots/.
- If you can see less than 5% of my 5-hour limit, finish and push the part you are on, then stop. When I write "continue", carry on from there.

NOT APPROVED
Merging, any deploy or migration, live AI calls, test visits on the live site, .env files, or deleting anything outside your own mockups.

FINISH WITH
PR link, full head hash, which steps are done, how you solved changes 1 to 7, test numbers, what ui-check found, anything not checked, my limits, and screenshots of the real app at both sizes.
