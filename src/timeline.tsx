import { dateLabel } from './demo-date';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { backend, type PrivateProject, type PublicProject } from './backend';
import { findAgency } from './domain/ownership';
import { projectState, publicProject, type ProjectHistory } from './domain/handover';
import { useDemo } from './frame';
import { departmentLabel, JobProgress, PrivatePhoto, ProjectProgress, ProofView } from './project-ui';
import { RemoteError, useCommand, useResource } from './remote';
import { Routing } from './report';
import { problemName } from './suggest';

export function Timeline({ id }: { id: string }) {
  const { role } = useDemo();
  return role === 'Public' ? <PublicPreview id={id} /> : <PrivateTimeline id={id} />;
}

function PublicPreview({ id }: { id: string }) {
  const view = useResource(id, () => backend.preview(id));
  if (view.loading) return <p role="status">Loading public timeline…</p>;
  if (view.error) return <RemoteError error={view.error} retry={view.reload} />;
  return view.data ? <PublicTimeline project={view.data} /> : <ProjectMissing />;
}

export function Shared({ token }: { token: string }) {
  const view = useResource(token, () => backend.shared(token));
  if (view.loading) return <p role="status">Loading shared project…</p>;
  if (!view.data) return <><h1>Shared project</h1><RemoteError error={view.error} retry={view.reload} fresh={false} /></>;
  return <PublicTimeline project={view.data} />;
}

function PublicTimeline({ project }: { project: PublicProject }) {
  return <section className="stack">
    <div><p className="small muted">Public project · Read only</p><h1>{problemName(project.problemType)}</h1><p>{project.road}</p>
      {project.location && <p className="small muted">Approximate location · {project.location.lat}, {project.location.lon}</p>}
    </div>
    <ProjectProgress project={project} />
    <Jobs project={project} />
    <History project={project} />
  </section>;
}

function ProjectMissing() {
  return <section><h1>Project not found</h1><p>This project is unavailable in your demo visit.</p><Link to="/projects">Back to Projects</Link></section>;
}

function PrivateTimeline({ id }: { id: string }) {
  const { day, role } = useDemo();
  const result = useResource(id, () => backend.project(id));
  if (result.loading) return <p role="status">Loading project timeline…</p>;
  if (result.error) return <RemoteError error={result.error} retry={result.reload} />;
  if (!result.data) return <ProjectMissing />;
  const project = result.data;
  const state = projectState(project.history, day);
  const view = { ...publicProject(project.history, day), location: project.public_location };
  return <section className="stack">
    <div><p className="small muted">{project.seed_key ? project.seed_key + ' · Sample project' : 'Project timeline'}</p>
      <h1>{problemName(state.problemType)}</h1><p>{project.road}</p></div>
    <ProjectProgress project={view} />
    {state.status === 'awaiting_citizen' && role === 'Citizen' &&
      <CitizenCheck key={id} project={project} day={day} reload={result.reload} />}
    {project.report && <details className="card">
      <summary>Original report</summary>
      {project.report.private_text && <p>{project.report.private_text}</p>}
      {project.report.photo_path && <PrivatePhoto path={project.report.photo_path} alt="Photo attached to the original report" />}
      <Routing routing={findAgency(project.report.answers)} />
    </details>}
    <Jobs project={view} />
    <History project={view} history={project.history} seed={Boolean(project.seed_key)} />
    <SharePanel key={id} id={id} initial={project.share_token} problem={problemName(state.problemType)} />
  </section>;
}

function Jobs({ project }: { project: PublicProject }) {
  if (!project.jobs.length) return null;
  return <section className="stack"><h2>Jobs</h2>{project.jobs.map(job => <article className="card" key={job.id}>
    <h3 className="capitalize">{job.kind}</h3><JobProgress job={job} />
  </article>)}</section>;
}

