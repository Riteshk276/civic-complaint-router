import { describe, expect, it } from 'vitest';
import cases from '../../evals/cases.json';
import seeds from '../../data/seed-projects.json';
import roster from '../../data/demo-staff.json';
import knowledge from '../../data/sorting-knowledge.json';
import { findAgency, type DemoAssetRecord } from './ownership';
import {
  applyAction, createProject, projectState, publicProject, rosterProblems,
  type Action, type ProjectHistory,
} from './handover';

const startDay = '2026-12-02';
const laterDay = '2026-12-06';
const proof = { note: 'Sample repair done', photo: 'sample-placeholder', checklist: ['Site checked'] };

const testAssets: readonly DemoAssetRecord[] = [
  { id: 'TEST-SEWER', problemType: 'sewer', owner: 'DJB', source: 'src/domain/handover.test.ts' },
  { id: 'TEST-COVER', problemType: 'cover', owner: 'DJB', source: 'src/domain/handover.test.ts' },
];

const fixtureProject = (input: Parameters<typeof createProject>[0]) => createProject(input, startDay, testAssets);

function legacyRoad(history: ProjectHistory, agency: 'DJB' | 'PWD' | null): ProjectHistory {
  const [created, ...events] = history;
  if (created.type !== 'created') throw new Error('Expected creation');
  const details = { ...created.details };
  delete details.rulesVersion;
  return [{ ...created, details, jobs: [...created.jobs, { id: 'test-J2', problemType: 'road_damage',
    kind: 'road rebuilding', agency, dependsOn: ['test-J1'] }] }, ...events];
}

const sewerProject = () => fixtureProject({
  id: 'test', road: 'Demo Test Road', ward: 'Demo Ward A',
  report: { problem_type: 'sewer', asset_id: 'TEST-SEWER', road_type: 'pwd' },
  roadOwner: 'PWD', diggingAgency: 'DJB', restoration: 'road_owner',
});

function draft(history: ProjectHistory, action: Action, day = startDay) {
  return applyAction(history, action, day);
}

function send(history: ProjectHistory, action: Action, day = startDay): ProjectHistory {
  const result = draft(history, action, day);
  if (!result.ok) throw new Error(result.reason);
  return result.history;
}

function submit(history: ProjectHistory, jobId = 'test-J1', actor: 'DJB' | 'PWD' | 'MCD' = 'DJB', day = startDay) {
  history = send(history, { id: jobId + '-a', type: 'accept', actor, jobId }, day);
  const job = projectState(history, day).jobs.find(item => item.id === jobId)!;
  history = send(history, { id: jobId + '-s', type: 'start', actor, jobId,
    correctedType: job.dependsOn.length ? undefined : job.problemType }, day);
  return send(history, { id: jobId + '-p', type: 'submit', actor, jobId,
    proof: { ...proof, roadDug: job.roadDigAnswerNeeded ? job.problemType !== 'cover' : undefined } }, day);
}

function passed(history: ProjectHistory, jobId = 'test-J1', day = startDay) {
  return send(history, { id: jobId + '-check', type: 'pass', wholeFixed: true, actor: 'Inspector', jobId }, day);
}

function singleProject() {
  return fixtureProject({
    id: 'test', road: 'Demo Test Road', ward: 'Demo Ward A',
    report: { problem_type: 'cover', asset_id: 'TEST-COVER' },
  });
}

function savedTransfer(history: ProjectHistory, agency: 'DJB' | 'MCD', correctedType?: 'sewer'): ProjectHistory {
  const [job, ...rest] = projectState(history, startDay).jobs;
  const created = history[0];
  const downstream = created.type === 'created' && created.details.restoration === 'digging_agency'
    ? rest.map(item => ({ ...item, agency })) : rest;
  return [...history, {
    type: 'transferred', day: startDay, jobId: job.id, fromAgency: job.agency, correctedType,
    jobs: [{ ...job, agency, ...(correctedType ? { kind: 'sewer repair', problemType: correctedType } : {}) },
      ...(correctedType ? [{ id: job.id.replace(/J1$/, 'J2'), kind: 'road rebuilding',
        problemType: 'road_damage' as const, agency: 'MCD' as const, dependsOn: [job.id] }] : downstream)],
    reason: 'typed private note', reasonCode: 'different_asset', actor: job.agency ?? 'Inspector', actorStaffId: job.staffId,
  }, { type: 'offered', day: startDay, jobId: job.id, agency, staffId: agency === 'DJB' ? 'DJ01' : 'ME01',
    dueDay: '2026-12-04', unconfirmed: true }];
}

