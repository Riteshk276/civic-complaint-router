import type { Session } from '@supabase/supabase-js';
import type { Pin } from '../supabase/functions/_shared/location';
import type { Action } from './domain/handover';
import { readSide } from './demo-side';
import type { CitizenSummary, CitizenView, Desk, DeskView, PublicView } from './domain/side-views';
import type { ReportClues } from './domain/ownership';
import type { IntakeConfirmation } from './report-intake';
import { beforeSortDeadline, readReportSuggestion, reportWords, sortDeadlineMs } from './report-sort';
import { DemoError, responseData, waitForSaves } from './requests';

export type PublicProject = PublicView;
type MutationReply<T> = { view: T; nextStep: string };
export type ConfirmedReport = ReportClues & {
  problem_type: string;
  text: string;
  pin: Pin | null;
  pinConfirmed: boolean;
  photoPath?: string;
  intake?: IntakeConfirmation;
};

const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const roles: Record<Action['actor'], string> = {
  Citizen: 'citizen', Inspector: 'inspector', MCD: 'agency-mcd', DJB: 'agency-djb', PWD: 'agency-pwd',
};

let client: Promise<ReturnType<typeof import('@supabase/supabase-js')['createClient']>> | undefined;
function database() {
  if (!url || !publishableKey) throw new Error('The demo connection is missing its Supabase public settings.');
  return client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url, publishableKey));
}

function online() {
  if (navigator.onLine === false) throw new Error('No internet connection. Reconnect and try again.');
}

async function send<T>(path: string, session?: Session, input?: object, signal?: AbortSignal) {
  online();
  if (!url || !publishableKey) throw new Error('The demo connection is missing its Supabase public settings.');
  const headers: Record<string, string> = { apikey: publishableKey };
  if (session) headers.Authorization = 'Bearer ' + session.access_token;
  if (input && !(input instanceof FormData)) headers['Content-Type'] = 'application/json';
  let response: Response;
  try {
    response = await fetch(url + '/functions/v1/' + path, {
      method: input ? 'POST' : 'GET', headers, signal,
      body: input instanceof FormData ? input : input ? JSON.stringify(input) : undefined,
    });
  } catch {
    throw new Error('Could not reach the demo. Check your internet connection and try again.');
  }
  return responseData<T>(response);
}

let starting: Promise<void> | undefined;
let seededVisitor: string | undefined;

async function session() {
  online();
  const { data, error } = await (await database()).auth.getSession();
  if (error) throw error;
  return data.session;
}

async function visit(create = true) {
  const existing = await session();
  if (existing) return existing;
  if (!create) throw new DemoError(401, 'Sign in to use the demo.');
  const { data, error } = await (await database()).auth.signInAnonymously();
  if (error) throw error;
  if (!data.session) throw new DemoError(401, 'The demo could not start a visit.');
  return data.session;
}

export function prepareVisit() {
  if (!starting) {
    starting = (async () => {
      const current = await visit();
      if (Date.now() - Date.parse(current.user.created_at) >= 7 * 86_400_000) {
        throw new DemoError(401, 'This demo visit has expired.');
      }
      if (seededVisitor !== current.user.id) {
        await send('project-action', current, { kind: 'seed' });
        seededVisitor = current.user.id;
      }
    })().finally(() => { starting = undefined; });
  }
  return starting;
}

export async function resetVisit(reseed = true) {
  if (starting) await starting;
  const current = await session();
  if (current) {
    await send('project-action', current, { kind: 'reset' });
    seededVisitor = undefined;
  }
  if (reseed) await prepareVisit();
}

export async function freshVisit() {
  const { error } = await (await database()).auth.signOut({ scope: 'local' });
  if (error) throw error;
  sessionStorage.removeItem('citysetu-report-draft');
  seededVisitor = undefined;
  if (readSide()) await prepareVisit();
}

async function mutate<T>(input: object, selectedSide = readSide()) {
  const side = selectedSide;
  if (!side) throw new DemoError(403, 'Choose a side to use the demo.');
  await prepareVisit();
  return send<T>('project-action', await visit(false), { ...input, side });
}

async function view<T>(day: string, address: { projectId?: string; jobId?: string } = {}) {
  try {
    await waitForSaves();
    return await mutate<T>({ kind: 'view', day, ...address });
  } catch (error) {
    if (error instanceof DemoError && error.status === 404) return null;
    throw error;
  }
}

export const backend = {
  reports: (day: string) => view<CitizenSummary[]>(day),
  project: (id: string, day: string) => view<CitizenView>(day, { projectId: id }),
  desk: (desk: Desk, day: string) => readSide() === desk ? view<DeskView[]>(day) : Promise.resolve(null),
  job: (desk: Desk, id: string, day: string) => readSide() === desk ? view<DeskView>(day, { jobId: id }) : Promise.resolve(null),
  async sortReport(value: string) {
    const text = reportWords(value);
    if (!text) return null;
    try {
      await prepareVisit();
      const current = await visit(false);
      const signal = AbortSignal.timeout(sortDeadlineMs + 2000);
      return await beforeSortDeadline(signal, async () =>
        readReportSuggestion(await send<unknown>('report-chat', current, { text }, signal), text));
    } catch {
      return null;
    }
  },
  create: (requestId: string, day: string, report: ConfirmedReport) =>
    mutate<MutationReply<CitizenView>>({ kind: 'create', requestId, day, report, confirmed: true }, 'citizen'),
  action: (projectId: string, day: string, action: Action) =>
    mutate<MutationReply<CitizenView | DeskView | null>>({ kind: 'action', projectId, day, role: roles[action.actor], action }, action.actor.toLowerCase() as ReturnType<typeof readSide>),
  share: (projectId: string) => mutate<{ token: string }>({ kind: 'share', projectId }),
  shared: (token: string) => send<PublicProject>('public-data/' + token),
  async upload(photo: Blob) {
    const side = readSide();
    if (!side) throw new DemoError(403, 'Choose a side to use the demo.');
    const form = new FormData();
    form.append('photo', photo, 'photo.jpg');
    await prepareVisit();
    return (await send<{ path: string }>('project-action?side=' + side, await visit(false), form)).path;
  },
};
