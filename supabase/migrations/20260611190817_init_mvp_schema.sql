create schema if not exists private;

revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.allowed_emails (
  email text primary key check (email = lower(email)),
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  phase text not null,
  team_a text not null,
  team_b text not null,
  starts_at timestamptz not null,
  score_a int check (score_a is null or score_a >= 0),
  score_b int check (score_b is null or score_b >= 0),
  status text not null default 'scheduled' check (status in ('scheduled', 'finished')),
  multiplier int not null default 1 check (multiplier in (1, 2, 3)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.predictions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  match_id uuid not null references public.matches(id) on delete cascade,
  guess_a int not null check (guess_a >= 0),
  guess_b int not null check (guess_b >= 0),
  points int,
  is_exact boolean not null default false,
  is_result boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, match_id)
);

create index predictions_user_id_idx on public.predictions (user_id);
create index predictions_match_id_idx on public.predictions (match_id);
create index matches_starts_at_idx on public.matches (starts_at);

create or replace function private.is_admin(uid uuid default auth.uid())
returns boolean
language sql
security definer
stable
set search_path = public, pg_temp
as $$
  select coalesce(
    (select role = 'admin' from public.profiles where id = uid),
    false
  );
$$;

grant execute on function private.is_admin(uuid) to authenticated;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_matches_updated_at
before update on public.matches
for each row execute function private.set_updated_at();

create trigger set_predictions_updated_at
before update on public.predictions
for each row execute function private.set_updated_at();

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

  profile_name := coalesce(
    nullif(new.raw_user_meta_data ->> 'name', ''),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    split_part(lower(new.email), '@', 1)
  );

  insert into public.profiles (id, name, email, role)
  values (new.id, profile_name, lower(new.email), allowed_role);

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

create or replace function private.enforce_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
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

  new.email = lower(new.email);
  return new;
end;
$$;

create trigger enforce_profile_update
before update on public.profiles
for each row execute function private.enforce_profile_update();

create or replace function private.enforce_match_result()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.status = 'finished' and (new.score_a is null or new.score_b is null) then
    raise exception 'finished_match_requires_score';
  end if;

  return new;
end;
$$;

create trigger enforce_match_result
before insert or update on public.matches
for each row execute function private.enforce_match_result();

create or replace function private.calculate_prediction_points(
  guess_a int,
  guess_b int,
  score_a int,
  score_b int,
  multiplier int
)
returns table(points int, is_exact boolean, is_result boolean)
language plpgsql
immutable
set search_path = pg_catalog, pg_temp
as $$
declare
  exact_hit boolean;
  result_hit boolean;
  actual_draw boolean;
  base_points int := 0;
begin
  exact_hit := guess_a = score_a and guess_b = score_b;
  result_hit := sign(guess_a - guess_b) = sign(score_a - score_b);
  actual_draw := score_a = score_b;

  if exact_hit then
    base_points := case when actual_draw then 4 else 5 end;
  elsif result_hit then
    base_points := case when actual_draw then 2 else 3 end;
  end if;

  points := base_points * multiplier;
  is_exact := exact_hit;
  is_result := result_hit;
  return next;
end;
$$;

create or replace function private.enforce_prediction_write()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  match_row record;
  settling boolean;
begin
  settling := current_setting('app.settling_predictions', true) = 'true'
    and pg_trigger_depth() > 1;

  if tg_op = 'UPDATE' then
    if new.user_id is distinct from old.user_id
      or new.match_id is distinct from old.match_id then
      raise exception 'prediction_owner_and_match_are_immutable';
    end if;
  end if;

  if settling then
    if tg_op <> 'UPDATE' then
      raise exception 'prediction_settlement_only_updates_existing_rows';
    end if;

    if new.guess_a is distinct from old.guess_a
      or new.guess_b is distinct from old.guess_b
      or new.created_at is distinct from old.created_at then
      raise exception 'prediction_settlement_cannot_change_guess';
    end if;

    return new;
  end if;

  if auth.uid() is null then
    raise exception 'auth_required';
  end if;

  if new.user_id is distinct from auth.uid() then
    raise exception 'prediction_user_must_match_auth_user';
  end if;

  select starts_at, status into match_row
  from public.matches
  where id = new.match_id;

  if not found then
    raise exception 'match_not_found';
  end if;

  if now() >= match_row.starts_at then
    raise exception 'prediction_locked';
  end if;

  if tg_op = 'INSERT' then
    if new.points is not null
      or new.is_exact is distinct from false
      or new.is_result is distinct from false then
      raise exception 'prediction_points_are_database_managed';
    end if;
  elsif new.points is distinct from old.points
    or new.is_exact is distinct from old.is_exact
    or new.is_result is distinct from old.is_result then
    raise exception 'prediction_points_are_database_managed';
  end if;

  return new;
