<p align="center"><img src="src/assets/citysetu.jpg" alt="CitySetu" width="220"></p>

On one Delhi road, the side drain and the sewer manhole in the middle can belong to different agencies. A citizen cannot be expected to know which agency owns each part, and each agency may say it is the other’s job. CitySetu is a fictional demo that sorts the report, routes linked work and shows proof through citizen confirmation.

The demo uses **Municipal Corporation of Delhi (MCD)** for services such as colony-road drains and sanitation, **Delhi Jal Board (DJB)** for sewer and water work, and the **Public Works Department (PWD)** for work such as repairs on PWD roads. Ownership at a particular site can remain unconfirmed.

[Open the live demo](https://civic-complaint-router.riteshk27637.workers.dev)

## Try it in two minutes

The [live release check](evidence/results/07-release.md) followed a linked handover through citizen confirmation. Use made-up data and a fictional photo. The live site uses its real backend and may ask a follow-up question.

1. Choose **Citizen**. Enter: “Dirty water that smells of sewage is coming up from the round cover in the middle of our colony road.” Select **Continue**, then **Yes, that is right**. Choose **Place the pin myself**, confirm a Delhi pin, then **Confirm report**. Open the project timeline.
2. Choose **Switch side → Agency → DJB**. Find the new **Sewer repair** job, choose **Accept → Start work**, and confirm the finding. Choose **Submit proof**, enter a fictional note, choose **No** for digging, check the work-area box, upload a fictional picture and confirm.
3. Switch side to **Agency → Inspector**. Open **Proof checks**, find the job, choose **Pass check**, answer **Yes, nothing is left**, and confirm.
4. Switch back to **Citizen → My reports**. Open your report, review the proof and choose **Fixed**. Its status becomes **Confirmed fixed**.

### Try the linked report

Choose **Citizen** and enter: “Dirty water is coming out of the square drain at the side and the round manhole in the middle of our colony road.” If asked where the water comes out, choose **Both**; confirm the summary, set a Delhi pin and confirm the report. Two linked jobs appear: DJB first, then MCD.

## The demo on a phone

| Report | Linked jobs | Citizen confirmation |
| --- | --- | --- |
| ![Fictional sewer report](evidence/screenshots/06-judge-report.png) | ![Fictional linked DJB and MCD jobs](evidence/screenshots/06-4-linked-phone.png) | ![Confirmed fictional repair](evidence/screenshots/06-judge-fixed.png) |

## How it works

AI reads the citizen's words and suggests the problem type and clues. Fixed questions and rules use confirmed details to choose an agency; AI does not select an agency or person. Some reports create linked jobs between agencies. Crews record findings and proof, the Inspector checks the work, and the citizen confirms the result. The citizen never has to know which agency handles the problem, and an agency cannot pass the job away. Fixed rules may reroute an initial site finding or request an Inspector check.

The live demo tries Gemini first and then uses local word matching if Gemini fails. The code supports OpenRouter as a backup, but no OpenRouter key is set on the live demo and that backup has never been tested live. Cleaned report words can be sent to Gemini; no pin or photo goes to the provider. [Gemini terms](https://ai.google.dev/gemini-api/terms)

## What is made up

The people, jobs, records and examples are fictional. MCD, DJB and PWD are demo desks, with limited, sourced rules and unverified ownership where the evidence is insufficient. There are no real submissions, agency integrations, secure agency login, AI photo reading, or other cities. Shared pages omit private words and photos; they can show an approximate location. The exact confirmed pin stays private to the visit and is removed by seven-day cleanup. Opening a map shares the displayed area with OpenStreetMap. See [known limits](PLANS.md#known-limits) and the [review findings](evidence/results/06-review.md).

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
| Review | [Stage 8 review](evidence/results/06-review.md); Codex reviews on [#17 (two reviews)](https://github.com/Riteshk276/civic-complaint-router/pull/17#pullrequestreview-6459535664), [second #17 review](https://github.com/Riteshk276/civic-complaint-router/pull/17#pullrequestreview-6459633991), [#18](https://github.com/Riteshk276/civic-complaint-router/pull/18#pullrequestreview-6459659083), [#20](https://github.com/Riteshk276/civic-complaint-router/pull/20#pullrequestreview-6460561794), [#21](https://github.com/Riteshk276/civic-complaint-router/pull/21#pullrequestreview-6473583161), [#22 (two reviews)](https://github.com/Riteshk276/civic-complaint-router/pull/22#pullrequestreview-6478248114), [second #22 review](https://github.com/Riteshk276/civic-complaint-router/pull/22#pullrequestreview-6484903045), [#24](https://github.com/Riteshk276/civic-complaint-router/pull/24#pullrequestreview-6485795068), [#26](https://github.com/Riteshk276/civic-complaint-router/pull/26#pullrequestreview-6490365664) and [#39 reviews](https://github.com/Riteshk276/civic-complaint-router/pull/39#pullrequestreview-6523306093), [second #39 review](https://github.com/Riteshk276/civic-complaint-router/pull/39#pullrequestreview-6523335521), [final #39 review](https://github.com/Riteshk276/civic-complaint-router/pull/39#issuecomment-8128866712) |
| Document | [Decision record](docs/decisions.md), [evidence log](EVIDENCE.md) |
| Ship | [Stage 6 release record](evidence/05-3-road-work-release-results.md), [final release results](evidence/results/07-release.md) |
| Automate | [GitHub checks](.github/workflows/ci.yml), [health check](.github/workflows/health.yml), [hourly cleanup](supabase/migrations/20261223043551_civic_visitor_retention.sql), [repo skills](.agents/skills) |

The health check is scheduled three times a day. GitHub shows a [successful run with the `schedule` event](https://github.com/Riteshk276/civic-complaint-router/actions/runs/52135207965). Its [first run failed](https://github.com/Riteshk276/civic-complaint-router/actions/runs/52067361948) with HTTP 403 because the home page rejected Python's default user agent; the workflow now identifies itself with a browser-compatible user agent.

## Codex capabilities used

| Capability | Use in this project | Evidence |
| --- | --- | --- |
| Repository instructions | Kept the demo scope, workflow and review rules in context. | [AGENTS.md](AGENTS.md) |
| Repository skills | Logged sessions and applied ownership and interface checks. | [Skills](.agents/skills), [evidence log](EVIDENCE.md) |
| Installed skills | Used Supabase guidance during setup and implementation. | [Evidence log](EVIDENCE.md) |
| Supabase connector | Checked and deployed the approved release function. | [Release results](evidence/results/07-release.md) |
| Pull request reviews | Reviewed changes and identified fixes. | [PR #39 review](https://github.com/Riteshk276/civic-complaint-router/pull/39#pullrequestreview-6523306093) |
| Browser checks | Tested the live handover and citizen confirmation. | [Release results](evidence/results/07-release.md) |
| Web research | Consulted public sources on ownership. | [Ownership research](docs/ownership-research.md) |
| Automation | Ran repository checks and scheduled a health check. | [CI](.github/workflows/ci.yml), [health check](.github/workflows/health.yml) |

## Models and effort

Counts below are rows in [EVIDENCE.md](EVIDENCE.md), through row 68. Rows naming both models count in both totals; effort is attributed to the corresponding model in mixed rows.

| Model | Effort | Evidence rows | Work and reason recorded |
| --- | --- | ---: | --- |
| GPT-6.2 Sol | High | 10 | Planning, ownership, handovers and access rules; some rows cite downstream routing or privacy consequences. |
| GPT-6.2 Sol | Medium | 15 | Sorting, maps, design, privacy views and road work; some rows cite design or privacy decisions. |
| GPT-6.1 Terra | Medium | 46 | Setup, fixes, sorting, releases and final documentation; many rows record Ritesh’s selection, while some cite privacy or release work. Where a row gives no reason, none is inferred. |

Sol High appears in planning, ownership and handover work; Sol Medium appears in sorting, maps and design. Terra Medium appears in setup, fixes, releases and documentation.

## How this was built

Codex wrote the code, tests, design and docs in this repo. Ritesh had the idea, made the product decisions, chose the models and approved the releases.
