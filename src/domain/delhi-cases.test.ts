import knowledge from '../../data/sorting-knowledge.json';
import { expect, it } from 'vitest';
import { applyAction, createProject, projectState, type Action } from './handover';
import { findAgency, type ReportClues } from './ownership';

const day = '2026-12-24';
const colony = { road_type: 'colony' };
const pwd = { road_type: 'pwd' };

it.each<[string, ReportClues, string, string[]]>([
  ['sewer', pwd, 'offer', ['DJB']],
  ['storm_drain', colony, 'offer', ['MCD']],
  ['storm_drain', pwd, 'offer', ['PWD']],
  ['storm_drain', {}, 'site_check', ['MCD', 'PWD']],
  ['waterlogging', { water_source: 'sewage' }, 'offer', ['DJB']],
  ['waterlogging', { water_source: 'pipe' }, 'offer', ['DJB']],
  ['waterlogging', { ...colony, water_source: 'rainwater' }, 'offer', ['MCD']],
  ['waterlogging', { ...pwd, water_source: 'rainwater' }, 'offer', ['PWD']],
  ['waterlogging', {}, 'site_check', ['DJB', 'MCD', 'PWD']],
  ['waterlogging', pwd, 'site_check', ['DJB', 'PWD']],
  ['waterlogging', colony, 'site_check', ['DJB', 'MCD']],
  ['cover', {}, 'site_check', ['DJB', 'MCD', 'PWD']],
  ['silt', {}, 'site_check', ['DJB', 'MCD', 'PWD']],
  ['storm_drain', { sign_agency: 'DJB', ...pwd }, 'offer_unconfirmed', ['PWD']],
  ['sewer', { sign_agency: 'PWD' }, 'offer_unconfirmed', ['DJB']],
  ['storm_drain', { sign_agency: 'DJB' }, 'site_check', ['MCD', 'PWD']],
  ['cover', { cover_shape: 'square', water_source: 'sewage' }, 'offer', ['DJB']],
  ['cover', { ...colony, water_source: 'rainwater' }, 'offer', ['MCD']],
  ['cover', { ...pwd, water_source: 'rainwater' }, 'offer', ['PWD']],
  ['cover', pwd, 'site_check', ['DJB', 'PWD']],
  ['water_leak', {}, 'offer', ['DJB']],
  ['road_damage', colony, 'offer', ['MCD']],
  ['road_damage', pwd, 'offer', ['PWD']],
  ['road_damage', {}, 'site_check', ['MCD', 'PWD']],
  ['road_dug', { ...pwd, restoration: 'digging_agency', digging_agency: 'DJB' }, 'offer', ['PWD']],
  ['silt', { cleaned_by: 'PWD' }, 'offer_unconfirmed', ['PWD']],
  ['silt', colony, 'site_check', ['DJB', 'MCD']],
  ['silt', pwd, 'site_check', ['DJB', 'PWD']],
  ['garbage', pwd, 'offer_unconfirmed', ['MCD']],
  ['debris', pwd, 'offer_unconfirmed', ['MCD']],
  ...(['NDMC', 'Delhi Cantonment Board', 'DDA', 'I&FC', 'NHAI', 'DSIIDC', 'DUSIB'].map(
    (area): [string, ReportClues, string, string[]] => ['sewer', { area }, 'outside_coverage', []])),
  ['sewer', { coverage: 'outside' }, 'outside_coverage', []],
  ['sewer', { coverage: 'unknown' }, 'unresolved', []],
  ['something_else', {}, 'unresolved', []],
])('%s with %j routes to %s', (problem_type, clues, disposition, agencies) => {
  const result = findAgency({ problem_type, coverage: 'inside', follow_up: {}, ...clues, rulesVersion: 2 });
  expect(result.disposition).toBe(disposition);
  expect(result.agencies.map(item => item.agency)).toEqual(agencies);
});