function savedJointInspection(): ProjectHistory {
  return [...savedTransfer(sewerProject(), 'MCD'), {
    type: 'joint_inspection', day: startDay, jobId: 'test-J1', agencies: ['DJB', 'MCD'], reason: 'Old site dispute',
  }];
}

const legacyRefusal = {
  id: 'reject', type: 'refuse', actor: 'DJB', jobId: 'test-J1', reason: 'Demo rejection', target: 'MCD',
} as unknown as Action;

const developmentCases = cases.filter(c => c.kind === 'handover' && !c.holdout);
const checks: Record<string, () => void> = {
  pass_check: () => {
    const before = submit(sewerProject());
    const after = passed(before);
    expect(projectState(after, startDay).jobs).toMatchObject([
      { id: 'test-J1', status: 'done' }, { id: 'test-J2', status: 'offered', agency: 'PWD', staffId: 'PW01' },
    ]);
    expect(passed(after)).toBe(after);
    expect(projectState(before, startDay).jobs).toHaveLength(1);
  },
  agency_reject: () => {
    const initial = sewerProject();
    const rejected = draft(initial, legacyRefusal);
    expect(rejected).toMatchObject({ ok: false, history: initial });
    expect(projectState(rejected.history, startDay)).toMatchObject({
      status: 'open', jobs: [{ status: 'offered', agency: 'DJB' }],
    });
  },
  agency_close: () => {
    const ready = passed(submit(singleProject()));
    expect(draft(ready, { id: 'close', actor: 'DJB', type: 'fixed' })).toMatchObject({ ok: false, history: ready });
  },
  citizen_not_fixed: () => {
    const ready = passed(submit(singleProject()));
    expect(draft(ready, { id: 'feedback', actor: 'Citizen', type: 'not_fixed' }).ok).toBe(false);
    const reopened = send(ready, { id: 'feedback', actor: 'Citizen', type: 'not_fixed', reason: 'Cover still loose' });
    expect(projectState(reopened, startDay)).toMatchObject({ status: 'open', jobs: [{ status: 'sent_back', proof: null }] });
  },
  fail_check: () => {
    const submitted = submit(sewerProject());
    const rejected = send(submitted, {
      id: 'failed', actor: 'Inspector', type: 'fail', jobId: 'test-J1', reason: 'Sample check failed',
    });
    expect(projectState(rejected, startDay).jobs).toMatchObject([
      { status: 'sent_back', agency: 'DJB', proof: null },
    ]);
    expect(draft(rejected, { id: 'pass', actor: 'Inspector', type: 'pass', wholeFixed: true, jobId: 'test-J1' }).ok).toBe(false);
  },
  advance_demo_date: () => {
    expect(projectState(submit(sewerProject()), laterDay).jobs[0]).toMatchObject({
      late: true, agency: 'DJB', staffId: 'DJ01', escalatedTo: 'DJ03',
    });
  },
  choose_road_owner: () => {
    expect(projectState(passed(submit(sewerProject())), startDay).jobs[1].agency).toBe('PWD');
  },
  wrong_agency_accept: () => {
    const history = sewerProject();
    expect(draft(history, { id: 'wrong', actor: 'MCD', type: 'accept', jobId: 'test-J1' })).toMatchObject({
      ok: false, history,
    });
  },
  parallel_pass_check: () => {
    const ready = submit(sewerProject());
    const first = passed(ready);
    expect(passed(ready)).toEqual(first);
    expect(passed(first)).toBe(first);
    expect(draft(first, { id: 'different-id', actor: 'Inspector', type: 'pass', wholeFixed: true, jobId: 'test-J1' }).history).toBe(first);
    expect(first.filter(event => event.type === 'offered' && event.jobId === 'test-J2')).toHaveLength(1);
  },
  validate_staff_cycle: () => {
    expect(rosterProblems(roster)).toEqual([]);
    expect(rosterProblems([{ id: 'a', reports_to: 'b' }, { id: 'b', reports_to: 'a' }])).toContain('Reporting cycle from a');
    expect(rosterProblems([{ id: 'a', reports_to: 'missing' }])).toContain('Unknown manager missing for a');
  },
};

