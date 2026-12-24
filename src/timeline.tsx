import { dateLabel } from './demo-date';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { backend, type PublicProject } from './backend';
import type { CitizenView } from './domain/side-views';
import { useDemo } from './frame';
import { departmentLabel, JobProgress, ProjectProgress, ProofView } from './project-ui';
import { RemoteError, useCommand, useResource } from './remote';
import { Routing } from './report';
import { problemName } from './suggest';

export function Timeline({ id }: { id: string }) {
  return <PrivateTimeline id={id} />;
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
  return <section><h1>Project not found</h1><p>This project is unavailable in your demo visit.</p><Link to="/citizen/reports">Back to My reports</Link></section>;
}

function PrivateTimeline({ id }: { id: string }) {
  const { day } = useDemo();
  const result = useResource(id + day, () => backend.project(id, day));
  if (result.loading) return <p role="status">Loading project timeline…</p>;
  if (result.error) return <RemoteError error={result.error} retry={result.reload} />;
  if (!result.data) return <ProjectMissing />;
  const project = result.data;
  const view = project.timeline;
  return <section className="stack">
    <div><p className="small muted">{project.sample ? project.sample + ' · Sample project' : 'Project timeline'}</p>
      <h1>{problemName(view.problemType)}</h1><p>{view.road}</p></div>
    <ProjectProgress project={view} />
    {view.status === 'awaiting_citizen' && <CitizenCheck key={id} project={project} day={day} reload={result.reload} />}
    {view.status !== 'awaiting_citizen' && project.passedProof.length > 0 && <details className="card">
      <summary>Checked work</summary><CheckedProof project={project} />
    </details>}
    {project.report && <details className="card">
      <summary>Original report</summary>
      {project.report.text && <p>{project.report.text}</p>}
      {project.report.pin && <p>Confirmed pin · {project.report.pin.lat}, {project.report.pin.lon}
        {' '}<a href={`https://www.openstreetmap.org/?mlat=${project.report.pin.lat}&mlon=${project.report.pin.lon}#map=18/${project.report.pin.lat}/${project.report.pin.lon}`}
          target="_blank" rel="noreferrer">Open map</a></p>}
      {project.report.photo && <img className="photo" src={project.report.photo} alt="Photo attached to the original report" />}
      {project.report.answers && <ReportAnswers answers={project.report.answers} />}
      {project.routing && <Routing routing={project.routing} />}
    </details>}
    <Jobs project={view} />
    <History project={view} />
    <SharePanel key={id} id={id} initial={project.shareToken} problem={problemName(view.problemType)} />
  </section>;
}

function ReportAnswers({ answers }: { answers: NonNullable<NonNullable<CitizenView['report']>['answers']> }) {
  const facts = [
    ['Area', answers.area],
    ['Kind of road', answers.follow_up?.road_type ?? answers.road_type],
    ['Water source', answers.follow_up?.water_source ?? answers.water_source],
    ['Who cleaned the drain', answers.follow_up?.cleaned_by ?? answers.cleaned_by],
    ['Agency named on a sign or record', answers.follow_up?.agency ?? answers.sign_agency],
    ['Cover shape', answers.cover_shape],
  ];
  return <dl className="facts">{facts.map(([label, value]) => typeof value === 'string' && value
    ? <div key={String(label)}><dt>{String(label)}</dt><dd>{value}</dd></div> : null)}</dl>;
}

function CheckedProof({ project }: { project: CitizenView }) {
  return project.passedProof.map(proof => <article key={proof.jobId}>
    <h3 className="capitalize">{proof.kind}</h3><ProofView proof={proof} />
  </article>);
}

function Jobs({ project }: { project: PublicProject }) {
  if (!project.jobs.length) return null;
  return <section className="stack"><h2>Jobs</h2>{project.jobs.map(job => <article className="card" key={job.id}>
    <h3 className="capitalize">{job.kind}</h3><JobProgress job={job} />
  </article>)}</section>;
}

export function PublicHistory({ events, jobs }: { events: PublicProject['history']; jobs?: PublicProject['jobs'] }) {
  return <section><h2>History</h2><ol className="history">
    {events.map((event, index) => {
      const job = jobs?.find(item => item.id === event.jobId);
      return <li key={index}><p className="small muted">
        <time dateTime={event.day}>{dateLabel(event.day)}</time>{event.agency && ' · ' + event.agency}
        {event.subDepartment && ' · ' + departmentLabel(event.subDepartment)}{event.post && ' · ' + event.post}
      </p><strong>{event.label}</strong>
        {job && <p className="capitalize">{job.kind}</p>}
        {event.reason && <p>Reason · {event.reason}</p>}
      </li>;
    })}
  </ol></section>;
}

function History({ project }: { project: PublicProject }) {
  return <PublicHistory events={project.history} jobs={project.jobs} />;
}

function CitizenCheck({ project, day, reload }: { project: CitizenView; day: string; reload: () => void }) {
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const action = useCommand<Awaited<ReturnType<typeof backend.action>>>();
  function save(type: 'fixed' | 'not_fixed') {
    void action.run(id => backend.action(project.id, day, {
      id, type, actor: 'Citizen', ...(type === 'not_fixed' ? { reason, reasonCode: 'problem_remains' as const } : {}),
    }), reload);
  }
  return <section className="card stack">
    <div><h2>Has it been fixed?</h2><p>All work passed inspection. Look at the proof before you respond.</p></div>
    <CheckedProof project={project} />
    <RemoteError error={action.error} onFresh={reload} />
    {declining ? <form className="stack" onSubmit={event => { event.preventDefault(); if (reason.trim()) save('not_fixed'); }}>
      <p>The Inspector and the agency doing the remaining work can see your reason. Please leave out names and phone numbers.</p>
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
