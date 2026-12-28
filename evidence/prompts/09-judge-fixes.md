Work in the civic-complaint-router repository, in a new chat. Ritesh chose GPT-6.1 Terra, Medium, in the menu. Record it as "chosen by Ritesh, not verified by Codex" and do not stop to check it. No Fast mode, no subagents.

The project is submitted to a contest this evening. A full test found no serious fault. Fix only the four items below. Do not change any other behaviour, text, test expectation or file. Anything else you notice: list it in your report and leave it.

START
- Fetch, then bring local main up to date with git merge --ff-only. Never reset, rebase or force push. If the working tree has uncommitted work, stop and tell me.
- main should be at e365e5ae3f77fbe5d346ae3d594791ca807dd149 or later.
- Create the branch submission-polish. Commit as Riteshk276 with the address in AGENTS.md.

ITEM 1. The first screen does not say what the project is for
Where: the entry page, src/routes/index.tsx.
See it: open https://civic-complaint-router.riteshk27637.workers.dev in a new private window. The screen says "Choose a side" and "Follow a street repair from the first report to the final check."
Fault: a stranger cannot tell that this is about Delhi, or that the app works out which agency must fix the problem. That is the main idea of the project.
Correct: within a few seconds, before pressing anything, a stranger can read that
  - this is for street problems in Delhi,
  - the citizen only describes the problem, and CitySetu works out which agency should handle it (MCD, DJB or PWD),
  - the repair is followed until the citizen confirms it.
Use one or two short, simple sentences. Keep the "Choose a side" heading, the made-up data and "not a government service" lines, both buttons and their names, and the agency desk step as they are. Do not claim real agency links, a real service, or that AI picks the agency. No new pictures, colours or libraries.
Test that proves it: a browser test that checks the new meaning (Delhi and the agencies are named on the entry page) and that the Citizen and Agency buttons are both fully visible without scrolling at 360 x 640 and at 1440 x 900, with no sideways scroll. Show that it fails before the change and passes after it.

ITEM 2. The README has no single place that shows how Codex was used
Where: README.md, near "Evidence by stage".
Fault: judges score Codex capability use, but that information is spread over 67 rows of EVIDENCE.md.
Correct: a short table, "Codex capabilities used", with one row per capability, what it was used for here, and a link to evidence that exists in this repository or on its GitHub pages. Take the rows from EVIDENCE.md, AGENTS.md, .agents/skills, the pull request reviews and the workflows. Include only what the records show was really used, for example AGENTS.md instructions, the repository's own skills, installed skills, the Supabase connector, Codex reviews on pull requests, browser checks and web research. Leave out anything without evidence.
Check: every link in the table opens or points to an existing file.

ITEM 3. The README undersells the live check
Where: README.md, "Try it in two minutes", first paragraph.
Fault: it says "The report example was saved with the test backend; the desk-to-confirmation flow was checked with a similar sewer report." Since then the live release check has completed the flow through citizen confirmation (evidence/results/07-release.md), so a judge gets a doubt that is out of date.
Correct: replace that sentence with one that says only what evidence/results/07-release.md records for the live site, and link to it. Keep the advice about made-up data, a fictional photo and a possible follow-up question. Keep the four steps unchanged.

ITEM 4. Two README tables stop before the final release
Where: README.md, "Evidence by stage" and "Models and effort".
Fault: the Ship row links only to an older release, and the model counts stop at row 64 of EVIDENCE.md.
Correct: the Ship row also links to the final release results. The counts cover every row of EVIDENCE.md, including the row you add for this session. Under the models table, add one or two sentences that describe the pattern the log shows, for example which kind of work used Sol High, Sol Medium and Terra Medium. Describe only what the rows show. Do not invent reasons.

RECORDS, in the same pull request
- Save this prompt word for word in evidence/prompts/09-judge-fixes.md and add it to prompts.md.
- Add one EVIDENCE.md row with the log-evidence skill.
- No visitor ids, tokens, signed links, email addresses or folder paths from my Mac. Do not credit any other AI tool.

CHECK
Run lint, typecheck, unit tests, the browser tests and the build once at the end. If something fails, fix the cause and rerun only what failed. Look at the entry page once at 360 x 640 and once at 1440 x 900.

RELEASE
- Push and open one pull request. No database, Edge Function, setting or key changes are part of this work.
- I approve merging this one pull request into main when both are true: all GitHub checks pass, and the changed files are only the entry page (and its own styles if needed), browser tests, README.md, EVIDENCE.md, prompts.md, PLANS.md and evidence/prompts/09-judge-fixes.md. If anything else had to change, do not merge; tell me why.
- After the merge, wait for the automatic website build and open the live entry page once to confirm the new text. Do not create a report. If you cannot open it, say "not checked"; that is not a reason to undo anything.

REPORT
Tell me in simple words: what changed for each item, the test results, the pull request link, the full commit id of main, anything not checked, and my weekly and 5-hour limits.
