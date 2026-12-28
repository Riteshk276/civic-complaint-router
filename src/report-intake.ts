import knowledge from '../data/sorting-knowledge.json' with { type: 'json' };
import { findAgency, toRoadType, type Agency, type ReportClues } from './domain/ownership.ts';
import { hasConnectedParts, localReportFacts, reportWords, type ReportSuggestion } from './report-sort.ts';
import { reportsLowPressure, suggestTypes } from './suggest.ts';

export function reconcileReportSuggestion(text: string, suggestion: ReportSuggestion | null): ReportSuggestion | null {
  if (!suggestion?.sure || suggestion.twoProblems) return suggestion;
  const [best, other] = suggestTypes(text);
  if (!best || best.id === suggestion.type || best.score === other?.score) return suggestion;

  const clues: ReportClues = Object.fromEntries(suggestion.facts.map(fact => [fact.kind, fact.value]));
  const candidates = (type: string) => findAgency({ ...clues, rulesVersion: 2, problem_type: type }).agencies;
  const fromAi = candidates(suggestion.type);
  const fromWords = candidates(best.id);
  const different = fromAi.length > 0 && fromWords.length > 0
    && fromAi.every(left => fromWords.every(right => left.agency !== right.agency));
  if (!different) return suggestion;
  return {
    ...suggestion, sure: false,
    alternatives: [best.id, ...suggestion.alternatives.filter(type => type !== best.id)].slice(0, 2),
  };
}

export type IntakeAnswers = Partial<Record<string, string>>;
export type IntakeConfirmation = { answers: IntakeAnswers; rejected: number; summaryConfirmed: boolean; inspectRequested?: boolean };
export type LinkedPart = { type: string; agency: Agency };
export type IntakeDecision =
  | { kind: 'ordinary' }
  | { kind: 'inspect' }
  | { kind: 'linked'; parts: readonly LinkedPart[] };

const byQuestion = new Map(knowledge.questions.map(question => [question.id, question]));
const roadTypes = new Set(['road_damage', 'road_dug', 'storm_drain', 'footpath', 'street_light']);

const roadWord = /\b(?:road|lane|street|sadak)\b|सड़क|गली/iu;
const damageWord = /\b(?:broken|sunk|sunken|cracked|caved in|potholes?|dhans|tooti|tuti)\b|टूट|धंस|धँस|गड्ढ/iu;
// A relative position must connect the road to the utility, not an unrelated object.
const utilityRoadRelation = /(?:\b(?:pipe|pipeline|supply line|paip|sewer|sewage)\b|पाइप|सीवर|सीवेज)[^.!?।;]{0,80}(?:\b(?:under(?:neath)?|beneath|below)\b|नीचे)\s+(?:(?:the|our|a|this|that|colony|pwd|broken|sunken|cracked)\s+){0,4}(?:\b(?:road|lane|street|sadak)\b|सड़क|गली)|(?:\b(?:road|lane|street|sadak)\b|सड़क|गली)[^.!?।;]{0,65}(?:\b(?:above|over|on top of)\b|ऊपर)\s+(?:(?:the|a|an|our|leaking|overflowing|broken)\s+){0,3}(?:\b(?:it|pipe|pipeline|sewer|paip)\b|पाइप|सीवर)|(?:\b(?:road|lane|street|sadak)\b|सड़क|गली)[^.!?।;]{0,15}(?:\b(?:ke\s+)?(?:neeche|niche)\b|के नीचे|नीचे)[^.!?।;]{0,35}(?:\b(?:pipe|paip|sewer)\b|पाइप|सीवर)/iu;
const damagedRoad = /(?:^|[.!?।;,]|\b(?:and|aur)\b|और)\s*(?:(?:the|our|a|that|this)\s+)?(?:\b(?:road|lane|street|sadak)\b|सड़क|गली)[^.!?।;]{0,65}(?:\b(?:broken|sunk|sunken|cracked|caved in|potholes?|dhans|tooti|tuti)\b|टूट|धंस|धँस|गड्ढ)|(?:\b(?:broken|sunken|cracked)\b|टूटी|टूटा|धंसी)\s+(?:(?:colony|pwd)\s+)?(?:\b(?:road|lane|street|sadak)\b|सड़क|गली)/iu;
const coverWord = /\b(?:covers?|manholes?|lids?|dhakkan|dhakan|drains?|nala|nali)\b|ढक्कन|मैनहोल|नाली|नाला/iu;
const sideWord = /\b(?:side|edge|kinare)\b|किनारे/iu;
const middleWord = /\b(?:middle|center|centre|beech)\b|बीच/iu;
const sewerWord = /\b(?:sewer|sewage|dirty water|smelly water|ganda paani|ganda pani)\b|सीवर|गंदा पानी|बदबूदार पानी/iu;
const overflowWord = /\b(?:overflow|overflowing|backing up|coming out|coming up|bah raha)\b|उफान|बह रहा|निकल/iu;
const pipeWord = /\b(?:pipe|pipeline|supply line|paip)\b|पाइप/iu;
const leakWord = /\b(?:leak|leaking|burst|dripping|phat|toot)\b|लीक|रिस|फट|टूट/iu;
const deniedLink = /\b(?:not|never|no|separate|nahi|nahin|alag)\b|नहीं|अलग/iu;

