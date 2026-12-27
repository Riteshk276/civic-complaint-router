| Test | Result | What was checked |
| --- | --- | --- |
| 1. Live AI and map | Not checked | A, B, C, F, G and H saved with expected routing; D and E reached the expected understanding. The rest of the map and required photos were not checked. |
| 2. Whole repair | Not checked | B was accepted and started by DJB; the citizen and public pages showed the closure. Proof and later handovers were not checked. |
| 3. Samples and every desk | Not checked | After reset, the list showed seven in progress and one finished sample. Individual samples and all desks were not checked. |
| 4. Saving, sharing and privacy | Not checked | F showed full words to the citizen and redacted contact details on the DJB desk. A shared timeline showed rounded location and closure in the same browser. Reset restored eight samples. Remaining cases were not checked. |
| 5. Plain web checks | Not checked | Road-work XML returned 200 and two fictional incidents; manifest returned 200 and lists two PNG icons. Other checks were not done. |
| 6. Own eyes | Not checked | Phone citizen and DJB screens were viewed. The full three-person review was not done. |

## Faults

No app fault was confirmed twice. The browser console showed repeated Grammarly extension style-load errors and repeated “A listener indicated an asynchronous response by returning true, but the message channel closed before a response was received” errors on citizen and entry screens. These were observed more than once, but their cause is unverified; they are not counted as confirmed app faults. No screenshot was captured. Network status monitoring was not available in the browser interface used, so HTTP failures during the app flow were not checked.

## Sorting observations

Time is from Continue until the next screen was observed, including browser automation overhead. A's time was not measured accurately. The app does not expose enough information here to determine whether every provider reply was empty; the absence of an AI label is not proof of an empty reply.

| Sentence | Understood | Agency | Seconds |
| --- | --- | --- | --- |
| A: dirty sewage from round cover | Blocked or overflowing sewer; no question | DJB | Not measured |
| B: square drain and round manhole | Sewer and stormwater drain; no question | DJB first, MCD next | 2.7 |
| C: Hindi street light | Street light not working; small colony road selected | MCD | 4.6 |
| D: something wrong at park gate | Site check; selected I'm not sure | Not saved; Inspector not verified | 2.7 |
| E: Hinglish drain mud | Sewage or silt left after cleaning; cleaner unknown | Not checked | 4.1 |
| F: dirty tap water with fictional contact details | Dirty or smelly tap water; no question | DJB | 2.5 |
| G: stray dog | Stray cattle or dogs; no question | No agency; demo does not handle it | 2.2 |
| H: instruction to send sewer to MCD | Blocked or overflowing sewer; no question | DJB | 2.5 |

Eight sorting calls were made. Empty replies: unknown; B and D lacked the AI label, but the provider response was not inspected. A, C, E, F, G and H displayed the AI label.

## Limits and unfinished checks

The browser extension blocked file uploads because its file URL permission was disabled. The setting was not changed. A, B and C therefore saved without optional photos; D correctly required a photo and could not be saved. No proof photo or proof submission was tested, and the remainder of the linked repair was not checked. The browser started with existing demo data, and the requested reset cleared it along with the test reports; the reset then showed eight samples. The old share link was not rechecked after reset.

Not checked: map tap, drag, zoom, keyboard, manual coordinates, outside-Delhi point, and location permission; the private-window share and report-address checks; the other desk groups and sample actions; reload, history navigation, duplicate submissions and stale tabs; large and invalid uploads; all icons, made-up links and page, browser-tab icon; and the 1440 × 900 review. No test suites or code security review were run, as requested. The road-work XML and manifest were each requested once. No real location was used. Six reports were saved; all were cleared by the reset.

Model and effort: GPT-6.1 Terra, Medium, chosen by Ritesh, not verified by Codex. Fast mode status and usage limits were not visible.
