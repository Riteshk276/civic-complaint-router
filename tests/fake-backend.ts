import { prepareReportIntake } from '../src/report-intake';
import type { Page } from '@playwright/test';
import fixtures from '../data/seed-projects.json' with { type: 'json' };
import type { ConfirmedReport } from '../src/backend';
import { buildCitizenSummary, buildCitizenView, buildDeskViews, buildPublicView, canAddressAction,
  nextPublicStep, type ProjectSource } from '../src/domain/side-views';
import { todayInDelhi } from '../src/demo-date';
import { applyAction, createProject, type Action } from '../src/domain/handover';
import { toAgency } from '../src/domain/ownership';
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

export async function fakeBackend(page: Page, { delayAction = false, expiredFirstVisit = false, aiReply = null, aiDelay = 0, historicalSeedDates = false, omitLinkedJobs = false, seedDelay = 0, saveDelay = 0, emptyCitizenDetails = false }: { delayAction?: boolean; expiredFirstVisit?: boolean; aiReply?: unknown; aiDelay?: number; historicalSeedDates?: boolean; omitLinkedJobs?: boolean; seedDelay?: number; saveDelay?: number; emptyCitizenDetails?: boolean } = {}) {
  const server = { signups: 0, actions: [] as Action[], creates: 0, submittedReports: [] as ConfirmedReport[], sorts: [] as unknown[] };
  const day = todayInDelhi();
  const newestSeedDay = fixtures.flatMap(fixture => fixture.events.map(event => event.day)).sort().at(-1)!;
  const offset = Date.parse(day) - Date.parse(newestSeedDay);
  const projects = new Map<string, ProjectSource>(fixtures.map((fixture, index) => {
    const id = firstProject.slice(0, -1) + (index + 1);
    const { coverage, ward } = locate(fixture.location, true);
    const answers = {
      problem_type: fixture.problem_type, coverage, road_type: fixture.road_type, asset_id: fixture.id,
      follow_up: fixture.problem_type === 'waterlogging' ? {} : undefined,
    };
    const opening = fixture.events.find(event => event.type === 'job_offered' || event.type === 'site_check_requested')
      ?? fixture.events[0];
    const firstDay = historicalSeedDates ? new Date(Date.parse(opening.day) + offset).toISOString().slice(0, 10) : day;
    const history = createProject({ id, road: fixture.road, ward, report: answers, roadOwner: toAgency(fixture.road_owner) }, firstDay);
    return [id, {
      id, seed_key: fixture.id, public_location: roundPin(fixture.location),
      share_token: index === 0 ? shareToken : null, history,
      report: { private_text: fixture.citizen_words ?? 'Private fixture report', exact_pin: fixture.location, photo_path: null, answers },
    }];
  }));
  const samples = [...projects].map(([id, project]) => [id, { ...project }] as const);
  const sign = (path: string | null) => !path || path === 'sample-placeholder' ? path
    : 'https://civic-demo-backend.example/storage/v1/object/sign/civic-photos/fictional-proof.png';
  function citizen(project: ProjectSource, when: string) {
    const view = buildCitizenView(project, when);
    return {
      ...view,
      report: view.report && { ...view.report, photo: sign(view.report.photo) },
      passedProof: view.passedProof.map(proof => ({ ...proof, photo: sign(proof.photo) })),
    };
  }
  function desk(project: ProjectSource, when: string, side: 'mcd' | 'djb' | 'pwd' | 'inspector', id?: string) {
    return buildDeskViews(project, when, side, id).map(entry => {
      const reply = {
        ...entry, earlier: entry.earlier?.map(finding => ({ ...finding, photo: sign(finding.photo) })),
        reportPhoto: sign(entry.reportPhoto), proof: entry.proof && { ...entry.proof, photo: sign(entry.proof.photo) },
      };
      if (emptyCitizenDetails) {
        reply.reportWords = '';
        reply.reportPhoto = null;
        if (reply.wholeCheck) reply.wholeCheck = { ...reply.wholeCheck, words: '' };
      }
      if (omitLinkedJobs) delete reply.linkedJobs;
      return reply;
    });
  }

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
      return project ? send(buildPublicView(project, day)) : missing();
    }
    if (url.pathname === '/functions/v1/report-chat') {
      server.sorts.push(request.postDataJSON());
      if (aiDelay) await new Promise(resolve => setTimeout(resolve, aiDelay));
      return send(aiReply).catch(() => {});

    }
    if (url.pathname.startsWith('/storage/v1/object/sign/civic-photos/')) {
      return route.fulfill({ path: 'src/assets/sample-proof.png', contentType: 'image/png' });
    }
    if (url.pathname === '/functions/v1/project-action') {
      if (request.headers()['content-type']?.startsWith('multipart/form-data')) {
        if (saveDelay) await new Promise(resolve => setTimeout(resolve, saveDelay));
        return send({ path: visitor + '/fictional-proof.jpg' });
      }
      const input = request.postDataJSON();
      switch (input.kind) {
        case 'reset':
          projects.clear();
          samples.forEach(([id, project]) => projects.set(id, { ...project }));
          return send({ reset: true });
        case 'seed':
          if (seedDelay) await new Promise(resolve => setTimeout(resolve, seedDelay));
          return send({ seeded: true });
        case 'view': {
          const ordered = [...projects.values()].sort((a, b) => Number(Boolean(a.seed_key)) - Number(Boolean(b.seed_key)));
          if (input.side === 'citizen') {
            if (!input.projectId) return send(ordered.map(project => buildCitizenSummary(project, input.day)));
            const project = projects.get(input.projectId);
            return project ? send(citizen(project, input.day)) : missing();
          }
          const jobs = ordered.flatMap(project => desk(project, input.day, input.side, input.jobId));
          return input.jobId ? (jobs[0] ? send(jobs[0]) : missing()) : send(jobs);
        }
        case 'create': {
          server.creates++;
          const report = input.report as ConfirmedReport;
          server.submittedReports.push(report);
          const { text, pin, photoPath, pinConfirmed, intake: confirmation, ...clues } = report;
          const { coverage, ward } = locate(pin, pinConfirmed);
          const answers = { ...clues, coverage };
          const prepared = confirmation && prepareReportIntake(text, answers, confirmation, pinConfirmed, !!photoPath);
          if (prepared?.error) return send({ error: prepared.error }, 400);
          const intake = prepared?.decision;
          if (intake?.kind === 'linked') answers.problem_type = intake.parts[0].type;
          if (intake?.kind === 'inspect') answers.problem_type = 'something_else';
          const id = '20000000-0000-0000-0000-000000000001';
          const road = ward ?? 'Demo report location';
          const history = createProject({ id, road, ward, report: answers, intake }, input.day);
          projects.set(id, {
            id, seed_key: null, history, share_token: null, public_location: roundPin(pin),
            report: { private_text: text, exact_pin: pin, photo_path: photoPath ?? null, answers },
          });
          return send({ view: citizen(projects.get(id)!, input.day), nextStep: nextPublicStep(history, input.day) });
        }
        case 'share': {
          const project = projects.get(input.projectId);
          if (!project) return missing();
          project.share_token = 'b'.repeat(64);
          return send({ token: project.share_token });
        }
        case 'action': {
          const expectedSide: Record<string, string> = { citizen: 'citizen', inspector: 'inspector', 'agency-djb': 'djb', 'agency-mcd': 'mcd', 'agency-pwd': 'pwd' };
          if (input.side !== expectedSide[input.role]) return send({ error: 'This action belongs to a different demo side.' }, 403);
          if (saveDelay) await new Promise(resolve => setTimeout(resolve, saveDelay));
          const project = projects.get(input.projectId);
          if (!project) return missing();
          const action = { ...input.action, actor: actors[input.role] } as Action;
          if (!canAddressAction(project.history, input.day, input.side, action)) return missing();
          server.actions.push(action);
          if (delayAction) await new Promise(resolve => setTimeout(resolve, 150));
          const result = applyAction(project.history, action, input.day);
          if (!result.ok) return send({ error: result.reason }, 409);
          project.history = result.history;
          const view = input.side === 'citizen' ? citizen(project, input.day)
            : desk(project, input.day, input.side, action.jobId)[0] ?? null;
          return send({ view, nextStep: nextPublicStep(result.history, input.day, action.id) });
        }
      }
    }
    return send({ error: 'Unexpected fake backend request.' }, 500);
  });
  return server;
}