const seeTypes: Record<string, string> = {
  dirty_water: 'waterlogging', standing_rainwater: 'waterlogging', clean_leak: 'water_leak',
  road: 'road_damage', cover: 'cover',
};
const wasteTypes: Record<string, string> = { household: 'garbage', building: 'debris', 'drain mud': 'silt' };

function separateDescriptions(text: string) {
  const sentences = text.split(/\s*(?:[;,.!?।]|\b(?:and|but|lekin|aur)\b|(?:और|लेकिन))\s*/iu)
    .map(item => item.trim()).filter(Boolean);
  const distinct = new Map<string, string>();
  for (const sentence of sentences) {
    const [first, other] = suggestTypes(sentence);
    if (first && first.score !== other?.score && !distinct.has(first.id)) distinct.set(first.id, sentence);
  }
  return [...distinct].map(([type, words]) => ({ type, words }));
}

function pairFromWords(text: string, answers: IntakeAnswers): readonly [string, string] | undefined {
  if (deniedLink.test(text)) return;
  const bothOutlets = text.split(/[.!?।;\n]/u).find(clause =>
    coverWord.test(clause) && sideWord.test(clause) && middleWord.test(clause));
  if (bothOutlets) {
    const dirty = sewerWord.test(bothOutlets) || answers.water === 'sewage' || answers.see === 'dirty_water';
    if (dirty && (answers.outlet === 'both' || hasConnectedParts(bothOutlets)
      || /\b(?:and|aur)\b|और/iu.test(bothOutlets))) return ['sewer', 'storm_drain'];
  }
  if (!roadWord.test(text) || !damageWord.test(text) || !damagedRoad.test(text) || !utilityRoadRelation.test(text)) return;
  if (pipeWord.test(text) && leakWord.test(text) && !sewerWord.test(text)) return ['water_leak', 'road_damage'];
  if (sewerWord.test(text) && overflowWord.test(text) && !pipeWord.test(text)) return ['sewer', 'road_damage'];
}

