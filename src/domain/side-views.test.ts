import legacyPractice from './side-views.legacy-practice.json';
import { describe, expect, it } from 'vitest';
import { applyAction, createProject, type Action, type ProjectHistory } from './handover';
import { pickStaff } from './ownership';
import { buildCitizenView, buildDeskViews, buildPublicView, canAddressAction, deskActors, type Desk, type DeskView, type ProjectSource } from './side-views';

const day = '2026-12-24';
const id = '10000000-0000-0000-0000-000000000001';
const j1 = id + '-J1';
const j2 = id + '-J2';
const privateFields = {
  words: 'ZebraWords', token: 'ZebraShare', reportPhoto: 'ZebraReportPhoto', answer: 'ZebraAnswer',
  exactPin: '28.621237', djbNote: 'ZebraDjbNote', djbPhoto: 'ZebraDjbPhoto', djbCheck: 'ZebraDjbCheck',
  mcdNote: 'ZebraMcdNote', mcdPhoto: 'ZebraMcdPhoto', mcdCheck: 'ZebraMcdCheck',
  inspectorNote: 'ZebraInspectorNote', reopenReason: 'ZebraReopenReason',
  djbStaff: pickStaff('DJB', 'engineering', 'sewer', 'Demo Ward A')!.name,
  djbContact: pickStaff('DJB', 'engineering', 'sewer', 'Demo Ward A')!.demo_contact_code,
  mcdStaff: pickStaff('MCD', 'engineering', 'road_damage', 'Demo Ward A')!.name,
  mcdContact: pickStaff('MCD', 'engineering', 'road_damage', 'Demo Ward A')!.demo_contact_code,
};

function expectFields(reply: unknown, ...expected: (keyof typeof privateFields)[]) {
  const body = JSON.stringify(reply);
  for (const [name, marker] of Object.entries(privateFields)) {
    expect(body.includes(marker), name).toBe(expected.some(key => key === name));
  }
}

function fixture() {
  const answers = { problem_type: 'sewer', coverage: 'inside', road_type: 'colony', cover_shape: privateFields.answer };
  let history = createProject({ id, road: 'Fictional Lane', ward: 'Demo Ward A', report: answers }, day);
  const view = (): ProjectSource => ({
    id, seed_key: null, public_location: { lat: 28.62, lon: 77.20 }, share_token: privateFields.token,
    report: { private_text: privateFields.words, photo_path: privateFields.reportPhoto,
      exact_pin: { lat: 28.621237, lon: 77.20073 }, answers }, history,
  });
  function act(action: Omit<Action, 'id'>) {
    const result = applyAction(history, { ...action, id: String(history.length) }, day);
    if (!result.ok) throw new Error(result.reason);
    history = result.history;
  }
  function submit(actor: 'DJB' | 'MCD') {
    const jobId = actor === 'DJB' ? j1 : j2;
    const proof = actor === 'DJB'
      ? { note: privateFields.djbNote, photo: privateFields.djbPhoto, checklist: [privateFields.djbCheck], roadDug: true }
      : { note: privateFields.mcdNote, photo: privateFields.mcdPhoto, checklist: [privateFields.mcdCheck] };
    act({ actor, jobId, type: 'accept' });
    act({ actor, jobId, type: 'start', correctedType: actor === 'DJB' ? 'sewer' : undefined });
    act({ actor, jobId, type: 'submit', proof });
  }
  return { view, act, submit };
}

