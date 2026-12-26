# Stage 3F sorting request

Attachment: sorting-knowledge.md.

GOAL
CitySetu (repo civic-complaint-router): the citizen only describes a problem and answers up to three easy questions. They never pick a problem type or an agency. The app gets a much bigger sorting knowledge file, so the right agency is hard to miss.

MODEL
I picked GPT-6.2 Sol with Medium effort in the Codex menu. If you cannot see which model is active, write "chosen by Ritesh, not verified by Codex" and carry on. No Fast mode, no subagents. Keep replies short.

SYNC FIRST: MAIN WAS CORRECTED ON GITHUB
Seven commits of the Gemini work on 24 December carried the wrong author address, ritesh@users.noreply.github.com, so GitHub credited a stranger. I had this corrected outside Codex, directly on GitHub. Main was force pushed once, from OLD = 64ddf94aafce53cfda5d1daaecbdbec3cd0fd731 to NEW = c700e548f9fe40c27b528d00679be0250064abba. Files, messages and dates are the same. Only author details and 21 commit ids changed. Do not correct it again. Sync this computer:
1. Run git status in every folder that git worktree list shows. If there is uncommitted work, leave it alone, tell me and stop.
2. Save all branches with git bundle create in a file outside the repo, and never commit it. Note any local commits that git log --oneline --branches --not --remotes shows.
3. Run git fetch origin without prune, and git fetch origin OLD if you do not have that commit. Go on only if origin/main is NEW, git diff OLD NEW is empty, and local main is OLD or an ancestor of it. If not, stop and tell me.
4. Switch to main and run git reset --keep origin/main. This is the only reset allowed. Never force push, and never merge or rebase an old local branch: that brings the wrong commits back. Leave noted commits on their branches and tell me about them.
5. For this repo only, set git config user.name to Riteshk276 and user.email to 89644915+Riteshk276@users.noreply.github.com. If you can see where the wrong address came from, tell me in one line. Never print a private email.
6. I approve deleting four merged branches on GitHub that still hold the old commits: feat/gemini-first, docs/gemini-release-record, stage-3e-delhi-rules, docs/stage-3e-release. Delete nothing else.
If another PR is open, stop and tell me.
I attached sorting-knowledge.md: the problem types, clues, sources, questions and edge cases to build from.

SAVE MY LIMIT
Read only AGENTS.md, src/suggest.ts, src/report-sort.ts, src/report.tsx, src/frame.tsx, src/domain/ownership.ts, the parts of src/domain/handover.ts and supabase/functions/project-action/input.ts that check problem types and answers, supabase/functions/report-chat (handler.ts, suggestion.ts), data/problem-types.json, data/demo-staff.json and the tests you change. While you work, run only the tests for what you changed. Do the steps in order. Each must leave the app working. After each: its tests, type check, build, commit, push. If you can see my limits, do not start a new step with less than 4% of the week or 15% of the 5-hour limit left.

I APPROVE
One branch, stage-3f-sorting, and one PR. NOT approved: merging, any deploy or migration, live AI calls or test visitors, new packages, .env files, Cloudflare. If a step seems to need a database change, stop and tell me.

RULES THAT STAY
AI reads words and picks out clues. Fixed rules choose the questions, the agency and the jobs. Cover shape or position never decides the agency. Old projects replay as before. Every ownership rule has a source or says "unverified".

STEP 1: ONE KNOWLEDGE FILE
1. Add data/sorting-knowledge.json. The word matching, the question screen, findAgency's sources and the tests all read it. It has: types; clues with their values; situations (which words and clues together point to which type, plus words that rule it out); ownership rules (type and clue to agency, source link, source date, strength); and questions.
2. Add the six new types and the "not handled here" list from the attachment: names in English and Hindi, desk, fictional staff who can do them, and one repair job each. No new agencies.
3. Write the everyday words yourself: for each type at least 15 ways to say it, across Hindi, Hinglish and English, with common spelling variants. Handle "not", "nahi", "theek hai" and "pehle", so "the sewer is fine but garbage is not collected" gives garbage.
4. Do not put the word lists in the AI instruction. Keep that instruction short, so the free service stays fast.
5. Fix these gaps found in the review of the Delhi rules, for new projects only. Write a failing case in src/domain/delhi-cases.test.ts first:
   - Waterlogging with an unknown source: DJB is missing from the candidates, although it may be sewage or a pipe. Use DJB and the road's agency, or DJB, MCD and PWD when the road is unknown.
   - Cover and silt on an unknown road: MCD is assumed. Use DJB, MCD and PWD.
   - A site check must accept two or three candidate agencies. Today three would leave the report with nobody.
   - A sign can choose only between the agencies that the rules allow for that problem. Today a sign saying DJB sends a rain drain to DJB, and a sign saying PWD sends a sewer to PWD. If the sign disagrees, follow the rule, show "Ownership unconfirmed" and keep the sign as a recorded fact.
   - Damaged road with a clear PWD or colony answer: use the July 2025 High Court order, paragraph 7, as a medium source and show Likely, like the drain rules. Say that it describes one place.
   - Sewer: name the DJB complaint page as a second source beside the court order.
   - data/problem-types.json still asks for the cover's shape and lists agencies that the rules never choose, such as DJB for a dug-up road and MCD for a sewer. Remove what the new knowledge file replaces, so that there is one list.

