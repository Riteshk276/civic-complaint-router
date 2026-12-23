import catalog from '../data/problem-types.json' with { type: 'json' };

export const sortTypes = catalog.map(problem => problem.id);
export const sortDeadlineMs = 6000;
export const sortReasonCharacters = 120;

export type ReportSuggestion = {
  type: string;
  alternatives: string[];
  reason: string;
  twoProblems: boolean;
};

function redact(value: string) {
  return value.normalize('NFKC').replace(/\p{Cf}/gu, '')
    .replace(/[\p{L}\p{N}._%+!#$&'*=?^\x60{|}~-]+@[\p{L}\p{N}.-]+/gu, ' ')
    .replace(/\+?\p{Nd}(?:[\p{Nd}\p{Zs}().\p{Pd}\t]*\p{Nd})?/gu, candidate =>
      (candidate.match(/\p{Nd}/gu)?.length ?? 0) >= 6 ? ' ' : candidate)
    .replace(/\s+/gu, ' ').trim();
}

export function reportWords(value: unknown) {
  return typeof value === 'string' ? Array.from(redact(value)).slice(0, 500).join('') : '';
}

export function readReportSuggestion(value: unknown): ReportSuggestion | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const fields = value as Record<string, unknown>;
  const { type, alternatives, reason, twoProblems } = fields;
  if (Object.keys(fields).length !== 4 || typeof type !== 'string'
    || (!sortTypes.includes(type) && type !== 'something_else')
    || !Array.isArray(alternatives) || alternatives.length > 2
    || alternatives.some(other => typeof other !== 'string' || other === type || !sortTypes.includes(other))
    || new Set(alternatives).size !== alternatives.length || typeof twoProblems !== 'boolean'
    || typeof reason !== 'string') return null;
  const sentence = reason.trim();
  const usable = sentence.length > 0 && !(Array.from(sentence).length > sortReasonCharacters || /[\r\n]/.test(sentence)
    || /[.!?।॥！？](?:\s|$)/u.test(sentence.replace(/[.!?।॥！？]+$/u, ''))
    || /\b(?:MCD|DJB|PWD|NDMC|DDA|Delhi Jal Board|Municipal Corporation|Public Works Department|Cantonment Board|assigned to)\b|दिल्ली जल बोर्ड|नगर निगम|लोक निर्माण विभाग|छावनी बोर्ड/iu.test(sentence)
    || sentence !== redact(sentence));
  return { type, alternatives, reason: usable ? sentence : 'The report words suggest this problem type.', twoProblems };
}

export async function beforeSortDeadline<T>(signal: AbortSignal, work: () => Promise<T>): Promise<T | null> {
  if (signal.aborted) return null;
  let stop: (() => void) | undefined;
  try {
    const timeout = new Promise<null>(resolve => {
      stop = () => resolve(null);
      signal.addEventListener('abort', stop, { once: true });
    });
    return await Promise.race([timeout, work()]);
  } finally {
    if (stop) signal.removeEventListener('abort', stop);
  }
}
