begin;

-- Public visitors may read application content, but never prediction records.
grant select on table public.matches to anon;

create policy "Public can read matches"
on public.matches
for select
to anon, authenticated
using (true);

drop policy if exists "Only Google users can access matches"
on public.matches;

drop policy if exists "Only active users can access matches"
on public.matches;

create policy "Only Google users can insert matches"
on public.matches
as restrictive
for insert
to authenticated
with check ((select private.is_google_user()));

create policy "Only Google users can update matches"
on public.matches
as restrictive
for update
to authenticated
using ((select private.is_google_user()))
with check ((select private.is_google_user()));

create policy "Only Google users can delete matches"
on public.matches
as restrictive
for delete
to authenticated
using ((select private.is_google_user()));

create policy "Only active users can insert matches"
on public.matches
as restrictive
for insert
to authenticated
with check ((select private.is_active_user()));

create policy "Only active users can update matches"
on public.matches
as restrictive
for update
to authenticated
using ((select private.is_active_user()))
with check ((select private.is_active_user()));

create policy "Only active users can delete matches"
on public.matches
as restrictive
for delete
to authenticated
using ((select private.is_active_user()));

create or replace function private.get_ranking()
returns table(
  user_id uuid,
  name text,
  total_points integer,
  exact_scores integer,
  correct_results integer,
  avatar_url text
)
language sql
stable
security definer
set search_path to 'pg_catalog', 'pg_temp'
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
  where profile.status = 'active'
    and profile.role in ('user', 'admin')
  group by profile.id, profile.name, profile.avatar_url
  order by
    coalesce(sum(prediction.points), 0) desc,
    count(prediction.id) filter (where prediction.is_exact) desc,
    count(prediction.id) filter (where prediction.is_result) desc,
    profile.name asc;
$$;

grant usage on schema private to anon;
grant execute on function private.get_ranking() to anon;
grant select on table public.ranking to anon;

commit;
