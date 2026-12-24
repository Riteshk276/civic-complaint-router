Continue the PR #28 release in this chat. The three fixes at 51e89a53391e29c71e5312fb98032bb018fa0d84 were reviewed again and are correct. Do not change them and do not rerun the suites.

CONNECTION
Do not use the Supabase CLI. It has never been signed in for this project, and no earlier release used it. Never ask me for an access token, and never look for one.
Use the Supabase connector (the Supabase MCP tools in Codex), as in the releases of PR #20, #24 and #26. EVIDENCE.md and docs/decisions.md record it. Its tools are list_projects, get_project, list_edge_functions, get_edge_function and deploy_edge_function.
First, with read-only calls, confirm that the connector reaches project kwqlvrvnsngevoluqqud (Mumbai) and lists project-action and public-data. If its tools are missing or it says it is not signed in, stop before changing anything and tell me only: "Please sign in to the Supabase connector." Do not try another way.

THEN CONTINUE
Follow PART 2 of my last message from step 1 to step 7, with everything it approves, forbids and says about failures. These are the only changes:
- Step 1: the head must be 51e89a53391e29c71e5312fb98032bb018fa0d84, with green checks and a clean merge.
- Step 2: keep the backup in /tmp/citysetu-release-20261224/live-functions.json if it still opens, holds the full source of every file of both functions, and matches what is live now. Otherwise save a new one.
- Step 3: deploy with deploy_edge_function, first project-action, then public-data. Keep each function's name, entry file and import map as they are live now, and set verify_jwt to false. Send every file that the function imports, also from supabase/functions/_shared, src/domain and data, from that exact commit and with the same relative paths. Read both functions back and check that every file matches the commit before you go on.
- Step 7: save this message too, as evidence/prompts/03e-3-continue-release.md. Record that the CLI had no sign-in and the connector was used, and the one Playwright timing failure that passed on its rerun.
If you can see my limits and less than 4% of the week or 15% of the 5-hour limit is left, stop before step 3 and tell me.

FINISH WITH
Is it live: yes or no. Then the full merge commit, each live check, anything not checked, any test visit left, and my weekly and 5-hour limits if you can see them.
