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


## AI sorting

The live demo sends the words you enter to Google’s free Gemini service after removing email addresses, phone numbers and long runs of digits. People at Google may read those words. If Gemini fails, OpenRouter can receive the same cleaned words. The app falls back to local word matching when AI is unavailable. The app is meant for adults in India and shows no notice about AI data sharing on screen. [Gemini API terms](https://ai.google.dev/gemini-api/terms)

AI helps identify the problem and extract clues. The app uses fixed questions and rules to route the confirmed report. It sends no pin or photo to the sorting providers. Playwright checks sorting and fallback with a fake provider.

The evaluation script is `scripts/eval-report-sort.ts`. It estimates cost before sending anything and needs `--run` to send fixtures to OpenRouter. A live run requires separate authorisation and an OpenRouter key.

## Road work data for map services

The [CIFS XML sample](https://civic-complaint-router.riteshk27637.workers.dev/road-work.xml) shows how CitySetu formats a full road closure and a lane closure. Its roads and geometry are made up, and the sample is never submitted to a map service. Real use requires an approved Waze partner. [Waze road closure guidance](https://developers.google.com/waze/data-feed/road-closure-information)
