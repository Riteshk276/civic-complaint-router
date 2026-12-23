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