function History({ project, history, seed = false }: { project: PublicProject; history?: ProjectHistory; seed?: boolean }) {
  return <section><h2>History</h2><ol className="history">
    {project.history.map((event, index) => {
      const full = history?.[index];
      const move = full?.type === 'transferred'
        ? [full.fromAgency, full.jobs.find(job => job.id === full.jobId)?.agency].filter(Boolean).join(' → ')
        : null;
      const reason = full && 'reason' in full ? full.reason : event.reason;
      const finding = full && 'finding' in full ? full.finding : undefined;
      const job = project.jobs.find(item => item.id === event.jobId);
      return <li key={index}><p className="small muted">
        <time dateTime={event.day}>{dateLabel(event.day)}</time>{event.agency && ' · ' + event.agency}
        {event.subDepartment && ' · ' + departmentLabel(event.subDepartment)}{event.post && ' · ' + event.post}
      </p><strong>{move ? 'Job moved · ' + move : event.label}</strong>
        {job && <p className="capitalize">{job.kind}</p>}
        {reason && <p>Reason · {reason}</p>}
        {finding && <details><summary>Private site evidence</summary>
          <p>{problemName(finding.problemType)}</p><ProofView proof={finding.proof} seed={seed} />
        </details>}
      </li>;
    })}
  </ol></section>;
}

function CitizenCheck({ project, day, reload }: { project: PrivateProject; day: string; reload: () => void }) {
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const action = useCommand<Awaited<ReturnType<typeof backend.action>>>();
  const state = projectState(project.history, day);
  function save(type: 'fixed' | 'not_fixed') {
    void action.run(id => backend.action(project.id, day, {
      id, type, actor: 'Citizen', ...(type === 'not_fixed' ? { reason, reasonCode: 'problem_remains' as const } : {}),
    }), reload);
  }
  return <section className="card stack">
    <div><h2>Has it been fixed?</h2><p>All work passed inspection. Look at the proof before you respond.</p></div>
    {state.jobs.map(job => job.proof && <article key={job.id}>
      <h3 className="capitalize">{job.kind}</h3><ProofView proof={job.proof} seed={Boolean(project.seed_key)} />
    </article>)}
    <RemoteError error={action.error} onFresh={reload} />
    {declining ? <form className="stack" onSubmit={event => { event.preventDefault(); if (reason.trim()) save('not_fixed'); }}>
      <label>Why is it still a problem?<textarea required maxLength={2000} value={reason} disabled={action.busy}
        onChange={event => { action.clear(); setReason(event.target.value); }} /></label>
      <div className="actions">
        <button type="submit" disabled={!reason.trim() || action.busy}>Send Not fixed</button>
        <button type="button" className="quiet" disabled={action.busy} onClick={() => { action.clear(); setDeclining(false); }}>Cancel</button>
      </div>
    </form> : <div className="actions">
      <button type="button" disabled={action.busy} onClick={() => save('fixed')}>{action.busy ? 'Saving…' : 'Fixed'}</button>
      <button type="button" className="quiet" disabled={action.busy} onClick={() => { action.clear(); setDeclining(true); }}>Not fixed</button>
    </div>}
  </section>;
}

function SharePanel({ id, initial, problem }: { id: string; initial: string | null; problem: string }) {
  const [token, setToken] = useState(initial);
  const [copied, setCopied] = useState('');
  const action = useCommand<{ token: string }>();
  const url = token ? new URL('/shared/' + token, window.location.origin).href : null;
  return <section className="card stack">
    <div><h2>Share</h2><p>Anyone with the link can read the public timeline. Shared links use the real date in Delhi.</p></div>
    <RemoteError error={action.error} />
    {token && url ? <>
      <label>Read-only link<input readOnly value={url} onFocus={event => event.target.select()} /></label>
      <div className="actions">
        <button type="button" className="quiet" onClick={async () => {
          try { await navigator.clipboard.writeText(url); setCopied('Link copied.'); }
          catch { setCopied('Select the link above to copy it.'); }
        }}>Copy link</button>
        <Link to="/shared/$token" params={{ token }}>Open shared page</Link>
        <a className="button quiet" href={'https://wa.me/?text=' + encodeURIComponent(problem + ' · Delhi demo\n' + url)}
          target="_blank" rel="noopener noreferrer">WhatsApp</a>
      </div>
      {copied && <p role="status">{copied}</p>}
    </> : <button type="button" disabled={action.busy}
      onClick={() => void action.run(() => backend.share(id), result => setToken(result.token))}>Create share link</button>}
  </section>;
}
