import { createFileRoute } from '@tanstack/react-router';
import { AgencyDesk } from '../agency';
import { requireDesk } from '../demo-side';

export const Route = createFileRoute('/agency/$desk/')({
  beforeLoad: ({ params }) => requireDesk(params.desk),
  component: AgencyDesk,
});
