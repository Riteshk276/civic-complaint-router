import { activeRoadClosure, projectRoadWork, applyAction, projectState, publicProject, type Action, type ProjectHistory } from './handover.ts';
import { findAgency, staffById, toAgency, toRoadType, type OwnershipResult, type ReportClues } from './ownership.ts';
import { reportWords } from '../report-sort.ts';

export const deskActors = { mcd: 'MCD', djb: 'DJB', pwd: 'PWD', inspector: 'Inspector' } as const;
export type Desk = keyof typeof deskActors;
export type Side = 'citizen' | Desk;
export const isDesk = (value: unknown): value is Desk => typeof value === 'string' && Object.hasOwn(deskActors, value);
export const isSide = (value: unknown): value is Side => value === 'citizen' || isDesk(value);
export const actorFor = (side: Side) => side === 'citizen' ? 'Citizen' : deskActors[side];

type Pin = { lat: number; lon: number };
type Job = ReturnType<typeof projectState>['jobs'][number];
type Event = ProjectHistory[number];
type DeskAction = Exclude<Action['type'], 'fixed' | 'not_fixed'>;

export type ProjectSource = {
  id: string;
  seed_key: string | null;
  public_location: Pin | null;
  share_token: string | null;
  history: ProjectHistory;
  report: { private_text: string; exact_pin: Pin | null; photo_path: string | null; answers: ReportClues } | null;
};

const point = (pin: Pin | null) => pin && { lat: pin.lat, lon: pin.lon };
const answer = (value: unknown) => typeof value === 'string' ? value : undefined;

function reportAnswers(clues: ReportClues): ReportClues {
  return {
    problem_type: answer(clues.problem_type), coverage: answer(clues.coverage), area: answer(clues.area),
    road_type: answer(clues.road_type), cover_shape: answer(clues.cover_shape),
    under_cover: answer(clues.under_cover), low_pressure: clues.low_pressure === true || undefined,
    outlet: answer(clues.outlet), connected_parts: answer(clues.connected_parts),
    cleaned_by: answer(clues.cleaned_by), water_source: answer(clues.water_source), sign_agency: answer(clues.sign_agency),
    asset_id: answer(clues.asset_id), asset_owner: answer(clues.asset_owner), conflicting_owner: answer(clues.conflicting_owner),
    road_owner: answer(clues.road_owner), digging_agency: answer(clues.digging_agency), restoration: answer(clues.restoration),
    road_width_ft: typeof clues.road_width_ft === 'number' ? clues.road_width_ft : undefined,
    follow_up: clues.follow_up ? {
      coverage: answer(clues.follow_up.coverage), agency: answer(clues.follow_up.agency),
      road_type: answer(clues.follow_up.road_type), water_source: answer(clues.follow_up.water_source),
      cleaned_by: answer(clues.follow_up.cleaned_by), conflicting_owner: answer(clues.follow_up.conflicting_owner),
    } : undefined,
  };
}

export function projectionDay(history: ProjectHistory, day: string) {
  const lastDay = history.at(-1)?.day;
  return lastDay && lastDay > day ? lastDay : day;
}

export function buildPublicView(project: Pick<ProjectSource, 'history' | 'public_location'>, day: string) {
  return { ...publicProject(project.history, projectionDay(project.history, day)), location: point(project.public_location) };
}

export function buildCitizenView(project: ProjectSource, day: string) {
  const timeline = buildPublicView(project, day);
  const report = project.report;
  const answers = report && reportAnswers(report.answers);
  const state = projectState(project.history, projectionDay(project.history, day));
  return {
    id: project.id, sample: project.seed_key, timeline, shareToken: project.share_token,
    report: report && { text: report.private_text, pin: point(report.exact_pin), photo: report.photo_path, answers },
    routing: answers && routeFromHistory(project.history, answers),
    passedProof: state.jobs.flatMap(job => job.status === 'done' && job.proof
      ? [{ jobId: job.id, kind: job.kind, photo: job.proof.photo, checklist: [...job.proof.checklist] }] : []),
  };
}

