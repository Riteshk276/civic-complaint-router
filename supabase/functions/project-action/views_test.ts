import { deepEqual, equal, ok } from 'node:assert/strict';
import { createClient } from 'npm:@supabase/supabase-js@2.121.0';
import { applyAction, createProject, type Action, type ProjectHistory } from '../../../src/domain/handover.ts';
import { pickStaff, staffById } from '../../../src/domain/ownership.ts';
import { handlePublicData } from '../public-data/handler.ts';
import { demoDay } from './input.ts';
import { handleProjectAction } from './handler.ts';

const visitor = '10000000-0000-0000-0000-000000000001';
const other = '10000000-0000-0000-0000-000000000002';
const projectId = '20000000-0000-0000-0000-000000000001';
const missingId = '20000000-0000-0000-0000-000000000099';
const share = 'a'.repeat(64);
const day = demoDay();
const j1 = projectId + '-J1';
const j2 = projectId + '-J2';
const words = 'PrivateCitizenZebra';
const privateAnswer = 'PrivateAnswerZebra';
const privatePin = '28.621234';
const privateNote = 'PrivateDjbNoteZebra';
const privateChecklist = 'PrivateDjbCheckZebra';
const privateInspector = 'PrivateInspectorZebra';
const privateMcdNote = 'PrivateMcdNoteZebra';
const reportPhoto = 'PrivateReportPhotoZebra';
const djbPhoto = 'PrivateDjbPhotoZebra';
const mcdPhoto = 'PrivateMcdPhotoZebra';
const pwdPhoto = 'PrivatePwdPhotoZebra';
const privatePwdNote = 'PrivatePwdNoteZebra';
const djb = pickStaff('DJB', 'engineering', 'sewer', 'Demo Ward A')!;
const mcd = pickStaff('MCD', 'engineering', 'road_damage', 'Demo Ward A')!;
const pwd = pickStaff('PWD', 'engineering', 'road_damage', 'Demo Ward A')!;
function staffMarkers(staff: typeof djb) {
  const escalation = staffById(staff.reports_to)!;
  return [staff.name, staff.demo_contact_code, escalation.name, escalation.demo_contact_code];
}
const markers = [words, privateAnswer, privatePin, privateNote, privateChecklist, privateInspector, privateMcdNote, reportPhoto,
  djbPhoto, mcdPhoto, pwdPhoto, privatePwdNote, ...staffMarkers(djb), ...staffMarkers(mcd), ...staffMarkers(pwd), share];

