GOAL
You are the designer of CitySetu (repo civic-complaint-router), an app where a citizen in Delhi reports a street problem and the app sends it to the right agency. Make your own design for the whole app, on phone and computer. This chat starts with the plan only. Do not change app code yet.

MODEL
I picked GPT-6.2 Sol with Medium effort. If you cannot see which model is active, write "chosen by Ritesh, not verified by Codex" and carry on. No Fast mode, no subagents. Keep replies short.

CHECK FIRST
1. You can see my 4 attached logo images. If not, stop and tell me.
2. Run git fetch and git status. If there is uncommitted work, leave it and tell me. Never reset, rebase or force push.
3. Update main with git merge --ff-only origin/main. It must contain aee9fec21bebe1cfc691ebc500c8a1da13a364ce. Make branch stage-3c-ui from it. If that branch already exists, stop and tell me.
4. Commit as Riteshk276 with 89644915+Riteshk276@users.noreply.github.com.

WHAT I WANT
- A polished, professional look that fits my logo. Do not redraw or recolour the logo.
- The phone matters most: very little scrolling.
- Simple words that any citizen understands.
- Every job card and opened job has clear labels: title, agency, who has it now, status.
- Job groups sit side by side, not in one long list.
- Job history shows the latest and the past two updates, then "Show all".
- The citizen never has to know or pick the agency.
- It must not look like an official government site. Keep the app's existing notes that it is a demo with made-up data.

WORK IN THIS ORDER, commit and push after each step
1. Run the app with the test backend and look at its current screens. Note what is weak.
2. Write docs/design.md: colours, font, spacing, layout, components and phone rules. Choose them yourself and explain why. Text must be easy to read, with contrast of at least 4.5 to 1.
3. Create one repo skill, .agents/skills/ui-check. It opens the main screens at 360 x 640 and at computer width, takes screenshots, and checks them against docs/design.md: sideways scrolling, too much scrolling, missing labels, small text, small buttons and weak contrast. It reports problems and does not change code. Keep it short and use the tools already in the repo.
4. Make simple HTML mockups in docs/design/ with made-up data: the report steps, My reports, an opened job and My desk, each for phone and computer.
5. Use ui-check on the mockups, criticise your own work and improve it once. Record what the skill found and what you changed.
6. Save this prompt in evidence/prompts/ and update prompts.md and PLANS.md in a few lines.

LIMIT
If you can see less than 5% of my 5-hour limit, push what you have and stop. When I write "continue", run git status, finish the open step and go on.

NOT APPROVED
Any change to app code, data or supabase, a PR, a merge, a deploy, new packages, live AI calls, or test visits on the live site.

FINISH WITH
Show me screenshots of the mockups at phone and computer size. Tell me the main design choices in five lines, what ui-check found, the build steps you suggest, the full head hash and my limits if you can see them. Then stop and wait for my OK.