export function buildCitizenSummary(project: Pick<ProjectSource, 'id' | 'seed_key' | 'history' | 'public_location'>, day: string) {
  return { id: project.id, sample: project.seed_key, timeline: buildPublicView(project, day) };
}

function visible(job: Job, desk: Desk) {
  if (desk === 'inspector') {
    return job.status === 'joint_inspection' || job.status === 'site_check' || job.status === 'submitted' || job.roadOwnerNeeded;
  }
  return job.agency === deskActors[desk] && job.status !== 'joint_inspection' && job.status !== 'site_check';
}

export function sideMatchesAction(side: Side, action: Action) {
  const citizenAction = action.type === 'fixed' || action.type === 'not_fixed';
  const inspectorAction = ['pass', 'fail', 'record_site', 'record_road'].includes(action.type);
  return action.actor === actorFor(side) && (side === 'citizen' ? citizenAction : side === 'inspector' ? inspectorAction
    : !citizenAction && !inspectorAction);
}

export function canAddressAction(history: ProjectHistory, day: string, side: Side, action: Action) {
  if (!sideMatchesAction(side, action)) return false;
  return side === 'citizen' || projectState(history, day).jobs.some(job => job.id === action.jobId && visible(job, side));
}

function allowedActions(history: ProjectHistory, job: Job, day: string, desk: Desk, linked: boolean): DeskAction[] {
  const candidates: DeskAction[] = desk === 'inspector'
    ? ['pass', 'fail', 'record_site', 'record_road']
    : ['accept', 'start', 'submit'];
  let id = 'desk-preview';
  while (history.some(event => event.requestId === id)) id += '-';
  return candidates.filter(type => applyAction(history, {
    id, type, actor: deskActors[desk], jobId: job.id,
    roadType: type === 'record_road' || (type === 'pass' && job.roadTypeNeededAtCheck) ? 'colony' : undefined,
    correctedType: type === 'record_site' || (type === 'start' && job.status === 'accepted' && (!job.dependsOn.length || linked))
      ? (job.problemType === 'something_else' ? 'sewer' : job.problemType) : undefined,
    wholeFixed: type === 'pass' && job.wholeCheckNeeded ? true : undefined,
    reason: 'Preview', proof: { note: 'Preview', photo: 'Preview', checklist: ['Preview'], roadDug: job.roadDigAnswerNeeded ? false : undefined },
  }, day).ok);
}

function confirmedFacts(history: ProjectHistory, job: Job, clues: ReportClues) {
  let roadType = toRoadType(clues.follow_up?.road_type) ?? toRoadType(clues.road_type);
  let cleaner = toAgency(clues.follow_up?.cleaned_by) ?? toAgency(clues.cleaned_by);
  let sign = toAgency(clues.follow_up?.agency) ?? toAgency(clues.sign_agency);
  for (const event of history) {
    if (event.type === 'passed' || event.type === 'road_type_recorded') roadType = event.roadType ?? roadType;
    if (event.type === 'site_routed' || event.type === 'site_corrected') {
      roadType = event.finding.roadType ?? roadType;
      if (event.jobId === job.id) {
        cleaner = event.finding.cleanedBy ?? cleaner;
        sign = event.finding.signAgency ?? sign;
      }
    }
  }
  const water = answer(clues.follow_up?.water_source ?? clues.under_cover ?? clues.water_source);
  const outlet = answer(clues.outlet);
  const shape = answer(clues.cover_shape);
  return { roadType, cleaner, sign,
    outlet: outlet && ['side', 'middle', 'both'].includes(outlet) ? outlet : undefined,
    waterSource: water && ['rainwater', 'sewage', 'pipe'].includes(water) ? water : undefined,
    coverShape: shape && ['round', 'square', 'rectangular'].includes(shape) ? shape : undefined };
}

function staffContact(id: string | null, desk: Desk) {
  const staff = staffById(id);
  return staff && staff.agency === deskActors[desk]
    ? { name: staff.name, post: staff.post, contact: staff.demo_contact_code } : null;
}

