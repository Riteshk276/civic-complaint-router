import { createFileRoute, notFound } from '@tanstack/react-router';

export const Route = createFileRoute('/agency/$desk/closures')({
  beforeLoad: () => { throw notFound(); },
});
