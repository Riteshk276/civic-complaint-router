Settle the two review findings on PR #39 as below, then continue the release from part 1 of my release message in this chat. Do all of it without stopping between the steps. Keep GPT-6.1 Terra, Medium.

A. DRAFT WORDS AFTER AN EXPIRED VISIT: FIX NOW
A separate check reproduced this in a browser with the test backend: words typed in the first visit were still in the report field after "Start a fresh visit" on My reports.
Expected: when a fresh visit replaces an expired one, the saved draft is gone, from every place that offers "Start a fresh visit". Words that are still open on the screen in front of the person may stay there. Navigation and reload in the same visit keep the draft, as now. Choose the solution yourself, in the website only.
First add a browser test that fails: expired visit, type words in Report, open My reports, "Start a fresh visit", open Report. The field must be empty. Then fix it.

B. SEPARATE LOCATIONS CAN STILL BE LINKED: DO NOT CHANGE, RECORD IT
Do not change src/report-intake.ts. The rule that is live today does the same with this sentence, so PR #39 makes nothing worse. The citizen must first confirm both parts, and without a clear road type the report goes to the Inspector.
Add to "Known limits" in PLANS.md: a sewer or pipe under one road and damage on another road can still be suggested as one linked problem, for example "An overflowing sewer is beneath the road near the school. The road by our house is cracked." The citizen can answer "No, that is not it".
Correct evidence/results/06-review.md, so that it says that the linked-pair fault is fixed for the tested cases and that this limit remains.

C. FINISH THE PR
Commit and push to stage-8-final-check. Answer both review comments: A with the fix commit, B with the reason above. Run lint, type check, unit tests, the build and the browser tests for drafts, reset and fresh visits. Re-run only what failed. Wait for green GitHub checks. The full hash is now NEW HEAD. Do not ask for another Codex review and do not wait for one.

D. CONTINUE THE RELEASE
Do part 1, part 2 and part 3 of my release message with this NEW HEAD. My approval for its steps still applies. Your backup of project-action from before is still good if the live function has not changed since. Only src/report-intake.ts should differ from it, as before.
Add one live check to visit 1: type words in Report, open My reports, come back, and the words are still there. After Reset demo they are gone.
Save this message word for word as evidence/prompts/07-2-continue-release.md, together with the release records.

WHAT STOPS THE RELEASE
Stop before the merge only for one of these, and only if you have seen it happen twice, or a test shows it:
- private words, photos, notes or an exact pin visible to another visit, on the wrong desk or on the shared page
- a saved report or action is lost
- a key, token or personal detail in the repo
- the app doesn't open, or a report can't be saved
- the deployed project-action differs from NEW HEAD, or gives something other than 401 without a token
- red GitHub checks that a second run does not turn green
Everything else is recorded in PLANS.md and does not stop the release: wording, layout, a sentence that is sorted in a less good way, rare cases, known limits, and review findings that you only found by reading the code. A new review comment on this PR follows the same rule.
A check that you cannot do is not a failure. Record it as not checked and continue. If something stops the release after project-action is deployed and before the merge, put back the saved function first. After the merge put nothing back.

FINISH WITH
Is it live: yes or no. Both full merge hashes, the table of live checks, every fault with its steps, anything not checked, any visit that is not reset, and my weekly and 5-hour limits.
