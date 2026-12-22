import catalog from '../../data/problem-types.json';
import roster from '../../data/demo-staff.json';

export type Agency = 'MCD' | 'DJB' | 'PWD';
export type Ward = 'Demo Ward A' | 'Demo Ward B';
export type Confidence = 'Confident' | 'Likely' | 'Unsure';
export type Disposition = 'outside_coverage' | 'offer' | 'offer_unconfirmed' | 'ask' | 'joint_inspection' | 'unresolved';
type Strength = 'strong' | 'medium' | 'weak' | 'unverified';

export interface ReportClues {
  problem_type?: unknown;
  area?: unknown;
  coverage?: unknown;
  asset_owner?: unknown;
  conflicting_owner?: unknown;
  road_type?: unknown;
  road_width_ft?: unknown;
  cover_shape?: unknown;
  cleaned_by?: unknown;
  road_owner?: unknown;
  digging_agency?: unknown;
  restoration?: unknown;
  follow_up?: Readonly<{ road_type?: unknown; cleaned_by?: unknown; conflicting_owner?: unknown }>;
}

interface RuleEvidence {
  id: string;
  strength: Strength;
  sources: readonly string[];
  reason: string;
}

export interface OwnershipResult {
  agencies: readonly { agency: Agency; subDepartment: string }[];
  confidence: Confidence | null;
  rules: readonly RuleEvidence[];
  reason: string;
  nextQuestion: string | null;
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

const exactAssetEvidence: RuleEvidence = {
  id: 'R01', strength: 'strong', sources: ['data/seed-projects.json'],
  reason: 'The fictional asset record identifies this agency.',
};

function exactAsset(input: ReportClues): Match | undefined {
  const owner = toAgency(input.asset_owner);
  const competing = toAgency(input.conflicting_owner);
  if (owner && (!competing || competing === owner)) {
    return { evidence: exactAssetEvidence, agencies: [owner], confidence: 'Confident' };
  }
}

export function findAgency(input: ReportClues): OwnershipResult {
  const match = outsideCoverage(input) ?? exactAsset(input);
  if (!match) throw new Error('No ownership rule yet');
  return {
    agencies: match.agencies.map(agency => ({ agency, subDepartment: subDepartment(agency, input.problem_type) })),
    confidence: match.confidence, rules: [match.evidence], reason: match.evidence.reason,
    nextQuestion: null, disposition: match.confidence ? 'offer' : 'outside_coverage',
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
  return eligible.toSorted((left, right) => chainDepth(right) - chainDepth(left) || left.id.localeCompare(right.id, 'en'))[0] ?? null;
}

export function wardForPin(longitude: number, coverage: 'inside' | 'outside' | 'unknown'): Ward | null {
  if (coverage !== 'inside' || !Number.isFinite(longitude) || Math.abs(longitude) > 180) return null;
  return longitude < 77.23 ? 'Demo Ward A' : 'Demo Ward B';
}