function isNewAssignment(event: Event) {
  return event.type === 'offered' || event.type === 'transferred' || event.type === 'site_routed'
    || event.type === 'inspection_resolved' || (event.type === 'site_corrected' && !event.continues);
}

function jobEvidence(history: ProjectHistory, job: Job, desk: Desk) {
  const events = history.filter(event => 'jobId' in event && event.jobId === job.id);
  // The latest assignment bounds agency-only notes even when routing reuses the job ID.
  const newest = events.reverse();
  const assignment = newest.findIndex(isNewAssignment);
  const ownEvents = assignment < 0 ? newest : newest.slice(0, assignment + 1);
  const assignments = new Map<string, readonly string[]>();
  for (const event of history) {
    if ('jobs' in event) for (const item of event.jobs) assignments.set(item.id, item.dependsOn);
    if (event.type === 'passed') {
      for (const item of event.addedJobs ?? []) assignments.set(item.id, item.dependsOn);
      if (event.roadJob) assignments.set(event.roadJob.id, event.roadJob.dependsOn);
      if (event.deferredRoadId && event.addedJobs?.length) assignments.set(event.deferredRoadId, [
        ...(assignments.get(event.deferredRoadId) ?? []), event.addedJobs.at(-1)!.id,
      ]);
    }
    if (event.type === 'reopened' && event.newJob) assignments.set(event.newJob.id, event.newJob.dependsOn);
  }
  const related = new Set([job.id]);
  for (const id of related) for (const dependency of assignments.get(id) ?? []) related.add(dependency);
  const reopening = [...history].reverse().find(event => event.type === 'reopened' && event.newJob && related.has(event.newJob.id))
    ?? ownEvents.find(event => event.type === 'reopened' && !event.newJob);
  const site = newest.find(event => event.type === 'site_check');
  const ownProof = ownEvents.find(event => event.actor === deskActors[desk]
    && (event.type === 'submitted' || event.type === 'site_corrected'));
  let proof = null;
  if (desk === 'inspector') {
    if (job.status === 'submitted') proof = job.proof;
    if (job.status === 'site_check' && site?.type === 'site_check') proof = site.finding?.proof ?? null;
  } else if (ownProof?.type === 'submitted') {
    proof = ownProof.proof;
  } else if (ownProof?.type === 'site_corrected') {
    proof = ownProof.finding.proof;
  }
  return {
    proof: proof && { note: proof.note, photo: proof.photo, checklist: [...proof.checklist], roadDug: proof.roadDug },
    citizenReason: reopening?.type === 'reopened' ? reportWords(reopening.reason) : '',
  };
}

function routeFromHistory(history: ProjectHistory, answers: ReportClues): OwnershipResult {
  const created = history[0];
  const details = created?.type === 'created' ? created.details : undefined;
  const routing = findAgency({ ...answers, rulesVersion: details?.rulesVersion, legacyOwnership: !details?.sortingKnowledge });
  if (details?.intakeMode === 'inspect' && history.some(event => event.type === 'site_check' && !event.finding)
    && !history.some(event => event.type === 'site_routed')) return {
    ...routing, agencies: [], confidence: 'Unsure', rules: [], nextQuestion: null, disposition: 'site_check',
    reason: 'The Inspector needs to confirm what is present at the site.',
  };
  return routing;
}

function routingReason(history: ProjectHistory, job: Job, answers: ReportClues) {
  const route = [...history].reverse().find(event => 'jobId' in event && event.jobId === job.id
    && ['site_routed', 'site_corrected', 'transferred', 'inspection_resolved'].includes(event.type));
  if (route) return 'Fixed rules used the problem recorded at the site.';
  if (job.dependsOn.length && job.kind === 'road rebuilding') return 'The road needs rebuilding after the utility repair.';
  if (job.dependsOn.length) return 'This job follows the earlier work on this project.';
  return routeFromHistory(history, answers).reason;
}

