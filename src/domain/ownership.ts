import knowledge from '../../data/sorting-knowledge.json' with { type: 'json' };
import roster from '../../data/demo-staff.json' with { type: 'json' };
import seeds from '../../data/seed-projects.json' with { type: 'json' };

export type Agency = 'MCD' | 'DJB' | 'PWD';
export type Ward = 'Demo Ward A' | 'Demo Ward B';
export type Confidence = 'Confident' | 'Likely' | 'Unsure';
export type Disposition = 'outside_coverage' | 'offer' | 'offer_unconfirmed' | 'ask' | 'site_check' | 'unresolved' | 'not_handled';
type Strength = 'strong' | 'medium' | 'weak' | 'unverified';

export interface ReportClues {
  rulesVersion?: 2;
  legacyOwnership?: boolean;
  under_cover?: unknown;
  water_place?: unknown;
  outlet?: unknown;
  connected_parts?: unknown;
  road_opened?: unknown;
  waste_kind?: unknown;
  rain?: unknown;
  still_there?: unknown;
  low_pressure?: unknown;
  problem_type?: unknown;
  area?: unknown;
  coverage?: unknown;
  asset_id?: unknown;
  asset_owner?: unknown;
  conflicting_owner?: unknown;
  road_type?: unknown;
  road_width_ft?: unknown;
  cover_shape?: unknown;
  cleaned_by?: unknown;
  water_source?: unknown;
  sign_agency?: unknown;
  road_owner?: unknown;
  digging_agency?: unknown;
  restoration?: unknown;
  follow_up?: Readonly<{ coverage?: unknown; agency?: unknown; water_source?: unknown; road_type?: unknown; cleaned_by?: unknown; conflicting_owner?: unknown }>;
}

interface RuleEvidence {
  id: string;
  strength: Strength;
  sources: readonly string[];
  reason: string;
  sourceDetails?: readonly { title: string; url: string; date: string | null }[];
}

export interface OwnershipResult {
  problemType?: string;
  agencies: readonly { agency: Agency; subDepartment: string }[];
  confidence: Confidence | null;
  rules: readonly RuleEvidence[];
  reason: string;
  nextQuestion: string | null;
  missingFact?: string;
  disposition: Disposition;
}

interface Match {
  evidence: RuleEvidence;
  agencies: Agency[];
  confidence: Confidence | null;
  question?: string;
}

const supported = ['MCD', 'DJB', 'PWD'] as const;
const extraExcluded = new Set(['nhai', 'dsiidc', 'dusib', 'i&fc (large open drains)']);
const excluded = new Set(['ndmc', 'dda', 'delhi cantonment', 'delhi cantonment board', 'i&fc', 'outside delhi']);

function label(input: unknown): string {
  return typeof input === 'string' ? input.trim().toLowerCase() : '';
}

export function toAgency(input: unknown): Agency | undefined {
  return supported.find(agency => agency.toLowerCase() === label(input));
}

export type RoadType = 'colony' | 'pwd';
export function toRoadType(input: unknown): RoadType | undefined {
  const value = label(input);
  if (value === 'colony' || value === 'colony road') return 'colony';
  if (value === 'pwd' || value === 'pwd road') return 'pwd';
}

export function roadOwnerFromType(input: unknown): Agency | undefined {
  const kind = toRoadType(input);
  if (kind === 'colony') return 'MCD';
  if (kind === 'pwd') return 'PWD';
}

export function subDepartment(agency: Agency, type: unknown): string {
  return agency === 'MCD' ? knowledge.types.find(problem => problem.id === type)?.desk ?? 'engineering' : 'engineering';
}

const outsideEvidence: RuleEvidence = {
  id: 'R00', strength: 'strong',
  sources: ['https://delhiplanning.delhi.gov.in/sites/default/files/2026-03/economic_survey_english_0.pdf#page=242'],
  reason: 'This area or asset is outside the demo coverage.',
};

