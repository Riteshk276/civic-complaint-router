import { applyAction, createProject, projectState } from '../../../src/domain/handover.ts';
import { deepStrictEqual, equal, throws } from 'node:assert/strict';
import { confirmedReport, decodeAction, demoDay } from './input.ts';
import { demoProjects } from './seeds.ts';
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


const practicePin = { lat: 28.62, lon: 77.20 };
const practiceTwoCovers = 'Dirty water is coming out of the side drain and the middle cover.';
const practiceInput = { problem_type: 'sewer', pin: practicePin, pinConfirmed: true, text: practiceTwoCovers };
const practiceDay = '2026-12-24';

Deno.test('practice server rebuilds the two-cover chain from confirmed answers', () => {
  const report = confirmedReport({ ...practiceInput, jobs: [{ agency: 'MCD', type: 'garbage' }],
    intake: { answers: { outlet: 'both', road: 'pwd' }, rejected: 0, summaryConfirmed: true } });
  const history = createProject({ id: 'practice', road: 'Fictional Lane', ward: report.ward, report: report.clues,
    intake: report.intake }, practiceDay);
  const state = projectState(history, practiceDay);
  equal(state.linked, true);
  deepStrictEqual(state.jobs.map(({ problemType, agency, status, dependsOn }) => [problemType, agency, status, dependsOn]), [
    ['sewer', 'DJB', 'offered', []], ['storm_drain', 'PWD', 'waiting', ['practice-J1']],
  ]);
});

Deno.test('practice server requires consent to both parts and photo proof when road is unsure', () => {
  const input = { ...practiceInput, road_type: 'pwd', intake: { answers: { outlet: 'both', road: '' },
    rejected: 0, summaryConfirmed: true } };
  throws(() => confirmedReport(input), RequestError);
  const checked = confirmedReport({ ...input, photoPath: 'fictional/attachment' });
  equal(checked.intake?.kind, 'inspect');
  equal(checked.problemType, 'something_else');
  const unconfirmed = confirmedReport({ ...practiceInput, photoPath: 'fictional/attachment',
    intake: { answers: { road: 'pwd' }, rejected: 0, summaryConfirmed: false } });
  equal(unconfirmed.intake?.kind, 'inspect');
});


Deno.test('practice unresolved report opens an unassigned check the Inspector can route with proof', () => {
  const report = confirmedReport({ ...practiceInput, photoPath: 'fictional/attachment',
    intake: { answers: {}, rejected: 2, summaryConfirmed: false } });
  const history = createProject({ id: 'practice', road: 'Fictional Lane', ward: report.ward,
    report: report.clues, intake: report.intake }, practiceDay);
  const job = projectState(history, practiceDay).jobs[0];
  equal(job.status, 'site_check');
  equal(job.agency, null);
  const action = { type: 'record_site', actor: 'Inspector', id: 'practice-check', jobId: job.id, correctedType: 'sewer' } as const;
  equal(applyAction(history, action, practiceDay).ok, false);
  const checked = applyAction(history, { ...action, proof: {
    note: 'The fictional sewer is blocked.', photo: 'fictional/site-photo', checklist: ['Observed'],
  } }, practiceDay);
  if (!checked.ok) throw new Error(checked.reason);
  const next = projectState(checked.history, practiceDay);
  equal(next.problemType, 'sewer');
  equal(next.jobs[0].agency, 'DJB');
  equal(next.jobs[0].status, 'offered');
});


Deno.test('practice production seeds include a late sample on the real Delhi date', () => {
  const today = demoDay();
  const sample = demoProjects(today).find(project => project.seedKey === 'DEMO01');
  if (!sample) throw new Error('Missing fictional sample DEMO01');
  equal(projectState(sample.history, today).jobs[0].late, true);
});

Deno.test('road answers are optional and only accepted on the matching action', () => {
  const command = { id: '10000000-0000-4000-8000-000000000099', type: 'start' };
  const roadAnswer = { status: 'partial', endsAt: '2026-12-28T18:00+05:30' };
  equal(decodeAction(command, 'agency-djb').roadAnswer, undefined);
  deepStrictEqual(decodeAction({ ...command, roadAnswer }, 'agency-djb').roadAnswer, roadAnswer);
  equal(decodeAction({ ...command, type: 'submit', roadOpenAgain: true }, 'agency-djb').roadOpenAgain, true);
  for (const input of [
    { ...command, roadAnswer: { status: 'closed' } },
    { ...command, roadAnswer: { status: 'unknown' } },
    { ...command, type: 'submit', roadAnswer },
    { ...command, roadOpenAgain: true },
    { ...command, type: 'submit', roadOpenAgain: 'true' },
  ]) throws(() => decodeAction(input, 'agency-djb'), RequestError);
});