function earlierFindings(history: ProjectHistory) {
  type Entry = { agency: Action['actor'] | null; stage: string; day: string;
    note: string; photo: string | null; checklist: string[]; order: number };
  const entries: Entry[] = [];
  const owners = new Map<string, Action['actor']>();
  const submitted = new Map<string, Entry>();
  history.forEach((event, order) => {
    if (event.type === 'offered') owners.set(event.jobId, event.agency);
    const agency = event.actor ?? ('jobId' in event ? owners.get(event.jobId) : undefined) ?? null;
    const entry = (stage: string, note: string, photo: string | null, checklist: readonly string[]): Entry =>
      ({ agency, stage, day: event.day, note: reportWords(note), photo,
        checklist: checklist.map(reportWords).filter(Boolean), order });
    if (event.type === 'site_check' || event.type === 'site_routed' || event.type === 'site_corrected') {
      if (event.finding) entries.push(entry('Site finding', event.finding.proof.note, event.finding.proof.photo, event.finding.proof.checklist));
    } else if (event.type === 'transferred' || event.type === 'inspection_resolved') {
      if (event.proof) entries.push(entry('Site finding', event.proof.note, event.proof.photo, event.proof.checklist));
    } else if (event.type === 'submitted') {
      submitted.set(event.jobId, entry('Proof passed', event.proof.note, event.proof.photo, event.proof.checklist));
    } else if (event.type === 'passed') {
      const proof = submitted.get(event.jobId);
      if (proof) entries.push(proof);
      submitted.delete(event.jobId);
      if (event.remaining) {
        const { proof: finding } = event.remaining;
        entries.push(entry('Site finding', finding.note, finding.photo, finding.checklist));
      }
    } else if (event.type === 'failed') {
      submitted.delete(event.jobId);
      entries.push({ ...entry('Sent back by Inspector', event.reason, null, []), agency: 'Inspector' });
    }
  });
  return entries.sort((a, b) => a.order - b.order).map(({ agency, stage, day, note, photo, checklist }) =>
    ({ agency, stage, day, note, photo, checklist }));
}

export type DeskLinkedJob = Pick<PublicView['jobs'][number], 'id' | 'kind' | 'agency' | 'status'> & {
  waitReason: string | null;
};

