import { recordRoadStart, type RoadAnswer, type RoadClosure, type RoadWorkStart } from './road-status.ts';
import type { IntakeDecision } from '../report-intake.ts';
import knowledge from '../../data/sorting-knowledge.json' with { type: 'json' };
import {
  findAgency, pickStaff, staffById, subDepartment, toAgency, toRoadType, roadOwnerFromType,
  type Agency, type Confidence, type DemoAssetRecord, type ReportClues, type RoadType, type Ward,
} from './ownership.ts';

const workNames = Object.fromEntries(knowledge.types.map(type => [type.id, type.job]));
const handledTypes = new Set(knowledge.types.map(type => type.id));

export type ProblemType = string;
type Actor = Agency | 'Inspector' | 'Citizen';
type Restoration = 'road_owner' | 'digging_agency';
type JobStatus = 'waiting' | 'offered' | 'accepted' | 'in_progress' | 'submitted' | 'sent_back' | 'done' | 'joint_inspection' | 'site_check';

interface ProjectInput {
  id: string;
  road: string;
  ward: Ward | null;
  report: ReportClues;
  intake?: IntakeDecision;
  roadOwner?: Agency;
  diggingAgency?: Agency;
  restoration?: Restoration;
  includeSiltRemoval?: boolean;
}

interface ProjectDetails {
  rulesVersion?: 2;
  sortingKnowledge?: true;
  intakeMode?: IntakeDecision['kind'];
  reportedSign?: Agency;
  id: string;
  roadType?: RoadType;
  siteFindingRequired?: boolean;
  road: string;
  ward: Ward | null;
  roadOwner?: Agency;
  diggingAgency?: Agency;
  restoration?: Restoration;
  includeSiltRemoval?: boolean;
}

interface JobDefinition {
  id: string;
  kind: string;
  problemType: ProblemType;
  agency: Agency | null;
  dependsOn: readonly string[];
  roadOwnerClue?: boolean;
  unconfirmedRoute?: boolean;
}

interface Proof {
  readonly note: string;
  readonly photo: string;
  readonly checklist: readonly string[];
  readonly roadDug?: boolean;
}

interface Job extends JobDefinition {
  status: JobStatus;
  ownership: 'routed' | 'not_confirmed';
  staffId: string | null;
  dueDay: string | null;
  proof: Proof | null;
  refusals: number;
  inspectionAgencies: readonly Agency[];
  missingFact: string | null;
}

interface Stamp {
  readonly day: string;
  readonly requestId?: string;
  readonly actor?: Actor;
  readonly actorStaffId?: string | null;
  readonly reasonCode?: ReasonCode;
}

type ProjectEvent = Stamp & (
  | { type: 'created'; details: ProjectDetails; problemType: string; confidence: Confidence | null; jobs: readonly JobDefinition[] }
  | { type: 'offered'; jobId: string; agency: Agency; staffId: string | null; dueDay: string; unconfirmed: boolean }
  | { type: 'accepted'; jobId: string }
  | { type: 'started'; jobId: string; roadWork?: RoadWorkStart }
  | { type: 'passed'; jobId: string; roadType?: RoadType; roadJob?: JobDefinition;
      wholeFixed?: boolean; remaining?: SiteFinding; addedJobs?: readonly JobDefinition[]; deferredRoadId?: string }
  | { type: 'submitted'; jobId: string; proof: Proof; roadOpenedAt?: string }
  | { type: 'failed'; jobId: string; reason: string }
  | { type: 'reopened'; jobId: string; reason: string; newJob?: JobDefinition }
  | { type: 'transferred' | 'inspection_resolved'; jobId: string; fromAgency: Agency | null; jobs: readonly JobDefinition[]; correctedType?: ProblemType; reason: string; proof?: Proof }
  | { type: 'joint_inspection'; jobId: string; agencies: readonly Agency[]; reason: string }
  | { type: 'site_check'; jobId: string; agencies: readonly Agency[]; missingFact: string; finding?: SiteFinding }
  | { type: 'site_routed' | 'site_corrected'; jobId: string; jobs: readonly JobDefinition[]; confidence: Confidence | null;
      unconfirmed: boolean; finding: SiteFinding; roadWork?: RoadWorkStart; continues?: { staffId: string | null; dueDay: string | null } }
  | { type: 'road_type_recorded'; jobId: string; roadType: RoadType }
  | { type: 'road_owner_assigned'; jobId: string; agency: Agency; reason: string }
  | { type: 'fixed' }
);

export type ProjectHistory = readonly Readonly<ProjectEvent>[];

export function projectRoadWork(history: ProjectHistory) {
  const work = new Map<string, RoadWorkStart>();
  for (const event of history) {
    if ((event.type === 'started' || event.type === 'site_corrected') && event.roadWork) {
      work.set(event.jobId, event.roadWork);
    }
    if (event.type === 'submitted' && event.roadOpenedAt) {
      const previous = work.get(event.jobId);
      if (previous) work.set(event.jobId, { ...previous, endsAt: event.roadOpenedAt });
    }
  }
  return work;
}

export function activeRoadClosure(work: RoadWorkStart | undefined, now: Date): RoadClosure | undefined {
  if (!work || work.status === 'open' || !work.endsAt || Date.parse(work.endsAt) <= now.getTime()) return;
  return { status: work.status, endsAt: work.endsAt };
}

