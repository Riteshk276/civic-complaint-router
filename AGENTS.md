# Civic Complaint Router

## Goal

Build a mobile-friendly web demo of what happens after a civic complaint in Delhi. Show why a report goes to an agency, how jobs pass between agencies, and who has the work now.

## Scope

- Delhi only, with the Municipal Corporation of Delhi (MCD), Delhi Jal Board (DJB) and Public Works Department (PWD).
- Five report types are overflowing or blocked sewer, blocked stormwater drain, missing or broken manhole cover, water pipe leak and damaged road surface.
- Fixed rules give an agency, a reason and one of Confident, Likely or Unsure. Ask one more question when Unsure. If still Unsure, start with a joint inspection by the two possible agencies.
- The Router agent structures citizen text, asks for missing details and drafts handover notes and citizen updates. Fixed rules own agency selection and every handover.
- A job opens automatically after its predecessor finishes with proof. Show current responsibility, steps and overdue jobs on a public timeline.
- Warn about another planned underground job on the same road. Provide a demo CIFS road-closure feed and eight made-up projects.
- Say when an area or asset is outside coverage, including NDMC, Delhi Cantonment Board and DDA. Avoid guessing or assigning out-of-scope reports.
- Real submissions, agency integrations, real project data, accounts, AI photo reading, Google or Waze feed submission and other cities are out of scope.

## Stages

1. Understand — verify evidence, define the problem and scope, and log decisions. No app code.
2. Plan — choose the stack, define rules and jobs, and plan the demo and checks.
3. Build — implement the demo.
4. Test — run the agreed checks with made-up projects.
5. Review — inspect correctness, accessibility and scope.
6. Document — explain how to run, use and verify the demo.
7. Ship — publish the demo as agreed.
8. Automate — automate agreed checks and maintenance tasks within demo scope.

## Repo layout

- `README.md` describes the demo and its status.
- `docs/` holds the problem brief, ownership research and decisions.
- `EVIDENCE.md` records what each session did and checked.
- `evidence/` holds prompts, session notes, screenshots and check results. See [evidence/README.md](evidence/README.md).

The stack, commands and app layout will be added in the Plan stage.

## Working rules

- Never commit personal data, email addresses, keys or passwords. Use made-up sample data only. Use a GitHub noreply address for Git commit metadata.
- Never contact, submit to or automate any real government website, app or helpline. Read public source documents for research only.
- Every ownership rule needs a source or an “unverified” label.
- Every session ends with a new `EVIDENCE.md` row and a commit.
- Never invent evidence, test results or sources. If something failed, record that it failed.
- Explain things in simple words for someone new to the tools.
- Use small commits with clear messages and check files and history for private data before publishing.

## Done

Stage 1 is done when the public GitHub repo opens and shows several commits, every ownership claim has a link or an “unverified” label, and `EVIDENCE.md` has a complete first row. Stage 1 contains documentation only.

The demo is done when all eight made-up projects can demonstrate the applicable routing, inspection, handover, timeline, overlap and closure-feed checks in the [problem brief](docs/problem-brief.md).
