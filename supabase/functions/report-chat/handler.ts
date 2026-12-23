import { beforeSortDeadline, reportWords, sortDeadlineMs } from '../../../src/report-sort.ts';
import { bearer, errorResponse, json, preflight, record, RequestError } from '../_shared/http.ts';
import { isSortModel, sortWithOpenRouter } from './openrouter.ts';

type Dependencies = {
  key: string | undefined;
  model: string | undefined;
  verify: (token: string) => Promise<string>;
  reserve: (visitor: string, signal: AbortSignal) => Promise<string>;
  request?: typeof fetch;
  deadlineMs?: number;
  log?: (code: string) => void;
};

async function inputText(request: Request, signal: AbortSignal) {
  const reader = request.body?.getReader();
  if (!reader) return '';
  let size = 0;
  let raw = '';
  const decoder = new TextDecoder();
  const stop = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener('abort', stop, { once: true });
  try {
    while (!signal.aborted) {
      const chunk = await reader.read();
      if (chunk.done) return reportWords(record(JSON.parse(raw + decoder.decode())).text);
      size += chunk.value.byteLength;
      if (size > 4096) { stop(); return ''; }
      raw += decoder.decode(chunk.value, { stream: true });
    }
    return '';
  } finally {
    signal.removeEventListener('abort', stop);
  }
}

export async function handleReportChat(request: Request, dependencies: Dependencies) {
  if (request.method === 'OPTIONS') return preflight();
  if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405);
  const token = bearer(request);
  if (!token) return errorResponse(new RequestError(401, 'Sign in to use the demo.'));
  const signal = AbortSignal.timeout(dependencies.deadlineMs ?? sortDeadlineMs);
  const { key, model } = dependencies;

  const log = dependencies.log ?? console.warn;
  const fallback = (code: string) => {
    log(code);
    return json(null);
  };

  try {
    const result = await beforeSortDeadline(signal, async () => {
      const visitor = await dependencies.verify(token);
      if (!key) return { code: 'no_key' };
      if (!isSortModel(model)) return { code: 'no_model' };
      if (signal.aborted) return null;
      const text = await inputText(request, signal);
      if (signal.aborted) return null;
      if (!text) return { code: 'bad_input' };
      const status = await dependencies.reserve(visitor, signal);
      if (signal.aborted) return null;
      if (status !== 'reserved') return { code: status === 'visitor_limit' || status === 'site_limit' ? 'limit' : 'reserve_failed' };
      return sortWithOpenRouter(key, model, text, signal, dependencies.request);
    });
    if (!result) return fallback('timeout');
    return result.code ? fallback(result.code) : json('suggestion' in result ? result.suggestion : null);
  } catch (error) {
    return error instanceof RequestError ? errorResponse(error) : fallback(signal.aborted ? 'timeout' : 'sort_failed');
  }
}
