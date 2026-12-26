The app was right and my script was wrong. "Confirm pin" only changes the screen and never calls the server. Continue this release in this chat. No app code change is needed.

HEAD
The approved head is still 8532792da293e4d4dce2c0a8abfc703c2ba67a10. Do not push anything to PR #30.

STEPS
1. Check that the three live functions still match your backup in /tmp/citysetu-release-20261227-0139. Compare files and settings. A different bundle hash alone is not a difference.
2. Deploy project-action, public-data and report-chat again, in that order, with the same wrapper method as in my last message. Read each one back and compare. Then check: 401 without a token for project-action and report-chat, and 404 for a made-up public-data link.
3. Do not repeat the AI check. It passed 7 of 8. The Continue presses below still use the AI. They count toward the same limit of 25 calls.
4. Do walkthrough A to D from the start of A in one new visit, with the production build of this head on this computer. The steps and expected results are in my first message. The table below replaces its first walkthrough rule.
5. Go on with steps 4 to 6 of part 2: merge PR #30 with the full hash above, live check, records PR.

HOW TO JUDGE A STEP
- The screen decides. If the screen shows the right result, the step passed, even if a reply in my table is missing, extra or in another order. Note the difference and continue. Do not put functions back for that.
- If the screen looks wrong, first check whether my script is wrong. If it is, note it and continue. This replaces the limit of two corrections.
- Put the functions back before the merge only for a real fault: an error on the screen, a project-action or public-data reply with status 400 or higher in the walkthrough, a saved change that is lost, a wrong agency after correct answers, or private data on the wrong side. Save the diagnostics first, as before.
- A report-chat error or empty reply is not a fault, because the app then matches words itself.
- A check that you cannot do is not a failure. Record it as not checked and continue.
- After the merge, the rule from my first message stays: put nothing back, tell me and stop.

WHAT EACH PRESS DOES
Ignore OPTIONS requests, map tiles and photo downloads. The first call of a visit also brings a sign-up and a "seed" call. "Action", "create", "view", "seed", "share", "reset" and "upload" are all POST calls to project-action. Wait up to 60 seconds for a call. Where the table says no call, wait only for the screen.

Reporting
- Citizen on the entry screen: no call. The report form opens.
- Continue after the text: one report-chat call, up to about 13 seconds. Wait for a question or "What we understood".
- Every answer to a question: no call. Wait for the next question or "What we understood".
- "Yes, that is right", "No, that is not it", "Place the pin myself", Back: no call.
- Confirm pin: no call. Wait for "Confirm your report".
- Choosing a photo: no call. Wait for "Selected photo preview". The upload happens at the next confirm press.
- Confirm report: "create". With a photo, "upload" comes first. Wait for "Report saved".
- Make another report: no call.

Desks
- Switch side, Agency: no call. Pressing a desk name: "view". Wait for the job cards.
- See earlier findings: no call. The findings open on the card.
- Accept: "action", then "view". Wait for the Start work button.
- Start work: no call, it opens a form. Confirm start work: "action", then "view". Wait for the Submit proof button.
- Submit proof: no call, it opens a form. Confirm submit proof: "upload", "action", then "view". Wait for "Waiting for a check".
- Pass check on J1 in A: "action", then "view", straight away. Wait for "Check passed. Now offered: storm drain cleaning to PWD."
- Pass check on J2 in A: no call, it asks if the whole problem is fixed. Confirm pass check: "action", then "view". Wait for "Check passed. The citizen can now confirm the repair."
- Record site check in C: no call, it opens a form. Confirm record site check: "upload", "action", then "view". Wait for "Site check saved. Job offered to DJB."

Closing and sharing
- My reports, and opening a project: "view" each. Wait for the list or the project.
- Fixed: "action", then "view". Wait for "Confirmed fixed".
- Create share link: "share". Wait for the "Read-only link" field.
- Opening the shared page: a GET call to public-data, no project-action call. Wait for "Public project · Read only".

Reset
- Reset demo at the bottom of a page: no call, it opens a box.
- Reset demo inside the box: "reset". On My reports or a desk, "seed" and "view" follow. On the entry screen only "reset" is sent, or nothing if there is no visit yet. The box closes when it is done.

THE AI CAN CHANGE THE QUESTIONS
- A and D: "Where is the water coming out?" may be missing.
- B: the app may first ask "What can you see?". Choose "Open or broken cover". If the report goes to the Inspector or a question is missing, note it and try B once more. If that happens again, note it and continue.
- C: if the app shows a guess instead of a question, press "No, that is not it", then "None of these".
- Any other extra question: give the answer that fits the sentence and continue.

EVIDENCE BRANCH
Keep stage-3f-release-attempt-record on this computer only. Do not push it or merge it into PR #30. After PR #30 is merged, start the records branch from the updated main and copy the records of the stopped attempt into it. Say plainly that the script was wrong and the app was right. Leave out tokens, visitor ids and signed links. Do not delete the old branch.

Save this message as evidence/prompts/03f-5-continue-release.md in the records PR. Everything else in my first two release messages still applies, also what is not approved. Finish with the same report, and list every place where my script and the app differed.
