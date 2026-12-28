# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## Part D

The SQL migrations define the four application tables, a private bucket, service-only transaction functions and the retention job. Edge Functions import the same domain files as the website. The functions use the default key from `SUPABASE_SECRET_KEYS`.

The simplified Delhi polygon comes from the DataMeet India community via the [geoBoundaries India ADM1 release](https://www.geoboundaries.org/api/current/gbOpen/IND/ADM1/), under [CC BY 2.5 India](https://creativecommons.org/licenses/by/2.5/in/). The demo uses it for approximate Delhi coverage and adds a 500 m confirmation buffer to account for boundary uncertainty. It does not establish asset ownership or an agency boundary.

Supabase Cron calls the cleanup function hourly with a token stored in Vault. The function removes photos from Storage before deleting anonymous accounts aged seven days or more, and database relationships remove their rows.

Generate a request UUID when confirming a report and reuse it on every retry. The server returns the existing project for that visitor and UUID.

The normal CI suite runs without Supabase credentials. After the limited Mumbai deployment is approved, the separate integration suite uses only the publishable key in the local environment and two anonymous test accounts. Run it in a supervised terminal with an ignored or temporary checkpoint path.

```sh
CIVIC_LIVE_DATABASE_TEST=apply CIVIC_TEST_CHECKPOINT=/tmp/civic-live-checkpoint.json \
  node --env-file=.env.local --test scripts/database.live.mjs
```

When the checkpoint reports `age-old-and-trigger-cron`, use authorised management access to age only the test account it identifies and invoke the scheduled cleanup once. When it reports `remove-short-lived-test-accounts`, remove the remaining test accounts and the checkpoint. Never commit the checkpoint or print keys. Dig hold behaviour stays deferred. The seed fixtures replay the supported actions through the same rules.

Samples preserve relative dates and end on the current Asia/Kolkata day. Each share link is stable until reset. A visitor may keep 20 personal reports and 20 photos, in addition to the eight sample reports.

## Hosted verification · 23 December 2026

Mumbai recorded migrations `20261223043543_civic_private_projects` and `20261223043551_civic_visitor_retention`. The repository filenames match. Both Edge Functions are active. All 15 hosted tests passed, the single hourly job returned HTTP 200 on its manual run, and the two test accounts, test data, photos and checkpoint were removed. [Hosted test output](../evidence/results/03a-database-after.txt)

The security advisor returned nine warnings. The five expected anonymous access warnings cover the four owner-scoped app tables and the owner's private Storage policy. The remaining four were checked without changing database privileges.

| Warning | Verification |
| --- | --- |
| Anonymous execution grant on `public.rls_auto_enable()` | The catalog shows an attached PostgreSQL event trigger. This routine has the `event_trigger` return type and runs for database events. |
| Authenticated execution grant on `public.rls_auto_enable()` | The same event trigger is flagged for the authenticated role. [PostgreSQL event triggers](https://www.postgresql.org/docs/17/event-trigger-definition.html) |
| Anonymous access policy on `cron.job` | Both browser roles lack `USAGE` on the `cron` schema despite the inherited table privilege. |
| Anonymous access policy on `cron.job_run_details` | Both browser roles lack `USAGE` on the `cron` schema, so the table privilege does not grant access. |

## Automatic routing release attempt · 24 December 2026

The quota migration was applied to Mumbai and recorded as `20261223183716_civic_report_sort_limits`. The security advisor reported two new informational notices for the private quota tables because RLS is enabled without browser policies. The ten existing warnings include disabled leaked-password protection. The release attempt deployed the three functions and passed 14 hosted tests with scheduled cleanup skipped. The chat endpoint returned 401 without a token and 200 with null for a valid visitor and empty text. The server's OpenRouter secret state could not be verified because the local Supabase CLI lacked a login. The two pre-existing functions were restored from saved source and their restored source matched the backups. The quota migration remains applied, and the newly deployed `report-chat` function remains present. Three test visitors were deleted and their checkpoint files removed. PR #22 was not merged.

## Automatic routing live · 24 December 2026

PR #22 merged as `2c8fe95a52e3003f8485020f863dd8c1228e12e0`. Mumbai runs the quota migration and all three current Edge Functions. Cloudflare published the merge commit with AI sorting off. The OpenRouter secret state was not checked. Fourteen hosted tests passed in the prior release attempt. The subsequent 360 px visit verified sewer, garbage, site check, street tiles, desk controls, private shared output and reset. The authenticated refusal check could not run because the browser test function was not serializable. One reset anonymous demo visitor remains for normal seven-day cleanup.

## Separate sides live · 24 December 2026

PR #24 merged as `cfe621baff21c5f061b1ecfa95c20f50ab2ca17a` at 08:06:32 IST. Cloudflare published it before Mumbai applied `20261224023828_civic_server_views` at 08:08 IST. The two updated functions run with JWT verification off and validate visitors themselves; `report-chat` matched the PR and was unchanged. The 360 px pre-merge journey and live entry, eight samples, DJB desk and legacy redirect passed. Fourteen hosted checks passed, including refusal of browser reads from private tables and photos; scheduled cleanup was excluded. The live citizen list and DJB desk loaded after migration. Four test visitors and their photos and checkpoint were removed. [Hosted output](../evidence/results/03b-2e-hosted.txt)

The security advisor returned five warnings and six informational findings. Four of the informational findings are the app tables with RLS enabled and no browser policies; two concern the private quota tables. The warnings concern the existing event-trigger function grants, two cron policies and disabled leaked-password protection. No settings were changed. [Security advisor guidance](https://supabase.com/docs/guides/database/database-linter)

## Optional AI providers

When the browser flag is off, the app uses word matching. When enabled, Continue starts sorting: the function removes email addresses, phone numbers and long digit runs, and sends only the cleaned words to Gemini first. The current screen has no age, location or AI consent statement. If Gemini fails, the live demo uses word matching. The code supports OpenRouter as a backup, but Ritesh says no OpenRouter key is set on the live demo and the backup has never been tested live; if configured, it would receive the same cleaned words. `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, and `OPENROUTER_MODEL` are function secrets. Optional `AI_PROVIDERS` sets the ordered comma-separated providers and defaults to `gemini,openrouter`. Only provider names and short codes are logged. Google may use free-tier input to improve products.
