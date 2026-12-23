import { applyAction, createProject, projectState } from '../../../src/domain/handover.ts';
import { findAgency } from '../../../src/domain/ownership.ts';
import { readHistory } from '../_shared/history.ts';
import { bearer, errorResponse, json, preflight, record, RequestError, serviceClient, uuid,
  type ServiceClient } from '../_shared/http.ts';
import { roundPin } from '../_shared/location.ts';
import { confirmedReport, decodeAction, demoDay } from './input.ts';
import { removePhotos, requirePhoto, uploadPhoto } from './photos.ts';
import { demoProjects, type NewProject } from './seeds.ts';

async function storeProjects(db: ServiceClient, visitor: string, batch: NewProject[]) {
  const { data, error } = await db.rpc('civic_create', { p_visitor: visitor, p_batch: batch });
  if (error?.code === 'PT429') throw new RequestError(429, 'You can keep up to 20 reports. Reset the demo to clear them.');
  if (error) throw error;
  return data as string[];
}

async function ownedProject(db: ServiceClient, visitor: string, projectId: unknown) {
  if (!uuid(projectId)) throw new RequestError(400, 'Supply a project ID.');
  const { data, error } = await db.from('projects').select('id,seed_key').eq('visitor_id', visitor).eq('id', projectId).maybeSingle();
  if (error) throw error;
  if (!data) throw new RequestError(404, 'Project not found.');
  return data as { id: string; seed_key: string | null };
}

async function createReport(db: ServiceClient, visitor: string, input: Record<string, unknown>) {
  if (input.confirmed !== true) throw new RequestError(400, 'Confirm the report first.');
  if (!uuid(input.requestId)) throw new RequestError(400, 'Supply a request UUID and reuse it when retrying.');
  const day = demoDay(input.day);
  const report = confirmedReport(input.report);
  if (report.photoPath) await requirePhoto(db, visitor, report.photoPath);
  const id = crypto.randomUUID();
  const road = report.ward ?? 'Demo report location';
  const history = createProject({ id, road, ward: report.ward, report: report.clues }, day);
  const [storedId] = await storeProjects(db, visitor, [{
    id, road, requestId: input.requestId,
    location: roundPin(report.pin), pin: report.pin, problemType: report.problemType,
    text: report.text, photoPath: report.photoPath, answers: report.clues, history,
  }]);
  const stored = await readHistory(db, storedId, visitor);
  if (!stored.events.length) throw new RequestError(404, 'Project not found.');
  const { data: savedReport, error } = await db.from('reports').select('answers')
    .eq('visitor_id', visitor).eq('project_id', storedId).single();
  if (error) throw error;
  const savedClues = record(savedReport.answers);
  const savedProject = stored.events[0];
  if (savedProject.type !== 'created') throw new Error('Project is missing its initial event.');
  return { state: projectState(stored.events, day), coverage: savedClues.coverage,
    ward: savedProject.details.ward, routing: findAgency(savedClues) };
}

async function advance(db: ServiceClient, visitor: string, input: Record<string, unknown>) {
  const action = decodeAction(input.action, input.role);
  const day = demoDay(input.day);
  const project = await ownedProject(db, visitor, input.projectId);
  for (let attempt = 0; attempt < 5; attempt++) {
    const { events, requests, step } = await readHistory(db, project.id, visitor);
    if (!events.length) throw new RequestError(404, 'Project not found.');
    if (requests.has(action.id)) return { state: projectState(events, day) };
    const result = applyAction(events, action, day);
    if (!result.ok) throw new RequestError(409, result.reason);

    const image = action.proof?.photo;
    if ((action.type === 'submit' || action.type === 'record_site' || action.type === 'start') && image
      && !(project.seed_key && image === 'sample-placeholder')) await requirePhoto(db, visitor, image);

    const { data, error } = await db.rpc('civic_append', {
      p_visitor: visitor, p_project: project.id, p_request: action.id, p_step: step,
      p_events: result.history.slice(events.length),
    });
    if (error) throw error;
    if (data === 'saved') return { state: projectState(result.history, day) };
    if (data === 'missing') throw new RequestError(404, 'Project not found.');
    // A concurrent command moved the project. Re-read before running the rule again.
  }
  throw new RequestError(409, 'Project changed. Retry the action.');
}

async function share(db: ServiceClient, visitor: string, projectId: unknown) {
  const project = await ownedProject(db, visitor, projectId);
  const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
  const write = await db.from('projects').update({ share_token: token })
    .eq('id', project.id).eq('visitor_id', visitor).is('share_token', null).select('share_token').maybeSingle();
  if (write.error) throw write.error;
  if (write.data) return { token: write.data.share_token };
  const existing = await db.from('projects').select('share_token')
    .eq('id', project.id).eq('visitor_id', visitor).maybeSingle();
  if (existing.error) throw existing.error;
  if (!existing.data?.share_token) throw new RequestError(404, 'Project not found.');
  return { token: existing.data.share_token };
}

async function retention(db: ServiceClient, token: string) {
  const authorised = await db.rpc('civic_valid_cleaner', { p_token: token });
  if (authorised.error || authorised.data !== true) throw new RequestError(401, 'Unauthorised.');
  const { data, error } = await db.rpc('civic_expired_visitors');
  if (error) throw error;
  let removed = 0;
  let failed = 0;
  for (const visitor of data as string[]) {
    try {
      await removePhotos(db, visitor);
      const { error: deleteError } = await db.auth.admin.deleteUser(visitor);
      if (deleteError) throw deleteError;
      removed++;
    } catch {
      failed++;
    }
  }
  return json({ removed, failed }, failed ? 502 : 200);
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return preflight();
  if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405);
  try {
    const token = bearer(request);
    if (!token) throw new RequestError(401, 'Sign in to use the demo.');
    const db = serviceClient();
    const isPhoto = request.headers.get('Content-Type')?.startsWith('multipart/form-data');
    if (!isPhoto && Number(request.headers.get('content-length')) > 65536) throw new RequestError(413, 'Request is too large.');
    const input = isPhoto ? {} : record(await request.json().catch(() => { throw new RequestError(400, 'Use JSON.'); }));
    if (input.kind === 'retention') return await retention(db, token);

    const { data, error } = await db.auth.getUser(token);
    if (error || !data.user?.is_anonymous) throw new RequestError(401, 'Use a signed-in anonymous demo visitor.');
    if (Date.now() - Date.parse(data.user.created_at) >= 7 * 86_400_000) throw new RequestError(401, 'This demo visit has expired.');
    const visitor = data.user.id;
    if (isPhoto) return json(await uploadPhoto(db, request, visitor));

    switch (input.kind) {
      case 'seed': return json({ projectIds: await storeProjects(db, visitor, demoProjects()) });
      case 'create': return json(await createReport(db, visitor, input));
      case 'action': return json(await advance(db, visitor, input));
      case 'share': return json(await share(db, visitor, input.projectId));
      case 'reset': {
        await removePhotos(db, visitor);
        const result = await db.rpc('civic_reset', { p_visitor: visitor });
        if (result.error) throw result.error;
        return json({ reset: true });
      }
      default: throw new RequestError(400, 'Choose a project action.');
    }
  } catch (error) {
    return errorResponse(error);
  }
});
