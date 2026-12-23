import { createFileRoute } from '@tanstack/react-router';
import { AgencyDesk } from '../agency';
import { requireDesk } from '../demo-side';

export const Route = createFileRoute('/agency/$desk/jobs/$jobId')({
  beforeLoad: ({ params }) => requireDesk(params.desk),
  component: JobRoute,
});

function JobRoute() {
  const { jobId } = Route.useParams();
  return <AgencyDesk key={jobId} jobId={jobId} />;
}