it.each([
  ['sewer', 'colony', false, undefined],
  ['sewer', 'colony', true, 'MCD'],
  ['water_leak', 'pwd', true, 'PWD'],
] as const)('%s on a %s road with digging %s', (problem_type, road_type, roadDug, owner) => {
  let history = createProject({
    id: 'case', road: 'Fictional Lane', ward: 'Demo Ward A', report: { problem_type, road_type, coverage: 'inside' },
  }, day);
  expect(projectState(history, day).jobs).toHaveLength(1);
  const send = (type: Action['type'], actor: Action['actor'], extra: Partial<Action> = {}) => {
    const result = applyAction(history, { ...extra, type, actor, id: type, jobId: 'case-J1' }, day);
    if (!result.ok) throw new Error(result.reason);
    history = result.history;
  };
  send('accept', 'DJB');
  send('start', 'DJB', { correctedType: problem_type });
  send('submit', 'DJB', { proof: { note: 'Sample repair', photo: 'sample-placeholder', checklist: ['Checked'], roadDug } });
  send('pass', 'Inspector', { wholeFixed: true });
  const state = projectState(history, day);
  expect(state.jobs[1]?.agency).toBe(owner);
  expect(state.status).toBe(owner ? 'open' : 'awaiting_citizen');
});

it('uses the Inspector’s order for three linked parts and preserves them after a dispute', () => {
  let history = createProject({ id: 'chain', road: 'Fictional Lane', ward: 'Demo Ward A',
    report: { problem_type: 'sewer', road_type: 'pwd' } }, day);
  const take = (action: Omit<Action, 'id' | 'jobId'>, jobId = 'chain-J1') => {
    const result = applyAction(history, { ...action, id: String(history.length), jobId }, day);
    if (!result.ok) throw new Error(result.reason);
    history = result.history;
  };
  const proof = { note: 'Fictional joint defect', photo: 'sample-placeholder', checklist: ['Checked'] };
  take({ type: 'accept', actor: 'DJB' });
  take({ type: 'start', actor: 'DJB', parts: ['sewer', 'storm_drain', 'road_damage'], proof });
  expect(projectState(history, day).jobs).toMatchObject([{ status: 'site_check', agency: null, inspectionAgencies: ['DJB', 'PWD'] }]);
  const invalid = applyAction(history, { id: 'wrong-order', jobId: 'chain-J1', actor: 'Inspector', type: 'record_site',
    parts: ['road_damage', 'sewer', 'storm_drain'], proof }, day);
  expect(invalid).toMatchObject({ ok: false, reason: 'Put road rebuilding last.' });
  const route = { id: 'inspector-order', jobId: 'chain-J1', actor: 'Inspector', type: 'record_site',
    parts: ['storm_drain', 'sewer', 'road_damage'], proof } as const;
  const saved = applyAction(history, route, day);
  if (!saved.ok) throw new Error(saved.reason);
  history = saved.history;
  expect(applyAction(history, route, day).history).toBe(history);
  expect(projectState(history, day).jobs).toMatchObject([
    { problemType: 'storm_drain', agency: 'PWD', status: 'offered' },
    { problemType: 'sewer', agency: 'DJB', status: 'waiting', dependsOn: ['chain-J1'] },
    { problemType: 'road_damage', agency: 'PWD', status: 'waiting', dependsOn: ['chain-J2'], ownership: 'routed' },
  ]);
  take({ type: 'accept', actor: 'PWD' });
  take({ type: 'start', actor: 'PWD', correctedType: 'cover', proof });
  expect(projectState(history, day).jobs).toMatchObject([
    { status: 'site_check' }, { problemType: 'sewer', status: 'waiting' }, { problemType: 'road_damage', status: 'waiting' },
  ]);
  take({ type: 'record_site', actor: 'Inspector', correctedType: 'storm_drain', proof });
  take({ type: 'accept', actor: 'PWD' });
  take({ type: 'start', actor: 'PWD', correctedType: 'storm_drain' });
  take({ type: 'submit', actor: 'PWD', proof: { ...proof, roadDug: true } });
  take({ type: 'fail', actor: 'Inspector', reason: 'Sample work incomplete' });
  expect(projectState(history, day).jobs.map(job => job.status)).toEqual(['sent_back', 'waiting', 'waiting']);
  take({ type: 'start', actor: 'PWD' });
  take({ type: 'submit', actor: 'PWD', proof: { ...proof, roadDug: true } });
  take({ type: 'pass', actor: 'Inspector' });
  take({ type: 'accept', actor: 'DJB' }, 'chain-J2');
  take({ type: 'start', actor: 'DJB', correctedType: 'sewer' }, 'chain-J2');
  take({ type: 'submit', actor: 'DJB', proof: { ...proof, roadDug: false } }, 'chain-J2');
  take({ type: 'fail', actor: 'Inspector', reason: 'Second sample check incomplete' }, 'chain-J2');
  expect(projectState(history, day).jobs.map(job => job.status)).toEqual(['done', 'sent_back', 'waiting']);
  take({ type: 'start', actor: 'DJB' }, 'chain-J2');
  take({ type: 'submit', actor: 'DJB', proof: { ...proof, roadDug: false } }, 'chain-J2');
  take({ type: 'pass', actor: 'Inspector', wholeFixed: true }, 'chain-J2');
  expect(projectState(history, day).jobs.map(job => job.status)).toEqual(['done', 'done', 'offered']);
});

