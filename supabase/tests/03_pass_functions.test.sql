-- =============================================================================
-- Creating, revoking and re-sharing passes, and the public pass lookup.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(27);

-- Results of create_pass / reshare_pass are kept here between steps.
create temporary table t (name text primary key, pass_id uuid, token text, code text);
grant all on t to authenticated, anon;

-- ---------------------------------------------------------------------------
-- Resident 1 creates passes
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000011","role":"authenticated"}';

insert into t select 'p1', pass_id, token, short_code
  from public.create_pass(p_visitor_name => '  Mariam Guest  ', p_pass_type => 'single',
                          p_valid_until => now() + interval '1 day', p_visitor_phone => '+201234567890',
                          p_note => 'family');

select matches((select token from t where name = 'p1'), '^[A-Za-z0-9_-]{43}$',
  'the token is 43 URL-safe characters (256 random bits)');
select matches((select code from t where name = 'p1'), '^[0-9]{6}$', 'the short code is 6 digits');
select is((select visitor_name from public.visitor_passes where id = (select pass_id from t where name = 'p1')),
  'Mariam Guest', 'the visitor name is stored trimmed');

select throws_ok($$select * from public.create_pass('X', 'single', now() - interval '1 minute')$$,
  '22023', 'invalid_validity_window', 'a pass cannot end in the past');
select throws_ok($$select * from public.create_pass('X', 'single', now() + interval '31 days')$$,
  '22023', 'pass_too_long', 'a pass cannot be longer than the compound allows (30 days)');
select throws_ok($$select * from public.create_pass('X', 'single', now() + interval '1 day', p_valid_from => now() - interval '1 day')$$,
  '22023', 'invalid_validity_window', 'a pass cannot start in the past');
select throws_ok($$select * from public.create_pass('X', 'single', now() + interval '1 day', p_max_uses => 2)$$,
  '22023', 'invalid_max_uses', 'a single-use pass cannot have a use limit');
select throws_ok($$select * from public.create_pass('X', 'multi', now() + interval '1 day', p_max_uses => 0)$$,
  '22023', 'invalid_max_uses', 'a use limit must be at least 1');
select throws_ok($$select * from public.create_pass('   ', 'single', now() + interval '1 day')$$,
  '22023', 'invalid_visitor_name', 'the visitor name cannot be blank');
select throws_ok($$select * from public.create_pass('X', 'single', now() + interval '1 day', p_visitor_phone => '012-abc')$$,
  '22023', 'invalid_visitor_phone', 'a bad phone number is rejected');
select throws_ok($$select * from public.create_pass('X', 'single', now() + interval '1 day', p_note => repeat('a', 201))$$,
  '22023', 'invalid_note', 'a note over 200 characters is rejected');
reset role;

-- Checked as the database owner:
select is((select token_hash from public.visitor_passes where id = (select pass_id from t where name = 'p1')),
  sha256(convert_to((select token from t where name = 'p1'), 'UTF8')),
  'the database stores the SHA-256 hash of the token');
select is((select count(*)::int from public.visitor_passes p
            where p.visitor_name = (select token from t where name = 'p1')
               or p.note = (select token from t where name = 'p1')), 0,
  'the raw token itself is stored nowhere');
select is((select status::text from public.visitor_passes where id = 'd0000000-0000-4000-8000-000000000004'),
  'expired', 'creating a pass also tidied up a timed-out pass (status now expired)');

-- ---------------------------------------------------------------------------
-- Only residents create passes
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000021","role":"authenticated"}';
select throws_ok($$select * from public.create_pass('X', 'single', now() + interval '1 day')$$,
  '42501', 'not_authorized', 'a guard cannot create passes');
reset role;

-- ---------------------------------------------------------------------------
-- Public pass page lookup (not logged in)
-- ---------------------------------------------------------------------------
set local role anon;
select is((select visitor_name || ' | ' || short_code || ' | ' || compound_name || ' | ' || status
             from public.get_public_pass((select token from t where name = 'p1'))),
  'Mariam Guest | ' || (select code from t where name = 'p1') || ' | Demo | active',
  'the public page shows visitor name, code, compound and status');
select is((select short_code from public.get_public_pass(rpad('seed-revoked', 43, 'x'))), null,
  'a revoked pass''s page hides the code');
select is((select count(*)::int from public.get_public_pass('garbage')), 0, 'a garbage token finds nothing');
reset role;

-- ---------------------------------------------------------------------------
-- Re-sharing replaces the token and code
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000011","role":"authenticated"}';
insert into t select 'p1-new', (select pass_id from t where name = 'p1'), token, short_code
  from public.reshare_pass((select pass_id from t where name = 'p1'));
select is((select count(*)::int from public.get_public_pass((select token from t where name = 'p1'))), 0,
  'after re-sharing, the old link stops working');
select is((select visitor_name from public.get_public_pass((select token from t where name = 'p1-new'))),
  'Mariam Guest', 'the new link works');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000012","role":"authenticated"}';
select throws_ok(format('select * from public.reshare_pass(%L)', (select pass_id from t where name = 'p1')),
  'P0002', 'pass_not_found', 'another unit''s resident cannot re-share the pass');

-- ---------------------------------------------------------------------------
-- Revoking
-- ---------------------------------------------------------------------------
select throws_ok(format('select public.revoke_pass(%L)', (select pass_id from t where name = 'p1')),
  'P0002', 'pass_not_found', 'another unit''s resident cannot revoke the pass');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000011","role":"authenticated"}';
select lives_ok(format('select public.revoke_pass(%L)', (select pass_id from t where name = 'p1')),
  'the resident can revoke their own pass');
select throws_ok(format('select public.revoke_pass(%L)', (select pass_id from t where name = 'p1')),
  '55000', 'pass_not_active', 'a pass cannot be revoked twice');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000001","role":"authenticated"}';
select lives_ok($$select public.revoke_pass('d0000000-0000-4000-8000-000000000003')$$,
  'an admin can revoke any pass in the compound');
reset role;

select is((select array_agg(metadata ->> 'by_role' order by metadata ->> 'by_role')
             from public.audit_log where action = 'visitor_passes.revoke'),
  array['admin', 'resident'], 'both revokes are in the audit log, with who did them');
select is((select count(*)::int from public.audit_log where action = 'visitor_passes.reshare'), 1,
  'the re-share is in the audit log');

select * from finish();
rollback;
