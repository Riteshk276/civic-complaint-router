# Demo specification

The entry screen offers Citizen and Agency. Agency opens a choice of MCD, DJB, PWD or Inspector. Citizen has Report and My reports. Agency has Desk. My reports puts visitor reports ahead of eight marked samples. The selection stays in the tab. Switch side returns to the entry screen and keeps the demo date and data. The anonymous visit starts only after a selection when a screen needs data. Shared links are read-only and open without a selection or menu. There is no real login. Anyone using the demo can open both sides of their own copy. Real use would need verified agency accounts.

## Flows and screens

1. **Report, citizen** — The visitor describes the fault in simple words. Gemini sorts cleaned words on the live site, with OpenRouter and local word matching as fallbacks. The app asks up to three fixed questions, then shows a plain-language summary for confirmation. Separate problems can be reported one at a time. A first No returns to “What can you see?”. A second No or unresolved report goes to an unassigned Inspector site check when it has an in-Delhi confirmed pin, a photo and at least two words. Otherwise the browser keeps the draft and asks for the missing details. The entry screen, My reports and the desk offer Reset demo. Existing visits can still read a saved demo date.
2. Ask the citizen to avoid faces, plates and personal details in the photo. Accept common decodable image formats within a configured size limit, re-encode on the phone as a new JPEG with a 1280 px maximum side and quality 0.75, without original metadata, and show an error if decoding fails. Ask for location only after “Use my location”, explaining why. Explain that the exact confirmed pin is private to the visit and removed by seven-day cleanup, and shared links show it rounded to approximately 100 m. Place the device position and show accuracy. Open OpenStreetMap streets at the pin for device and manual locations. Explain that the map service can see the approximate area viewed. Keep drag, keyboard adjustment and coordinate entry. On denial, timeout or unsupported location, offer manual placement on the Delhi map. Require confirmation. A clearly outside-Delhi point returns outside coverage. An administrative or asset boundary must have sourced geometry or a fictional asset record; do not infer agency land from coordinates alone.
3. **Project timeline, citizen/public** — Show received, problem identified, sent, accepted, in progress, checked and confirmed fixed derived from events. Show automatic routing, site checks, failed checks and reopenings with fixed reason labels. Old transfer and joint inspection events still replay. Keep typed notes private. Show the acting agency, department and post, time and next step. Public output shows agency, sub-department and post only, road name and coordinates rounded to approximately 100 m. It omits staff names and contact codes, report text, exact pin, chat and photos. A long random share link serves only public fields. The citizen can read their original words, confirmed answers, exact pin and report photo. They see photos and checklists for work that passed its check. Once all jobs pass and the Inspector confirms the whole problem is fixed, the citizen can select Fixed or Not fixed with a reason. The reason is cleaned of phone numbers and email addresses and shared with the agency that gets the job back and with the Inspector at the next check. With one job, Not fixed returns it to the assigned crew. With multiple jobs, Not fixed opens a fresh unassigned Inspector site check and preserves completed jobs and proof. After seven demo days without an answer, close as “Closed, not confirmed by the citizen”. Provide a WhatsApp share link with a prefilled update; the app sends nothing.
4. **Agency desk, agency and inspector** — List jobs by agency and status with due dates, late marker and fictional assigned staff name, post and DEMO contact code. Agency actions follow the transition table. Each agency sees its own jobs, staff, escalation contact, notes and proof, plus public steps and confirmed facts. Offered, accepted, in-progress, submitted and sent-back jobs include the exact pin and report photo. Waiting and done jobs show an approximate point. Active desks and the Inspector on an open check can review the citizen’s cleaned words, earlier site findings, accepted proof and Inspector send-back reasons. Earlier findings omit staff identities and are ordered oldest first. Desk pins and the citizen’s own report pin have an Open map link that opens the displayed point in OpenStreetMap only when pressed. The Inspector sees open site checks (including legacy joint inspections), submitted proof and jobs that need a road type, with the exact pin, report photo and evidence under review. The server computes the allowed buttons and validates the demo date.
5. **Road status** — Active closures appear as a single Road value on the citizen report and shared page. The static CIFS sample contains independent fictional road work. There is no closures page, closures map, GeoJSON export or visitor feed preview.
6. **Not built** — Repeat-report matching and linking are not available.