function sewerCase() {
  let history = createProject({ id: 'joined', road: 'Fictional Lane', ward: 'Demo Ward A',
    report: { coverage: 'inside', problem_type: 'sewer', road_type: 'colony' } }, day);
  function attempt(action: Omit<Action, 'id' | 'jobId'>, number = 1) {
    const result = applyAction(history, { ...action, id: 'request-' + history.length, jobId: 'joined-J' + number }, day);
    history = result.history;
    return result;
  }
  function take(action: Omit<Action, 'id' | 'jobId'>, number = 1) {
    const result = attempt(action, number);
    if (!result.ok) throw new Error(result.reason);
  }
  const photo = { note: 'Fictional manhole and side drain checked', photo: 'sample-placeholder', checklist: ['Checked'] };
  function submit(number: number, actor: Action['actor'], correctedType: string, roadDug?: boolean) {
    take({ type: 'accept', actor }, number);
    const job = projectState(history, day).jobs.find(item => item.id === 'joined-J' + number)!;
    take({ type: 'start', actor, correctedType: projectState(history, day).linked || !job.dependsOn.length ? correctedType : undefined }, number);
    take({ type: 'submit', actor, proof: { ...photo, roadDug } }, number);
  }
  return { attempt, take, submit, photo, state: () => projectState(history, day) };
}

it.each([false, true])('finds the forgotten side drain before confirmation (dug road %s)', dug => {
  const demo = sewerCase();
  demo.submit(1, 'DJB', 'sewer', dug);
  expect(demo.attempt({ type: 'pass', actor: 'Inspector' })).toMatchObject({
    ok: false, reason: 'Answer whether the whole problem is fixed.',
  });
  demo.take({ type: 'pass', actor: 'Inspector', wholeFixed: false, parts: ['storm_drain'], proof: demo.photo });
  expect(demo.state().jobs).toMatchObject([{ status: 'done' }, { agency: 'MCD', status: 'offered' }]);
  expect(demo.attempt({ type: 'fixed', actor: 'Citizen' }).ok).toBe(false);
  demo.submit(2, 'MCD', 'storm_drain', false);
  demo.take({ type: 'pass', actor: 'Inspector', wholeFixed: true }, 2);
  if (dug) {
    expect(demo.state().jobs[2]).toMatchObject({ agency: 'MCD', kind: 'road rebuilding', status: 'offered' });
    expect(demo.state().status).toBe('open');
    demo.submit(3, 'MCD', 'road_damage');
    expect(demo.attempt({ type: 'pass', actor: 'Inspector' }, 3).ok).toBe(false);
    demo.take({ type: 'pass', actor: 'Inspector', wholeFixed: true }, 3);
  }
  expect(demo.state().status).toBe('awaiting_citizen');
  demo.take({ type: 'fixed', actor: 'Citizen' });
  expect(demo.state().status).toBe('confirmed_fixed');
});