export function buildDeskViews(project: ProjectSource, day: string, desk: Desk, jobId?: string) {
  const now = new Date();
  const roadWork = projectRoadWork(project.history);
  const state = projectState(project.history, projectionDay(project.history, day));
  const timeline = buildPublicView(project, day);
  const linkedJobs = timeline.jobs.length > 1 ? timeline.jobs.map(({ id, kind, agency, status, notice }): DeskLinkedJob => ({
    id, kind, agency, status,
    waitReason: status !== 'waiting' ? null : notice === 'Road type needed'
      ? 'The Inspector needs to confirm the road type before assigning this job.'
      : kind === 'road rebuilding' ? 'Road rebuilding waits for the earlier repairs and checks.'
        : 'This job waits for the earlier work to pass its check.',
  })) : undefined;
  const answers = project.report?.answers ?? { problem_type: state.problemType };
  const foundParts = [...new Set(project.history.flatMap(event => {
    if (event.type === 'site_check' || event.type === 'site_routed' || event.type === 'site_corrected') {
      return event.finding?.parts ?? (event.finding ? [event.finding.problemType] : []);
    }
    return event.type === 'passed' ? event.remaining?.parts ?? [] : [];
  }))];
  let earlier: ReturnType<typeof earlierFindings> | undefined;
  return state.jobs.filter(job => (!jobId || job.id === jobId) && visible(job, desk)).map(job => {
    const closure = desk !== 'inspector' ? activeRoadClosure(roadWork.get(job.id), now) : undefined;
    const observation = [...project.history].reverse().find(event => event.type === 'site_check' && event.jobId === job.id);
    const locate = desk === 'inspector' || (job.status !== 'waiting' && job.status !== 'done');
    const canReadEarlier = desk === 'inspector' ? job.status !== 'waiting'
      : ['offered', 'accepted', 'in_progress', 'sent_back', 'submitted'].includes(job.status);
    if (canReadEarlier) earlier ??= earlierFindings(project.history);
    return {
      earlier: canReadEarlier ? earlier : undefined,
      reportWords: canReadEarlier ? reportWords(project.report?.private_text ?? '') : undefined,
      projectId: project.id, sample: project.seed_key, road: state.road,
      location: point(locate ? project.report?.exact_pin ?? project.public_location : project.public_location),
      exactLocation: Boolean(locate && project.report?.exact_pin),
      reportPhoto: locate ? project.report?.photo_path ?? null : null,
      facts: confirmedFacts(project.history, job, answers),
      reason: routingReason(project.history, job, answers),
      staff: staffContact(job.staffId, desk),
      escalation: staffContact(staffById(job.staffId)?.reports_to ?? null, desk),
      history: timeline.history,
      wholeCheck: desk === 'inspector' && job.wholeCheckNeeded ? {
        words: reportWords(project.report?.private_text ?? ''), foundParts, jobs: timeline.jobs,
      } : undefined,
      job: {
        id: job.id, kind: job.kind, problemType: job.problemType, agency: job.agency, status: job.status,
        ownership: job.ownership, late: job.late, dueDay: job.dueDay, missingFact: job.missingFact,
        inspectionAgencies: job.inspectionAgencies.length ? [...job.inspectionAgencies]
          : job.roadOwnerNeeded ? ['MCD', 'PWD'] : job.agency ? [job.agency] : [],
        roadOwnerNeeded: job.roadOwnerNeeded, roadDigAnswerNeeded: job.roadDigAnswerNeeded,
        roadTypeNeededAtCheck: job.roadTypeNeededAtCheck, firstJob: job.dependsOn.length === 0,
        linked: state.linked, rulesVersion: state.rulesVersion,
        proposedParts: desk === 'inspector' && observation?.type === 'site_check' ? observation.finding?.parts : undefined,
      },
      ...(linkedJobs ? { linkedJobs } : {}),
      ...(closure ? { roadClosure: closure } : {}),
      ...jobEvidence(project.history, job, desk),
      actions: allowedActions(project.history, job, day, desk, state.linked),
    };
  });
}

export function nextPublicStep(history: ProjectHistory, day: string, requestId?: string) {
  const start = requestId === undefined ? 0 : history.findIndex(event => event.requestId === requestId);
  if (start < 0) return 'Project updated.';
  const end = history.findIndex((event, index) => index > start && Boolean(event.requestId));
  const events = history.slice(start, end < 0 ? history.length : end);
  const event = events[0];
  const state = projectState(history, projectionDay(history, day));
  const offered = [...events].reverse().find(item => item.type === 'offered');
  const next = offered && state.jobs.find(job => job.id === offered.jobId);
  if (offered && next) {
    if (event?.type === 'passed') return 'Check passed. Now offered: ' + next.kind + ' to ' + offered.agency + '.';
    if (event?.type === 'site_routed') return 'Site check saved. Job offered to ' + offered.agency + '.';
    if (event?.type === 'site_corrected') return 'Sent on automatically to ' + offered.agency + '.';
    return 'Now offered to ' + offered.agency + '.';
  }
  if (event?.type === 'passed') {
    return state.status === 'awaiting_citizen' ? 'Check passed. The citizen can now confirm the repair.' : 'Check passed.';
  }
  if (events.some(item => item.type === 'site_check')) return 'Site check by the inspector.';
  return state.status === 'confirmed_fixed' ? 'Citizen confirmed the repair.' : 'Project updated.';
}

export type CitizenView = ReturnType<typeof buildCitizenView>;
export type CitizenSummary = ReturnType<typeof buildCitizenSummary>;
export type DeskView = ReturnType<typeof buildDeskViews>[number];
export type PublicView = ReturnType<typeof buildPublicView>;