## Problem catalog and ownership rules

The sixteen supported types, eight out-of-scope groups, bilingual labels, everyday terms, questions and source rules live in `data/sorting-knowledge.json`. Something else remains an unresolved intake outcome. Rules use the confirmed type, visible evidence, road type, area, water source and fictional exact-asset records. Cover shape and position are crew facts. Evaluate outside coverage first. NDMC, Delhi Cantonment Board, DDA, I&FC (large open drains), NHAI, DSIIDC and DUSIB are outside the demo. Clearly outside Delhi is also outside. An unknown boundary remains Unsure.

Likely requires medium evidence, such as a site-specific court order. Confident requires an applicable current official source covering all Delhi or an exact fictional asset record without contradictions. Unsure means weak or unverified clues or contradictions. Offer a sole remaining candidate with ownership unconfirmed. After the ownership question, open an unassigned Inspector site check when two or three candidates remain. Save recognized out-of-scope types with no agency. A sign can narrow the existing candidates. A conflicting sign is recorded and leaves ownership unconfirmed. Older histories retain their routing behavior.

The executable [sorting knowledge rules](../data/sorting-knowledge.json) list the candidates, strength and source dates. [Ownership research](ownership-research.md#stage-3f-sorting-knowledge) explains the limits of the evidence.

### Executable ownership table

These are the ordered catalog rules. More specific matching conditions take precedence. Outside coverage is checked first; unknown location remains unassigned. The site-specific sources do not establish ownership everywhere.

| Type | Conditions | Candidate agencies | Strength | Source |
| --- | --- | --- | --- | --- |
| storm drain | road type = pwd | PWD | medium | [DJB status report to the NGT, minutes of 16 July 2025](https://www.greentribunal.gov.in/sites/default/files/news_updates/Status%20Report%20on%20behalf%20of%20DJB%20in%20OA%20No%201164%20of%202024%20(News%20Item%20titled%20How%20open%20drain%20snuffed%20out%20another%20young%20life%20appearing%20in%20the%20Times%20of%20India%20dated%2027.08.2024).pdf), [PWD Monsoon Book 2017](https://pwddelhi.gov.in/writeread/Road/MonsoonBook2017.pdf#page=6) |
| storm drain | road type = colony | MCD | medium | [Delhi High Court order, W.P.(C) 13190/2024](https://delhihighcourt.nic.in/app/showFileJudgment/PMS28072025CW131902024_201344.pdf) |
| waterlogging | road type = pwd | DJB, PWD | medium | [Delhi High Court order, W.P.(C) 13190/2024](https://delhihighcourt.nic.in/app/showFileJudgment/PMS05112026CW131902024_180928.pdf) |
| cover | road type = pwd | DJB, PWD | unverified | unverified |
| silt | road type = pwd | DJB, PWD | unverified | unverified |
| waterlogging | road type = colony | DJB, MCD | medium | [Delhi High Court order, W.P.(C) 13190/2024](https://delhihighcourt.nic.in/app/showFileJudgment/PMS05112026CW131902024_180928.pdf) |
| cover | road type = colony | DJB, MCD | unverified | unverified |
| silt | road type = colony | DJB, MCD | unverified | unverified |
| cover | water source = sewage | DJB | medium | [Delhi Jal Board grievance redressal mechanism](https://delhijalboard.delhi.gov.in/jalboard/grievance-redressal-mechanism) |
| silt | cleaned by = djb | DJB | unverified | unverified |
| silt | cleaned by = mcd | MCD | unverified | unverified |
| silt | cleaned by = pwd | PWD | unverified | unverified |
| road damage | road type = pwd | PWD | medium | [Delhi High Court order, W.P.(C) 13190/2024](https://delhihighcourt.nic.in/app/showFileJudgment/PMS28072025CW131902024_201344.pdf) |
| road dug | road type = pwd | PWD | medium | [Daily Pioneer on dig and deposit](https://dailypioneer.com/delhi/mcd-clears-dig-and-restore-provision-for-djb-to-lay-1000-km-pipelines) |
| road damage | road type = colony | MCD | medium | [Delhi High Court order, W.P.(C) 13190/2024](https://delhihighcourt.nic.in/app/showFileJudgment/PMS28072025CW131902024_201344.pdf) |
| road dug | road type = colony | MCD | medium | [Daily Pioneer on dig and deposit](https://dailypioneer.com/delhi/mcd-clears-dig-and-restore-provision-for-djb-to-lay-1000-km-pipelines) |
| footpath | road type = pwd | PWD | medium | [PWD maintenance and nodal officer responsibilities](https://www.pwddelhi.gov.in/new-nodal-officers), [PWD Sewa complaints portal](https://pwdsewa.pwddelhi.gov.in/HOME/Index) |
| footpath | road type = colony | MCD | unverified | unverified |
| street light | road type = pwd | PWD | medium | [PWD help desk FAQ](https://pwddelhi.gov.in/faq) |
| street light | road type = colony | MCD | weak | [ANI report on MCD 311](https://www.latestly.com/agency-news/india-news-mcd-launches-mcd-311-mobile-app-to-revolutionize-civic-services-in-delhi-5363160.html) |
| sewer | otherwise | DJB | medium | [Delhi High Court order, W.P.(C) 13190/2024](https://delhihighcourt.nic.in/app/showFileJudgment/PMS28072025CW131902024_201344.pdf), [Delhi Jal Board grievance redressal mechanism](https://delhijalboard.delhi.gov.in/jalboard/grievance-redressal-mechanism) |
| storm drain | otherwise | MCD, PWD | unverified | unverified |
| water leak | otherwise | DJB | medium | [Delhi Jal Board grievance redressal mechanism](https://delhijalboard.delhi.gov.in/jalboard/grievance-redressal-mechanism) |
| waterlogging | otherwise | DJB, MCD, PWD | medium | [Delhi High Court order, W.P.(C) 13190/2024](https://delhihighcourt.nic.in/app/showFileJudgment/PMS05112026CW131902024_180928.pdf) |
| cover | otherwise | DJB, MCD, PWD | unverified | unverified |
| silt | otherwise | DJB, MCD, PWD | unverified | unverified |
| road damage | otherwise | MCD, PWD | unverified | unverified |
| road dug | otherwise | MCD, PWD | unverified | unverified |
| footpath | otherwise | MCD, PWD | unverified | unverified |
| street light | otherwise | MCD, PWD | unverified | unverified |
| garbage | otherwise | MCD | weak | [MCD complaint and feedback page](https://mcdonline.nic.in/portal/feedback) |
| debris | otherwise | MCD | weak | [MCD complaint and feedback page](https://mcdonline.nic.in/portal/feedback) |
| dirty tap water | otherwise | DJB | medium | [Delhi Jal Board grievance redressal mechanism](https://delhijalboard.delhi.gov.in/jalboard/grievance-redressal-mechanism) |
| no water | low pressure = true | DJB | unverified | unverified |
| no water | otherwise | DJB | medium | [Delhi Jal Board grievance redressal mechanism](https://delhijalboard.delhi.gov.in/jalboard/grievance-redressal-mechanism) |
| dead animal | otherwise | MCD | weak | [MCD 311 app listing](https://apps.apple.com/in/app/mcd-311/id1626991180) |
| dirty toilet | otherwise | MCD | weak | [MCD 311 app listing](https://apps.apple.com/in/app/mcd-311/id1626991180) |

Additional rules in `src/domain/ownership.ts`: R00 excludes out-of-scope areas and assets, using the [Delhi Economic Survey](https://delhiplanning.delhi.gov.in/sites/default/files/2026-03/economic_survey_english_0.pdf#page=242); R01 uses an exact fictional asset record (strong); R14 treats a qualifying sign as an unverified clue. A conflicting sign leaves a sole candidate unconfirmed. Other unmatched rules are unverified. Legacy histories retain the legacy rule path.

## Jobs, proof and event transitions

Projects start with a repair or an unassigned site check. The server can also open two ordered jobs from clear, citizen-confirmed facts and an explicit road type. The eligible pairs are sewer then storm drain for dirty water from a side drain and a middle cover, leaking pipe then road above it, and overflowing sewer then road above it. An uncertain road or conflicting facts sends a connected report to the Inspector. If the Inspector confirms separate parts, fixed rules resolve each part and open an ordered chain of two or three jobs. The first is offered and the others appear on their own desks as Waiting. Each predecessor must pass before the next offer. The suggested sewer-first order is a project choice. The Inspector can change the order and puts road rebuilding last. A missing routing fact keeps the site form open. Reports outside coverage or the catalog create no agency job.

| From | Action and actor | Guard | Result |
| --- | --- | --- | --- |
| waiting | record road type, Inspector | An older repair passed without a recorded road type and rebuilding is ready | Apply the road type clue and offer rebuilding |
| waiting | dependency check, server | All predecessors passed and no active dig hold | offered once to the server-selected agency and staff |
| offered | accept, assigned agency | Matching project and agency | accepted |
| accepted, first start | start, assigned agency | Confirm the problem or record a different type or multiple parts with a note and photo | Start work, apply the one allowed automatic correction, or open an Inspector site check. A multi-part finding and a dispute after linked work always go to the Inspector. |
| site check | record site facts, Inspector | Observed problem or ordered parts, required routing facts, note, photo and checklist | Apply fixed rules. A missing fact keeps the check open. The multi-part form omits the sign field. |
| accepted later job or sent back | start, assigned agency | Correct role | in progress |
| in progress | submit, assigned agency | Note, photo and checklist. Sewer, pipe, storm drain and cover jobs ask whether work dug up the road. | submitted for check |
| submitted for check | fail, inspector | Reason present | sent back to same agency with a fresh two-day deadline, downstream waiting |
| submitted for check | pass, Inspector | Complete proof. When no repair is waiting, answer whether the whole report is fixed. Record road type if needed for rebuilding. | Mark this job done. A Yes offers any ready road job. If a crew dug up the road since the last rebuilding and no road job is open, it opens one. Once all work is complete, the citizen can confirm. A No records one to three remaining parts with proof and opens their jobs before rebuilding or confirmation. The rebuilding check asks again. |
| all jobs done | citizen Fixed | Proof visible privately and within the confirmation window | confirmed fixed |
| all jobs done | citizen Not fixed | Short reason required within the confirmation window | Send back the single job or open an unassigned site check for a multi-job report, retaining completed proof. The new repair desks see the cleaned reason. |
| all jobs done | seven demo days pass | No citizen response | closed, not confirmed by citizen |

Agencies can accept work, report site facts and submit proof. Fixed rules permit one automatic correction before linked work. Later disputes go to the Inspector and preserve linked and completed jobs. Version 2 inserts road rebuilding only after confirmed digging, when any other repairs have passed. The passing event and its next offer are appended together. Old histories without a rules version keep their prior transitions and road assignments. Due dates are derived from history. A same-road warning and dig hold are not built.

## Staff

`data/demo-staff.json` is the sole staff roster. Names and contact codes are fictional and appear only on the agency desk. For each job the server chooses agency, then sub-department, problem type and ward, selecting the most junior eligible post with a deterministic ID tie-break. The server records only staff ID in the event and ignores browser-supplied staff IDs. An automatic reroute repeats the selection for the receiving agency. Lateness derives an “escalated to” post by following `reports_to`; it does not change the job's agency or assignee. Unknown staff/ward creates an explicit unassigned exception rather than inventing a person. I&FC entries are contacts only, never job assignees. Validate references and acyclic reporting chains. The 2017 sanitation chart includes Assistant Commissioner between superintendent and Deputy Commissioner. Real-world reporting lines and exact ward assignments remain unverified demo choices.

For an already verified in-Delhi pin, use Demo Ward A west of longitude 77.23° E and Demo Ward B at or east of it. This is a fictional split. It does not establish Delhi coverage or any real ward.

## Architecture and data

React, TanStack Router, Vite, TypeScript, Vitest, Playwright, Leaflet and OpenStreetMap run on Cloudflare Workers static assets. Supabase provides anonymous authentication, Postgres and private storage. The deployed Edge Functions are `project-action`, `public-data` and `report-chat`. They use the default new Supabase secret key and use the Asia/Kolkata date for demo-day defaults. The newest seed event starts on that date and the historical gaps are preserved. The core report uses AI sorting with catalog matching fallback and fixed questions. The road work sample and web app manifest are static assets. Only the Supabase URL and publishable key are browser settings. The committed production environment file provides them to Vite for both Cloudflare builds. No Supabase secret or model key uses a VITE_ variable. Migrations live in `supabase/migrations`. Mumbai runs the private schema and the three functions. The hosted verification is recorded in the Supabase README.

| Table | Draft fields | Read | Change |
| --- | --- | --- | --- |
| projects | id, visitor_id, public road name, rounded point, seed key, create request ID, private share token, created_at | Server-only side views and the shared projection | project-action only |
| reports | id, visitor_id, project_id, confirmed type, private words, exact coordinates, private photo path, structured answers, created_at | Server-only side views | project-action only after confirmation |
| events | id, project_id, visitor_id, sequence, request_id, kind, actor agency, staff_id, timestamp, bounded payload | Server-only side and shared projections | project-action append only; no row update/delete |
| ai_usage | existing visitor usage records | Server only | Reset and visitor cleanup remove these rows |
| report_sort_site_daily | Kolkata day, request count | Private aggregate table. No visitor data | Service-only reservation function |
| report_sort_visitor_daily | visitor ID, Kolkata day, request count | Private table. Visitor deletion cascades | Service-only reservation function |

RLS remains enabled. Browser roles have no private table reads or writes and cannot read the private photo folder. The Edge Function validates the anonymous visitor token, filters by visitor ID, validates the chosen desk and uses explicit side-specific field lists. A missing or out-of-scope detail uses the same 404 response. It checks state and dependencies before writing and returns only that side’s view and the next public step. A service-role transaction locks the project, checks the version used by the function, deduplicates the request ID and appends numbered events. If another action won the race, the function retries against fresh history. A transaction guarantees simultaneous identical requests cannot open a job twice. Security-definer routines, if needed, live outside exposed schemas and must validate authorization. No individual event edit or delete is allowed. Reset is a controlled whole-copy purge through project-action.

The server-only read controls were applied to the Mumbai demo on 24 December 2026 at 08:08 IST, after the separate-side site was published and checked. Hosted checks confirmed that browser reads of the private tables and photo folder are refused.

Each visitor may store 20 photos up to 5 MB each in JPEG, PNG or WebP. A separate limit of 20 reports excludes the eight samples and is checked inside the locked creation transaction after looking for a retry. The function validates the photo format and stores the file under the visitor ID. Only applicable side views include five-minute signed photo URLs. Upload receipts bind a photo to the visitor, upload side and storage object. Seven-day cleanup deletes the visitor's photos, projects, reports, events, usage records and anonymous auth account, with safe retry and audit of cleanup failures. Communicate the seven-day retention. The citizen side receives the same high-entropy share link each time. The token is kept in the private project row. Shared pages return an allowlisted projection without the token. Reset removes the project and invalidates its link. Anonymous visitors can request either side of their own copy; the public-data function serves shared projections.

`project-action` owns private views, creation, reset, idempotent state transitions and server-selected staff. It checks a Delhi boundary and derives the fictional ward. A 500 m buffer around the boundary requires pin confirmation. Without a pin coverage stays unknown. `public-data` owns shared read-only views. `report-chat` validates the same anonymous visitor session and seven-day expiry as `project-action`. It accepts report text only. The browser and function remove email addresses, phone numbers and long number runs before limiting the words to 500 characters. Gemini receives only those words and fixed sorting instructions; OpenRouter receives the same words if Gemini fails. No photo, pin, visitor ID or project ID goes to either provider. The Stage 3F screen uses Continue to begin sorting and sends only cleaned words. The README describes the intended audience and provider data handling. The app does not log or store the AI request and reply. Citizens verify every suggested type. Only the fixed rules select responsibility and change work. Stage 3F uses fixed questions and asks for citizen confirmation of the summary.

Reserve one request in Postgres before inference. A lock on the Kolkata day serializes the site's 200 requests and each visitor's 20 requests. Reset leaves both quota counters in place for that day. Anonymous-user cleanup deletes visitor quota rows by cascade. The site aggregate contains no visitor data and survives both. Only the service role can execute the reservation function.

`OPENROUTER_API_KEY` is an Edge Function secret. `OPENROUTER_MODEL` separately selects one of the three models below. The request requires structured outputs and parameter support, denies data collection, requests zero data retention, caps provider prices and per-request charges, disables reasoning, and caps output. The browser receives a validated type, alternatives, short reason, confidence flag, two-problem flag and grounded facts. Each fact quotes the report words. Agency mentions are clues only when the words describe a sign, a record or completed drain cleaning. Gemini uses the free Gemini 3.5 Flash-Lite model with storage off and minimal thinking, with a seven-second limit. AI_PROVIDERS controls the provider order and defaults to gemini,openrouter. A missing setting, rate limit or rejected answer tries the next provider; an eleven-second total wait falls back to word matching. The build flag `VITE_REPORT_CHAT_ENABLED` defaults to off. Before enabling the feature, the owner can cap the OpenRouter key and require ZDR-only endpoints without Safety Retention or content logging. [Provider routing](https://openrouter.ai/docs/guides/routing/provider-selection), [structured output](https://openrouter.ai/docs/guides/features/structured-outputs), [reasoning controls](https://openrouter.ai/docs/guides/best-practices/reasoning-tokens), [Edge Function authentication](https://supabase.com/docs/guides/functions/auth).


## PWA, accessibility and errors

Design at 360 px first with responsive layout, readable contrast, visible focus, labelled controls, keyboard operation, accessible status announcements and Hindi/English support. The CitySetu manifest and icons identify the app on the home screen. This release has no service worker or background submission queue.

Handle unsupported location, decode failure, expiry, unknown agency, invalid role, invalid transition, repeated request, refused check, absent proof, unavailable model and limits with specific actionable feedback. Offline navigation is not supported; a menu item can open a browser error page. Protect against double submission and preserve draft text where appropriate. Real agency integrations, real reports, AI photo analysis, real asset records, real identity accounts and all other cities are outside scope.

## Model catalog checked 23 December 2026

On 23 December 2026 the public OpenRouter model catalog returned all three requested IDs with structured output and reasoning parameters. Prices below are dollars per million input/output tokens, before any other fees. They can change. Require an eligible provider satisfying the data policy, structured-output and maximum-price settings at request time.

| Model ID | Input | Output | Available parameters |
| --- | --- | --- | --- |
| `qwen/qwen4-35b-a3b` | $0.020 | $0.150 | structured outputs, reasoning, maximum tokens |
| `mistralai/mistral-5-nano` | $0.042 | $0.120 | structured outputs, reasoning, maximum tokens |
| `deepseek/deepseek-v4.1-flash-1214` | $0.300 | $1.200 | structured outputs, reasoning, maximum tokens |

The opt-in evaluation script compares all three models and skips holdouts. With a 500-token output cap and a 120-character reason, the local estimate is $0.041080 for 57 requests. It caps the run at $0.25. It records provider-reported cost, elapsed time and automated outcome checks, including Devanagari cases. It scores a blank report locally and gives credit for identifying two problems or leaving ambiguous and instruction-only text unresolved. Language and grounding quality still need a qualitative review. The Gemini-first release retry on 24 December 2026 scored 18 of 19 development cases. OpenRouter was unconfigured for that run. The server-side model setting must remain changeable. Do not spend beyond the $5 total budget; apply a stricter key credit limit and transactional request caps. [OpenRouter model API](https://openrouter.ai/api/v1/models), [provider routing](https://openrouter.ai/docs/guides/routing/provider-selection), [reasoning controls](https://openrouter.ai/docs/guides/best-practices/reasoning-tokens).

## Road work data

The assigned crew chooses Open, Partly closed or Closed at Start work. A closure needs a Delhi end time after the server's start time and within 30 days. The immutable event stores these real timestamps alongside the demo day. The job due date has no role in the closure. Submit proof can record an early reopening. Otherwise the closure expires at its scheduled end. A restarted job asks again. Older requests can omit the answer.

The citizen report and shared page show only the active Road value. If several jobs have closures, a full closure takes precedence, then the latest end time. Visitor reports show road status but make no map entry because they have no fictional road line. The citizen's pin never supplies geometry.

The static sample at `/road-work.xml` uses independent fictional coordinates and stable IDs. Full closures use `ROAD_CLOSED_CONSTRUCTION` and partial closures use `HAZARD_ON_ROAD_LANE_CLOSED`. Lane counts apply only to partial closures in one direction. The file excludes open and expired records when generated and always includes start and end times with the Delhi offset. It contains no citizen data, staff names, notes or project links. Nothing is submitted to a map service. [CIFS specification](https://developers.google.com/waze/data-feed/cifs-specification), [Waze geometry guidance](https://developers.google.com/waze/data-feed/road-closure-information).
