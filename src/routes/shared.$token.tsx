import { createFileRoute, notFound } from '@tanstack/react-router';
import { validShareToken } from '../address';

export const Route = createFileRoute('/shared/$token')({
  beforeLoad: ({ params }) => { if (!validShareToken(params.token)) throw notFound(); },
  component: () => <h1>Shared project</h1>,
});