function apiFixture(roadType: 'colony' | 'pwd' = 'colony') {
  const answers = { problem_type: 'sewer', coverage: 'inside', road_type: roadType, cover_shape: privateAnswer };
  const project = { id: projectId, visitor_id: visitor, seed_key: null, share_token: share,
    public_location: { lat: 28.62, lon: 77.2 }, created_at: day };
  const report = { project_id: projectId, visitor_id: visitor, private_text: words,
    exact_pin: { lat: Number(privatePin), lon: 77.201234 }, photo_path: visitor + '/01', answers };
  let history = createProject({ id: projectId, road: 'Fictional Road', ward: 'Demo Ward A', report: answers }, day);
  function act(action: Omit<Action, 'id'>) {
    const result = applyAction(history, { ...action, id: 'fixture-' + history.length }, day);
    if (!result.ok) throw new Error(result.reason);
    history = result.history;
  }
  const signed: string[] = [];
  const db = createClient('https://civic-test.example', 'mock-service-key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async (input, init) => {
      const request = new Request(input, init);
      const url = new URL(request.url);
      if (url.pathname === '/auth/v1/user') {
        const token = request.headers.get('Authorization');
        if (token !== 'Bearer fixture-owner' && token !== 'Bearer fixture-other') return Response.json({}, { status: 401 });
        return Response.json({ id: token === 'Bearer fixture-owner' ? visitor : other, is_anonymous: true,
          created_at: new Date().toISOString() });
      }
      const tables: Record<string, object[]> = {
        '/rest/v1/projects': [project], '/rest/v1/reports': [report],
        '/rest/v1/events': history.map((payload, index) => ({ payload, step: index + 1,
          request_id: payload.requestId ?? null, project_id: projectId, visitor_id: visitor })),
      };
      const rows = tables[url.pathname];
      if (rows) {
        const matches = rows.filter(row => Array.from(url.searchParams).every(([field, filter]) => {
          if (filter.startsWith('eq.')) return row[field as keyof typeof row] === filter.slice(3);
          if (filter.startsWith('gt.')) return Number(row[field as keyof typeof row]) > Number(filter.slice(3));
          return true;
        }));
        return Response.json(request.headers.get('Accept') === 'application/vnd.pgrst.object+json' ? matches[0] ?? null : matches);
      }
      if (url.pathname === '/storage/v1/object/list/civic-photos') return Response.json([]);
      if (url.pathname.startsWith('/storage/v1/object/civic-photos/')) return Response.json({ Id: 'fictional-photo', id: 'fictional-photo' });
      if (url.pathname.startsWith('/storage/v1/object/info/civic-photos/')) return Response.json({ id: 'fictional-photo' });
      const prefix = '/storage/v1/object/sign/civic-photos/';
      if (url.pathname.startsWith(prefix)) {
        const photo = url.pathname.slice(prefix.length);
        signed.push(photo);
        deepEqual(await request.json(), { expiresIn: 300 });
        const label = [reportPhoto, djbPhoto, mcdPhoto, pwdPhoto][Number(photo.split('/').at(-1)) - 1];
        return Response.json({ signedURL: '/object/sign/civic-photos/' + label + '?token=fake' });
      }
      if (url.pathname === '/rest/v1/rpc/civic_append') {
        const body = await request.json();
        equal(body.p_visitor, visitor);
        equal(body.p_project, projectId);
        equal(body.p_step, history.length);
        history = [...history, ...body.p_events] as ProjectHistory;
        return Response.json('saved');
      }
      if (url.pathname === '/rest/v1/rpc/civic_create') {
        equal((await request.json()).p_visitor, visitor);
        return Response.json([projectId]);
      }
      throw new Error('Unexpected request ' + url.pathname);
    } },
  });
  return {
    signed, act,
    submit(actor: 'DJB' | 'MCD' | 'PWD') {
      const jobId = actor === 'DJB' ? j1 : j2;
      const photos = { DJB: '/02', MCD: '/03', PWD: '/04' };
      const notes = { DJB: privateNote, MCD: privateMcdNote, PWD: privatePwdNote };
      const proof = {
        roadDug: actor === 'DJB' ? true : undefined,
        note: notes[actor],
        photo: visitor + photos[actor],
        checklist: [actor === 'DJB' ? privateChecklist : 'Road checked'],
      };
      act({ type: 'accept', actor, jobId });
      act({ type: 'start', actor, jobId, correctedType: actor === 'DJB' ? 'sewer' : undefined });
      act({ type: 'submit', actor, jobId, proof });
    },
    request(input: Record<string, unknown>, token = 'fixture-owner') {
      return handleProjectAction(new Request('https://civic-test.example/functions/v1/project-action', {
        method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: JSON.stringify({ day, ...input }),
      }), () => db);
    },
    upload() {
      const form = new FormData();
      form.set('photo', new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], { type: 'image/png' }), 'demo.png');
      return handleProjectAction(new Request('https://civic-test.example/functions/v1/project-action?side=inspector', {
        method: 'POST', headers: { Authorization: 'Bearer fixture-owner' }, body: form,
      }), () => db);
    },
    shared() {
      return handlePublicData(new Request('https://civic-test.example/functions/v1/public-data/' + share), () => db);
    },
  };
}

async function check(reply: Response, expected: readonly string[]) {
  equal(reply.status, 200);
  equal(reply.headers.get('cache-control'), 'no-store');
  const text = await reply.text();
  for (const marker of markers) equal(text.includes(marker), expected.includes(marker), marker);
  return JSON.parse(text);
}