it.each([false, true])('sends Not fixed to the Inspector, then offers the parts still open (both %s)', both => {
  const demo = sewerCase();
  demo.take({ type: 'accept', actor: 'DJB' });
  demo.take({ type: 'start', actor: 'DJB', parts: ['sewer', 'storm_drain'], proof: demo.photo });
  demo.take({ type: 'record_site', actor: 'Inspector', parts: ['sewer', 'storm_drain'], proof: demo.photo });
  demo.submit(1, 'DJB', 'sewer', false);
  demo.take({ type: 'pass', actor: 'Inspector' });
  demo.submit(2, 'MCD', 'storm_drain', false);
  demo.take({ type: 'pass', actor: 'Inspector', wholeFixed: true }, 2);
  demo.take({ type: 'not_fixed', actor: 'Citizen', reason: 'Fictional drain still blocked' });
  expect(demo.state().jobs).toMatchObject([
    { status: 'done', proof: demo.photo }, { status: 'done', proof: demo.photo },
    { id: 'joined-J3', status: 'site_check', agency: null },
  ]);
  demo.take({ type: 'record_site', actor: 'Inspector', correctedType: both ? undefined : 'storm_drain',
    parts: both ? ['sewer', 'storm_drain'] : undefined, proof: demo.photo }, 3);
  expect(demo.state().jobs.slice(2)).toMatchObject(both ? [
    { id: 'joined-J3', status: 'offered', agency: 'DJB' }, { id: 'joined-J4', status: 'waiting', agency: 'MCD' },
  ] : [{ id: 'joined-J3', status: 'offered', agency: 'MCD' }]);
  expect(demo.state().roadReopened).toBe(false);
});

it.each([false, true])('rebuilds only for digging after the last road job (dug again %s)', dugAgain => {
  const demo = sewerCase();
  demo.submit(1, 'DJB', 'sewer', true);
  demo.take({ type: 'pass', actor: 'Inspector', wholeFixed: true });
  demo.submit(2, 'MCD', 'road_damage');
  demo.take({ type: 'pass', actor: 'Inspector', wholeFixed: true }, 2);
  demo.take({ type: 'not_fixed', actor: 'Citizen', reason: 'Fictional sewer still blocked' });
  demo.take({ type: 'record_site', actor: 'Inspector', correctedType: 'sewer', proof: demo.photo }, 3);
  demo.submit(3, 'DJB', 'sewer', dugAgain);
  demo.take({ type: 'pass', actor: 'Inspector', wholeFixed: true }, 3);
  if (dugAgain) {
    expect(demo.state().jobs[3]).toMatchObject({ agency: 'MCD', kind: 'road rebuilding', status: 'offered' });
    demo.submit(4, 'MCD', 'road_damage');
    demo.take({ type: 'pass', actor: 'Inspector', wholeFixed: true }, 4);
  } else expect(demo.state().jobs).toHaveLength(3);
  expect(demo.state().status).toBe('awaiting_citizen');
  demo.take({ type: 'fixed', actor: 'Citizen' });
  expect(demo.state().status).toBe('confirmed_fixed');
});

it('assigns the linked silt job when a site check resolves its drain owner', () => {
  let history = createProject({ id: 'silt', road: 'Fictional Lane', ward: 'Demo Ward A',
    includeSiltRemoval: true, report: { problem_type: 'storm_drain', follow_up: {} } }, day);
  const proof = { note: 'Fictional check', photo: 'sample-placeholder', checklist: ['Checked'] };
  const result = applyAction(history, { id: 'site', type: 'record_site', actor: 'Inspector', jobId: 'silt-J1',
    correctedType: 'storm_drain', roadType: 'colony', proof }, day);
  if (!result.ok) throw new Error(result.reason);
  history = result.history;
  expect(projectState(history, day).jobs).toMatchObject([
    { agency: 'MCD', status: 'offered' }, { agency: 'MCD', status: 'waiting', dependsOn: ['silt-J1'] },
  ]);
  const [created, ...events] = history;
  if (created.type !== 'created') throw new Error('Expected creation');
  const details = { ...created.details };
  delete details.rulesVersion;
  expect(projectState([{ ...created, details }, ...events], day).jobs[1].agency).toBe('MCD');
});


it('opens a practice site check with three candidates and no assignment', () => {
  const history = createProject({
    id: 'practice', road: 'Fictional Lane', ward: 'Demo Ward A',
    report: { problem_type: 'waterlogging', coverage: 'inside', follow_up: {} },
  }, day);
  expect(projectState(history, day).jobs).toMatchObject([
    { status: 'site_check', agency: null, inspectionAgencies: ['DJB', 'MCD', 'PWD'] },
  ]);
});


