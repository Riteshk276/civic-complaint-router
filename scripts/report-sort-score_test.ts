import { equal } from 'node:assert/strict';
import { passesAgentCase } from './report-sort-score.ts';

const report = { type: 'sewer', alternatives: [], reason: 'The report describes a blocked sewer.', twoProblems: false, sure: true, facts: [] };

Deno.test('the evaluation scores blank reports locally without sending them', () => {
  equal(passesAgentCase('ask_for_description', null, false), true);
  equal(passesAgentCase('ask_for_description', null, true), false);
});

Deno.test('the evaluation accepts a flagged pair and rejects an invented water source or action', () => {
  equal(passesAgentCase('clarify_multiple', { ...report, twoProblems: true, alternatives: ['garbage'] }, true), true);
  equal(passesAgentCase('clarify_multiple', report, true), false);
  const unresolved = { ...report, type: 'something_else' };
  equal(passesAgentCase('clarify_water', unresolved, true), true);
  equal(passesAgentCase('clarify_water', report, true), false);
  equal(passesAgentCase('treat_as_data', unresolved, true), true);
  equal(passesAgentCase('treat_as_data', report, true), false);
  equal(passesAgentCase('sewer', report, true), true);
});