describe('handover development cases', () => {
  it.each(developmentCases.filter(c => !('status' in c && c.status === 'deferred')))('$id $title', entry => {
    const action = (entry.input as { action: string }).action;
    expect(checks[action], 'Every active development case must exercise real behavior').toBeTypeOf('function');
    checks[action]();
  });

  it.each(developmentCases.filter(c => 'status' in c && c.status === 'deferred'))('$id $title is deferred', entry => {
    expect(entry).toHaveProperty('status', 'deferred');
  });
});

describe('project transitions', () => {
  it('requires a note, photo and checklist before the inspector can pass the job', () => {
    let history = sewerProject();
    history = send(history, { id: 'a', actor: 'DJB', type: 'accept', jobId: 'test-J1' });
    history = send(history, { id: 's', actor: 'DJB', type: 'start', jobId: 'test-J1', correctedType: projectState(history, startDay).problemType });
    for (const incomplete of [{ ...proof, photo: '' }, { ...proof, note: '' }, { ...proof, checklist: [' '] }]) {
      expect(draft(history, { id: 'p', actor: 'DJB', type: 'submit', jobId: 'test-J1', proof: incomplete }).ok).toBe(false);
    }
    expect(draft(history, { id: 'pass', actor: 'Inspector', type: 'pass', wholeFixed: true, jobId: 'test-J1' }).ok).toBe(false);
  });

  it('confirms Fixed and times out only after seven complete demo days', () => {
    const ready = passed(submit(singleProject()));
    expect(projectState(ready, '2026-12-08').status).toBe('awaiting_citizen');
    expect(projectState(ready, '2026-12-09').status).toBe('closed_unconfirmed');
    expect(publicProject(ready, '2026-12-09').statusLabel).toBe('Closed, not confirmed by the citizen');
    expect(draft(ready, { id: 'expired', actor: 'Citizen', type: 'fixed' }, '2026-12-09').ok).toBe(false);
    const fixed = send(ready, { id: 'fixed', actor: 'Citizen', type: 'fixed' }, '2026-12-08');
    expect(projectState(fixed, '2026-12-10').status).toBe('confirmed_fixed');
  });

  it('replays legacy restoration assigned to the digging agency', () => {
    const project = fixtureProject({
      id: 'test', road: 'Demo Test Road', ward: 'Demo Ward B',
      report: { problem_type: 'sewer', asset_id: 'TEST-SEWER' },
      roadOwner: 'PWD', diggingAgency: 'DJB', restoration: 'digging_agency',
    });
    expect(projectState(passed(submit(legacyRoad(project, 'DJB'))), startDay).jobs[1]).toMatchObject({ agency: 'DJB', staffId: 'DJ03' });
  });

  it('replays the legacy transferred utility agency when the setting calls for the agency doing the digging', () => {
    const initial = fixtureProject({
      id: 'test', road: 'Demo Test Road', ward: 'Demo Ward A',
      report: { problem_type: 'sewer', asset_id: 'TEST-SEWER' },
      roadOwner: 'PWD', restoration: 'digging_agency',
    });
    const moved = savedTransfer(legacyRoad(initial, 'PWD'), 'MCD');
    expect(projectState(passed(submit(moved, 'test-J1', 'MCD')), startDay).jobs[1]).toMatchObject({
      status: 'offered', agency: 'MCD',
    });
  });

  it('does not offer a project while the ownership follow-up is pending', () => {
    const input = { id: 'silt', road: 'Demo Silt Road', ward: 'Demo Ward A' as const };
    const report = { problem_type: 'silt', cleaned_by: 'MCD' };
    expect(projectState(createProject({ ...input, report }, startDay), startDay).jobs[0]).toMatchObject({ agency: 'MCD', status: 'offered' });
    const answered = createProject({ ...input, report: { ...report, follow_up: {} } }, startDay);
    expect(projectState(answered, startDay).jobs[0]).toMatchObject({ agency: 'MCD', status: 'offered', ownership: 'not_confirmed' });
  });

  it('does not skip status changes or accept an unauthorized actor', () => {
    const initial = singleProject();
    const accepted = send(initial, { id: 'accept', actor: 'DJB', type: 'accept', jobId: 'test-J1' });
    const progress = send(accepted, { id: 'start', actor: 'DJB', type: 'start', jobId: 'test-J1', correctedType: 'cover' });
    const submitted = submit(initial);
    const done = passed(submitted);
    const states = [
      [initial, ['accept']], [accepted, ['start']], [progress, ['submit']],
      [submitted, ['pass', 'fail']], [done, ['fixed', 'not_fixed']],
    ] as const;
    const all = ['accept', 'start', 'submit', 'pass', 'fail', 'fixed', 'not_fixed', 'record_site'] as const;
    for (const [history, valid] of states) {
      for (const type of all) {
        const actor = type === 'pass' || type === 'fail' || type === 'record_site' ? 'Inspector'
          : type === 'fixed' || type === 'not_fixed' ? 'Citizen' : 'DJB';
        const action = { id: 'matrix-' + type, type, actor, jobId: 'test-J1', correctedType: type === 'start' ? 'cover' : undefined, reason: 'Demo reason', wholeFixed: true, proof: { ...proof, roadDug: false } } as const;
        expect(draft(history, action).ok, type).toBe(valid.some(allowed => allowed === type));
        expect(draft(history, { ...action, actor: 'PWD' }).ok).toBe(false);
      }
    }
  });

  it('keeps private proof, staff names and staff contact codes out of public output', () => {
    const member = roster.find(entry => entry.id === 'DJ01')!;
    let history = sewerProject();
    history = send(history, { id: 'a', actor: 'DJB', type: 'accept', jobId: 'test-J1' });
    history = send(history, { id: 's', actor: 'DJB', type: 'start', jobId: 'test-J1', correctedType: projectState(history, startDay).problemType });
    history = send(history, {
      id: 'p', actor: 'DJB', type: 'submit', jobId: 'test-J1',
      proof: { ...proof, roadDug: true, note: member.name + ' ' + member.demo_contact_code },
    });
    const view = publicProject(history, laterDay);
    expect(view.jobs[0]).toMatchObject({
      owner: { agency: 'DJB', post: 'Junior Engineer for sewers', subDepartment: 'engineering' },
    });
    expect(JSON.stringify(view)).not.toMatch(/staffId|DEMO-301|sample-placeholder/);
    expect(JSON.stringify(view)).not.toContain(member.name);
  });
});

