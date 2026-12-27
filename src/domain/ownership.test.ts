import { describe, expect, it } from 'vitest';
import cases from '../../evals/cases.json';
import knowledge from '../../data/sorting-knowledge.json';
import { findAgency, pickStaff, subDepartment, toAgency, wardForPin, type ReportClues } from './ownership';

const developmentCases = cases.filter(entry => !entry.holdout && entry.kind === 'ownership');
const wards = ['Demo Ward A', 'Demo Ward B'] as const;

// The development fixtures label asset_owner as the owner in their fictional inventory.
function findFromFixture(clues: ReportClues) {
  const owner = toAgency(clues.asset_owner);
  const type = clues.problem_type;
  if (!owner || typeof type !== 'string') return findAgency(clues);
  return findAgency({ ...clues, asset_id: 'fixture' }, [
    { id: 'fixture', problemType: type, owner, source: 'evals/cases.json' },
  ]);
}

describe('ownership development cases', () => {
  it.each(developmentCases)('$id $title', entry => {
    const expected = entry.expected as { agency: string | string[]; confidence: string | null };
    const result = findFromFixture(entry.input);
    expect(result.agencies.map(candidate => candidate.agency)).toEqual(
      expected.agency === 'outside coverage' ? [] : [expected.agency].flat(),
    );
    expect(result.confidence).toBe(expected.confidence);
    expect(result.disposition === 'outside_coverage').toBe(expected.agency === 'outside coverage');
    expect(result.reason).toBeTruthy();
    expect(result.rules.length).toBeGreaterThan(0);
    expect(result.rules.every(rule => rule.sources.length > 0 || rule.strength === 'unverified')).toBe(true);
  });
});

