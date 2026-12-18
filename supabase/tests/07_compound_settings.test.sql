-- =============================================================================
-- Compound settings: only the compound's admin may change them, inside the
-- limits; the time zone cannot be changed; every change is audited.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

-- A resident cannot change anything (the row is not theirs to update).
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000011","role":"authenticated"}';
update public.compounds set retention_days = 30;
reset role;
select is((select retention_days from public.compounds where id = 'a0000000-0000-4000-8000-000000000001'),
  90, 'a resident cannot change the settings');

-- A guard neither.
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000021","role":"authenticated"}';
update public.compounds set max_pass_duration_days = 365;
reset role;
select is((select max_pass_duration_days from public.compounds where id = 'a0000000-0000-4000-8000-000000000001'),
  30, 'a guard cannot change the settings');

-- The admin can.
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000001","role":"authenticated"}';
select lives_ok(
  $$update public.compounds set name = 'Demo Gardens', max_pass_duration_days = 14, retention_days = 60
     where id = 'a0000000-0000-4000-8000-000000000001'$$,
  'the admin changes name, longest pass and retention');
select throws_ok(
  $$update public.compounds set time_zone = 'Asia/Dubai'$$,
  '42501', null, 'nobody can change the time zone through the API');
select throws_ok(
  $$update public.compounds set retention_days = 6$$,
  '23514', null, 'retention under 7 days is refused');
select throws_ok(
  $$update public.compounds set max_pass_duration_days = 366$$,
  '23514', null, 'a pass longer than 365 days is refused');
reset role;

select is((select row(name, max_pass_duration_days, retention_days, time_zone)::text from public.compounds
            where id = 'a0000000-0000-4000-8000-000000000001'),
  '("Demo Gardens",14,60,Africa/Cairo)', 'the admin''s change is saved, the time zone is not');
select is((select metadata from public.audit_log where action = 'compounds.update'
            and actor_id = 'c0000000-0000-4000-8000-000000000001'),
  '{"name": "Demo Gardens", "retention_days": 60, "max_pass_duration_days": 14}'::jsonb,
  'the change is in the audit log, with who made it');

select * from finish();
rollback;
