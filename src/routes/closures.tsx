import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/closures')({
  component: () => <section><h1>Closures</h1><p>Coming next. This screen will show fictional road closures in Delhi.</p></section>,
});
