drop policy if exists "Authenticated users can read profiles"
on public.profiles;

drop policy if exists "Users can read own profile"
on public.profiles;

drop policy if exists "Admins can read profiles"
on public.profiles;

create policy "Users can read own profile"
on public.profiles for select to authenticated
using (id = (select auth.uid()));

create policy "Admins can read profiles"
on public.profiles for select to authenticated
using ((select private.is_admin()));

drop view if exists public.ranking;
drop function if exists private.get_ranking();

create or replace function private.get_ranking()
returns table (
  user_id uuid,
  name text,
  total_points int,
  exact_scores int,
  correct_results int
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
    count(pr.id) filter (where pr.is_result)::int as correct_results
  from public.profiles p
  left join public.predictions pr on pr.user_id = p.id
  where (select private.is_google_user())
    and p.role in ('user', 'admin')
  group by p.id, p.name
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
  correct_results
from private.get_ranking();

grant select on public.ranking to authenticated;
