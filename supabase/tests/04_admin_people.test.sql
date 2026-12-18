-- =============================================================================
-- admin_list_people: admins only, own compound only.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

-- A second compound with one person, who must never show up for Demo's admin.
insert into public.compounds (id, name) values ('a0000000-0000-4000-8000-0000000000ff', 'Other');
insert into auth.users (id, aud, role, email, email_confirmed_at)
  values ('c0000000-0000-4000-8000-0000000000ff', 'authenticated', 'authenticated', 'other@other.test', now());
insert into public.profiles (id, compound_id, role, full_name)
  values ('c0000000-0000-4000-8000-0000000000ff', 'a0000000-0000-4000-8000-0000000000ff', 'admin', 'Other Admin');
-- An invited person who has not accepted yet.
insert into auth.users (id, aud, role, email, invited_at)
  values ('c0000000-0000-4000-8000-0000000000aa', 'authenticated', 'authenticated', 'new@demo.test', now());
insert into public.profiles (id, compound_id, role, full_name)
  values ('c0000000-0000-4000-8000-0000000000aa', 'a0000000-0000-4000-8000-000000000001', 'guard', 'New Guard');

set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000001","role":"authenticated"}';

select is((select count(*)::int from public.admin_list_people()), 8,
  'the admin sees the 7 seeded people plus the invited one');
select is((select count(*)::int from public.admin_list_people() where email = 'other@other.test'), 0,
  'people of another compound are never listed');
select is((select email from public.admin_list_people() where id = 'c0000000-0000-4000-8000-000000000011'),
  'resident1@demo.test', 'emails come from the login accounts');
select ok((select invite_pending from public.admin_list_people() where email = 'new@demo.test'),
  'an unaccepted invitation is marked pending');

select is(public.admin_prepare_invite_resend('c0000000-0000-4000-8000-0000000000aa'), 'new@demo.test',
  'resending a pending invite returns the email');
select is((select count(*)::int from public.audit_log where action = 'profiles.invite_resent'
            and target_id = 'c0000000-0000-4000-8000-0000000000aa'), 1,
  'the resend is recorded in the audit log');
select throws_ok($$select public.admin_prepare_invite_resend('c0000000-0000-4000-8000-000000000011')$$,
  'P0002', 'not_found', 'nobody can be re-invited once they have accepted');
select throws_ok($$select public.admin_prepare_invite_resend('c0000000-0000-4000-8000-0000000000ff')$$,
  'P0002', 'not_found', 'people of another compound cannot be re-invited');

set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000011","role":"authenticated"}';
select throws_ok('select * from public.admin_list_people()', '42501', 'not_authorized',
  'residents cannot list people');

set local role anon;
select throws_ok('select * from public.admin_list_people()', '42501', null,
  'signed-out callers cannot run it');

select * from finish();
rollback;
