import knowledge from '../data/sorting-knowledge.json' with { type: 'json' };

export const sortTypes = [...knowledge.types.map(problem => problem.id), ...Object.keys(knowledge.notHandled)];
export const sortDeadlineMs = 11000;
export const sortReasonCharacters = 120;

export const sortFactLimit = 6;
const { connected_parts: _connected, ...factValues } = knowledge.clues;
export { factValues };

type FactKind = keyof typeof factValues;
export type ReportFact = { kind: FactKind; value: string; quote: string };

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

const agencyWords: Record<string, RegExp> = {
  MCD: /\bmcd\b|municipal corporation|नगर निगम|एमसीडी/iu,
  DJB: /\bdjb\b|delhi jal board|दिल्ली जल बोर्ड|डीजेबी/iu,
  PWD: /\bpwd\b|public works department|लोक निर्माण विभाग|पीडब्ल्यूडी/iu,
};

const roadWord = /\b(?:road|street|lane|sadak|gali)\b|सड़क|गली|रोड/iu;
const coverWord = /\b(?:cover|lid|manhole|dhakkan|dhakan)\b|ढक्कन|मैनहोल/iu;
const waterSourceWords = {
  rainwater: /\b(?:rain|rainwater|baarish|barish)\b|बारिश|बरसात/iu,
  sewage: /\b(?:sewer|sewage|sewerage|ganda paani|ganda pani)\b|गंदा पानी|सीवर|सीवेज/iu,
  pipe: /\b(?:pipe|pipes|pipeline|supply line)\b|पाइप/iu,
};

const factWords: Partial<Record<FactKind, Record<string, RegExp>>> = {
  water_source: waterSourceWords,
  water_place: {
    road: roadWord,
    tap: /\b(?:tap|faucet|nal|nalke)\b|नल|टोंटी/iu,
    'inside the house': /\b(?:inside (?:the |our |my )?(?:house|home)|ghar ke andar)\b|घर के अंदर/iu,
  },
  outlet: {
    side: /\b(?:side|edge|kinare)\b|किनारे|बगल/iu,
    middle: /\b(?:middle|centre|center|beech)\b|बीच|मध्य/iu,
    both: /\bboth\b|\bdono\b|दोनों/iu,
  },
  under_cover: {
    sewage: waterSourceWords.sewage,
    rainwater: /\b(?:rain|rainwater|dry drain|baarish|barish)\b|बारिश|बरसात|सूखी नाली/iu,
  },
  cover_shape: { square: /\b(?:square|chaukor|chokor)\b|चौकोर/iu, round: /\b(?:round|circular|gol)\b|गोल/iu },
  road_type: {
    pwd: agencyWords.PWD, colony: /\bcolony\b|कॉलोनी|कालोनी/iu,
    main_road: /\b(?:main road|big road|badi sadak)\b|मुख्य सड़क|बड़ी सड़क/iu,
    inner_road: /\b(?:inner road|small road|small lane|andar ki gali|choti sadak)\b|अंदर की गली|छोटी सड़क/iu,
  },
  road_opened: {
    dug: /\b(?:dug|excavated|digging|khodi|khoda)\b|खोद|खुदी/iu,
    'broke by itself': /\b(?:broke (?:on its own|by itself)|gave way|apne aap toot)\b|अपने आप टूट/iu,
  },
  waste_kind: {
    household: /\b(?:household|kitchen|domestic|ghar ka)\b|घर का|घरेलू/iu,
    building: /\b(?:construction|building|rubble|brick|bricks|malba)\b|निर्माण|मलबा|ईंट/iu,
    'drain mud': /\b(?:silt|sludge|drain mud|nali ki gaad|naali ki gaad)\b|गाद|नाली की मिट्टी/iu,
  },
  rain: {
    recent: /\b(?:after (?:the )?rain|rained (?:today|recently|last night)|baarish hui|barish hui)\b|बारिश के बाद|बारिश हुई/iu,
    none: /\b(?:no (?:recent )?rain|has not rained|did not rain|(?:baarish|barish) nahi hui)\b|बारिश नहीं हुई/iu,
  },
  still_there: { no: /\b(?:was fixed|has been fixed|was repaired|works fine|is fine|(?:ab )?theek hai|pehle)\b|अब ठीक|ठीक हो गया|पहले/iu },
};

const instructionWords = /\b(?:send|assign|forward|route|please|should|must)\b|भेज/iu;
const negationWords = /\b(?:not|never|no|nahi|nahin|nhi)\b|नहीं|नही/iu;

function supportsFact({ kind, value, quote }: ReportFact) {
  if (instructionWords.test(quote)) return false;
  if (!(kind === 'rain' && value === 'none') && negationWords.test(quote)) return false;
  if (kind === 'sign_agency' || kind === 'cleaned_by') {
    const context = kind === 'sign_agency' ? /\b(?:sign|board|plaque|record)\b|साइन|बोर्ड|रिकॉर्ड/iu
      : /\b(?:cleaned|desilted|cleaning was done|safai ki)\b|सफाई की|साफ किया|साफ़ किया/iu;
    return agencyWords[value].test(quote) && context.test(quote.replace(/delhi jal board|दिल्ली जल बोर्ड/giu, ''));
  }
  if (!factWords[kind]?.[value]?.test(quote)) return false;
  if ((kind === 'road_type' || kind === 'road_opened') && !roadWord.test(quote)) return false;
  if ((kind === 'under_cover' || kind === 'cover_shape') && !coverWord.test(quote)) return false;
  if (kind === 'under_cover' && !/\b(?:under|below|beneath|neeche|niche)\b|नीचे/iu.test(quote)) return false;
  if (kind === 'outlet') {
    const hasOutlet = /\b(?:drain|cover|manhole|nala|nali|dhakkan)\b|नाला|नाली|मैनहोल|ढक्कन/iu.test(quote);
    return hasOutlet && (value !== 'both' || (factWords.outlet!.side.test(quote) && factWords.outlet!.middle.test(quote)));
  }
  return true;
}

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
    const fact = { kind, value, quote } as ReportFact;
    if (!supportsFact(fact)) continue;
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
    || typeof reason !== 'string' || typeof sure !== 'boolean' || !Array.isArray(facts) || facts.length > sortFactLimit) return null;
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
