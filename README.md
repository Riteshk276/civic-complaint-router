# CitySetu

A mobile demo for fictional Delhi civic complaints. Describe a problem in Hindi, English or mixed words. The app suggests a type for you to confirm. Fixed rules route work to a demo agency. The agency uploads proof, an inspector checks the repair, and the citizen confirms whether it is fixed. My reports lists your reports before eight marked samples. Shared links show a read-only public summary.

[Open the live demo](https://civic-complaint-router.riteshk27637.workers.dev). This independent demo sends no complaints to government agencies. Visitors can choose a location. The exact confirmed pin is private to the visit and removed by seven-day cleanup. A shared link shows an approximate location.

Choose Citizen or an agency desk on the entry screen. The server sends data for the selected side of your anonymous visit. There is no real login. Anyone using the demo can open both sides of their own copy. Real use would need verified agency accounts.

## Run locally

Install Node.js 22 and run `npm ci`, then `npm run dev`. Use `.env.example` as a template for local settings in `.env.local`.

`.env.production` contains only the public Supabase URL and the browser publishable key. The key must start with `sb_publishable_`. Never put any other key or secret in that file.

## Check changes

- `npm run lint`
- `npm run typecheck`
- `npm test`
- `deno test --allow-env supabase/functions scripts/report-sort-score_test.ts`
- `npx playwright install chromium` then `npx playwright test`
- `npm run build`

Playwright uses a fake backend. The [specification](docs/spec.md), [build plan](PLANS.md) and [evidence log](EVIDENCE.md) track the implementation and verification.


## AI sorting branch

The optional AI flow is disabled in standard builds. When enabled, Gemini 3.5 Flash-Lite is first, OpenRouter is the backup, and word matching is the final fallback. The visitor must tick the age and location statement before any words are sent. The statement is the visitor’s own and is not checked. Playwright tests the consent flow and fallback with a fake provider. Use `PG_BIN=/path/to/postgres/bin node scripts/test-report-sort-db.mjs` to check quotas, private table permissions and photo access in a disposable local Postgres instance.

The evaluation script is `scripts/eval-report-sort.ts`. It estimates cost before making calls and needs `--run` to send any fixture to OpenRouter. It requires its own authorisation and an OpenRouter key before a live run.
