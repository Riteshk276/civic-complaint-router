import { createFileRoute, Link } from '@tanstack/react-router';
import { backend } from '../backend';
import { requireCitizen } from '../demo-side';
import type { CitizenSummary } from '../domain/side-views';
import { citizenUnassignedReason, projectProgress, reportStatusLabel, unresolvedReason } from '../project-ui';
import { problemName } from '../suggest';
import { useDemo } from '../frame';
import { LoadingState, RemoteError, useResource } from '../remote';

function Projects() {
  const { day, resetVersion } = useDemo();
  const projects = useResource(day + resetVersion, () => backend.reports(day));
  return <section className="stack">
    <div><h1>My reports</h1><p>Your demo reports and eight sample projects.</p></div>
    {projects.loading && <LoadingState>Loading projects…</LoadingState>}
    <RemoteError error={projects.error} retry={projects.reload} />
    {projects.data?.length === 0 && <section className="card page-state">
      <h2>No reports yet</h2><p>Start with a street problem you want to report.</p>
      <Link className="button" to="/citizen">Report</Link>
    </section>}
    {!!projects.data?.length && <div className="work-groups report-groups" data-groups>
      <ReportGroup title="In progress" projects={projects.data.filter(item => ['open', 'awaiting_citizen'].includes(item.timeline.status))} />
      <ReportGroup title="Not assigned" projects={projects.data.filter(item => item.timeline.status === 'unresolved')} />
      <ReportGroup title="Finished" projects={projects.data.filter(item => ['confirmed_fixed', 'closed_unconfirmed'].includes(item.timeline.status))} />
    </div>}
  </section>;
}

function ReportGroup({ title, projects }: { title: string; projects: CitizenSummary[] }) {
  const reports = (items: CitizenSummary[]) => items.map(project => <ReportCard key={project.id} project={project} />);
  return <section className="work-group stack" aria-label={title}>
    <h2>{title} <span className="count">{projects.length}</span></h2>
    <div className="report-cards">{reports(projects.slice(0, 3))}</div>
    {projects.length > 3 && <details className="more-group"><summary><span className="when-closed">See all</span><span className="when-open">Show less</span></summary><div className="report-cards">{reports(projects.slice(3))}</div></details>}
    {projects.length === 0 && <p className="small muted">No {title === 'Finished' ? 'finished' : title === 'Not assigned' ? 'unassigned' : 'open'} reports yet.</p>}
  </section>;
}

function ReportCard({ project }: { project: CitizenSummary }) {
  const view = project.timeline;
  const { owner, late } = projectProgress(view);
  const waiting = view.jobs.filter(job => job.status === 'waiting');
  return <article className="card report-card">
    {project.sample && <p className="small muted">{project.sample} · Sample</p>}
    <h2>{problemName(view.problemType)}</h2>
    <Link className="target-link" to="/citizen/reports/$projectId" params={{ projectId: project.id }}>{view.road}</Link>
    <dl className="facts">
      <div><dt>Who has it now</dt><dd>{owner === 'Finished' || owner === 'No agency assigned' ? owner : 'With ' + owner}</dd></div>
      {waiting.length > 0 && <div><dt>After the check</dt><dd>{[...new Set(waiting.map(job => job.agency ?? 'Road owner to be identified'))].join(', ')}</dd></div>}
      <div><dt>Status</dt><dd><span className={late.length ? 'status-tag late' : 'status-tag'}>
        {view.status === 'awaiting_citizen' ? 'Check the repair' : reportStatusLabel(view)}{late.length > 0 && ' · Late'}
      </span></dd></div>
    </dl>
    {view.status === 'unresolved' && <UnassignedReason id={project.id} />}
  </article>;
}

function UnassignedReason({ id }: { id: string }) {
  const { day } = useDemo();
  const detail = useResource(id + day, () => backend.project(id, day));
  return <p>{detail.data ? citizenUnassignedReason(detail.data) : unresolvedReason}</p>;
}

export const Route = createFileRoute('/citizen/reports/')({ beforeLoad: requireCitizen, component: Projects });