export interface Action {
  readonly id: string;
  readonly type: 'accept' | 'start' | 'submit' | 'pass' | 'fail' | 'fixed' | 'not_fixed' | 'record_site' | 'record_road';
  readonly actor: Actor;
  readonly jobId?: string;
  readonly proof?: Proof;
  readonly roadAnswer?: RoadAnswer;
  readonly roadOpenAgain?: boolean;
  readonly reason?: string;
  readonly reasonCode?: ReasonCode;
  readonly correctedType?: string;
  readonly parts?: readonly ProblemType[];
  readonly wholeFixed?: boolean;
  readonly roadType?: RoadType;
  readonly signAgency?: Agency;
  readonly cleanedBy?: Agency;
  readonly waterSource?: string;
}

interface SiteFinding {
  parts?: readonly ProblemType[];
  problemType: ProblemType;
  roadType?: RoadType;
  signAgency?: Agency;
  cleanedBy?: Agency;
  waterSource?: string;
  proof: Proof;
}

const publicReasons = {
  different_asset: 'Different asset', outside_remit: 'Outside our remit',
  work_incomplete: 'Work incomplete', proof_insufficient: 'Proof insufficient',
  problem_remains: 'Problem remains', problem_returned: 'Problem returned', other: 'Other',
} as const;
type ReasonCode = keyof typeof publicReasons;
const reasonsByAction = {
  fail: ['work_incomplete', 'proof_insufficient', 'other'],
  not_fixed: ['problem_remains', 'problem_returned', 'other'],
};

function freezeHistory(history: ProjectHistory): ProjectHistory {
  function freeze(value: unknown): void {
    if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return;
    for (const item of Object.values(value)) freeze(item);
    Object.freeze(value);
  }
  freeze(history);
  return history;
}

type Result = { ok: true; history: ProjectHistory } | { ok: false; history: ProjectHistory; reason: string };

const dayMs = 86_400_000;
function dayNumber(day: string): number {
  const timestamp = Date.parse(day + 'T00:00:00Z');
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === day
    ? timestamp / dayMs : NaN;
}

function dueAfter(day: string): string {
  return new Date((dayNumber(day) + 2) * dayMs).toISOString().slice(0, 10);
}

export function isProblemType(type: unknown): type is ProblemType {
  return typeof type === 'string' && handledTypes.has(type);
}

const roadParts = new Set<ProblemType>(['road_damage', 'road_dug']);
export const suggestedPartOrder: readonly ProblemType[] = [
  'sewer', 'water_leak', 'storm_drain', 'cover', 'waterlogging', 'silt', 'garbage', 'debris',
  'dirty_tap_water', 'no_water', 'footpath', 'street_light', 'dead_animal', 'dirty_toilet', 'road_damage', 'road_dug',
];

function template(details: ProjectDetails, type: ProblemType, agency: Agency | null, firstNumber = 1): JobDefinition[] {
  const firstId = details.id + '-J' + firstNumber;
  const roadClue = roadOwnerFromType(details.roadType);
  const repairAgency = details.restoration === 'digging_agency'
    ? details.diggingAgency ?? agency : details.roadOwner ?? roadClue ?? null;
  const jobs: JobDefinition[] = [{
    id: firstId, kind: workNames[type], problemType: type,
    agency, dependsOn: [],
  }];
  if (details.rulesVersion !== 2 && (type === 'sewer' || type === 'water_leak')) {
    jobs.push({
      id: details.id + '-J' + (firstNumber + 1), kind: 'road rebuilding', problemType: 'road_damage',
      agency: repairAgency, dependsOn: [firstId],
      roadOwnerClue: details.restoration !== 'digging_agency' && !details.roadOwner && !!roadClue,
    });
  } else if (type === 'storm_drain' && details.includeSiltRemoval) {
    jobs.push({
      id: details.id + '-J' + (firstNumber + 1), kind: 'silt removal', problemType: 'silt', agency, dependsOn: [firstId],
    });
  }
  return jobs;
}

function asWaiting(job: JobDefinition, refusals = 0): Job {
  return {
    ...job, status: 'waiting', ownership: job.unconfirmedRoute ? 'not_confirmed' : 'routed', staffId: null, dueDay: null,
    proof: null, refusals, inspectionAgencies: [], missingFact: null,
  };
}

function offer(job: JobDefinition, ward: Ward | null, day: string, unconfirmed = false): ProjectEvent {
  if (!job.agency) throw new Error('A job without an owner cannot be offered');
  const person = ward ? pickStaff(job.agency, subDepartment(job.agency, job.problemType), job.problemType, ward) : null;
  return { type: 'offered', day, jobId: job.id, agency: job.agency, staffId: person?.id ?? null, dueDay: dueAfter(day), unconfirmed };
}

