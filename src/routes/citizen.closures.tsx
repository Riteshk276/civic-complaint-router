import { createFileRoute, notFound } from '@tanstack/react-router';

export const Route = createFileRoute('/citizen/closures')({
  beforeLoad: () => { throw notFound(); },
});
