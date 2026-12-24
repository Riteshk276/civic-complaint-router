import { buildPublicView } from '../../../src/domain/side-views.ts';
import { readHistory } from '../_shared/history.ts';
import { demoDay } from '../project-action/input.ts';
import { errorResponse, json, preflight, serviceClient, type ServiceClient } from '../_shared/http.ts';

export async function handlePublicData(request: Request, getClient: () => ServiceClient = serviceClient) {
  if (request.method === 'OPTIONS') return preflight();
  if (request.method !== 'GET') return json({ error: 'Use GET.' }, 405);
  const token = new URL(request.url).pathname.split('/').at(-1) ?? '';
  if (!/^[a-f0-9]{64}$/.test(token)) return json({ error: 'Shared project not found.' }, 404);
  try {
    const db = getClient();
    const { data: project, error } = await db.from('projects').select('id,visitor_id,public_location')
      .eq('share_token', token).maybeSingle();
    if (error) throw error;
    if (!project) return json({ error: 'Shared project not found.' }, 404);
    const { events } = await readHistory(db, project.id, project.visitor_id);
    if (!events.length) return json({ error: 'Shared project not found.' }, 404);
    return json(buildPublicView({ history: events, public_location: project.public_location }, demoDay()));
  } catch (error) {
    return errorResponse(error);
  }
}