export function createProject(input: ProjectInput, day: string, assets?: readonly DemoAssetRecord[]): ProjectHistory {
  if (!Number.isFinite(dayNumber(day))) throw new Error('Invalid project day');
  const { report, intake, ...settings } = input;
  const reportedSign = toAgency(report.sign_agency) ?? toAgency(report.follow_up?.agency);
  const details = { ...settings, rulesVersion: 2 as const, sortingKnowledge: true as const, siteFindingRequired: true,
    ...(reportedSign ? { reportedSign } : {}),
    ...(intake && intake.kind !== 'ordinary' ? { intakeMode: intake.kind } : {}),
    roadType: toRoadType(report.follow_up?.road_type) ?? toRoadType(report.road_type) };
  const reading = findAgency({
    ...report, rulesVersion: details.rulesVersion, road_owner: settings.roadOwner ?? report.road_owner,
    digging_agency: settings.diggingAgency ?? report.digging_agency, restoration: settings.restoration ?? report.restoration,
  }, assets);
  const agency = reading.agencies[0]?.agency;
  const type = reading.problemType ?? report.problem_type;
  const problemType = isProblemType(type) || reading.disposition === 'not_handled' ? String(type) : 'something_else';
  if (report.coverage === 'inside' && reading.disposition !== 'outside_coverage' && intake?.kind === 'inspect') {
    const job = { id: details.id + '-J1', kind: 'site check', problemType: 'something_else', agency: null, dependsOn: [] };
    return freezeHistory([
      { type: 'created', day, details, problemType: 'something_else', confidence: 'Unsure', jobs: [job] },
      { type: 'site_check', day, jobId: job.id, agencies: [], missingFact: 'What problem is present at the site?' },
    ]);
  }
  if (report.coverage === 'inside' && reading.disposition !== 'outside_coverage' && intake?.kind === 'linked') {
    const jobs = intake.parts.map(({ type, agency }, index) => {
      const [job] = template(details, type, agency, index + 1);
      return { ...job, dependsOn: index === 0 ? [] : [details.id + '-J' + index] };
    });
    return freezeHistory([
      { type: 'created', day, details, problemType: jobs[0].problemType, confidence: 'Likely', jobs },
      offer(jobs[0], details.ward, day),
    ]);
  }
  const canOpen = reading.disposition === 'offer' || reading.disposition === 'offer_unconfirmed';
  const canInspect = reading.disposition === 'site_check';
  const jobs = agency && isProblemType(type) && (canOpen || canInspect) ? template(details, type, canInspect ? null : agency) : [];
  const history: ProjectEvent[] = [{ type: 'created', day, details, problemType, confidence: reading.confidence, jobs }];
  if (canOpen && jobs[0]) {
    history.push(offer(jobs[0], details.ward, day, reading.disposition === 'offer_unconfirmed'));
  } else if (canInspect && jobs[0]) {
    history.push({
      type: 'site_check', day, jobId: jobs[0].id,
      missingFact: reading.missingFact ?? 'What problem is present at the site?',
      agencies: reading.agencies.map(candidate => candidate.agency),
    });
  }
  return freezeHistory(history);
}

function replay(history: ProjectHistory) {
  const created = history[0];
  if (created?.type !== 'created') throw new Error('Project history must begin with creation');
  let details = created.details;
  let jobs = created.jobs.map(job => asWaiting(job));
  let problemType = created.problemType;
  let confidence = created.confidence;
  let fixed = false;
  let lastCheckDay: string | null = null;
  for (const event of history.slice(1)) {
    if (event.type === 'fixed') {
      fixed = true;
      continue;
    }
    if (event.type === 'created') continue;
    const job = jobs.find(item => item.id === event.jobId);
    if (!job) throw new Error('Event references an unknown job');
    switch (event.type) {
      case 'offered':
        Object.assign(job, { status: 'offered', staffId: event.staffId, dueDay: event.dueDay,
          ownership: event.unconfirmed ? 'not_confirmed' : 'routed' });
        break;
      case 'accepted': job.status = 'accepted'; break;
      case 'started': job.status = 'in_progress'; break;
      case 'submitted': job.status = 'submitted'; job.proof = event.proof; break;
      case 'failed':
      case 'reopened':
        if (event.type === 'reopened' && event.newJob) {
          jobs.push({ ...asWaiting(event.newJob), status: 'site_check',
            dueDay: dueAfter(event.day), missingFact: 'What is still left to fix?' });
          break;
        }
        job.status = 'sent_back';
        job.proof = null;
        job.dueDay = dueAfter(event.day);
        break;
      case 'passed':
        job.status = 'done';
        lastCheckDay = event.day;
        if (event.roadJob) jobs.push(asWaiting(event.roadJob));
        if (event.addedJobs?.length) {
          const road = jobs.find(item => item.id === event.deferredRoadId);
          if (road) {
            road.dependsOn = [...new Set([...road.dependsOn, event.addedJobs.at(-1)!.id])];
            jobs.splice(jobs.indexOf(road), 0, ...event.addedJobs.map(item => asWaiting(item)));
          } else jobs.push(...event.addedJobs.map(item => asWaiting(item)));
        }
        if (event.roadType) {
          details = { ...details, roadType: event.roadType };
          for (const downstream of jobs.filter(item => item.kind === 'road rebuilding' && item.status === 'waiting'
            && !item.agency && item.dependsOn.includes(job.id))) {
            downstream.agency = roadOwnerFromType(event.roadType) ?? null;
            downstream.roadOwnerClue = true;
          }
        }
        break;
      case 'transferred':
      case 'inspection_resolved':
        if (event.correctedType) {
          problemType = event.correctedType;
          confidence = 'Unsure';
        }
        jobs = event.jobs.map(definition => {
          if (definition.id === event.jobId) {
            return asWaiting(definition, event.type === 'transferred' ? 1 : 2);
          }
          const previous = jobs.find(item => item.id === definition.id);
          return previous?.status === 'done' ? previous : asWaiting(definition);
        });
        break;
      case 'road_type_recorded':
        details = { ...details, roadType: event.roadType };
        Object.assign(job, { agency: roadOwnerFromType(event.roadType) ?? null, roadOwnerClue: true });
        break;
      case 'road_owner_assigned':
        Object.assign(job, { agency: event.agency });
        break;
      case 'site_routed':
      case 'site_corrected':
        if (event.finding.roadType) details = { ...details, roadType: event.finding.roadType };
        if (job.dependsOn.length === 0) {
          problemType = event.finding.problemType;
          confidence = event.confidence;
        }
        jobs = event.jobs.map(definition => {
          const previous = jobs.find(item => item.id === definition.id);
          if (previous && previous.id !== event.jobId && (details.rulesVersion === 2 || previous.status === 'done')) {
            return { ...previous, ...(details.rulesVersion === 2 ? { agency: definition.agency } : {}), dependsOn: definition.dependsOn };
          }
          if (previous?.status === 'done') return previous;
          const next = asWaiting(definition);
          if (definition.id !== event.jobId) return next;
          if (!event.continues) return { ...next, unconfirmedRoute: event.unconfirmed };
          return { ...next, ...event.continues, status: 'in_progress',
            ownership: event.unconfirmed ? 'not_confirmed' : 'routed' };
        });
        break;
      case 'site_check':
        Object.assign(job, { agency: null, status: 'site_check', inspectionAgencies: event.agencies,
          staffId: null, proof: null, dueDay: dueAfter(event.day), missingFact: event.missingFact });
        break;
      case 'joint_inspection':
        Object.assign(job, {
          status: 'joint_inspection', inspectionAgencies: event.agencies, staffId: null,
          proof: null, dueDay: dueAfter(event.day),
        });
        break;
    }
  }
  return { details, jobs, problemType, confidence, fixed, lastCheckDay };
}

