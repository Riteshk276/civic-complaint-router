import catalog from '../../data/problem-types.json' with { type: 'json' };
import roster from '../../data/demo-staff.json' with { type: 'json' };
import seeds from '../../data/seed-projects.json' with { type: 'json' };

export type Agency = 'MCD' | 'DJB' | 'PWD';
export type Ward = 'Demo Ward A' | 'Demo Ward B';
export type Confidence = 'Confident' | 'Likely' | 'Unsure';
export type Disposition = 'outside_coverage' | 'offer' | 'offer_unconfirmed' | 'ask' | 'site_check' | 'unresolved';
type Strength = 'strong' | 'medium' | 'weak' | 'unverified';

export interface ReportClues {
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
  return agency === 'MCD' && (type === 'garbage' || type === 'debris') ? 'sanitation' : 'engineering';
}

const outsideEvidence: RuleEvidence = {
  id: 'R00', strength: 'strong',
  sources: ['https://delhiplanning.delhi.gov.in/sites/default/files/2026-03/economic_survey_english_0.pdf#page=242'],
  reason: 'This area or asset is outside the demo coverage.',
};

function outsideCoverage(input: ReportClues): Match | undefined {
  if (input.coverage === 'outside' || [input.area, input.asset_owner].some(value => excluded.has(label(value)))) {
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

const djbGrievances = 'https://delhijalboard.delhi.gov.in/jalboard/grievance-redressal-mechanism';
const localCourtOrder = 'https://delhihighcourt.nic.in/app/showFileJudgment/PMS28072025CW131902024_201344.pdf';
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
      ['https://delhihighcourt.nic.in/app/showFileJudgment/PMS05112026CW131902024_180928.pdf'],
      'Water may be coming from a drain, sewer or pipe.', ['MCD', 'PWD'], 'Unsure',
      'Is it rainwater, sewage, or water from a pipe?');
  }
}

function typeMatch(input: ReportClues): Match {
  const roadType = label(input.road_type);
  switch (input.problem_type) {
    case 'sewer':
      return match('R02', 'medium', [djbGrievances],
        'DJB accepts sewer complaints. The exact line owner still needs confirmation.', ['DJB'], 'Likely');
    case 'storm_drain':
      if (roadType === 'pwd' || roadType === 'pwd road') {
        return match('R03', 'medium', ['https://pwddelhi.gov.in/writeread/Road/MonsoonBook2017.pdf#page=6'],
          'PWD historically cleaned drains along its roads.', ['PWD'], 'Likely');
      }
      if (roadType === 'colony road' || roadType === 'colony') {
        return match('R10', 'medium', [localCourtOrder],
          'A local court case identified MCD storm drains on a colony road.', ['MCD'], 'Likely');
      }
      return match('R12', 'unverified', [], 'The road and drain owner are unknown.', ['MCD', 'PWD'],
        'Unsure', 'Is the drain on a colony road or a PWD road?');
    case 'water_leak':
      return match('R04', 'medium', [djbGrievances],
        'DJB accepts water leakage complaints. The exact pipe owner still needs confirmation.', ['DJB'], 'Likely');
    case 'cover':
      return match('R05', 'unverified', [djbGrievances],
        'The cover shape does not identify the asset beneath it.', ['MCD', 'DJB']);
    case 'silt': {
      const cleaner = toAgency(input.cleaned_by);
      return match('R06', 'unverified', [],
        'The agency that cleaned the drain is a lead, but who removes the silt is unconfirmed.',
        cleaner ? [cleaner] : ['MCD', 'DJB'], 'Unsure', 'Who cleaned the sewer or drain?');
    }
    case 'road_damage':
    case 'road_dug': {
      const owner = toAgency(input.restoration === 'digging_agency' ? input.digging_agency : input.road_owner);
      const clue = roadOwnerFromType(roadType);
      if (!owner && clue) return match('R07', 'unverified', [], 'The road type is a clue to who maintains it.', [clue]);
      return match('R07', 'medium', ['docs/ownership-research.md'],
        owner ? 'The fictional restoration setting identifies who rebuilds the road.' : 'Road width alone cannot identify who should rebuild it.',
        owner ? [owner] : ['MCD', 'PWD'], owner ? 'Likely' : 'Unsure', 'Is this a PWD road or a colony road?');
    }
    case 'garbage':
    case 'debris':
      return match('R08', 'weak', ['https://mcdonline.nic.in/portal/feedback'],
        'MCD accepts sanitation reports. That does not confirm duty at this site.', ['MCD']);
    default:
      return match('R11', 'unverified', [], 'The report has no matching supported problem type.', [],
        'Unsure', 'Which supported problem type best describes the issue?');
  }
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
    road_type: ['pwd', 'pwd road', 'colony', 'colony road'].includes(answeredRoadType) ? answeredRoadType : input.road_type,
    cleaned_by: toAgency(input.follow_up?.cleaned_by) ?? input.cleaned_by,
    asset_owner: record?.owner ?? input.asset_owner,
    conflicting_owner: competingOwner ?? toAgency(input.conflicting_owner) ?? input.follow_up?.conflicting_owner,
  };
  const knownType = catalog.some(problem => problem.id === clues.problem_type);
  const unknownCoverage = clues.coverage === 'unknown'
    ? match('R13', 'unverified', [], 'This pin has not been confirmed inside Delhi.', [], 'Unsure',
      'Is the pin inside Delhi?')
    : undefined;
  const unverifiedOwner = !record && claimedOwner && knownType
    ? match('R14', 'unverified', [], 'The reported agency has no matching fictional asset record.', [claimedOwner])
    : undefined;
  const statedSign = toAgency(input.sign_agency);
  const baseline = typeMatch(clues);
  const namedAgency = toAgency(input.follow_up?.agency) ?? (baseline.confidence === 'Unsure' ? statedSign : undefined);
  const reportedAgency = namedAgency && knownType
    ? match('R14', 'unverified', [], 'The follow-up named an agency whose responsibility remains unconfirmed.', [namedAgency])
    : undefined;
  const waterSource = label(input.follow_up?.water_source ?? input.water_source);
  const sourceTypes = new Map([['sewage', 'sewer'], ['pipe water', 'water_leak'],
    ['pipe', 'water_leak'], ['water from a pipe', 'water_leak'], ['rainwater', 'storm_drain']]);
  const refinedType = sourceTypes.get(waterSource);
  const waterRoute = clues.problem_type === 'waterlogging' && refinedType
    ? typeMatch({ ...clues, problem_type: refinedType }) : undefined;
  const sanitation = clues.problem_type === 'garbage' || clues.problem_type === 'debris';
  const exact = knownType ? exactAsset(clues, record) : undefined;
  // A fictional MCD record can support the desk choice without confirming sanitation duty.
  const wasteRoute = exact?.agencies[0] === 'MCD'
    ? { ...exact, evidence: { ...exact.evidence, reason: 'The fictional record points to MCD. Sanitation duty at this site is unconfirmed.' } }
    : baseline;
  const selected = outsideCoverage(input) ?? outsideCoverage(clues)
    ?? unknownCoverage
    ?? (sanitation ? wasteRoute : undefined)
    ?? (knownType ? exact ?? waterRoute ?? reportedAgency ?? districtOrConflict(clues) : undefined)
    ?? unverifiedOwner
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
