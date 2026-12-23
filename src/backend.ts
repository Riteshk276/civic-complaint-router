import type { Session } from '@supabase/supabase-js';
import type { Pin } from '../supabase/functions/_shared/location';
import { publicProject, type Action, type ProjectHistory, type projectState } from './domain/handover';
import { readSide } from './demo-side';
import { todayInDelhi } from './demo-date';
import type { OwnershipResult, ReportClues, Ward } from './domain/ownership';
import { beforeSortDeadline, readReportSuggestion, reportWords, sortDeadlineMs } from './report-sort';
import { DemoError, responseData } from './requests';

export type PublicProject = ReturnType<typeof publicProject> & { location: Pin | null };
export type ProjectState = ReturnType<typeof projectState>;
export type Project = {
  id: string;
  road: string;
  seed_key: string | null;
  public_location: Pin | null;
  share_token: string | null;
};
export type ReportRow = {
  private_text: string;
  exact_pin: Pin | null;
  photo_path: string | null;
  answers: ReportClues;
};
export type PrivateProject = Project & { history: ProjectHistory; report: ReportRow | null };
export type ConfirmedReport = ReportClues & {
  problem_type: string;
  text: string;
  pin: Pin | null;
  pinConfirmed: boolean;
  photoPath?: string;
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
  seededVisitor = undefined;
  if (readSide()) await prepareVisit();
}

async function mutate<T>(input: object) {
  await prepareVisit();
  return send<T>('project-action', await visit(false), input);
}

async function historyFor(db: Awaited<ReturnType<typeof database>>, id: string): Promise<ProjectHistory> {
  const history: ProjectHistory[number][] = [];
  let step = 0;
  while (true) {
    const { data, error } = await db.from('events').select('step,payload')
      .eq('project_id', id).gt('step', step).order('step').limit(200)
      .overrideTypes<{ step: number; payload: ProjectHistory[number] }[], { merge: false }>();
    if (error) throw error;
    for (const row of data) {
      history.push(row.payload);
      step = row.step;
    }
    if (data.length < 200) break;
  }
  return history;
}

export const backend = {
  async list(): Promise<Project[]> {
    await prepareVisit();
    const { data, error } = await (await database()).from('projects')
      .select('id,road,seed_key,public_location,share_token').order('created_at', { ascending: false }).order('id');
    if (error) throw error;
    return data as Project[];
  },
  async listWithHistory() {
    const projects = await backend.list();
    const db = await database();
    const histories = new Map(projects.map(project => [project.id, [] as ProjectHistory[number][]]));
    for (let offset = 0; projects.length; offset += 200) {
      const { data, error } = await db.from('events').select('project_id,step,payload')
        .in('project_id', projects.map(project => project.id)).order('project_id').order('step').range(offset, offset + 199)
        .overrideTypes<{ project_id: string; step: number; payload: ProjectHistory[number] }[], { merge: false }>();
      if (error) throw error;
      for (const row of data) histories.get(row.project_id)?.push(row.payload);
      if (data.length < 200) break;
    }
    return projects.flatMap(project => {
      const history = histories.get(project.id);
      return history?.length ? [{ ...project, history }] : [];
    }).sort((a, b) => Number(Boolean(a.seed_key)) - Number(Boolean(b.seed_key)));
  },
  async project(id: string): Promise<PrivateProject | null> {
    await prepareVisit();
    const db = await database();
    const [project, report] = await Promise.all([
      db.from('projects').select('id,road,seed_key,public_location,share_token').eq('id', id).maybeSingle(),
      db.from('reports').select('private_text,exact_pin,photo_path,answers').eq('project_id', id).maybeSingle(),
    ]);
    if (project.error) throw project.error;
    if (!project.data) return null;
    if (report.error) throw report.error;
    const history = await historyFor(db, id);
    return history.length ? { ...project.data as Project, report: report.data as ReportRow | null, history } : null;
  },
  async preview(id: string): Promise<PublicProject | null> {
    await prepareVisit();
    const db = await database();
    const { data, error } = await db.from('projects').select('public_location,share_token').eq('id', id).maybeSingle()
      .overrideTypes<Pick<Project, 'public_location' | 'share_token'>, { merge: false }>();
    if (error) throw error;
    if (!data) return null;
    if (data.share_token) return backend.shared(data.share_token);
    const history = await historyFor(db, id);
    const lastDay = history.at(-1)?.day;
    if (!lastDay) return null;
    const today = todayInDelhi();
    return { ...publicProject(history, lastDay > today ? lastDay : today), location: data.public_location };
  },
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
    mutate<{ state: ProjectState; routing: OwnershipResult; coverage: string; ward: Ward | null }>(
      { kind: 'create', requestId, day, report, confirmed: true }),
  action: (projectId: string, day: string, action: Action) =>
    mutate<{ state: ProjectState }>({ kind: 'action', projectId, day, role: roles[action.actor], action }),
  share: (projectId: string) => mutate<{ token: string }>({ kind: 'share', projectId }),
  shared: (token: string) => send<PublicProject>('public-data/' + token),
  async upload(photo: Blob) {
    const form = new FormData();
    form.append('photo', photo, 'photo.jpg');
    return (await mutate<{ path: string }>(form)).path;
  },
  async photo(path: string) {
    await prepareVisit();
    const { data, error } = await (await database()).storage.from('civic-photos').createSignedUrl(path, 300);
    if (error) throw error;
    return data.signedUrl;
  },
};