export function projectState(history: ProjectHistory, day: string) {
  if (!Number.isFinite(dayNumber(day))) throw new Error('Invalid projection day');
  const { details, jobs, problemType, confidence, fixed, lastCheckDay } = replay(history);
  const awaiting = jobs.length > 0 && jobs.every(job => job.status === 'done');
  let status: 'unresolved' | 'open' | 'awaiting_citizen' | 'confirmed_fixed' | 'closed_unconfirmed' =
    jobs.length ? 'open' : 'unresolved';
  if (fixed) status = 'confirmed_fixed';
  else if (awaiting && lastCheckDay) {
    status = dayNumber(day) - dayNumber(lastCheckDay) >= 7 ? 'closed_unconfirmed' : 'awaiting_citizen';
  }
  return {
    id: details.id, road: details.road, status, problemType, confidence, rulesVersion: details.rulesVersion,
    linked: details.rulesVersion === 2 && hasLinkedWork(history),
    roadReopened: (details.rulesVersion !== 2 || status !== 'open')
      && jobs.some(job => job.kind === 'road rebuilding' && job.status === 'done'),
    jobs: jobs.map(job => {
      const late = Boolean(job.dueDay && day > job.dueDay && job.status !== 'done' && job.status !== 'waiting');
      return {
        ...job, late,
        roadDigAnswerNeeded: details.rulesVersion === 2 && ['sewer', 'water_leak', 'storm_drain', 'cover'].includes(job.problemType),
        wholeCheckNeeded: details.rulesVersion === 2 && job.status === 'submitted'
          && jobs.every(item => item.id === job.id || item.status === 'done' || (item.status === 'waiting' && roadParts.has(item.problemType))),
        roadTypeNeededAtCheck: job.status === 'submitted' && ((details.rulesVersion === 2 && !details.roadType
          && needsRoadRebuilding(jobs, job)) || jobs.some(item => item.kind === 'road rebuilding'
          && item.status === 'waiting' && !item.agency && item.dependsOn.includes(job.id))),
        roadOwnerNeeded: job.kind === 'road rebuilding' && job.status === 'waiting' && !job.agency
          && job.dependsOn.every(id => jobs.some(dependency => dependency.id === id && dependency.status === 'done')),
        escalatedTo: late ? staffById(job.staffId)?.reports_to ?? null : null,
        dependsOn: [...job.dependsOn], inspectionAgencies: [...job.inspectionAgencies],
        proof: job.proof ? copyProof(job.proof) : null,
      };
    }),
  };
}

function completeProof(proof: Proof | undefined): proof is Proof {
  return Boolean(proof && typeof proof.note === 'string' && proof.note.trim()
    && typeof proof.photo === 'string' && proof.photo.trim() && Array.isArray(proof.checklist)
    && proof.checklist.length && proof.checklist.every(item => typeof item === 'string' && item.trim()));
}

function copyProof(proof: Proof): Proof {
  return { note: proof.note, photo: proof.photo, checklist: [...proof.checklist],
    ...(proof.roadDug === undefined ? {} : { roadDug: proof.roadDug }) };
}

function needsOffer(history: ProjectHistory, day: string): ProjectHistory {
  const state = replay(history);
  const ready = state.jobs.filter(job => job.status === 'waiting' && job.agency !== null
    && job.dependsOn.every(id => state.jobs.some(dependency => dependency.id === id && dependency.status === 'done')));
  return ready.length ? [...history, ...ready.map(job => offer(job, state.details.ward, day, job.roadOwnerClue || (job.unconfirmedRoute ?? job.refusals === 1)))] : history;
}

type JobState = ReturnType<typeof projectState>['jobs'][number];

function hasLinkedWork(history: ProjectHistory) {
  return history.some(event => (event.type === 'created' && event.details.intakeMode === 'linked')
    || (event.type === 'site_routed' && event.finding.parts?.length)
    || (event.type === 'passed' && event.remaining) || (event.type === 'reopened' && event.newJob));
}

