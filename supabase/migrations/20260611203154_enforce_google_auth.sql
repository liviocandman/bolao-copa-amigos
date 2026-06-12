alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('user', 'admin'));

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  allowed_role text;
  profile_name text;
begin
  if new.email is null
    or coalesce(new.raw_app_meta_data ->> 'provider', '') <> 'google' then
    raise exception 'google_auth_required'
      using detail = 'Use o login com Google para acessar o bolao.';
  end if;

  select role into allowed_role
  from public.allowed_emails
  where email = lower(new.email);

  if allowed_role is null then
    raise exception 'email_not_allowed'
      using detail = 'Este email nao esta autorizado para o bolao.';
  end if;

  profile_name := left(
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(lower(new.email), '@', 1)
    ),
    40
  );

  insert into public.profiles (id, name, email, role)
  values (new.id, profile_name, lower(new.email), allowed_role)
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke execute on function private.handle_new_user()
from public, anon, authenticated;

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
