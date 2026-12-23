-- These counters live outside the browser Data API and contain no report text.
create table civic_internal.report_sort_site_daily (
  day date primary key,
  requests integer not null default 0 check (requests between 0 and 200)
);

create table civic_internal.report_sort_visitor_daily (
  visitor_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  requests integer not null check (requests between 1 and 20),
  primary key (visitor_id, day)
);

alter table civic_internal.report_sort_site_daily enable row level security;
alter table civic_internal.report_sort_visitor_daily enable row level security;
revoke all on civic_internal.report_sort_site_daily, civic_internal.report_sort_visitor_daily
  from public, anon, authenticated, service_role;
grant select, insert, update on civic_internal.report_sort_site_daily, civic_internal.report_sort_visitor_daily
  to service_role;

-- Both counters are reserved under the same site-day lock. The provider call is outside this transaction.
create function public.civic_reserve_report_sort(p_visitor uuid)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  usage_day date := (statement_timestamp() at time zone 'Asia/Kolkata')::date;
  site_requests integer;
begin
  insert into civic_internal.report_sort_site_daily(day) values (usage_day)
  on conflict (day) do nothing;

  select requests into site_requests from civic_internal.report_sort_site_daily
  where day = usage_day for update;
  if site_requests >= 200 then return 'site_limit'; end if;

  insert into civic_internal.report_sort_visitor_daily as visitor(visitor_id, day, requests)
  values (p_visitor, usage_day, 1)
  on conflict (visitor_id, day) do update set requests = visitor.requests + 1 where visitor.requests < 20;
  if not found then return 'visitor_limit'; end if;

  update civic_internal.report_sort_site_daily set requests = requests + 1 where day = usage_day;
  return 'reserved';
end;
$$;

revoke execute on function public.civic_reserve_report_sort(uuid) from public, anon, authenticated;
grant execute on function public.civic_reserve_report_sort(uuid) to service_role;
