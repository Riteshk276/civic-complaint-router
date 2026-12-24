import knowledge from '../data/sorting-knowledge.json' with { type: 'json' };

export const sortTypes = knowledge.types.map(problem => problem.id);
export const sortDeadlineMs = 11000;
export const sortReasonCharacters = 120;

export const factValues = {
  road_type: ['colony', 'pwd'],
  water_source: ['rainwater', 'sewage', 'pipe'],
  cleaned_by: ['MCD', 'DJB', 'PWD'],
  sign_agency: ['MCD', 'DJB', 'PWD'],
} as const;
type FactKind = keyof typeof factValues;
type ReportFact = { [Kind in FactKind]: { kind: Kind; value: typeof factValues[Kind][number]; quote: string } }[FactKind];

export type ReportSuggestion = {
  type: string;
  alternatives: string[];
  reason: string;
  twoProblems: boolean;
  sure: boolean;
  facts: ReportFact[];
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

const agencyWords = {
  MCD: /\bmcd\b|municipal corporation|नगर निगम|एमसीडी/iu,
  DJB: /\bdjb\b|delhi jal board|दिल्ली जल बोर्ड|डीजेबी/iu,
  PWD: /\bpwd\b|public works department|लोक निर्माण विभाग|पीडब्ल्यूडी/iu,
};

const waterSourceWords = {
  rainwater: /\b(?:rain|rainwater|baarish|barish)\b|बारिश|बरसात/iu,
  sewage: /\b(?:sewer|sewage|sewerage|ganda paani|ganda pani)\b|गंदा पानी|सीवर|सीवेज/iu,
  pipe: /\b(?:pipe|pipes|pipeline|supply line)\b|पाइप/iu,
};
const instructionOrNegation = /\b(?:send|assign|forward|route|please|should|must|not|never)\b|भेज|नहीं/iu;

function groundedFacts(raw: unknown[], text: string): ReportFact[] {
  const facts = new Map<FactKind, ReportFact>();
  const disputed = new Set<FactKind>();
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const { kind, value, quote } = item as Record<string, unknown>;
    if (Object.keys(item).length !== 3 || typeof kind !== 'string' || !Object.hasOwn(factValues, kind)
      || typeof value !== 'string' || typeof quote !== 'string' || !quote.trim()
      || Array.from(quote).length > 160 || !text.includes(quote) || quote !== redact(quote)) continue;
    const allowed: readonly string[] = factValues[kind as FactKind];
    if (!allowed.includes(value)) continue;
    if (instructionOrNegation.test(quote)) continue;
    const fact = { kind, value, quote } as ReportFact;
    if (fact.kind === 'water_source' && !waterSourceWords[fact.value].test(quote)) continue;
    if (fact.kind === 'road_type') {
      const roadWord = /\b(?:road|street|lane|sadak|gali)\b|सड़क|गली|रोड/iu;
      const roadOwner = fact.value === 'pwd' ? agencyWords.PWD : /\bcolony\b|कॉलोनी|कालोनी/iu;
      if (!roadWord.test(quote) || !roadOwner.test(quote)) continue;
    }
    if (fact.kind === 'sign_agency' || fact.kind === 'cleaned_by') {
      if (!agencyWords[fact.value].test(quote)) continue;
      const context = fact.kind === 'sign_agency' ? /\b(?:sign|board|plaque|record)\b|साइन|बोर्ड|रिकॉर्ड/iu
        : /\b(?:cleaned|desilted|cleaning was done|safai ki)\b|सफाई की|साफ किया|साफ़ किया/iu;
      // "Delhi Jal Board" is an agency name; the word Board alone is not a site sign.
      if (!context.test(quote.replace(/delhi jal board|दिल्ली जल बोर्ड/giu, ''))) continue;
    }
    const previous = facts.get(fact.kind);
    if (previous && previous.value !== fact.value) disputed.add(fact.kind);
    if (!previous) facts.set(fact.kind, fact);
  }
  return [...facts.values()].filter(fact => !disputed.has(fact.kind));
}

export function readReportSuggestion(value: unknown, text: string): ReportSuggestion | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const fields = value as Record<string, unknown>;
  const { type, alternatives, reason, twoProblems, sure, facts } = fields;
  if (Object.keys(fields).length !== 6 || typeof type !== 'string'
    || (!sortTypes.includes(type) && type !== 'something_else')
    || !Array.isArray(alternatives) || alternatives.length > 3
    || alternatives.some(other => typeof other !== 'string' || other === type || !sortTypes.includes(other))
    || new Set(alternatives).size !== alternatives.length || typeof twoProblems !== 'boolean'
    || typeof reason !== 'string' || typeof sure !== 'boolean' || !Array.isArray(facts) || facts.length > 4) return null;
  const sentence = reason.trim();
  const usable = sentence.length > 0 && !(Array.from(sentence).length > sortReasonCharacters || /[\r\n]/.test(sentence)
    || /[.!?।॥！？](?:\s|$)/u.test(sentence.replace(/[.!?।॥！？]+$/u, ''))
    || /\b(?:MCD|DJB|PWD|NDMC|DDA|Delhi Jal Board|Municipal Corporation|Public Works Department|Cantonment Board|assigned to)\b|दिल्ली जल बोर्ड|नगर निगम|लोक निर्माण विभाग|छावनी बोर्ड/iu.test(sentence)
    || sentence !== redact(sentence));
  return { type, alternatives: type === 'something_else' ? alternatives : alternatives.slice(0, 2), reason: usable ? sentence : 'The report words suggest this problem type.',
    twoProblems, sure, facts: groundedFacts(facts, text) };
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
