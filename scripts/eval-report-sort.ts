import { beforeSortDeadline, sortDeadlineMs } from '../src/report-sort.ts';
import { modelPrices, openRouterBody, outputTokens, sortWithOpenRouter, type SortModel } from '../supabase/functions/report-chat/openrouter.ts';

type AgentCase = {
  id: string;
  text: string;
  expected_type: string;
  checks: string[];
  holdout?: boolean;
  split?: string;
  status?: string;
};
type Score = {
  model: SortModel;
  casesRun: number;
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
  const prices = modelPrices[model];
  // Use the full serialized request in bytes plus room for provider framing as the prompt estimate.
  const estimatedInput = encoder.encode(JSON.stringify(openRouterBody(model, item.text))).length + 1024;
  const upperEstimate = (estimatedInput * prices.prompt + outputTokens * prices.completion) / 1e6;
  return { model, item, upperEstimate };
}));

const estimatedCostUsd = evaluation.reduce((sum, entry) => sum + entry.upperEstimate, 0);
console.log(`Estimated maximum cost for ${evaluation.length} requests is $${estimatedCostUsd.toFixed(6)}.`);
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
  model, casesRun: 0, casesPassed: 0, hindiCasesRun: 0, hindiCasesPassed: 0,
  elapsedMs: 0, recordedCostUsd: 0, costComplete: true,
}]));
let spent = 0;
let stopped: string | null = null;
for (const { model, item, upperEstimate } of evaluation) {
  if (spent + upperEstimate > budget) {
    stopped = 'The next request could exceed the $0.25 budget.';
    break;
  }
  const score = scores.get(model)!;
  const started = performance.now();
  const signal = AbortSignal.timeout(sortDeadlineMs);
  const result = await beforeSortDeadline(signal, () => sortWithOpenRouter(key, model, item.text, signal)).catch(() => null);
  score.elapsedMs += Math.round(performance.now() - started);
  score.casesRun++;
  const hindi = /\p{Script=Devanagari}/u.test(item.text);
  if (hindi) score.hindiCasesRun++;
  if (result?.cost == null) {
    score.costComplete = false;
    stopped = 'The provider did not report the cost for the last request.';
    break;
  }
  score.recordedCostUsd += result.cost;
  spent += result.cost;
  if (result.suggestion?.type === item.expected_type
    && result.suggestion.twoProblems === item.checks.includes('ask which problem first')) {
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
