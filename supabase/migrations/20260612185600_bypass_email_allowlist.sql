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
    allowed_role := 'user';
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

revoke execute on function private.handle_new_user(jsonb) from public, anon, authenticated;
-- Note: the function handle_new_user takes no arguments in the signature definition (returns trigger), 
-- but we revoke execute on handle_new_user() to make sure it's secure.
revoke execute on function private.handle_new_user() from public, anon, authenticated;
