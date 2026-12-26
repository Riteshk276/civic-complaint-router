# Stage 3C mockup review

Open [the HTML prototype](design/index.html). Its links move through sample screens. The form fields show made-up text and the map is an illustration. Both capture sets show the same responsive HTML.

- [Phone screenshots at 360 × 640](../evidence/screenshots/stage-3c-ui/gallery-360.png)
- [Computer screenshots at 1440 × 900](../evidence/screenshots/stage-3c-ui/gallery-1440.png)

## First pass and revision

| Finding | Change | Retest |
| --- | --- | --- |
| Both phone pin screens scrolled 9 px. The logo, demo note, side switch and tabs took up four rows. | Put the switch beside the brand, moved the phone tabs to the bottom and shortened the map illustration by 6 px. | Both pin screens fit in the first view, including the confirmation action. |
| The opened job needed 169 px of phone scrolling, past the 160 px design budget. | Tightened the header and history spacing and kept the next action above the timeline. | The opened job needs 88 px. The action is visible on arrival. Scroll to the end of the recent updates for “Show all.” |
| The desktop entry was laid out in the side rail’s narrow column. The desk cards left a wide empty area beside their fields. | Centred the entry in its own layout and used horizontal field rows in desktop cards. | The entry and desk fit within the computer viewport. |

## Verification

The checker captured all 20 HTML pages at each size after the revision. It reported no sideways scrolling, missing job labels, stacked groups, undersized text or controls, low text contrast on solid backgrounds, or primary actions below the usable first view. Every desktop page and report step fits with zero default scroll. The only remaining default phone scroll was the opened job (88 px) and citizen report detail (48 px).

Checked that the local links and logo load at both widths. Followed the sample report to its details and opened the sewer repair from My desk. In an opened job, the keyboard focus outline was visible, Enter expanded the fourth event, and Enter again restored the three-event preview. The mockups cover sample paths. Additional states and live behaviour are specified in [the design](design.md).