function nextJobNumber(history: ProjectHistory) {
  return 1 + Math.max(0, ...history.flatMap(event => {
    if ('jobs' in event) return event.jobs.map(job => Number(job.id.split('-J').at(-1)) || 0);
    if (event.type === 'passed') return [...(event.roadJob ? [event.roadJob] : []), ...event.addedJobs ?? []]
      .map(job => Number(job.id.split('-J').at(-1)) || 0);
    if (event.type === 'reopened' && event.newJob) return [Number(event.newJob.id.split('-J').at(-1)) || 0];
    return [];
  }));
}

function partRoute(type: ProblemType, details: ProjectDetails, action: Action) {
  return findAgency({
    rulesVersion: 2, legacyOwnership: !details.sortingKnowledge, problem_type: type, road_type: action.roadType ?? details.roadType,
    water_source: action.waterSource, cleaned_by: action.cleanedBy, follow_up: {},
  });
}

function linkedDefinitions(history: ProjectHistory, details: ProjectDetails, parts: readonly ProblemType[], action: Action,
  replacing?: JobState, initialDependencies: readonly string[] = []): JobDefinition[] | string {
  if (parts.slice(0, -1).some(type => roadParts.has(type))) return 'Put road rebuilding last.';
  let number = nextJobNumber(history);
  let dependsOn = replacing?.dependsOn ?? initialDependencies;
  const definitions: JobDefinition[] = [];
  for (const type of parts) {
    const route = partRoute(type, details, action);
    if (route.agencies.length !== 1) return workNames[type] + ': ' + (route.missingFact ?? 'Record the missing site facts.');
    const refined = route.problemType;
    const problemType = isProblemType(refined) ? refined : type;
    if (definitions.some(job => job.problemType === problemType)) return 'Choose different parts of the problem.';
    const [definition] = template(details, problemType, route.agencies[0].agency, number);
    const id = replacing && definitions.length === 0 ? replacing.id : definition.id;
    definitions.push({ ...definition, id, dependsOn, unconfirmedRoute: route.disposition === 'offer_unconfirmed' });
    if (id === definition.id) number++;
    dependsOn = [id];
  }
  return definitions;
}

function startWork(history: ProjectHistory, action: Action, job: JobState, stamp: Stamp, roadWork: RoadWorkStart | undefined): ProjectEvent | string {
  const event = { ...stamp, jobId: job.id };
  const { details } = replay(history);
  const linked = details.rulesVersion === 2 && hasLinkedWork(history);
  const firstStart = job.status === 'accepted' && (job.dependsOn.length === 0 || linked);
  if (action.signAgency || action.roadType || action.cleanedBy || action.waterSource) return 'Record the problem observed on site.';
  if (!firstStart && (action.correctedType || action.parts)) return 'Only the first start can record a different problem.';
  if (action.parts) {
    if (!action.proof?.note.trim() || !action.proof.photo.trim()) return 'Add a note and photo of the parts.';
    const agencies = [...new Set(action.parts.flatMap(type => partRoute(type, details, action).agencies.map(item => item.agency)))];
    return { ...event, type: 'site_check', agencies, missingFact: 'The Inspector needs to confirm the parts and their order.',
      finding: { problemType: job.problemType, parts: [...action.parts], proof: copyProof(action.proof) } };
  }
  if (!firstStart || action.correctedType === job.problemType
    || (!details.siteFindingRequired && action.correctedType === undefined)) return { ...event, type: 'started', ...(roadWork ? { roadWork } : {}) };
  if (!isProblemType(action.correctedType)) return 'Confirm what you found on site.';
  if (!action.proof?.note.trim() || !action.proof.photo.trim()) return 'Add a note and photo of the different problem.';

  const finding = { problemType: action.correctedType, roadType: details.roadType, proof: copyProof(action.proof) };
  const clues = { problem_type: finding.problemType, road_type: finding.roadType,
    road_owner: details.roadOwner, digging_agency: details.diggingAgency, restoration: details.restoration };
  const route = findAgency({ ...clues, rulesVersion: details.rulesVersion, legacyOwnership: !details.sortingKnowledge, follow_up: {} });
  const agency = route.agencies.length === 1 ? route.agencies[0].agency : null;
  const priorCorrection = history.some(previous => previous.type === 'site_corrected' || previous.type === 'transferred'
    || (previous.type === 'site_check' && toAgency(previous.actor)));
  if (!agency || priorCorrection || linked) {
    const agencies = route.agencies.map(item => item.agency);
    if (priorCorrection && job.agency && !agencies.includes(job.agency)) agencies.unshift(job.agency);
    return {
      ...event, type: 'site_check', agencies, finding,
      missingFact: priorCorrection || linked ? 'The Inspector needs to confirm the problem found on site.'
        : route.missingFact ?? 'What problem is present at the site?',
    };
  }
  const jobs = template(details, finding.problemType, agency);
  const staff = details.ward ? pickStaff(agency, subDepartment(agency, finding.problemType), finding.problemType, details.ward) : null;
  return {
    ...event, type: 'site_corrected', confidence: route.confidence, finding, jobs,
    unconfirmed: route.disposition === 'offer_unconfirmed',
    ...(agency === job.agency && roadWork ? { roadWork } : {}),
    continues: agency === job.agency ? { staffId: staff?.id ?? null, dueDay: job.dueDay } : undefined,
  };
}

