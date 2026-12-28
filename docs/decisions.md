# Decisions

All dates are in IST. These decisions describe the demo. Source details and limits are in [ownership research](ownership-research.md).

| Date | Decision | Reason | Rejected option |
| --- | --- | --- | --- |
| 2026-12-22 | Focus on how jobs move after a citizen reports a problem. | Existing tools already accept complaints. The project demonstrates who has the job, what completes it and who acts next. | Build a complaint form as the main product. |
| 2026-12-22 | Use fixed rules for agency, confidence and job transitions. Use the Router agent for questions, structured text and drafts. | The same input should yield a repeatable and explainable routing decision. | Let the agent choose the owner or advance jobs. |
| 2026-12-22 | Ask one follow-up when the result is Unsure. Use the inspection path when two in-scope candidates remain. See the 2026-12-23 decision. Show outside coverage for unsupported agencies. | This makes uncertainty visible and avoids creating work for an unsupported agency. | Force a single agency assignment for every report. |
| 2026-12-22 | Treat right of way of at least 60 feet as a historical clue. Resolve a road segment using asset-specific evidence or a made-up project record. | The official 2012 record covers roads previously held by MCD, and current aggregate data shows multiple maintainers. | Infer ownership citywide from road or carriageway width. |
| 2026-12-22 | Preserve the cover-shape observation as unverified. Leave shape out of agency selection. | The DJB schedule describes round covers for some designs. Official material checked does not establish an exclusive shape-to-agency mapping. | Use square versus round as an agency shortcut. |
| 2026-12-22 | Set restoration responsibility per made-up project and require completion proof before the next job opens. | Dig and restore and dig and deposit can put the same type of repair under different parties. The public timeline needs a reliable handover event. | Send every road repair to the road owner or open the next job immediately. |
| 2026-12-22 | Warn about scheduled overlap within the demo and describe CBuD as an existing pre-dig coordination tool. | CBuD already supports utility-owner lookup, alerts and acknowledgement tracking. The demo follows citizen reports and repair progress. | Claim the demo is the first pre-dig coordination tool or make it an excavation permission system. |
| 2026-12-22 | Check a sample closure feed against CIFS locally and keep it within the demo. | The format can be demonstrated using fictional closures. Real Waze feeds use a partner process. | Submit the made-up feed to a map company. |
| 2026-12-22 | Keep Stage 1 to research, scope and repository setup. Use the GitHub handle in commit metadata and credit project contributors in the MIT License. | Stack choices and implementation belong in Plan. The handle and GitHub noreply address keep the author's private email out of history. | Pick implementation tools now or use a private email in Git metadata. |
| 2026-12-22 | Adopt the revised problem statement and demonstrate sorting, routing and proof-based handover through citizen confirmation. | The requester updated the product story and identified ambiguous categories and a complaint closed without an observed transfer. | Treat AI sorting alone as the complete product. |
| 2026-12-22 | Keep fictional staff in one demo file and use fixed staff assignment rules. | Show responsibility and escalation without publishing personal contacts. | Use AI to choose a person or put staff in a database table. |
| 2026-12-22 | Cut repeat matching, the closures map, dig warnings, then AI-written questions and notes in that order. Keep AI sorting, routing, proof and citizen confirmation. | The requester made sorting part of the core demo. | Cut AI sorting. |
| 2026-12-22 | Include the Assistant Commissioner in the sanitation chain, for 25 fictional staff total. | The 2017 chart places that post between Sanitary Superintendent and Deputy Commissioner. | Skip the intermediate post. |
| 2026-12-22 | Split already verified Delhi pins at 77.23° E for fictional staff wards. Defer work on issues 11–14 until the live core milestone. | Staff need stable demo coverage, and the Friday milestone prioritizes the core flow. | Present fictional wards as administrative boundaries. |
| 2026-12-22 | Keep the handover history append-only. Treat one action and its automatic offers as one update. | Replaying the same action ID must leave the history unchanged. A future database transaction must still serialize concurrent writes. | Store a separate mutable job status. |
| 2026-12-22 | Give rework a fresh deadline and publish fixed reason labels with acting posts. | Rework gets time and residents see why it happened while typed notes stay private. | Reuse deadlines or publish notes. |
| 2026-12-22 | Use Cloudflare Workers static assets for the website. | The user chose Cloudflare for a simple static site and its free static asset requests. | Use Vercel hosting. |
| 2026-12-22 | Compute each action from shared domain rules and append it inside a locked, version-checked transaction. | Retries stay safe without copying rules into SQL. | Store a second set of routing and handover rules. |
| 2026-12-22 | Use a sourced Delhi outline with a 500 m confirmation buffer, private image uploads, and hourly retention. | The demo can avoid guessing near the boundary and remove expired visits without public access to their photos. | Trust the browser to supply coverage or ownership. |
| 2026-12-23 | Use the new default server key and Kolkata day for demo dates. | Seed histories stay useful as the demo date changes and the server works beyond the legacy key transition. | Use fixed historical dates or a legacy server key. |
| 2026-12-23 | Keep links stable until reset and limit each visitor to 20 personal reports and 20 photos. | Repeated sharing preserves links. Locked report creation and 20 fixed photo slots bound storage under retries and concurrent requests. | Rotate links on each request or allow unlimited uploads. |
| 2026-12-23 | Keep the Mumbai migration ledger and repository filenames in sync. | The Supabase connector assigned versions when applying the two migrations. The repository records those same versions for future deployment checks. | Keep mismatched local migration timestamps. |
| 2026-12-23 | Keep agency actions to accepting work, recording what is on site, and submitting proof. Fixed rules assign work and allow one crew correction. Send ambiguous findings and later disagreements to the Inspector. Keep the passed-check handover. | Responsibility follows the reported facts and can be explained from immutable history. | Agency rejection or destination selection. |
| 2026-12-23 | Record road type on sewer and pipe reports and resolve a missing clue during the passing repair check. DEMO01 starts at DJB and hands off to MCD. DEMO07 routes after an Inspector site check. | A colony or PWD road is an unverified R07 clue. Passing the repair check can open rebuilding immediately. | Ask an Inspector to select a road owner. |
| 2026-12-27 | Show crew-reported road status on the report and shared page. Use an independent static CIFS sample. | Server timestamps distinguish road impact from job due dates. Fictional feed geometry keeps reports and visitor pins outside map data. | Closures page, closures map, GeoJSON and feeds built from visitor reports. |