describe('seed walkthroughs', () => {
  it('takes DEMO01 from its first DJB offer through two checks and Fixed', () => {
    const seed = seeds.find(entry => entry.id === 'DEMO01')!;
    const jobId = seed.id + '-J1';
    let history = createProject({
      id: seed.id, road: seed.road, ward: 'Demo Ward A',
      report: { problem_type: seed.problem_type, road_type: seed.road_type },
    }, startDay);
    expect(projectState(history, startDay)).toMatchObject({
      problemType: 'sewer', confidence: 'Likely', jobs: [
        { kind: 'sewer repair', status: 'offered', agency: 'DJB', staffId: 'DJ01' },
      ],
    });
    history = submit(history, jobId);
    expect(projectState(history, startDay).jobs).toHaveLength(1);
    history = passed(history, jobId);
    expect(projectState(history, startDay).jobs[1]).toMatchObject({ status: 'offered', agency: 'MCD', staffId: 'ME01' });
    history = passed(submit(history, seed.id + '-J2', 'MCD'), seed.id + '-J2');
    expect(projectState(history, startDay)).toMatchObject({ status: 'awaiting_citizen', roadReopened: true });
    history = send(history, { id: 'fixed', actor: 'Citizen', type: 'fixed' });
    expect(projectState(history, startDay).status).toBe('confirmed_fixed');
  });

  it('opens PWD rebuilding after the late DEMO02 DJB proof passes', () => {
    const seed = seeds.find(entry => entry.id === 'DEMO02')!;
    const jobId = seed.id + '-J1';
    const original = createProject({
      id: seed.id, road: seed.road, ward: 'Demo Ward A',
      report: { problem_type: seed.problem_type, asset_id: seed.id, road_type: seed.road_type },
      roadOwner: 'PWD', restoration: 'road_owner',
    }, startDay);
    const ready = submit(original, jobId, 'DJB', seed.events.at(-1)!.day);
    expect(projectState(ready, laterDay).jobs[0]).toMatchObject({ status: 'submitted', late: true, staffId: 'DJ01' });
    expect(projectState(passed(ready, jobId, laterDay), laterDay).jobs[1]).toMatchObject({
      status: 'offered', agency: 'PWD',
    });
  });
});

