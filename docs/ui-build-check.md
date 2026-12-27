# CitySetu app UI review

The release follow-up supersedes the earlier measurements below. At 360 × 640, the map and Confirm pin fit above the menu. Desk groups now appear in fixed-order buttons, with the current job followed after a successful action. My reports initially displays up to three cards per group and stacks the compact empty group below. The release captures and results are in [Stage 3C release results](../evidence/03c-release-results.md). The older audit figures below describe the previous revision.

The Playwright UI check ran against the real app with the repository’s fake backend, at 360 × 640 and 1440 × 900. It covered the citizen flow, linked jobs, agency and Inspector desks, a site check, the public view and its error, loading and empty reports, and the direct Closures route. It checked the skip link, map arrow keys, “See all” and history expansion with the keyboard, and captured Hindi report text.

- [Phone gallery](../evidence/screenshots/stage-3c-build/after/gallery-360.png) and [computer gallery](../evidence/screenshots/stage-3c-build/after/gallery-1440.png)
- [App before the redesign](../evidence/screenshots/stage-3c-build/before/) and [selected screens before the audit fixes](../evidence/screenshots/stage-3c-build/audit-before/)

| Screen or check | First pass | After revision |
| --- | --- | --- |
| Map | Small zoom and attribution targets, small attribution text and 3.98:1 attribution-link contrast | 44 px controls, larger attribution and higher contrast. Confirm pin is in the first view at both sizes. |
| Phone location choice and review | 86 px and 172 px of scroll | 0 px and 80 px. Confirm report is in the first view. All privacy copy and photo controls remain available. |
| Phone My reports | 374 px of scroll | 96 px. The first card in each group is visible and “See all” expands the rest. |
| Phone desk and opened job | 1,203 px and 464 px of scroll | 464 px and 324 px. Populated queues come first, each queue shows one preview, and the opened job puts its next action near the top. |
| Phone Inspector desk and site-check form | 1,686 px of desk scroll. The proof form expanded inside a queue column. | 922 px of desk scroll. The opened site-check form requires 1,089 px of scroll in the example. All required questions, notes and proof controls are available. |
| Phone saved and opened citizen report | 395 px of scroll each | 317 px each. Receipt shows the main action above the linked jobs. |
| Phone shared report | 497 px of scroll | 251 px. The heading, location and status fit in the first view. |

The earlier audit run found no sideways overflow, missing visible job labels, stacked group columns at the measured widths, undersized visible controls or low contrast on the solid surfaces the checker measures. It still reported scroll budget overages. With the map open, the phone pin page requires 303 px. The desktop pin page, desk, Inspector desk and opened site check require 134, 72, 512 and 555 px respectively. The Inspector screens have the largest remaining scroll.

The visible mockups were rechecked separately. The app walkthrough used the browser’s fake network and fictional locations. That earlier walkthrough did not test real map tiles, live site behavior or the deployed response. The release follow-up checked those separately. Neither checked a screen reader or other device and browser combinations.