describe('complete side replies', () => {
  it('scopes every private field and the allowed actions during a handover', () => {
    const f = fixture();
    f.submit('DJB');
    const pending = f.view();
    expectFields(buildCitizenView(pending, day), 'words', 'token', 'reportPhoto', 'answer', 'exactPin');
    expectFields(buildDeskViews(pending, day, 'djb'), 'words', 'djbStaff', 'djbContact', 'reportPhoto', 'exactPin', 'djbNote', 'djbPhoto', 'djbCheck');
    const mcd = buildDeskViews(pending, day, 'mcd');
    expect(mcd).toHaveLength(0);
    expectFields(mcd);
    expect(mcd.flatMap(row => row.actions)).toEqual([]);
    expectFields(buildDeskViews(pending, day, 'pwd'));
    const inspector = buildDeskViews(pending, day, 'inspector');
    expectFields(inspector, 'reportPhoto', 'exactPin', 'djbNote', 'djbPhoto', 'djbCheck', 'words');
    expect(inspector[0].actions).toEqual(['pass', 'fail']);
    expectFields(buildPublicView(pending, day));
    f.act({ actor: 'Inspector', jobId: j1, type: 'pass', wholeFixed: true });
    f.submit('MCD');
    const handover = f.view();
    expectFields(buildCitizenView(handover, day), 'words', 'token', 'reportPhoto', 'answer', 'exactPin', 'djbPhoto', 'djbCheck');
    expectFields(buildDeskViews(handover, day, 'djb'), 'djbStaff', 'djbContact', 'djbNote', 'djbPhoto', 'djbCheck');
    expectFields(buildDeskViews(handover, day, 'mcd'), 'words', 'djbNote', 'djbPhoto', 'djbCheck', 'mcdStaff', 'mcdContact', 'reportPhoto', 'exactPin', 'mcdNote', 'mcdPhoto', 'mcdCheck');
    expectFields(buildDeskViews(handover, day, 'pwd'));
    expectFields(buildDeskViews(handover, day, 'inspector'), 'djbNote', 'djbPhoto', 'djbCheck', 'reportPhoto', 'exactPin', 'mcdNote', 'mcdPhoto', 'mcdCheck', 'words');
    expectFields(buildPublicView(handover, day));
  });

  it('shares cleaned Inspector and reopening reasons for the right job', () => {
    const f = fixture();
    f.submit('DJB');
    f.act({ actor: 'Inspector', jobId: j1, type: 'fail', reason: privateFields.inspectorNote });
    expectFields(buildDeskViews(f.view(), day, 'djb'), 'words', 'inspectorNote', 'djbStaff', 'djbContact', 'reportPhoto', 'exactPin', 'djbNote', 'djbPhoto', 'djbCheck');
    f.act({ actor: 'DJB', jobId: j1, type: 'start' });
    f.act({ actor: 'DJB', jobId: j1, type: 'submit', proof: { roadDug: true, note: 'Repair', photo: 'Photo', checklist: ['Checked'] } });
    f.act({ actor: 'Inspector', jobId: j1, type: 'pass', wholeFixed: true });
    f.submit('MCD');
    f.act({ actor: 'Inspector', jobId: j2, type: 'pass', wholeFixed: true });
    const email = ['demo', 'example.invalid'].join('@');
    const phone = ['+91', '00000', '00000'].join(' ');
    f.act({ actor: 'Citizen', type: 'not_fixed', reason: privateFields.reopenReason + ' ' + email + ' ' + phone });
    const mcd = buildDeskViews(f.view(), day, 'mcd');
    expect(mcd[0].citizenReason).toBe('');
    expect(buildDeskViews(f.view(), day, 'inspector')[0].citizenReason).toBe(privateFields.reopenReason);
    f.act({ actor: 'Inspector', jobId: id + '-J3', type: 'record_site', correctedType: 'storm_drain',
      proof: { note: 'Side drain still blocked', photo: 'Photo', checklist: ['Checked'] } });
    expect(buildDeskViews(f.view(), day, 'mcd').find(row => row.job.id === id + '-J3')?.citizenReason).toBe(privateFields.reopenReason);
    expect(JSON.stringify(buildDeskViews(f.view(), day, 'djb'))).not.toContain(privateFields.reopenReason);
    expect(JSON.stringify(buildPublicView(f.view(), day))).not.toContain(privateFields.reopenReason);
    f.act({ actor: 'MCD', jobId: id + '-J3', type: 'accept' });
    f.act({ actor: 'MCD', jobId: id + '-J3', type: 'start', correctedType: 'storm_drain' });
    f.act({ actor: 'MCD', jobId: id + '-J3', type: 'submit', proof: { roadDug: false, note: 'Repair', photo: 'Photo', checklist: ['Checked'] } });
    expect(buildDeskViews(f.view(), day, 'inspector')[0].citizenReason).toBe(privateFields.reopenReason);
  });

  it('shows only the evidence under an open legacy or current site check', () => {
    const f = fixture();
    const project = f.view();
    const history: ProjectHistory = [...project.history, {
      day, type: 'joint_inspection', jobId: j1, agencies: ['DJB', 'PWD'], reason: privateFields.inspectorNote,
    }];
    const legacy = { ...project, history };
    expect(buildDeskViews(legacy, day, 'inspector')[0].actions).toEqual(['record_site']);
    expect(buildDeskViews(legacy, day, 'djb')).toEqual([]);
    expect(buildDeskViews(legacy, day, 'pwd')).toEqual([]);
    expectFields(buildDeskViews(legacy, day, 'inspector'), 'reportPhoto', 'exactPin', 'words');
    const finding = { problemType: 'sewer' as const,
      proof: { note: privateFields.djbNote, photo: privateFields.djbPhoto, checklist: [privateFields.djbCheck], roadDug: true } };
    const site = { ...project, history: [...history, {
      day, type: 'site_check', jobId: j1, agencies: ['DJB', 'PWD'], finding, missingFact: 'Confirm the problem.',
    }] as ProjectHistory };
    expectFields(buildDeskViews(site, day, 'inspector'), 'reportPhoto', 'exactPin', 'words', 'djbNote', 'djbPhoto', 'djbCheck');
    expectFields(buildCitizenView(site, day), 'words', 'token', 'reportPhoto', 'answer', 'exactPin');
  });

  it('authorizes only the selected side and job', () => {
    const { history } = fixture().view();
    const accept: Action = { type: 'accept', actor: 'DJB', id: 'a', jobId: j1 };
    expect(canAddressAction(history, day, 'djb', accept)).toBe(true);
    expect(canAddressAction(history, day, 'citizen', accept)).toBe(false);
    expect(canAddressAction(history, day, 'mcd', accept)).toBe(false);
    expect(canAddressAction(history, day, 'inspector', { ...accept, actor: 'Inspector', type: 'pass', wholeFixed: true })).toBe(false);
    expect(canAddressAction(history, day, 'djb', { id: 'a', actor: 'Citizen', type: 'fixed' })).toBe(false);
  });
});