it('finishes a previously saved joint inspection using facts and proof', () => {
  const joint = savedJointInspection();
  const action = { id: 'legacy-check', type: 'record_site', actor: 'Inspector', jobId: 'test-J1',
    correctedType: 'road_damage', roadType: 'pwd', proof } as const;
  expect(draft(joint, { ...action, proof: undefined }).ok).toBe(false);
  expect(projectState(send(joint, action), startDay).jobs[0]).toMatchObject({ status: 'offered', agency: 'PWD' });
});

it('starts a new due period when a check fails or the citizen reopens a job', () => {
  const submitted = submit(singleProject());
  const failed = send(submitted, { id: 'late-fail', type: 'fail', actor: 'Inspector', jobId: 'test-J1', reason: 'Sample' }, laterDay);
  const reopened = send(passed(submitted), { id: 'reopen', type: 'not_fixed', actor: 'Citizen', reason: 'Sample' }, laterDay);
  for (const history of [failed, reopened]) {
    expect(projectState(history, laterDay).jobs[0]).toMatchObject({ status: 'sent_back', dueDay: '2026-12-08', late: false });
  }
});

it('opens an already waiting road job from old history when the inspector records the road type', () => {
  const submitted = submit(legacyRoad(fixtureProject({
    id: 'test', road: 'Demo Test Road', ward: 'Demo Ward A',
    report: { problem_type: 'sewer', asset_id: 'TEST-SEWER' }, restoration: 'road_owner',
  }), null));
  const action = { id: 'owner', type: 'record_road', actor: 'Inspector', jobId: 'test-J2', roadType: 'pwd' } as const;
  expect(draft(submitted, action).ok).toBe(false);
  const ready: ProjectHistory = [...submitted, { type: 'passed', jobId: 'test-J1', day: startDay }];
  expect(publicProject(ready, startDay).jobs[1]).toMatchObject({ notice: 'Road type needed' });
  expect(draft(ready, { ...action, roadType: undefined }).ok).toBe(false);
  expect(draft(ready, { ...action, actor: 'DJB' }).ok).toBe(false);
  expect(projectState(send(ready, action), startDay).jobs[1]).toMatchObject({ status: 'offered', agency: 'PWD' });
});

it('publishes fixed reasons and acting posts while keeping notes private', () => {
  const moved = savedTransfer(sewerProject(), 'MCD');
  const rejected = send(submit(moved, 'test-J1', 'MCD'), {
    id: 'fail', type: 'fail', actor: 'Inspector', jobId: 'test-J1', reasonCode: 'work_incomplete', reason: 'typed private note',
  } as const);
  const reopened = send(passed(submit(singleProject())), {
    id: 'reopen', type: 'not_fixed', actor: 'Citizen', reasonCode: 'other', reason: 'typed private note',
  } as const);
  expect(publicProject(rejected, startDay).history).toEqual(expect.arrayContaining([
    expect.objectContaining({ reason: 'Different asset', agency: 'DJB', subDepartment: 'engineering', post: 'Junior Engineer for sewers' }),
    expect.objectContaining({ reason: 'Work incomplete', agency: 'Independent', subDepartment: 'inspection', post: 'Demo Inspector' }),
  ]));
  expect(publicProject(reopened, startDay).history.at(-1)).toMatchObject({ reason: 'Other', post: 'Citizen' });
  expect(JSON.stringify([publicProject(rejected, startDay), publicProject(reopened, startDay)])).not.toContain('typed private note');
});

it('prevents nested edits to returned project history', () => {
  const history = sewerProject();
  const created = history[0];
  if (created.type !== 'created') throw new Error('Missing creation');
  expect(Reflect.set(created.details, 'road', 'Changed')).toBe(false);
  expect(Reflect.set(created.jobs[0], 'agency', 'MCD')).toBe(false);
  expect(Reflect.set(history, 0, null)).toBe(false);
});

