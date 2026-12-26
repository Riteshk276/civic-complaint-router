# CitySetu design

CitySetu helps someone report a street problem and see who has it now. Use the supplied horizontal CitySetu logo (Photo 2) on a white surface, at its original proportions and colours. The teal and coral come from the logo. Use a warm off-white canvas, straightforward sentences and the visible note “Demo with made-up data.” The entry and shared view also say “Not a government service.” Skip seals, official banners and agency logos.

## Colour and type

| Role | Colour | Background and contrast |
| --- | --- | --- |
| Main text | `#102f34` | White `#ffffff`, 14.2:1 |
| Secondary text | `#496268` | Warm canvas `#f7f5ef`, 6.0:1 |
| Primary button and links | `#005b5d` | White, 7.9:1 |
| Active navigation and status | `#005b5d` | Pale teal `#e4f2ef`, 6.9:1 |
| Warning or attention status | `#842d20` | Pale coral `#ffebe4`, 7.7:1 |
| Quiet card edge | `#cedad7` | Decorative only. Use `#647c7a` for form and control boundaries. |
| Accent | `#f26649` | Decorative only. Use the dark warning token for text. |

Use at least 4.5:1 for all text, including helper text, placeholders and status labels. Use a visible dark teal focus outline at least 3:1 against adjacent surfaces. State is written in words so colour is optional for understanding.

Use the system sans-serif stack for fast local rendering and native fallback for Hindi. Headings are 28 px on phones and up to 36 px on desktop, with a line height of about 1.12. Set body and controls at 16 px with 1.4 line height, titles at 16–20 px and supporting labels at 14 px minimum. Allow text to wrap and grow under zoom.

## Layout and components

- Use an 8 px spacing scale with 4 px for tightly related labels. Use 16 px phone gutters, 12 px between phone columns, 24 px desktop gaps and 12–16 px card radii. Restrict prose to about 60 characters per line.
- Below 840 px, use a compact logo header and bottom navigation with 44 × 44 px minimum targets. Give the navigation its own safe area. On desktop, use a persistent side rail and a work area up to 1,080 px. Use a supporting column for report drafts, job actions or proof.
- Job cards name four fields in the same order as the opened job. The heading is the title. Follow with **Agency**, **Who has it now** and **Status**. Use “Not assigned” for unresolved agency ownership and “Inspector” when the Inspector holds the job. Display “Ownership unconfirmed” when offered to the sole remaining agency. Keep late or waiting reasons next to the status. Link the whole job card and show its focus state.
- Put two groups side by side at 360 px, with counts in their headings and at least one visible card per nonempty group. The desk defaults to To do and In progress, with Waiting and Done on a second pair of columns. Place late jobs first in the relevant group and label them. When a group is long, show two cards and a full-width “See all” link. Below 360 px or at high zoom, allow the groups to stack when fields cannot wrap comfortably.
- Put the current action on the first 640 px of each report step. Aim for no default phone scroll for entry or intake and at most 160 px of extra scroll for initial lists and job detail. On desktop, keep the default examples within 900 px. Keep longer reports, expanded history, error recovery and full lists scrollable vertically.
- In the job history, show the latest update and the two before it, newest first. Label the latest with text. Put earlier events behind “Show all,” with the control hidden for three events or fewer. Keep timestamps, proof and actions attached to their events. Show “Show less” after expansion.

## Screens and copy

| Screen | Layout and behaviour |
| --- | --- |
| Entry | Offer “Report a problem” and “Open an agency desk.” Keep the role switch within the demo. |
| Report | Describe → Check details → Place pin → Review. Ask up to three short fixed questions as needed, one at a time during Check details. Confirm the interpretation and linked parts. Retain the citizen’s words and preserve the draft when they go back. Explain privacy beside the pin and show the selected photo on Review. Ask for a photo when the report needs Inspector review. The citizen confirms the report and the app picks the agency. Show saved, outside coverage, and unable-to-route outcomes in everyday language. |
| My reports | Show In progress and Finished side by side, with a clear next step for each report. Keep the eight samples reachable. Flag reports waiting for the citizen with “Check the repair.” |
| Citizen report detail | Start with what the citizen said and who has the report now. Show linked jobs side by side, then proof and the recent update list. Show “Fixed” and “Not fixed” only after the required Inspector checks. |
| My desk | Put job groups side by side. Put the next action inside the opened job, with site findings, proof and escalation in context. The Inspector records what they found and can check the whole report. |
| Opened job | Head with the job title and the three labelled fields. Include the next action, finished proof if available, three recent updates and older history on demand. Agency ownership changes and other handovers appear as dated updates. |
| Closures | Put dates, road names and the reason for each fictional closure in a list. Put an optional map beside it on desktop and after the list on phones. Include the fictional CIFS feed link and use a plain explanation for same-road work warnings. |
| Shared report | Use a read-only summary and approved public history. Use the approximate area and exclude the exact pin, private photo and private staff or visitor data. |

At the pin, say “Your exact pin stays private to this visit and is deleted after seven days.” Before opening a map, say “Opening the map shares the displayed pin with OpenStreetMap.” Ask the citizen to confirm a Delhi pin. In the fictional prototype, the pin is an illustration with no map connection.
