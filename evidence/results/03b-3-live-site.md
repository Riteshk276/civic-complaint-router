# Gemini-first live release check

On 24 December 2026, PR #26 merged at 09:27:42 IST after green CI. Cloudflare's production build completed at 09:29:00 IST. The following checks used one new fictional demo visit at 360 × 800 pixels; two AI requests were sent.

- An unticked age and location statement followed by Continue used local matching and sent zero requests to `report-chat`.
- Choose the type myself opened manual categories and sent zero requests to `report-chat`.
- An English sewer report with a fictional email address and phone number showed “Suggested by AI” and a sensible sewer type. The captured request body contained neither the address nor the number. Gemini answered.
- The English words included “colony road”. The app did not ask the road-type question, displayed the colony-road clue for review, and saved the report with “Sorted by AI, sent by fixed rules” and DJB engineering.
- A Hindi sewer report showed “Suggested by AI” with a sensible sewer type. Gemini answered.
- The visit was reset. Both anonymous visitors created for the second evaluation and the live site check were deleted. No test visitors from this session remain.

The [first run](03b-3-live-sort.json) failed 16/19: A13 was a type miss, and A17 and A18 timed out. The [second run](03b-3-live-sort-2.json) passed 18/19. A14 had no answer: the function log recorded `gemini provider_503 476ms` and `openrouter no_config 0ms`. A17 and A18 passed; there were no timeouts. The slowest second-run answer was A01 at 6611 ms end to end. OpenRouter was not checked live and no provider settings were changed.

Phone screenshots: [English suggestion](../screenshots/03b-3-ai-english.png), [Hindi suggestion](../screenshots/03b-3-ai-hindi.png). They contain no email address, phone number, visitor ID or token.
