import { equal, throws } from 'node:assert/strict';
import { confirmedReport, decodeAction } from './input.ts';
import { RequestError } from '../_shared/http.ts';

Deno.test('project actions reject an agency trying to refuse a job', () => {
  throws(() => decodeAction({
    id: '10000000-0000-4000-8000-000000000099', type: 'refuse', jobId: 'test-J1',
    target: 'PWD', reason: 'Demo rejection',
  }, 'agency-djb'), (error: unknown) => error instanceof RequestError && error.status === 400);
});

Deno.test('only site actions accept ordered, distinct supported parts', () => {
  const action = { id: '10000000-0000-4000-8000-000000000099', type: 'start', parts: ['sewer', 'cover'] };
  decodeAction(action, 'agency-djb');
  for (const input of [
    { ...action, parts: ['sewer', 'sewer'] }, { ...action, parts: ['sewer', 'other'] }, { ...action, type: 'submit' },
  ]) throws(() => decodeAction(input, 'agency-djb'), (error: unknown) => error instanceof RequestError && error.status === 400);
});


Deno.test('practice reports accept new types and mark low supply pressure', () => {
  const supply = confirmedReport({ problem_type: 'no_water', text: 'The tap only trickles in this sample.' });
  equal(supply.clues.low_pressure, true);
  equal(confirmedReport({ problem_type: 'dirty_tap_water' }).problemType, 'dirty_tap_water');
  equal(confirmedReport({ problem_type: 'fallen_tree' }).problemType, 'fallen_tree');
});