Deno.test('complete Edge replies allowlist all sides, including signed photos and shared output', async () => {
  const fixture = apiFixture();
  fixture.submit('DJB');
  fixture.act({ type: 'fail', actor: 'Inspector', jobId: j1, reason: privateInspector });
  fixture.act({ type: 'start', actor: 'DJB', jobId: j1 });
  fixture.act({ type: 'submit', actor: 'DJB', jobId: j1,
    proof: { roadDug: true, note: privateNote, photo: visitor + '/02', checklist: [privateChecklist] } });
  const view = (side: string, address: Record<string, string> = {}) =>
    fixture.request({ kind: 'view', side, ...address });
  const citizen = [words, privateAnswer, privatePin, reportPhoto, share];
  const djbStaff = staffMarkers(djb);
  const mcdStaff = staffMarkers(mcd);
  const djbProof = [djbPhoto, privateNote, privateChecklist];
  await check(await view('citizen'), []);
  await check(await view('citizen', { projectId }), citizen);
  await check(await view('djb', { jobId: j1 }), [...djbStaff, ...djbProof, privatePin, reportPhoto, words, privateInspector]);
  const waiting = await check(await view('mcd'), []);
  deepEqual(waiting, []);
  equal((await view('mcd', { jobId: j2 })).status, 404);
  await check(await view('pwd'), []);
  const checkView = await check(await view('inspector', { jobId: j1 }), [...djbProof, privatePin, reportPhoto, words, privateInspector]);
  deepEqual(checkView.actions, ['pass', 'fail']);
  const beforePublic = fixture.signed.length;
  await check(await fixture.shared(), []);
  equal(fixture.signed.length, beforePublic);

  const pass = { kind: 'action', side: 'inspector', role: 'inspector', projectId,
    action: { id: '30000000-0000-0000-0000-000000000001', jobId: j1, type: 'pass', wholeFixed: true } };
  const passReply = await check(await fixture.request(pass), []);
  deepEqual(passReply, { view: null, nextStep: 'Check passed. Now offered: road rebuilding to MCD.' });
  deepEqual(await check(await fixture.request(pass), []), passReply);
  fixture.submit('MCD');
  await check(await view('djb'), [...djbStaff, ...djbProof]);
  const inherited = [...djbProof, privateInspector, words];
  const nextDesk = await check(await view('mcd'), [...mcdStaff, mcdPhoto, privateMcdNote, privatePin, reportPhoto, ...inherited]);
  equal(nextDesk[0].earlier[0].stage, 'Sent back by Inspector');
  equal(nextDesk[0].earlier[1].stage, 'Proof passed');
  equal(nextDesk[0].earlier[1].photo.includes(djbPhoto), true);
  await check(await view('inspector'), [mcdPhoto, privateMcdNote, privatePin, reportPhoto, ...inherited]);
  await check(await view('citizen', { projectId }), [...citizen, djbPhoto, privateChecklist]);
  await check(await fixture.shared(), []);
  const createReply = await check(await fixture.request({
    kind: 'create', side: 'citizen', confirmed: true, requestId: '30000000-0000-0000-0000-000000000003',
    report: { problem_type: 'sewer', text: words },
  }), [...citizen, djbPhoto, privateChecklist]);
  deepEqual(Object.keys(createReply).sort(), ['nextStep', 'view']);

  const pwdFixture = apiFixture('pwd');
  pwdFixture.submit('DJB');
  pwdFixture.act({ type: 'pass', wholeFixed: true, actor: 'Inspector', jobId: j1 });
  pwdFixture.submit('PWD');
  await check(await pwdFixture.request({ kind: 'view', side: 'pwd' }),
    [...staffMarkers(pwd), pwdPhoto, privatePwdNote, privatePin, reportPhoto, words, ...djbProof]);
  await check(await pwdFixture.request({ kind: 'view', side: 'mcd' }), []);
  await check(await pwdFixture.request({ kind: 'view', side: 'inspector' }),
    [pwdPhoto, privatePwdNote, privatePin, reportPhoto, words, ...djbProof]);
});