STEP 2: THE AI PICKS OUT CLUES
1. Same single AI call, same timeouts, limits and fallback. Update its type list and facts with the clues in the attachment. Raise the fact limit to 6. Keep the exact-quote check for every clue and drop any clue whose quote does not support it.
2. For connected_parts, the quote also needs a joining word (joined, connected, linked, both full, juda, jude, जुड़ा, जुड़े, dono, दोनों), and the report must name two parts. A denied connection does not count. Add this line to the instruction: "Keep each detail with the place the complaint gives it; never spread it to another place."
3. Compare the AI's type with the word matching. If both are clear and would go to different agencies, treat the type as unsure and ask. Never choose silently.

STEP 3: THE QUESTIONS
1. Fixed rules pick from the tested questions in the attachment. The AI never writes a question. One pure function, nextReportQuestion(clues), returns the next question or none. It works the same with AI, with word matching only, and offline.
2. Ask only if different answers could change the agency or send the report to the inspector. Skip what the citizen already said. Ask one at a time, three at most, in the order given. Questions about an outside area or a missing pin are separate and stay as they are.
3. Each screen: "Question 1 of up to 3", the question, large answer buttons, "I'm not sure" and "Back". Never show a type name or an agency as a choice, except where the attachment does.
4. Then show "What we understood" in one plain sentence, with "Suggested by AI" when AI chose it, and "Yes, that is right" and "No, that is not it". "No" clears the suggestion and starts at the question "What can you see?". A second "No" sends it to the inspector.
5. Still unclear after that: the inspector gets a site check with no type and no agency, but only with a confirmed pin inside Delhi, at least two real words and a photo. Otherwise keep the report, ask for what is missing and send nothing. The inspector records what is there, and the rules pick the agency. This needs a site check whose type is still unknown.
6. Clear linked jobs open without an inspector, in the fixed order below, only when all of these are true: the citizen confirmed both parts, by tapping "Both" or "Yes, that is right"; every part has one agency under the rules; the road type came from PWD or colony, not from main_road or inner_road; and nothing disagrees. The server works this out again from the answers and never trusts a list of jobs from the browser. Only these pairs count as clear:
   - dirty water from the side drain and the middle cover: sewer, then rain drain
   - a leaking pipe with a broken or sunk road above it: pipe, then road
   - an overflowing sewer with a broken or sunk road above it: sewer, then road
   Everything else with connected or several parts goes to the inspector, who decides the parts and the order. AI never opens a job: it only reads the words that the citizen then confirms.
7. A PWD road known only from "a big main road", or a colony road known only from "a small road inside a colony", is a clue. Offer the job as "Ownership unconfirmed".

STEP 4: A SIMPLER REPORT SCREEN
1. Start screen: "What is wrong?", the hint "Use simple words to explain your problem.", the box, one main button "Continue" and "Try a sample report". Remove the language hint, the AI paragraph, the tick box, "Choose the type myself" and every type list and tile, also in Edit. Edit can still change the words and the answers. Keep the line above Confirm report about what the agency sees, and add no other notice.
2. Keep removing email addresses and phone numbers before AI. In report-chat, remove only the aiConsent requirement and stop sending that field. In README.md say plainly that the words go to Google's free Gemini service, that people there may read them, and that the app is meant for adults in India and shows no notice of this on screen. Replace the whole "AI sorting branch" section: it says that AI is off and that a tick box is needed, but AI is on in the live site.
3. Remove the Demo settings header and its date input, and the line "Shared links use the real date in Delhi." Keep the code that reads a saved demo date, so older visits work and tests can set one in localStorage. Put a small "Reset demo" link at the bottom of the entry screen, My reports and the desk. Add a test that a new visit shows a late sample job on today's real date.

TESTS
Use practice sentences that you write, in data or test files marked "practice". Test every ownership rule, every question and every answer. For each combination of clues, check that there are at most three questions and that the result is one agency, the inspector, outside coverage or "not handled here", never a crash or a silent guess. Test AI off, AI slow, AI unsure, AI and words disagreeing, two problems in one report, and two "No" answers. One phone browser test at 360 px: the two-covers report from words to two linked jobs. Also test the same report with the road type not sure: it goes to the inspector. Update tests that expect the type list, the tick box or the date input, and never remove a check. At the end run lint, type check, unit, Deno and Playwright tests and the build once, then re-run only what failed.
I will send you a sealed exam after this PR is pushed. Do not ask for it, look for it or guess it.

FINISH, EVEN IF YOU STOP EARLY
Record the author correction in its own small commit: in AGENTS.md, replace "Use a GitHub noreply commit address" with the exact name and address above, to be checked before the first commit of every session. Add evidence/results/author-fix.md with what was wrong, that it was corrected outside Codex, and a table of old and new ids, made by pairing git rev-list --reverse --topo-order df307ed7e5074ece3b6608175346166b2393cb26..OLD with the same list for NEW. Say that older evidence keeps the old ids. Do not name the other account's owner.
Update AGENTS.md, docs/spec.md, docs/ownership-research.md, docs/decisions.md and docs/test-plan.md. In docs/spec.md and AGENTS.md, replace the old lines that say AI is off by default, that no evaluation has run, that the visitor ticks a statement or that type tiles are shown. Save this message as evidence/prompts/03f-sorting.md and update prompts.md, PLANS.md with real times, and EVIDENCE.md with the log-evidence skill. Never commit private data or keys. Do not comment "@codex review". Do not merge.
Reply with the PR link, its full 40-character head hash, which steps are finished, test numbers, anything not checked, and my weekly and 5-hour limits if you can see them.

## Sync clarification

Ignore untracked node_modules entries, including links, in worktree status checks. Leave /private/tmp/citysetu-pr24-release untouched. Any other changes still block sync. Leave branches checked out elsewhere alone. If usage limits are unavailable, finish and push Step 1, then stop before Step 2.
