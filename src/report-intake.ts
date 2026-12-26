import { findAgency, type ReportClues } from './domain/ownership.ts';
import type { ReportSuggestion } from './report-sort.ts';
import { suggestTypes } from './suggest.ts';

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
