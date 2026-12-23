import { createFileRoute, notFound } from '@tanstack/react-router';
import { validShareToken } from '../address';
import { Shared } from '../timeline';

export const Route = createFileRoute('/shared/$token')({
  beforeLoad: ({ params }) => { if (!validShareToken(params.token)) throw notFound(); },
  component: SharedRoute,
});

function SharedRoute() {
  const { token } = Route.useParams();
  return <Shared key={token} token={token} />;
}