function outsideCoverage(input: ReportClues): Match | undefined {
  if (input.coverage === 'outside' || [input.area, input.asset_owner].some(value => excluded.has(label(value)) || (input.rulesVersion === 2 && extraExcluded.has(label(value))))) {
    return { evidence: outsideEvidence, agencies: [], confidence: null };
  }
}

export interface DemoAssetRecord {
  id: string;
  problemType: string;
  owner: Agency;
  source: string;
}

const demoAssets: readonly DemoAssetRecord[] = seeds.flatMap(seed => {
  const owner = toAgency(seed.asset_owner);
  return owner ? [{ id: seed.id, problemType: seed.problem_type, owner, source: 'data/seed-projects.json' }] : [];
});

const exactAssetEvidence: RuleEvidence = {
  id: 'R01', strength: 'strong', sources: ['data/seed-projects.json'],
  reason: 'The fictional asset record identifies this agency.',
};

function exactAsset(input: ReportClues, record: DemoAssetRecord | undefined): Match | undefined {
  const owner = record?.owner;
  const competing = toAgency(input.conflicting_owner);
  if (record && owner && (!competing || competing === owner)) {
    return { evidence: { ...exactAssetEvidence, sources: [record.source] }, agencies: [owner], confidence: 'Confident' };
  }
}

const djbGrievances = knowledge.sources.djb.url;
const localCourtOrder = knowledge.sources.court.url;
const pwdDrainReport = knowledge.sources.pwdDrains.url;
const roadRestoration = knowledge.sources.roadRestoration.url;
const coverQuestion = 'Is there sewage or rainwater under it?';
const assetQuestion = 'Is there a sign or asset record showing who looks after it?';

function match(
  id: string, strength: Strength, sources: string[], reason: string, agencies: Agency[],
  confidence: Confidence = 'Unsure', question = assetQuestion,
): Match {
  return { evidence: { id, strength, sources, reason }, agencies, confidence, question };
}

function districtOrConflict(input: ReportClues): Match | undefined {
  const asset = toAgency(input.asset_owner);
  const competing = toAgency(input.conflicting_owner);
  if (asset && competing && asset !== competing) {
    return match('R09', 'unverified', [], 'Two ownership clues disagree.', [asset, competing]);
  }
  if (input.problem_type === 'waterlogging') {
    return match('R09', 'medium',
      [knowledge.sources.waterlogging.url],
      'Water may be coming from a drain, sewer or pipe.', ['MCD', 'PWD'], 'Unsure',
      'Is it rainwater, sewage, or water from a pipe?');
  }
}

