revoke select on public.projects, public.reports, public.events, public.ai_usage from public, anon, authenticated;
drop policy projects_read_own on public.projects;
drop policy reports_read_own on public.reports;
drop policy events_read_own on public.events;
drop policy ai_usage_read_own on public.ai_usage;

drop policy civic_photos_read_own on storage.objects;
create policy civic_photos_server_read on storage.objects
  as restrictive for select to anon, authenticated
  using (bucket_id <> 'civic-photos');