## Stage 3B core screens

- TanStack Router generates the route tree from `src/routes`. Cloudflare's single-page fallback serves deep links. The original shared menu covered Report, Projects, Agency desk and Closures.
- The original core screens used anonymous visitor sessions and direct owner reads. The 23 December decision below replaces those reads with server views.
- A confirmed report or job action keeps one request ID across retries. A completed photo upload is reused when the same image is retried. The browser redraws photos to JPEG before upload.
- Public links use the hosted public projection with the Kolkata date. The citizen timeline includes the public history before creating a share link.
- Phone-size CI tests intercept the browser's fake Supabase origin. The hosted anonymous flow is checked separately.
- Visitors may use their own location. The app shows browser accuracy and lets the visitor edit or remove the pin. On 2026-12-23 the device and manual views switched to OpenStreetMap streets, centered on the pin. The map service receives tile requests for the approximate area being viewed. [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/). Only the confirmed pin is saved. Seven-day cleanup removes the exact pin, and shared timelines show the rounded location. Repository fixtures and screenshots remain fictional.
- If intake already asked about the road or who cleaned a drain, the extra routing question asks whether a sign names an agency. A visitor who is unsure can keep the first answer.
- The date stays forward-only between resets. Reset and starting a fresh visit return it to today's Kolkata date.
- Vite reads the public browser connection from `.env.production` in both Cloudflare builds. My reports puts visitor reports before samples.


## Optional report sorting

