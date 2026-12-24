import { readReportSuggestion, reportWords } from '../../../src/report-sort.ts';
import { instruction, suggestionSchema } from './suggestion.ts';

export const modelPrices = {
  'qwen/qwen4-35b-a3b': { prompt: 0.04, completion: 0.30 },
  'mistralai/mistral-5-nano': { prompt: 0.042, completion: 0.12 },
  'deepseek/deepseek-v4.1-flash-1214': { prompt: 0.30, completion: 1.20 },
} as const;

export type SortModel = keyof typeof modelPrices;
export const outputTokens = 500;
export const isSortModel = (value: unknown): value is SortModel =>
  typeof value === 'string' && Object.hasOwn(modelPrices, value);


export function openRouterBody(model: SortModel, text: string) {
  return {
    model,
    messages: [
      { role: 'system', content: instruction },
      { role: 'user', content: reportWords(text) },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: {
        name: 'civic_report_type',
        strict: true,
        schema: suggestionSchema,
      },
    },
    provider: {
      require_parameters: true,
      data_collection: 'deny',
      zdr: true,
      allow_fallbacks: false,
      max_price: { ...modelPrices[model], request: 0 },
    },
    reasoning: { enabled: false, exclude: true },
    max_tokens: outputTokens,
  };
}

export async function sortWithOpenRouter(
  key: string, model: SortModel, text: string, signal: AbortSignal, request = fetch,
) {
  const response = await request('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(openRouterBody(model, text)),
    signal,
  });
  if (!response.ok) return { suggestion: null, cost: null, code: `provider_${response.status}` };
  const body = await response.json().catch(() => null);
  const usage = body?.usage?.cost;
  const cost = typeof usage === 'number' && Number.isFinite(usage) && usage >= 0 ? usage : null;
  const choice = body?.choices?.[0];
  if (body?.error || choice?.error || choice?.finish_reason !== 'stop'
    || typeof choice?.message?.content !== 'string') return { suggestion: null, cost, code: 'bad_answer' };
  try {
    const suggestion = readReportSuggestion(JSON.parse(choice.message.content), reportWords(text));
    return { suggestion, cost, code: suggestion ? null : 'bad_answer' };
  } catch {
    return { suggestion: null, cost, code: 'bad_answer' };
  }
}
