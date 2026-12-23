import { createFileRoute, notFound } from '@tanstack/react-router';
import { validProjectId } from '../address';
import { Timeline } from '../timeline';

export const Route = createFileRoute('/projects/$projectId')({
  beforeLoad: ({ params }) => { if (!validProjectId(params.projectId)) throw notFound(); },
  component: ProjectRoute,
});

function ProjectRoute() {
  const { projectId } = Route.useParams();
  return <Timeline key={projectId} id={projectId} />;
}
