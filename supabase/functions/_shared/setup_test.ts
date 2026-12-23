import { strictEqual } from 'node:assert';
import { demoProjects } from '../project-action/seeds.ts';
import { demoDay } from '../project-action/input.ts';

Deno.test('sample events shift to the assigned Kolkata day without losing their gaps', () => {
  const first = demoProjects('2027-02-11');
  const next = demoProjects('2027-02-12');
  const newest = first.flatMap(project => project.history.map(event => event.day)).sort().at(-1);
  strictEqual(newest, '2027-02-11');
  for (let project = 0; project < first.length; project++) {
    for (let step = 0; step < first[project].history.length; step++) {
      const before = Date.parse(first[project].history[step].day);
      const after = Date.parse(next[project].history[step].day);
      strictEqual(after - before, 86_400_000);
    }
  }
});

Deno.test('the server day rolls over at midnight in Kolkata', () => {
  strictEqual(demoDay(undefined, new Date('2027-02-11T18:29:59Z')), '2027-02-11');
  strictEqual(demoDay(undefined, new Date('2027-02-11T18:30:00Z')), '2027-02-12');
});

import { throws } from 'node:assert';
import { serviceClient } from './http.ts';

Deno.test('the server uses the default new key and rejects legacy-only settings', () => {
  Deno.env.set('SUPABASE_URL', 'https://kwqlvrvnsngevoluqqud.supabase.co');
  Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', 'local-test-old-key');
  Deno.env.set('SUPABASE_SECRET_KEYS', '{"default":"local-test-new-key"}');
  strictEqual(Reflect.get(serviceClient(), 'supabaseKey'), 'local-test-new-key');
  Deno.env.delete('SUPABASE_SECRET_KEYS');
  throws(() => serviceClient(), /environment is incomplete/);
});