function typeMatch(input: ReportClues): Match {
  const roadType = label(input.road_type);
  const v2 = input.rulesVersion === 2;
  const roadAgency = roadOwnerFromType(roadType);
  switch (input.problem_type) {
    case 'sewer':
      if (v2) return match('R02', 'medium', [localCourtOrder],
        'Paragraph 8 of the 28 July 2025 Delhi High Court order identifies DJB as the sewer agency for the site in that case.', ['DJB'], 'Likely');
      return match('R02', 'medium', [djbGrievances],
        'DJB accepts sewer complaints. The exact line owner still needs confirmation.', ['DJB'], 'Likely');
    case 'storm_drain':
      if (roadType === 'pwd' || roadType === 'pwd road') {
        if (v2) return match('R03', 'medium', [pwdDrainReport, knowledge.sources.monsoon.url],
          'PWD historically cleaned drains along its roads. The 16 July 2025 minutes in DJB’s status report to the NGT describe a roadside storm drain under PWD.', ['PWD'], 'Likely');
        return match('R03', 'medium', [knowledge.sources.monsoon.url],
          'PWD historically cleaned drains along its roads.', ['PWD'], 'Likely');
      }
      if (roadType === 'colony road' || roadType === 'colony') {
        return match('R10', 'medium', [localCourtOrder],
          v2 ? 'Paragraph 8 of the 28 July 2025 Delhi High Court order identifies MCD storm drains on the colony road in that case.'
            : 'A local court case identified MCD storm drains on a colony road.', ['MCD'], 'Likely');
      }
      return match('R12', 'unverified', [], 'The road and drain owner are unknown.', ['MCD', 'PWD'],
        'Unsure', 'Is the drain on a colony road or a PWD road?');
    case 'water_leak':
      return match('R04', 'medium', [djbGrievances],
        'DJB accepts water leakage complaints. The exact pipe owner still needs confirmation.', ['DJB'], 'Likely');
    case 'cover':
      if (v2) {
        const source = label(input.follow_up?.water_source ?? input.water_source);
        if (source === 'sewage') return match('R16', 'medium', [djbGrievances],
          'DJB accepts missing manhole cover reports. Sewage points to its sewer system.', ['DJB'], 'Likely');
        if (source === 'rainwater') return typeMatch({ ...input, problem_type: 'storm_drain' });
        return match('R05', 'unverified', [], 'The cover shape does not identify the asset beneath it.',
          ['DJB', roadAgency ?? 'MCD'], 'Unsure', coverQuestion);
      }
      return match('R05', 'unverified', [djbGrievances],
        'The cover shape does not identify the asset beneath it.', ['MCD', 'DJB']);
    case 'silt': {
      const cleaner = toAgency(input.cleaned_by);
      return match('R06', 'unverified', [],
        'The agency that cleaned the drain is a lead, but who removes the silt is unconfirmed.',
        cleaner ? [cleaner] : v2 ? ['DJB', roadAgency ?? 'MCD'] : ['MCD', 'DJB'], 'Unsure', 'Who cleaned the sewer or drain?');
    }
    case 'road_damage':
    case 'road_dug': {
      if (v2 && input.problem_type === 'road_dug') {
        const owner = roadAgency ?? toAgency(input.road_owner);
        if (owner && owner !== 'DJB') return match('R07', 'medium', [roadRestoration],
          'Under dig and deposit, the road owner repairs the road after the digging agency deposits restoration charges.', [owner], 'Likely');
        return match('R07', 'unverified', [], 'The road owner is unknown.', ['MCD', 'PWD'],
          'Unsure', 'Is this a PWD road or a colony road?');
      }
      const namedOwner = toAgency(input.restoration === 'digging_agency' && !v2 ? input.digging_agency : input.road_owner);
      const owner = v2 && namedOwner === 'DJB' ? undefined : namedOwner;
      const clue = roadOwnerFromType(roadType);
      if (!owner && clue) return match('R07', 'unverified', [], 'The road type is a clue to who maintains it.', [clue]);
      if (v2 && !owner) return match('R07', 'unverified', [], 'The road owner is unknown.', ['MCD', 'PWD'],
        'Unsure', 'Is this a PWD road or a colony road?');
      return match('R07', 'medium', ['docs/ownership-research.md'],
        owner ? 'The fictional restoration setting identifies who rebuilds the road.' : 'Road width alone cannot identify who should rebuild it.',
        owner ? [owner] : ['MCD', 'PWD'], owner ? 'Likely' : 'Unsure', 'Is this a PWD road or a colony road?');
    }
    case 'garbage':
    case 'debris':
      return match('R08', 'weak', [knowledge.sources.mcdFeedback.url],
        v2 ? 'Report waste to MCD. Cleanup duty at this site is unconfirmed, including on PWD roads.'
          : 'MCD accepts sanitation reports. That does not confirm duty at this site.', ['MCD']);
    default:
      return match('R11', 'unverified', [], 'The report has no matching supported problem type.', [],
        'Unsure', 'Which supported problem type best describes the issue?');
  }
}

type KnowledgeSource = keyof typeof knowledge.sources;
type KnowledgeRule = (typeof knowledge.ownershipRules)[number];

