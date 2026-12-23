import assert from 'node:assert/strict';
import console from 'node:console';
import { URL, fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const bin = name => process.env.PG_BIN ? join(process.env.PG_BIN, name) : name;
const directory = await mkdtemp('/tmp/civic-sort-db-');
const store = join(directory, 'data');
const migrations = new URL('../supabase/migrations/', import.meta.url);
const base = new URL('20261223043543_civic_private_projects.sql', migrations);
const quota = new URL('20261223183716_civic_report_sort_limits.sql', migrations);
const views = new URL('20261224120000_civic_server_views.sql', migrations);
const databaseArgs = ['-h', directory, '-U', 'postgres', '-d', 'postgres', '-XqAt', '-v', 'ON_ERROR_STOP=1'];
const psql = async (...args) => (await run(bin('psql'), [...databaseArgs, ...args])).stdout.trim();
const sql = statement => psql('-c', statement);
const id = number => '10000000-0000-0000-0000-' + String(number).padStart(12, '0');
const reserve = (number, concurrent = false) => sql(
  `begin; set local role service_role; select public.civic_reserve_report_sort('${id(number)}');` +
  (concurrent ? ' select from pg_sleep(0.2);' : '') + ' commit;',
).then(output => output.trim().split('\n')[0]);
let started = false;

try {
  await run(bin('initdb'), ['-D', store, '-U', 'postgres', '-A', 'trust', '--locale=C']);
  await run(bin('pg_ctl'), ['-D', store, '-l', join(directory, 'log'), '-o', `-k ${directory} -c listen_addresses=''`, '-w', 'start']);
  started = true;
  await sql(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth to authenticated;
    create schema storage;
    create table storage.buckets(id text, name text, public bool, file_size_limit int, allowed_mime_types text[]);
    create table storage.objects(bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant usage on schema storage to anon, authenticated, service_role;
    grant select on storage.objects to anon, authenticated, service_role;
    create function storage.foldername(text) returns text[] language sql as 'select string_to_array($1, ''/'')';
    create schema civic_internal;
    revoke all on schema civic_internal from public, anon, authenticated;
    grant usage on schema civic_internal to service_role;
  `);
  await psql('-f', fileURLToPath(base));
  await psql('-f', fileURLToPath(quota));
  await sql(`insert into auth.users select ('10000000-0000-0000-0000-' || lpad(i::text,12,'0'))::uuid
    from generate_series(1,12) as i;`);

  // Exercise the same transaction used for a correction or a check and its following offer.
  const batch = JSON.stringify([{ type: 'passed', jobId: 'demo-J1' },
    { type: 'offered', jobId: 'demo-J2', agency: 'MCD' }]);
  for (const [project, requests, expected] of [
    [id(30), [id(40), id(40)], ['duplicate', 'saved']],
    [id(31), [id(41), id(42)], ['retry', 'saved']],
  ]) {
    const fixture = JSON.stringify([{ id: project, requestId: project, road: 'Demo Test Road',
      problemType: 'sewer', text: 'Fictional report', answers: {}, history: [{ type: 'created' }] }]);
    await sql(`set role service_role; select public.civic_create('${id(1)}', '${fixture}');`);
    const append = request => sql(`begin; set local role service_role;
      select public.civic_append('${id(1)}', '${project}', '${request}', 1, '${batch}');
      select from pg_sleep(0.2); commit;`).then(output => output.split('\n')[0]);
    assert.deepEqual((await Promise.all(requests.map(append))).sort(), expected);
    assert.equal(await sql(`select count(*) from public.events where project_id = '${project}' and payload->>'type' = 'offered';`), '1');
  }
  console.log('PASS simultaneous retries and distinct stale requests each saved one offer.');

  for (const role of ['anon', 'authenticated']) {
    await assert.rejects(sql(`set role ${role}; select public.civic_reserve_report_sort('${id(1)}');`), /permission denied/);
    await assert.rejects(sql(`set role ${role}; select * from civic_internal.report_sort_site_daily;`), /permission denied/);
    await assert.rejects(sql(`set role ${role}; select * from civic_internal.report_sort_visitor_daily;`), /permission denied/);
  }
  console.log('PASS both browser roles are denied the RPC and both counter tables.');

  const firstBatch = await sql(`set role service_role; select public.civic_reserve_report_sort('${id(1)}') from generate_series(1,19);`);
  assert.equal(firstBatch.split('\n').filter(status => status === 'reserved').length, 19);
  assert.deepEqual((await Promise.all([reserve(1, true), reserve(1, true)])).sort(), ['reserved', 'visitor_limit']);
  assert.equal(await sql('select requests from civic_internal.report_sort_site_daily;'), '20');
  console.log('PASS concurrent requests could reserve only one 20th visitor request.');

  await sql(`insert into public.ai_usage(visitor_id,usage_day,provider) values ('${id(1)}',current_date,'fixture');`);
  await sql(`set role service_role; select public.civic_reset('${id(1)}');`);
  assert.equal(await sql('select count(*) from public.ai_usage;'), '0');
  assert.equal(await reserve(1), 'visitor_limit');
  assert.equal(await sql('select requests from civic_internal.report_sort_site_daily;'), '20');
  console.log('PASS Reset cleared old usage rows without restoring visitor allowance or reducing the site total.');

  const remaining = await sql(`set role service_role; select public.civic_reserve_report_sort(
    ('10000000-0000-0000-0000-' || lpad(visitor::text,12,'0'))::uuid)
    from generate_series(2,10) as visitor cross join generate_series(1,20) as attempt
    where visitor < 10 or attempt < 20;`);
  assert.equal(remaining.split('\n').filter(status => status === 'reserved').length, 179);
  assert.deepEqual((await Promise.all([reserve(11, true), reserve(12, true)])).sort(), ['reserved', 'site_limit']);
  assert.equal(await sql('select requests from civic_internal.report_sort_site_daily;'), '200');
  console.log('PASS concurrent visitors could reserve only one 200th site request.');

  await sql(`delete from auth.users where id = '${id(1)}';`);
  assert.equal(await sql(`select count(*) from civic_internal.report_sort_visitor_daily where visitor_id = '${id(1)}';`), '0');
  assert.equal(await sql('select requests from civic_internal.report_sort_site_daily;'), '200');
  console.log('PASS visitor deletion cascades to the visitor quota and leaves the anonymous site total.');

  const visitor = id(2);
  const project = id(32);
  const fixture = JSON.stringify([{ id: project, requestId: project, road: 'Fictional Lane',
    problemType: 'sewer', text: 'Private test report', answers: {}, history: [{ type: 'created' }] }]);
  await sql(`set role service_role; select public.civic_create('${visitor}', '${fixture}');`);
  await sql(`
    insert into public.ai_usage(visitor_id,usage_day,provider) values ('${visitor}',current_date,'fixture');
    insert into storage.objects values ('civic-photos','${visitor}/01'), ('unrelated-photos','fixture');
  `);
  const browser = (role, statement) =>
    sql(`set role ${role}; set "request.jwt.claim.sub" = '${visitor}'; ${statement}`);
  assert.equal(await browser('authenticated', 'select count(*) from public.projects;'), '1');
  assert.equal(await browser('authenticated', "select count(*) from storage.objects where bucket_id = 'civic-photos';"), '1');
  await psql('-f', fileURLToPath(views));
  await sql('create policy unrelated_storage_access on storage.objects for select to anon, authenticated using (true);');
  for (const role of ['anon', 'authenticated']) {
    for (const table of ['projects', 'reports', 'events', 'ai_usage']) {
      await assert.rejects(browser(role, `select * from public.${table};`), /permission denied/);
    }
    assert.equal(await browser(role, "select count(*) from storage.objects where bucket_id = 'civic-photos';"), '0');
    assert.equal(await browser(role, "select count(*) from storage.objects where bucket_id = 'unrelated-photos';"), '1');
  }
  assert.equal(await sql(`select count(*) from pg_class where oid in ('public.projects'::regclass,
    'public.reports'::regclass, 'public.events'::regclass, 'public.ai_usage'::regclass, 'storage.objects'::regclass)
    and relrowsecurity;`), '5');
  assert.equal(await sql(`set role service_role; select count(*) from public.reports where project_id = '${project}';`), '1');
  assert.equal(await sql("set role service_role; select count(*) from storage.objects where bucket_id = 'civic-photos';"), '1');
  console.log('PASS both browser roles lose private table and photo reads while RLS and service access remain active.');
} finally {
  if (started) await run(bin('pg_ctl'), ['-D', store, '-m', 'fast', '-w', 'stop']);
  await rm(directory, { recursive: true, force: true });
}
