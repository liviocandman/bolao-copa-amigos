


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE EXTENSION IF NOT EXISTS "pg_net" WITH SCHEMA "extensions";






CREATE SCHEMA IF NOT EXISTS "private";


ALTER SCHEMA "private" OWNER TO "postgres";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE OR REPLACE FUNCTION "private"."calculate_prediction_points"("guess_a" integer, "guess_b" integer, "score_a" integer, "score_b" integer, "multiplier" integer) RETURNS TABLE("points" integer, "is_exact" boolean, "is_result" boolean)
    LANGUAGE "plpgsql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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


ALTER FUNCTION "private"."calculate_prediction_points"("guess_a" integer, "guess_b" integer, "score_a" integer, "score_b" integer, "multiplier" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."enforce_match_result"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  if new.status = 'finished' and (new.score_a is null or new.score_b is null) then
    raise exception 'finished_match_requires_score';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "private"."enforce_match_result"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."enforce_prediction_write"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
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


ALTER FUNCTION "private"."enforce_prediction_write"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."enforce_profile_update"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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


ALTER FUNCTION "private"."enforce_profile_update"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."get_google_avatar_url"("metadata" "jsonb") RETURNS "text"
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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


ALTER FUNCTION "private"."get_google_avatar_url"("metadata" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."get_ranking"() RETURNS TABLE("user_id" "uuid", "name" "text", "total_points" integer, "exact_scores" integer, "correct_results" integer, "avatar_url" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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


ALTER FUNCTION "private"."get_ranking"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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


ALTER FUNCTION "private"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."hook_before_user_created"("event" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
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


ALTER FUNCTION "private"."hook_before_user_created"("event" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."is_active_user"("uid" "uuid" DEFAULT "auth"."uid"()) RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
  select exists (
    select 1
    from public.profiles as profile
    where profile.id = uid
      and profile.status = 'active'
  );
$$;


ALTER FUNCTION "private"."is_active_user"("uid" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."is_admin"("uid" "uuid" DEFAULT "auth"."uid"()) RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
  select exists (
    select 1
    from public.profiles as profile
    where profile.id = uid
      and profile.role = 'admin'
      and profile.status = 'active'
  );
$$;


ALTER FUNCTION "private"."is_admin"("uid" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."is_google_user"() RETURNS boolean
    LANGUAGE "sql" STABLE
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
  select coalesce(
    auth.jwt() -> 'app_metadata' ->> 'provider' = 'google',
    false
  );
$$;


ALTER FUNCTION "private"."is_google_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."set_app_settings_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'pg_catalog', 'pg_temp'
    AS $$
begin
  new.updated_at = now();
  return new;
end;
$$;


ALTER FUNCTION "private"."set_app_settings_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."set_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
begin
  new.updated_at = now();
  return new;
end;
$$;


ALTER FUNCTION "private"."set_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."settle_match_predictions"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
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


ALTER FUNCTION "private"."settle_match_predictions"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "private"."app_settings" (
    "singleton" boolean DEFAULT true NOT NULL,
    "signups_enabled" boolean DEFAULT true NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "app_settings_singleton_check" CHECK ("singleton")
);


ALTER TABLE "private"."app_settings" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."allowed_emails" (
    "email" "text" NOT NULL,
    "role" "text" DEFAULT 'user'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "allowed_emails_email_check" CHECK (("email" = "lower"("email"))),
    CONSTRAINT "allowed_emails_role_check" CHECK (("role" = ANY (ARRAY['user'::"text", 'admin'::"text"])))
);


ALTER TABLE "public"."allowed_emails" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."matches" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "phase" "text" NOT NULL,
    "team_a" "text" NOT NULL,
    "team_b" "text" NOT NULL,
    "starts_at" timestamp with time zone NOT NULL,
    "score_a" integer,
    "score_b" integer,
    "status" "text" DEFAULT 'scheduled'::"text" NOT NULL,
    "multiplier" integer DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "match_number" integer,
    "external_source" "text",
    "external_id" "text",
    "venue" "text",
    "city" "text",
    "country" "text",
    "source_local_date" "text",
    "result_source" "text" DEFAULT 'manual'::"text" NOT NULL,
    "last_synced_at" timestamp with time zone,
    "sync_error" "text",
    CONSTRAINT "matches_external_id_not_blank" CHECK ((("external_id" IS NULL) OR ("length"(TRIM(BOTH FROM "external_id")) > 0))),
    CONSTRAINT "matches_external_source_not_blank" CHECK ((("external_source" IS NULL) OR ("length"(TRIM(BOTH FROM "external_source")) > 0))),
    CONSTRAINT "matches_match_number_positive" CHECK ((("match_number" IS NULL) OR ("match_number" > 0))),
    CONSTRAINT "matches_multiplier_check" CHECK (("multiplier" = ANY (ARRAY[1, 2, 3]))),
    CONSTRAINT "matches_result_source_check" CHECK (("result_source" = ANY (ARRAY['manual'::"text", 'fifa'::"text", 'api-football'::"text"]))),
    CONSTRAINT "matches_score_a_check" CHECK ((("score_a" IS NULL) OR (("score_a" >= 0) AND ("score_a" <= 99)))),
    CONSTRAINT "matches_score_b_check" CHECK ((("score_b" IS NULL) OR (("score_b" >= 0) AND ("score_b" <= 99)))),
    CONSTRAINT "matches_status_check" CHECK (("status" = ANY (ARRAY['scheduled'::"text", 'finished'::"text"])))
);


ALTER TABLE "public"."matches" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."predictions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "match_id" "uuid" NOT NULL,
    "guess_a" integer NOT NULL,
    "guess_b" integer NOT NULL,
    "points" integer,
    "is_exact" boolean DEFAULT false NOT NULL,
    "is_result" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "predictions_guess_a_check" CHECK ((("guess_a" >= 0) AND ("guess_a" <= 99))),
    CONSTRAINT "predictions_guess_b_check" CHECK ((("guess_b" >= 0) AND ("guess_b" <= 99)))
);


ALTER TABLE "public"."predictions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "email" "text" NOT NULL,
    "role" "text" DEFAULT 'user'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "avatar_url" "text",
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    CONSTRAINT "profiles_name_length_check" CHECK ((("char_length"("btrim"("name")) >= 1) AND ("char_length"("btrim"("name")) <= 40))),
    CONSTRAINT "profiles_role_check" CHECK (("role" = ANY (ARRAY['user'::"text", 'admin'::"text"]))),
    CONSTRAINT "profiles_status_check" CHECK (("status" = ANY (ARRAY['active'::"text", 'blocked'::"text"])))
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."ranking" WITH ("security_invoker"='true') AS
 SELECT "user_id",
    "name",
    "total_points",
    "exact_scores",
    "correct_results",
    "avatar_url"
   FROM "private"."get_ranking"() "get_ranking"("user_id", "name", "total_points", "exact_scores", "correct_results", "avatar_url");


ALTER VIEW "public"."ranking" OWNER TO "postgres";


ALTER TABLE ONLY "private"."app_settings"
    ADD CONSTRAINT "app_settings_pkey" PRIMARY KEY ("singleton");



ALTER TABLE ONLY "public"."allowed_emails"
    ADD CONSTRAINT "allowed_emails_pkey" PRIMARY KEY ("email");



ALTER TABLE ONLY "public"."matches"
    ADD CONSTRAINT "matches_external_source_external_id_unique" UNIQUE ("external_source", "external_id");



ALTER TABLE ONLY "public"."matches"
    ADD CONSTRAINT "matches_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."predictions"
    ADD CONSTRAINT "predictions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."predictions"
    ADD CONSTRAINT "predictions_user_id_match_id_key" UNIQUE ("user_id", "match_id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_email_key" UNIQUE ("email");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



CREATE UNIQUE INDEX "matches_match_number_unique_idx" ON "public"."matches" USING "btree" ("match_number") WHERE ("match_number" IS NOT NULL);



CREATE INDEX "matches_starts_at_idx" ON "public"."matches" USING "btree" ("starts_at");



CREATE INDEX "predictions_match_id_idx" ON "public"."predictions" USING "btree" ("match_id");



CREATE INDEX "predictions_user_id_idx" ON "public"."predictions" USING "btree" ("user_id");



CREATE OR REPLACE TRIGGER "set_app_settings_updated_at" BEFORE UPDATE ON "private"."app_settings" FOR EACH ROW EXECUTE FUNCTION "private"."set_app_settings_updated_at"();



CREATE OR REPLACE TRIGGER "enforce_match_result" BEFORE INSERT OR UPDATE ON "public"."matches" FOR EACH ROW EXECUTE FUNCTION "private"."enforce_match_result"();



CREATE OR REPLACE TRIGGER "enforce_prediction_write" BEFORE INSERT OR UPDATE ON "public"."predictions" FOR EACH ROW EXECUTE FUNCTION "private"."enforce_prediction_write"();



CREATE OR REPLACE TRIGGER "enforce_profile_update" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "private"."enforce_profile_update"();



CREATE OR REPLACE TRIGGER "set_matches_updated_at" BEFORE UPDATE ON "public"."matches" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_predictions_updated_at" BEFORE UPDATE ON "public"."predictions" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "settle_match_predictions" AFTER UPDATE OF "score_a", "score_b", "status", "multiplier" ON "public"."matches" FOR EACH ROW EXECUTE FUNCTION "private"."settle_match_predictions"();



ALTER TABLE ONLY "public"."predictions"
    ADD CONSTRAINT "predictions_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."predictions"
    ADD CONSTRAINT "predictions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE "private"."app_settings" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "Admins can delete allowed emails" ON "public"."allowed_emails" FOR DELETE TO "authenticated" USING ("private"."is_admin"());



CREATE POLICY "Admins can delete matches" ON "public"."matches" FOR DELETE TO "authenticated" USING ("private"."is_admin"());



CREATE POLICY "Admins can insert allowed emails" ON "public"."allowed_emails" FOR INSERT TO "authenticated" WITH CHECK ("private"."is_admin"());



CREATE POLICY "Admins can insert matches" ON "public"."matches" FOR INSERT TO "authenticated" WITH CHECK ("private"."is_admin"());



CREATE POLICY "Admins can read allowed emails" ON "public"."allowed_emails" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



CREATE POLICY "Admins can read profiles" ON "public"."profiles" FOR SELECT TO "authenticated" USING (( SELECT "private"."is_admin"() AS "is_admin"));



CREATE POLICY "Admins can update allowed emails" ON "public"."allowed_emails" FOR UPDATE TO "authenticated" USING ("private"."is_admin"()) WITH CHECK ("private"."is_admin"());



CREATE POLICY "Admins can update matches" ON "public"."matches" FOR UPDATE TO "authenticated" USING ("private"."is_admin"()) WITH CHECK ("private"."is_admin"());



CREATE POLICY "Admins can update profiles" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (( SELECT "private"."is_admin"() AS "is_admin")) WITH CHECK (( SELECT "private"."is_admin"() AS "is_admin"));



CREATE POLICY "Authenticated users can read matches" ON "public"."matches" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Only Google users can access allowed emails" ON "public"."allowed_emails" AS RESTRICTIVE TO "authenticated" USING (( SELECT "private"."is_google_user"() AS "is_google_user")) WITH CHECK (( SELECT "private"."is_google_user"() AS "is_google_user"));



CREATE POLICY "Only Google users can access matches" ON "public"."matches" AS RESTRICTIVE TO "authenticated" USING (( SELECT "private"."is_google_user"() AS "is_google_user")) WITH CHECK (( SELECT "private"."is_google_user"() AS "is_google_user"));



CREATE POLICY "Only Google users can access predictions" ON "public"."predictions" AS RESTRICTIVE TO "authenticated" USING (( SELECT "private"."is_google_user"() AS "is_google_user")) WITH CHECK (( SELECT "private"."is_google_user"() AS "is_google_user"));



CREATE POLICY "Only Google users can access profiles" ON "public"."profiles" AS RESTRICTIVE TO "authenticated" USING (( SELECT "private"."is_google_user"() AS "is_google_user")) WITH CHECK (( SELECT "private"."is_google_user"() AS "is_google_user"));



CREATE POLICY "Only active users can access allowed emails" ON "public"."allowed_emails" AS RESTRICTIVE TO "authenticated" USING (( SELECT "private"."is_active_user"() AS "is_active_user")) WITH CHECK (( SELECT "private"."is_active_user"() AS "is_active_user"));



CREATE POLICY "Only active users can access matches" ON "public"."matches" AS RESTRICTIVE TO "authenticated" USING (( SELECT "private"."is_active_user"() AS "is_active_user")) WITH CHECK (( SELECT "private"."is_active_user"() AS "is_active_user"));



CREATE POLICY "Only active users can access predictions" ON "public"."predictions" AS RESTRICTIVE TO "authenticated" USING (( SELECT "private"."is_active_user"() AS "is_active_user")) WITH CHECK (( SELECT "private"."is_active_user"() AS "is_active_user"));



CREATE POLICY "Only active users can update profiles" ON "public"."profiles" AS RESTRICTIVE FOR UPDATE TO "authenticated" USING (( SELECT "private"."is_active_user"() AS "is_active_user")) WITH CHECK (( SELECT "private"."is_active_user"() AS "is_active_user"));



CREATE POLICY "Users can insert own predictions" ON "public"."predictions" FOR INSERT TO "authenticated" WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Users can read own or locked predictions" ON "public"."predictions" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR (EXISTS ( SELECT 1
   FROM "public"."matches" "m"
  WHERE (("m"."id" = "predictions"."match_id") AND (("now"() >= "m"."starts_at") OR ("m"."status" = 'finished'::"text")))))));



CREATE POLICY "Users can read own profile" ON "public"."profiles" FOR SELECT TO "authenticated" USING (("id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Users can update own predictions" ON "public"."predictions" FOR UPDATE TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Users can update own profile" ON "public"."profiles" FOR UPDATE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "id")) WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "id"));



ALTER TABLE "public"."allowed_emails" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."matches" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."predictions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";





GRANT USAGE ON SCHEMA "private" TO "authenticated";
GRANT USAGE ON SCHEMA "private" TO "supabase_auth_admin";



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";




























































































































































REVOKE ALL ON FUNCTION "private"."calculate_prediction_points"("guess_a" integer, "guess_b" integer, "score_a" integer, "score_b" integer, "multiplier" integer) FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."enforce_match_result"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."enforce_prediction_write"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."enforce_profile_update"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."get_google_avatar_url"("metadata" "jsonb") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."get_ranking"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."get_ranking"() TO "authenticated";



REVOKE ALL ON FUNCTION "private"."handle_new_user"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."hook_before_user_created"("event" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."hook_before_user_created"("event" "jsonb") TO "supabase_auth_admin";



REVOKE ALL ON FUNCTION "private"."is_active_user"("uid" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_active_user"("uid" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."is_admin"("uid" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_admin"("uid" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."is_google_user"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_google_user"() TO "authenticated";



REVOKE ALL ON FUNCTION "private"."set_updated_at"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."settle_match_predictions"() FROM PUBLIC;


















GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."allowed_emails" TO "anon";
GRANT ALL ON TABLE "public"."allowed_emails" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."allowed_emails" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."matches" TO "anon";
GRANT ALL ON TABLE "public"."matches" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."matches" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."predictions" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."predictions" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."predictions" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."profiles" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."profiles" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."profiles" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."ranking" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."ranking" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."ranking" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT UPDATE ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT UPDATE ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT UPDATE ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "service_role";
































--
-- Dumped schema changes for auth and storage
--

CREATE OR REPLACE TRIGGER "on_auth_user_created" AFTER INSERT ON "auth"."users" FOR EACH ROW EXECUTE FUNCTION "private"."handle_new_user"();


--
-- Seed structural settings required by auth hooks.
--

INSERT INTO "private"."app_settings" ("singleton", "signups_enabled")
VALUES (true, true)
ON CONFLICT ("singleton") DO NOTHING;