it('shares earlier findings only with the active desk and open Inspector check', () => {
  const f = fixture();
  const email = ['demo', 'example.invalid'].join('@');
  const proof = { note: 'Sample observation ' + email, photo: 'sample-site', checklist: ['Checked'] };
  const parts = ['sewer', 'storm_drain'] as const;
  f.act({ actor: 'DJB', jobId: j1, type: 'accept' });
  f.act({ actor: 'DJB', jobId: j1, type: 'start', parts, proof });
  expect(buildDeskViews(f.view(), day, 'inspector')[0].earlier).toMatchObject([
    { agency: 'DJB', stage: 'Site finding', note: 'Sample observation', photo: 'sample-site', checklist: ['Checked'] },
  ]);
  f.act({ actor: 'Inspector', jobId: j1, type: 'record_site', parts, proof });
  expect(buildDeskViews(f.view(), day, 'mcd')[0]).toMatchObject({ earlier: undefined, reportWords: undefined });
  expect(buildDeskViews(f.view(), day, 'pwd')).toEqual([]);
  f.submit('DJB');
  f.act({ actor: 'Inspector', jobId: j1, type: 'pass' });
  expect(buildDeskViews(f.view(), day, 'djb')[0]).toMatchObject({ earlier: undefined, reportWords: undefined });
  expect(buildDeskViews(f.view(), day, 'mcd')[0].earlier).toMatchObject([
    { agency: 'DJB', stage: 'Site finding' }, { agency: 'Inspector', stage: 'Site finding' },
    { agency: 'DJB', stage: 'Proof passed', note: privateFields.djbNote },
  ]);
  expectFields(buildPublicView(f.view(), day));
  expect(JSON.stringify(buildPublicView(f.view(), day))).not.toContain('sample-site');
});


