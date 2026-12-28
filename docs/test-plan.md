# Test plan

Use only fictional inputs. `evals/cases.json` contains 16 ownership and 16 handover cases, eight marked holdout. Do not use holdouts during implementation or tuning. Run them once during final evaluation and report results separately. `evals/agent-cases.json` contains 20 sorting and safety cases in Hindi, English and mixed language. Record failures honestly and add regressions when bugs are found.

Ownership checks include exact demo asset records, old-source confidence, conflicting clues, cover shape pointing the wrong way, outside jurisdictions and one extra Unsure question followed by an unconfirmed offer for one candidate or an Inspector site check for two. Repeat each rule with identical input and verify identical output and rule/source/reason. Check width or cover shape alone never yields Confident. Verify that each of sixteen types offers an applicable desk or a safe unresolved outcome.

Handover checks exercise ordered jobs, proof, failed and passed checks, automatic opening once under duplicate and concurrent requests, rejection of legacy refusal requests, one automatic correction, an Inspector site check after a later disagreement, no agency closure or direct redirection, citizen rejection and reopening, seven-day closure, late jobs, road-owner rebuilding, wrong agency, and legacy repair-setting replay. Test every action from every invalid state. Check a late job displays the correct next reporting post and the correct person receives every job based on agency, sub-department, type and ward. Validate all roster IDs, manager links and acyclic chains. Check the browser-supplied staff ID is ignored.

Repeat matching and dig warning cases H06 and H10 are not built. Their cases stay in the suite catalog.

Privacy checks exercise anonymous ownership across two visitors, direct database writes denied, append-only events, reset scope, private photo URLs, retention cleanup, public share allowlist and rounded points. Assert no name or DEMO contact code appears in public pages, shared links or CIFS. Check that the closures pages, closures map and GeoJSON export are absent. Try prompt injection, untrusted HTML, malformed AI output, provider errors, timeouts and exhausted daily or visitor limits. Check AI never receives exact location or photos and cannot perform transitions.

Use Playwright to verify 360 px layout, keyboard map placement, focus, labels, Hindi and mixed input, rejected and timed-out geolocation, unsupported images, and manifest and icon URLs. Phone screen-reader use is not checked. Check the build contains no service worker; offline use is not built. Check crew start, early reopening, expiry and legacy compatibility. Review the crew, citizen and shared screens at 360 × 640 and 1440 × 900. Validate CIFS fields against the published specification and compare the static sample with the exporter using a fixed clock. Never send the feed to a third party.

Check that useful follow-ups refine candidates, the inspector routes a job by recording site facts and proof, and a passing utility check requests the road type when needed, and retries after a failed check or reopening get fresh deadlines. Check that public history shows fixed reason labels and acting posts. Try editing nested history and confirm it stays immutable.

For the side split, check the complete Edge Function replies with distinct private-field markers, including action and creation replies. Check both visitors, the four desks, the citizen and the public link. Run the local Postgres permission test after applying the new migration locally. Check allowed buttons, cleaning and delivery of the Not fixed reason, exact location by stage, and the absence of signed URLs for excluded photos. Verify the wrong-side redirect makes no private requests. Use Switch side for the DJB repair, Inspector check, automatic MCD rebuild, second check and citizen confirmation. Verify the date and Reset demo across both sides. Check that a sign cannot divert in-coverage garbage or debris away from MCD and that outside coverage stays outside.

## Stage 3E

- Run the Delhi routing table for supported types, unconfirmed ownership, unsupported areas, unknown location and digging. Keep the earlier version’s restoration and reopening checks as replay cases.
- Exercise linked jobs, Inspector order changes, road-last validation, individual failed checks, one-time offers, retries and crew disputes with jobs waiting. Exercise a forgotten side drain with and without digging, required whole-report answers, and a multi-job Not fixed with one or two remaining parts.
- Check that active desks get the cleaned earlier findings and signed proof, waiting and completed jobs lack that view, and shared output omits it. Run the fictional joined-pipe Playwright case at 360 px with the fake backend.

## Stage 3F

- Step 1 tests the sourced rule table, all supported and out-of-scope types, staff for both fictional wards, Hindi and mixed wording, negation, three-candidate site checks and pre-change routing behavior.
- Steps 2–4 exercise exact-quote validation, AI and word disagreement, provider-off and slow fallback, each question and answer, the three-question cap, two separate problems and two rejected summaries.
- At 360 px, confirm the two-covers report opens linked jobs in order only after both parts and an explicit road type are confirmed. An unsure road answer goes to the Inspector. Verify a fresh visit shows a late sample job on the real date. The sealed exam is a separate evaluation and stays out of development and tuning.
