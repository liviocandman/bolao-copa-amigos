begin;

set local search_path = public, extensions, pg_catalog;

select plan(18);

insert into public.allowed_emails (email, role)
values ('admin-security-test@example.com', 'admin');

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-0000-0000-000000000001',
    'authenticated',
    'authenticated',
    'admin-security-test@example.com',
    '',
    now(),
    '{"provider":"google","providers":["google"]}',
    '{"name":"Security Admin"}',
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-0000-0000-000000000002',
    'authenticated',
    'authenticated',
    'user-security-test@example.com',
    '',
    now(),
    '{"provider":"google","providers":["google"]}',
    '{"name":"  Security User  "}',
    now(),
    now()
  );

select is(
  (
    select status
    from public.profiles
    where id = '10000000-0000-0000-0000-000000000002'
  ),
  'active',
  'new profiles start active'
);

select is(
  (
    select name
    from public.profiles
    where id = '10000000-0000-0000-0000-000000000002'
  ),
  'Security User',
  'profile names are trimmed by the signup trigger'
);

insert into public.matches (
  id,
  phase,
  team_a,
  team_b,
  starts_at
)
values
  (
    '20000000-0000-0000-0000-000000000001',
    'Fase de grupos',
    'Time A',
    'Time B',
    now() + interval '1 day'
  ),
  (
    '20000000-0000-0000-0000-000000000002',
    'Fase de grupos',
    'Time C',
    'Time D',
    now() + interval '1 day'
  );

select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated","app_metadata":{"provider":"google"}}',
  true
);
set local role authenticated;

select throws_ok(
  $$update public.profiles
    set status = 'blocked'
    where id = '10000000-0000-0000-0000-000000000002'$$,
  'P0001',
  'profile_restricted_fields_are_immutable',
  'users cannot change their own status through the API'
);

select throws_ok(
  $$update public.profiles
    set name = '   '
    where id = '10000000-0000-0000-0000-000000000002'$$,
  '23514',
  'new row for relation "profiles" violates check constraint "profiles_name_length_check"',
  'blank profile names are rejected by the database'
);

select throws_ok(
  $$update public.profiles
    set name = repeat('x', 41)
    where id = '10000000-0000-0000-0000-000000000002'$$,
  '23514',
  'new row for relation "profiles" violates check constraint "profiles_name_length_check"',
  'profile names longer than 40 characters are rejected'
);

insert into public.predictions (user_id, match_id, guess_a, guess_b)
values (
  '10000000-0000-0000-0000-000000000002',
  '20000000-0000-0000-0000-000000000001',
  1,
  0
);

select throws_ok(
  $$update public.predictions
    set guess_a = 100
    where user_id = '10000000-0000-0000-0000-000000000002'
      and match_id = '20000000-0000-0000-0000-000000000001'$$,
  '23514',
  'new row for relation "predictions" violates check constraint "predictions_guess_a_check"',
  'prediction scores above 99 are rejected'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated","app_metadata":{"provider":"google"}}',
  true
);
set local role authenticated;

select throws_ok(
  $$update public.matches
    set score_a = 100
    where id = '20000000-0000-0000-0000-000000000001'$$,
  '23514',
  'new row for relation "matches" violates check constraint "matches_score_a_check"',
  'match scores above 99 are rejected'
);

select lives_ok(
  $$update public.profiles
    set status = 'blocked'
    where id = '10000000-0000-0000-0000-000000000002'$$,
  'active admins can block another profile'
);

select results_eq(
  $$select count(*)
    from public.ranking
    where user_id = '10000000-0000-0000-0000-000000000002'$$,
  array[0::bigint],
  'blocked profiles are excluded from the ranking'
);

reset role;
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated","app_metadata":{"provider":"google"}}',
  true
);
set local role authenticated;

select results_eq(
  $$select count(*) from public.matches$$,
  array[2::bigint],
  'blocked users can still read public application data'
);

select results_eq(
  $$select status
    from public.profiles
    where id = '10000000-0000-0000-0000-000000000002'$$,
  array['blocked'::text],
  'blocked users can still read their own status'
);

select throws_ok(
  $$insert into public.predictions (user_id, match_id, guess_a, guess_b)
    values (
      '10000000-0000-0000-0000-000000000002',
      '20000000-0000-0000-0000-000000000002',
      0,
      0
    )$$,
  '42501',
  null,
  'blocked users cannot write through the direct API'
);

reset role;

set local role anon;

select results_eq(
  $$select count(*) from public.matches$$,
  array[2::bigint],
  'public visitors can read matches'
);

select results_eq(
  $$select count(*) from public.ranking$$,
  array[1::bigint],
  'public visitors can read the active participant ranking'
);

reset role;

select is(
  private.hook_before_user_created('{}'::jsonb),
  '{}'::jsonb,
  'the auth hook allows signups while the setting is enabled'
);

update private.app_settings
set signups_enabled = false
where singleton;

select is(
  (
    private.hook_before_user_created('{}'::jsonb)
      -> 'error'
      ->> 'http_code'
  )::int,
  403,
  'the auth hook rejects new users while signups are disabled'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated","app_metadata":{"provider":"google"}}',
  true
);
set local role authenticated;

select results_eq(
  $$select count(*) from public.matches$$,
  array[2::bigint],
  'existing active users keep access while signups are disabled'
);

reset role;

select throws_ok(
  $$insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at
    )
    values (
      '00000000-0000-0000-0000-000000000000',
      '10000000-0000-0000-0000-000000000003',
      'authenticated',
      'authenticated',
      'disabled-signup-security-test@example.com',
      '',
      now(),
      '{"provider":"google","providers":["google"]}',
      '{"name":"Disabled Signup"}',
      now(),
      now()
    )$$,
  'P0001',
  'signups_disabled',
  'the profile trigger also rejects new users while signups are disabled'
);

select * from finish();
rollback;
