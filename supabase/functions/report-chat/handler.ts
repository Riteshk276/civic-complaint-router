import { beforeSortDeadline, reportWords, sortDeadlineMs } from '../../../src/report-sort.ts';
import { bearer, errorResponse, json, preflight, record, RequestError } from '../_shared/http.ts';
import { sortWithGemini } from './gemini.ts';
import { isSortModel, sortWithOpenRouter } from './openrouter.ts';

type Dependencies = {
  key: string | undefined;
  geminiKey?: string;
  providers?: string;
  geminiTimeoutMs?: number;
  model: string | undefined;
  verify: (token: string) => Promise<string>;
  reserve: (visitor: string, signal: AbortSignal) => Promise<string>;
  request?: typeof fetch;
  deadlineMs?: number;
  log?: (code: string) => void;
  now?: () => number;
};

async function inputText(request: Request, signal: AbortSignal) {
  const reader = request.body?.getReader();
  if (!reader) return { text: '', consent: false };
  let size = 0;
  let raw = '';
  const decoder = new TextDecoder();
  const stop = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener('abort', stop, { once: true });
  try {
    while (!signal.aborted) {
      const chunk = await reader.read();
      if (chunk.done) {
        const body = record(JSON.parse(raw + decoder.decode()));
        return { text: reportWords(body.text), consent: body.aiConsent === true };
      }
      size += chunk.value.byteLength;
      if (size > 4096) { stop(); return { text: '', consent: false }; }
      raw += decoder.decode(chunk.value, { stream: true });
    }
    return { text: '', consent: false };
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
  const { key, model, geminiKey } = dependencies;
  const providers = [...new Set((dependencies.providers ?? 'gemini,openrouter').split(',').map(value => value.trim())
    .filter((value): value is 'gemini' | 'openrouter' => value === 'gemini' || value === 'openrouter'))];
  const log = dependencies.log ?? console.warn;
  const now = dependencies.now ?? (() => performance.now());
  const started = now();
  const elapsed = (start: number) => Math.max(0, Math.round(now() - start)) + 'ms';
  const fallback = (code: string) => { log('sort ' + code + ' ' + elapsed(started)); return json(null); };

  try {
    const result = await beforeSortDeadline(signal, async () => {
      const visitor = await dependencies.verify(token);
      const input = await inputText(request, signal);
      if (!input.consent || !input.text) return { code: 'bad_input' };
      if (signal.aborted) return null;
      const available = providers.filter(provider => provider === 'gemini' ? Boolean(geminiKey) : Boolean(key) && isSortModel(model));
      if (!available.length) {
        for (const provider of providers) log(provider + ' no_config 0ms');
        return { code: 'no_provider' };
      }
      const status = await dependencies.reserve(visitor, signal);
      if (signal.aborted) return null;
      if (status !== 'reserved') return { code: status === 'visitor_limit' || status === 'site_limit' ? 'limit' : 'reserve_failed' };
      for (const provider of providers) {
        if (signal.aborted) return null;
        if (provider === 'gemini' && !geminiKey || provider === 'openrouter' && (!key || !isSortModel(model))) {
          log(provider + ' no_config 0ms');
          continue;
        }
        const providerStarted = now();
        const providerSignal = provider === 'gemini'
          ? AbortSignal.any([signal, AbortSignal.timeout(dependencies.geminiTimeoutMs ?? 7000)]) : signal;
        try {
          const attempt = await beforeSortDeadline(providerSignal, () => provider === 'gemini'
            ? sortWithGemini(geminiKey!, input.text, providerSignal, dependencies.request)
            : sortWithOpenRouter(key!, model as import('./openrouter.ts').SortModel, input.text, providerSignal, dependencies.request));
          if (attempt?.suggestion) {
            log(provider + ' ok ' + elapsed(providerStarted));
            return { suggestion: attempt.suggestion, provider };
          }
          log(provider + ' ' + (attempt?.code ?? 'timeout') + ' ' + elapsed(providerStarted));
        } catch {
          log(provider + ' ' + (providerSignal.aborted ? 'timeout' : 'error') + ' ' + elapsed(providerStarted));
        }
      }
      return { code: 'providers_failed' };
    });
    if (!result) return fallback('timeout');
    if ('suggestion' in result && result.suggestion) {
      const response = json(result.suggestion);
      response.headers.set('X-Sort-Provider', result.provider);
      response.headers.set('Access-Control-Expose-Headers', 'X-Sort-Provider');
      return response;
    }
    return fallback(result.code ?? 'sort_failed');
  } catch (error) {
    return error instanceof RequestError ? errorResponse(error) : fallback(signal.aborted ? 'timeout' : 'sort_failed');
  }
}
