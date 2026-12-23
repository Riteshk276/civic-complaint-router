import { createFileRoute, Link } from '@tanstack/react-router';
import { backend } from '../backend';
import { useDemo } from '../frame';
import { RemoteError, useResource } from '../remote';

function Projects() {
  const { role, resetVersion } = useDemo();
  const projects = useResource(String(resetVersion), backend.list);
  return <section className="stack">
    <div><h1>Projects</h1><p>{role === 'Public' ? 'Choose a project to see its public timeline.' : 'Your demo reports and eight sample projects.'}</p></div>
    {projects.loading && <p role="status">Loading projects…</p>}
    <RemoteError error={projects.error} retry={projects.reload} />
    {projects.data?.map(project => <article className="card" key={project.id}>
      {role !== 'Public' && project.seed_key && <p className="small muted">{project.seed_key} · Sample</p>}
      <h2><Link to="/projects/$projectId" params={{ projectId: project.id }}>{project.road}</Link></h2>
    </article>)}
  </section>;
}

export const Route = createFileRoute('/projects/')({ component: Projects });
