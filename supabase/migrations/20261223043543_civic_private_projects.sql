create table public.projects (
  id uuid primary key,
  visitor_id uuid not null references auth.users(id) on delete cascade,
  seed_key text,
  create_request_id uuid not null,
  road text not null,
  public_location jsonb,
  share_token text unique,
  created_at timestamptz not null default now(),
  unique (id, visitor_id),
  unique (visitor_id, seed_key),
  unique (visitor_id, create_request_id)
);

create table public.reports (
  project_id uuid primary key,
  visitor_id uuid not null,
  confirmed_type text not null,
  private_text text not null,
  exact_pin jsonb,
  photo_path text,
  answers jsonb not null default '{}',
  created_at timestamptz not null default now(),
  foreign key (project_id, visitor_id) references public.projects(id, visitor_id) on delete cascade
);

create table public.events (
  project_id uuid not null,
  visitor_id uuid not null,
  step integer not null check (step > 0),
  request_id uuid,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  recorded_at timestamptz not null default now(),
  primary key (project_id, step),
  unique (project_id, request_id),
  foreign key (project_id, visitor_id) references public.projects(id, visitor_id) on delete cascade
);

create table public.ai_usage (
  id bigint generated always as identity primary key,
  visitor_id uuid not null references auth.users(id) on delete cascade,
  usage_day date not null,
  reserved_requests integer not null default 0 check (reserved_requests >= 0),
  text_length integer not null default 0 check (text_length >= 0),
  provider text not null,
  unique (visitor_id, usage_day, provider)
);

create index civic_reports_visitor on public.reports (visitor_id);
create index civic_events_visitor on public.events (visitor_id);

alter table public.projects enable row level security;
alter table public.reports enable row level security;
alter table public.events enable row level security;
alter table public.ai_usage enable row level security;

revoke all on public.projects, public.reports, public.events, public.ai_usage
  from public, anon, authenticated, service_role;
grant select on public.projects, public.reports, public.events, public.ai_usage to authenticated;
grant select, insert, update, delete on public.projects to service_role;
grant select, insert on public.reports, public.events to service_role;
grant select, delete on public.ai_usage to service_role;

create policy projects_read_own on public.projects for select to authenticated using ((select auth.uid()) = visitor_id);
create policy reports_read_own on public.reports for select to authenticated using ((select auth.uid()) = visitor_id);
create policy events_read_own on public.events for select to authenticated using ((select auth.uid()) = visitor_id);
create policy ai_usage_read_own on public.ai_usage for select to authenticated using ((select auth.uid()) = visitor_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('civic-photos', 'civic-photos', false, 5242880, array['image/jpeg','image/png','image/webp']);

create policy civic_photos_read_own on storage.objects for select to authenticated
using (bucket_id = 'civic-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- All write routines run as the Edge Function service role. Browsers cannot invoke them.
create function public.civic_create(p_visitor uuid, p_batch jsonb)
returns uuid[] language plpgsql security invoker set search_path = '' as $$
declare
  item jsonb;
  project uuid;
  result uuid[] := '{}';
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_visitor::text, 0));
  for item in select value from pg_catalog.jsonb_array_elements(p_batch) loop
    select p.id into project from public.projects p
    where p.visitor_id = p_visitor and (p.seed_key = item->>'seedKey' or p.create_request_id = (item->>'requestId')::uuid);
    if not found then
      if item->>'seedKey' is null and (
        select count(*) from public.projects where visitor_id = p_visitor and seed_key is null
      ) >= 20 then
        raise sqlstate 'PT429' using message = 'You can keep up to 20 reports.';
      end if;
      insert into public.projects (id, visitor_id, seed_key, create_request_id, road, public_location)
      values ((item->>'id')::uuid, p_visitor, item->>'seedKey', (item->>'requestId')::uuid, item->>'road',
        nullif(item->'location', 'null'::jsonb))
      returning id into project;
      insert into public.reports (project_id, visitor_id, confirmed_type, private_text, exact_pin, photo_path, answers)
      values (project, p_visitor, item->>'problemType', item->>'text', nullif(item->'pin', 'null'::jsonb),
        item->>'photoPath', item->'answers');
      insert into public.events (project_id, visitor_id, step, payload)
      select project, p_visitor, ordinal::integer, event
      from pg_catalog.jsonb_array_elements(item->'history') with ordinality as entries(event, ordinal);
    end if;
    result := pg_catalog.array_append(result, project);
  end loop;
  return result;
end;
$$;

-- TypeScript validates a snapshot. This lock and version check make its commit atomic.
create function public.civic_append(p_visitor uuid, p_project uuid, p_request uuid, p_step integer, p_events jsonb)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  current_step integer;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_visitor::text, 0));
  perform 1 from public.projects where id = p_project and visitor_id = p_visitor for update;
  if not found then return 'missing'; end if;
  if exists (select 1 from public.events where project_id = p_project and request_id = p_request) then
    return 'duplicate';
  end if;
  select coalesce(max(step), 0) into current_step from public.events where project_id = p_project;
  if current_step <> p_step then return 'retry'; end if;
  if pg_catalog.jsonb_array_length(p_events) < 1 then raise exception 'Empty event batch'; end if;
  insert into public.events (project_id, visitor_id, step, request_id, payload)
  select p_project, p_visitor, current_step + ordinal::integer,
    case when ordinal = 1 then p_request end, event
  from pg_catalog.jsonb_array_elements(p_events) with ordinality as entries(event, ordinal);
  return 'saved';
end;
$$;

create function public.civic_reset(p_visitor uuid)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_visitor::text, 0));
  delete from public.projects where visitor_id = p_visitor;
  delete from public.ai_usage where visitor_id = p_visitor;
end;
$$;

revoke execute on function public.civic_create(uuid, jsonb), public.civic_append(uuid, uuid, uuid, integer, jsonb),
  public.civic_reset(uuid) from public, anon, authenticated;
grant execute on function public.civic_create(uuid, jsonb), public.civic_append(uuid, uuid, uuid, integer, jsonb),
  public.civic_reset(uuid) to service_role;
