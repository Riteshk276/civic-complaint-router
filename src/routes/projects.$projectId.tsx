import { createFileRoute, notFound } from '@tanstack/react-router';
import { validProjectId } from '../address';

export const Route = createFileRoute('/projects/$projectId')({
  beforeLoad: ({ params }) => { if (!validProjectId(params.projectId)) throw notFound(); },
  component: () => <h1>Project timeline</h1>,
});
