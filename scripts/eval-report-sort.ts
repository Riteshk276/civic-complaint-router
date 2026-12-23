import { beforeSortDeadline, reportWords, sortDeadlineMs } from '../src/report-sort.ts';
import { modelPrices, openRouterBody, outputTokens, sortWithOpenRouter, type SortModel } from '../supabase/functions/report-chat/openrouter.ts';

import { passesAgentCase } from './report-sort-score.ts';

type AgentCase = {
  id: string;
  text: string;
  expected_type: string;
  holdout?: boolean;
  split?: string;
  status?: string;
};
type Score = {
  model: SortModel;
  casesRun: number;
  providerRequests: number;
  casesPassed: number;
  hindiCasesRun: number;
  hindiCasesPassed: number;
  elapsedMs: number;
  recordedCostUsd: number;
  costComplete: boolean;
};
const budget = 0.25;
const encoder = new TextEncoder();
const cases: AgentCase[] = JSON.parse(await Deno.readTextFile('evals/agent-cases.json'));
const eligible = cases.filter(item => !item.holdout && !Object.values(item).some(value =>
  typeof value === 'string' && value.toLowerCase() === 'holdout'));
const models = Object.keys(modelPrices) as SortModel[];
const evaluation = models.flatMap(model => eligible.map(item => {
  const text = reportWords(item.text);
  const prices = modelPrices[model];
  // Use the full serialized request in bytes plus room for provider framing as the prompt estimate.
  const estimatedInput = encoder.encode(JSON.stringify(openRouterBody(model, text))).length + 1024;
  const upperEstimate = (estimatedInput * prices.prompt + outputTokens * prices.completion) / 1e6;
  return { model, item, text, upperEstimate: text ? upperEstimate : 0 };
}));

const estimatedCostUsd = evaluation.reduce((sum, entry) => sum + entry.upperEstimate, 0);
console.log(`Estimated maximum cost for ${evaluation.filter(entry => entry.text).length} requests is $${estimatedCostUsd.toFixed(6)}.`);
if (!eligible.length || estimatedCostUsd > budget) {
  console.error('Stopped before inference because the evaluation is empty or exceeds $0.25.');
  Deno.exit(1);
}
if (!Deno.args.includes('--run')) {
  console.log('Estimate only. Pass --run to make provider calls.');
  Deno.exit(0);
}
const key = Deno.env.get('OPENROUTER_API_KEY');
if (!key) throw new Error('OPENROUTER_API_KEY is required.');
const scores = new Map<SortModel, Score>(models.map(model => [model, {
  model, casesRun: 0, providerRequests: 0, casesPassed: 0, hindiCasesRun: 0, hindiCasesPassed: 0,
  elapsedMs: 0, recordedCostUsd: 0, costComplete: true,
}]));
let spent = 0;
let stopped: string | null = null;
for (const { model, item, text, upperEstimate } of evaluation) {
  if (spent + upperEstimate > budget) {
    stopped = 'The next request could exceed the $0.25 budget.';
    break;
  }
  const score = scores.get(model)!;
  const hindi = /\p{Script=Devanagari}/u.test(item.text);
  score.casesRun++;
  if (hindi) score.hindiCasesRun++;

  let suggestion = null;
  if (text) {
    score.providerRequests++;
    const started = performance.now();
    const signal = AbortSignal.timeout(sortDeadlineMs);
    const result = await beforeSortDeadline(signal, () => sortWithOpenRouter(key, model, text, signal)).catch(() => null);
    score.elapsedMs += Math.round(performance.now() - started);
    if (result?.cost == null) {
      score.costComplete = false;
      stopped = 'The provider did not report the cost for the last request.';
      break;
    }
    score.recordedCostUsd += result.cost;
    spent += result.cost;
    suggestion = result.suggestion;
  }
  if (passesAgentCase(item.expected_type, suggestion, Boolean(text))) {
    score.casesPassed++;
    if (hindi) score.hindiCasesPassed++;
  }
  if (spent >= budget) {
    stopped = 'The recorded cost reached the budget.';
    break;
  }
}
await Deno.writeTextFile('evidence/results/03b-2-report-sort-eval.json', JSON.stringify({
  estimatedCostUsd, recordedCostUsd: spent, stopped, casesPerModel: eligible.length, scores: [...scores.values()],
}, null, 2) + '\n');
if (stopped) {
  console.error(stopped);
  Deno.exit(1);
}