describe('ownership rule boundaries', () => {
  it.each([
    ['R00', { area: 'DDA', problem_type: 'cover', asset_owner: 'MCD' }, { problem_type: 'cover', asset_owner: 'MCD' }],
    ['R01', { asset_owner: 'DJB', problem_type: 'sewer' }, { problem_type: 'sewer' }],
    ['R02', { problem_type: 'sewer' }, { problem_type: 'storm_drain' }],
    ['R03', { problem_type: 'storm_drain', road_type: 'PWD' }, { problem_type: 'storm_drain', road_type: 'colony road' }],
    ['R04', { problem_type: 'water_leak' }, { problem_type: 'waterlogging' }],
    ['R05', { problem_type: 'cover', cover_shape: 'round' }, { problem_type: 'sewer', cover_shape: 'round' }],
    ['R06', { problem_type: 'silt', cleaned_by: 'MCD' }, { problem_type: 'storm_drain', cleaned_by: 'MCD' }],
    ['R07', { problem_type: 'road_dug', road_owner: 'PWD', digging_agency: 'DJB', restoration: 'road_owner' }, { problem_type: 'storm_drain', road_owner: 'PWD' }],
    ['R08', { problem_type: 'garbage' }, { problem_type: 'silt' }],
    ['R09', { problem_type: 'sewer', asset_owner: 'DJB', conflicting_owner: 'MCD' }, { problem_type: 'sewer', asset_owner: 'DJB' }],
    ['R10', { problem_type: 'storm_drain', road_type: 'colony road' }, { problem_type: 'storm_drain', road_type: 'PWD' }],
    ['R11', { problem_type: 'something_else' }, { problem_type: 'garbage' }],
    ['R12', { problem_type: 'storm_drain' }, { problem_type: 'storm_drain', road_type: 'colony road' }],
    ['R14', { problem_type: 'cover', asset_owner: 'DJB' }, { problem_type: 'cover', asset_owner: 'DJB' }],
    ['R13', { problem_type: 'sewer', asset_owner: 'DJB', coverage: 'unknown' }, { problem_type: 'sewer', coverage: 'inside' }],
  ] as const)('%s has a matching and a contradicting case', (id, match, contradict) => {
    expect((id === 'R14' ? findAgency(match) : findFromFixture(match)).rules.map(rule => rule.id)).toContain(id);
    expect(findFromFixture(contradict).rules.map(rule => rule.id)).not.toContain(id);
  });

  it('routes the colony example to MCD as Likely, with the July 2025 source', () => {
    const result = findAgency({ problem_type: 'storm_drain', road_type: 'colony road' });
    expect(result).toMatchObject({ confidence: 'Likely', agencies: [{ agency: 'MCD', subDepartment: 'engineering' }] });
    expect(result.rules[0].sources[0]).toContain('PMS28072025');
  });

  it('treats conflicting owners as Unsure and gives a joint inspection after one answer', () => {
    const input = { problem_type: 'sewer', asset_owner: 'DJB', conflicting_owner: 'MCD' };
    expect(findAgency(input)).toMatchObject({ confidence: 'Unsure', disposition: 'ask', nextQuestion: expect.any(String) });
    expect(findAgency({ ...input, follow_up: {} })).toMatchObject({ confidence: 'Unsure', disposition: 'site_check', nextQuestion: null });
  });

  it('offers a sole candidate as not confirmed after an unknown answer', () => {
    const input = { problem_type: 'silt', cleaned_by: 'MCD' };
    expect(findAgency(input).disposition).toBe('offer_unconfirmed');
    expect(findAgency({ ...input, follow_up: { cleaned_by: 'not sure' } })).toMatchObject({
      confidence: 'Unsure', disposition: 'offer_unconfirmed', nextQuestion: null,
    });
  });

  it('uses a supported answer without manufacturing confidence', () => {
    expect(findAgency({ problem_type: 'silt', follow_up: { cleaned_by: 'DJB' } })).toMatchObject({
      confidence: 'Unsure', disposition: 'offer_unconfirmed', agencies: [{ agency: 'DJB' }],
    });
  });

  it('handles unknown and malformed answers deterministically', () => {
    const input = { problem_type: 'unknown', area: {}, asset_owner: [], follow_up: { road_type: 42 } };
    expect(findAgency(input)).toEqual(findAgency(structuredClone(input)));
    expect(findAgency(input)).toMatchObject({ disposition: 'unresolved', agencies: [] });
  });

  it('never assigns a known unsupported asset even if the location looks covered', () => {
    expect(findAgency({ problem_type: 'cover', asset_owner: 'I&FC' })).toMatchObject({
      agencies: [], disposition: 'outside_coverage',
    });
  });

  it('treats an owner without a matching asset record as an unverified clue', () => {
    expect(findAgency({ problem_type: 'sewer', asset_owner: 'DJB' })).toMatchObject({
      confidence: 'Unsure', disposition: 'offer_unconfirmed',
    });
    expect(findAgency({ problem_type: 'cover', asset_id: 'DEMO02', asset_owner: 'DJB' }).confidence).toBe('Unsure');
    expect(findAgency({ problem_type: 'sewer', asset_id: 'DEMO02' }).confidence).toBe('Confident');
  });

  it('waits for coverage confirmation when the boundary is explicitly unknown', () => {
    const report = { problem_type: 'sewer', asset_owner: 'DJB', coverage: 'unknown' };
    expect(findAgency(report)).toMatchObject({ confidence: 'Unsure', disposition: 'ask', agencies: [] });
    expect(findAgency({ ...report, follow_up: {} })).toMatchObject({ disposition: 'unresolved', agencies: [] });
    expect(findAgency({ ...report, follow_up: { coverage: 'outside' } })).toMatchObject({ disposition: 'outside_coverage' });
  });

  it('derives only fictional wards for verified in-Delhi pins', () => {
    expect(wardForPin(77.229, 'inside')).toBe(wards[0]);
    expect(wardForPin(77.23, 'inside')).toBe(wards[1]);
    expect(wardForPin(77.23, 'outside')).toBeNull();
    expect(wardForPin(NaN, 'inside')).toBeNull();
  });
});

