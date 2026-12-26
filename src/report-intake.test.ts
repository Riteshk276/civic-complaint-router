import { expect, it } from 'vitest';
import { reconcileReportSuggestion } from './report-intake';
import type { ReportSuggestion } from './report-sort';

const practiceAi: ReportSuggestion = {
  type: 'sewer', alternatives: [], reason: 'A sewer is overflowing.', twoProblems: false, sure: true, facts: [],
};

it('practice conflicting clear types start a question before routing', () => {
  expect(reconcileReportSuggestion('Nobody picked up the trash at the kiosk.', practiceAi))
    .toMatchObject({ sure: false, alternatives: ['garbage'] });
});

it('practice agreement, similar ownership and AI off preserve their normal flow', () => {
  expect(reconcileReportSuggestion('Sewage is backing up at the gate.', practiceAi)).toBe(practiceAi);
  expect(reconcileReportSuggestion('The tap gives muddy water today.', practiceAi)).toBe(practiceAi);
  expect(reconcileReportSuggestion('A pile of bricks is outside the kiosk.', null)).toBeNull();
});

it('practice a tie or an unsure AI answer does not become a confident type', () => {
  expect(reconcileReportSuggestion('Potholes and rubbish by the crossing.', practiceAi)).toBe(practiceAi);
  const unsure = { ...practiceAi, sure: false };
  expect(reconcileReportSuggestion('Garbage is piling by the kiosk.', unsure)).toBe(unsure);
});
