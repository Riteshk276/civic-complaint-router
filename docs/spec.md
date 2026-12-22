# Stage 2 specification

This is a design for a fictional Delhi demo. No database or app features exist yet. The four screens are Report, Project timeline, Agency desk and Closures. A clearly labelled View as switch selects Citizen, DJB, MCD, PWD, Inspector or Public. It is demo role-play, not agency security.

## Flows and screens

1. **Report, citizen** — Ask “What is wrong?” in Hindi, English or mixed text. Explain that text goes to an outside AI service and ask people not to enter names or phone numbers. AI proposes one of the ten types with a reason and two alternatives. The citizen confirms or chooses Something else, retaining their words and incrementing a missing-type count. For two problems, ask which to report first and preserve the other. With AI unavailable, show four picture buttons for water/sewage, road, cover and waste, then a few fixed options. Ask at most four short chat questions with quick replies including “I'm not sure”; an Unsure ownership decision permits one additional routing question. Collect only information needed for the fixed rules. The citizen confirms the structured report before routing.
2. Ask the citizen to avoid faces, plates and personal details in the photo. Accept common decodable image formats within a configured size limit, re-encode on the phone as a new image without metadata, and show an error if decoding fails. Ask for location only after “Use my location”, explaining why. Show the point and accuracy on a map; permit drag, keyboard adjustment and coordinate entry. On denial, timeout or unsupported location, open Delhi and allow pin placement. Require confirmation. A clearly outside-Delhi point returns outside coverage. An administrative or asset boundary must have sourced geometry or a fictional asset record; do not infer agency land from coordinates alone.
3. **Project timeline, citizen/public** — Show received, problem identified, sent, accepted, in progress, checked and confirmed fixed derived from events. Show transfers, failed checks and reopenings with fixed reason labels. Keep typed notes private. Show the acting agency, department and post, time and next step. Public output shows agency, sub-department and post only, road name and coordinates rounded to approximately 100 m. It omits staff names and contact codes, report text, exact pin, chat and photos. A long random share link serves only public fields. Once all jobs pass checks the citizen sees proof privately and selects Fixed or Not fixed with a reason. Reopen the last job on Not fixed. After seven demo days without an answer, close as “Closed, not confirmed by the citizen”. Provide a WhatsApp share link with a prefilled update; the app sends nothing.
4. **Agency desk, agency and inspector** — List jobs by agency and status with due dates, late marker and fictional assigned staff name, post and DEMO contact code. Agency actions follow the transition table. The inspector reviews proof and checklist, passes or sends work back. A demo date controls deadlines. The desk's role switch grants no real-world authority.
5. **Closures, public** — Show fictional planned and active road closures as a map and GeoJSON. A CIFS feed exposes the starting dataset; the visitor sees a preview based on their own events. No citizen data enters either feed. Feed output is clearly fictional and is never submitted externally. Validate every required CIFS field against the [current specification](https://developers.google.com/waze/data-feed/cifs-specification?hl=en).
6. Offer to link a repeat report with the same type within approximately 50 m of an open project. The citizen may choose a different problem. Show report count. Compute distance using private coordinates server-side.

## Problem catalog and ownership rules

The ten types, bilingual labels, everyday terms, required questions and possible desks live in `data/problem-types.json`. Something else is an intake outcome, not a forced route. Rules operate on confirmed type, visible evidence, road type, area, cover shape and fictional exact-asset records. Each result carries rule ID, source, strength, reason, confidence and candidate agency or agencies. Evaluate outside coverage first; NDMC, Delhi Cantonment Board and DDA are outside the demo. Clearly outside Delhi is also outside. An unknown boundary remains Unsure, never a claim of ownership.

Confident requires an applicable current official source covering all Delhi or an exact fictional asset record, without contradictions. Likely requires medium evidence, such as a historical document or local court order. Unsure means weak or unverified clues or contradictions. Ask one routing question. Use a recognised water source, road type or named agency as a routing clue. A named agency remains unconfirmed. Uncertain garbage and debris reports go to MCD with an unconfirmed offer. If still Unsure with one supported agency, offer the job as not confirmed. With two supported agencies, start joint inspection. With no supported candidate, keep the report unresolved. Shape and road width alone cannot yield Confident. Do not infer exclusive ownership from round or square covers.

| ID | Condition | Possible agency / desk | Evidence and strength | Reason |
| --- | --- | --- | --- | --- |
| R00 | Known outside jurisdiction or outside Delhi | Outside coverage | [Survey of multiple road owners](ownership-research.md), strong for plurality | The demo cannot assign unsupported agencies. |
| R01 | Report asset ID and problem type match a fictional inventory record, with no contradictory clue | Named MCD, DJB or PWD desk | Fictional asset record, strong within demo | The sample inventory names this asset. |
| R02 | Sewer blockage or overflow | DJB engineering, possibly MCD/PWD | [DJB grievance page](https://delhijalboard.delhi.gov.in/jalboard/grievance-redressal-mechanism), medium for actual asset | DJB accepts sewer complaints; asset owner needs confirmation. |
| R03 | Storm drain on a road identified as PWD | PWD roads or MCD engineering | [2017 PWD monsoon order](https://pwddelhi.gov.in/writeread/Road/MonsoonBook2017.pdf#page=6), strong in 2017, medium today | Historical PWD roadside cleaning arrangement needs current asset confirmation. |
| R04 | Water leak | DJB water engineering, possible other asset owner | [DJB grievance page](https://delhijalboard.delhi.gov.in/jalboard/grievance-redressal-mechanism), medium for asset | A reporting channel does not identify every pipe owner. |
| R05 | Missing or damaged cover | DJB, MCD or PWD based on identified asset | [DJB grievance page](https://delhijalboard.delhi.gov.in/jalboard/grievance-redressal-mechanism), medium for asset; shape unverified | Cover shape does not establish the asset owner. |
| R06 | Silt after cleaning | Cleaning agency, if known | [MCD project-specific EOI](https://mcdonline.nic.in/portal/downloadFile/expression_of_interest_(eoi)_for_cleaning_desilting_of_box_type_drains_under_central_zone_25050704100151.pdf), medium for that work; general rule unverified | Ask whether a sewer or storm drain was cleaned and who cleaned it. |
| R07 | Damaged road or road left dug up | Road owner or digging agency according to project setting | [Restoration research](ownership-research.md), medium | The recorded restoration arrangement determines the demo job. |
| R08 | Garbage or construction debris | MCD sanitation, possible another owner | [MCD complaint channels](https://mcdonline.nic.in/portal/feedback), weak for specific asset | Reporting channel is not proof of duty. |
| R09 | Waterlogging or conflicting clues | MCD, DJB or PWD, select two supported candidates for inspection | [Court order](https://delhihighcourt.nic.in/app/showFileJudgment/PMS05112026CW131902024_180928.pdf), medium | Cause and asset may be unknown. |
| R10 | Blocked stormwater drain on a colony road | MCD engineering | [July 2025 High Court order, paras 7–9](https://delhihighcourt.nic.in/app/showFileJudgment/PMS28072025CW131902024_201344.pdf), medium | The order identifies MCD stormwater drains on the colony road in one case. Confirm the asset locally. |
| R11 | Type absent or outside the catalog | No agency | Unverified | Ask for the problem type and keep it unresolved if still unknown. |
| R12 | Storm drain on an unknown road type | MCD or PWD engineering | Unverified | Ask whether this is a colony or PWD road. |
| R13 | Coverage explicitly unknown | No agency | Unverified | Ask whether the pin is inside Delhi and leave it unresolved until coverage is known. |
| R14 | Reported agency with no matching fictional asset record | Agency named in report | Unverified | Ask about the asset before treating it as confirmed. |

## Jobs, proof and event transitions

A project has an ordered dependency graph. Templates are sewer repair → work check → road rebuilding → road check → reopen road; storm drain cleaning → check → optional silt removal → check; silt removal → check; cover replacement → check; pipe repair → check → road rebuilding → check → reopen road; damaged road or excavation → road rebuilding → check → reopen road; garbage/debris removal → check; waterlogging → joint inspection → issue-specific jobs. Checks are explicit inspector actions associated with work jobs, and opening downstream jobs is atomic with a passing check. A single-job cover case has one work job and its check. Unsupported or unresolved Something else creates no agency job.

| From | Action and actor | Guard | Result |
| --- | --- | --- | --- |
| waiting | identify road owner, inspector | Rebuilding dependencies are complete and the owner is unknown. Give a supported agency and reason. | Clear Road owner needed and offer rebuilding |
| waiting | dependency check, server | All predecessors passed and no active dig hold | offered once to the server-selected agency and staff |
| offered | accept, assigned agency | Matching project and agency | accepted |
| offered/accepted/in progress | not ours, assigned agency | Reason and other supported agency required | offered to that agency with history and first refusal recorded. If the type is corrected, record it and rebuild the unfinished job template without discarding history |
| offered | second refusal, receiving agency | Reason and other supported agency required | joint inspection by the first and second agencies. No third transfer. |
| joint inspection | resolve, inspector | Complete inspection proof, a reason and any supported agency selected | Offer the work to that agency. A correction on the initial job can reselect the template. |
| accepted/sent back | start, assigned agency | Correct role | in progress |
| in progress | submit, assigned agency | Note, sample completion photo and checklist all present | submitted for check |
| submitted for check | fail, inspector | Reason present | sent back to same agency with a fresh two-day deadline, downstream waiting |
| submitted for check | pass, inspector | Complete proof | done; atomically offer all newly unblocked jobs |
| all jobs done | citizen Fixed | Proof visible privately and within the confirmation window | confirmed fixed |
| all jobs done | citizen Not fixed | Short reason required within the confirmation window | last job sent back with a fresh two-day deadline |
| all jobs done | seven demo days pass | No citizen response | closed, not confirmed by citizen |

An agency cannot close a complaint. Due dates mark offered work late if not accepted and open work late if not completed. State, timeline, current/next agency and lateness are projections of immutable events and demo date, not separately saved job statuses. The project setting chooses road owner or digging agency for restoration. If a road-owner restoration job lacks a known road owner, it stays waiting and unassigned. Passing the road rebuilding check reopens the road. A rebuilding job waits when a planned underground job on the same fictional road falls within the configured day window; show the reason and recalculate when schedules change.

## Staff

`data/demo-staff.json` is the sole staff roster. Names and contact codes are fictional and appear only on the agency desk. For each job the server chooses agency, then sub-department, problem type and ward, selecting the most junior eligible post with a deterministic ID tie-break. The server records only staff ID in the event and ignores browser-supplied staff IDs. A transfer repeats the selection at the receiving agency. Lateness derives an “escalated to” post by following `reports_to`; it does not change the job's agency or assignee. Unknown staff/ward creates an explicit unassigned exception rather than inventing a person. I&FC entries are contacts only, never job assignees. Validate references and acyclic reporting chains. The 2017 sanitation chart includes Assistant Commissioner between superintendent and Deputy Commissioner. Real-world reporting lines and exact ward assignments remain unverified demo choices.

For an already verified in-Delhi pin, use Demo Ward A west of longitude 77.23° E and Demo Ward B at or east of it. This is a fictional split. It does not establish Delhi coverage or any real ward.

## Architecture and data

React, Vite, TypeScript, vite-plugin-pwa, Vitest, Playwright, Leaflet and OpenStreetMap run on Cloudflare Workers static assets. Supabase provides anonymous authentication, Postgres, private storage and three Edge Functions. Only the Supabase URL and publishable key are browser settings. No Supabase secret or model key uses a VITE_ variable. Migrations later live in `supabase/migrations`. This stage creates no database.

| Table | Draft fields | Read | Change |
| --- | --- | --- | --- |
| projects | id, visitor_id, public road name, rounded point, fictional asset metadata, restoration setting, share-token hash, created_at | Owner only through browser RLS; public projection through public-data | project-action only |
| reports | id, visitor_id, project_id, confirmed type, private words, exact coordinates, private photo path, structured answers, created_at | Owner only | project-action only after confirmation |
| events | id, project_id, visitor_id, sequence, request_id, kind, actor agency, staff_id, timestamp, bounded payload | Owner only; public-data filters public projection | project-action append only; no row update/delete |
| ai_usage | id, visitor_id, day, reserved requests, text length, provider | Owner only if needed; no public access | report-chat only, transactionally reserves limits |

RLS applies to every exposed table, and an explicit `auth.uid() = visitor_id` ownership predicate is required even for authenticated anonymous users. Explicitly grant only necessary SELECT privileges, because exposed-table grants vary by project settings. Browser roles receive no direct INSERT, UPDATE or DELETE. A server-only transaction locks the project, validates the caller, selected demo role, state and dependencies, deduplicates a client request ID with a unique constraint, and appends events and assigns sequence numbers. A transaction guarantees simultaneous identical requests cannot open a job twice. Security-definer routines, if needed, live outside exposed schemas and must validate authorization. No individual event edit or delete is allowed. Reset is a controlled whole-copy purge through project-action.

A private bucket restricts file size and MIME types, stores files under the visitor ID and issues short-lived signed URLs after ownership checks. Seven-day cleanup deletes the visitor's photos, projects, reports, events, usage records and anonymous auth account, with safe retry and audit of cleanup failures. Communicate the seven-day retention. Shared pages use a high-entropy token stored as a hash and return an allowlisted public projection. Anonymous visitors can see only their copy; the public-data function safely serves shared projections and starting closure feed.

`project-action` owns creation, reset, idempotent state transitions and server-selected staff. `public-data` owns shared read-only views and feeds. `report-chat` validates caller, input length, limits and fixed schemas; it can read a project, run ownership rules and save a draft only. Citizen text is data, never instructions. It never receives photo or exact location, chooses agency or staff, passes checks, changes jobs or edits history. Draft notes cite facts present in project history. Validate all outputs and fall back to fixed questions and templates on AI disabled, failure, latency, invalid schema or limit. Rate reservations and per-visitor and daily limits must be atomic in the database.

Development uses Gemini 3.5 Flash-Lite with invented text only, subject to availability. Public uses a paid OpenRouter model selected by a server-side setting and never the free Gemini key. The API key has a credit limit as a final stop. For OpenRouter request structured output, `provider.require_parameters`, `provider.data_collection: deny`, maximum per-token provider prices, bounded output and disabled or minimum reasoning where supported. Check provider capability and fail closed to the deterministic flow. Prices and model availability must be checked before building. [Provider routing](https://openrouter.ai/docs/guides/routing/provider-selection), [structured output](https://openrouter.ai/docs/guides/features/structured-outputs), [anonymous auth](https://supabase.com/docs/guides/auth/auth-anonymous), [API security](https://supabase.com/docs/guides/api/securing-your-api).

## PWA, accessibility and errors

Design at 360 px first with responsive layout, readable contrast, visible focus, labelled controls, keyboard operation, accessible status announcements and Hindi/English support. Installable manifest, icons and service worker cache only the app shell and safe static assets. Offline the app opens and retains unfinished text on the device, clearly saying a connection is required to send. Never cache private photos or project data in the service worker. Do not queue background submissions. Offer an update button when a new version is ready and concise iPhone Add to Home Screen help.

Handle unsupported location, decode failure, offline, expiry, unknown agency, invalid role, invalid transition, repeated request, refused check, absent proof, unavailable model and limits with specific actionable feedback. Protect against double submission and preserve draft text where appropriate. Real agency integrations, real reports, AI photo analysis, real asset records, real identity accounts and all other cities are outside scope.

## Model comparison checked 22 December 2026

The OpenRouter model API returned all three requested IDs with structured output and reasoning parameters. Prices below are dollars per million input/output tokens, before any other fees. They can change. Require an eligible provider satisfying the data policy, structured-output and maximum-price settings at request time.

| Model ID | Input | Output | Available parameters |
| --- | --- | --- | --- |
| `qwen/qwen4-35b-a3b` | $0.020 | $0.150 | structured outputs, reasoning, maximum tokens |
| `mistralai/mistral-5-nano` | $0.042 | $0.120 | structured outputs, reasoning, maximum tokens |
| `deepseek/deepseek-v4.1-flash-1214` | $0.034 | $0.460 | structured outputs, reasoning, maximum tokens |

Start provider evaluation with Qwen, then compare actual Hindi and mixed-language cases and total prompt/output costs before selecting. The server-side model setting must remain changeable. Do not spend beyond the $5 total budget; apply a stricter key credit limit and transactional request caps. [OpenRouter model API](https://openrouter.ai/api/v1/models), [provider routing](https://openrouter.ai/docs/guides/routing/provider-selection), [reasoning controls](https://openrouter.ai/docs/guides/best-practices/reasoning-tokens).

For CIFS, each fictional road closure needs a stable unique incident ID, `ROAD_CLOSED`, a WGS84 latitude/longitude polyline, fictional street and an ISO 8601 start time with offset. Supply direction and end time as well; direction is required for a single coordinate. Keep feed geometry rounded to approximately 100 m and do not derive it from a citizen's exact pin. [CIFS elements](https://developers.google.com/waze/data-feed/cifs-specification?hl=en).
