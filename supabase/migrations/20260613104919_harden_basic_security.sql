alter table public.profiles
  add column status text not null default 'active';

update public.profiles
set name = left(
  coalesce(
    nullif(btrim(name), ''),
    split_part(lower(email), '@', 1)
  ),
  40
);

alter table public.profiles
  add constraint profiles_status_check
  check (status in ('active', 'blocked')),
  add constraint profiles_name_length_check
  check (char_length(btrim(name)) between 1 and 40);

alter table public.matches
  drop constraint if exists matches_score_a_check,
  drop constraint if exists matches_score_b_check,
  add constraint matches_score_a_check
    check (score_a is null or score_a between 0 and 99),
  add constraint matches_score_b_check
    check (score_b is null or score_b between 0 and 99);

alter table public.predictions
  drop constraint if exists predictions_guess_a_check,
  drop constraint if exists predictions_guess_b_check,
  add constraint predictions_guess_a_check check (guess_a between 0 and 99),
  add constraint predictions_guess_b_check check (guess_b between 0 and 99);

create table private.app_settings (
  singleton boolean primary key default true check (singleton),
  signups_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table private.app_settings enable row level security;

insert into private.app_settings (singleton, signups_enabled)
values (true, true);

revoke all on table private.app_settings from public, anon, authenticated;

create or replace function private.set_app_settings_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_app_settings_updated_at
before update on private.app_settings
for each row execute function private.set_app_settings_updated_at();

create or replace function private.hook_before_user_created(event jsonb)
returns jsonb
language plpgsql
security definer
stable
set search_path = pg_catalog, pg_temp
as $$
declare
  allow_signups boolean;
begin
  select settings.signups_enabled
  into allow_signups
  from private.app_settings as settings
  where settings.singleton;

  if coalesce(allow_signups, false) then
    return '{}'::jsonb;
  end if;

  return jsonb_build_object(
    'error', jsonb_build_object(
      'http_code', 403,
      'message', 'Novos cadastros estao temporariamente suspensos.'
    )
  );
end;
$$;

revoke execute on function private.hook_before_user_created(jsonb)
from public, anon, authenticated;

grant usage on schema private to supabase_auth_admin;
grant execute on function private.hook_before_user_created(jsonb)
to supabase_auth_admin;

create or replace function private.is_active_user(uid uuid default auth.uid())
returns boolean
language sql
security definer
stable
set search_path = pg_catalog, pg_temp
as $$
  select exists (
    select 1
    from public.profiles as profile
    where profile.id = uid
      and profile.status = 'active'
  );
$$;

revoke execute on function private.is_active_user(uuid)
from public, anon, authenticated;

grant execute on function private.is_active_user(uuid) to authenticated;

create or replace function private.is_admin(uid uuid default auth.uid())
returns boolean
language sql
security definer
stable
set search_path = pg_catalog, pg_temp
as $$
  select exists (
    select 1
    from public.profiles as profile
    where profile.id = uid
      and profile.role = 'admin'
      and profile.status = 'active'
  );
$$;

revoke execute on function private.is_admin(uuid)
from public, anon, authenticated;

grant execute on function private.is_admin(uuid) to authenticated;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  allow_signups boolean;
  allowed_role text;
  profile_name text;
  profile_avatar_url text;
begin
  select settings.signups_enabled
  into allow_signups
  from private.app_settings as settings
  where settings.singleton;

  if not coalesce(allow_signups, false) then
    raise exception 'signups_disabled'
      using detail = 'Novos cadastros estao temporariamente suspensos.';
  end if;

  if new.email is null
    or coalesce(new.raw_app_meta_data ->> 'provider', '') <> 'google' then
    raise exception 'google_auth_required'
      using detail = 'Use o login com Google para acessar o bolao.';
  end if;

  select allowed.role
  into allowed_role
  from public.allowed_emails as allowed
  where allowed.email = lower(new.email);

  if allowed_role is null then
    allowed_role := 'user';
  end if;

  profile_name := left(
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(lower(new.email), '@', 1)
    ),
    40
  );
  profile_avatar_url := private.get_google_avatar_url(new.raw_user_meta_data);

  insert into public.profiles (id, name, email, role, avatar_url, status)
  values (
    new.id,
    profile_name,
    lower(new.email),
    allowed_role,
    profile_avatar_url,
    'active'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke execute on function private.handle_new_user()
from public, anon, authenticated;

create or replace function private.enforce_profile_update()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  sanitized_avatar_url text;
begin
  if new.id is distinct from old.id then
    raise exception 'profile_id_is_immutable';
  end if;

  if not private.is_admin() then
    if new.email is distinct from old.email
      or new.role is distinct from old.role
      or new.status is distinct from old.status
      or new.created_at is distinct from old.created_at then
      raise exception 'profile_restricted_fields_are_immutable';
    end if;
  end if;

  new.name := btrim(new.name);

  if new.avatar_url is not null then
    sanitized_avatar_url := private.get_google_avatar_url(
      jsonb_build_object('avatar_url', new.avatar_url)
    );

    if sanitized_avatar_url is null then
      raise exception 'invalid_google_avatar_url';
    end if;

    new.avatar_url := sanitized_avatar_url;
  end if;

  new.email := lower(new.email);
  return new;
end;
$$;

revoke execute on function private.enforce_profile_update()
from public, anon, authenticated;

drop policy if exists "Admins can update profiles" on public.profiles;

create policy "Admins can update profiles"
on public.profiles for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy "Only active users can access allowed emails"
on public.allowed_emails
as restrictive
for all
to authenticated
using ((select private.is_active_user()))
with check ((select private.is_active_user()));

create policy "Only active users can update profiles"
on public.profiles
as restrictive
for update
to authenticated
using ((select private.is_active_user()))
with check ((select private.is_active_user()));

create policy "Only active users can access matches"
on public.matches
as restrictive
for all
to authenticated
using ((select private.is_active_user()))
with check ((select private.is_active_user()));

create policy "Only active users can access predictions"
on public.predictions
as restrictive
for all
to authenticated
using ((select private.is_active_user()))
with check ((select private.is_active_user()));

create or replace function private.get_ranking()
returns table (
  user_id uuid,
  name text,
  total_points int,
  exact_scores int,
  correct_results int,
  avatar_url text
)
language sql
security definer
stable
set search_path = pg_catalog, pg_temp
as $$
  select
    profile.id as user_id,
    profile.name,
    coalesce(sum(prediction.points), 0)::int as total_points,
    count(prediction.id) filter (where prediction.is_exact)::int as exact_scores,
    count(prediction.id) filter (where prediction.is_result)::int as correct_results,
    profile.avatar_url
  from public.profiles as profile
  left join public.predictions as prediction on prediction.user_id = profile.id
  where (select private.is_google_user())
    and (select private.is_active_user())
    and profile.status = 'active'
    and profile.role in ('user', 'admin')
  group by profile.id, profile.name, profile.avatar_url
  order by
    coalesce(sum(prediction.points), 0) desc,
    count(prediction.id) filter (where prediction.is_exact) desc,
    count(prediction.id) filter (where prediction.is_result) desc,
    profile.name asc;
$$;

revoke execute on function private.get_ranking()
from public, anon, authenticated;

grant execute on function private.get_ranking() to authenticated;
