alter table public.matches
  add column match_number int,
  add column external_source text,
  add column external_id text,
  add column venue text,
  add column city text,
  add column country text,
  add column source_local_date text,
  add column result_source text not null default 'manual',
  add column last_synced_at timestamptz,
  add column sync_error text;

alter table public.matches
  add constraint matches_match_number_positive
    check (match_number is null or match_number > 0),
  add constraint matches_external_source_not_blank
    check (external_source is null or length(trim(external_source)) > 0),
  add constraint matches_external_id_not_blank
    check (external_id is null or length(trim(external_id)) > 0),
  add constraint matches_result_source_check
    check (result_source in ('manual', 'fifa', 'api-football'));

create unique index matches_match_number_unique_idx
on public.matches (match_number)
where match_number is not null;

create unique index matches_external_source_external_id_unique_idx
on public.matches (external_source, external_id)
where external_source is not null and external_id is not null;