function sortingMatch(rule: KnowledgeRule): Match {
  const sourceDetails = rule.sources.map(source => knowledge.sources[source as KnowledgeSource]);
  const agencies = rule.agencies.flatMap(value => toAgency(value) ?? []);
  return {
    evidence: { id: rule.id, strength: rule.strength as Strength, sources: sourceDetails.map(source => source.url),
      sourceDetails, reason: rule.reason },
    agencies,
    confidence: rule.strength === 'medium' && agencies.length === 1 ? 'Likely' : 'Unsure',
    question: knowledge.questions.find(question => question.id === rule.question)?.prompt,
  };
}

function ruleSpecificity(rule: KnowledgeRule) {
  const conditions = Object.keys(rule.when);
  return conditions.length * 2 - Number(conditions.includes('road_type'));
}

function sortingRule(input: ReportClues): Match {
  const kind = label(input.road_type);
  const inferredRoad = kind === 'main_road' ? 'pwd' : kind === 'inner_road' ? 'colony' : undefined;
  const explicitRoad = toRoadType(kind);
  const roadRecord = input.problem_type === 'road_dug' ? toAgency(input.road_owner) : undefined;
  const road_type = explicitRoad ?? inferredRoad ?? (roadRecord === 'PWD' ? 'pwd' : roadRecord === 'MCD' ? 'colony' : undefined);
  const facts = { road_type, water_source: label(input.water_source), cleaned_by: toAgency(input.cleaned_by), low_pressure: input.low_pressure === true };
  // An observed asset fact is more specific than a clue about the road around it.
  const rule = knowledge.ownershipRules.filter(candidate => candidate.type === input.problem_type
    && Object.entries(candidate.when).every(([key, value]) => facts[key as keyof typeof facts] === value))
    .sort((left, right) => ruleSpecificity(right) - ruleSpecificity(left))[0];
  if (!rule) return typeMatch(input);
  const result = sortingMatch(rule);
  if (rule.when.road_type && inferredRoad) return { ...result, confidence: 'Unsure',
    evidence: { ...result.evidence, strength: 'unverified', reason: 'The road description is a lead. Road ownership is unconfirmed.' } };
  return result;
}

const sourceTypes = new Map([['sewage', 'sewer'], ['pipe water', 'water_leak'],
  ['pipe', 'water_leak'], ['water from a pipe', 'water_leak'], ['rainwater', 'storm_drain']]);

function sortingAgency(input: ReportClues, record: DemoAssetRecord | undefined): OwnershipResult {
  const outside = outsideCoverage(input);
  if (outside) return { agencies: [], confidence: null, rules: [outside.evidence],
    reason: outside.evidence.reason, nextQuestion: null, disposition: 'outside_coverage' };
  if (input.coverage === 'unknown') return { agencies: [], confidence: 'Unsure', rules: [],
    reason: 'This pin has not been confirmed inside Delhi.', nextQuestion: input.follow_up ? null : 'Is the pin inside Delhi?',
    disposition: input.follow_up ? 'unresolved' : 'ask' };
  if (typeof input.problem_type === 'string' && Object.hasOwn(knowledge.notHandled, input.problem_type)) return {
    agencies: [], confidence: null, rules: [], reason: knowledge.notHandledMessage,
    nextQuestion: null, disposition: 'not_handled',
  };

  const source = label(input.follow_up?.water_source ?? input.under_cover ?? input.water_source);
  const refinedType = input.problem_type === 'waterlogging' ? sourceTypes.get(source) : undefined;
  const matchType = input.problem_type === 'cover' && source === 'rainwater' ? 'storm_drain' : refinedType ?? input.problem_type;
  const baseline = sortingRule({ ...input, problem_type: matchType, water_source: source });
  const allowed = baseline.agencies;
  const sign = toAgency(input.sign_agency);
  const followUpSign = toAgency(input.follow_up?.agency);
  const signConflict = !!(sign && followUpSign && sign !== followUpSign);
  const named = followUpSign ?? sign;
  const sanitation = input.problem_type === 'garbage' || input.problem_type === 'debris';
  const exact = allowed.length > 0 && record && allowed.includes(record.owner) ? exactAsset(input, record) : undefined;
  const signDisagrees = signConflict || (named !== undefined
    && (!allowed.includes(named) || (exact && named !== exact.agencies[0])));
  let selected = exact ?? baseline;
  if (named && !signDisagrees && !exact && allowed.length > 1) {
    selected = match('R14', 'unverified', [], 'A sign points to one of the possible agencies. Ownership is unconfirmed.', [named]);
  } else if (signDisagrees && allowed.length > 0) {
    selected = { ...selected, confidence: 'Unsure', evidence: {
      ...selected.evidence, reason: selected.evidence.reason + ' The sign disagrees with the routing facts.',
    } };
  }

  const { agencies, evidence, confidence, question } = selected;
  const disposition: Disposition = agencies.length === 1
    ? (confidence === 'Unsure' || sanitation ? 'offer_unconfirmed' : 'offer')
    : !input.follow_up ? 'ask' : agencies.length > 1 ? 'site_check' : 'unresolved';
  return { problemType: refinedType, agencies: agencies.map(agency => ({
    agency, subDepartment: subDepartment(agency, refinedType ?? input.problem_type),
  })), confidence, rules: [evidence], reason: evidence.reason, disposition,
  nextQuestion: disposition === 'ask' ? question ?? assetQuestion : null,
  missingFact: disposition === 'site_check' ? question ?? assetQuestion : undefined };
}

