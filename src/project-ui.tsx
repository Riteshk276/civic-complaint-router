import { useState } from 'react';
import { backend, type ProjectState, type PublicProject } from './backend';
import samplePicture from './assets/sample-proof.png';
import { dateLabel } from './demo-date';
import { RemoteError, useResource } from './remote';

export const jobLabels: Record<ProjectState['jobs'][number]['status'], string> = {
  waiting: 'Waiting', offered: 'Offered', accepted: 'Accepted', in_progress: 'In progress',
  submitted: 'Waiting for a check', sent_back: 'Sent back', done: 'Check passed', joint_inspection: 'Joint inspection',
  site_check: 'Site check by the inspector',
};
export type Job = ProjectState['jobs'][number];

export const departmentLabel = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export function JobProgress({ job }: { job: PublicProject['jobs'][number] }) {
  return <>
    <p><strong>{jobLabels[job.status]}</strong>{job.late && ' · Late'}{job.dueDay && ' · Due ' + dateLabel(job.dueDay)}</p>
    {job.agency && <p>{job.agency}{job.ownership === 'not_confirmed' && ' · Ownership unconfirmed'}</p>}
    {job.inspectionAgencies.length > 0 && job.status === 'joint_inspection' &&
      <p>Joint inspection with {job.inspectionAgencies.join(' and ')}</p>}
    {job.status === 'site_check' && <p>Possible agencies · {job.inspectionAgencies.join(' and ')}</p>}
    {job.notice && <p>{job.notice}</p>}
    {job.owner && <p>{departmentLabel(job.owner.subDepartment)} · {job.owner.post}</p>}
    {job.escalatedTo && <p>Escalates to {job.escalatedTo.agency} · {job.escalatedTo.post}</p>}
  </>;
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
  const owner = citizen ? 'Citizen' : owners.join(', ') || (project.status === 'open' ? 'Waiting for an inspector' : 'No active job');
  return { owner, next: current.some(job => job.status === 'site_check') ? 'Agency after the site check' : next.join(', ') || (owners.length ? 'Citizen after all checks pass' : 'No next handover'), late };
}

export function ProjectProgress({ project }: { project: PublicProject }) {
  const { owner, next, late } = projectProgress(project);
  return <section className={'card ' + (project.status === 'confirmed_fixed' ? 'confirmed' : project.status === 'closed_unconfirmed' ? 'unconfirmed' : '')}>
    <h2>{project.statusLabel}</h2>
    {project.status === 'closed_unconfirmed' && <p>The citizen response window ended.</p>}
    <dl className="facts">
      <div><dt>Who has it now</dt><dd>{owner}</dd></div>
      <div><dt>Who is next</dt><dd>{next}</dd></div>
      <div><dt>Late jobs</dt><dd>{late.length ? late.map(job => job.kind + (job.agency ? ' · ' + job.agency : '')).join(', ') : 'None'}</dd></div>
    </dl>
    {project.roadReopened && <p>Road reopened after the check.</p>}
  </section>;
}

export function ProofView({ proof, seed }: { proof: NonNullable<Job['proof']>; seed: boolean }) {
  return <div className="stack proof">
    <p>{proof.note}</p>
    <ul>{proof.checklist.map((item, index) => <li key={index}>{item}</li>)}</ul>
    {seed && proof.photo === 'sample-placeholder'
      ? <figure><img className="photo" src={samplePicture} alt="Fictional illustration of a finished road repair" /><figcaption>Fictional sample proof</figcaption></figure>
      : <PrivatePhoto path={proof.photo} alt="Completion proof photo" />}
  </div>;
}

export function PrivatePhoto({ path, alt }: { path: string; alt: string }) {
  const photo = useResource(path, () => backend.photo(path));
  const [failed, setFailed] = useState(false);
  return <>
    {photo.loading && <p role="status">Loading private photo…</p>}
    <RemoteError error={photo.error} retry={photo.reload} />
    {photo.data && <img className="photo" src={photo.data} alt={alt} onError={() => setFailed(true)} />}
    {failed && <button type="button" className="quiet" onClick={() => { setFailed(false); photo.reload(); }}>Reload photo</button>}
  </>;
}
