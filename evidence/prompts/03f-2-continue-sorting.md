# Stage 3F continuation

Here are fixes 1 to 4 in full. This replaces the missing file. Do the fixes in order, then steps 2, 3 and 4 of my first message in this chat, without waiting for me between them.

RULES
- Model: GPT-6.2 Sol, Medium, for everything. Write "chosen by Ritesh, not verified by Codex". No Fast mode, no subagents. Short replies.
- Stay on stage-3f-sorting. The pushed head is da5d801271cdfdd6957777183ea650e0ea746025 and your local evidence commit 17c2e14 on top is expected: keep it and push it with fix 1. origin/main should be c700e548f9fe40c27b528d00679be0250064abba. If anything else differs, stop and tell me. No reset, rebase or force push.
- Commit as Riteshk276 with 89644915+Riteshk276@users.noreply.github.com.
- After each fix or step: its own tests, type check, commit, push. Read only the files you need.
- A check you cannot do is not a failure: record it as not checked and continue.
- If you can see less than 5% of my weekly or 5-hour limit, finish and push the part you are on, then stop.

FIX 1: A KNOWN ANSWER IS IGNORED WHEN THE ROAD IS KNOWN (most important)
ownershipRules takes the first rule that fits, and the road rules for cover and silt stand above the more exact ones. So for new projects, a cover with sewage under it on a PWD or colony road asks again instead of going to DJB, and silt cleaned by DJB on a known road asks again instead of going to DJB. Worse, when the Inspector records either of these with a road type, the job stays at the site check with no agency.
Make the rule with the most matching facts about the asset win: cover with sewage, and silt with a known cleaner, before any road rule. Do not depend only on the order of the list: add a test that no rule in the file can be hidden by an earlier, less exact one.
Failing tests first, for road type pwd, colony, main_road, inner_road and unknown: cover with sewage gives DJB; silt gives the agency that cleaned it, for DJB, MCD and PWD. Also one through record_site by the Inspector for each: the job is offered to that agency.

FIX 2: OLD PROJECTS SHOW A NEW ANSWER
In src/domain/side-views.ts, buildCitizenView and routingReason call findAgency without legacyOwnership. Projects made before this PR keep the right jobs, but their page and desk show the new reasons and sometimes other agencies than before, for example DJB and MCD where it said DJB. Pass legacyOwnership as handover.ts does, from sortingKnowledge in the created event. Test one old project each for cover, silt, waterlogging and sewer: the citizen view and all four desk views equal what main gives. Save those expected results as a small test file.

FIX 3: "NOT" HIDES REAL COMPLAINTS
The word matching treats every "not", "no" or "nahi" near a word as "there is no problem". But "not" beside a word for something that should work or be done IS the complaint. In src/suggest.ts and the knowledge file:
- "Not" cancels a match only when it denies the thing or the fault itself: "no sewage here", "the sewer is not overflowing", "kachra nahi hai".
- "Not" with a word such as working, repaired, fixed, filled, cleaned, collected, emptied or coming means the fault is still there, in English, Hinglish and Hindi. A missing part, such as "no cover", is a fault too.
- "Was fixed" and "has been repaired" cancel only the words in their own part of the sentence. Also split at "now", "ab", "अब" when a new problem follows.
Practice cases that fail today:
- Street light is not working: street_light
- Pothole not repaired since last year: road_damage
- गड्ढा नहीं भरा गया: road_damage
- Road was not repaired after digging: road_dug
- There is no manhole cover: cover
- The bins have not been emptied for days: garbage
- Sewer is not overflowing but there is a pothole: road_damage and no sewer in the list
- The old pothole was fixed, now garbage is lying there: garbage and no road_damage in the list
These work today and must stay: The sewer is fine but garbage is not collected (garbage). The drain is not blocked (nothing). Kachra nahi hai, naali band hai (storm_drain). Pehle gadda tha, ab theek hai (nothing).

FIX 4: THE WORDS MATCH ONLY AS EXACT PHRASES
Most of the newer types have only fixed phrases, so one extra word or another word order gives no match. For example, "The footpath near my gate is badly broken", "Pani ki pipe toot gayi hai" and "Drain ka dhakkan toota hua hai" find nothing.
Use the "together" groups you already have for every type, the six new ones and the "not handled here" ones included: one group for the thing and one for what is wrong with it, in any order within one part of a sentence. Cover the usual forms: singular and plural, he and she forms in Hindi and Hinglish, past and present, and common Hinglish spellings. Look hardest at the ordinary ways people describe what they see, smell or miss, without naming the asset. A plain word such as "road", "water" or "light" alone must still give no type. If two types fit equally, keep both, so the app asks.
Write at least five new practice sentences for each type that are not copies of the listed words: at least one Hindi, one Hinglish and one English. Do not tune one sentence at a time by adding it whole to the list. Do not ask for, look for or guess the sealed exam.

THEN STEPS 2, 3 AND 4, AS WRITTEN IN MY FIRST MESSAGE
- Step 2: three small parts, in the order written, each with its own commit and push.
- Step 3: use the exact rules from fix 1 when you decide if a question can still change the agency. A cover with sewage under it needs no road question.
- Step 4: the full test run, type check, lint, build and records come once, at the very end.
If you can no longer see my first message, do the four fixes, push them, then stop and ask me for it.

APPROVED: commits and pushes to stage-3f-sorting and updates to draft PR #30.
NOT APPROVED: merging, marking the PR ready, any deploy, migration or change on Supabase or Cloudflare, live AI calls, test visitors on the live site, new packages, .env files, deleting anything. Do not comment "@codex review".

WHEN YOU STOP
Save this message once as evidence/prompts/03f-2-continue-sorting.md and add two lines to PLANS.md on what is done and what is next. No private data or keys. Reply with: the full 40-character head hash, which fixes and steps are finished, test numbers, anything not checked, and my weekly and 5-hour limits if you can see them.