function originalFields({ linkedJobs, ...entry }: DeskView) {
  expectFields(linkedJobs ?? []);
  return entry;
}

// Captured from the corrected main at c700e548f9fe40c27b528d00679be0250064abba.
it.each(legacyPractice)('replays the full legacy $project.id views from main', ({ project, citizen, desks }) => {
  const source = project as unknown as ProjectSource;
  const plain = (value: unknown) => JSON.parse(JSON.stringify(value));
  expect(plain(buildCitizenView(source, day))).toEqual(citizen);
  for (const desk of Object.keys(deskActors) as Desk[]) {
    const rows = buildDeskViews(source, day, desk);
    expect(plain(rows.map(originalFields))).toEqual(desks[desk]);
    const jobs = buildPublicView(source, day).jobs;
    for (const { linkedJobs } of rows) {
      expect(linkedJobs?.map(({ id, kind, agency, status, waitReason }) => {
        expect(Boolean(waitReason)).toBe(status === 'waiting');
        return { id, kind, agency, status };
      })).toEqual(jobs.length > 1 ? jobs.map(({ id, kind, agency, status }) => ({ id, kind, agency, status })) : undefined);
    }
  }
});

function linkedPractice(roadType: 'colony' | 'pwd') {
  const f = fixture();
  const project = f.view();
  const agency = roadType === 'pwd' ? 'PWD' : 'MCD';
  const report = { problem_type: 'sewer', coverage: 'inside', road_type: roadType };
  const history = createProject({ id, road: 'Fictional Lane', ward: 'Demo Ward A', report,
    intake: { kind: 'linked', parts: [{ type: 'sewer', agency: 'DJB' }, { type: 'road_damage', agency }] },
  }, day);
  return { ...project, history };
}

it.each(['colony', 'pwd'] as const)('keeps existing fields for a new linked report on a %s road', road => {
  const project = linkedPractice(road);
  const submitted = [
    { actor: 'DJB', jobId: j1, type: 'accept' },
    { actor: 'DJB', jobId: j1, type: 'start', correctedType: 'sewer' },
    { actor: 'DJB', jobId: j1, type: 'submit',
      proof: { note: privateFields.djbNote, photo: privateFields.djbPhoto, checklist: [privateFields.djbCheck], roadDug: false } },
  ] as const;
  let history = project.history;
  for (const [index, act] of submitted.entries()) {
    const reply = applyAction(history, { ...act, id: 'linked-' + index }, day);
    if (!reply.ok) throw new Error(reply.reason);
    history = reply.history;
  }
  for (const desk of Object.keys(deskActors) as Desk[]) {
    for (const [label, version] of [['before work', project], ['awaiting check', { ...project, history }]] as const) {
      const rows = buildDeskViews(version, day, desk);
      expect(rows.map(originalFields)).toMatchSnapshot(desk + ' ' + label);
      const publicJobs = buildPublicView(version, day).jobs;
      expect(rows.map(row => row.linkedJobs)).toEqual(rows.map(() => publicJobs.map(({ id, kind, agency, status }) => ({
        id, kind, agency, status, waitReason: status === 'waiting' ? 'Road rebuilding waits for the earlier repairs and checks.' : null,
      }))));
      const opened = rows[0];
      if (opened) expect(buildDeskViews(version, day, desk, opened.job.id)).toEqual([opened]);
    }
  }
});
