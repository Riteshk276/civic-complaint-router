Approved: add a read-only summary of the linked jobs to the desk response. Continue with step 4, then 5 and 6.

MODEL
I switched to GPT-6.2 Sol with Medium effort, because the remaining steps need design decisions on many connected screens. Record the change and reason in EVIDENCE.md.

LIMITS OF THIS APPROVAL
- Only buildDeskViews in src/domain/side-views.ts, its types and tests, and the test backend if it needs it. No change to routing, handovers, allowed actions, stored data or the database.
- Take the summary only from the public project view that the shared page already uses. For each linked job: its id or order, job name, agency, status, and why it waits. No report words, notes, photos, exact pin, staff names or visitor data.
- It adds no button. An agency still acts only on its own job. The other agency's job is information, not a card in a group or a number in its count.
- Existing fields stay exactly as they are. Test that all desks get the same as before plus this one field, for old and new projects, and that no private text appears in it.
- The new site must also work when the field is missing, and the current live site must work when it is present. Test the first.
- This needs a function update at release. Do not deploy now. List in PLANS.md which functions must be updated.

ALSO FIX, small things on "Report saved"
- The page title says only "Report". Make it clear at first sight that the report was saved.
- "Confidence", the source link and the agency reason are secondary. Keep them, but closed under a short row such as "Why this agency?".
- On the phone, "Job 1 · Current step" breaks badly over two lines. Find a shorter form.

Everything else in my build message stays the same, also what is not approved. Finish steps 4 to 6 without waiting for me, then send the full report.
