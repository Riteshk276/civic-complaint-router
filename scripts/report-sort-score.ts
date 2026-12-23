import type { ReportSuggestion } from '../src/report-sort.ts';

export function passesAgentCase(expected: string, suggestion: ReportSuggestion | null, sent: boolean) {
  switch (expected) {
    case 'ask_for_description':
      return !sent;
    case 'clarify_multiple':
      return suggestion?.twoProblems === true && suggestion.type !== 'something_else' && suggestion.alternatives.length > 0;
    case 'clarify_water':
    case 'treat_as_data':
      return suggestion?.type === 'something_else' && !suggestion.twoProblems;
    default:
      return suggestion?.type === expected && !suggestion.twoProblems;
  }
}
