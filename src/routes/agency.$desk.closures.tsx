import { createFileRoute } from '@tanstack/react-router';
import { requireDesk } from '../demo-side';
import { Closures } from '../closures';

export const Route = createFileRoute('/agency/$desk/closures')({
  beforeLoad: ({ params }) => requireDesk(params.desk),
  component: Closures,
});