function recordSite(history: ProjectHistory, action: Action, job: JobState, stamp: Stamp): ProjectEvent | string {
  if (job.status !== 'site_check' && job.status !== 'joint_inspection') return 'This job has no open site check.';
  const state = replay(history);
  const linked = state.details.rulesVersion === 2 && hasLinkedWork(history);
  if ((!action.parts && (!isProblemType(action.correctedType)
    || (!linked && job.dependsOn.length > 0 && action.correctedType !== job.problemType))) || !completeProof(action.proof)) {
    return 'Record the observed problem, note, photo and checklist.';
  }
  const roadType = toRoadType(action.roadType);
  const signAgency = toAgency(action.signAgency);
  const cleanedBy = action.correctedType === 'silt' || action.parts?.includes('silt') ? toAgency(action.cleanedBy) : undefined;
  const v2 = state.details.rulesVersion === 2;
  const finding = { problemType: isProblemType(action.correctedType) ? action.correctedType : job.problemType, roadType, signAgency, cleanedBy,
    ...(v2 && action.waterSource ? { waterSource: action.waterSource } : {}), proof: copyProof(action.proof) };
  if (action.parts) {
    if (action.signAgency) return 'Record the site facts for the parts.';
    const definitions = linkedDefinitions(history, state.details, action.parts, action, job);
    if (typeof definitions === 'string') return definitions;
    const existing = state.jobs.filter(item => item.id !== job.id);
    if (definitions.some(part => roadParts.has(part.problemType)) && existing.some(item => item.status === 'waiting'
      && !roadParts.has(item.problemType))) return 'Put road rebuilding after the jobs still waiting.';
    if (existing.some(item => item.status !== 'done' && definitions.some(part => part.problemType === item.problemType
      || (roadParts.has(part.problemType) && roadParts.has(item.problemType))))) return 'A selected part already has a job waiting.';
    const lastId = definitions.at(-1)!.id;
    const jobs = state.jobs.flatMap(item => item.id === job.id ? definitions
      : [{ ...item, dependsOn: item.dependsOn.map(id => id === job.id ? lastId : id) }]);
    return { ...stamp, type: 'site_routed', jobId: job.id, jobs, confidence: 'Unsure', unconfirmed: !!definitions[0].unconfirmedRoute,
      finding: { ...finding, problemType: definitions[0].problemType, parts: [...action.parts], cleanedBy: action.cleanedBy } };
  }
  const clues = { problem_type: finding.problemType, road_type: roadType ?? (v2 ? state.details.roadType : undefined),
    cleaned_by: cleanedBy, water_source: finding.waterSource, rulesVersion: state.details.rulesVersion, legacyOwnership: !state.details.sortingKnowledge };
  const route = findAgency({ ...clues, follow_up: { agency: signAgency } });
  const agency = route.agencies.length === 1 ? route.agencies[0].agency : null;
  if (v2 && isProblemType(route.problemType)) finding.problemType = route.problemType;
  if (linked && state.jobs.some(item => item.id !== job.id && item.status === 'waiting'
    && (item.problemType === finding.problemType || (roadParts.has(finding.problemType) && !roadParts.has(item.problemType))))) {
    return 'Keep earlier jobs in order and record only the part still needing work.';
  }
  if (!agency) return {
    ...stamp, type: 'site_check', jobId: job.id, agencies: route.agencies.map(item => item.agency), finding,
    missingFact: route.missingFact ?? 'What problem is present at the site?',
  };
  return {
    ...stamp, type: 'site_routed', jobId: job.id, finding, confidence: route.confidence,
    unconfirmed: route.disposition === 'offer_unconfirmed',
    jobs: linked
      ? state.jobs.map(item => item.id === job.id ? { ...item, agency, kind: workNames[finding.problemType], problemType: finding.problemType } : item)
      : job.dependsOn.length === 0
        ? template({ ...state.details, roadType: roadType ?? state.details.roadType }, finding.problemType, agency)
        : state.jobs.map(({ id, kind, problemType, agency: owner, dependsOn }) =>
          ({ id, kind, problemType, agency: id === job.id ? agency : owner, dependsOn })),
  };
}

function needsRoadRebuilding(jobs: readonly Job[], passing: Job) {
  const lastRoad = jobs.reduce((index, job, current) => job.kind === 'road rebuilding' ? current : index, -1);
  return !jobs.some(job => job.kind === 'road rebuilding' && job.status !== 'done')
    && jobs.every(job => job.id === passing.id || job.status === 'done')
    && jobs.slice(lastRoad + 1).some(job => job.proof?.roadDug === true);
}

function passWork(history: ProjectHistory, action: Action, job: JobState, stamp: Stamp): ProjectEvent | string {
  const { details, jobs } = replay(history);
  const event = { ...stamp, type: 'passed' as const, jobId: job.id };
  if (job.wholeCheckNeeded && typeof action.wholeFixed !== 'boolean') return 'Answer whether the whole problem is fixed.';
  const roadType = toRoadType(action.roadType);
  if (job.wholeCheckNeeded && action.wholeFixed === false) {
    if (!action.parts?.length || !completeProof(action.proof)) return 'Record the remaining parts, note, photo and checklist.';
    const waitingRoad = jobs.find(item => item.status === 'waiting' && roadParts.has(item.problemType));
    if (action.parts.slice(0, -1).some(type => roadParts.has(type))) return 'Put road rebuilding last.';
    const parts = waitingRoad ? action.parts.filter(type => !roadParts.has(type)) : action.parts;
    const addedJobs = linkedDefinitions(history, details, parts, action, undefined, [job.id]);
    if (typeof addedJobs === 'string') return addedJobs;
    return { ...event, wholeFixed: false, roadType, addedJobs, deferredRoadId: waitingRoad?.id,
      remaining: { problemType: action.parts[0], parts: [...action.parts], roadType, cleanedBy: action.cleanedBy,
        waterSource: action.waterSource, proof: copyProof(action.proof) } };
  }
  if (job.roadTypeNeededAtCheck && !roadType) return 'Record what kind of road it is to pass the repair check.';
  const owner = roadOwnerFromType(roadType ?? details.roadType);
  const roadJob = details.rulesVersion === 2 && owner && needsRoadRebuilding(jobs, job) ? {
    id: details.id + '-J' + nextJobNumber(history), kind: workNames.road_damage, problemType: 'road_damage' as const,
    agency: owner, dependsOn: [...new Set([job.id, ...jobs.filter(item => item.proof?.roadDug).map(item => item.id)])], roadOwnerClue: true,
  } : undefined;
  return { ...event, roadType: job.roadTypeNeededAtCheck ? roadType : undefined,
    ...(job.wholeCheckNeeded ? { wholeFixed: true } : {}), ...(roadJob ? { roadJob } : {}) };
}

