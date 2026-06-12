create or replace function private.is_google_user()
returns boolean
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
  select coalesce(
    auth.jwt() -> 'app_metadata' ->> 'provider' = 'google',
    false
  );
$$;

revoke execute on function private.is_google_user()
from public, anon, authenticated;

grant execute on function private.is_google_user()
to authenticated;

create policy "Only Google users can access allowed emails"
on public.allowed_emails
as restrictive
for all
to authenticated
using ((select private.is_google_user()))
with check ((select private.is_google_user()));

create policy "Only Google users can access profiles"
on public.profiles
as restrictive
for all
to authenticated
using ((select private.is_google_user()))
with check ((select private.is_google_user()));

create policy "Only Google users can access matches"
on public.matches
as restrictive
for all
to authenticated
using ((select private.is_google_user()))
with check ((select private.is_google_user()));

create policy "Only Google users can access predictions"
on public.predictions
as restrictive
for all
to authenticated
using ((select private.is_google_user()))
with check ((select private.is_google_user()));
