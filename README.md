<p align="center"><img src="src/assets/citysetu.jpg" alt="CitySetu" width="220"></p>

CitySetu is a fictional Delhi demo that helps a citizen describe a street problem and follow responsibility through repair and confirmation.

[Open the live demo](https://civic-complaint-router.riteshk27637.workers.dev)

## Try it in two minutes

This path was checked with the test backend and made-up data. Choose a fictional place and photo; the live site uses its real backend and may ask a follow-up question.

1. Choose **Citizen**. Enter: “Dirty water that smells of sewage is coming up from the drain on our colony road.” Select **Continue**, then **Yes, that is right**. Choose **Place the pin myself**, confirm a Delhi pin, then **Confirm report**. Open the project timeline.
2. Choose **Switch side → Agency → DJB**. Find the new **Sewer repair** job, choose **Accept → Start work**, and confirm the finding. Choose **Submit proof**, enter a fictional note, choose **No** for digging, check the work-area box, upload a fictional picture and confirm.
3. Switch side to **Agency → Inspector**. Open **Proof checks**, find the job, choose **Pass check**, answer **Yes, nothing is left**, and confirm.
4. Switch back to **Citizen → My reports**. Open your report, review the proof and choose **Fixed**. Its status becomes **Confirmed fixed**.

## The demo on a phone

| Report | Agency desk | Citizen confirmation |
| --- | --- | --- |
| ![Fictional sewer report](evidence/screenshots/06-judge-report.png) | ![Fictional DJB job](evidence/screenshots/06-judge-desk.png) | ![Confirmed fictional repair](evidence/screenshots/06-judge-fixed.png) |

## How it works

AI reads the citizen's words and suggests the problem type and clues. Fixed questions and rules use confirmed details to choose an agency; AI does not select an agency or person. Some reports create linked jobs between agencies. Crews record findings and proof, the Inspector checks the work, and the citizen confirms the result. The citizen never has to know which agency handles the problem, and an agency cannot pass the job away. Fixed rules may reroute an initial site finding or request an Inspector check.

On the live demo Gemini is tried first, OpenRouter is the backup, and local word matching is used if both fail. Cleaned report words can be sent to those providers; no pin or photo goes to them. [Gemini terms](https://ai.google.dev/gemini-api/terms)

## What is made up

The people, jobs, records and examples are fictional. MCD, DJB and PWD are demo desks, with limited, sourced rules and unverified ownership where the evidence is insufficient. There are no real submissions, agency integrations, secure agency login, AI photo reading, or other cities. Shared pages omit private words and photos; they can show an approximate location. The exact confirmed pin stays private to the visit and is removed by seven-day cleanup. Opening a map shares the displayed area with OpenStreetMap. See [known limits](PLANS.md#known-limits) and the [open review finding](evidence/results/06-review.md).

## Run and test on a new computer

Install Node.js 22, Git and Deno 2. Clone the repository and run:

```sh
npm ci
npm run dev
```

Vite prints the local address. For the interactive app, copy `.env.example` to `.env.local` and supply the public Supabase URL and publishable browser key for an authorised existing project. Never put service keys in browser settings. The demo's tests use a fake backend and do not need a live AI provider.

```sh
npm run lint
npm run typecheck
npm test
deno test --allow-env supabase/functions scripts/report-sort-score_test.ts
npx playwright install chromium
npx playwright test
npm run build
```

## Evidence by stage

| Stage | Evidence |
| --- | --- |
| Understand | [Problem brief](docs/problem-brief.md), [ownership research](docs/ownership-research.md) |
| Plan | [Plan](PLANS.md), [specification](docs/spec.md) |
| Build | [Handover evidence](evidence/results/03a-handover-after.txt), [release record](evidence/05-3-road-work-release-results.md) |
| Test | [Test plan](docs/test-plan.md), [live test record](evidence/results/06-live-test.md) |
| Review | [Stage 8 review](evidence/results/06-review.md) |
| Document | [Decision record](docs/decisions.md), [evidence log](EVIDENCE.md) |
| Ship | [Stage 6 release record](evidence/05-3-road-work-release-results.md) |
| Automate | [GitHub checks](.github/workflows/ci.yml), [health check](.github/workflows/health.yml), [hourly cleanup](supabase/migrations/20261223043551_civic_visitor_retention.sql), [repo skills](.agents/skills) |

The health check is scheduled three times a day. GitHub shows a [successful run with the `schedule` event](https://github.com/Riteshk276/civic-complaint-router/actions/runs/52135207965). Its [first run failed](https://github.com/Riteshk276/civic-complaint-router/actions/runs/52067361948) with HTTP 403 because the home page rejected Python's default user agent; the workflow now identifies itself with a browser-compatible user agent.

## Models and effort

Counts below are rows in [EVIDENCE.md](EVIDENCE.md), through row 59. Rows naming both models count in both totals; effort is attributed to the corresponding model in mixed rows.

| Model | Effort | Evidence rows | Reason recorded |
| --- | --- | ---: | --- |
| GPT-6.2 Sol | High | 10 | Some rows cite routing, ownership, access rules or handovers as work with downstream consequences. |
| GPT-6.2 Sol | Medium | 15 | Some rows cite design, routing or privacy-sensitive work. |
| GPT-6.1 Terra | Medium | 37 | Many rows record Ritesh's selection; some cite privacy-sensitive changes or release work. |

## How this was built

Codex wrote the code, tests, design and docs in this repo. Ritesh had the idea, made the product decisions, chose the models and approved the releases.