export function findAgency(input: ReportClues, assets: readonly DemoAssetRecord[] = demoAssets): OwnershipResult {
  const record = assets.find(asset => asset.id === input.asset_id && asset.problemType === input.problem_type);
  const claimedOwner = toAgency(input.asset_owner);
  const competingOwner = record && claimedOwner !== record.owner ? claimedOwner : undefined;
  const answeredRoadType = label(input.follow_up?.road_type);
  const clues = {
    ...input,
    coverage: input.coverage === 'unknown' && ['inside', 'outside'].includes(label(input.follow_up?.coverage))
      ? label(input.follow_up?.coverage) : input.coverage,
    road_type: (toRoadType(answeredRoadType) || (input.rulesVersion === 2 && !input.legacyOwnership
      && ['main_road', 'inner_road'].includes(answeredRoadType))) ? answeredRoadType : input.road_type,
    cleaned_by: toAgency(input.follow_up?.cleaned_by) ?? input.cleaned_by,
    asset_owner: record?.owner ?? input.asset_owner,
    conflicting_owner: competingOwner ?? toAgency(input.conflicting_owner) ?? input.follow_up?.conflicting_owner,
  };
  if (input.rulesVersion === 2 && !input.legacyOwnership) return sortingAgency(clues, record);
  const knownType = knowledge.types.some(problem => problem.id === clues.problem_type);
  const unknownCoverage = clues.coverage === 'unknown'
    ? match('R13', 'unverified', [], 'This pin has not been confirmed inside Delhi.', [], 'Unsure',
      'Is the pin inside Delhi?')
    : undefined;
  const unverifiedOwner = !record && claimedOwner && knownType
    ? match('R14', 'unverified', [], 'The reported agency has no matching fictional asset record.', [claimedOwner])
    : undefined;
  const v2Road = input.rulesVersion === 2 && (clues.problem_type === 'road_damage' || clues.problem_type === 'road_dug');
  const eligibleAgency = (agency: Agency | undefined) => v2Road && agency === 'DJB' ? undefined : agency;
  const statedSign = eligibleAgency(toAgency(input.sign_agency));
  const baseline = typeMatch(clues);
  const namedAgency = eligibleAgency(toAgency(input.follow_up?.agency)) ?? (baseline.confidence === 'Unsure' ? statedSign : undefined);
  const reportedAgency = namedAgency && knownType
    ? match('R14', 'unverified', [], 'The follow-up named an agency whose responsibility remains unconfirmed.', [namedAgency])
    : undefined;
  const waterSource = label(input.follow_up?.water_source ?? input.water_source);
  const refinedType = sourceTypes.get(waterSource);
  const waterRoute = clues.problem_type === 'waterlogging' && refinedType
    ? typeMatch({ ...clues, problem_type: refinedType }) : undefined;
  const sanitation = clues.problem_type === 'garbage' || clues.problem_type === 'debris';
  const exact = knownType && eligibleAgency(record?.owner) ? exactAsset(clues, record) : undefined;
  // A fictional MCD record can support the desk choice without confirming sanitation duty.
  const wasteRoute = exact?.agencies[0] === 'MCD'
    ? { ...exact, evidence: { ...exact.evidence, reason: 'The fictional record points to MCD. Sanitation duty at this site is unconfirmed.' } }
    : baseline;
  const fixedRoad = input.rulesVersion === 2 && clues.problem_type === 'road_dug';
  const conflict = districtOrConflict(clues);
  const applicableConflict = v2Road && conflict?.agencies.includes('DJB') ? undefined : conflict;
  const selected = outsideCoverage(input) ?? outsideCoverage(clues)
    ?? unknownCoverage
    ?? (sanitation ? wasteRoute : undefined)
    ?? (fixedRoad ? (baseline.agencies.length > 1 && exact?.agencies[0] !== 'DJB' ? exact ?? baseline : baseline) : undefined)
    ?? (knownType ? exact ?? waterRoute ?? reportedAgency ?? applicableConflict : undefined)
    ?? (eligibleAgency(claimedOwner) ? unverifiedOwner : undefined)
    ?? baseline;
  const { agencies, evidence, confidence, question } = selected;
  let disposition: Disposition = 'offer';
  if (confidence === null) disposition = 'outside_coverage';
  else if (sanitation && selected === wasteRoute) disposition = 'offer_unconfirmed';
  else if (confidence === 'Unsure') {
    if (agencies.length === 1) disposition = 'offer_unconfirmed';
    else if (!input.follow_up && !(statedSign && selected === reportedAgency)) disposition = 'ask';
    else if (agencies.length === 2) disposition = 'site_check';
    else disposition = agencies.length === 1 ? 'offer_unconfirmed' : 'unresolved';
  }
  return {
    problemType: selected === waterRoute ? refinedType : undefined,
    agencies: agencies.map(agency => ({ agency, subDepartment: subDepartment(agency, clues.problem_type) })),
    confidence, rules: [evidence], reason: evidence.reason,
    nextQuestion: disposition === 'ask' ? question ?? assetQuestion : null,
    missingFact: disposition === 'site_check' ? question ?? assetQuestion : undefined, disposition,
  };
}

export type Staff = (typeof roster)[number];

export function staffById(id: string | null): Staff | null {
  return roster.find(member => member.id === id) ?? null;
}

function chainDepth(member: Staff): number {
  const seen = new Set([member.id]);
  let boss = staffById(member.reports_to);
  while (boss && !seen.has(boss.id)) {
    seen.add(boss.id);
    boss = staffById(boss.reports_to);
  }
  return seen.size - 1;
}

export function pickStaff(agency: string, department: string, type: string, ward: Ward): Staff | null {
  const eligible = roster.filter(member =>
    member.job_eligible && member.agency === agency && member.sub_department === department
    && member.problem_types.includes(type) && (member.ward === ward || member.ward === 'Demo Ward A and B'),
  );
  return eligible.sort((left, right) => chainDepth(right) - chainDepth(left) || left.id.localeCompare(right.id, 'en'))[0] ?? null;
}

export function wardForPin(longitude: number, coverage: 'inside' | 'outside' | 'unknown'): Ward | null {
  if (coverage !== 'inside' || !Number.isFinite(longitude) || Math.abs(longitude) > 180) return null;
  return longitude < 77.23 ? 'Demo Ward A' : 'Demo Ward B';
}
