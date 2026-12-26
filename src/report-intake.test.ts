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

import knowledge from '../data/sorting-knowledge.json';
import { decideReportIntake, decodeIntakeAnswers, nextReportQuestion, prepareReportIntake, reportIntake } from './report-intake';
import { findAgency } from './domain/ownership';

const practiceCovers = 'Dirty water is coming out of the side drain and the middle cover on a colony road.';
const practiceQuestions = [
  { id: 'first', words: 'The sewer is overflowing and there is a pothole.', before: {} },
  { id: 'see', words: 'Something is wrong at the bend.', before: {} },
  { id: 'water', words: 'Standing water beside the kiosk.', before: {} },
  { id: 'outlet', words: practiceCovers, before: {} },
  { id: 'under_cover', words: 'A metal lid is missing by the kiosk.', before: {} },
  { id: 'waste', words: 'Something is lying at the bend.', before: { see: 'waste' } },
  { id: 'tap', words: 'The tap has an issue.', before: { see: 'tap' } },
  { id: 'small', words: 'Something is wrong near the bench.', before: { see: 'small' } },
  { id: 'cleaner', words: 'Silt left after cleaning at the bend.', before: {} },
  { id: 'road', words: 'There is a pothole by the kiosk.', before: {} },
] as const;

it.each(practiceQuestions)('practice $id uses the catalog and exhausts every answer path', ({ id, words, before }) => {
  const first = nextReportQuestion(reportIntake(words, null, before));
  const catalog = knowledge.questions.find(question => question.id === id)!;
  expect(first).toMatchObject({ id, prompt: catalog.prompt });
  if (!first) return;
  if (id !== 'first') expect(first.answers).toEqual(catalog.answers);
  let complete = 0;
  function walk(answers: Record<string, string>) {
    const intake = reportIntake(words, null, answers);
    const question = nextReportQuestion(intake);
    expect(Object.keys(answers).length).toBeLessThanOrEqual(3);
    if (question) {
      expect(Object.keys(answers)).not.toContain(question.id);
      for (const [value] of question.answers) walk({ ...answers, [question.id]: value });
      return;
    }
    const decision = decideReportIntake(intake, { answers, rejected: 0, summaryConfirmed: true });
    if (decision.kind === 'ordinary') {
      const route = findAgency({ ...intake.facts, problem_type: intake.type, rulesVersion: 2, coverage: 'inside', follow_up: {} });
      expect(['offer', 'offer_unconfirmed', 'site_check', 'not_handled']).toContain(route.disposition);
      if (route.disposition.startsWith('offer')) expect(route.agencies).toHaveLength(1);
    } else if (decision.kind === 'linked') expect(decision.parts).toHaveLength(2);
    complete++;
  }
  walk(before);
  expect(complete).toBeGreaterThanOrEqual(first.answers.length);
});

it('practice sewage below the cover makes the road question irrelevant', () => {
  expect(nextReportQuestion(reportIntake('A manhole cover is missing with sewage under the cover on a PWD road.', null, {}))).toBeUndefined();
});

it('practice two rejected summaries keep the report with no type until inspected', () => {
  expect(nextReportQuestion(reportIntake(practiceCovers, null, {}, 1))?.id).toBe('see');
  const intake = reportIntake(practiceCovers, null, {}, 2);
  expect(nextReportQuestion(intake)).toBeUndefined();
  expect(decideReportIntake(intake, { answers: {}, rejected: 2, summaryConfirmed: false })).toEqual({ kind: 'inspect' });
});

it.each([
  [practiceCovers, {}, 'linked', ['sewer', 'storm_drain']],
  [practiceCovers.replace(' on a colony road', ''), { road: '' }, 'inspect', []],
  ['A leaking pipe sits under a sunken road on a PWD road.', {}, 'linked', ['water_leak', 'road_damage']],
  ['An overflowing sewer runs beneath the broken road on a colony road.', {}, 'linked', ['sewer', 'road_damage']],
  ['A leaking pipe has damaged a road. The road is a big main road.', {}, 'inspect', []],
] as const)('practice links only confirmed eligible pairs: %s', (words, answers, expected, types) => {
  const intake = reportIntake(words, null, answers);
  const decision = decideReportIntake(intake, { answers, rejected: 0, summaryConfirmed: true });
  expect(decision.kind).toBe(expected);
  if (decision.kind === 'linked') expect(decision.parts.map(part => part.type)).toEqual(types);
});

it('practice validates the inspector gate and rejects unsupported answer keys', () => {
  const confirmation = { answers: {}, rejected: 2, summaryConfirmed: false };
  for (const [text, pin, photo] of [['asdf qwerty', true, true], ['Water everywhere', false, true], ['Water everywhere', true, false]] as const) {
    expect(prepareReportIntake(text, { coverage: 'inside' }, confirmation, pin, photo).error).toBeTruthy();
  }
  expect(prepareReportIntake('Water everywhere', { coverage: 'inside' }, confirmation, true, true).decision).toEqual({ kind: 'inspect' });
  expect(decodeIntakeAnswers({ road: 'DJB' })).toBeUndefined();
  expect(decodeIntakeAnswers({ arbitrary: 'sewer' })).toBeUndefined();
});


it('practice a third fault blocks direct linked jobs', () => {
  const intake = reportIntake(practiceCovers + ' The rubbish bins are also overflowing.', null, { outlet: 'both' });
  expect(decideReportIntake(intake, { answers: { outlet: 'both' }, rejected: 0, summaryConfirmed: true }))
    .toEqual({ kind: 'inspect' });
});

it.each([
  ['The pothole is on a big main road.', 'PWD'],
  ['The same pothole is on a small road inside a colony.', 'MCD'],
])('practice road descriptions %s leave ownership unconfirmed', (words, agency) => {
  const draft = reportIntake(words, null, {});
  expect(nextReportQuestion(draft)).toBeUndefined();
  expect(findAgency({ ...draft.facts, problem_type: draft.type, rulesVersion: 2, follow_up: {} }))
    .toMatchObject({ disposition: 'offer_unconfirmed', agencies: [{ agency }] });
});
