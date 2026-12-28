import { useEffect, useState } from 'react';
import type { RoadClosure } from './domain/road-status';
import type { PublicProject } from './backend';
import type { CitizenView } from './domain/side-views';
import knowledge from '../data/sorting-knowledge.json';
import samplePicture from './assets/sample-proof.png';
import type { DeskLinkedJob } from './domain/side-views';
import { dateLabel } from './demo-date';

export const jobLabels: Record<PublicProject['jobs'][number]['status'], string> = {
  waiting: 'Waiting', offered: 'Offered', accepted: 'Accepted', in_progress: 'In progress',
  submitted: 'Waiting for a check', sent_back: 'Sent back', done: 'Check passed', joint_inspection: 'Joint inspection',
  site_check: 'Site check by the inspector',
};

export const departmentLabel = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

type PublicJob = PublicProject['jobs'][number];
type JobStatus = PublicJob['status'];

export function currentJobHolder(job: Pick<PublicJob, 'status' | 'agency'>) {
  if (job.status === 'waiting') return 'Waiting for handover';
  if (job.status === 'done') return 'Work checked';
  if (['submitted', 'joint_inspection', 'site_check'].includes(job.status)) return 'Inspector';
  return job.agency ?? 'Not assigned';
}

export function JobFacts({ job, holder }: {
  job: Pick<PublicJob, 'agency' | 'status' | 'late' | 'dueDay'>; holder?: string;
}) {
  return <dl className="facts job-facts">
    <div><dt>Agency</dt><dd>{job.agency ?? 'Not assigned'}</dd></div>
    <div><dt>Who has it now</dt><dd>{holder ?? currentJobHolder(job)}</dd></div>
    <div><dt>Status</dt><dd><span className={job.late ? 'status-tag late' : 'status-tag'}>
      {jobLabels[job.status]}{job.late && ' · Late'}
    </span>{job.dueDay && <span className="due small">Due {dateLabel(job.dueDay)}</span>}</dd></div>
  </dl>;
}

export function JobProgress({ job }: { job: PublicJob }) {
  return <>
    <JobFacts job={job} />
    {job.ownership === 'not_confirmed' && <p>Ownership unconfirmed</p>}
    {job.inspectionAgencies.length > 0 && job.status === 'joint_inspection' &&
      <p>Joint inspection with {job.inspectionAgencies.join(' and ')}</p>}
    {job.status === 'site_check' && job.inspectionAgencies.length > 0 &&
      <p>Possible agencies · {job.inspectionAgencies.join(' and ')}</p>}
    {job.notice && <p>{job.notice}</p>}
    {job.owner && <p className="small muted">{departmentLabel(job.owner.subDepartment)} · {job.owner.post}</p>}
    {job.escalatedTo && <p>Escalates to {job.escalatedTo.agency} · {job.escalatedTo.post}</p>}
  </>;
}

export function RepairBridge({ jobs }: { jobs: readonly PublicJob[] }) {
  if (jobs.length === 0) return null;
  return <section className="stack repair-bridge" aria-label={jobs.length > 1 ? 'Repair bridge' : 'Jobs'}>
    <div><h2>{jobs.length > 1 ? 'Repair bridge' : 'Job'}</h2>
      {jobs.length > 1 && <p className="small muted">One report, linked jobs.</p>}
    </div>
    <ol className={jobs.length > 1 ? 'bridge-steps linked' : 'bridge-steps'}>
      {jobs.map((job, index) => <li className="card" key={job.id}>
        {jobs.length > 1 && <p className="bridge-step small">Job {index + 1} · {bridgeState(job.status)}</p>}
        <h3 className="capitalize">{job.kind}</h3>
        <JobProgress job={job} />
        {job.status === 'waiting' && <p className="small">{job.kind === 'road rebuilding'
          ? 'Road rebuilding waits for the earlier repairs and checks.'
          : 'This job waits for the earlier work to pass its check.'}</p>}
      </li>)}
    </ol>
  </section>;
}

function bridgeState(status: JobStatus) {
  if (status === 'done') return 'Checked';
  if (status === 'waiting') return 'Next';
  return 'Now';
}

export function DeskBridge({ jobs, compact = false }: { jobs?: readonly DeskLinkedJob[]; compact?: boolean }) {
  if (!jobs?.length) return null;
  return <section className={compact ? 'desk-bridge compact' : 'desk-bridge'} aria-label="Repair bridge">
    <p className="small bridge-step">Repair bridge</p>
    <ol>
      {jobs.map(job => <li key={job.id}>
        <strong>{bridgeState(job.status)} · {job.agency ?? 'Not assigned'}</strong>
        <p className="small capitalize">{job.kind}{!compact && ' · ' + (job.status === 'submitted' ? 'Proof check' : jobLabels[job.status])}</p>
        {currentJobHolder(job) === 'Inspector' && <p className="small">With the Inspector</p>}
        {job.waitReason && <p className="small">{job.waitReason}</p>}
      </li>)}
    </ol>
  </section>;
}

export const reportStatusLabel = (project: Pick<PublicProject, 'status' | 'statusLabel'>) =>
  project.status === 'unresolved' ? 'Not assigned' : project.statusLabel;