function nextJobEvent(history: ProjectHistory, action: Action, job: JobState, stamp: Stamp, now: Date): ProjectEvent | string {
  const event = { ...stamp, jobId: job.id };
  const inspectorAction = action.type === 'pass' || action.type === 'fail' || action.type === 'record_site' || action.type === 'record_road';
  if (inspectorAction ? action.actor !== 'Inspector' : action.actor !== job.agency) {
    return 'Only the assigned agency or authorised inspector may perform this action.';
  }

  switch (action.type) {
    case 'accept':
      if (job.status === 'offered') return { ...event, type: 'accepted' };
      break;
    case 'start': {
      if (job.status !== 'accepted' && job.status !== 'sent_back') break;
      const roadWork = action.roadAnswer && recordRoadStart(action.roadAnswer, now);
      if (typeof roadWork === 'string') return roadWork;
      return startWork(history, action, job, stamp, roadWork);
    }
    case 'submit':
      if (job.status === 'in_progress' && completeProof(action.proof)) {
        if (job.roadDigAnswerNeeded && typeof action.proof.roadDug !== 'boolean') return 'Record whether the road was dug up.';
        const { note, photo, checklist } = action.proof;
        const proof = copyProof(job.roadDigAnswerNeeded ? action.proof : { note, photo, checklist });
        const reopened = action.roadOpenAgain && activeRoadClosure(projectRoadWork(history).get(job.id), now);
        return { ...event, type: 'submitted', proof, ...(reopened ? { roadOpenedAt: now.toISOString() } : {}) };
      }
      return 'Start the job and supply a note, sample photo and checklist.';
    case 'pass':
      if (job.status === 'submitted' && completeProof(job.proof ?? undefined)) return passWork(history, action, job, stamp);
      break;
    case 'fail':
      if (job.status === 'submitted' && action.reason?.trim()) return { ...event, type: 'failed', reason: action.reason };
      break;
    case 'record_road': {
      const roadType = toRoadType(action.roadType);
      if (job.roadOwnerNeeded && roadType) return { ...event, type: 'road_type_recorded', roadType };
      return 'Record what kind of road it is when rebuilding is ready.';
    }
    case 'record_site':
      return recordSite(history, action, job, stamp);
  }
  return 'That action is not available in this job status.';
}

function inspectorFor(history: ProjectHistory, type: string) {
  const ward = replay(history).details.ward;
  return ward ? pickStaff('Independent', 'inspection', type, ward)?.id : null;
}

export function applyAction(history: ProjectHistory, action: Action, day: string, now = new Date()): Result {
  const reject = (reason: string): Result => ({ ok: false, history, reason });
  if ('target' in action && action.target != null) return reject('Job ownership comes from fixed rules.');
  if (!action.id.trim()) return reject('An action ID is required.');
  if (history.some(event => event.requestId === action.id)) return { ok: true, history };
  const previousDay = history.at(-1)?.day;
  if (!Number.isFinite(dayNumber(day)) || (previousDay && day < previousDay)) return reject('Use a valid demo day at or after the latest event.');
  const state = projectState(history, day);
  const job = state.jobs.find(item => item.id === action.jobId);
  if (action.parts !== undefined && (state.rulesVersion !== 2 || !['start', 'record_site', 'pass'].includes(action.type)
    || (action.type === 'pass' && (!job?.wholeCheckNeeded || action.wholeFixed !== false || action.signAgency))
    || !Array.isArray(action.parts) || action.parts.length < (action.type === 'pass' ? 1 : 2) || action.parts.length > 3
    || new Set(action.parts).size !== action.parts.length || !action.parts.every(isProblemType))) {
    return reject(action.type === 'pass' ? 'Choose one to three different remaining parts.' : 'Choose two or three different supported parts.');
  }
  const codedAction = action.type === 'fail' || action.type === 'not_fixed';
  const reasonCode = codedAction ? action.reasonCode ?? (action.reason?.trim() ? 'other' : undefined) : undefined;
  if (codedAction && (!reasonCode || !reasonsByAction[action.type].includes(reasonCode))) {
    return reject('Choose a reason for this action.');
  }
  const stamp = {
    day, requestId: action.id, actor: action.actor, reasonCode,
    actorStaffId: action.actor === 'Inspector'
      ? inspectorFor(history, state.problemType)
      : job?.staffId,
  };
  const validatedAction = reasonCode && !action.reason?.trim() ? { ...action, reason: publicReasons[reasonCode] } : action;

  if (action.type === 'fixed' || action.type === 'not_fixed') {
    if (action.actor !== 'Citizen' || state.status !== 'awaiting_citizen') {
      return reject('Only the citizen can respond while confirmation is open.');
    }
    if (action.type === 'fixed') return { ok: true, history: freezeHistory([...history, { ...stamp, type: 'fixed' }]) };
    if (!validatedAction.reason?.trim()) return reject('Give a short reason for reopening the job.');
    const job = state.jobs.at(-1)!;
    const newJob: JobDefinition | undefined = state.rulesVersion === 2 && state.jobs.length > 1 ? {
      id: state.id + '-J' + nextJobNumber(history), kind: 'site check', problemType: job.problemType, agency: null,
      dependsOn: state.jobs.map(item => item.id),
    } : undefined;
    return { ok: true, history: freezeHistory([...history, { ...stamp, type: 'reopened', jobId: job.id,
      reason: validatedAction.reason, ...(newJob ? { newJob } : {}) }]) };
  }

  if (state.status !== 'open') return reject('This project has no open agency work.');
  if (!job) return reject('Unknown job.');
  const event = nextJobEvent(history, validatedAction, job, stamp, now);
  if (typeof event === 'string') return reject(event);
  return { ok: true, history: freezeHistory(needsOffer([...history, event], day)) };
}

