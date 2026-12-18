-- =============================================================================
-- Who can see and change what (grants + row level security).
-- Each block "logs in" as a seed user by setting the role and JWT claims that
-- Supabase would set for a real request, then checks what that user can do.
-- Everything runs in a transaction that is rolled back at the end.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(33);

-- A second compound, to prove compounds can't see each other.
insert into public.compounds (id, name) values ('e0000000-0000-4000-8000-000000000001', 'Other');
insert into public.units (id, compound_id, label)
  values ('e0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', 'X1');
insert into auth.users (id, email) values ('e0000000-0000-4000-8000-000000000003', 'other@other.test');
insert into public.profiles (id, compound_id, role, unit_id, full_name)
  values ('e0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000001',
          'resident', 'e0000000-0000-4000-8000-000000000002', 'Other Resident');
insert into public.visitor_passes (compound_id, unit_id, visitor_name, pass_type, valid_from, valid_until, token_hash, short_code)
  values ('e0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000002', 'Other Visitor',
          'single', now(), now() + interval '1 day', private.hash_token(rpad('other', 43, 'x')), '100001');

-- ---------------------------------------------------------------------------
-- Logged out (anon)
-- ---------------------------------------------------------------------------
set local role anon;
select throws_ok('select * from public.visitor_passes', '42501', 'permission denied for table visitor_passes',
  'anon cannot read passes');
select throws_ok('select * from public.profiles', '42501', 'permission denied for table profiles',
  'anon cannot read profiles');
select is((select count(*)::int from public.get_public_pass(rpad('seed-active-single', 43, 'x'))), 1,
  'anon can look up a pass by its token (the public pass page)');
reset role;

-- ---------------------------------------------------------------------------
-- Resident 1 (unit 1-101)
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000011","role":"authenticated"}';

select is((select count(*)::int from public.compounds), 1, 'resident sees only their own compound');
select is((select label from public.units), '1-101', 'resident sees only their own unit');
select is((select count(*)::int from public.visitor_passes), 5, 'resident sees only unit 1-101 passes');
select is((select count(*)::int from public.visitor_passes where unit_id <> md5('unit:1-101')::uuid), 0,
  'resident sees no other unit''s passes');
select is((select count(*)::int from public.gates), 0, 'resident does not see gates');
select is((select count(*)::int from public.profiles), 1, 'resident sees only their own profile');
select is((select count(*)::int from public.access_events), 3, 'resident sees only unit 1-101 entries');
select is((select count(*)::int from public.audit_log), 0, 'resident cannot read the audit log');
select throws_ok(
  $$insert into public.visitor_passes (compound_id, unit_id, visitor_name, pass_type, valid_from, valid_until, token_hash, short_code)
    values ('a0000000-0000-4000-8000-000000000001', md5('unit:1-101')::uuid, 'x', 'single', now(), now() + interval '1 day', '\x00', '123456')$$,
  '42501', 'permission denied for table visitor_passes', 'resident cannot insert passes directly');
select throws_ok($$update public.profiles set compound_id = 'e0000000-0000-4000-8000-000000000001'$$,
  '42501', 'permission denied for table profiles', 'nobody can move a profile to another compound');
update public.profiles set role = 'admin', unit_id = null
 where id = 'c0000000-0000-4000-8000-000000000011';
select is((select role::text from public.profiles), 'resident', 'resident cannot make themselves admin');
reset role;

-- ---------------------------------------------------------------------------
-- Guard 1
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000021","role":"authenticated"}';

select is((select count(*)::int from public.visitor_passes), 0, 'guard cannot list passes');
select is((select count(*)::int from public.units), 0, 'guard cannot list units');
select is((select count(*)::int from public.gates), 3, 'guard sees the compound''s gates');
select is((select count(*)::int from public.access_events), 2, 'guard sees only their own recent scans');
select is((select count(*)::int from public.profiles), 1, 'guard cannot list other people');
reset role;

-- ---------------------------------------------------------------------------
-- Admin
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000001","role":"authenticated"}';

select is((select count(*)::int from public.visitor_passes), 8, 'admin sees all Demo passes, none from Other');
select is((select count(*)::int from public.profiles), 7, 'admin sees all Demo profiles, none from Other');
select is((select count(*)::int from public.units), 480, 'admin sees all Demo units');
select is((select count(*)::int from public.audit_log where compound_id <> 'a0000000-0000-4000-8000-000000000001'), 0,
  'admin sees no other compound''s audit log');
select throws_ok(
  $$insert into public.units (compound_id, label) values ('e0000000-0000-4000-8000-000000000001', 'Sneaky')$$,
  '42501', 'new row violates row-level security policy for table "units"',
  'admin cannot add units to another compound');
update public.profiles set status = 'disabled' where id = 'c0000000-0000-4000-8000-000000000001';
select is((select status::text from public.profiles where id = 'c0000000-0000-4000-8000-000000000001'), 'active',
  'admin cannot change their own profile');
update public.profiles set status = 'disabled' where id = 'c0000000-0000-4000-8000-000000000013';
select is((select status::text from public.profiles where id = 'c0000000-0000-4000-8000-000000000013'), 'disabled',
  'admin can disable a resident');
select is((select actor_id from public.audit_log where action = 'profiles.update' order by id desc limit 1),
  'c0000000-0000-4000-8000-000000000001'::uuid, 'the change is in the audit log with the admin as actor');
select throws_ok('delete from public.audit_log', '42501', 'permission denied for table audit_log',
  'nobody can delete audit log rows');
select throws_ok($$update public.audit_log set action = 'x'$$, '42501', 'permission denied for table audit_log',
  'nobody can edit audit log rows');
reset role;

-- ---------------------------------------------------------------------------
-- Disabled resident 3 (disabled by the admin above)
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000013","role":"authenticated"}';

select is((select count(*)::int from public.visitor_passes), 0, 'a disabled user sees no passes');
select is((select status::text from public.profiles), 'disabled', 'a disabled user can still see that they are disabled');
reset role;

-- ---------------------------------------------------------------------------
-- Resident of the Other compound
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"e0000000-0000-4000-8000-000000000003","role":"authenticated"}';

select is((select count(*)::int from public.visitor_passes), 1, 'Other resident sees only their own pass');
select is((select name from public.compounds), 'Other', 'Other resident sees only their own compound');
reset role;

select * from finish();
rollback;
