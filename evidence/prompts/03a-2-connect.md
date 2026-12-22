GOAL
Connect civic-complaint-router to my Supabase project, and prepare it to be hosted on Cloudflare instead of Vercel. This is setup only. Do not create tables, a todos example, storage buckets, Edge Functions or app features.

MODEL
I chose GPT-6.1 Terra with Medium effort, because this is setup from clear steps. Tell me if you can see that a different model is active. Do not use Fast mode or subagents.

ABOUT ME
I am new to this. Do the technical work yourself and explain each step in one plain sentence. We work directly on my hosted Supabase project, without Docker. The project is new and empty.

PROJECT DETAILS (not secret)
- Project ref: kwqlvrvnsngevoluqqud
- Project URL: https://kwqlvrvnsngevoluqqud.supabase.co
- Publishable key: [in .env.local]
- Region: Mumbai (ap-south-1)
Use only this project. Never open, link or change any other Supabase project in my account.

SECRETS
Never ask me to paste a secret key, database password, access token or AI key into this chat. If one is needed, tell me the page to open and the file or prompt where I type it myself. Never read, print or commit a file that holds a secret.

READ FIRST
AGENTS.md, docs/spec.md, package.json and .gitignore. Use the installed Supabase skill. Check commands with --help and the current official documentation, not from memory.

PART 1: SUPABASE, ON A NEW BRANCH FROM main
1. Install the Supabase CLI and supabase-js in this repo. Commit the lockfile. Run "npx supabase init" if there is no supabase folder.
2. Stop and ask me to run "npx supabase login" in my own terminal. When I say it is done, link the repo to the project ref above. If the link step asks for the database password, let me type it in my own terminal.
3. Write the project URL and publishable key to .env.local as VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. Prove that git ignores the file. Keep .env.example with names only.
4. Create one small Supabase client file for the app. It must show a clear message if a setting is missing.
5. Ask me to turn on anonymous sign-ins in the Supabase dashboard, and give me the exact page. Set the same option in supabase/config.toml. Do not run "supabase config push", because it could change other hosted settings.
6. Add a script, npm run check:supabase, that reads the project's public auth settings with the publishable key and reports whether the project answers and whether anonymous sign-ins are on. It must not create a user or change anything, and must not print the key.

PART 2: CLOUDFLARE, SAME BRANCH
1. Read the current pages first:
   - https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/
   - https://developers.cloudflare.com/workers/ci-cd/builds/configuration/
2. Host the built Vite files as Cloudflare Workers static assets. Add wrangler as a development dependency and create wrangler.jsonc with the name civic-complaint-router, today's compatibility date, the assets directory ./dist, and not_found_handling set to single-page-application. Do not add a Worker script. The backend stays in Supabase.
3. Add .wrangler and .dev.vars* to .gitignore.
4. Build the site, run it locally with wrangler, and check that the home page and a made-up deep address such as /project/test both open the app.
5. Do not deploy from this computer. Cloudflare will build from GitHub.
6. Replace Vercel with Cloudflare in AGENTS.md, README.md, docs/spec.md, PLANS.md and any other current document. Leave saved prompts in evidence/prompts as they were. Record the change in docs/decisions.md: I chose Cloudflare because the app is a simple static site, and requests for static files are free there.

PART 3: STEPS FOR ME
Give me short numbered steps, to follow after this PR is merged:
1. In the Cloudflare dashboard, open Workers & Pages, create an application from this GitHub repo, and allow access to this repo only.
2. Use the name civic-complaint-router exactly, because it must match wrangler.jsonc. Production branch: main. Build command: npm run build. Deploy command: npx wrangler deploy. Preview command for other branches: npx wrangler preview.
3. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY as build variables, because Vite puts them into the site while it builds. Both are safe to be public. Never add a secret key or an AI key there.
4. Open the workers.dev address on my phone and send it to you.
Correct these steps if the current Cloudflare pages say something different.

RECORD
Run lint, type check, tests and build. Commit each piece as you finish it, and open one PR. Save this prompt as evidence/prompts/03a-2-connect.md, with the publishable key replaced by "[in .env.local]". Update prompts.md and use the log-evidence skill, with the real start and end time.

RULES
Do not merge until I say so. Before any command that would change my hosted project, tell me in plain words what will change and wait for my OK. Linking and reading are fine.

DONE WHEN
npm run check:supabase shows that the project answers and anonymous sign-ins are on, the site runs locally through wrangler, CI is green on the PR, and no secret is in the files or history.

FINISH WITH
The PR link, what you changed in simple words, the result of the Supabase check, my Cloudflare steps, and anything you could not confirm.
