# Civic Complaint Router

Delhi's complaint apps expect citizens to pick the right category and agency themselves. Real problems, such as sewage silt left on the road after a drain is cleaned, do not fit the options clearly. A complaint can even be closed with a note that another agency is responsible, instead of being passed to that agency. Our app lets people describe the problem in their own words, uses AI to sort it, uses clear rules to send it to the right sub-department or agency, and keeps it open, passing it from one agency to the next, until the repair is proven and the citizen can confirm it.

Delhi residents can be sent between agencies when a drain, sewer, manhole or road needs repair. This project will demonstrate how a report becomes a set of repair jobs, with a clear handover and a public record of what happens next.

**Status** — Stage 2, Plan in review. The problem brief, source checks and decisions are in [docs/](docs/). The [evidence log](EVIDENCE.md) records the work completed so far.

This is an independent demo that is not connected to or endorsed by any government agency.

## Stage 2 placeholder

Install Node.js 22, run `npm ci`, then `npm run dev`. Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` to check the placeholder. The specification and build plan describe future work; no complaint features or database have been created.

## Account setup for the project owner

1. Sign in to Supabase and create a free project. In Authentication, enable anonymous sign-ins. Copy the project URL and publishable key from the project settings. Those two values are safe to share because they are intended for browser use. Do not share a secret key, service role key, database password, access token or AI provider key. Keep those in Supabase server-side secrets when the backend is built.
2. After the setup PR is merged, open Cloudflare Workers & Pages and create an application from this GitHub repo with access to this repo only. Name it `civic-complaint-router`, select `main`, set build command `npm run build`, deploy command `npx wrangler deploy`, and preview command `npx wrangler preview`. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as build variables. Open the workers.dev address on your phone and share it.
3. The Stage 1 Codex chat can be saved later. Open the Stage 1 conversation, use its export option if available or copy the original messages into a text file, review the copy for names, addresses, contact details and secrets, and place a clean copy in `evidence/sessions`. Do not recreate it from memory.