it('opens an inspector site check without assigning either possible agency', () => {
  const input = { id: 'unclear', road: 'Demo Unclear Road', ward: 'Demo Ward A' as const };
  const report = { problem_type: 'storm_drain' };
  expect(createProject({ ...input, report }, startDay)).toHaveLength(1);
  const history = createProject({ ...input, report: { ...report, follow_up: {} } }, startDay);
  expect(projectState(history, startDay).jobs[0]).toMatchObject({
    agency: null, status: 'site_check', inspectionAgencies: ['MCD', 'PWD'],
  });
  expect(history.some(event => event.type === 'offered')).toBe(false);
});

it('requires site proof and routes by the inspector’s facts without an agency selection', () => {
  const initial = createProject({
    id: 'test', road: 'Demo Unclear Road', ward: 'Demo Ward A',
    report: { problem_type: 'storm_drain', follow_up: {} },
  }, startDay);
  const action = { id: 'observe', type: 'record_site', actor: 'Inspector', jobId: 'test-J1',
    correctedType: 'storm_drain', proof } as const;
  expect(draft(initial, { ...action, proof: undefined }).ok).toBe(false);
  expect(draft(initial, { ...action, actor: 'MCD' }).ok).toBe(false);
  const stillOpen = send(initial, action);
  expect(projectState(stillOpen, startDay).jobs[0]).toMatchObject({
    status: 'site_check', agency: null, missingFact: knowledge.questions.find(question => question.id === 'road')?.prompt,
  });
  const routed = send(stillOpen, { ...action, id: 'new-observation', correctedType: 'water_leak' });
  expect(projectState(routed, startDay)).toMatchObject({ problemType: 'water_leak', jobs: [
    { status: 'offered', agency: 'DJB', kind: 'pipe repair' },
  ] });
  expect(JSON.stringify(publicProject(routed, startDay))).not.toContain(proof.note);
});

it('automatically reroutes a different crew finding once and sends later disagreements to the Inspector', () => {
  const initial = createProject({
    id: 'test', road: 'Demo Correction Road', ward: 'Demo Ward A',
    report: { problem_type: 'storm_drain', road_type: 'colony' }, roadOwner: 'MCD',
  }, startDay);
  const accepted = send(initial, { id: 'accept-mcd', type: 'accept', actor: 'MCD', jobId: 'test-J1' });
  const correction = { id: 'correct', type: 'start', actor: 'MCD', jobId: 'test-J1', correctedType: 'sewer', proof } as const;
  expect(draft(accepted, { ...correction, proof: undefined }).ok).toBe(false);
  const attemptedRedirect = { ...correction, target: 'PWD' };
  expect(draft(accepted, attemptedRedirect).ok).toBe(false);
  const corrected = send(accepted, correction);
  expect(projectState(corrected, startDay).jobs[0]).toMatchObject({ agency: 'DJB', status: 'offered' });
  expect(send(corrected, correction)).toBe(corrected);
  expect(draft(corrected, { ...correction, id: 'other-tap' }).ok).toBe(false);
  const acceptedAgain = send(corrected, { id: 'accept-djb', type: 'accept', actor: 'DJB', jobId: 'test-J1' });
  const disputed = send(acceptedAgain, { ...correction, id: 'next-finding', actor: 'DJB', correctedType: 'road_damage' });
  expect(projectState(disputed, startDay).jobs[0]).toMatchObject({ agency: null, status: 'site_check' });
  expect(disputed.filter(event => event.type === 'offered').map(event => event.agency)).toEqual(['MCD', 'DJB']);
  const shared = publicProject(disputed, startDay);
  expect(shared.history).toEqual(expect.arrayContaining([
    expect.objectContaining({ label: 'Sent on automatically', reason: 'The site visit found a different problem' }),
    expect.objectContaining({ label: 'Site check by the inspector' }),
  ]));
  expect(JSON.stringify(shared)).not.toContain(proof.note);
  expect(JSON.stringify(shared)).not.toContain(proof.photo);
});