end;
$$;

create trigger enforce_prediction_write
before insert or update on public.predictions
for each row execute function private.enforce_prediction_write();

create or replace function private.settle_match_predictions()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform set_config('app.settling_predictions', 'true', true);

  if new.status = 'finished' then
    with scored as (
      select
        pr.id,
        result.points,
        result.is_exact,
        result.is_result
      from public.predictions pr
      cross join lateral private.calculate_prediction_points(
        pr.guess_a,
        pr.guess_b,
        new.score_a,
        new.score_b,
        new.multiplier
      ) as result
      where pr.match_id = new.id
    )
    update public.predictions pr
    set
      points = scored.points,
      is_exact = scored.is_exact,
      is_result = scored.is_result,
      updated_at = now()
    from scored
    where pr.id = scored.id;
  elsif old.status = 'finished' then
    update public.predictions pr
    set
      points = null,
      is_exact = false,
      is_result = false,
      updated_at = now()
    where pr.match_id = new.id;
  end if;

  return new;
end;
$$;

create trigger settle_match_predictions
after update of score_a, score_b, status, multiplier on public.matches
for each row execute function private.settle_match_predictions();

create or replace view public.ranking
with (security_invoker = true)
as
select
  p.id as user_id,
  p.name,
  coalesce(sum(pr.points), 0)::int as total_points,
  count(pr.id) filter (where pr.is_exact)::int as exact_scores,
  count(pr.id) filter (where pr.is_result)::int as correct_results
from public.profiles p
left join public.predictions pr on pr.user_id = p.id
group by p.id, p.name
order by
  coalesce(sum(pr.points), 0) desc,
  count(pr.id) filter (where pr.is_exact) desc,
  count(pr.id) filter (where pr.is_result) desc,
  p.name asc;

alter table public.allowed_emails enable row level security;
alter table public.profiles enable row level security;
alter table public.matches enable row level security;
alter table public.predictions enable row level security;

create policy "Admins can read allowed emails"
on public.allowed_emails for select to authenticated
using (private.is_admin());

create policy "Admins can insert allowed emails"
on public.allowed_emails for insert to authenticated
with check (private.is_admin());

create policy "Admins can update allowed emails"
on public.allowed_emails for update to authenticated
using (private.is_admin())
with check (private.is_admin());

create policy "Admins can delete allowed emails"
on public.allowed_emails for delete to authenticated
using (private.is_admin());

create policy "Authenticated users can read profiles"
on public.profiles for select to authenticated
using (true);

create policy "Users can update own profile"
on public.profiles for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "Authenticated users can read matches"
on public.matches for select to authenticated
using (true);

create policy "Admins can insert matches"
on public.matches for insert to authenticated
with check (private.is_admin());

create policy "Admins can update matches"
on public.matches for update to authenticated
using (private.is_admin())
with check (private.is_admin());

create policy "Admins can delete matches"
on public.matches for delete to authenticated
using (private.is_admin());

create policy "Users can read own or locked predictions"
on public.predictions for select to authenticated
using (
  user_id = (select auth.uid())
  or exists (
    select 1
    from public.matches m
    where m.id = match_id
      and (now() >= m.starts_at or m.status = 'finished')
  )
);

create policy "Users can insert own predictions"
on public.predictions for insert to authenticated
with check (user_id = (select auth.uid()));

create policy "Users can update own predictions"
on public.predictions for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.allowed_emails to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.matches to authenticated;
grant select, insert, update on public.predictions to authenticated;
grant select on public.ranking to authenticated;

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_admin(uuid) to authenticated;
