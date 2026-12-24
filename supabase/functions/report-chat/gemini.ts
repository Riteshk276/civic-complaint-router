import { readReportSuggestion } from '../../../src/report-sort.ts';
import { instruction, suggestionSchema } from './suggestion.ts';

export async function sortWithGemini(key: string, text: string, signal: AbortSignal, request = fetch) {
  const response = await request('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json', 'Api-Revision': '2026-05-20' },
    body: JSON.stringify({ model: 'gemini-3.5-flash-lite', input: text, system_instruction: instruction,
      store: false, generation_config: { thinking_level: 'minimal', max_output_tokens: 500 },
      response_format: { type: 'text', mime_type: 'application/json', schema: suggestionSchema } }),
    signal,
  });
  if (!response.ok) return { suggestion: null, code: `provider_${response.status}` };
  const body = await response.json().catch(() => null);
  if (body?.status !== 'completed' || !Array.isArray(body.steps)) return { suggestion: null, code: 'bad_answer' };
  const blocks = body.steps.filter((step: { type?: string }) => step.type === 'model_output')
    .flatMap((step: { content?: unknown }) => Array.isArray(step.content) ? step.content : []);
  const output = blocks.filter((item: { type?: string }) => item.type === 'text').at(-1)?.text;
  try {
    const suggestion = readReportSuggestion(JSON.parse(output), text);
    return { suggestion, code: suggestion ? null : 'bad_answer' };
  } catch {
    return { suggestion: null, code: 'bad_answer' };
  }
}
