alter table public.profiles
  add column if not exists avatar_url text;

create or replace function private.get_google_avatar_url(metadata jsonb)
returns text
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
  select case
    when candidate ~ '^https://lh[0-9][.]googleusercontent[.]com/' then left(candidate, 500)
    else null
  end
  from (
    select coalesce(
      nullif(btrim(metadata ->> 'avatar_url'), ''),
      nullif(btrim(metadata ->> 'picture'), '')
    ) as candidate
  ) as avatar_source;
$$;

revoke execute on function private.get_google_avatar_url(jsonb)
from public, anon, authenticated;

update public.profiles p
set avatar_url = private.get_google_avatar_url(u.raw_user_meta_data)
from auth.users u
where p.id = u.id
  and p.avatar_url is null
  and private.get_google_avatar_url(u.raw_user_meta_data) is not null;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  allowed_role text;
  profile_name text;
  profile_avatar_url text;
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
  profile_avatar_url := private.get_google_avatar_url(new.raw_user_meta_data);

  insert into public.profiles (id, name, email, role, avatar_url)
  values (
    new.id,
    profile_name,
    lower(new.email),
    allowed_role,
    profile_avatar_url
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
set search_path = public, pg_temp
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
      or new.created_at is distinct from old.created_at then
      raise exception 'profile_restricted_fields_are_immutable';
    end if;
  end if;

  if new.avatar_url is not null then
    sanitized_avatar_url :=
      private.get_google_avatar_url(jsonb_build_object('avatar_url', new.avatar_url));

    if sanitized_avatar_url is null then
      raise exception 'invalid_google_avatar_url';
    end if;

    new.avatar_url := sanitized_avatar_url;
  end if;

  new.email = lower(new.email);
  return new;
end;
$$;

revoke execute on function private.enforce_profile_update()
from public, anon, authenticated;

drop view if exists public.ranking;
drop function if exists private.get_ranking();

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
set search_path = public, pg_temp
as $$
  select
    p.id as user_id,
    p.name,
    coalesce(sum(pr.points), 0)::int as total_points,
    count(pr.id) filter (where pr.is_exact)::int as exact_scores,
    count(pr.id) filter (where pr.is_result)::int as correct_results,
    p.avatar_url
  from public.profiles p
  left join public.predictions pr on pr.user_id = p.id
  where (select private.is_google_user())
    and p.role in ('user', 'admin')
  group by p.id, p.name, p.avatar_url
  order by
    coalesce(sum(pr.points), 0) desc,
    count(pr.id) filter (where pr.is_exact) desc,
    count(pr.id) filter (where pr.is_result) desc,
    p.name asc;
$$;

revoke execute on function private.get_ranking()
from public, anon, authenticated;

grant execute on function private.get_ranking()
to authenticated;

create or replace view public.ranking
with (security_invoker = true)
as
select
  user_id,
  name,
  total_points,
  exact_scores,
  correct_results,
  avatar_url
from private.get_ranking();

grant select on public.ranking to authenticated;
