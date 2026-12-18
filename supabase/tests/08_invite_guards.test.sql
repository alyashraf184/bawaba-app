-- =============================================================================
-- Invitation guards: the app may only delete a login that nobody uses, and
-- checks whether an email is taken before inviting. Admins only.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

-- Logins without profiles, as Supabase Auth's invite would leave them.
insert into auth.users (instance_id, id, aud, role, email, created_at, updated_at, email_confirmed_at, last_sign_in_at)
values
  -- just invited, nothing else: the only one that may be discarded
  ('00000000-0000-0000-0000-000000000000', 'f0000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated',
   'fresh@demo.test', now(), now(), null, null),
  -- invited an hour ago (maybe by another compound, whose profile save is still to come)
  ('00000000-0000-0000-0000-000000000000', 'f0000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated',
   'older@demo.test', now() - interval '1 hour', now(), null, null),
  -- accepted the invitation
  ('00000000-0000-0000-0000-000000000000', 'f0000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated',
   'accepted@demo.test', now(), now(), now(), now());

-- A pending invitee with a profile (in Demo).
insert into auth.users (instance_id, id, aud, role, email, created_at, updated_at)
values ('00000000-0000-0000-0000-000000000000', 'f0000000-0000-4000-8000-000000000004', 'authenticated',
        'authenticated', 'pending@demo.test', now(), now());
insert into public.profiles (id, compound_id, role, full_name)
values ('f0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'guard', 'Pending Guard');

-- Residents and guards cannot ask.
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000011","role":"authenticated"}';
select throws_ok($$select public.admin_email_has_login('admin@demo.test')$$, '42501', null,
  'a resident cannot check emails');
select throws_ok($$select public.admin_invite_discardable('f0000000-0000-4000-8000-000000000001')$$, '42501', null,
  'a resident cannot ask about logins');
reset role;
select ok(not has_function_privilege('anon', 'public.admin_email_has_login(text)', 'execute'),
  'anonymous visitors cannot check emails');

-- The admin.
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000001","role":"authenticated"}';
select ok(public.admin_email_has_login('  Resident1@Demo.test '), 'an accepted account is taken (any case, spaces)');
select ok(public.admin_email_has_login('pending@demo.test'), 'a pending invitation is taken');
select ok(public.admin_email_has_login('older@demo.test'), 'a login without a profile is taken');
select ok(not public.admin_email_has_login('nobody@demo.test'), 'a new email is free');

select ok(public.admin_invite_discardable('f0000000-0000-4000-8000-000000000001'),
  'a login made just now, with no profile, may be discarded');
select ok(not public.admin_invite_discardable('f0000000-0000-4000-8000-000000000004'),
  'a pending invitee with a profile is never discarded');
select ok(not public.admin_invite_discardable('f0000000-0000-4000-8000-000000000002'),
  'a login older than 10 minutes is never discarded');
select ok(not public.admin_invite_discardable('f0000000-0000-4000-8000-000000000003'),
  'an accepted login is never discarded');

select * from finish();
rollback;