- On 2026-12-24 Ritesh chose free Gemini 3.5 Flash-Lite first and OpenRouter Qwen as backup, accepting that Google may use the words to improve its products. If both fail, use word matching. The visitor chooses whether to ask and makes an unchecked statement that they are 18 or older and outside the EEA, Switzerland and the UK. Only cleaned words reach providers; no photo is read. AI suggests a type and fixed rules choose responsibility.
- On 2026-12-23 the word backup started combining key terms across Hindi, English and common mixed spellings. Ties open a choice before any report can be sent.
- The feature flag is off in default builds. Without a usable model or reply within eleven seconds, the screen uses catalog matches. The public catalog listed all three models on 23 December 2026. The DeepSeek prices had risen to $0.300 prompt and $1.200 completion per million tokens. The request caps now match the checked per-model prices.
- Reserve both quotas inside one Postgres transaction, with a row lock for each Kolkata day. The site total contains no visitor data. Reset cannot restore quota. Removing the anonymous user deletes the visitor counter through its foreign key.
- The evaluator uses invented agent cases and leaves holdouts out. It reports coverage, Hindi scores, elapsed time and actual usage cost when authorised later. It has only been typechecked.

## Citizen and agency sides

On 23 December 2026 the requester chose separate, tab-scoped Citizen and Agency screens. Edge Functions validate the anonymous visitor and send only the fields the selected side can use. Removing browser table and photo reads makes this true of the data sent over the network. There is no real login. Anyone using the demo can open both sides of their own copy. Real use would need verified agency accounts.

The same decision routes garbage and construction debris to MCD Sanitation with ownership unconfirmed, including when a report or a site check names another agency. Outside coverage stays outside.

Release in this order after approval. Deploy the Edge Functions, merge and check the new site, then apply the read-revocation migration. The previous site still reads directly.

- On 2026-12-24 Ritesh set Gemini’s deadline to seven seconds and the total server deadline to eleven seconds; the browser waits two seconds longer. Grounded facts from the citizen’s words again fill editable clues before fixed-rule routing.

## Stage 3E Delhi routing and handovers

- The requester reported that a live test of a real case exposed gaps in routing, handovers and site evidence. This change uses fictional reproductions.
- Version 2 routes cover reports by the water below and asks for worksite digging before offering the road owner rebuilding. Stored histories retain the prior rules.
- Only the Inspector opens linked jobs. Sewer first is a suggested project order. It carries no official authority. The Inspector can change the order and puts road rebuilding last.
- The Inspector confirms the whole problem before citizen confirmation. Multi-job Not fixed returns to the Inspector as a fresh site check with completed proof intact.
- Active desks and open Inspector checks get cleaned earlier findings and signed photos. Opening the map is optional and uses the displayed pin.

## Current provider configuration

Ritesh says the live demo has no OpenRouter key and the backup has never been tested live. Gemini is tried first; on failure the live demo falls back to word matching. The earlier provider choice above is historical.

## Stage 3F sorting

- Step 1 centralizes the catalog, practice wording, questions and source references in the sorting knowledge file. Existing histories preserve their earlier routing behavior. New projects can open an unassigned site check with three candidate agencies.
- A board can narrow the eligible agencies. A board that conflicts with the rule remains a recorded fact, and the offer shows ownership unconfirmed when the fixed rule leaves one candidate.
- The intake asks up to three fixed questions, then asks the citizen to confirm a summary. The server reconstructs the three eligible pairs from the words and answers before opening linked jobs. Other connected reports and unclassified faults go to the Inspector when the pin, photo and words are present.

- Exact facts about the cover or the cleaning crew take precedence over the road clue. Citizen and desk views replay the ownership decision version stored when the project was created.

## 24 December rule change and holdout

The current rule sends a one-job citizen Not fixed back to that crew; a multi-job Not fixed opens an unassigned Inspector site check and preserves finished proof. Road rebuilding goes to the road owner, not the digging agency. Older histories retain their original rules. H12 is a holdout and must not be used for tuning.