export function reportIntake(text: string, suggestion: ReportSuggestion | null, answers: IntakeAnswers, rejected = 0) {
  const safeText = reportWords(text);
  const pair = rejected ? undefined : pairFromWords(safeText, answers);
  const underCover = !rejected && localReportFacts(safeText).find(fact => fact.kind === 'under_cover');
  const descriptions = separateDescriptions(safeText);
  const beneath = /\b(?:under|below|beneath|neeche|niche)\b|नीचे/iu;
  const separate = rejected || pair || hasConnectedParts(safeText) ? [] : underCover
    ? descriptions.filter(item => item.type === 'cover' || !beneath.test(item.words))
      .map(item => item.type === 'cover' ? { ...item, words: [item.words, ...descriptions
        .filter(other => other.type !== 'cover' && beneath.test(other.words)).map(other => other.words)].join(', ') } : item)
    : descriptions;
  const twoProblems = separate.length > 1;
  const selection = twoProblems && answers.first !== '' && answers.first !== undefined ? separate[Number(answers.first)] : undefined;
  const words = selection?.words ?? safeText;
  const aiFacts = selection || rejected || suggestion?.twoProblems ? [] : suggestion?.facts ?? [];
  const facts: ReportClues = Object.fromEntries([
    ...localReportFacts(words),
    ...aiFacts.filter(fact => words.includes(fact.quote) && fact.kind !== 'still_there'),
  ].map(fact => [fact.kind, fact.value]));
  if (facts.water_place === 'tap') facts.water_source = undefined;
  if (answers.road !== undefined) facts.road_type = answers.road;
  if (answers.water !== undefined) facts.water_source = answers.water;
  if (answers.outlet !== undefined) facts.outlet = answers.outlet;
  if (answers.under_cover !== undefined) facts.under_cover = answers.under_cover;
  if (answers.cleaner !== undefined) facts.cleaned_by = answers.cleaner;
  if (answers.waste !== undefined) facts.waste_kind = answers.waste;
  if (answers.see === 'standing_rainwater') facts.water_source = 'rainwater';
  if (answers.see === 'dirty_water') facts.water_source = 'sewage';

  const model = !selection && !rejected ? reconcileReportSuggestion(words, suggestion) : null;
  const [best, other] = suggestTypes(words, facts);
  const modelChose = !!(model?.sure && !model.twoProblems && model.type !== 'something_else');
  const wordChose = best && best.score !== other?.score;
  let type = (selection?.type ?? (underCover && !twoProblems ? 'cover' : undefined)) ?? (modelChose ? model!.type : !model && !rejected && wordChose ? best.id : undefined);
  if (pair && !selection && !rejected) type = pair[0];
  if (!type && !model && !rejected && facts.water_place === 'road'
    && /\b(?:water|paani|pani)\b|पानी/iu.test(words)) type = 'waterlogging';
  if (answers.see !== undefined) type = seeTypes[answers.see] ?? undefined;
  if (answers.see === 'dirty_water' && facts.water_place === 'tap') type = 'dirty_tap_water';
  if (answers.see === 'waste' && typeof facts.waste_kind === 'string') type = wasteTypes[facts.waste_kind];
  if (answers.tap) type = answers.tap;
  if (answers.small) type = answers.small;
  if (answers.waste) type = wasteTypes[answers.waste] ?? type;
  if (type === 'cover' && facts.under_cover === undefined && facts.water_source && facts.outlet !== 'both') {
    // A source near a cover is different from water seen beneath it.
    facts.water_source = undefined;
  }
  if (type === 'no_water') facts.low_pressure = reportsLowPressure(words);

  return {
    type, facts, words, answers, rejected, separate, twoProblems,
    suggestedByAi: modelChose && type === model?.type && !pair && answers.see === undefined,
    pair: selection ? undefined : pair,
    connected: !rejected && !selection && (!!pair || hasConnectedParts(words) || facts.connected_parts === 'yes'
      || facts.outlet === 'both' || !!model?.twoProblems && !twoProblems),
  };
}

type Intake = ReturnType<typeof reportIntake>;
export type ReportQuestion = { id: string; prompt: string; answers: readonly (readonly string[])[]; number: number };

function routeIntake(type: string | undefined, facts: ReportClues) {
  return findAgency({ ...facts, rulesVersion: 2, problem_type: type, follow_up: {} });
}

export function nextReportQuestion(clues: Intake): ReportQuestion | undefined {
  const { answers, type, facts, words, rejected, twoProblems, separate, pair } = clues;
  const count = Object.keys(answers).length;
  if (count >= 3 || rejected >= 2 || (rejected === 0 && twoProblems && answers.first === '')) return;
  const ask = (id: string, choices?: readonly (readonly string[])[]): ReportQuestion | undefined => {
    const question = byQuestion.get(id);
    return question && !Object.hasOwn(answers, id)
      ? { id, prompt: question.prompt, answers: choices ?? question.answers, number: count + 1 } : undefined;
  };
  if (rejected === 0 && twoProblems && !Object.hasOwn(answers, 'first')) {
    return ask('first', [...separate.map((item, index) => [String(index), item.words]), ['', "I'm not sure"]]);
  }
  if (!type && !Object.hasOwn(answers, 'see')) return facts.water_place === 'tap' && rejected === 0 ? ask('tap') : ask('see');
  if (type === 'waterlogging' && !facts.water_source && !Object.hasOwn(answers, 'water')) return ask('water');
  if (!facts.outlet && (pair?.[1] === 'storm_drain'
    || (facts.water_source === 'sewage' && coverWord.test(words) && sideWord.test(words) && middleWord.test(words)))) return ask('outlet');
  if (type === 'cover' && !facts.under_cover && !facts.water_source && !Object.hasOwn(answers, 'under_cover')) return ask('under_cover');
  if (answers.see === 'waste' && !facts.waste_kind) return ask('waste');
  if (answers.see === 'tap') return ask('tap');
  if (answers.see === 'small') return ask('small');
  if (type === 'silt' && !facts.cleaned_by && routeIntake(type, facts).agencies.length !== 1) return ask('cleaner');
  const needsRoad = pair || (type && roadTypes.has(type)) || type === 'cover' && facts.under_cover === 'rainwater'
    || type === 'waterlogging' && facts.water_source === 'rainwater';
  if (needsRoad && !facts.road_type && routeIntake(type, facts).agencies.length !== 1) return ask('road');
  if (pair && !facts.road_type) return ask('road');
}

