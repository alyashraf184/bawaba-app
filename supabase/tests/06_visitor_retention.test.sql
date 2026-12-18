-- =============================================================================
-- Visitor data retention: old passes lose the visitor's details, recent ones
-- keep them, and only the nightly job can run the cleanup.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

-- Demo keeps visitor details 90 days (the default). Make four passes:
-- ended 91 days ago, ended 89 days ago, revoked 91 days ago (but valid until
-- next week), and one still active.
insert into public.visitor_passes (
  id, compound_id, unit_id, visitor_name, visitor_phone, note, pass_type,
  valid_from, valid_until, status, token_hash, short_code, revoked_at
) values
  ('e0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', md5('unit:1-101')::uuid,
   'Old Visitor', '+201000000001', 'old note', 'single', now() - interval '92 days', now() - interval '91 days',
   'active', private.hash_token(rpad('retention-old', 43, 'x')), '900001', null),
  ('e0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', md5('unit:1-101')::uuid,
   'Recent Visitor', '+201000000002', 'recent note', 'single', now() - interval '90 days', now() - interval '89 days',
   'expired', private.hash_token(rpad('retention-recent', 43, 'x')), '900002', null),
  ('e0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', md5('unit:1-101')::uuid,
   'Revoked Visitor', null, null, 'single', now() - interval '92 days', now() + interval '7 days',
   'revoked', private.hash_token(rpad('retention-revoked', 43, 'x')), '900003', now() - interval '91 days');

-- Only the nightly job (the database owner) may run it.
select ok(not has_function_privilege('authenticated', 'private.anonymize_old_visitors()', 'execute'),
  'signed-in users cannot run the cleanup');
select ok(not has_function_privilege('anon', 'private.anonymize_old_visitors()', 'execute'),
  'anonymous visitors cannot run the cleanup');
select ok(not has_function_privilege('service_role', 'private.anonymize_old_visitors()', 'execute'),
  'the server key cannot run the cleanup');
select is((select schedule from cron.job where jobname = 'anonymize-old-visitors'), '17 1 * * *',
  'the cleanup is scheduled every night');

select is(private.anonymize_old_visitors(), 2, 'two passes ended more than 90 days ago');

select is((select row(visitor_name, visitor_phone, note)::text from public.visitor_passes
            where id = 'e0000000-0000-4000-8000-000000000001'), '(,,)',
  'an old pass loses name, phone and note');
select is((select status::text from public.visitor_passes where id = 'e0000000-0000-4000-8000-000000000001'),
  'expired', 'a stale active pass is marked expired');
select isnt((select token_hash from public.visitor_passes where id = 'e0000000-0000-4000-8000-000000000001'),
  private.hash_token(rpad('retention-old', 43, 'x')), 'the old link no longer finds the pass');
select is((select visitor_name from public.visitor_passes where id = 'e0000000-0000-4000-8000-000000000003'),
  null, 'a pass revoked long ago is cleaned even if it was valid longer');
select is((select visitor_name || ' ' || visitor_phone from public.visitor_passes
            where id = 'e0000000-0000-4000-8000-000000000002'),
  'Recent Visitor +201000000002', 'a pass that ended 89 days ago keeps its details');
select is((select count(*)::int from public.visitor_passes where id = 'd0000000-0000-4000-8000-000000000001'
            and visitor_name = 'Sara Visitor'), 1, 'current passes are untouched');

select is((select metadata from public.audit_log where action = 'visitor_passes.anonymize'),
  '{"passes": 2, "retention_days": 90}'::jsonb, 'the cleanup is recorded in the audit log');

select is(private.anonymize_old_visitors(), 0, 'running it again changes nothing');

-- A shorter retention setting cleans sooner.
update public.compounds set retention_days = 30 where id = 'a0000000-0000-4000-8000-000000000001';
select is(private.anonymize_old_visitors(), 1, 'with 30 days, the 89-day-old pass is cleaned too');

select * from finish();
rollback;
