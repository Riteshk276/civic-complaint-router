# README example checks

On 28 December, both requested descriptions were tried once in the repo's Playwright browser at 360 × 640 with the fake backend, AI disabled and map tiles intercepted. The [temporary runner](06-4-tries-runner.txt) records the exact steps.

- The first description saved a sewer repair offered to DJB. The test then failed because its assertion looked for a region named “Job”; the actual accessible name was “Jobs”. The browser snapshot showed the saved report and DJB job. The description was not retried.
- The second description saved two linked jobs, with DJB first and MCD waiting next. The test passed. The full 360 × 640 viewport capture is `evidence/screenshots/06-4-linked-phone.png` and was inspected.

This check did not use the live demo or live AI. The unrelated-description linked-pair finding was open at the checked branch head and was subsequently fixed in commit `454e833`.