it('continues the first job when a crew finding still belongs to the assigned agency', () => {
  const initial = send(sewerProject(), { id: 'accepted', type: 'accept', actor: 'DJB', jobId: 'test-J1' });
  const corrected = send(initial, { id: 'corrected', type: 'start', actor: 'DJB', jobId: 'test-J1',
    correctedType: 'water_leak', proof });
  expect(projectState(corrected, startDay)).toMatchObject({ problemType: 'water_leak', jobs: [
    { agency: 'DJB', status: 'in_progress', kind: 'pipe repair', staffId: 'DJ02' },
  ] });
  expect(corrected.filter(event => event.type === 'offered')).toHaveLength(1);
});

it('offers MCD road rebuilding at the sewer check using the citizen’s colony road answer', () => {
  const initial = fixtureProject({
    id: 'test', road: 'Demo Test Road', ward: 'Demo Ward A',
    report: { problem_type: 'sewer', road_type: 'colony' },
  });
  const completed = passed(submit(initial));
  expect(projectState(completed, startDay).jobs[1]).toMatchObject({ status: 'offered', agency: 'MCD', ownership: 'not_confirmed' });
  expect(completed.slice(-2).map(event => event.type)).toEqual(['passed', 'offered']);
});

it('requires the road type as part of the pipe repair check when the road type remains unknown', () => {
  const initial = fixtureProject({
    id: 'test', road: 'Demo Test Road', ward: 'Demo Ward A', report: { problem_type: 'water_leak' },
  });
  const ready = submit(initial);
  const check = { id: 'pass-pipe', type: 'pass', wholeFixed: true, actor: 'Inspector', jobId: 'test-J1' } as const;
  expect(draft(ready, check).ok).toBe(false);
  const completed = send(ready, { ...check, roadType: 'pwd' });
  expect(projectState(completed, startDay).jobs[1]).toMatchObject({ status: 'offered', agency: 'PWD' });
});

it('opens the job matching the confirmed water source and waits for digging proof before creating a road job', () => {
  const history = createProject({
    id: 'test', road: 'Demo Water Road', ward: 'Demo Ward A',
    report: { problem_type: 'waterlogging', follow_up: { water_source: 'pipe' } },
  }, startDay);
  expect(projectState(history, startDay)).toMatchObject({
    problemType: 'water_leak',
    jobs: [{ status: 'offered', kind: 'pipe repair', agency: 'DJB', staffId: 'DJ02' }],
  });
});

it('uses the same agency for the road receipt and the offered job when a sign supplies a different clue', () => {
  const report = { problem_type: 'road_damage', road_type: 'colony', follow_up: { agency: 'PWD' } };
  const receipt = findAgency({ ...report, rulesVersion: 2 });
  expect(receipt).toMatchObject({ disposition: 'offer_unconfirmed', agencies: [{ agency: 'MCD' }] });
  expect(projectState(createProject({ id: 'test', road: 'Demo Road', ward: 'Demo Ward A', report }, startDay), startDay)
    .jobs[0]).toMatchObject({ status: 'offered', agency: receipt.agencies[0].agency, ownership: 'not_confirmed' });
});

it('routes silt from a cleaner recorded at the site', () => {
  const history = createProject({ id: 'silt', road: 'Demo Road', ward: 'Demo Ward A',
    report: { problem_type: 'silt', follow_up: {} } }, startDay);
  const result = send(history, { id: 'inspection', type: 'record_site', actor: 'Inspector',
    jobId: 'silt-J1', correctedType: 'silt', cleanedBy: 'DJB', proof } as Action);
  expect(projectState(result, startDay).jobs[0]).toMatchObject({ status: 'offered', agency: 'DJB' });
});

it.each(['garbage', 'debris'])('offers the Inspector’s %s finding to MCD despite a DJB sign', problem => {
  const initial = createProject({ id: 'test', road: 'Fictional Lane', ward: 'Demo Ward A',
    report: { problem_type: 'storm_drain', follow_up: {} } }, startDay);
  const routed = send(initial, { id: 'waste-observation', type: 'record_site', actor: 'Inspector',
    jobId: 'test-J1', correctedType: problem, signAgency: 'DJB', proof });
  expect(projectState(routed, startDay).jobs[0]).toMatchObject({
    status: 'offered', agency: 'MCD', ownership: 'not_confirmed',
  });
});
