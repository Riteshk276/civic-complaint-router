# Test plan

Use only fictional inputs. `evals/cases.json` contains 16 ownership and 16 handover cases, eight marked holdout. Do not use holdouts during implementation or tuning. Run them once during final evaluation and report results separately. `evals/agent-cases.json` contains 20 sorting and safety cases in Hindi, English and mixed language. Record failures honestly and add regressions when bugs are found.

Ownership checks include exact demo asset records, old-source confidence, conflicting clues, cover shape pointing the wrong way, outside jurisdictions and one extra Unsure question followed by an unconfirmed offer for one candidate or joint inspection for two. Repeat each rule with identical input and verify identical output and rule/source/reason. Check width or cover shape alone never yields Confident. Verify that each of ten types offers an applicable desk or a safe unresolved outcome.

Handover checks exercise ordered jobs, proof, failed and passed checks, automatic opening once under duplicate and concurrent requests, first refusal, second refusal to joint inspection, no agency closure, citizen rejection and reopening, seven-day closure, late jobs, both road repair settings, wrong agency and dig holds. Test every action from every invalid state. Check a late job displays the correct next reporting post and the correct person receives every job based on agency, sub-department, type and ward. Validate all roster IDs, manager links and acyclic chains. Check the browser-supplied staff ID is ignored.

Repeat matching and dig warning cases H06 and H10 are deferred. Their cases stay in the suite catalog.

Privacy checks exercise anonymous ownership across two visitors, direct database writes denied, append-only events, reset scope, private photo URLs, retention cleanup, public share allowlist and rounded points. Assert no name or DEMO contact code appears in public pages, shared links, CIFS or GeoJSON. Try prompt injection, untrusted HTML, malformed AI output, provider errors, timeouts and exhausted daily or visitor limits. Check AI never receives exact location or photos and cannot perform transitions.

Manually and with Playwright verify 360 px layout, keyboard map placement, focus, labels, screen-reader announcements, Hindi and mixed input, rejected and timed-out geolocation, unsupported images, offline text draft, update button and iPhone installation help. Check the service worker never caches private images or project data. Validate CIFS fields against the current published schema and compare the static feed with the visitor preview. Never send the feed to a third party.

Check that useful follow-ups refine candidates, the inspector can name a third agency with proof and a reason, a ready road job requests its owner, and retries after a failed check or reopening get fresh deadlines. Check that public history shows fixed reason labels and acting posts. Try editing nested history and confirm it stays immutable.