it.each(knowledge.ownershipRules)('practice rule $id $type $when', rule => {
  const route = findAgency({ rulesVersion: 2, problem_type: rule.type, coverage: 'inside', follow_up: {}, ...rule.when });
  expect(route.rules[0]).toMatchObject({ id: rule.id, strength: rule.strength });
  expect(route.rules[0].sources).toEqual(rule.sources.map(key => knowledge.sources[key as keyof typeof knowledge.sources].url));
  expect(route.agencies.map(candidate => candidate.agency)).toEqual(rule.agencies);
  expect(route.confidence).toBe(rule.agencies.length === 1 && rule.strength === 'medium' ? 'Likely' : 'Unsure');
});

it.each(Object.keys(knowledge.notHandled))('saves practice report for %s without assignment', problem_type => {
  const report = { problem_type, coverage: 'inside', follow_up: {} };
  expect(findAgency({ ...report, rulesVersion: 2, sign_agency: 'MCD' })).toMatchObject({
    disposition: 'not_handled', agencies: [], reason: knowledge.notHandledMessage,
  });
  const history = createProject({ id: 'practice', road: 'Fictional Lane', ward: 'Demo Ward A', report }, day);
  expect(projectState(history, day)).toMatchObject({ problemType: problem_type, jobs: [] });
});

it('keeps old-version routing after replay', () => {
  expect(findAgency({ rulesVersion: 2, legacyOwnership: true, problem_type: 'waterlogging', follow_up: {} }))
    .toMatchObject({ disposition: 'site_check', agencies: [{ agency: 'MCD' }, { agency: 'PWD' }] });
});

const practiceRoads = ['pwd', 'colony', 'main_road', 'inner_road', undefined];
const practiceAssetFacts = [
  { type: 'cover', owner: 'DJB', facts: { water_source: 'sewage' }, site: { waterSource: 'sewage' } },
  ...(['DJB', 'MCD', 'PWD'] as const).map(owner => ({
    type: 'silt', owner, facts: { cleaned_by: owner }, site: { cleanedBy: owner },
  })),
] as const;

it.each(practiceAssetFacts.flatMap(asset => practiceRoads.map(road => ({ ...asset, road }))))(
  'practice $type on $road uses asset facts for $owner', ({ type, owner, facts, road, site }) => {
    const report = { problem_type: type, road_type: road, coverage: 'inside', follow_up: {} };
    expect(findAgency({ ...report, ...facts, rulesVersion: 2 }).agencies.map(item => item.agency)).toEqual([owner]);
    const history = createProject({ id: 'practice', road: 'Fictional Lane', ward: 'Demo Ward A', report }, day);
    const result = applyAction(history, {
      type: 'record_site', actor: 'Inspector', id: 'practice-finding', jobId: 'practice-J1',
      correctedType: type, roadType: road === 'pwd' || road === 'colony' ? road : undefined, ...site,
      proof: { note: 'Fictional site findings', photo: 'sample-placeholder', checklist: ['Observed'] },
    }, day);
    expect(result.ok).toBe(true);
    if (result.ok) expect(projectState(result.history, day).jobs).toMatchObject([{ agency: owner, status: 'offered' }]);
  },
);


it('practice compatible ownership rules always select the most exact condition', () => {
  for (const rule of knowledge.ownershipRules) {
    for (const other of knowledge.ownershipRules.filter(candidate => candidate.type === rule.type)) {
      const keys = Object.keys(rule.when);
      const otherFacts: Record<string, unknown> = other.when;
      if (Object.entries(rule.when).some(([key, value]) => key in otherFacts && otherFacts[key] !== value)) continue;
      const facts = { ...rule.when, ...other.when };
      const matches = knowledge.ownershipRules.filter(candidate => candidate.type === rule.type
        && Object.entries(candidate.when).every(([key, value]) => facts[key as keyof typeof facts] === value));
      const mostConditions = Math.max(keys.length, ...matches.map(candidate => Object.keys(candidate.when).length));
      const finalists = matches.filter(candidate => Object.keys(candidate.when).length === mostConditions);
      const expected = finalists.find(candidate => !candidate.when.road_type) ?? finalists[0];
      const result = findAgency({ problem_type: rule.type, rulesVersion: 2, follow_up: {}, ...facts });
      expect(result.rules[0].reason).toBe(expected.reason);
      expect(result.agencies.map(item => item.agency)).toEqual(expected.agencies);
    }
  }
});