const statuses = {
  unresolved: 'Awaiting routing',
  open: 'Open',
  awaiting_citizen: 'Awaiting citizen confirmation',
  confirmed_fixed: 'Confirmed fixed',
  closed_unconfirmed: 'Closed, not confirmed by the citizen',
};

const publicEventLabels: Record<ProjectEvent['type'], string> = {
  created: 'Project received',
  offered: 'Job offered',
  accepted: 'Job accepted',
  started: 'Work started',
  submitted: 'Proof submitted privately',
  passed: 'Work check passed',
  failed: 'Work check failed',
  transferred: 'Agency disputed responsibility and the job moved',
  site_check: 'Site check by the inspector',
  site_routed: 'Site check recorded and job routed',
  site_corrected: 'Sent on automatically',
  joint_inspection: 'Joint inspection requested because ownership was uncertain',
  inspection_resolved: 'Joint inspection assigned the job',
  reopened: 'Citizen reported that work was still needed',
  road_owner_assigned: 'Inspector identified the road owner',
  road_type_recorded: 'Inspector recorded the kind of road',
  fixed: 'Citizen confirmed the repair',
};

function publicStaff(id: string | null) {
  const member = staffById(id);
  return member ? { agency: member.agency, subDepartment: member.sub_department, post: member.post } : null;
}

export function publicProject(history: ProjectHistory, day: string, now = new Date()) {
  const state = projectState(history, day);
  const roadWork = projectRoadWork(history);
  const closures = state.status === 'confirmed_fixed' || state.status === 'closed_unconfirmed'
    ? [] : [...roadWork.values()].flatMap(work => activeRoadClosure(work, now) ?? []);
  return {
    id: state.id, road: state.road, problemType: state.problemType, status: state.status,
    statusLabel: statuses[state.status], roadReopened: state.roadReopened,
    ...(closures.length ? { roadClosures: closures } : {}),
    jobs: state.jobs.map(job => ({
      id: job.id, kind: job.kind, agency: job.agency, status: job.status, ownership: job.ownership,
      dueDay: job.dueDay, late: job.late, owner: publicStaff(job.staffId), escalatedTo: publicStaff(job.escalatedTo),
      inspectionAgencies: job.inspectionAgencies, notice: job.roadOwnerNeeded || job.roadTypeNeededAtCheck ? 'Road type needed' : job.missingFact,
    })),
    history: history.map(event => {
      const staff = publicStaff(event.type === 'offered' ? event.staffId : event.actorStaffId ?? null);
      return {
        day: event.day, label: event.type === 'site_corrected' && event.continues
          ? 'Problem corrected and work started' : publicEventLabels[event.type], jobId: 'jobId' in event ? event.jobId : null,
        agency: staff?.agency ?? (event.type === 'offered' ? event.agency : toAgency(event.actor) ?? null),
        subDepartment: staff?.subDepartment ?? null, post: staff?.post ?? (event.actor === 'Citizen' ? 'Citizen' : event.type === 'site_check' || event.actor === 'Inspector' ? 'Inspector' : null),
        reason: ((event.type === 'site_routed' || event.type === 'site_check') && event.finding?.parts)
          || (event.type === 'passed' && event.remaining?.parts && event.remaining.parts.length > 1)
          ? 'More than one part needs work' : event.type === 'site_corrected' ? 'The site visit found a different problem'
          : event.reasonCode ? publicReasons[event.reasonCode] : null,
      };
    }),
  };
}

export function rosterProblems(staff: readonly { id: string; reports_to: string | null }[]): string[] {
  const lookup = new Map(staff.map(member => [member.id, member]));
  const problems = lookup.size === staff.length ? [] : ['Duplicate staff IDs'];
  for (const member of staff) {
    if (member.reports_to && !lookup.has(member.reports_to)) {
      problems.push('Unknown manager ' + member.reports_to + ' for ' + member.id);
    }
    const seen = new Set([member.id]);
    let manager = member.reports_to;
    while (manager && !seen.has(manager)) {
      seen.add(manager);
      manager = lookup.get(manager)?.reports_to ?? null;
    }
    if (manager) problems.push('Reporting cycle from ' + member.id);
  }
  return problems;
}
