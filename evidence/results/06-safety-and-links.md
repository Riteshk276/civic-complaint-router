# Safety and link checks

On 28 December, a pattern scan covered tracked worktree files and reachable Git history, excluding environment and secret files as instructed. It looked for common key and token formats, credential assignments, email addresses, Indian phone-shaped numbers and personal folder paths. A pattern scan is not proof that all secrets or personal information are absent.

No key, token or credential-assignment match was reported. An example-domain email match appeared in `evidence/prompts/06-1-full-live-test.md`; its value is omitted. Personal-path matches appeared only in history in `evidence/03c-release-results.md` and `evidence/results/03a-database-before.txt`. The first was replaced in the current file; history was not rewritten. Phone-shaped matches in `.agents/skills/supabase-postgres-best-practices/CHANGELOG.md`, `.agents/skills/supabase/CHANGELOG.md`, `evidence/prompts/03f-2-continue-sorting.md` and `evidence/results/author-fix.md` occur inside longer hexadecimal strings. Matches in `supabase/functions/report-chat/sort_test.ts` are fictional test data. Values are intentionally omitted.

The Markdown targets in README.md, prompts.md and EVIDENCE.md were checked: 107 references, 21 distinct external URLs; local target paths existed and external GET requests returned success without an authenticated GitHub session. The live demo link was deliberately not opened because live visits were not authorised. Link checking cannot establish that the content of every historical external page is still correct.

A search found no import or use of `src/closures.tsx`; the unused placeholder was removed. Route files still serve the not-found behaviour and remain in use. The renamed document-shell test passed once.
