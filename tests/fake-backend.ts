import type { Page } from '@playwright/test';
import fixtures from '../data/seed-projects.json' with { type: 'json' };
import type { ConfirmedReport, PrivateProject } from '../src/backend';
import { todayInDelhi } from '../src/demo-date';
import { applyAction, createProject, projectState, publicProject, type Action } from '../src/domain/handover';
import { findAgency, toAgency } from '../src/domain/ownership';
import { locate, roundPin } from '../supabase/functions/_shared/location';

export const shareToken = 'a'.repeat(64);
export const firstProject = '10000000-0000-0000-0000-000000000001';
const visitor = '10000000-0000-0000-0000-000000000099';
const actors: Record<string, Action['actor']> = { 'agency-mcd': 'MCD', 'agency-djb': 'DJB', 'agency-pwd': 'PWD', inspector: 'Inspector', citizen: 'Citizen' };
const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
};

export async function fakeBackend(page: Page, { delayAction = false, expiredFirstVisit = false, aiReply = null, seedDelay = 0 }: { delayAction?: boolean; expiredFirstVisit?: boolean; aiReply?: unknown; seedDelay?: number } = {}) {
  const server = { signups: 0, actions: [] as Action[], creates: 0, submittedReports: [] as ConfirmedReport[], sorts: [] as unknown[] };
  const day = todayInDelhi();
  const projects = new Map<string, PrivateProject>(fixtures.map((fixture, index) => {
    const id = firstProject.slice(0, -1) + (index + 1);
    const { coverage, ward } = locate(fixture.location, true);
    const answers = {
      problem_type: fixture.problem_type, coverage, road_type: fixture.road_type, asset_id: fixture.id,
      follow_up: fixture.problem_type === 'waterlogging' ? {} : undefined,
    };
    const history = createProject({ id, road: fixture.road, ward, report: answers, roadOwner: toAgency(fixture.road_owner) }, day);
    return [id, {
      id, road: fixture.road, seed_key: fixture.id, public_location: roundPin(fixture.location),
      share_token: index === 0 ? shareToken : null, history,
      report: { private_text: fixture.citizen_words ?? 'Private fixture report', exact_pin: fixture.location, photo_path: null, answers },
    }];
  }));
  const projectMetadata = (project: PrivateProject) => ({
    id: project.id, road: project.road, seed_key: project.seed_key,
    public_location: project.public_location, share_token: project.share_token,
  });

  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
  await page.route('https://civic-demo-backend.example/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const send = (json: unknown, status = 200) => route.fulfill({ json, status, headers: cors });
    const missing = () => send({ error: 'Project not found.' }, 404);

    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (url.pathname === '/auth/v1/logout') return route.fulfill({ status: 204, headers: cors });
    if (url.pathname === '/auth/v1/signup') {
      server.signups++;
      const user = { id: visitor, aud: 'authenticated', created_at: new Date(Date.now() - (expiredFirstVisit && server.signups === 1 ? 8 * 86_400_000 : 0)).toISOString(), is_anonymous: true };
      const jwtPart = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
      return send({
        access_token: jwtPart({ alg: 'HS256' }) + '.' + jwtPart({ sub: visitor }) + '.signature',
        refresh_token: 'fake-refresh-token', expires_in: 3600, token_type: 'bearer', user,
      });
    }
    if (url.pathname.startsWith('/functions/v1/public-data/')) {
      const project = [...projects.values()].find(item => item.share_token === url.pathname.split('/').at(-1));
      return project ? send({ ...publicProject(project.history, day), location: project.public_location }) : missing();
    }
    if (url.pathname === '/functions/v1/report-chat') {
      server.sorts.push(request.postDataJSON());
      return send(aiReply);
    }
    if (url.pathname.startsWith('/storage/v1/object/sign/civic-photos/')) {
      if (request.method() === 'POST') return send({ signedURL: '/object/sign/civic-photos/fictional-proof.png' });
      return route.fulfill({ path: 'src/assets/sample-proof.png', contentType: 'image/png' });
    }
    if (url.pathname === '/functions/v1/project-action') {
      if (request.headers()['content-type']?.startsWith('multipart/form-data')) {
        return send({ path: visitor + '/fictional-proof.jpg' });
      }
      const input = request.postDataJSON();
      switch (input.kind) {
        case 'reset': return send({ reset: true });
        case 'seed':
          if (seedDelay) await new Promise(resolve => setTimeout(resolve, seedDelay));
          return send({ projectIds: [...projects.keys()] });
        case 'create': {
          server.creates++;
          const report = input.report as ConfirmedReport;
          server.submittedReports.push(report);
          const { coverage, ward } = locate(report.pin, report.pinConfirmed);
          const { text, pin, photoPath, pinConfirmed, ...clues } = report;
          void pinConfirmed;
          const answers = { ...clues, coverage };
          const id = '20000000-0000-0000-0000-000000000001';
          const road = ward ?? 'Demo report location';
          const history = createProject({ id, road, ward, report: answers }, input.day);
          projects.set(id, {
            id, road, seed_key: null, history, share_token: null, public_location: roundPin(pin),
            report: { private_text: text, exact_pin: pin, photo_path: photoPath ?? null, answers },
          });
          return send({ state: projectState(history, input.day), coverage, ward, routing: findAgency(answers) });
        }
        case 'action': {
          const project = projects.get(input.projectId);
          if (!project) return missing();
          const action = { ...input.action, actor: actors[input.role] } as Action;
          server.actions.push(action);
          if (delayAction) await new Promise(resolve => setTimeout(resolve, 150));
          const result = applyAction(project.history, action, input.day);
          if (!result.ok) return send({ error: result.reason }, 409);
          project.history = result.history;
          return send({ state: projectState(result.history, input.day) });
        }
      }
    }
    const filter = url.searchParams.get('id') ?? url.searchParams.get('project_id');
    const id = filter?.startsWith('eq.') ? filter.slice(3) : undefined;
    const project = id ? projects.get(id) : undefined;
    switch (url.pathname) {
      case '/rest/v1/projects': return send(id ? (project ? projectMetadata(project) : null) : [...projects.values()].map(projectMetadata));
      case '/rest/v1/reports': return send(project?.report ?? null);
      case '/rest/v1/events': return send((project ? [project] : id ? [] : [...projects.values()])
        .flatMap(item => item.history.map((payload, index) => ({ project_id: item.id, step: index + 1, payload }))));
    }
    return send({ error: 'Unexpected fake backend request.' }, 500);
  });
  return server;
}