Deno.test('the Edge replies conceal another visitor and other desks behind the same 404', async () => {
  const fixture = apiFixture();
  fixture.submit('DJB');
  for (const side of ['citizen', 'djb', 'mcd', 'pwd', 'inspector']) {
    const key = side === 'citizen' ? 'projectId' : 'jobId';
    const suffix = side === 'citizen' ? '' : '-J1';
    const request = (id: string, token?: string) => fixture.request({ kind: 'view', side, [key]: id + suffix }, token);
    const invisible = await request(projectId, 'fixture-other');
    const nonexistent = await request(missingId);
    equal(invisible.status, 404);
    equal(nonexistent.status, 404);
    deepEqual(await invisible.json(), await nonexistent.json());
    deepEqual(await (await fixture.request({ kind: 'view', side }, 'fixture-other')).json(), []);
  }
  const wrongDesk = await fixture.request({ kind: 'view', side: 'pwd', jobId: j1 });
  equal(wrongDesk.status, 404);
  const privateBody = await wrongDesk.json();
  deepEqual(privateBody, await (await fixture.request({ kind: 'view', side: 'pwd', jobId: missingId + '-J1' })).json());
  equal((await fixture.request({ kind: 'view', side: 'citizen' }, 'invalid')).status, 401);
  equal((await fixture.request({ kind: 'view', side: 'citizen', day: '2026-02-30' })).status, 400);
  const action = { id: '30000000-0000-0000-0000-000000000002', jobId: j1, type: 'accept' };
  for (const [side, role, type, status] of [
    ['citizen', 'agency-djb', 'accept', 403], ['djb', 'citizen', 'fixed', 403],
    ['djb', 'agency-pwd', 'accept', 403], ['pwd', 'agency-pwd', 'accept', 404],
    ['djb', 'agency-djb', 'refuse', 400],
  ] as const) {
    equal((await fixture.request({ kind: 'action', side, role, projectId, action: { ...action, type } })).status, status);
  }
  const otherWrite = await fixture.request({ kind: 'action', side: 'djb', role: 'agency-djb', projectId, action }, 'fixture-other');
  equal(otherWrite.status, 404);
  ok(fixture.signed.length === 0);
});

Deno.test('remaining work keeps the inspector photo and refuses a forged receipt', async () => {
  const originalGet = Deno.env.get;
  Deno.env.get = (name: string) => name === 'SUPABASE_SECRET_KEYS' ? JSON.stringify({ default: 'fictional-test-key' }) : originalGet(name);
  const fixture = apiFixture();
  fixture.submit('DJB');
  const action = { kind: 'action', side: 'inspector', role: 'inspector', projectId,
    action: { id: '30000000-0000-0000-0000-000000000004', jobId: j1, type: 'pass', wholeFixed: false,
      parts: ['garbage'], proof: { note: 'Fictional remaining work', photo: 'forged', checklist: ['Checked'] } } };
  const forged = await fixture.request(action);
  equal(forged.status, 400);
  const uploaded = await fixture.upload();
  equal(uploaded.status, 200);
  const receipt = await uploaded.json();
  action.action.proof.photo = receipt.path;
  equal((await fixture.request(action)).status, 200);
  const desk = await (await fixture.request({ kind: 'view', side: 'mcd' })).json();
  ok(desk[0].earlier.some((item: { photo?: string }) => item.photo?.includes('object/sign/civic-photos/')));
  Deno.env.get = originalGet;
});

Deno.test('road closures use the server clock and retry safely across both functions', async () => {
  const fixture = apiFixture();
  fixture.act({ type: 'accept', actor: 'DJB', jobId: j1 });
  const endsAt = new Date(Date.now() + 19_800_000 + 86_400_000).toISOString().slice(0, 16) + '+05:30';
  const start = { kind: 'action', side: 'djb', role: 'agency-djb', projectId, day: '2099-01-01',
    action: { id: '30000000-0000-0000-0000-000000000031', jobId: j1, type: 'start', correctedType: 'sewer',
      roadAnswer: { status: 'partial', endsAt, startedAt: '2099-01-01T00:00:00Z' } } };
  equal((await fixture.request({ ...start, side: 'mcd', role: 'agency-mcd' })).status, 404);
  const first = await fixture.request(start);
  equal(first.status, 200);
  const closure = { status: 'partial', endsAt: new Date(endsAt).toISOString() };
  deepEqual((await first.json()).view.roadClosure, closure);
  const retry = await fixture.request(start);
  equal(retry.status, 200);
  deepEqual((await retry.json()).view.roadClosure, closure);
  const citizen = await fixture.request({ kind: 'view', side: 'citizen', projectId });
  equal(citizen.status, 200);
  deepEqual((await citizen.json()).timeline.roadClosures, [closure]);
  deepEqual((await check(await fixture.shared(), [])).roadClosures, [closure]);
});
