APPROVED, with the four changes below. Start creating the Stage 2 files now. You do not need to show me a new plan. Do not merge the PR until I say so. I have switched to GPT-6.1 Terra with Medium effort for this part. Record both models in EVIDENCE.md, and ask me if you cannot see which one is active.

CHANGE 1: AI SORTING IS CORE
Turning a citizen's own words into one of the ten problem types is part of the problem statement, so it cannot be cut. Build the no-AI version first, then AI sorting, inside the two build days. The new cut order is: matching of repeat reports, the closures map, the dig warning, then AI-written follow-up questions and notes (fixed questions and templates replace them). Never cut AI sorting, the transfer, the proof or the citizen's confirmation. Update PLANS.md to match, and give each task a rough time.

CHANGE 2: MADE-UP AGENCY STAFF
Create data/demo-staff.json with 24 made-up staff:
- MCD sanitation, 5: Assistant Sanitary Inspector, Sanitary Inspector, Chief Sanitary Inspector, Sanitary Superintendent, Deputy Commissioner of the zone
- MCD maintenance engineering (roads and drains), 4: Junior, Assistant, Executive and Superintending Engineer
- DJB maintenance, 6: Junior Engineer for sewers, Junior Engineer for water, then Assistant, Executive, Superintending and Chief Engineer
- PWD roads, 6: two Junior Engineers for different wards, then Assistant, Executive, Superintending and Chief Engineer
- Irrigation and Flood Control (I&FC), 2: Executive and Superintending Engineer. They are only contacts for large drains outside coverage and get no jobs
- 1 independent demo inspector, a role we made up
Fields: ID, made-up name, agency, sub-department, post, made-up zone and ward, the ID of the person they report to, problem types they handle, demo contact code, and "demo": true.
Check the posts on these pages and add them to docs/ownership-research.md with a link, date and strength. If a page disagrees with my list, follow the page and tell me.
- MCD sanitation, page 15 (2017): https://www.cseindia.org/content/downloadreports/7779
- MCD notice from 2025 where an Executive Engineer (M) handles drain cleaning: https://mcdonline.nic.in/portal/downloadFile/expression_of_interest_(eoi)_for_cleaning_desilting_of_box_type_drains_under_central_zone_25050704100151.pdf
- DJB: https://delhijalboard.delhi.gov.in/jalboard/engineering-department and https://cprindia.org/wp-content/uploads/2021/12/DJB.pdf
- PWD: https://pwddelhi.gov.in/Home/Organization
- I&FC: https://ifc.delhi.gov.in/sites/default/files/ifc/generic_multiple_files/jurisdiction-of-officers.pdf
I found no source for the other MCD maintenance engineering posts, so mark them unverified unless you find one.

CHANGE 3: STAFF PRIVACY
- Names: a common first name and one initial, such as "Kavita R.", with a "Demo" label. Mix genders across senior and junior posts. Never copy or adapt a name from an official page, a news report or my screenshots.
- Contacts: codes such as DEMO-0107. Never a realistic phone number or email, and never a tap-to-call link, because a realistic number could reach a real person.
- The agency desk shows the made-up name, post and contact code. Public pages, shared links and the closure feed show only the agency, sub-department and post.

CHANGE 4: HOW THE APP USES THE STAFF
- Fixed rules pick the person: agency, then sub-department, then problem type and ward, starting with the most junior post that handles it. AI never picks a person.
- A late job also shows the next person up as "escalated to", worked out from the date.
- "Not ours" moves the job to the right person at the other agency.
- Keep staff in this one file, with no database table. The history stores only the staff ID. The server fills it in and never trusts one sent by the browser.
- Add this to docs/spec.md, data/seed-projects.json, docs/test-plan.md and PLANS.md. Plan tests for: the right person gets each job, a late job shows the next person up, every "reports to" ID exists with no loops, and no staff name or contact code appears in public output.

SCREENSHOTS AND CHAT
I have attached the two "Select Category" screenshots. Check them for private data, then save them in evidence/screenshots. The Stage 1 chat can stay pending.

RECORD
Save this message as evidence/prompts/02c-plan-approval.md. Add the staff file and the new cut order to docs/decisions.md. Commit each piece as you finish it.

FINISH WITH
The PR link, whether CI is green, the issue list, a short table of the 24 staff (ID, agency, post, reports to), any source or post you could not confirm, and the steps only I can do.