export const noPinReason = 'Without a pin, no agency can handle this report. Set a pin before saving; you cannot add one later.';
export const savedNoPinReason = 'This report has no pin, so no agency can handle it. You can make a new report with a pin.';
export const outsideReason = 'This place is outside the Delhi demo. No agency will receive this report.';
export const notHandledReason = 'This demo does not handle this kind of problem yet.';
export function privateUnassignedReason(type: unknown, hasPin: boolean, outside: boolean, saved = false) {
  if (outside) return outsideReason;
  if (typeof type === 'string' && Object.hasOwn(knowledge.notHandled, type)) return notHandledReason;
  if (!hasPin) return saved ? savedNoPinReason : noPinReason;
  return unresolvedReason;
}
export function citizenUnassignedReason(view: CitizenView) {
  if (!view.report) return unresolvedReason;
  return privateUnassignedReason(view.report.answers?.problem_type, Boolean(view.report.pin),
    view.report.answers?.coverage === 'outside' || view.routing?.disposition === 'outside_coverage', true);
}

export const unresolvedReason = 'No agency can handle this report because its location or problem is outside this demo, or there is not enough information to route it.';

export function reportNextStep(project: PublicProject, fallback: string) {
  if (project.status === 'unresolved') return unresolvedReason;
  if (project.status === 'awaiting_citizen') return 'You can check the proof and tell us if the problem is fixed.';
  const active = project.jobs.find(job => job.status !== 'done' && job.status !== 'waiting');
  if (!active) return fallback === 'Project updated.' ? 'You can follow this report in My reports.' : fallback;
  if (active.status === 'site_check' || active.status === 'joint_inspection') return 'The Inspector will check the site before an agency is assigned.';
  if (active.status === 'submitted') return 'The Inspector checks the proof before the next step.';
  if (active.status === 'offered' && active.agency) return active.agency + ' can accept the job and record what it finds.';
  return 'The crew records its work and submits proof for the Inspector.';
}

export function projectProgress(project: Omit<PublicProject, 'location'>) {
  const current = project.jobs.filter(job => job.status !== 'done' && job.status !== 'waiting');
  const waiting = project.jobs.filter(job => job.status === 'waiting');
  const owners = [...new Set(current.map(job =>
    ['submitted', 'joint_inspection', 'site_check'].includes(job.status) ? 'Inspector' : job.agency ?? 'Unassigned'))];
  const next = current.some(job => !['submitted', 'joint_inspection', 'site_check'].includes(job.status))
    ? ['Inspector']
    : [...new Set(waiting.map(job => job.agency ?? 'Road owner to be identified'))];
  const citizen = project.status === 'awaiting_citizen';
  const late = project.jobs.filter(job => job.late);
  const owner = citizen ? 'Citizen' : owners.join(', ') || (project.status === 'unresolved' ? 'No agency assigned' : project.status === 'open' ? 'Waiting for an inspector' : 'Finished');
  return { owner, next: current.some(job => job.status === 'site_check') ? 'Agency after the site check' : next.join(', ') || (owners.length ? 'Citizen after all checks pass' : 'No next handover'), late };
}

function RoadStatusValue({ closures }: { closures: readonly RoadClosure[] }) {
  const [now, setNow] = useState(Date.now);
  const active = closures.filter(closure => Date.parse(closure.endsAt) > now)
    .sort((a, b) => Number(b.status === 'closed') - Number(a.status === 'closed') || Date.parse(b.endsAt) - Date.parse(a.endsAt));
  const nextEnd = Math.min(...active.map(closure => Date.parse(closure.endsAt)));
  useEffect(() => {
    if (!Number.isFinite(nextEnd)) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(0, Math.min(2_147_483_647, nextEnd - Date.now())));
    return () => window.clearTimeout(timer);
  }, [nextEnd, now]);

  const closure = active[0];
  if (!closure) return null;
  const end = new Date(closure.endsAt);
  const timeZone = 'Asia/Kolkata';
  const date = new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'short' }).format(end);
  const time = new Intl.DateTimeFormat('en-US', {
    timeZone, hour: 'numeric', minute: end.getUTCMinutes() === 30 ? undefined : '2-digit', hour12: true,
  }).format(end);
  return <div><dt>Road</dt><dd>{closure.status === 'closed' ? 'Closed' : 'Partly closed'} until {date}, {time}</dd></div>;
}

export function ProjectProgress({ project, reason = unresolvedReason }: { project: PublicProject; reason?: string }) {
  const { owner, next, late } = projectProgress(project);
  return <section className={'card project-progress ' + (project.status === 'confirmed_fixed' ? 'confirmed' : project.status === 'closed_unconfirmed' ? 'unconfirmed' : '')}>
    <h2>{reportStatusLabel(project)}</h2>
    {project.status === 'closed_unconfirmed' && <p>The citizen response window ended.</p>}
    {project.status === 'unresolved' && <p>{reason}</p>}
    <dl className="facts">
      <div><dt>Who has it now</dt><dd>{owner}</dd></div>
      <div><dt>Who is next</dt><dd>{next}</dd></div>
      {project.roadClosures && <RoadStatusValue closures={project.roadClosures} />}
      {late.length > 0 && <div><dt>Late jobs</dt><dd>{late.map(job => job.kind + (job.agency ? ' · ' + job.agency : '')).join(', ')}</dd></div>}
    </dl>
  </section>;
}

export function ProofView({ proof }: { proof: { note?: string; photo: string | null; checklist: readonly string[] } }) {
  return <div className="stack proof">
    {proof.note && <p>{proof.note}</p>}
    <ul>{proof.checklist.map((item, index) => <li key={index}>{item}</li>)}</ul>
    {proof.photo === 'sample-placeholder'
      ? <figure><img className="photo" src={samplePicture} alt="Fictional illustration of a finished road repair" /><figcaption>Fictional sample proof</figcaption></figure>
      : proof.photo && <img className="photo" src={proof.photo} alt="Completion proof photo" />}
  </div>;
}
