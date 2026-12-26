Yes, use the wrapper. Continue in this chat from part 2, step 2.

HEAD
8532792da293e4d4dce2c0a8abfc703c2ba67a10 was reviewed. The three fixes work and stay inside my approval. I approve this head for the release. Do not change the app code.

ENTRY FILES, FOR ALL THREE FUNCTIONS
- Before you deploy, check that the live functions still match your backup in /tmp/citysetu-release-20261227-0139.
- Keep each live entry file name. The entry file may hold only one line, an import of that function's committed index.ts, with the right relative path. If project-action or public-data already has such a wrapper live, keep it as it is. If the live entry is an old bundle, replace it with the wrapper. Never send an old bundle along.
- This wrapper is the only file that may differ from the commit. It does not go into the repo. Every other file must match the commit byte for byte. Record the wrapper's exact text in the release records.
- Send every file that the entry reaches through its imports, including the four JSON files in data for project-action and public-data, and data/sorting-knowledge.json for report-chat, with the same relative paths.
- Set verify_jwt to false for all three, as in supabase/config.jsonc. Keep an import map only if the live function has one. The committed code does not need one.
- Deploy in the same order: project-action, public-data, report-chat. After each one, read it back and compare. Then check: project-action and report-chat give 401 without a token, and public-data gives 404 for a made-up link.
- If Supabase refuses the .mjs wrapper itself, you may use the committed index.ts as the entry file instead, for that function only. Everything else stays the same.
- To put a function back, deploy its saved files with its own saved entry file name, import map and verify_jwt setting, then read it back.

THEN
Go on with part 2, steps 3 to 6, the AI check and walkthrough A to D, exactly as in my first message. Everything it approves, forbids and says about failures still applies. Merge PR #30 only with the full hash above. Save this message too, as evidence/prompts/03f-4-continue-release.md. Finish with the same report.
