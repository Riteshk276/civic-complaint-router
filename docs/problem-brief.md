# Problem brief

Delhi's complaint apps expect citizens to pick the right category and agency themselves. Real problems, such as sewage silt left on the road after a drain is cleaned, do not fit the options clearly. A complaint can even be closed with a note that another agency is responsible, instead of being passed to that agency. Our app lets people describe the problem in their own words, uses AI to sort it, uses clear rules to send it to the right sub-department or agency, and keeps it open, passing it from one agency to the next, until the repair is proven and the citizen can confirm it.

## Who has the problem

- **Residents** need a simple way to describe a broken road or a problem with a drain, sewer, manhole or water pipe. They need to know what happens after reporting it and who has the next job.
- **Agency staff, played by demo users**, need to see what they are responsible for, what must happen before their job opens and what proof is needed to finish it.
- **Neighbours and road users** need to see which work is late and when a road is expected to be closed or reopen.

## What happens today

A road, a stormwater drain alongside it and a sewer beneath it can have different maintainers. The project requester's experience on one road was that MCD and DJB each told them the drainage problem belonged to the other. The Delhi High Court described a comparable problem in Maharani Bagh and recorded different authorities for the Ring Road stretch and the colony's internal A Road. [Delhi High Court order, paragraphs 7–9](https://delhihighcourt.nic.in/app/showFileJudgment/PMS28072025CW131902024_201344.pdf)

MCD, DJB and PWD already offer ways to report problems. PWD also lists Delhi E-monitoring for departmental project monitoring, inspections, tasks and complaint disposal. The demo focuses on what a resident can see after filing, including who has each job, what proof moves the work forward and when a repair is late. [MCD complaint channels](https://mcdonline.nic.in/portal/feedback), [DJB grievance procedure](https://delhijalboard.delhi.gov.in/jalboard/grievance-redressal-mechanism), [PWD portal](https://www.pwddelhi.gov.in/Home/DDOList)

Road width can help frame a question about ownership. The 2012 transfer applied to existing MCD roads with a right of way of at least 60 feet, and the 2025–26 Economic Survey shows that several agencies maintain Delhi roads. The 2017 PWD monsoon order describes cleaning drains alongside PWD roads. A specific road or drain still needs asset-level evidence. Manhole cover shape remains an unverified personal observation as an ownership clue. [PWD transfer filing](https://www.greentribunal.gov.in/sites/default/files/news_updates/REPLY%20BY%20R-8%20PWD%20GNCTD%20IN%20OA%20NO.%20559%20of%202022%20SANJEEV%20JAIN%20VS%20MUNICIPAL%20CORPORATION%20OF%20DELHI%20%26%20ORS.pdf#page=2), [Delhi Economic Survey, Chapter 12](https://delhiplanning.delhi.gov.in/sites/default/files/2026-03/economic_survey_english_0.pdf#page=242), [indexed PWD Monsoon Order PDF](https://pwddelhi.gov.in/writeread/Road/MonsoonBook2017.pdf#page=6)

Road restoration can fall to different parties. Asianet Newsable reported a special MCD permission for DJB to arrange restoration after excavating for a specific water project. It also reported that under dig and deposit the road-owning authority carries out the repair. The current demo uses the road owner for new rebuilding jobs; per-project restoration settings are not built. [Asianet Newsable, 20 November 2026](https://newsable.asianetnews.com/india/mcd-approves-special-dig-and-restore-permission-for-djb-under-world-bank-water-project-in-delhi-articleshow-2lymkcv)

## How the demo relates to existing tools

Call Before u Dig helps excavators coordinate with utility owners before work. It supports mapped excavation enquiries, alerts and acknowledgement tracking. Government correspondence treats the notice and the digging permission letter as separate steps. A same-road warning was considered but is not built. CitySetu begins with a citizen report and follows repair jobs, proof, handovers and a public timeline. Its CIFS sample is static and fictional. The CBuD material reviewed describes excavation coordination and does not establish those citizen-facing repair features. [DoT service details](https://eservices.dot.gov.in/call-before-u-dig?page=2), [DoT-hosted government correspondence](https://eservices.dot.gov.in/sites/default/files/circular-notifications/sec-it-letter_l5_users.pdf#page=3)

Waze documents CIFS for partner feeds that can include road closures. The demo will generate a feed with made-up closures and check its format against the published documentation. Map-company submission is outside scope. [CIFS specification](https://developers.google.com/waze/data-feed/cifs-specification?hl=en), [Waze partner feed overview](https://developers.google.com/waze/data-feed/overview?hl=en)

See [ownership research](ownership-research.md) for the source checks, limits and open questions.

## Observations from the requester

The requester’s two MCD 311 screenshots from 22 December 2026 show 15 top-level categories and 18 options under Cleanliness. They include “Sewerage or Storm Water Overflow”, while the options do not clearly identify silt left on a road after cleaning. The other 14 categories were not opened. The app provides a tracking link. In one November 2026 complaint, the requester reports that the record was closed with a response naming DJB, with no transfer or stage-by-stage progress shown. The requester says the problem remained unfixed and they complained repeatedly. Their observation that people may give up is personal experience, not a measured rate. The complaint images contain personal information and are not retained in this repo.

The initial ten demo types were blocked or overflowing sewer; sewage or silt left on the road after cleaning; blocked stormwater drain; waterlogging; missing or broken manhole cover; water pipe leak; damaged road or pothole; road left dug up after work; garbage not collected; and construction debris. Something else preserves unmatched words. A fictional roster demonstrates assignment and escalation; public views omit fictional staff names and contact codes.

## In scope

- **Coverage** — Delhi only, with MCD, DJB and PWD. Show a clear outside-coverage message for NDMC, Delhi Cantonment Board, DDA and any other unsupported jurisdiction.
- **Report** — A mobile-friendly flow takes a sample photo, the resident's description and a few answers. Fixed rules return the probable agency, the reason and a confidence level of Confident, Likely or Unsure. An Unsure result triggers one more question. With two candidates, the Inspector checks the site and the job stays unassigned until the facts resolve it.
- **Handover** — Each accepted report becomes a project with ordered jobs. A passed check of completion proof opens the next job automatically. The project records who is responsible for restoring the road.
- **Tracking** — The public timeline shows completed steps, the current step, the responsible agency or agencies and any job that is late.
- **Road status** — Show crew-reported active closures on reports and shared pages. A static fictional CIFS sample is available. Same-road warnings are not built.
- **Sorting** — AI suggests a type and extracts clues; fixed questions and rules control agency selection, confidence and job transitions. AI-written handover notes are not built.
- **Data** — Eight made-up projects and fictional sample photos and proof. The app is an independent demo.

## Out of scope

Real complaint submissions, agency connections, real project data, real identity accounts, AI photo reading, feed submission to Google or Waze, and places outside Delhi. Areas and assets run by agencies outside the three-agency scope are also excluded.

## Risks

| Risk | How the demo should handle it |
| --- | --- |
| A weak clue looks like certainty. | Give a plain-language reason and confidence level. Use road width only as a clue and treat cover shape only as an unverified clue. |
| Assets on one road have different maintainers. | Keep the drain, sewer and road responsibilities separate. Use coverage checks and the joint-inspection path for ambiguity within scope. |
| The next job opens before a repair is complete or opens twice. | Require proof and test repeated completion of the same job. |
| A project needs a different road restoration arrangement. | Use the road owner for new rebuilding jobs; older histories retain their original assignment. |
| Public updates or map data look like real government work. | Label sample reports, photos, proof and closures as fictional. Use made-up data throughout and keep publication within the demo. |
| The agent adds details the resident never provided or writes an incorrect status. | Preserve missing fields and compare drafts with the structured report and recorded job state. |
| A warning suggests more than the app knows. | Not built. The demo has no same-road warning or live utility inventory. |

## How we will know it works

Historical Stage 1 proposed checks follow; later decisions changed the scope. Same-road warnings and per-project restoration settings were not built; see the current specification and test plan.

1. Across eight made-up projects, exercise the ten report types across the seed projects and additional test cases, all three confidence levels, both road restoration arrangements, a late job, a same-road conflict and a closure. Include an outside-coverage check in the demo.
2. Repeating the same structured report gives the same route, confidence and reason. Width or shape alone cannot produce a Confident assignment. A known outside-coverage location shows the coverage message and creates no assigned work.
3. For an ambiguous in-scope report, the app asks one extra question. With one candidate, fixed rules offer the job with ownership unconfirmed. With two, the Inspector sees the candidates and records site facts and proof.
4. An unfinished job or a completion missing proof leaves the next job closed. Valid completion opens the next job once, with the project-specific agency. The public timeline shows the change and marks only open jobs past their due date as late.
5. A second planned underground job on the same road produces a warning. A job on a different road produces no same-road warning.
6. Sample closures can be parsed and match the required fields and relevant rules in the Waze CIFS documentation. The demo submits no data to agencies or map companies.
7. On a phone-sized screen, a resident can add the sample photo, submit the sample report and find the current owner and late jobs. Agent drafts use only the report and recorded progress, and the agent cannot assign work or change its status.

On 2026-12-23 the requester decided that only fixed rules can route work. Agencies accept jobs, record what they find, and submit proof. A passing check still opens the next eligible job automatically.