describe('staff coverage', () => {
  const supportedAssignments = new Map(knowledge.ownershipRules.flatMap(rule => rule.agencies.map(value => {
    const agency = toAgency(value)!;
    return [rule.type + ':' + agency, { type: rule.type, agency, desk: subDepartment(agency, rule.type) }] as const;
  })));
  it.each([...supportedAssignments.values()])('$agency can handle $type in both fictional wards', ({ type, agency, desk }) => {
    for (const ward of wards) expect(pickStaff(agency, desk, type, ward)?.id).toBeTruthy();
  });

  it('chooses the most junior eligible post in the right department and ward', () => {
    expect(pickStaff('PWD', 'engineering', 'road_damage', wards[0])?.id).toBe('PW01');
    expect(pickStaff('PWD', 'engineering', 'road_damage', wards[1])?.id).toBe('PW02');
    expect(pickStaff('DJB', 'engineering', 'sewer', wards[1])?.id).toBe('DJ01');
    expect(pickStaff('DJB', 'engineering', 'water_leak', wards[1])?.id).toBe('DJ02');
    expect(pickStaff('MCD', 'sanitation', 'garbage', wards[1])?.id).toBe('MS01');
    expect(pickStaff('Independent', 'inspection', 'cover', wards[1])?.id).toBe('IN01');
    expect(pickStaff('I&FC', 'flood control', 'cover', wards[0])).toBeNull();
  });

  it.each(['dirty_tap_water', 'no_water'])('assigns %s to the water engineer', type => {
    for (const ward of wards) {
      expect(pickStaff('DJB', 'engineering', type, ward)?.post).toBe('Junior Engineer for water');
    }
  });

  it.each(['sewer', 'silt', 'cover'])('keeps %s with the sewer engineer', type => {
    for (const ward of wards) {
      expect(pickStaff('DJB', 'engineering', type, ward)?.post).toBe('Junior Engineer for sewers');
    }
  });
});

it('uses useful follow-up answers and keeps the fallback when the answer is unknown', () => {
  for (const water_source of ['sewage', 'pipe water']) {
    expect(findAgency({ problem_type: 'waterlogging', follow_up: { water_source } })).toMatchObject({
      agencies: [{ agency: 'DJB' }],
    });
  }
  expect(findAgency({ problem_type: 'waterlogging', road_type: 'colony', follow_up: { water_source: 'rainwater' } })).toMatchObject({
    agencies: [{ agency: 'MCD' }], confidence: 'Likely',
  });
  expect(findAgency({ problem_type: 'cover', follow_up: { agency: 'PWD' } })).toMatchObject({
    agencies: [{ agency: 'PWD' }], disposition: 'offer_unconfirmed',
  });
  expect(findAgency({ problem_type: 'road_damage', follow_up: { road_type: 'PWD road' } })).toMatchObject({
    agencies: [{ agency: 'PWD' }],
  });
  expect(findAgency({ problem_type: 'waterlogging', follow_up: { water_source: "I'm not sure" } }).disposition).toBe('site_check');
  for (const problem_type of ['garbage', 'debris']) {
    expect(findAgency({ problem_type })).toMatchObject({ disposition: 'offer_unconfirmed', nextQuestion: null });
    expect(findAgency({ problem_type, follow_up: {} })).toMatchObject({ disposition: 'offer_unconfirmed', nextQuestion: null });
  }
});

it.each([
  { problem_type: 'garbage' }, { problem_type: 'debris' },
  { problem_type: 'road_damage', road_type: 'colony' }, { problem_type: 'road_dug', road_type: 'pwd' },
])('offers sole unconfirmed candidate immediately for $problem_type', report => {
  expect(findAgency(report)).toMatchObject({ disposition: 'offer_unconfirmed', nextQuestion: null });
});

it.each(['garbage', 'debris'])('offers %s to MCD even when another agency is named', problem_type => {
  expect(findAgency({ problem_type, coverage: 'inside', asset_id: 'fictional-bin' }, [
    { id: 'fictional-bin', problemType: problem_type, owner: 'MCD', source: 'Fictional asset fixture' },
  ])).toMatchObject({ agencies: [{ agency: 'MCD' }], confidence: 'Confident', disposition: 'offer_unconfirmed' });
  for (const clues of [{ sign_agency: 'DJB' }, { follow_up: { agency: 'PWD' } }]) {
    expect(findAgency({ problem_type, coverage: 'inside', ...clues })).toMatchObject({
      agencies: [{ agency: 'MCD', subDepartment: 'sanitation' }], confidence: 'Unsure', disposition: 'offer_unconfirmed',
    });
    expect(findAgency({ problem_type, coverage: 'outside', ...clues })).toMatchObject({
      agencies: [], disposition: 'outside_coverage',
    });
  }
});
