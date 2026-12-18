-- =============================================================================
-- Visitor data retention (Egypt Law 151/2020: keep personal data no longer
-- than needed).
--
-- Every night, passes that ended more than the compound's `retention_days` ago
-- lose the visitor's details: name, phone and the resident's note. The pass row
-- stays (without personal data) so the entry log and its counts still add up.
-- Its token hash is replaced with random bytes, so an old link can no longer
-- find the pass at all.
--
-- Visitor details live only in visitor_passes: access events point to the pass,
-- and the audit log never copies them.
-- =============================================================================

alter table public.visitor_passes
  add column anonymized_at timestamptz,
  alter column visitor_name drop not null,
  -- A name is missing only after the cleanup, and then the other details are too.
  add constraint visitor_passes_anonymized_check check (
    case when anonymized_at is null then visitor_name is not null
         else visitor_name is null and visitor_phone is null and note is null end
  );

-- The nightly search looks only at passes that still hold visitor details.
create index visitor_passes_to_anonymize_idx
  on public.visitor_passes (valid_until) where anonymized_at is null;

-- ---------------------------------------------------------------------------
-- anonymize_old_visitors: run by the nightly job. Not callable through the API.
-- A pass has ended at valid_until, or earlier if it was revoked. Returns how
-- many passes it cleaned, and records that number per compound in the audit
-- log (no actor: the system did it).
-- ---------------------------------------------------------------------------
create function private.anonymize_old_visitors() returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_total integer;
begin
  with cleaned as (
    update public.visitor_passes p
       set visitor_name = null,
           visitor_phone = null,
           note = null,
           token_hash = extensions.gen_random_bytes(32),
           status = case when p.status = 'active' then 'expired'::public.pass_status else p.status end,
           anonymized_at = now()
      from public.compounds c
     where c.id = p.compound_id
       and p.anonymized_at is null
       and least(p.valid_until, coalesce(p.revoked_at, p.valid_until))
           < now() - make_interval(days => c.retention_days)
    returning p.compound_id, c.retention_days
  ),
  per_compound as (
    insert into public.audit_log (compound_id, action, target_type, metadata)
    select compound_id, 'visitor_passes.anonymize', 'visitor_passes',
           jsonb_build_object('passes', count(*), 'retention_days', min(retention_days))
      from cleaned
     group by compound_id
    returning (metadata ->> 'passes')::integer as passes
  )
  select coalesce(sum(passes), 0) into v_total from per_compound;

  return v_total;
end;
$$;

revoke execute on function private.anonymize_old_visitors() from public, anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- The nightly job (pg_cron runs inside the database; times are UTC).
-- 01:17 UTC is 03:17 or 04:17 in Cairo, when the gates are quiet.
-- ---------------------------------------------------------------------------
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'anonymize-old-visitors',
  '17 1 * * *',
  'select private.anonymize_old_visitors()'
);