export function decideReportIntake(clues: Intake, confirmation: IntakeConfirmation): IntakeDecision {
  const { pair, connected, facts, type, answers } = clues;
  if (type && Object.hasOwn(knowledge.notHandled, type) && !connected) return { kind: 'ordinary' };
  if (confirmation.inspectRequested || confirmation.rejected >= 2 || !type || (clues.twoProblems && !answers.first && answers.first !== '0')
    || (!confirmation.summaryConfirmed && !connected)) return { kind: 'inspect' };
  if (!connected) return { kind: 'ordinary' };
  const explicitRoad = toRoadType(facts.road_type);
  if (!pair || !explicitRoad || (answers.outlet !== 'both' && !confirmation.summaryConfirmed)
    || (answers.outlet && answers.outlet !== 'both' && pair[1] === 'storm_drain')) return { kind: 'inspect' };
  const compatible = new Set([...pair, 'waterlogging', ...(pair[1] === 'storm_drain' ? ['cover'] : [])]);
  if (suggestTypes(clues.words).some(candidate => !compatible.has(candidate.id))) return { kind: 'inspect' };
  const parts = pair.flatMap(type => {
    const result = routeIntake(type, { road_type: explicitRoad });
    return result.disposition === 'offer' && result.agencies.length === 1 ? [{ type, agency: result.agencies[0].agency }] : [];
  });
  const sign = facts.sign_agency;
  const expectedRoad = explicitRoad === 'pwd' ? 'PWD' : 'MCD';
  if (parts.length !== 2 || (sign && sign !== expectedRoad)) return { kind: 'inspect' };
  return { kind: 'linked', parts };
}

export function hasReportWords(text: string) {
  const words = reportWords(text).match(/[\p{L}\p{M}]+/gu) ?? [];
  return words.filter(word => /\p{L}/u.test(word) && Array.from(word).length > 1
    && !/^(.)\1+$/u.test(word)
    && !/^(?:asdf[a-z]*|qwerty[a-z]*|zxcv[a-z]*|hello|hi|namaste)$/iu.test(word)
    && (!/^[a-z]+$/iu.test(word) || /[aeiouy]/iu.test(word))).length >= 2;
}

export function decodeIntakeAnswers(raw: unknown): IntakeAnswers | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return;
  const entries = Object.entries(raw);
  if (entries.length > 3 || !entries.every(([key, value]) => typeof value === 'string'
    && (key === 'first' ? /^(?:[0-2])?$/.test(value) : byQuestion.get(key)?.answers.some(answer => answer[0] === value)))) return;
  return Object.fromEntries(entries);
}


export function prepareReportIntake(text: string, report: ReportClues, confirmation: IntakeConfirmation,
  pinConfirmed: boolean, hasPhoto: boolean) {
  const parsed = reportIntake(text, null, confirmation.answers, confirmation.rejected);
  const submittedType = typeof report.problem_type === 'string' && report.problem_type !== 'something_else'
    ? report.problem_type : undefined;
  const decision = decideReportIntake({ ...parsed, type: parsed.type ?? submittedType }, confirmation);
  if (findAgency({ ...report, rulesVersion: 2 }).disposition === 'outside_coverage') return { words: parsed.words };
  if (decision.kind === 'inspect' && (report.coverage !== 'inside' || !pinConfirmed || !hasReportWords(text) || !hasPhoto)) {
    return { words: parsed.words, error: 'For an Inspector site check, confirm a pin in Delhi, describe the issue in at least two words, and attach a photo.' };
  }
  return {
    words: parsed.words, decision: report.coverage === 'inside' ? decision : undefined,
    road: decision.kind === 'linked' ? parsed.facts.road_type : undefined,
  };
}
