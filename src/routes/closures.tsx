import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/closures')({
  beforeLoad: () => { throw redirect({ to: '/citizen/closures', replace: true }); },
});
