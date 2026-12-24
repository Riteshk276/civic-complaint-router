import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { passesAgentCase } from './report-sort-score.ts';
import type { ReportSuggestion } from '../src/report-sort.ts';

type Case = { id: string; text: string; expected_type: string };
type Session = { url: string; publishableKey: string; token: string };
let input = '';
for await (const chunk of process.stdin) input += chunk;
const session: Session = JSON.parse(input);
const cases: Case[] = JSON.parse(await readFile('evals/agent-cases.json', 'utf8'));
const textCases = cases.filter(item => item.text.trim());
const firstCase = textCases.find(item => item.id === 'A01');
if (!firstCase || textCases.length !== 19) throw new Error('Unexpected evaluation case count');
const results: { case: string; service: string | null; type: string | null; alternatives: string[] | null; sure: boolean | null; pass: boolean; time_ms: number; timeout: boolean }[] = [];
function record(item: Case, suggestion: ReportSuggestion | null, service: string | null, time_ms: number, timeout: boolean) {
  results.push({ case: item.id, service, type: suggestion?.type ?? null,
    alternatives: suggestion?.alternatives ?? null, sure: suggestion?.sure ?? null, pass: passesAgentCase(item.expected_type, suggestion, true), time_ms, timeout });
}
if (session.url !== 'https://kwqlvrvnsngevoluqqud.supabase.co') throw new Error('Wrong project');
for (const [index, item] of textCases.entries()) {
  if (index) await wait(5000);
  const start = Date.now();
  let suggestion: ReportSuggestion | null = null;
  let service: string | null = null;
  let timeout = false;
  try {
    const response = await fetch(`${session.url}/functions/v1/report-chat`, {
      method: 'POST', headers: { apikey: session.publishableKey, authorization: `Bearer ${session.token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ text: item.text, aiConsent: true }), signal: AbortSignal.timeout(13000),
    });
    if (response.ok) suggestion = await response.json() as ReportSuggestion | null;
    service = response.headers.get('X-Sort-Provider');
    timeout = !service && Date.now() - start >= 6900;
  } catch { timeout = Date.now() - start >= 6900; }
  record(item, suggestion, service, Date.now() - start, timeout);
  console.log(`${item.id} ${service ?? 'none'} ${results.at(-1)?.pass ? 'pass' : 'fail'} ${results.at(-1)?.time_ms}ms`);
}
const score = results.filter(result => result.pass).length;
const gemini = results.filter(result => result.service === 'gemini').length;
const timeouts = results.filter(result => result.timeout).length;
const passed = score >= 15 && ['A17', 'A18'].every(id => results.some(result => result.case === id && result.pass))
  && gemini >= 15 && timeouts <= 3;
await mkdir('evidence/results', { recursive: true });
await writeFile('evidence/results/03b-3-live-sort-2.json', JSON.stringify({ score, total: 19, gemini_answers: gemini, timeouts, passed, results }, null, 2) + '\n');
console.log(`score ${score}/19, Gemini ${gemini}, timeouts ${timeouts}, ${passed ? 'PASS' : 'FAIL'}`);
