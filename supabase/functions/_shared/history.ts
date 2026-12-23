import type { ProjectHistory } from '../../../src/domain/handover.ts';
import type { ServiceClient } from './http.ts';

export async function readHistory(db: ServiceClient, project: string, visitor: string) {
  const events: ProjectHistory[number][] = [];
  const requests = new Set<string>();
  let step = 0;
  while (true) {
    const { data, error } = await db.from('events').select('step,payload,request_id')
      .eq('project_id', project).eq('visitor_id', visitor).gt('step', step).order('step').limit(200);
    if (error) throw error;
    for (const item of data) {
      events.push(item.payload as ProjectHistory[number]);
      if (item.request_id) requests.add(item.request_id);
      step = item.step;
    }
    if (data.length < 200) return { events, requests, step };
  }
}
