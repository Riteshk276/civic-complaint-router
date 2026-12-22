GOAL
Set up a new project called civic-complaint-router and complete Stage 1, "Understand", of an eight-stage build: Understand, Plan, Build, Test, Review, Document, Ship, Automate. Do not write any app code in this stage.

THE PRODUCT
In Delhi, people often cannot tell which agency is responsible for a broken drain, manhole or road, and agencies send them back and forth. My own experience: on one road, the drainage was split between MCD and Delhi Jal Board, and each said the problem belonged to the other.
Complaint apps already exist, so the main idea is what happens AFTER the complaint. The product is a mobile-friendly web app with four parts:
(1) Report: a citizen adds a photo and answers a few questions, and fixed rules find the probable agency, with the reason and how sure it is.
(2) Handover: the complaint becomes a project with ordered jobs. When one agency finishes its job with proof, the next agency's job opens automatically. Example: after the drain is repaired, the road rebuilding job opens for the road agency.
(3) Tracking: a public timeline shows every step, who has it now, and what is late.
(4) Map data: road closures are published in a standard format that map apps can read.
A Router agent (AI) sits between citizens and agencies. It turns a citizen's own words into a structured report, asks for missing details, and writes handover notes and citizen updates. Fixed rules, not the agent, choose the agency and control every handover.
Everything runs on made-up projects. The app never sends anything to a real agency or map company.

WHAT PUBLIC SOURCES SAY (check each link yourself before relying on it)
1. A Delhi High Court order of 28 July 2025 describes a colony where stormwater drains are managed by MCD and sewer lines by Delhi Jal Board (DJB), with each agency appearing to blame the other. It also says Ring Road is under PWD and an internal colony road is under MCD.
https://delhihighcourt.nic.in/app/showFileJudgment/PMS28072025CW131902024_201344.pdf
2. PWD's 2017 monsoon book says PWD cleans all drains along PWD roads.
https://pwddelhi.gov.in/writeread/Road/MonsoonBook2017.pdf
3. DJB takes complaints about sewer blockage, missing manhole covers and water leakage. Its helpline is 1916.
https://delhijalboard.delhi.gov.in/jalboard/grievance-redressal-mechanism
4. A 2012 news report says the Delhi government resolved to take over maintenance of roads 60 feet or wider. This is old and needs care, so treat road width as a clue and not as proof.
https://www.deccanherald.com/content/264456/let-blame-games-begin-once.html
5. PWD's helpline 1908 was announced in March 2025.
https://www.business-standard.com/politics/parvesh-verma-inspects-drainage-projects-in-delhi-launches-new-helpline-125032200566_1.html
6. My own observation, with no public source found so far: square covers belonged to MCD, and round covers in the middle of the road belonged to DJB. Record this as "unverified personal observation". Cover shape must never decide the agency by itself.
7. A November 2026 news report says MCD cleared a "dig and restore" plan where DJB repairs the roads it digs up, while under MCD's usual "dig and deposit" system the road-owning authority does the repair. So who rebuilds the road can differ between projects.
https://newsable.asianetnews.com/india/mcd-approves-special-dig-and-restore-permission-for-djb-under-world-bank-water-project-in-delhi-articleshow-2lymkcv
8. The government's Call Before u Dig app alerts owners of underground pipes and cables before digging. Find out what it does and does not cover, so that we describe our difference honestly.
https://eservices.dot.gov.in/call-before-u-dig
9. Waze reads road closures in a format called CIFS, through a partner programme.
https://developers.google.com/waze/data-feed/cifs-specification?hl=en
https://developers.google.com/waze/data-feed/overview?hl=en

SCOPE
In: Delhi only. Three agencies (MCD, DJB, PWD). Five problem types: overflowing or blocked sewer, blocked stormwater drain, missing or broken manhole cover, water pipe leak, damaged road surface. Three confidence levels: Confident, Likely, Unsure. When unsure, the app asks one more question. If it is still unsure, the project starts with a joint inspection by both possible agencies. Also in: automatic handover between agencies, a public timeline with late jobs marked, a warning when another underground job is planned on the same road, a closure feed in CIFS format, and 8 made-up projects.
Out: sending real complaints, real agency connections, real project data, user accounts, AI photo reading, submitting the feed to Google or Waze, and other cities.
Areas run by NDMC, Delhi Cantonment Board or DDA are outside coverage. The app must say so instead of guessing.

STEPS
1. Check that git and the GitHub CLI are installed and that I am signed in to GitHub. If I am not, stop and give me the exact steps in simple words. Tell me which GitHub account is active.
2. Create the folder civic-complaint-router inside the current folder and start a git repo with the branch name main. If that folder already exists, stop and ask me. Do not touch any other folder.
3. For this repo only, set the git author email to my GitHub noreply address, so that my real email never appears in the commit history. Show me the name and address you set.
4. Create these files:
   - README.md: a short stub with the problem, the status, and a line saying this is an independent demo that is not connected to or endorsed by any government agency.
   - AGENTS.md: under 80 lines. Include the goal, the scope, the eight stages, the repo layout, the working rules below, and what "done" means. Say that the stack and commands will be added in the Plan stage.
   - docs/problem-brief.md: the users, the pain, the evidence with links, what is in scope, what is out of scope, the risks, and how we will know it works.
   - docs/ownership-research.md: a table with these columns: claim, agency, problem type, source link, source date, strength (strong, medium, weak, unverified), and open question.
   - docs/decisions.md: a dated list of decisions, each with its reason and the option we rejected.
   - EVIDENCE.md: a table with these columns: ID, date and time (IST), stage, task, model, reasoning effort, why this model and effort, Codex capability used, checks run and result, commit or PR link, what I changed or rejected.
   - evidence/README.md: explains the folders evidence/prompts, evidence/sessions, evidence/screenshots and evidence/results.
   - evidence/prompts/01-understand.md: this whole prompt, word for word.
   - .gitignore and an MIT LICENSE.
5. Open every source link above. In docs/ownership-research.md, mark each claim as confirmed, partly confirmed, or could not open. Do not fill gaps from memory. If a source disagrees with my summary, follow the source and tell me.
6. Look for official sources on the open questions, mainly current road ownership by width, MCD's current complaint channels, and whether cover shape means anything. Add only what you actually opened, with links.
7. Add the first row to EVIDENCE.md. If you cannot see which model or reasoning effort is in use, ask me. Never guess it.
8. Make small, separate commits with clear messages, not one large commit.
9. Check that no email address, phone number of a private person, key or password is in the files or the commit history. Official helpline numbers are fine.
10. Create a PUBLIC GitHub repo named civic-complaint-router on my signed-in account and push main. I approve this step.

WORKING RULES (also put these in AGENTS.md)
- Never commit personal data, email addresses, keys or passwords. Use made-up sample data only.
- Never contact, submit to or automate any real government website, app or helpline.
- Every ownership rule needs a source or an "unverified" label.
- Every session ends with a new EVIDENCE.md row and a commit.
- Never invent evidence, test results or sources. If something failed, record that it failed.
- Explain things to me in simple words, because I am fairly new to this.

DONE WHEN
- The public repo opens in a browser and shows several commits.
- Every claim in docs/ownership-research.md has a link or an "unverified" label.
- EVIDENCE.md has its first complete row.
- No app code exists yet.

FINISH WITH
The repo link, a five-line summary, any source that did not support my summary, and the questions I need to answer before the Plan stage.
