create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create schema if not exists civic_internal;
revoke all on schema civic_internal from public, anon, authenticated;
grant usage on schema civic_internal to service_role;

select vault.create_secret(
  encode(extensions.gen_random_bytes(32), 'hex'),
  'civic_cleaner_token',
  'Authenticates the hourly civic demo retention request.'
);

-- This function runs only through the service-role wrapper and returns only eligible user IDs.
create function civic_internal.expired_visitors()
returns setof uuid language sql security definer set search_path = '' as $$
  select u.id from auth.users u
  where u.is_anonymous and u.created_at <= now() - interval '7 days'
  order by u.created_at, u.id
  limit 100;
$$;

create function civic_internal.valid_cleaner(p_token text)
returns boolean language sql security definer set search_path = '' as $$
  select exists (
    select 1 from vault.decrypted_secrets s where s.name = 'civic_cleaner_token'
    and s.decrypted_secret = p_token
  );
$$;

create function public.civic_expired_visitors()
returns setof uuid language sql security invoker set search_path = '' as $$
  select civic_internal.expired_visitors();
$$;

create function public.civic_valid_cleaner(p_token text)
returns boolean language sql security invoker set search_path = '' as $$
  select civic_internal.valid_cleaner(p_token);
$$;

revoke execute on function civic_internal.expired_visitors(), civic_internal.valid_cleaner(text),
  public.civic_expired_visitors(), public.civic_valid_cleaner(text) from public, anon, authenticated;
grant execute on function civic_internal.expired_visitors(), civic_internal.valid_cleaner(text),
  public.civic_expired_visitors(), public.civic_valid_cleaner(text) to service_role;

create function civic_internal.run_cleanup()
returns bigint language sql security invoker set search_path = '' as $$
  select net.http_post(
    url := 'https://kwqlvrvnsngevoluqqud.supabase.co/functions/v1/project-action',
    headers := jsonb_build_object('Authorization', 'Bearer ' || s.decrypted_secret, 'Content-Type', 'application/json'),
    body := '{"kind":"retention"}'::jsonb,
    timeout_milliseconds := 120000
  ) from vault.decrypted_secrets s where s.name = 'civic_cleaner_token';
$$;

revoke execute on function civic_internal.run_cleanup() from public, anon, authenticated, service_role;
select cron.schedule('civic-expire-visitors', '15 * * * *', 'select civic_internal.run_cleanup()');
