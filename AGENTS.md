# Civic Complaint Router

## Goal and scope

Build a mobile-friendly fictional Delhi demo showing problem sorting, fixed-rule agency routing and proof-based handovers through citizen confirmation. Support MCD, DJB and PWD. Show outside coverage for NDMC, Delhi Cantonment Board, DDA, I&FC, NHAI, DSIIDC, DUSIB and other unsupported assets. Repository data, tests and screenshots use made-up examples. A visitor may confirm their own location. The exact pin stays private to their visit and is deleted by seven-day cleanup. Opening the map shares the displayed pin with OpenStreetMap. Keep other personal data out of the demo. No real submissions, agency integrations, real project data, AI photo reading, map-company submissions or other cities.

The demo recognizes sixteen supported types and eight out-of-scope groups in `data/sorting-knowledge.json`. Word matching and the agency rules share the knowledge file. Send unresolved descriptions to the Inspector when the citizen provides a confirmed Delhi pin, a photo and at least two words.

The live site tries Gemini first and then word matching. Code supports an OpenRouter backup, but Ritesh says no OpenRouter key is set on the live demo and the backup was never tested live. Fixed rules choose the agency, confidence and fictional staff. AI sorts text and extracts clues from the citizen's words. The app asks up to three fixed questions before the citizen confirms what it understood. The report starts with the citizen’s words. The 2026-12-23 decision bans agency rejection and redirection. Offer to a sole remaining agency with ownership unconfirmed. With two or three candidates, the Inspector records site facts and proof while the job remains unassigned. Fixed rules reroute a different first site finding once and use a site check for further disagreements. For new projects, crews record whether work dug up the road. The road owner rebuilds when needed. Fixed rules open the three clear linked pairs after citizen confirmation of the parts. Other linked work starts with an Inspector site check. The Inspector checks the whole report before citizen confirmation. A multi-job Not fixed opens an Inspector site check and preserves finished proof. Current responsibility, proof, late jobs, automatic handovers and citizen confirmation come from immutable history. Same-road warnings are not built. Include a static fictional CIFS sample. Crew-reported active road closures appear on the report and shared page. There is no closures page, closures map or GeoJSON export.

## Stack and commands

React, TanStack Router, Vite and TypeScript; Supabase; Vitest; Playwright; Leaflet with OpenStreetMap; Cloudflare Workers static assets. The entry screen chooses Citizen or an agency desk. Citizen has Report and My reports. Agency has Desk. Only the Edge Functions read private tables and sign photos. Shared links open a read-only public page. Ask before adding another service or large library.

- Setup: `npm ci`
- Local development: `npm run dev`
- Lint: `npm run lint`
- Type check: `npm run typecheck`
- Unit tests: `npm test`
- Browser tests: `npx playwright test`
- Build: `npm run build`

The core demo uses the deployed Mumbai Supabase backend. SQL and access rules live in `supabase/migrations`; never create a database without the user's instruction.

## Repo and workflow

`docs/` holds research, spec and decisions; `data/` holds fictional fixtures; `evals/` holds cases; `EVIDENCE.md` logs sessions; `evidence/` holds prompts and checked artifacts. `PLANS.md` lists ordered work and cut order. Mark eight holdout cases and keep them out of development and tuning.

Use a feature branch and small commits as pieces finish. Open a PR, require lint, typecheck, tests and build to pass, and do not merge without the user's explicit instruction. Before the first commit of every session, verify the Git author is Riteshk276 <89644915+Riteshk276@users.noreply.github.com>. Check files and history for personal data and secrets before publishing. Every session adds an honest `EVIDENCE.md` row and a commit. Never invent sources or results. Never contact or submit to a real government service or map company; read public source documents for research only. Every ownership claim must have a source or an unverified label. Explain decisions in plain language.

## Code Review Rules

1. Flag ownership rules without a source or unverified label, or AI selection of an agency or person.
2. Flag agency rejection or redirection, skipped site findings, proof, checks or citizen confirmation, and duplicate job openings.
3. Flag editable history, cross-visitor access, public personal details or exposed secrets.

## Stages

Understand, Plan, Build, Test, Review, Document, Ship and Automate. Stage 2 delivered the plan and a placeholder. Stage 3A deployed private storage and handover rules. Stage 3B added the demo screens. Stage 3E added Inspector-led linked jobs. Stage 3F expanded sorting and simplified citizen intake. Stage 3C updated the design; Stage 5 added usability fixes and a health check; Stage 6 added fictional road status and the static sample; Stage 7 recorded a partial live test. Stage 8 is final checking and review.
