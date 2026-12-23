import { createFileRoute, Link } from '@tanstack/react-router';
import { backend } from '../backend';
import { todayInDelhi } from '../demo-date';
import { publicProject } from '../domain/handover';
import { projectProgress } from '../project-ui';
import { problemName } from '../suggest';
import { useDemo } from '../frame';
import { RemoteError, useResource } from '../remote';

function Projects() {
  const { day, role, resetVersion } = useDemo();
  const projects = useResource(String(resetVersion), backend.listWithHistory);
  return <section className="stack">
    <div><h1>Projects</h1><p>{role === 'Public' ? 'Choose a project to see its public timeline.' : 'Your demo reports and eight sample projects.'}</p></div>
    {projects.loading && <p role="status">Loading projects…</p>}
    <RemoteError error={projects.error} retry={projects.reload} />
    {projects.data?.map(project => {
      const baseDay = role === 'Public' ? todayInDelhi() : day;
      const lastDay = project.history.at(-1)!.day;
      const view = publicProject(project.history, lastDay > baseDay ? lastDay : baseDay);
      const { owner, late } = projectProgress(view);
      return <article className="card" key={project.id}>
        {role !== 'Public' && project.seed_key && <p className="small muted">{project.seed_key} · Sample</p>}
        <h2>{problemName(view.problemType)}</h2>
        <p><Link to="/projects/$projectId" params={{ projectId: project.id }}>{project.road}</Link></p>
        <p><strong>{view.statusLabel}</strong>{late.length > 0 && ' · Late'}</p>
        <p>With {owner}</p>
      </article>;
    })}

  </section>;
}

export const Route = createFileRoute('/projects/')({ component: Projects });
