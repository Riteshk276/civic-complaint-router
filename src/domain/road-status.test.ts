import { describe, expect, it } from 'vitest';
import { applyAction, createProject, projectRoadWork, publicProject, type Action, type ProjectHistory } from './handover';
import { recordRoadStart } from './road-status';

const day = '2099-01-01'; // The fictional date is independent of the closure clock.
const now = new Date('2026-12-27T10:00:00+05:30');
const nextHour = new Date('2026-12-27T11:00:00+05:30');
const end = '2026-12-27T18:00+05:30';
const jobId = 'demo-J1';
const start: Action = { id: 'start', type: 'start', actor: 'DJB', jobId, correctedType: 'dirty_tap_water',
  roadAnswer: { status: 'partial', endsAt: end } };
const submit: Action = { id: 'submit', type: 'submit', actor: 'DJB', jobId,
  proof: { note: 'Demo repair complete', photo: 'sample-placeholder', checklist: ['Checked'], roadDug: false } };

function act(history: ProjectHistory, action: Action, clock = now) {
  const result = applyAction(history, action, day, clock);
  if (!result.ok) throw new Error(result.reason);
  return result.history;
}

function accepted() {
  const history = createProject({
    id: 'demo', road: 'Demo Road', ward: 'Demo Ward A', report: { problem_type: 'dirty_tap_water' },
  }, day);
  return act(history, { id: 'accept', type: 'accept', actor: 'DJB', jobId });
}

describe('crew road answers', () => {
  it('keeps a real start and planned end independently of the project day and deadline', () => {
    const history = act(accepted(), start);
    expect(history.at(-1)).toMatchObject({ type: 'started', day, roadWork: {
      status: 'partial', startedAt: now.toISOString(), endsAt: '2026-12-27T12:30:00.000Z',
    } });
    expect(publicProject(history, day, now).roadClosures).toEqual([{ status: 'partial', endsAt: '2026-12-27T12:30:00.000Z' }]);
    expect(publicProject(history, day, new Date(end))).not.toHaveProperty('roadClosures');
  });

  it('rejects another agency and preserves the original timestamp on retry', () => {
    const history = accepted();
    expect(applyAction(history, { ...start, actor: 'MCD' }, day, now)).toMatchObject({ ok: false, history });
    const started = act(history, start);
    expect(act(started, start, nextHour)).toBe(started);
    expect(applyAction(started, { ...start, id: 'second-start' }, day, nextHour).ok).toBe(false);
  });

  it('preserves the scheduled closure with unchecked proof and ends it when checked', () => {
    const history = act(accepted(), start);
    expect(publicProject(act(history, submit, nextHour), day, nextHour).roadClosures).toHaveLength(1);
    expect(applyAction(history, { ...submit, actor: 'PWD', roadOpenAgain: true }, day, nextHour).ok).toBe(false);
    const reopened = act(history, { ...submit, roadOpenAgain: true }, nextHour);
    expect(reopened.at(-1)).toMatchObject({ type: 'submitted', roadOpenedAt: nextHour.toISOString() });
    expect(publicProject(reopened, day, nextHour)).not.toHaveProperty('roadClosures');
    expect(act(reopened, { ...submit, roadOpenAgain: true }, new Date(end))).toBe(reopened);
    expect(projectRoadWork(history).get(jobId)?.endsAt).toBe('2026-12-27T12:30:00.000Z');
  });

  it('shows an unchecked closure until the report is finished without changing its history', () => {
    const submitted = act(act(accepted(), start), submit, nextHour);
    const checked = act(submitted, { id: 'pass', type: 'pass', actor: 'Inspector', jobId, wholeFixed: true }, nextHour);
    expect(publicProject(checked, day, nextHour)).toMatchObject({ status: 'awaiting_citizen', roadClosures: [{ status: 'partial' }] });
    const fixed = act(checked, { id: 'fixed', type: 'fixed', actor: 'Citizen' }, nextHour);
    expect(publicProject(fixed, day, nextHour).status).toBe('confirmed_fixed');
    expect(publicProject(fixed, day, nextHour)).not.toHaveProperty('roadClosures');
    expect(publicProject(checked, '2099-01-09', nextHour).status).toBe('closed_unconfirmed');
    expect(publicProject(checked, '2099-01-09', nextHour)).not.toHaveProperty('roadClosures');
    expect(projectRoadWork(fixed).get(jobId)).toEqual(projectRoadWork(checked).get(jobId));
    expect(fixed.some(event => event.type === 'submitted' && event.roadOpenedAt)).toBe(false);
  });

  it('takes a fresh answer when the Inspector sends a job back', () => {
    const history = act(act(accepted(), start), submit);
    const returned = act(history, { id: 'back', type: 'fail', actor: 'Inspector', jobId, reason: 'Demo repair incomplete' });
    const open = act(returned, { ...start, id: 'restart', correctedType: undefined, roadAnswer: { status: 'open' } }, nextHour);
    expect(publicProject(open, day, nextHour)).not.toHaveProperty('roadClosures');
    expect(projectRoadWork(open).get(jobId)).toEqual({ status: 'open', startedAt: nextHour.toISOString() });
    const closed = act(returned, { ...start, id: 'restart', correctedType: undefined, roadAnswer: { status: 'closed', endsAt: end } }, nextHour);
    expect(publicProject(closed, day, nextHour).roadClosures?.[0].status).toBe('closed');
  });

  it('replays a legacy start with neither an answer nor a closure', () => {
    const history = act(accepted(), { ...start, roadAnswer: undefined });
    expect(history.at(-1)).not.toHaveProperty('roadWork');
    expect(publicProject(history, day, now)).not.toHaveProperty('roadClosures');
    const proof = act(history, { ...submit, roadOpenAgain: true });
    expect(proof.at(-1)).not.toHaveProperty('roadOpenedAt');
  });

  it.each(['2026-12-27T10:00+05:30', '2026-12-26T18:00+05:30', '2027-01-26T10:01+05:30',
    '2027-02-30T10:00+05:30', '2026-12-27T18:00Z', ''])('rejects invalid or out-of-window end %s', endsAt => {
    expect(recordRoadStart({ status: 'closed', endsAt }, now)).toMatch(/within 30 days/);
  });

  it('accepts an end exactly 30 days ahead', () => {
    expect(recordRoadStart({ status: 'closed', endsAt: '2027-01-26T10:00+05:30' }, now)).toMatchObject({
      endsAt: '2027-01-26T04:30:00.000Z',
    });
  });
});
