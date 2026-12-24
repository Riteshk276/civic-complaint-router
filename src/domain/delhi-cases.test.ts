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
  ['waterlogging', {}, 'site_check', ['MCD', 'PWD']],
  ['cover', { cover_shape: 'square', water_source: 'sewage' }, 'offer', ['DJB']],
  ['cover', { ...colony, water_source: 'rainwater' }, 'offer', ['MCD']],
  ['cover', { ...pwd, water_source: 'rainwater' }, 'offer', ['PWD']],
  ['cover', pwd, 'site_check', ['DJB', 'PWD']],
  ['water_leak', {}, 'offer', ['DJB']],
  ['road_damage', colony, 'offer_unconfirmed', ['MCD']],
  ['road_damage', pwd, 'offer_unconfirmed', ['PWD']],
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
  send('pass', 'Inspector');
  const state = projectState(history, day);
  expect(state.jobs[1]?.agency).toBe(owner);
  expect(state.status).toBe(owner ? 'open' : 'awaiting_citizen');
});
