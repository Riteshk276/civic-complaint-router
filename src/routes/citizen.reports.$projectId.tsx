import { createFileRoute, notFound } from '@tanstack/react-router';
import { validProjectId } from '../address';
import { requireCitizen } from '../demo-side';
import { Timeline } from '../timeline';

export const Route = createFileRoute('/citizen/reports/$projectId')({
  beforeLoad: ({ params }) => { if (!validProjectId(params.projectId)) throw notFound(); requireCitizen(); },
  component: ProjectRoute,
});

function ProjectRoute() {
  const { projectId } = Route.useParams();
  return <Timeline key={projectId} id={projectId} />;
}
