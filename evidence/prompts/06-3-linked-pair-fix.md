GOAL
Fix the linked-pair fault that you found in your review, and four unclear texts from part 1. Keep it small. This decision replaces "leave the linked-pair rule unchanged". You may change the shared rule in src/report-intake.ts for this.

MODEL
I picked GPT-6.1 Terra with Medium effort in the menu. Write "chosen by Ritesh, not verified by Codex" and carry on. No Fast mode, no subagents. You may read any file in the repo except secrets and .env files.

START
Work on stage-8-final-check, in the same final PR if it is already open. If you are in the middle of a part, finish and commit it first. Never reset, rebase or force push.

1. LINKED JOBS WITHOUT A LINK
Now: words found anywhere in the report are enough to make two linked jobs. "Under", "above" or "over" can belong to a flyover, a kitchen sink or "over a week". "Broken" can belong to a pipe, a cover or a gate instead of the road.
Expected: the app links a pipe or sewer with road damage only if the words say that the road itself is damaged and that this damage is above or caused by that pipe or sewer. Choose the solution yourself.
First add tests that fail, then fix it. Test each sentence with all four answers to "What kind of road is it?", on the website and in the saved result.

a) One problem, so never a road repair job and never "There are two parts to the problem":
- The pipe under our street is broken and leaking.
- A broken pipe under our lane is leaking.
- Pipe is leaking in the street and water is above our ankles, near the broken gate.
- The broken manhole cover on our lane is overflowing with sewage, over 10 houses are affected.
- Dirty water is coming up from under the broken cover in our lane.

b) Two separate problems, so never linked. Treat them as the app treats two separate problems today, with "Which should we report first?":
- An overflowing sewer is near our lane. The broken road is above the railway station on a colony road.
- Sewage is overflowing in our lane. The road under the flyover is also broken.
- Pipe is leaking under my kitchen sink and the colony road is broken.
- Sewage water is overflowing for over a week and our colony road is broken.
- Sewer overflow ho raha hai gali mein. Flyover ke neeche sadak tooti hai.
- गली में सीवर उफान पर है। फ्लाईओवर के नीचे सड़क टूटी है।

c) Must stay exactly as today, linked or sent to the Inspector, depending on the road answer:
- Water pipe is leaking and the road above it has sunk
- The road has caved in over a leaking pipe on our colony road.
- A pipe under our lane is leaking and the road has sunk.
- A pipe burst under the road. The road is now broken.
- An overflowing sewer runs beneath the broken road on a colony road.
- Sewer is overflowing under the road and the road has caved in.
- Sadak ke neeche paip leak hai aur sadak dhans gayi hai.
- सड़क के नीचे पाइप लीक है और सड़क धंस गई है।

d) My own case with two covers must stay exactly as today, with every answer to "Where is the water coming out?":
- Dirty water is coming out of the square drain at the side of the road and the round manhole in the middle of the road.
- Dirty water is coming out of the side drain and the middle cover on a colony road.
- Sadak ke kinare nali aur beech mein manhole se ganda pani nikal raha hai.
- सड़क के किनारे नाली और बीच में मैनहोल से गंदा पानी निकल रहा है।

Do not match these sentences as fixed phrases. Add at least six new sentences of your own to the tests, for a, b and c. If a sentence stays unclear, prefer one question or the Inspector to a direct link. Do not change agencies, ownership rules, saved projects, the samples or the holdout cases. If the holdouts have already run, run them again after this fix and record both results.

2. CLEARER TEXTS FOR REPORTS THAT NOBODY HANDLES
Website only.
- "Awaiting routing" sounds as if an agency will still come. Show a label that says that no agency is assigned, on the result screen, opened report, My reports and shared page.
- "A stray dog bit a child in our lane." without a pin: the review screen says that a pin is needed. That is not the reason, because the demo does not handle this kind at all. Say that instead.
- A pin outside Delhi: the review screen says nothing before saving and still speaks of "the agency with the job". Say before saving that this place is outside the demo and that no agency will get the report.
- On the citizen's own pages show the one real reason: no pin, outside Delhi, or not handled. Only the shared page may keep the general sentence with possible reasons, because it does not know the exact one.

FINISH
Update evidence/results/06-review.md: finding fixed, with the tests. Save this message word for word as evidence/prompts/06-3-linked-pair-fix.md, and update prompts.md, PLANS.md and EVIDENCE.md with the log-evidence skill. Run lint, type check, unit, Deno and Playwright tests and the build once on the final code. Re-run only what failed. Then continue with what is still open from the final check.
A check that you cannot do is not a failure. Record it as not checked and continue.

NOT APPROVED
Merging, any Supabase deploy or migration, live demo visits, live AI calls, new packages, any change to keys, auth, .env files or Cloudflare settings.
The project-action function needs an update for point 1. Do not deploy it now. Write in the PR that the release must deploy project-action first and merge the website right after it.

REPLY WITH
What you changed, any sentence that still behaves differently from this list, test numbers, the full 40-character head hash, and what is still open.

ORDER
Commit and push this fix first, without the README changes. Then run the eight holdouts again on the fixed code, with the digging-agency choice for H12, and record both results. After that, finish and commit the README, picture and evidence changes that you kept locally, and make sure they describe the fix as done. Push everything to PR #39 and wait for green checks. Do not stop between these steps. If my 5-hour limit runs low, commit and push what is finished, and tell me what is left.