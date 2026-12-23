import { createFileRoute, Link } from '@tanstack/react-router';
import { backend } from '../backend';
import { requireCitizen } from '../demo-side';
import { publicProject } from '../domain/handover';
import { projectProgress } from '../project-ui';
import { problemName } from '../suggest';
import { useDemo } from '../frame';
import { RemoteError, useResource } from '../remote';

function Projects() {
  const { day, resetVersion } = useDemo();
  const projects = useResource(String(resetVersion), backend.listWithHistory);
  return <section className="stack">
    <div><h1>My reports</h1><p>Your demo reports and eight sample projects.</p></div>
    {projects.loading && <p role="status">Loading projects…</p>}
    <RemoteError error={projects.error} retry={projects.reload} />
    {projects.data?.map(project => {
      const lastDay = project.history.at(-1)!.day;
      const view = publicProject(project.history, lastDay > day ? lastDay : day);
      const { owner, late } = projectProgress(view);
      return <article className="card" key={project.id}>
        {project.seed_key && <p className="small muted">{project.seed_key} · Sample</p>}
        <h2>{problemName(view.problemType)}</h2>
        <p><Link to="/citizen/reports/$projectId" params={{ projectId: project.id }}>{project.road}</Link></p>
        <p><strong>{view.statusLabel}</strong>{late.length > 0 && ' · Late'}</p>
        <p>With {owner}</p>
      </article>;
    })}

  </section>;
}

export const Route = createFileRoute('/citizen/reports/')({ beforeLoad: requireCitizen, component: Projects });
