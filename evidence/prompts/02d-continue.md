Continue Stage 2 on the stage-2-plan branch and finish everything that is still pending. Do not stop for a progress report unless you are blocked on something only I can do.

DECISIONS
1. Staff chain: follow the 2017 chart. Add an Assistant Commissioner between the Sanitary Superintendent and the Deputy Commissioner. MCD sanitation now has 6 staff and the total is 25. Update every place that says 24, and record the change in docs/decisions.md.
2. Sources with access errors: try each one once more, then look for another official page for the same post. If neither opens, mark the post "unverified", write down the error and the date, and move on. Never guess what a page says.
3. Model record: the planning response used GPT-6.2 Sol with High effort. The file creation uses GPT-6.1 Terra with Medium effort. Record both in EVIDENCE.md.
4. Stage 1 chat: leave it pending. It does not block this stage.

FINISH THESE, IN THIS ORDER, AND COMMIT EACH ONE
1. docs/spec.md, including the draft tables, the access rules, and how staff are assigned and late jobs escalated.
2. PLANS.md, with the new cut order and a rough time for each task.
3. data/problem-types.json, data/demo-staff.json and data/seed-projects.json.
4. docs/test-plan.md, evals/cases.json (32 cases, 8 of them holdout) and evals/agent-cases.json (20 cases).
5. prompts.md, with full copies of the prompts in evidence/prompts, including this message as 02d-continue.md.
6. .codex/config.toml, the log-evidence skill, code_review.md, and the updates to AGENTS.md and docs/problem-brief.md.
7. The placeholder app, one passing test, .env.example and .github/workflows/ci.yml.
8. One GitHub issue for each feature in PLANS.md.
9. Open the PR, wait for CI, and fix it until it is green. Do not merge.
10. Add the Stage 2 row to EVIDENCE.md with the log-evidence skill.

RULES
All rules from my earlier Stage 2 messages still apply. Do not build the app features or create the database yet. Never commit keys, emails or personal data. Do not use subagents, do not reread files that have not changed, and keep replies short.

FINISH WITH
The PR link, whether CI is green, the issue list, a short table of the 25 staff (ID, agency, post, reports to), every source or post you could not confirm, whether the plan fits in two build days, and the steps only I can do.
