import { Buffer } from 'node:buffer';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { access, writeFile } from 'node:fs/promises';
import process from 'node:process';
import { after, before, test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { createClient } from '@supabase/supabase-js';

const { fetch, FormData, Blob } = globalThis;

// Never sign in until the migration and function files exist and the operator explicitly enables the live suite.
await Promise.all([
  access('supabase/functions/project-action/index.ts'),
  access('supabase/functions/public-data/index.ts'),
]);
if (process.env.CIVIC_LIVE_DATABASE_TEST !== 'apply') throw new Error('Live database tests require explicit approval.');
const url = 'https://kwqlvrvnsngevoluqqud.supabase.co';
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const checkpoint = process.env.CIVIC_TEST_CHECKPOINT;
assert.ok(key?.startsWith('sb_publishable_') && checkpoint, 'Configure the publishable key and private checkpoint path.');

const titles = ['projects', 'reports', 'events', 'ai_usage'];
const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' });
const proof = { note: 'Private fictional proof', photo: 'sample-placeholder', checklist: ['Fictional work checked'] };
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aK9sAAAAASUVORK5CYII=', 'base64');
const visitors = [];

async function addVisitor() {
  const client = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await client.auth.signInAnonymously();
  assert.ok(!error && data.session && data.user, 'Anonymous sign-in succeeds.');
  const visitor = { client, token: data.session.access_token, id: data.user.id };
  visitors.push(visitor);
  await account(visitor, { kind: 'seed' });
}

function headers(visitor) {
  return { apikey: key, Authorization: 'Bearer ' + visitor.token };
}

async function call(visitor, body, multipart = false) {
  const response = await fetch(url + '/functions/v1/project-action', {
    method: 'POST', headers: multipart ? headers(visitor) : { ...headers(visitor), 'Content-Type': 'application/json' },
    body: multipart ? body : JSON.stringify(body),
  });
  return { status: response.status, data: await response.json() };
}

async function account(visitor, body, status = 200) {
  const result = await call(visitor, body);
  assert.equal(result.status, status, result.data.error);
  return result.data;
}

async function rows(visitor, table, filters = {}) {
  let query = visitor.client.from(table).select('*');
  for (const [column, value] of Object.entries(filters)) query = query.eq(column, value);
  const { data, error } = await query;
  assert.ok(!error, table + ' should be readable by its owner.');
  return data;
}

async function findSeed(visitor, seed_key) {
  const result = await rows(visitor, 'projects', { seed_key });
  assert.equal(result.length, 1);
  return result[0];
}

function action(visitor, project, role, type, options = {}, status = 200) {
  return account(visitor, { kind: 'action', projectId: project.id, role, day,
    action: { id: randomUUID(), jobId: project.id + '-J1', type, ...options } }, status);
}

async function upload(visitor, bytes = png, type = 'image/png') {
  const form = new FormData();
  form.set('photo', new Blob([bytes], { type }), 'fictional.png');
  return call(visitor, form, true);
}

async function confirmed(visitor, report = {}, requestId = randomUUID()) {
  return account(visitor, { kind: 'create', confirmed: true, requestId, report: {
    problem_type: 'silt', text: 'Made-up private words', pinConfirmed: true, pin: { lat: 28.61427, lon: 77.20418 },
    follow_up: { cleaned_by: 'MCD' }, ...report,
  } });
}

before(async () => {
  await addVisitor();
  await addVisitor();
  for (const visitor of visitors) assert.equal((await rows(visitor, 'projects')).length, 8);
});

after(async () => {
  for (const visitor of visitors) await call(visitor, { kind: 'reset' });
  if (visitors.length) await writeFile(checkpoint, JSON.stringify({
    visitors: visitors.map(v => v.id), phase: 'remove-short-lived-test-accounts',
  }), { mode: 0o600 });
});

test('visitors cannot read or change another visitor’s project, report, events or photo', async () => {
  const [one, two] = visitors;
  const project = await findSeed(two, 'DEMO01');
  const photo = await upload(two);
  assert.equal(photo.status, 200);
  for (const table of ['projects', 'reports', 'events']) {
    assert.deepEqual(await rows(one, table, { visitor_id: two.id }), [], table);
    assert.ok((await rows(two, table, { visitor_id: two.id })).length > 0, table);
  }
  await action(one, project, 'agency-mcd', 'accept', {}, 404);
  assert.ok((await one.client.storage.from('civic-photos').download(photo.data.path)).error);
  assert.ok(!(await two.client.storage.from('civic-photos').download(photo.data.path)).error);
  await one.client.storage.from('civic-photos').remove([photo.data.path]);
  assert.ok(!(await two.client.storage.from('civic-photos').download(photo.data.path)).error);
});

test('browser cannot insert, update or delete any of the four tables', async () => {
  const [one, two] = visitors;
  for (const table of titles) {
    for (const visitor_id of [one.id, two.id]) {
      const target = one.client.from(table);
      const results = await Promise.all([
        target.insert({ visitor_id }), target.update({ visitor_id }).eq('visitor_id', visitor_id),
        target.delete().eq('visitor_id', visitor_id),
      ]);
      for (const result of results) assert.equal(result.error?.code, '42501', table);
    }
  }
});

test('a concurrent duplicate and a sequential retry open the next job exactly once', async () => {
  const [one] = visitors;
  const project = await findSeed(one, 'DEMO02');
  const id = randomUUID();
  const results = await Promise.all(['first', 'second'].map(() => action(one, project, 'inspector', 'pass', { id })));
  assert.ok(results.every(result => result.state.jobs[1].agency === 'PWD'));
  await action(one, project, 'inspector', 'pass', { id });
  const events = await rows(one, 'events', { project_id: project.id });
  assert.equal(events.filter(e => e.payload.type === 'offered' && e.payload.jobId === project.id + '-J2').length, 1);
  assert.equal(events.filter(e => e.request_id === id).length, 1);
  assert.equal(new Set(events.map(e => e.step)).size, events.length);
});

test('wrong agency is refused even when the payload claims the assigned agency', async () => {
  const [one] = visitors;
  const project = await findSeed(one, 'DEMO01');
  await action(one, project, 'agency-pwd', 'accept', { actor: 'DJB', agency: 'DJB' }, 409);
});

test('server ignores browser ward, agency and staff and classifies the pin', async () => {
  const [one] = visitors;
  const extra = { ward: 'Demo Ward B', staffId: 'PW02', agency: 'PWD', asset_id: 'DEMO02', coverage: 'outside' };
  await account(one, { kind: 'create', confirmed: true, report: { problem_type: 'garbage' } }, 400);
  const requestId = randomUUID();
  const [report, duplicate] = await Promise.all([
    confirmed(one, extra, requestId),
    confirmed(one, extra, requestId),
  ]);
  assert.equal(duplicate.state.id, report.state.id);
  assert.equal((await confirmed(one, extra, requestId)).state.id, report.state.id);
  assert.equal((await rows(one, 'projects', { create_request_id: requestId })).length, 1);
  assert.equal(report.ward, 'Demo Ward A');
  assert.equal(report.state.jobs[0].agency, 'MCD');
  assert.notEqual(report.state.jobs[0].staffId, 'PW02');
  for (const testCase of [
    { pin: null, expected: 'unknown' },
    { pin: { lat: 19.07, lon: 72.87 }, expected: 'outside' },
  ]) {
    const result = await confirmed(one, { pin: testCase.pin, pinConfirmed: true });
    assert.equal(result.coverage, testCase.expected);
    assert.equal(result.state.jobs.length, 0);
  }
});

test('shared links omit private fields and exact pins', async () => {
  const [one] = visitors;
  const photo = await upload(one);
  assert.equal(photo.status, 200);
  const created = await confirmed(one, { photoPath: photo.data.path });
  const shared = await account(one, { kind: 'share', projectId: created.state.id });
  const response = await fetch(url + '/functions/v1/public-data/' + shared.token);
  assert.equal(response.status, 200);
  const body = await response.text();
  const view = JSON.parse(body);
  assert.equal(view.location.lat, 28.614);
  assert.equal(view.location.lon, 77.204);
  for (const banned of [one.id, photo.data.path, 'Made-up private words', '28.61427', '77.20418', 'staffId', 'contact_code', 'visitor_id']) {
    assert.ok(!body.includes(banned), 'Shared response has a private field.');
  }
  assert.match(body, /post/);
});

test('uploads reject oversized, non-image and mislabeled files', async () => {
  const [one] = visitors;
  assert.equal((await upload(one, Buffer.alloc(5 * 1024 * 1024 + 1))).status, 413);
  assert.equal((await upload(one, Buffer.from('not an image'), 'text/plain')).status, 415);
  assert.equal((await upload(one, Buffer.from('not an image'))).status, 415);
});

test('DEMO01 starts at DJB and reaches citizen confirmation through two checks', async () => {
  const [one] = visitors;
  const project = await findSeed(one, 'DEMO01');
  const original = await rows(one, 'reports', { project_id: project.id });
  assert.equal(original[0].confirmed_type, 'sewer');
  const offered = await rows(one, 'events', { project_id: project.id });
  assert.deepEqual(offered.filter(row => row.payload.type === 'offered').map(row => row.payload.agency), ['DJB']);
  await action(one, project, 'agency-djb', 'refuse', { target: 'MCD', reason: 'Fictional attempt' }, 400);
  for (const [role, suffix] of [['agency-djb', '-J1'], ['agency-mcd', '-J2']]) {
    const jobId = project.id + suffix;
    await action(one, project, role, 'accept', { jobId });
    await action(one, project, role, 'start', { jobId, correctedType: suffix === '-J1' ? 'sewer' : undefined });
    await action(one, project, role, 'submit', { jobId, proof });
    await action(one, project, 'inspector', 'pass', { jobId });
  }
  const fixed = await action(one, project, 'citizen', 'fixed');
  assert.equal(fixed.state.status, 'confirmed_fixed');
});

test('Reset removes only the caller’s rows and photos', async () => {
  const [one, two] = visitors;
  const twoBefore = await rows(two, 'projects');
  const onePhoto = await upload(one);
  const twoPhoto = await upload(two);
  assert.equal(onePhoto.status, 200);
  assert.equal(twoPhoto.status, 200);
  await account(one, { kind: 'reset' });
  for (const table of titles) assert.deepEqual(await rows(one, table), [], table);
  assert.ok((await one.client.storage.from('civic-photos').download(onePhoto.data.path)).error);
  assert.ok(!(await two.client.storage.from('civic-photos').download(twoPhoto.data.path)).error);
  assert.deepEqual(await rows(two, 'projects'), twoBefore);
});

test('the same project share link works across concurrent calls and ends on reset', async () => {
  const [one] = visitors;
  const created = await confirmed(one);
  const body = { kind: 'share', projectId: created.state.id };
  const [first, second] = await Promise.all([account(one, body), account(one, body)]);
  assert.ok(first.token === second.token, 'Concurrent calls return one link.');
  assert.ok((await account(one, body)).token === first.token, 'A later call returns the same link.');
  const link = url + '/functions/v1/public-data/' + first.token;
  assert.equal((await fetch(link)).status, 200);
  await account(one, { kind: 'reset' });
  assert.equal((await fetch(link)).status, 404);
});

test('20 reports exclude seed projects and an existing request can retry at the limit', async () => {
  const [one] = visitors;
  await account(one, { kind: 'seed' });
  const requests = Array.from({ length: 20 }, () => randomUUID());
  for (const id of requests) await confirmed(one, {}, id);
  const existing = await confirmed(one, {}, requests[0]);
  assert.equal((await rows(one, 'projects', { create_request_id: requests[0] }))[0].id, existing.state.id);
  const rejected = await account(one, { kind: 'create', confirmed: true, requestId: randomUUID(),
    report: { problem_type: 'garbage' } }, 429);
  assert.match(rejected.error, /20 reports/);
  assert.equal((await rows(one, 'projects')).length, 28);
});

test('concurrent photo uploads stop at 20 stored photos', async () => {
  const [, two] = visitors;
  const storage = two.client.storage.from('civic-photos');
  const previous = await storage.list(two.id);
  assert.ok(!previous.error);
  for (let count = previous.data.length; count < 19; count++) assert.equal((await upload(two)).status, 200);
  const last = await Promise.all([upload(two), upload(two)]);
  assert.deepEqual(last.map(result => result.status).sort(), [200, 429]);
  assert.match(last.find(result => result.status === 429).data.error, /20 photos/);
  assert.equal((await storage.list(two.id)).data.length, 20);
});

test('the newest sample event is today in Kolkata and the earlier gaps are preserved', async () => {
  const [one] = visitors;
  const demo = await findSeed(one, 'DEMO02');
  const ordered = (await rows(one, 'events', { project_id: demo.id })).sort((a, b) => a.step - b.step);
  const days = ordered.map(event => event.payload.day);
  assert.equal(days.at(-1), day);
  assert.deepEqual(days.map(value => (Date.parse(day) - Date.parse(value)) / 86_400_000), [3, 3, 2, 2, 0]);
});

test('missing, fake, publishable-only and fake retention credentials all get 401', async () => {
  async function request(body, options = {}) {
    return (await fetch(url + '/functions/v1/project-action', {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...options }, body: JSON.stringify(body),
    })).status;
  }
  assert.equal(await request({ kind: 'seed' }), 401);
  assert.equal(await request({ kind: 'seed' }, { Authorization: 'Bearer invalid-demo-token' }), 401);
  assert.equal(await request({ kind: 'seed' }, { apikey: key }), 401);
  assert.equal(await request({ kind: 'retention' }, { Authorization: 'Bearer invalid-retention-token' }), 401);
});

test('scheduled cleanup removes the aged visitor but keeps the fresh visitor', { timeout: 150000 }, async () => {
  const [one, two] = visitors;
  await account(one, { kind: 'seed' });
  const photo = await upload(one);
  assert.equal(photo.status, 200);
  await writeFile(checkpoint, JSON.stringify({ oldVisitor: one.id, freshVisitor: two.id, phase: 'age-old-and-trigger-cron' }), { mode: 0o600 });
  for (let attempt = 0; attempt < 60; attempt++) {
    const { data } = await one.client.auth.getUser(one.token);
    if (!data.user && !(await rows(one, 'projects')).length) break;
    await delay(2000);
  }
  assert.equal((await one.client.auth.getUser(one.token)).data.user, null);
  for (const table of titles) assert.deepEqual(await rows(one, table), [], table);
  assert.ok((await one.client.storage.from('civic-photos').download(photo.data.path)).error);
  assert.ok((await two.client.auth.getUser(two.token)).data.user);
  assert.equal((await rows(two, 'projects')).length, 8);
});
